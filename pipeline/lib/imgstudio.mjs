// IMG Studio API client: generate / edit with reference images, primary → fallback model,
// stable idempotency keys, retry with backoff, immediate download.
// Docs: ref & docs/.secrets/img-studio-api-v1.md
import fs from "node:fs";
import path from "node:path";
import { ROOT, loadConfig, sha, sleep, log } from "./common.mjs";
import { generateImageMuse, museLanes } from "./muse.mjs";

const cfg = loadConfig().image;

// episode.json → image_backend: "muse" draws through the local Muse2API instead (scripts set the env from the episode)
export const museBackend = () => (process.env.SBP_IMAGE_BACKEND || cfg.backend) === "muse";
export function useEpisodeBackend(ep) {
  if (ep?.image_backend && !process.env.SBP_IMAGE_BACKEND) process.env.SBP_IMAGE_BACKEND = ep.image_backend;
  if (museBackend()) log(`image backend: Muse2API (${museLanes()} lane(s))`);
}

export class FatalApiError extends Error {}

// Several keys (one per line in the key file, or comma-separated in the env var; "#" lines are comments): each
// key gets its own lanes (cfg.concurrency_per_key) and its own 429 pause. The site rate-limits per ACCOUNT, so
// keys of different accounts add speed, keys of one account share one limit. A job keeps one key for all its
// retries (idempotency keys and the result file belong to that account). A key answering 401/402 is retired.
let keyState;
function keys() {
  if (keyState) return keyState;
  let raw = process.env[cfg.key_env];
  if (!raw) {
    const p = path.join(ROOT, cfg.key_file);
    if (!fs.existsSync(p)) throw new FatalApiError(`No API key: set ${cfg.key_env} or create ${cfg.key_file}`);
    raw = fs.readFileSync(p, "utf8");
  }
  const list = [...new Set(raw.split(/[\r\n,]+/).map((x) => x.trim()).filter((x) => x && !x.startsWith("#")))];
  if (!list.length) throw new FatalApiError(`No API key in ${cfg.key_file}`);
  keyState = list.map((key, i) => ({ key, n: i + 1, busy: 0, pauseUntil: 0, dead: false }));
  return keyState;
}
export function apiKey() {
  return keys()[0].key;
}
/** parallel lanes for a run: concurrency_per_key × live keys (older configs: concurrency) */
export function laneCount() {
  if (museBackend()) return museLanes();
  return (cfg.concurrency_per_key || cfg.concurrency) * keys().filter((k) => !k.dead).length;
}
function pickKey() {
  const live = keys().filter((k) => !k.dead);
  if (!live.length) throw new FatalApiError("every API key was refused (401/402: check the keys / balance)");
  return live.reduce((a, b) => (b.busy < a.busy ? b : a));
}

function authHeaders(extra = {}, k = keys()[0]) {
  return { Authorization: `Bearer ${k.key}`, ...extra };
}

async function fetchWithTimeout(url, opts, timeoutS = cfg.timeout_s) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutS * 1000);
  try {
    return await fetch(url, { ...opts, signal: ctrl.signal });
  } finally {
    clearTimeout(t);
  }
}

function mimeOf(p) {
  const ext = path.extname(p).toLowerCase();
  return ext === ".png" ? "image/png" : ext === ".webp" ? "image/webp" : "image/jpeg";
}

/** One HTTP call (generate or edit). Returns {status, body}. */
async function callOnce({ providerId, prompt, refs, aspect, resolution, quality, idemKey, k }) {
  if (refs.length) {
    const fd = new FormData();
    for (const r of refs) fd.append("images", new Blob([fs.readFileSync(r)], { type: mimeOf(r) }), path.basename(r));
    fd.append("prompt", prompt);
    fd.append("provider_id", providerId);
    fd.append("aspect_ratio", aspect);
    fd.append("resolution", resolution);
    fd.append("quality", quality);
    const res = await fetchWithTimeout(`${cfg.base_url}/api/v1/images/edit`, {
      method: "POST",
      headers: authHeaders({ "Idempotency-Key": idemKey }, k),
      body: fd,
    });
    return { status: res.status, body: await res.json().catch(() => ({})) };
  }
  const res = await fetchWithTimeout(`${cfg.base_url}/api/v1/images/generate`, {
    method: "POST",
    headers: authHeaders({ "Idempotency-Key": idemKey, "Content-Type": "application/json" }, k),
    body: JSON.stringify({ prompt, provider_id: providerId, aspect_ratio: aspect, resolution, quality, background: "opaque" }),
  });
  return { status: res.status, body: await res.json().catch(() => ({})) };
}

async function download(urlPath, outPath, k) {
  const url = urlPath.startsWith("http") ? urlPath : `${cfg.base_url}${urlPath}`;
  const withFmt = url + (url.includes("?") ? "&" : "?") + "format=jpg";
  const res = await fetchWithTimeout(withFmt, { headers: authHeaders({}, k) }, 120);
  if (!res.ok) throw Object.assign(new Error(`download ${res.status}`), { status: res.status });
  const buf = Buffer.from(await res.arrayBuffer());
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, buf);
  return buf.length;
}

/**
 * Try one provider with retries. Returns result object, or {failed:true, reason} for a
 * non-retryable refusal (caller falls back). Throws FatalApiError for auth/balance problems.
 */
// 429 = "slow down", not "this model failed": all lanes pause briefly, and the job retries on the
// same model (up to MAX_RATE_WAITS) instead of burning its attempts and jumping to the fallback.
const MAX_RATE_WAITS = 12;
async function gate(k) {
  while (Date.now() < k.pauseUntil) await sleep(k.pauseUntil - Date.now() + Math.floor(Math.random() * 400));
}

// Circuit breaker: a provider that keeps answering 5xx (outage upstream — each failure can take
// minutes) is skipped for the rest of this run after BREAKER_TRIP consecutive failures.
const BREAKER_TRIP = 3;
const health = new Map(); // provider_id → consecutive 5xx/network failures
const isDown = (p) => (health.get(p.provider_id) || 0) >= BREAKER_TRIP;
function markFail(p) {
  const n = (health.get(p.provider_id) || 0) + 1;
  health.set(p.provider_id, n);
  if (n === BREAKER_TRIP) log(`  ⚡ ${p.label} failed ${n}× in a row — skipping it for the rest of this run`);
}

async function tryProvider(provider, job) {
  let k = pickKey();
  k.busy++;
  try {
    return await tryProviderWith(provider, job, () => k, (nk) => { k.busy--; k = nk; k.busy++; });
  } finally {
    k.busy--;
  }
}

async function tryProviderWith(provider, job, curKey, swapKey) {
  const refs = job.refs.slice(0, provider.max_refs);
  let keySuffix = 0;
  let lastReason = "";
  let rateWaits = 0;
  for (let attempt = 1; attempt <= provider.attempts; ) {
    if (isDown(provider)) return { failed: true, reason: lastReason || "provider marked down (circuit breaker)" };
    const k = curKey();
    await gate(k);
    const idemKey = `${job.idemBase}-${sha(provider.provider_id, 6)}-k${keySuffix}`.slice(0, 120);
    let r;
    try {
      const prompt = typeof job.prompt === "function" ? job.prompt(refs.length) : job.prompt;
      r = await callOnce({ providerId: provider.provider_id, prompt, refs, aspect: job.aspect, resolution: job.resolution, quality: job.quality, idemKey, k });
    } catch (e) {
      lastReason = `network: ${e.message}`;
      markFail(provider);
      log(`  … ${path.basename(job.outPath)} ${provider.label} ${lastReason}, retry ${attempt}/${provider.attempts}`);
      await sleep(backoff(attempt));
      attempt++;
      continue;
    }
    const msg = r.body?.error || r.body?.message || "";
    if (r.status === 200 && r.body?.url) {
      try {
        const bytes = await download(r.body.url, job.outPath, k);
        health.set(provider.provider_id, 0);
        return { ok: true, provider: provider.label, provider_id: provider.provider_id, image_id: r.body.id, cost_vnd: r.body.cost_vnd ?? 0, reused: !!r.body.reused, bytes, refs_used: refs.length, key: k.n, balance_vnd: r.body.balance_vnd };
      } catch (e) {
        lastReason = `download failed (${e.status || e.message})`;
        keySuffix++; // retention expired or broken file: start a fresh task
        attempt++;
        continue;
      }
    }
    if (r.status === 202) {
      await sleep(r.body?.retry_after_ms || 2500);
      continue; // still processing, same key, not an attempt
    }
    if (r.status === 401 || r.status === 402) {
      k.dead = true;
      const live = keys().filter((x) => !x.dead);
      if (!live.length) throw new FatalApiError(`${r.status} ${msg} (check API key / balance)`);
      log(`  ⚠ API key #${k.n} refused (${r.status} ${msg}) — retired; ${live.length} key(s) left`);
      swapKey(pickKey());
      continue; // same task on another key (another account: fresh idempotency space)
    }
    if (r.status === 409) {
      lastReason = `409 key failed earlier: ${msg}`;
      keySuffix++;
      attempt++;
      continue;
    }
    if (r.status === 429 && rateWaits < MAX_RATE_WAITS) {
      rateWaits++;
      const wait = Math.min(60000, 5000 * 1.5 ** (rateWaits - 1)) + Math.floor(Math.random() * 2000);
      k.pauseUntil = Math.max(k.pauseUntil, Date.now() + 4000);
      if (rateWaits % 3 === 1) log(`  … ${path.basename(job.outPath)} rate-limited${keys().length > 1 ? ` (key #${k.n})` : ""}, waiting ${(wait / 1000).toFixed(0)}s (${rateWaits}/${MAX_RATE_WAITS})`);
      await sleep(wait);
      continue; // same key, not an attempt
    }
    if (r.status === 429 || r.status >= 500) {
      lastReason = `${r.status} ${msg}`;
      if (r.status >= 500) markFail(provider);
      log(`  … ${path.basename(job.outPath)} ${provider.label} ${r.status}, retry ${attempt}/${provider.attempts}`);
      await sleep(backoff(attempt, 4000));
      attempt++;
      continue;
    }
    // 400/403/404/410/413 → this provider refuses this job; go to fallback.
    return { failed: true, reason: `${r.status} ${msg}` };
  }
  return { failed: true, reason: lastReason || "attempts exhausted" };
}

function backoff(attempt, base = 4000) {
  return base * 2 ** (attempt - 1) + Math.floor(Math.random() * 1500);
}

/**
 * Generate one image. job = {prompt: string | (refsUsed:number)=>string, refs?:string[], outPath, idemBase, aspect?, resolution?, quality?, providers?: "all"|"primary"|"fallback"|label|provider_id}
 */
export async function generateImage(job) {
  // job.backend "imgstudio": skip Muse for pictures it refuses anyway (H3 trailer cover art, owner OK 2026-10-26)
  if (!museBackend() || job.backend === "imgstudio") return generateImageStudio(job);
  // owner 2026-10-24: Muse first (1 try + 2 retries, image.muse.attempts); only a picture Muse failed on every attempt goes to
  // imgstudio. SBP_NO_FALLBACK=1 (or image.muse.fallback: false) keeps it Muse-only.
  const m = await generateImageMuse({ aspect: cfg.aspect_ratio, ...job });
  if (m.ok || cfg.muse?.fallback === false || process.env.SBP_NO_FALLBACK) return m;
  log(`  ! ${path.basename(job.outPath)} Muse failed ${m.reasons.length}× → imgstudio fallback`);
  const r = await generateImageStudio(job);
  return { ...r, fallback_used: true, reasons: [...m.reasons, ...(r.reasons || [])] };
}

async function generateImageStudio(job) {
  const j = {
    refs: [],
    aspect: cfg.aspect_ratio,
    resolution: cfg.resolution,
    quality: cfg.quality,
    ...job,
  };
  // Chain: primary → fallbacks[0] → fallbacks[1] … ; `providers` may pin one ("primary" | a label | a provider_id).
  // job.chain: an own provider list for one-off art (e.g. the TV-show key art on Nano Banana Pro)
  const chain = j.chain || [cfg.primary, ...cfg.fallbacks];
  const order = !j.providers || j.providers === "all" ? chain : j.providers === "fallback" ? cfg.fallbacks : chain.filter((p) => p === cfg.primary ? j.providers === "primary" : p.label === j.providers || p.provider_id === j.providers);
  const reasons = [];
  for (const p of order) {
    const r = await tryProvider(p, j);
    if (r.ok) return { ...r, fallback_used: p !== cfg.primary, reasons };
    reasons.push(`${p.label}: ${r.reason}`);
    log(`  ! ${path.basename(j.outPath)} ${p.label} failed: ${r.reason}`);
  }
  return { ok: false, reasons };
}

export async function listProviders() {
  const res = await fetchWithTimeout(`${cfg.base_url}/api/v1/providers`, { headers: authHeaders() }, 60);
  return (await res.json()).providers;
}
