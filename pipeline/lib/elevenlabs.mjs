// ElevenLabs client — only the two endpoints this channel is allowed to use:
//   POST /v1/sound-generation  (SFX, 0.5–30 s, optional seamless loop)
//   POST /v1/music             (instrumental beds, 3 s – 10 min)
//
// Keys: one per line in `ref & docs/.secrets/Eleven-lab-api-key.txt` (blank lines and `#` comments
// ignored), or env ELEVENLABS_API_KEYS (comma-separated). Each key is its own worker lane
// (× `per_key` from channel.config.json → elevenlabs), so adding keys adds parallelism.
// Jobs are handed out round-robin from one shared queue. A key that fails auth or runs out of
// credits is retired and its job goes back to the queue for the remaining keys.
// Keys are never printed: logs name them by position (#1, #2, …).
import fs from "node:fs";
import path from "node:path";
import { ROOT, sleep, log, loadConfig } from "./common.mjs";

const BASE = "https://api.elevenlabs.io";
const KEY_FILE = path.join(ROOT, "ref & docs", ".secrets", "Eleven-lab-api-key.txt");

export class ElevenFatal extends Error {} // problem with one key (auth / quota)

export function loadKeys() {
  let keys = [];
  if (process.env.ELEVENLABS_API_KEYS) keys = process.env.ELEVENLABS_API_KEYS.split(",");
  else if (process.env.ELEVENLABS_API_KEY) keys = [process.env.ELEVENLABS_API_KEY];
  else if (fs.existsSync(KEY_FILE)) keys = fs.readFileSync(KEY_FILE, "utf8").split(/\r?\n/);
  keys = [...new Set(keys.map((k) => k.trim()).filter((k) => k && !k.startsWith("#")))];
  if (!keys.length) throw new Error(`No ElevenLabs keys: put one key per line in ${KEY_FILE}`);
  return keys.map((value, i) => ({ value, label: `#${i + 1}`, dead: false, done: 0 }));
}

async function post(key, endpoint, body, outPath, { timeoutS = 600, attempts = 4 } = {}) {
  let last = "";
  for (let a = 1; a <= attempts; a++) {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), timeoutS * 1000);
    try {
      const res = await fetch(`${BASE}${endpoint}`, {
        method: "POST",
        headers: { "xi-api-key": key.value, "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: ctrl.signal,
      });
      if (res.ok) {
        const buf = Buffer.from(await res.arrayBuffer());
        fs.mkdirSync(path.dirname(outPath), { recursive: true });
        fs.writeFileSync(outPath, buf);
        return { ok: true, bytes: buf.length, key: key.label };
      }
      const text = await res.text();
      last = `${res.status} ${text.slice(0, 300)}`;
      if (res.status === 401 || res.status === 403 || /authentication_error|invalid_api_key|missing_permissions/.test(text))
        throw new ElevenFatal(`key ${key.label}: ${res.status} auth/permission — ${text.slice(0, 200)}`);
      if (res.status === 402 || /quota_exceeded|insufficient|credits|paid_plan_required/i.test(text)) throw new ElevenFatal(`key ${key.label}: ${/paid_plan_required/.test(text) ? "plan does not include this API (free plan)" : "out of credits"} — ${text.slice(0, 160)}`);
      if (res.status === 400 || res.status === 422) return { ok: false, reason: last }; // bad prompt / params: do not retry
      // 429 (this key's concurrency) / 5xx: back off and retry on the same key
      await sleep(3000 * 2 ** (a - 1) + Math.floor(Math.random() * 1000));
    } catch (e) {
      if (e instanceof ElevenFatal) throw e;
      last = `network: ${e.message}`;
      await sleep(3000 * 2 ** (a - 1));
    } finally {
      clearTimeout(t);
    }
  }
  return { ok: false, reason: last };
}

/** Sound effect. duration 0.5–30 s (null = model decides); loop = seamless loop (ambiences). */
export function soundEffect(key, { text, duration = null, loop = false, influence = 0.45, outPath }) {
  const body = { text, model_id: "eleven_text_to_sound_v2", prompt_influence: influence, loop };
  if (duration) body.duration_seconds = Math.min(30, Math.max(0.5, duration));
  return post(key, "/v1/sound-generation?output_format=mp3_44100_128", body, outPath, { timeoutS: 180 });
}

/** Instrumental music bed. lengthS 3–600. */
export function music(key, { prompt, lengthS = 150, model = "music_v1", outPath }) {
  const body = { prompt, music_length_ms: Math.round(Math.min(600, Math.max(3, lengthS)) * 1000), model_id: model, force_instrumental: true };
  return post(key, "/v1/music?output_format=mp3_44100_128", body, outPath, { timeoutS: 900, attempts: 3 });
}

/**
 * Run jobs over all keys. Lane count = live keys × per_key. worker(job, key) → result.
 * Returns {results, keys}. Throws ElevenFatal only when every key has been retired.
 */
export async function runOnKeys(jobs, worker) {
  const keys = loadKeys();
  const perKey = loadConfig().elevenlabs?.per_key ?? 1;
  const queue = jobs.map((job, i) => ({ job, i }));
  const results = new Array(jobs.length);
  // Round-robin lane order: key1, key2, …, keyN, key1, … so work spreads evenly from the start.
  const lanes = [];
  for (let r = 0; r < perKey; r++) for (const k of keys) lanes.push(k);
  log(`ElevenLabs: ${keys.length} key(s) × ${perKey} = ${lanes.length} lane(s) for ${jobs.length} job(s)`);
  let inFlight = 0;
  await Promise.all(
    lanes.map(async (key) => {
      // An idle lane keeps waiting while others are busy: a job a retired key hands back must
      // still find a live lane.
      while (!key.dead && (queue.length || inFlight)) {
        if (!queue.length) {
          await sleep(250);
          continue;
        }
        const item = queue.shift();
        inFlight++;
        try {
          results[item.i] = await worker(item.job, key);
          key.done++;
        } catch (e) {
          if (!(e instanceof ElevenFatal)) throw e;
          key.dead = true;
          log(`  ⚡ retiring key ${key.label}: ${e.message}`);
          queue.unshift(item); // another key takes it
        } finally {
          inFlight--;
        }
      }
    }),
  );
  if (queue.length) throw new ElevenFatal(`all ${keys.length} key(s) retired; ${queue.length} job(s) not done`);
  log(`ElevenLabs keys: ${keys.map((k) => `${k.label} ${k.dead ? "retired" : "ok"} (${k.done})`).join(" · ")}`);
  return { results, keys };
}

export function logResult(label, r) {
  if (r.ok) log(`✓ ${label} (${(r.bytes / 1024).toFixed(0)} KB, key ${r.key})`);
  else log(`✗ ${label}: ${r.reason}`);
}
