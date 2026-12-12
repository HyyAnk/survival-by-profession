import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { ROOT, readJson } from "../lib/common.mjs";

function fingerprint(dir) {
  const hash = createHash("sha256");
  const files = fs.readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter(f => f.isFile()).map(f => path.relative(dir, path.join(f.parentPath, f.name)).replaceAll("\\", "/")).sort();
  if (!files.length) throw new Error("Empty engine directory " + dir);
  for (const name of files) {
    const digest = createHash("sha256").update(fs.readFileSync(path.join(dir, name))).digest();
    hash.update(name).update("\0").update(digest);
  }
  return hash.digest("hex");
}

export function verifyDemoEngine(source, built) {
  const hash = fingerprint(source);
  if (hash !== fingerprint(built)) throw new Error("Engine changed during build. Run demo again.");
  return hash;
}

// Never pass an existing production stage to the compiler. Hand-finished stages
// are intentionally kept by compile-scene, even when the source has changed.
export function compileFresh(input, numbers, output) {
  if (!numbers.length || numbers.some(n => !Number.isSafeInteger(n) || n < 1))
    throw new Error("Select a positive scene number");
  if (fs.readdirSync(output).length) throw new Error("Fresh compilation needs an empty directory");
  for (const file of ["episode.json", "timeline.json", "voice/narration.wav"])
    fs.accessSync(path.join(input, file), fs.constants.R_OK);
  execFileSync(process.execPath, [path.join(ROOT, "pipeline/h3/compile-scene.mjs"), input,
    "--out", output, "--scenes", numbers.join(","), "--sets-local", "--stages-only"], { stdio: "inherit" });
  const report = readJson(path.join(output, "compile_report.json"));
  return new Map(numbers.map(n => {
    const stage = report.stages.find(s => s.scene === n);
    if (!stage || stage.kept) throw new Error("Scene " + n + " was not freshly compiled");
    const dir = path.join(output, "stages", stage.id);
    fs.accessSync(path.join(dir, "audio/narration.wav"), fs.constants.R_OK);
    return [n, dir];
  }));
}
