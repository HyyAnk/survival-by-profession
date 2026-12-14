// Explicit local acceptance run. Requires the hospital plan and recorded H3-E902 fixture.
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {spawnSync} from "node:child_process";
import fs from "node:fs";
import {tmpdir} from "node:os";
import path from "node:path";
import {test} from "node:test";
import {verifyDemoEngine} from "../../pipeline/h3/demo-source.mjs";
import {video} from "../registry/roots.mjs";
import {createRouter} from "../router/index.mjs";

const router = createRouter();
const json = file => JSON.parse(fs.readFileSync(file, "utf8"));
const hashes = files => files.map(file => createHash("sha256").update(fs.readFileSync(file)).digest("hex"));

function cli(...args) {
  const result = spawnSync(process.execPath, args, {cwd: video, encoding: "utf8", windowsHide: true,
    timeout: 900000, maxBuffer: 32 * 1024 * 1024});
  if (result.error) assert.fail(result.error.message + "\n" + (result.stdout + result.stderr).slice(-2400));
  assert.equal(result.status, 0, (result.stdout + result.stderr).slice(-2400));
  return result.stdout;
}

test("hospital: compare the current plan before measuring the proposed variant", t => {
  const route = router.route("Từ sảnh có nhìn thấy người trên tầng ba không?");
  assert.deepEqual(route.plans.map(p => [p.id, p.mode]), [["story.feasibility", "inspect"]]);
  const script = path.join(video, "pipeline/h3/venue/fit/fixtures/script.json");
  const plan = path.join(video, "episodes/_venue_hospital/h3/clean/plan.json");
  const before = hashes([script, plan]);
  t.after(() => assert.deepEqual(hashes([script, plan]), before));
  const run = (command, input) => JSON.parse(cli("pipeline/h3/venue-fit.mjs", command, script, input));
  const hospital = report => report.sites.find(site => site.site === "ALD-hospital");
  const current = run("compare", plan);
  assert.equal(current.ready, false);
  assert.equal(hospital(current).selected, null);
  const scene = hospital(current).candidates[0].scenes.find(s => s.scene === 1);
  const size = scene.checks.find(c => c.kind === "roomSize");
  assert.equal(size.status, "fail");
  assert.deepEqual(size.evidence.required, {width: 18, depth: 14});
  assert.deepEqual([size.evidence.available.width, size.evidence.available.depth], [12, 8]);

  const temp = fs.mkdtempSync(path.join(tmpdir(), "SBP rehearsal "));
  t.after(() => {
    assert.equal(path.dirname(path.resolve(temp)), path.resolve(tmpdir()));
    assert(path.basename(temp).startsWith("SBP rehearsal "));
    fs.rmSync(temp, {recursive: true, force: true});
  });
  const file = path.join(temp, "variants.json");
  fs.writeFileSync(file, JSON.stringify(run("variants", plan)), {flag: "wx"});
  const measured = run("rehearse", file);
  const candidate = hospital(measured).candidates[0];
  const sight = candidate.scenes.find(s => s.scene === 1).proof.sightlines.find(s => s.from === 1 && s.to === 3);
  assert.equal(sight.bidirectional, true);
  assert(sight.panes.length > 0);
  assert.equal(measured.ready, false);
  t.diagnostic("ALD-hospital · 12 × 8 m < 18 × 14 m · variant " + candidate.id +
    " · floors 1 ↔ 3 through " + sight.panes.join(", ") + " · ready=false");
});

test("H3-E902: package scene 4 from the recording in a new demo directory", t => {
  const route = router.route("Dựng thử cảnh 4 của H3-E902, không render cả tập");
  assert.deepEqual(route.plans.map(p => p.id), ["production.preview"]);
  const episodes = path.join(video, "episodes");
  const source = path.join(episodes, "H3-E902_s3_fixture");
  const files = ["episode.json", "timeline.json", "voice/narration.wav"].map(f => path.join(source, f));
  const before = hashes(files);
  t.after(() => assert.deepEqual(hashes(files), before));
  assert.equal(json(files[0]).episode_id, "H3-E902");
  const prior = new Set(fs.readdirSync(episodes));
  const output = cli("pipeline/run.mjs", "demo", source, "--scene", "4", "--build-only");
  assert.match(output, /HyperFrames check PASSED/);
  const name = /_h3_demo_s4-[a-zA-Z0-9_-]+/.exec(output)?.[0];
  assert(name && !prior.has(name), "Expected a fresh demo folder");
  const dir = path.join(episodes, name);
  const report = json(path.join(dir, "demo.json"));
  assert.deepEqual([report.episode, report.scene], ["H3-E902", 4]);
  const stage = path.resolve(dir, report.stage);
  assert(stage.startsWith(dir + path.sep));
  const engine = verifyDemoEngine(path.join(video, "channel/h3/engine"), path.join(stage, "video/assets/h3"));
  assert.equal(report.engine, engine);
  const compile = json(path.join(dir, "source/compile_report.json"));
  const selected = compile.stages.find(s => s.scene === 4);
  assert.equal(selected.part, 1);
  assert.equal(selected.cam_errors, 0);
  assert(Math.abs(selected.end - selected.start - report.duration) < 0.01);
  assert(report.duration > 0 && report.shots > 0 && report.dialogue > 0);
  assert.equal(report.visemes, report.dialogue);
  assert(!fs.existsSync(path.join(stage, "renders/demo.mp4")));
  t.diagnostic(JSON.stringify({name, ...report, sceneGaps: selected.gaps.length, partGaps: compile.gaps.length}));
  for (const gap of selected.gaps) t.diagnostic(gap.what);
});
