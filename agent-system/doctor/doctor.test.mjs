import {test} from "node:test";
import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import {tmpdir} from "node:os";
import {roomRoot, video} from "../registry/roots.mjs";
import {loadRegistry} from "../registry/index.mjs";
import {inspectHooks, inspectLinks} from "./config.mjs";
import {inspectRoom, inspectStory} from "./sources.mjs";

const room = roomRoot();
const fromV = path.join(video, "agent-system/doctor.mjs"), fromS = path.join(room, "tools/doctor.mjs");
const env = {...process.env, SBP_REPO: video, SBP_SCRIPT_ROOM: room};
const find = (report, id) => report.checks.find(check => check.id === id);
function run(entry, args = [], override = {}) {
  const r = spawnSync(process.execPath, [entry, "--json", ...args], {
    cwd: tmpdir(), env: {...env, ...override}, timeout: 20000, encoding: "utf8",
  });
  assert(!r.error, r.error?.message);
  const report = JSON.parse(r.stdout);
  assert.equal(report.exitCode, r.status, r.stderr);
  assert.equal(report.mode, "read-only");
  return report;
}

function temporary(t) {
  const folder = fs.mkdtempSync(path.join(tmpdir(), "SBP doctor "));
  t.after(() => {
    assert.equal(path.dirname(path.resolve(folder)), path.resolve(tmpdir()));
    assert(path.basename(folder).startsWith("SBP doctor "));
    fs.rmSync(folder, {recursive: true, force: true});
  });
  return folder;
}

test("both entry points agree, separate warnings from errors, and omit story data by default", () => {
  const report = run(fromV);
  assert.equal(report.exitCode, 0, JSON.stringify(report.checks.filter(c => c.status === "error")));
  assert.deepEqual(run(fromS), report);
  const discovery = run(fromS, ["--discovery"]);
  assert.deepEqual(discovery.checks.map(c => c.id), ["roots", "discovery"]);
  assert.deepEqual(find(discovery, "discovery"), find(report, "discovery"));
  assert.equal(run(fromV, ["--discovery", "--story", "H3-E999"]).exitCode, 1);
  assert.equal(find(report, "handoff"), undefined);
  assert.equal(find(report, "room.sync").data.drive.onlineVerified, false);
  assert.equal(find(report, "room.sync").data.matched, 12);
  assert.equal(find(report, "routes").data.routes, Object.keys(JSON.parse(
    fs.readFileSync(path.join(video, "agent-system/task-routes.json"))).routes).length);
  assert.equal(run(fromV, ["--strict"]).exitCode, report.totals.warning ? 2 : 0);
});

test("missing checkouts, mismatched roots and invalid IDs do not pass as healthy", t => {
  const absent = path.join(temporary(t), "missing checkout");
  const missing = run(fromV, [], {SBP_SCRIPT_ROOM: absent});
  assert.equal(missing.exitCode, 1);
  assert.equal(find(missing, "room.sync").status, "skipped");
  assert.notEqual(find(missing, "video.sync").status, "error");
  assert.equal(find(missing, "roots").status, "error");
  assert.equal(run(fromS, [], {SBP_REPO: absent}).error, "video-unavailable");
  const wrong = run(fromV, [], {SBP_REPO: absent});
  assert.equal(find(wrong, "roots").status, "error");
  assert.equal(find(wrong, "room.sync").status, "error");
  assert.equal(run(fromV, ["--story", "../out"]).exitCode, 1);
  assert.equal(run(fromV, ["--fix"]).exitCode, 1);
});

test("hook checks detect missing, malformed, disabled and duplicate registrations without executing commands", t => {
  const root = temporary(t);
  for (const file of [".codex/hooks.json", ".claude/settings.json", ".agents/hooks.json",
    "tools/agent-router.mjs", "tools/sync-agents.mjs"])
    fs.cpSync(path.join(room, file), path.join(root, file));
  assert.deepEqual(inspectHooks(root, "room").issues, []);
  const hooks = JSON.parse(fs.readFileSync(path.join(root, ".claude/settings.json")));
  hooks.hooks.PostToolUse[0].hooks = hooks.hooks.PostToolUse[0].hooks.filter(h => !h.command.includes("--discovery"));
  fs.writeFileSync(path.join(root, ".claude/settings.json"), JSON.stringify(hooks));
  assert(inspectHooks(root, "room").issues.some(issue => issue.includes("--discovery")));
  const file = path.join(root, ".codex/hooks.json");
  const config = JSON.parse(fs.readFileSync(file));
  config.hooks.UserPromptSubmit.push(config.hooks.UserPromptSubmit[0]);
  config.hooks.PostToolUse[0].enabled = false;
  fs.writeFileSync(file, JSON.stringify(config));
  fs.writeFileSync(path.join(root, ".agents/hooks.json"), "{");
  fs.unlinkSync(path.join(root, ".claude/settings.json"));
  const issues = inspectHooks(root, "room").issues;
  assert.equal(issues.filter(issue => issue.includes("PostToolUse")).length, 2);
  assert.equal(issues.length, 5);
});

test("relative link checks ignore external targets, anchors and fenced examples", t => {
  const root = temporary(t);
  fs.writeFileSync(path.join(root, "a.md"), ["[ok](a.md#title) [bad](gone.md) [remote](https://example.com)",
    "~~~", "[ignore](example.md)", "~~~", "[bad](../outside.md)"].join("\n"));
  const links = inspectLinks({documents: {a: {repo: "video", path: "a.md"}}}, {video: {root, states: {}}});
  assert.equal(links.data.checked, 3);
  assert.equal(links.issues.length, 2);
});

test("room manifest omissions are detected independently of successful local comparison", () => {
  const registry = loadRegistry();
  registry.documents.extra = {repo: "room", path: "rules/drive/extra.md"};
  const result = inspectRoom({video, room}, registry);
  assert(result.issues.some(issue => issue.includes("extra.md")));
});

test("optional A5 comparison reads only the selected story and omits editorial text", t => {
  const base = temporary(t);
  const s = path.join(base, "room"), v = path.join(base, "video");
  const story = path.join(s, "stories/H3-E999_test");
  fs.mkdirSync(story, {recursive: true});
  for (const file of ["tools/workspace.mjs", "tools/handoff.mjs", "tools/handoff"])
    fs.cpSync(path.join(room, file), path.join(s, file), {recursive: true});
  for (const file of ["agent-system/handoff.mjs", "agent-system/registry/roots.mjs"])
    fs.cpSync(path.join(video, file), path.join(v, file));
  const roots = {video: v, room: s};
  assert.equal(inspectStory(roots, "H3-E999").warnings.length, 1);
  fs.writeFileSync(path.join(story, "concept_v01.md"), "PRIVATE OUTLINE");
  const saved = spawnSync(process.execPath, [path.join(s, "tools/handoff.mjs"), "H3-E999", "outline",
    "--by", "test", "--rev", "0", "--file", "concept_v01.md", "--summary", "PRIVATE NOTE"]);
  assert.equal(saved.status, 0);
  const check = inspectStory(roots, "H3-E999");
  assert.equal(check.data.stage, "outline");
  assert(!JSON.stringify(check).includes("PRIVATE"));
  fs.writeFileSync(path.join(story, "concept_v01.md"), "Changed");
  assert.equal(inspectStory(roots, "H3-E999").issues.length, 1);
  assert.throws(() => inspectStory(roots, "H3-E998"), /exit 1/);
});

test("video check detects same-size skill drift and preserves the mirror after source loss", t => {
  const root = temporary(t);
  const script = path.join(root, "pipeline/sync-agent-rules.mjs");
  fs.cpSync(path.join(video, "pipeline/sync-agent-rules.mjs"), script);
  const source = path.join(root, "CLAUDE.md"), skill = path.join(root, ".claude/skills/sample/SKILL.md");
  fs.mkdirSync(path.dirname(skill), {recursive: true});
  fs.writeFileSync(source, "project");
  fs.writeFileSync(skill, "alpha");
  const sync = (...args) => spawnSync(process.execPath, [script, ...args], {cwd: root, encoding: "utf8",
    env: {...env, USERPROFILE: root, HOME: root}, timeout: 10000});
  assert.equal(sync().status, 0);
  assert.equal(sync("--check").status, 0);
  fs.writeFileSync(skill, "omega");
  assert.match(sync("--check").stderr, /content differs/);
  fs.unlinkSync(source);
  assert.equal(sync().status, 1);
  assert.match(sync("--check").stderr, /Missing or empty CLAUDE/);
  assert(fs.existsSync(path.join(root, ".agents/rules/claude_part1.md")));
});
