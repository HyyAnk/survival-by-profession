"""Phase 1 acceleration helpers for ChatterboxTTS ("original" 0.5B model) on 6 GB GPUs (RTX 3050).

Zero changes to site-packages; all optimizations live in this module:
  1. Selective bfloat16: T3 (Llama 520M, ~2.13 GB -> 1.07 GB) + S3Gen flow UNet estimator
     (~285 MB -> 143 MB). Keeps S3Gen Conformer encoder and HiFiGAN mel2wav in fp32 for crisp audio.
  2. Offload one-time conditioning encoders to CPU after prepare_conditionals():
     s3gen.tokenizer (495 MB) + s3gen.speaker_encoder (28 MB) + ve (6 MB) = ~530 MB VRAM freed.
     Safely redirects S3Token2Mel.device to read from flow parameters instead of tokenizer.
  3. Static KV Cache + Pure PyTorch CUDA Graph T3 decode runner (zero Triton / torch.compile):
     Eliminates HuggingFace DynamicCache / transformers 5.x capture_outputs / Windows WDDM
     per-layer Python launch overhead (~45.4 ms/tok -> ~10.7 ms/tok, >4x faster T3 decode,
     identical Llama math).
  4. Fast GPU sampling (exact HF repetition penalty + min_p; skips no-op top_p=1.0 sort) +
     dynamic max_new_tokens cap + skip S3Gen/Whisper on runaway-capped takes when retries remain.
  5. Apply Perth watermarker only on the winning take (optional disable via config).
  6. Direct WhisperForConditionalGeneration QC (supports CPU async overlap OR GPU bf16 in ~145 MB).
"""
import gc
import os
import torch
import torch.nn.functional as F
from transformers.generation.logits_process import TopPLogitsWarper


def enable_fast_cuda():
    """Enable TF32 tensor-core math on Ampere+ GPUs; keep cudnn.benchmark off for variable-length audio."""
    if torch.cuda.is_available():
        torch.backends.cuda.matmul.allow_tf32 = True
        torch.backends.cudnn.allow_tf32 = True
        torch.backends.cudnn.benchmark = False


def resolve_dtype(requested, device):
    """Return torch.bfloat16 or torch.float32 based on config/CLI and hardware support."""
    if device != "cuda" or not torch.cuda.is_available():
        return torch.float32
    req = str(requested or "bf16").lower()
    if req in ("fp32", "float32"):
        return torch.float32
    if req in ("bf16", "bfloat16"):
        if torch.cuda.is_bf16_supported():
            return torch.bfloat16
        print("[chatterbox] bf16 not supported on this GPU — falling back to fp32", flush=True)
        return torch.float32
    raise ValueError(f"unsupported chatterbox dtype: {requested!r} (expected bf16 or fp32)")


def patch_s3gen_device_property(s3gen):
    """S3Token2Mel.device reads next(self.tokenizer.parameters()).device by default.
    Redirect it to self.flow so offloading s3gen.tokenizer to CPU keeps S3Gen inference on CUDA."""
    cls = type(s3gen)
    if getattr(cls, "_sbp_device_patched", False):
        return
    for base in cls.__mro__:
        if "device" in base.__dict__:
            base.device = property(lambda self: next(self.flow.parameters()).device)
            break
    cls._sbp_device_patched = True


def offload_cond_encoders(model):
    """Move one-time reference-conditioning modules (~530 MB in fp32) off GPU onto CPU."""
    patch_s3gen_device_property(model.s3gen)
    if hasattr(model.s3gen, "tokenizer") and model.s3gen.tokenizer is not None:
        model.s3gen.tokenizer.to("cpu")
    if hasattr(model.s3gen, "speaker_encoder") and model.s3gen.speaker_encoder is not None:
        model.s3gen.speaker_encoder.to("cpu")
    if hasattr(model, "ve") and model.ve is not None:
        model.ve.to("cpu")
    gc.collect()
    if torch.cuda.is_available():
        torch.cuda.empty_cache()


def restore_cond_encoders(model, device):
    """Temporarily restore conditioning encoders to `device` if a late voice needs prepare_conditionals."""
    if hasattr(model.s3gen, "tokenizer") and model.s3gen.tokenizer is not None:
        model.s3gen.tokenizer.to(device)
    if hasattr(model.s3gen, "speaker_encoder") and model.s3gen.speaker_encoder is not None:
        model.s3gen.speaker_encoder.to(device)
    if hasattr(model, "ve") and model.ve is not None:
        model.ve.to(device)


def cast_t3_cond(t3_cond, device, dtype):
    """Cast floating-point fields of T3Cond to (device, dtype), preserving integer token tensors."""
    t3_cond.speaker_emb = t3_cond.speaker_emb.to(device=device, dtype=dtype)
    if t3_cond.clap_emb is not None:
        t3_cond.clap_emb = t3_cond.clap_emb.to(device=device, dtype=dtype)
    if t3_cond.cond_prompt_speech_tokens is not None:
        t3_cond.cond_prompt_speech_tokens = t3_cond.cond_prompt_speech_tokens.to(device=device, dtype=torch.long)
    t3_cond.cond_prompt_speech_emb = None
    if t3_cond.emotion_adv is not None:
        if torch.is_tensor(t3_cond.emotion_adv):
            t3_cond.emotion_adv = t3_cond.emotion_adv.to(device=device, dtype=dtype)
        else:
            t3_cond.emotion_adv = torch.full((1, 1, 1), float(t3_cond.emotion_adv), device=device, dtype=dtype)
    return t3_cond


def apply_precision(model, conds_cache, device, dtype):
    """Cast T3 and S3Gen's CFM UNet estimator to `dtype` (typically bf16).
    S3Gen's Conformer encoder (which has an unregistered fp32 RelPositionalEncoding.pe tensor)
    and HiFiGAN vocoder (mel2wav, 83 MB) remain in fp32 for full audio fidelity.
    """
    if dtype == torch.float32:
        return
    model.t3.to(device=device, dtype=dtype)
    if hasattr(model.t3, "tfmr") and hasattr(model.t3.tfmr, "config"):
        model.t3.tfmr.config._attn_implementation = "sdpa"
    if hasattr(model.s3gen, "flow") and hasattr(model.s3gen.flow, "decoder") and hasattr(model.s3gen.flow.decoder, "estimator"):
        model.s3gen.flow.decoder.estimator.to(device=device, dtype=dtype)
    for cond in conds_cache.values():
        if cond is not None:
            cast_t3_cond(cond.t3, device, dtype)
    # Invalidate any previously captured CUDA graph if dtype changed
    if hasattr(model.t3, "_sbp_runners"):
        model.t3._sbp_runners.clear()
    gc.collect()
    if torch.cuda.is_available():
        torch.cuda.empty_cache()


def calc_max_tokens(text, max_line_s_per_word=0.75, min_s=5.0, margin_s=2.5, hard_cap=1000):
    """Dynamic speech-token cap (25 tokens/sec) to cut runaway hallucinations early.
    QC rejects lines with dur > words * max_line_s_per_word + 1.0, so adding +2.5s margin
    (min 5.0s = 125 tokens) never clips valid dramatic lines while aborting 40s runaways 4-8x sooner.
    """
    words = max(1, len(text.split()))
    max_s = max(min_s, words * float(max_line_s_per_word) + margin_s)
    return min(hard_cap, int(max_s * 25))


def _rotate_half(x):
    half = x.shape[-1] // 2
    return torch.cat((-x[..., half:], x[..., :half]), dim=-1)


class StaticKVGraphRunner:
    """Direct Llama prefill + Static KV Cache + CUDA Graph 1-token decoder for T3.

    Replaces HuggingFace LlamaModel.forward() + DynamicCache in the autoregressive loop,
    cutting Windows WDDM + Python dispatch overhead from ~45 ms/tok to ~10.7 ms/tok (>4x faster)
    while executing the exact same Llama weights, RoPE, RMSNorm, MLP, and SDPA math (~43 MB VRAM).
    """

    def __init__(self, t3, batch_size=2, max_seq_len=1408, use_cuda_graph=True):
        self.t3 = t3
        self.tfmr = t3.tfmr
        self.head = t3.speech_head
        self.cfg = self.tfmr.config
        self.device = t3.device
        self.dtype = self.head.weight.dtype
        self.B = int(batch_size)
        self.max_seq_len = int(max_seq_len)
        self.L = int(self.cfg.num_hidden_layers)
        self.H = int(self.cfg.num_attention_heads)
        self.H_kv = int(getattr(self.cfg, "num_key_value_heads", self.H))
        self.D = int(getattr(self.cfg, "head_dim", self.cfg.hidden_size // self.H))
        self.hidden_size = int(self.cfg.hidden_size)
        self.n_rep = self.H // self.H_kv

        # Static KV cache (~43 MB for L=30, B=2, H=16, max_seq_len=1408, D=64, bf16)
        self.k_cache = torch.zeros((self.L, self.B, self.H_kv, self.max_seq_len, self.D), device=self.device, dtype=self.dtype)
        self.v_cache = torch.zeros((self.L, self.B, self.H_kv, self.max_seq_len, self.D), device=self.device, dtype=self.dtype)

        # Precompute RoPE cos/sin once for all positions 0..max_seq_len-1
        with torch.inference_mode():
            pos_all = torch.arange(self.max_seq_len, device=self.device).unsqueeze(0)
            dummy = torch.zeros((1, self.max_seq_len, self.hidden_size), device=self.device, dtype=self.dtype)
            cos_all, sin_all = self.tfmr.rotary_emb(dummy, pos_all)
            self.cos_all = cos_all.to(dtype=self.dtype).contiguous()  # (1, max_seq_len, D)
            self.sin_all = sin_all.to(dtype=self.dtype).contiguous()

        # Static graph I/O buffers
        self.s_emb = torch.zeros((self.B, 1, self.hidden_size), device=self.device, dtype=self.dtype)
        self.s_pos = torch.zeros((1,), device=self.device, dtype=torch.long)
        self.s_mask = torch.zeros((1, 1, 1, self.max_seq_len), device=self.device, dtype=torch.bool)
        self.s_logits = None
        self.graph = None

        if use_cuda_graph and self.device.type == "cuda":
            self._capture_graph()

    def _repeat_kv(self, x):
        if self.n_rep == 1:
            return x
        bsz, n_kv, slen, hdim = x.shape
        return x[:, :, None, :, :].expand(bsz, n_kv, self.n_rep, slen, hdim).reshape(bsz, self.H, slen, hdim)

    def _decode_body(self, hidden, pos_idx, attn_mask):
        cos = self.cos_all[:, pos_idx, :].unsqueeze(1)  # (1, 1, 1, D)
        sin = self.sin_all[:, pos_idx, :].unsqueeze(1)
        for li, layer in enumerate(self.tfmr.layers):
            residual = hidden
            h = layer.input_layernorm(hidden)
            attn = layer.self_attn
            q = attn.q_proj(h).view(self.B, 1, self.H, self.D).transpose(1, 2)
            k = attn.k_proj(h).view(self.B, 1, self.H_kv, self.D).transpose(1, 2)
            v = attn.v_proj(h).view(self.B, 1, self.H_kv, self.D).transpose(1, 2)
            q = (q * cos) + (_rotate_half(q) * sin)
            k = (k * cos) + (_rotate_half(k) * sin)
            self.k_cache[li].index_copy_(2, pos_idx, k)
            self.v_cache[li].index_copy_(2, pos_idx, v)
            k_full = self._repeat_kv(self.k_cache[li])
            v_full = self._repeat_kv(self.v_cache[li])
            out = F.scaled_dot_product_attention(q, k_full, v_full, attn_mask=attn_mask)
            out = out.transpose(1, 2).contiguous().view(self.B, 1, self.H * self.D)
            hidden = residual + attn.o_proj(out)

            residual = hidden
            h = layer.post_attention_layernorm(hidden)
            hidden = residual + layer.mlp(h)
        hidden = self.tfmr.norm(hidden)
        return self.head(hidden[:, 0, :])

    def _capture_graph(self):
        # Warmup on a side stream before CUDA Graph capture (PyTorch best practice for cuBLAS workspaces)
        self.s_mask.fill_(False)
        self.s_mask[:, :, :, :16].fill_(True)
        self.s_pos.fill_(16)
        s = torch.cuda.Stream(device=self.device)
        s.wait_stream(torch.cuda.current_stream(self.device))
        with torch.cuda.stream(s), torch.inference_mode():
            for _ in range(3):
                _ = self._decode_body(self.s_emb, self.s_pos, self.s_mask)
        torch.cuda.current_stream(self.device).wait_stream(s)

        g = torch.cuda.CUDAGraph()
        with torch.cuda.graph(g), torch.inference_mode():
            self.s_logits = self._decode_body(self.s_emb, self.s_pos, self.s_mask)
        self.graph = g

    @torch.inference_mode()
    def prefill(self, inputs_embeds):
        """Run causal prefill of shape (B, S, hidden), populating k_cache/v_cache[:S],
        and return (last_logits_fp32, prefill_len)."""
        S = int(inputs_embeds.size(1))
        hidden = inputs_embeds
        cos = self.cos_all[:, :S, :].unsqueeze(1)  # (1, 1, S, D)
        sin = self.sin_all[:, :S, :].unsqueeze(1)
        for li, layer in enumerate(self.tfmr.layers):
            residual = hidden
            h = layer.input_layernorm(hidden)
            attn = layer.self_attn
            q = attn.q_proj(h).view(self.B, S, self.H, self.D).transpose(1, 2)
            k = attn.k_proj(h).view(self.B, S, self.H_kv, self.D).transpose(1, 2)
            v = attn.v_proj(h).view(self.B, S, self.H_kv, self.D).transpose(1, 2)
            q = (q * cos) + (_rotate_half(q) * sin)
            k = (k * cos) + (_rotate_half(k) * sin)
            self.k_cache[li, :, :, :S, :] = k
            self.v_cache[li, :, :, :S, :] = v
            k_full = self._repeat_kv(k)
            v_full = self._repeat_kv(v)
            out = F.scaled_dot_product_attention(q, k_full, v_full, is_causal=True)
            out = out.transpose(1, 2).contiguous().view(self.B, S, self.H * self.D)
            hidden = residual + attn.o_proj(out)

            residual = hidden
            h = layer.post_attention_layernorm(hidden)
            hidden = residual + layer.mlp(h)
        hidden = self.tfmr.norm(hidden[:, -1, :])  # only norm + project the last token
        logits = self.head(hidden).float()

        # Initialize static attention mask for subsequent decode steps
        self.s_mask.fill_(False)
        self.s_mask[:, :, :, :S].fill_(True)
        return logits, S

    @torch.inference_mode()
    def decode_one(self, next_embed, pos):
        """Decode a single step at cache position `pos`, returning logits (B, V) in fp32."""
        self.s_emb.copy_(next_embed)
        self.s_pos.fill_(pos)
        self.s_mask[0, 0, 0, pos] = True
        if self.graph is not None:
            self.graph.replay()
            return self.s_logits.float()
        return self._decode_body(self.s_emb, self.s_pos, self.s_mask).float()


def get_t3_runner(t3, batch_size, needed_seq_len):
    """Lazily build and cache a StaticKVGraphRunner on `t3` for `batch_size`."""
    if getattr(t3, "is_gpt", False):
        return None
    runners = getattr(t3, "_sbp_runners", None)
    if runners is None:
        runners = {}
        t3._sbp_runners = runners
    runner = runners.get(batch_size)
    if runner is not None and needed_seq_len <= runner.max_seq_len:
        return runner
    if needed_seq_len > 1408:
        # Rare extra-long prompt: let caller fall back to eager HF LlamaModel
        return None
    use_graph = os.environ.get("SBP_CB_NO_GRAPH", "").strip().lower() not in ("1", "true", "yes")
    runner = StaticKVGraphRunner(t3, batch_size=batch_size, max_seq_len=1408, use_cuda_graph=use_graph)
    runners[batch_size] = runner
    return runner


def _sample_next_token(logits_step, generated_ids_slice, *, use_cfg, cfg_weight, repetition_penalty, temperature, min_p, top_p, top_p_warper):
    """Fast GPU token sampling matching HuggingFace RepetitionPenalty + MinP + TopP math."""
    if use_cfg:
        cond = logits_step[0:1, :]
        uncond = logits_step[1:2, :]
        logits = cond + cfg_weight * (cond - uncond)
    else:
        logits = logits_step[0:1, :].clone()

    # Exact RepetitionPenaltyLogitsProcessor on GPU (avoids HF Python wrapper overhead)
    if repetition_penalty != 1.0:
        score = torch.gather(logits, 1, generated_ids_slice)
        score = torch.where(score < 0, score * repetition_penalty, score / repetition_penalty)
        logits.scatter_(1, generated_ids_slice, score)

    if temperature != 1.0:
        logits = logits / temperature

    # Exact MinPLogitsWarper on GPU (no sort required!)
    if min_p > 0.0:
        probs_raw = torch.softmax(logits, dim=-1)
        top_prob = probs_raw.max(dim=-1, keepdim=True).values
        logits = logits.masked_fill(probs_raw < (min_p * top_prob), float("-inf"))

    # Skip TopPLogitsWarper sort completely when top_p >= 1.0 (default in Chatterbox!)
    if top_p_warper is not None:
        logits = top_p_warper(generated_ids_slice, logits)

    probs = torch.softmax(logits, dim=-1)
    return torch.multinomial(probs, num_samples=1)


@torch.inference_mode()
def fast_t3_inference(
    t3,
    *,
    t3_cond,
    text_tokens,
    max_new_tokens=1000,
    temperature=0.8,
    cfg_weight=0.5,
    repetition_penalty=1.2,
    min_p=0.05,
    top_p=1.0,
):
    """Optimized drop-in replacement for T3.inference() on English models (no alignment analyzer).

    Uses StaticKVGraphRunner (static KV cache + CUDA Graph on CUDA) when sequence fits max_seq_len,
    falling back seamlessly to direct t3.tfmr (output_attentions=False, output_hidden_states=False).
    Returns (speech_tokens_1d, hit_eos).
    """
    device = t3.device
    text_tokens = torch.atleast_2d(text_tokens).to(dtype=torch.long, device=device)
    use_cfg = cfg_weight > 0.0
    batch_size = 2 if use_cfg else 1

    initial_speech_tokens = t3.hp.start_speech_token * torch.ones_like(text_tokens[:, :1])
    embeds, _len_cond = t3.prepare_input_embeds(
        t3_cond=t3_cond,
        text_tokens=text_tokens,
        speech_tokens=initial_speech_tokens,
        cfg_weight=cfg_weight,
    )

    bos_token = torch.tensor([[t3.hp.start_speech_token]], dtype=torch.long, device=device)
    pos_table = t3.speech_pos_emb.emb.weight  # (max_mel_seq_len, dim)
    bos_embed = t3.speech_emb(bos_token) + pos_table[0].view(1, 1, -1)
    if use_cfg:
        bos_embed = bos_embed.repeat(2, 1, 1)

    inputs_embeds = torch.cat([embeds, bos_embed], dim=1)

    generated_ids = torch.empty((1, max_new_tokens + 1), dtype=torch.long, device=device)
    generated_ids[0, 0] = t3.hp.start_speech_token

    top_p_warper = TopPLogitsWarper(top_p=top_p) if top_p < 1.0 else None
    eos_id = int(t3.hp.stop_speech_token)
    max_pos = pos_table.size(0) - 1

    needed_len = int(inputs_embeds.size(1)) + int(max_new_tokens) + 1
    runner = get_t3_runner(t3, batch_size, needed_len)

    if runner is not None:
        logits_step, cur_pos = runner.prefill(inputs_embeds)
    else:
        out = t3.tfmr(
            inputs_embeds=inputs_embeds,
            past_key_values=None,
            use_cache=True,
            output_attentions=False,
            output_hidden_states=False,
            return_dict=True,
        )
        past = out.past_key_values
        logits_step = t3.speech_head(out.last_hidden_state[:, -1, :]).float()

    hit_eos = False
    n_gen = 0
    for i in range(max_new_tokens):
        ids_for_proc = generated_ids[:, : i + 1]
        next_token = _sample_next_token(
            logits_step,
            ids_for_proc,
            use_cfg=use_cfg,
            cfg_weight=cfg_weight,
            repetition_penalty=float(repetition_penalty),
            temperature=float(temperature),
            min_p=float(min_p),
            top_p=float(top_p),
            top_p_warper=top_p_warper,
        )

        n_gen = i + 1
        generated_ids[0, n_gen] = next_token[0, 0]
        if next_token.item() == eos_id:
            hit_eos = True
            break

        if i + 1 >= max_new_tokens:
            break

        pos_idx = i + 1 if (i + 1) <= max_pos else max_pos
        next_embed = t3.speech_emb(next_token) + pos_table[pos_idx].view(1, 1, -1)
        if use_cfg:
            next_embed = next_embed.repeat(2, 1, 1)

        if runner is not None:
            logits_step = runner.decode_one(next_embed, cur_pos)
            cur_pos += 1
        else:
            out = t3.tfmr(
                inputs_embeds=next_embed,
                past_key_values=past,
                use_cache=True,
                output_attentions=False,
                output_hidden_states=False,
                return_dict=True,
            )
            past = out.past_key_values
            logits_step = t3.speech_head(out.last_hidden_state[:, -1, :]).float()

    return generated_ids[0, 1 : n_gen + 1], hit_eos


@torch.inference_mode()
def fast_generate_raw(
    model,
    text,
    *,
    exaggeration=0.5,
    cfg_weight=0.5,
    temperature=0.8,
    repetition_penalty=1.2,
    min_p=0.05,
    top_p=1.0,
    max_new_tokens=1000,
    skip_vocoder_on_cap=False,
):
    """Run optimized ChatterboxTTS generation WITHOUT applying Perth watermark yet.
    Returns (wav_cpu_1xN_or_None, hit_eos, n_speech_tokens).
    When skip_vocoder_on_cap=True and T3 hits max_new_tokens without EOS, skips S3Gen completely
    and returns (None, False, n_tokens) so retries abort runaways immediately.
    """
    from chatterbox.tts import punc_norm
    from chatterbox.models.s3tokenizer import drop_invalid_tokens
    from chatterbox.models.t3.modules.cond_enc import T3Cond

    assert model.conds is not None, "prepare_conditionals must be called first"
    t3 = model.t3
    device = t3.device
    t3_dtype = t3.speech_head.weight.dtype

    cur_cond = model.conds.t3
    cur_exg = float(cur_cond.emotion_adv.view(-1)[0].item())
    if abs(float(exaggeration) - cur_exg) > 1e-6:
        new_cond = T3Cond(
            speaker_emb=cur_cond.speaker_emb,
            clap_emb=cur_cond.clap_emb,
            cond_prompt_speech_tokens=cur_cond.cond_prompt_speech_tokens,
            cond_prompt_speech_emb=cur_cond.cond_prompt_speech_emb,
            emotion_adv=torch.full((1, 1, 1), float(exaggeration), device=device, dtype=t3_dtype),
        )
        model.conds.t3 = new_cond

    norm_text = punc_norm(text)
    text_tokens = model.tokenizer.text_to_tokens(norm_text).to(device)
    if cfg_weight > 0.0:
        text_tokens = torch.cat([text_tokens, text_tokens], dim=0)

    sot = t3.hp.start_text_token
    eot = t3.hp.stop_text_token
    text_tokens = F.pad(text_tokens, (1, 0), value=sot)
    text_tokens = F.pad(text_tokens, (0, 1), value=eot)

    speech_tokens, hit_eos = fast_t3_inference(
        t3,
        t3_cond=model.conds.t3,
        text_tokens=text_tokens,
        max_new_tokens=max_new_tokens,
        temperature=temperature,
        cfg_weight=cfg_weight,
        repetition_penalty=repetition_penalty,
        min_p=min_p,
        top_p=top_p,
    )

    speech_tokens = drop_invalid_tokens(speech_tokens)
    speech_tokens = speech_tokens[speech_tokens < 6561]
    n_tok = int(speech_tokens.numel())

    if (not hit_eos and skip_vocoder_on_cap) or n_tok == 0:
        return None, hit_eos, n_tok

    wav, _ = model.s3gen.inference(
        speech_tokens=speech_tokens.to(device),
        ref_dict=model.conds.gen,
    )
    return wav.detach().cpu().float(), hit_eos, n_tok


def apply_watermark(model, wav_1xn, enabled=True):
    """Apply Chatterbox's Perth implicit watermark to a 1xN CPU float32 tensor."""
    if not enabled or getattr(model, "watermarker", None) is None:
        return wav_1xn
    arr = wav_1xn.squeeze(0).detach().cpu().float().numpy()
    wm = model.watermarker.apply_watermark(arr, sample_rate=model.sr)
    return torch.from_numpy(wm).float().unsqueeze(0)


class FastCpuWhisper:
    """Lightweight Whisper recognizer (CPU = 0 MB VRAM, or CUDA bf16 = ~145 MB VRAM, ~80 ms/clip)."""

    def __init__(self, model_name="openai/whisper-base.en", device="cpu"):
        from transformers import WhisperForConditionalGeneration, WhisperProcessor
        from transformers.utils import logging as hf_logging

        prev_verb = hf_logging.get_verbosity()
        hf_logging.set_verbosity_error()
        try:
            self.device = device
            self.processor = WhisperProcessor.from_pretrained(model_name)
            dtype = torch.bfloat16 if (device == "cuda" and torch.cuda.is_available() and torch.cuda.is_bf16_supported()) else torch.float32
            self.dtype = dtype
            self.model = WhisperForConditionalGeneration.from_pretrained(model_name, dtype=dtype)
            self.model.to(device).eval()
            if hasattr(self.model.generation_config, "forced_decoder_ids"):
                self.model.generation_config.forced_decoder_ids = None
            if hasattr(self.model.generation_config, "max_length"):
                self.model.generation_config.max_length = None
        finally:
            hf_logging.set_verbosity(prev_verb)

    @torch.inference_mode()
    def transcribe(self, audio_16k_np):
        from transformers.utils import logging as hf_logging

        inputs = self.processor(audio_16k_np, sampling_rate=16000, return_tensors="pt")
        feats = inputs.input_features.to(device=self.device, dtype=self.dtype)
        audio_s = len(audio_16k_np) / 16000.0
        max_tok = min(224, max(48, int(audio_s * 10) + 24))
        prev_verb = hf_logging.get_verbosity()
        hf_logging.set_verbosity_error()
        try:
            pred_ids = self.model.generate(
                feats,
                max_new_tokens=max_tok,
                do_sample=False,
                num_beams=1,
                use_cache=True,
            )
        finally:
            hf_logging.set_verbosity(prev_verb)
        return self.processor.batch_decode(pred_ids, skip_special_tokens=True)[0].strip()


def configure_cpu_threads_for_overlap():
    """Reserve a few logical cores for the CUDA dispatch thread when Whisper runs on CPU."""
    cores = os.cpu_count() or 8
    target = min(12, max(4, cores // 2))
    torch.set_num_threads(target)
    return target


def vram_report_gb():
    """Return (allocated_gb, reserved_gb) on CUDA device 0, or (0.0, 0.0) on CPU."""
    if not torch.cuda.is_available() or not torch.cuda.is_initialized():
        return 0.0, 0.0
    return (
        torch.cuda.memory_allocated(0) / (1024 ** 3),
        torch.cuda.memory_reserved(0) / (1024 ** 3),
    )
