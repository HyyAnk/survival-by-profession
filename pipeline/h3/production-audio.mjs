import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { mixProjectAudio } from "../lib/ffmpeg-audio.mjs";
import { encodeMaster } from "./film-mix.mjs";
import { fingerprint, intact, readRecord, saveRecord } from "./production-cache.mjs";

const keyOf = (s) => createHash("sha1").update(s).digest("hex").slice(0, 16);
function cached(file, key, verify) {
  const meta = readRecord(file + ".json");
  return meta?.key === key && intact(file, meta.proof, verify) ? meta : null;
}

// Reuse the input mixes, never individual loudness-normalized parts.
export function audioPlan(cache, chunks, target, verify = false) {
  const parts = chunks.map(({ id, M, videoDir }) => {
    const key = keyOf(JSON.stringify(["pcm-v1", M.audioSig, M.duration, M.fps, M.frames]));
    const file = path.join(cache, "pcm_" + key + ".wav");
    return { key, file, id, model: M, videoDir, hit: !!cached(file, key, verify) };
  });
  const key = keyOf(JSON.stringify(["master-v2", target, parts.map((p) => p.key)]));
  const file = path.join(cache, "audio_" + key + ".m4a");
  return { key, file, parts, target, hit: cached(file, key, verify) };
}

export async function mixParts(plan, { fallback, run, quote, progress }) {
  const wavs = [];
  for (const p of plan.parts) {
    if (!p.hit && !wavs.includes(p.file)) {
      const tmp = p.file + ".mix.wav";
      try {
        try {
          mixProjectAudio({
            srcDir: p.videoDir,
            totalDuration: p.model.duration,
            trimDuration: p.model.frames / p.model.fps,
            outWav: tmp,
          });
        } catch (error) {
          await fallback(p, tmp, error);
        }
        p.model.assertCurrent();
        fs.renameSync(tmp, p.file);
        saveRecord(p.file + ".json", { key: p.key, proof: fingerprint(p.file) });
      } finally {
        fs.rmSync(tmp, { force: true });
      }
    }
    wavs.push(p.file);
    progress(p.id, wavs.length);
  }
  const multiple = wavs.length > 1;
  const master = multiple ? plan.file + ".master.wav" : wavs[0];
  const list = plan.file + ".concat.txt";
  try {
    if (multiple) {
      fs.writeFileSync(list, wavs.map(quote).join("\n") + "\n");
      run("ffmpeg", [
        "-hide_banner",
        "-loglevel",
        "error",
        "-y",
        "-f",
        "concat",
        "-safe",
        "0",
        "-i",
        list,
        "-c",
        "copy",
        master,
      ]);
    }
    const duration = plan.parts.reduce((n, p) => n + p.model.frames, 0) / plan.parts[0].model.fps;
    const mix = await encodeMaster(master, plan.file, duration, plan.target);
    const result = { key: plan.key, mix, proof: fingerprint(plan.file) };
    saveRecord(plan.file + ".json", result);
    return result;
  } finally {
    fs.rmSync(list, { force: true });
    if (multiple) fs.rmSync(master, { force: true });
  }
}
