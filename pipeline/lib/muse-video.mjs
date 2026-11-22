// Muse2API video client (H3 trailers): POST /v1/videos with reference images + roles, poll, save the mp4.
// Roles Muse accepts: character | scene | background | first_frame | reference. Clips are 1–10 s (Muse decides the real
// length) and carry no on-screen text: every word on screen is set in code by the trailer builder.
import fs from "node:fs";
import path from "node:path";
import { cfg, call, dataUrl } from "./muse.mjs";
import { sleep, log } from "./common.mjs";

/** job = { prompt, refs: [{ path, role }], duration?, aspect?, outPath, attempts?, timeout_s? } */
export async function generateVideoMuse(j) {
  const refs = (j.refs || []).slice(0, 8);
  const attempts = j.attempts || cfg.attempts;
  const timeout = (j.timeout_s || 900) * 1000;
  const reasons = [];
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      const body = { prompt: j.prompt, duration: j.duration || 6, aspect_ratio: j.aspect || "9:16", prompt_language: "en" };
      if (refs.length) {
        body.reference_images = refs.map((r) => dataUrl(r.path));
        body.reference_roles = refs.map((r) => r.role || "reference");
      }
      const task = await call("POST", "/v1/videos", body);
      const t0 = Date.now();
      let t;
      for (;;) {
        await sleep(8000);
        t = await call("GET", `/v1/videos/${task.id}`);
        if (t.status === "completed" || t.status === "failed") break;
        if (Date.now() - t0 > timeout) throw new Error(`no result after ${timeout / 1000}s`);
      }
      if (t.status === "failed") throw new Error(t.error || "failed");
      const url = t.url || t.video?.url || t.result?.url;
      const res = await fetch(url.startsWith("http") ? url : cfg.base_url + url, { signal: AbortSignal.timeout(180_000) });
      if (!res.ok) throw new Error(`download ${res.status}`);
      fs.mkdirSync(path.dirname(j.outPath), { recursive: true });
      fs.writeFileSync(j.outPath, Buffer.from(await res.arrayBuffer()));
      return { ok: true, id: task.id, account: t.account, elapsed_s: t.elapsed, bytes: fs.statSync(j.outPath).size, reasons };
    } catch (e) {
      reasons.push(`Muse video #${attempt}: ${e.message}`);
      log(`  ! ${path.basename(j.outPath)} Muse video attempt ${attempt} failed: ${e.message}`);
      if (attempt < attempts) await sleep((e.status === 429 ? 30000 : 10000) * attempt);
    }
  }
  return { ok: false, reasons };
}
