import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { ROOT, buildMethod, writeJson } from "./common.mjs";
import { productionMethod } from "./production-method.mjs";
import { parseScript } from "./script.mjs";
import { h3Progress } from "./h3-progress.mjs";

const fixture = (name) => fs.readFileSync(path.join(ROOT, "pipeline", "fixtures", name + "_script_final.md"), "utf8");

function tempDir(t) {
  fs.mkdirSync(path.join(ROOT, "scratchpad"), { recursive: true });
  const dir = fs.mkdtempSync(path.join(ROOT, "scratchpad", "sbp-method-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}

test("locked scripts require a supported method matching every declared ID", () => {
  const md = fixture("H3-E904");
  assert.equal(parseScript(md).method, "H3");
  assert.equal(parseScript(fixture("E000")).method, "H2");
  for (const value of ["", "production_method: H2", "production_method: H4", "production_method: H3\nbuild: H2"]) {
    assert.match(parseScript(md.replace("production_method: H3", value)).method, /^INVALID:/);
  }
});

test("stored episodes support versioned IDs and reject conflicting metadata", () => {
  assert.equal(productionMethod({ episode_id: "H3-E904" }), "H3");
  assert.equal(productionMethod({ front: { build: "h2" } }), "H2");
  assert.equal(productionMethod({ episode_id: "H2-E019", method: "H3" }), null);
  assert.equal(productionMethod({ episode_id: "H3-E904", front: { story_id: "H2-E904" } }), null);
  assert.equal(productionMethod({}), null);
});

test("legacy re-ingest, dispatch and direct build reject retired episodes before writing", (t) => {
  const dir = tempDir(t);
  const file = path.join(dir, "script.md");
  fs.writeFileSync(file, fixture("H3-E904").replaceAll("H3", "H1"));
  writeJson(path.join(dir, "episode.json"), { episode_id: "H1-E904", method: "H1" });
  assert.equal(buildMethod(dir), null);
  for (const args of [
    ["ingest.mjs", "--file", file, "--legacy-h2", "--folder", path.relative(path.join(ROOT, "episodes"), dir)],
    ["run.mjs", "status", dir],
    ["build.mjs", dir],
    ["render.mjs", dir, "--notes-only"],
  ]) {
    const result = spawnSync(process.execPath, [path.join(ROOT, "pipeline", args[0]), ...args.slice(1)], { encoding: "utf8" });
    assert.equal(result.status, 2, result.stderr);
    assert.match(result.stderr, /STOP:/);
  }
  assert.deepEqual(fs.readdirSync(dir).sort(), ["episode.json", "script.md"]);
});

test("H3 progress follows compiled scenes and built parts, ignoring unrelated folders", (t) => {
  const dir = tempDir(t);
  assert.equal(h3Progress(dir).chunks, 0);
  const root = path.join(dir, "h3");
  writeJson(path.join(root, "compile_report.json"), { totals: { stages: 4, film_s: 123 } });
  for (const name of ["p01", "p02"]) writeJson(path.join(root, name, "h3_episode.json"), {});
  for (const name of ["p01", "stages"]) {
    fs.mkdirSync(path.join(root, name, "video"), { recursive: true });
    fs.writeFileSync(path.join(root, name, "video", "index.html"), "ok");
  }
  const { stages, duration, chunks, built } = h3Progress(dir);
  assert.deepEqual({ stages, duration, chunks, built }, { stages: 4, duration: 123, chunks: 2, built: 1 });
});
