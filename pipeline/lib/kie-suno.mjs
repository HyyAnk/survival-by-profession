// Kie AI · Suno (V6) music: POST /api/v1/jobs/createTask (model "ai-music-api/generate"), poll
// GET /api/v1/jobs/recordInfo?taskId=…, download every track (Suno answers two variations per request).
// Key: ref & docs/.secrets/KieAI-APIkey.txt (never print it). Docs: ref & docs/.secrets/KieAI-Suno.md.
import fs from "node:fs";
import path from "node:path";
import { ROOT, sleep, log } from "./common.mjs";

const BASE = "https://api.kie.ai";
export class KieFatal extends Error {}

function apiKey() {
  const f = path.join(ROOT, "ref & docs", ".secrets", "KieAI-APIkey.txt");
  const k = fs.existsSync(f) && fs.readFileSync(f, "utf8").trim().split(/\r?\n/)[0].trim();
  if (!k) throw new KieFatal(`no Kie AI key in ${f}`);
  return k;
}

async function call(method, p, body) {
  const res = await fetch(BASE + p, {
    method,
    headers: { Authorization: `Bearer ${apiKey()}`, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(60_000),
  });
  const j = await res.json().catch(() => ({ code: res.status, msg: res.statusText }));
  // the HTTP status is 200 even on failure: the body's code tells
  if (j.code === 401 || j.code === 402) throw new KieFatal(`${j.code} ${j.msg}`);
  if (j.code !== 200) throw Object.assign(new Error(`${j.code} ${j.msg}`), { code: j.code });
  return j.data;
}

/** { title, style, negative?, duration?, model?, outBase } → { ok, files: [{ path, duration }], taskId } */
export async function sunoTrack({ title, style, negative, duration, model = "V6", outBase, timeoutS = 900 }) {
  const input = { custom_mode: true, instrumental: true, model, title: title.slice(0, 80), style: style.slice(0, 1000) };
  if (negative) input.negative_tags = negative;
  if (duration) input.duration = Math.max(10, Math.min(360, Math.round(duration)));
  const { taskId } = await call("POST", "/api/v1/jobs/createTask", { model: "ai-music-api/generate", input });
  log(`  suno task ${taskId} (${title})`);
  const t0 = Date.now();
  for (;;) {
    await sleep(10_000);
    const d = await call("GET", `/api/v1/jobs/recordInfo?taskId=${encodeURIComponent(taskId)}`);
    const state = String(d.state || d.status || "").toLowerCase();
    let tracks = d.response?.data || d.resultJson?.data;
    if (!tracks && typeof d.resultJson === "string") try { tracks = JSON.parse(d.resultJson).data; } catch {}
    if (/fail|error/.test(state)) return { ok: false, taskId, reason: d.failMsg || d.errorMessage || state };
    if (/success|complete/.test(state) && tracks?.length) {
      const files = [];
      for (const [i, tr] of tracks.entries()) {
        const url = tr.audio_url || tr.audioUrl;
        if (!url) continue;
        const res = await fetch(url, { signal: AbortSignal.timeout(180_000) });
        if (!res.ok) continue;
        const out = `${outBase}_${String.fromCharCode(97 + i)}.mp3`;
        fs.mkdirSync(path.dirname(out), { recursive: true });
        fs.writeFileSync(out, Buffer.from(await res.arrayBuffer()));
        files.push({ path: out, duration: tr.duration });
      }
      return files.length ? { ok: true, taskId, files } : { ok: false, taskId, reason: "no downloadable track" };
    }
    if (Date.now() - t0 > timeoutS * 1000) return { ok: false, taskId, reason: `no result after ${timeoutS}s (state ${state})` };
  }
}
