// OpenRouter → Google Lyria 3 Pro (music). Chat-completions with audio output (streamed SSE,
// base64 chunks at choices[0].delta.audio.data). Key: env OPENROUTER_API_KEY or
// `ref & docs/.secrets/Openrouter-key.txt` (never logged).
import fs from "node:fs";
import path from "node:path";
import { ROOT, sleep } from "./common.mjs";

const KEY_FILE = path.join(ROOT, "ref & docs", ".secrets", "Openrouter-key.txt");
export const LYRIA_MODEL = "google/lyria-3-pro-preview";

function apiKey() {
  const k = process.env.OPENROUTER_API_KEY || (fs.existsSync(KEY_FILE) ? fs.readFileSync(KEY_FILE, "utf8").split(/\r?\n/).map((s) => s.trim()).find((s) => s && !s.startsWith("#")) : "");
  if (!k) throw new OpenRouterFatal(`No OpenRouter key: set OPENROUTER_API_KEY or create ${KEY_FILE}`);
  return k;
}

export class OpenRouterFatal extends Error {}

/** Generate one track. Returns {ok, bytes, text, cost, format} or {ok:false, reason}. */
export async function lyriaTrack({ prompt, outPath, format = "mp3", model = LYRIA_MODEL, timeoutS = 600, attempts = 3 }) {
  apiKey(); // fail fast (fatal) when the key file is missing or empty
  let last = "";
  for (let a = 1; a <= attempts; a++) {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), timeoutS * 1000);
    try {
      const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: { Authorization: `Bearer ${apiKey()}`, "Content-Type": "application/json", "X-Title": "Survival by Profession pipeline" },
        body: JSON.stringify({ model, messages: [{ role: "user", content: prompt }], modalities: ["text", "audio"], audio: { format }, stream: true, usage: { include: true } }),
        signal: ctrl.signal,
      });
      if (!res.ok) {
        const body = await res.text();
        last = `${res.status} ${body.slice(0, 300)}`;
        if (res.status === 401 || res.status === 402 || res.status === 403) throw new OpenRouterFatal(last);
        if (res.status === 400) return { ok: false, reason: last };
        await sleep(4000 * a);
        continue;
      }
      const chunks = [];
      let text = "", cost = null, fmt = format, buf = "", err = null;
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        let i;
        while ((i = buf.indexOf("\n")) >= 0) {
          const line = buf.slice(0, i).trim();
          buf = buf.slice(i + 1);
          if (!line.startsWith("data:")) continue;
          const data = line.slice(5).trim();
          if (data === "[DONE]") continue;
          let j;
          try { j = JSON.parse(data); } catch { continue; }
          if (j.error) err = JSON.stringify(j.error).slice(0, 300);
          const d = j.choices?.[0]?.delta || {};
          if (d.audio?.data) chunks.push(d.audio.data);
          if (d.audio?.format) fmt = d.audio.format;
          if (d.content) text += d.content;
          if (j.usage?.cost != null) cost = j.usage.cost;
        }
      }
      if (!chunks.length) {
        last = err || `no audio in response${text ? `: ${text.slice(0, 200)}` : ""}`;
        await sleep(4000 * a);
        continue;
      }
      const audio = Buffer.from(chunks.join(""), "base64");
      fs.mkdirSync(path.dirname(outPath), { recursive: true });
      fs.writeFileSync(outPath, audio);
      return { ok: true, bytes: audio.length, text: text.trim(), cost, format: fmt };
    } catch (e) {
      if (e instanceof OpenRouterFatal) throw e;
      last = `network: ${e.message}`;
      await sleep(4000 * a);
    } finally {
      clearTimeout(t);
    }
  }
  return { ok: false, reason: last };
}

// Vision → JSON (thumbnail layout, 2026-10-19): one image + an instruction, the model answers JSON only.
// Returns {ok, json, cost} or {ok:false, reason}. Used to find the faces/bodies the lettering must not cover.
export const VISION_MODEL = "google/gemini-3.8-flash";
export async function visionJson({ prompt, imagePath, model = VISION_MODEL, timeoutS = 120, attempts = 3 }) {
  apiKey();
  const ext = path.extname(imagePath).toLowerCase() === ".png" ? "png" : "jpeg";
  const url = `data:image/${ext};base64,${fs.readFileSync(imagePath).toString("base64")}`;
  let last = "";
  for (let a = 1; a <= attempts; a++) {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), timeoutS * 1000);
    try {
      const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: { Authorization: `Bearer ${apiKey()}`, "Content-Type": "application/json", "X-Title": "Survival by Profession pipeline" },
        body: JSON.stringify({ model, temperature: 0, response_format: { type: "json_object" }, usage: { include: true }, max_tokens: 4000, // the default asks for 65k and fails on a low balance
          messages: [{ role: "user", content: [{ type: "text", text: prompt }, { type: "image_url", image_url: { url } }] }] }),
        signal: ctrl.signal,
      });
      const body = await res.text();
      if (!res.ok) {
        last = `${res.status} ${body.slice(0, 300)}`;
        if (res.status === 401 || res.status === 402 || res.status === 403) throw new OpenRouterFatal(last);
        await sleep(3000 * a);
        continue;
      }
      const j = JSON.parse(body);
      const text = j.choices?.[0]?.message?.content || "";
      const m = text.match(/\{[\s\S]*\}/);
      if (!m) { last = `no JSON in answer: ${text.slice(0, 200)}`; continue; }
      return { ok: true, json: JSON.parse(m[0]), cost: j.usage?.cost ?? null };
    } catch (e) {
      if (e instanceof OpenRouterFatal) throw e;
      last = `${e.name === "AbortError" ? "timeout" : "error"}: ${e.message}`;
      await sleep(3000 * a);
    } finally {
      clearTimeout(t);
    }
  }
  return { ok: false, reason: last };
}
