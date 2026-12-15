// An input signature describes what to render. A separate digest identifies the actual
// output, including a re-capture under the same signature after --force.
import fs from "node:fs";
import path from "node:path";
import { createHash, randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { verifyOutputMp4 } from "./verify-render.mjs";

export function saveRecord(file, data) {
  const tmp = file + "." + randomUUID() + ".tmp";
  try {
    fs.writeFileSync(tmp, JSON.stringify(data, null, 1) + "\n", { flag: "wx", flush: true });
    fs.renameSync(tmp, file);
  } finally {
    fs.rmSync(tmp, { force: true });
  }
}

export function readRecord(file) {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch (e) {
    if (e.code === "ENOENT" || e instanceof SyntaxError) return null;
    throw e;
  }
}

function stamp(file) {
  const stat = fs.statSync(file);
  return { size: stat.size, mtimeMs: stat.mtimeMs, ctimeMs: stat.ctimeMs };
}

export function fingerprint(file) {
  const before = stamp(file);
  const hash = createHash("sha256");
  const buf = Buffer.allocUnsafe(1024 * 1024);
  const fd = fs.openSync(file, "r");
  try {
    for (let n; (n = fs.readSync(fd, buf, 0, buf.length)) > 0;) hash.update(buf.subarray(0, n));
  } finally {
    fs.closeSync(fd);
  }
  if (!unchanged(file, before)) throw new Error("File changed while reading " + file);
  return { ...before, sha256: hash.digest("hex") };
}
function unchanged(file, proof) {
  const now = stamp(file);
  return now.size === proof.size && now.mtimeMs === proof.mtimeMs && now.ctimeMs === proof.ctimeMs;
}
export function intact(file, proof, verify = false) {
  if (!proof || !/^[a-f0-9]{64}$/.test(proof.sha256) || !fs.existsSync(file)) return false;
  if (!verify && unchanged(file, proof)) return true;
  return fs.statSync(file).size === proof.size && fingerprint(file).sha256 === proof.sha256;
}

export function recordBlock(cache, block, extra = {}) {
  const { chunk, f0, f1, places, lines: sig, hash } = block;
  const proof = fingerprint(path.join(cache, hash + ".mp4"));
  saveRecord(path.join(cache, hash + ".json"), { chunk, f0, f1, places, sig, proof, ...extra });
  return proof;
}

// Legacy sidecars have a signature but no output digest. Validate streams and
// packet count once before promoting them. A broken sidecar is never a hit.
export function cachedBlock(cache, block, model, { verify = false, dry = false } = {}) {
  const file = path.join(cache, block.hash + ".mp4");
  if (!fs.existsSync(file)) return {};
  const meta = readRecord(path.join(cache, block.hash + ".json"));
  if (!Array.isArray(meta?.sig) || JSON.stringify(meta.sig) !== JSON.stringify(block.lines))
    return { error: "missing or invalid block signature" };
  if (meta.proof)
    return intact(file, meta.proof, verify) ? { proof: meta.proof } : { error: "block checksum mismatch" };
  const frames = block.f1 - block.f0;
  try {
    verifyOutputMp4(file, { width: model.W, height: model.H, fps: model.fps, frames, expectAudio: false });
    const packets = execFileSync(
      "ffprobe",
      [
        "-v",
        "error",
        "-select_streams",
        "v:0",
        "-count_packets",
        "-show_entries",
        "stream=nb_read_packets",
        "-of",
        "csv=p=0",
        file,
      ],
      { encoding: "utf8" },
    );
    if (Number(packets) !== frames) return { error: "incomplete legacy block" };
  } catch (error) {
    return { error: "invalid legacy block: " + error.message.slice(0, 180) };
  }
  return { proof: dry ? fingerprint(file) : recordBlock(cache, block) };
}

export function deliveryKey(blocks, audio) {
  if (!audio?.sha256 || blocks.some((b) => !b.proof?.sha256)) return null;
  return createHash("sha256")
    .update(JSON.stringify([blocks.map((b) => [b.chunk, b.hash, b.f1 - b.f0, b.proof.sha256]), audio.sha256]))
    .digest("hex");
}

export function sameDelivery(man, file, key, verify = false) {
  return !!key && key === man?.final?.delivery && intact(file, man.final, verify);
}

// The old film remains at its original path until a verified candidate is ready.
// Sidecars have their own source stamps so an interrupted publication is detectable.
export function publishFilm(next, final, report, keepOld) {
  if (!["pass", "review"].includes(report.status)) throw new Error("QA scan incomplete. Previous final preserved.");
  if (keepOld && fs.existsSync(final)) {
    const prev = final.replace(/\.mp4$/i, ".prev.mp4");
    const tmp = prev + "." + randomUUID() + ".tmp";
    try {
      fs.copyFileSync(final, tmp);
      fs.renameSync(tmp, prev);
    } finally {
      fs.rmSync(tmp, { force: true });
    }
  }
  fs.renameSync(next, final);
  saveRecord(final + ".qa.json", { ...report, file: final });
  fs.rmSync(next + ".qa.json", { force: true });
}
