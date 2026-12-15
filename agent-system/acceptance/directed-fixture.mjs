import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { parseScript } from "../../pipeline/lib/script.mjs";
import { checkLayout } from "../../pipeline/lib/layout.mjs";
import { applyBeats } from "../../pipeline/h3/bridge/beats.mjs";

export const run = (cmd, args) => {
  const result = spawnSync(cmd, args, { windowsHide: true, encoding: "utf8", timeout: 120000 });
  assert.equal(result.status, 0, result.error?.message ?? result.stderr + result.stdout);
};

export function compileSample(t, { name, md, notes, real }) {
  const dir = fs.mkdtempSync(path.join(real ? "episodes" : os.tmpdir(), "_h3_demo_" + name + "-"));
  if (real) t.diagnostic(path.resolve(dir));
  else t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const ep = applyBeats(parseScript(md, { stage: "draft" }), notes.scenes);
  const { places, stage, props, loadout, fortify } = checkLayout(ep.front, ep.lines);
  ep.h3 = { places, stage, props, loadout, fortify };
  ep.episode_id = ep.front.story_id;
  const save = (name, obj) => fs.writeFileSync(path.join(dir, name), JSON.stringify(obj, null, 2));
  save("episode.json", ep);
  save("directions.json", notes);
  fs.writeFileSync(path.join(dir, "sample.md"), md);
  run(process.execPath, ["pipeline/dialogue-voices.mjs", dir]);
  run("python", ["pipeline/tts.py", dir, ...(real ? ["--engine", "kokoro"] : ["--estimate"])]);
  if (!real)
    run("ffmpeg", [
      "-v",
      "error",
      "-f",
      "lavfi",
      "-i",
      "anullsrc=r=24000:cl=mono",
      "-t",
      "60",
      path.join(dir, "voice/narration.wav"),
    ]);
  const compile = (...args) =>
    run(process.execPath, [
      "pipeline/h3/compile-scene.mjs",
      dir,
      "--stages-only",
      "--sets-local",
      "--no-dressing",
      ...(real ? [] : ["--estimated-ok"]),
      ...args,
    ]);
  const read = (file) => JSON.parse(fs.readFileSync(path.join(dir, "h3", file)));
  compile();
  return { dir, ep, save, read, compile };
}
