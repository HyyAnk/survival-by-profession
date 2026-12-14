import assert from "node:assert/strict";
import {test} from "node:test";
import {execFileSync, spawnSync} from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {video, roomRoot} from "../roots.mjs";
import {loadRegistry} from "../index.mjs";
import {discover} from "./index.mjs";

const registry = loadRegistry();
function setup(t) {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), "A82 test "));
  t.after(() => {
    assert.equal(path.dirname(base), path.resolve(os.tmpdir()));
    assert(path.basename(base).startsWith("A82 test "));
    fs.rmSync(base, {recursive: true, force: true});
  });
  const roots = {video: path.join(base, "Video"), room: path.join(base, "Script Room")};
  const git = (repo, ...args) => execFileSync("git", ["-C", roots[repo], ...args], {windowsHide: true});
  const put = (repo, file, body = "PRIVATE") => {
    const dest = path.join(roots[repo], file);
    fs.mkdirSync(path.dirname(dest), {recursive: true});
    fs.writeFileSync(dest, body);
  };
  const files = {video: ["pipeline/run.mjs", "pipeline/h3/bridge/capabilities.mjs"],
    room: ["tools/bridge.mjs", "tools/write.mjs", "tools/handoff/model.mjs", "tools/handoff/workflow.mjs", "dashboard/ui.js"]};
  for (const repo of ["video", "room"]) {
    const src = repo === "video" ? video : roomRoot();
    for (const name of files[repo]) put(repo, name, fs.readFileSync(path.join(src, name)));
    put(repo, ".gitignore", "ignored/\n");
    git(repo, "init", "-q");
    git(repo, "add", ".");
    git(repo, "-c", "user.name=Fixture", "-c", "user.email=test@example.invalid", "commit", "-qm", "fixture", "--no-gpg-sign");
  }
  return {roots, git, put, scan: () => discover(registry, roots)};
}

test("A8.2 finds nested and staged gaps in both roots without indexing story or generated files", t => {
  const {put, git, scan} = setup(t);
  const clean = scan();
  assert.deepEqual(clean.issues, []);
  assert.equal(clean.data.counts.new, 0);
  for (const file of ["pipeline/h3/compile/covered.mjs", "episodes/H3-E998/source/script_final.md",
    "node_modules/pkg/index.js", "channel/atlas/build/file.js", ".agents/rules/private.md", "ignored/readme.md",
    "pipeline/test-only.mjs", "pipeline/example.test.mjs", "channel/h2/stage.js"]) put("video", file);
  for (const file of ["stories/H3-E998/notes.md", "rules/repo/new.md", ".local/example.md", "tools/dashboard/owned.mjs"])
    put("room", file);
  put("video", "pipeline/future/cầu nối.mjs");
  put("video", "docs/future/guide.md");
  put("room", "rules/writing/sub/a.md");
  put("room", "tools/new.py");
  git("video", "add", "docs/future/guide.md");
  const before = git("video", "status", "--porcelain");
  const result = scan();
  assert.equal(result.data.counts.new, 4);
  assert.equal(result.data.counts.localOnly, 4);
  assert.deepEqual(result.data.repositories.video.findings.map(f => f.file),
    ["docs/future/guide.md", "pipeline/future/cầu nối.mjs"]);
  assert.deepEqual(result.data.repositories.room.findings.map(f => f.file), ["rules/writing/sub/a.md", "tools/new.py"]);
  assert.deepEqual(scan(), result);
  assert.deepEqual(git("video", "status", "--porcelain"), before);
  assert(!JSON.stringify(result).includes("PRIVATE"));
});

test("A8.2 compares public commands and named features even in registered sources, without executing them", t => {
  const {roots, scan} = setup(t);
  const patch = (repo, file, pattern, value) => {
    const dest = path.join(roots[repo], file);
    const source = fs.readFileSync(dest, "utf8");
    const edited = source.replace(pattern, value);
    assert.notEqual(edited, source);
    fs.writeFileSync(dest, edited);
  };
  patch("video", "pipeline/run.mjs", 'case "demo":', 'case "new-demo":\n // case "fake":');
  patch("video", "pipeline/h3/bridge/capabilities.mjs", "const features = [", 'const features = [\n ["Test", "wind", "test.js"],');
  patch("room", "tools/write.mjs", '"plan", "check"', '"plan", "audit", "check"');
  patch("room", "dashboard/ui.js", "labels={", 'labels={reviewAll:"Test",');
  fs.appendFileSync(path.join(roots.room, "tools/bridge.mjs"), '\nthrow Error("PRIVATE");\ncase "probe":\n');
  const result = scan();
  assert.deepEqual(result.issues, []);
  const all = Object.values(result.data.repositories).flatMap(repo => repo.findings);
  assert.deepEqual(all.map(f => f.name).sort(), ["audit", "demo", "new-demo", "probe", "reviewAll", "wind"]);
  assert.equal(all.find(f => f.name === "demo").reason, "not-detected");
  assert.equal(result.data.counts.localOnly, 0);
  assert.equal(result.data.counts.feature, 6);
});

test("A8.3 warns if a historical gap returns, even when no path is new", t => {
  const {roots, put} = setup(t);
  put("video", "channel/h3/engine/foot-contact.js");
  const result = discover({...registry, forPath: (repo, file) => file.endsWith("/foot-contact.js") ? [] :
    registry.forPath(repo, file)}, roots);
  assert.equal(result.data.counts.new, 0);
  assert.equal(result.data.counts.preexisting, 1);
  assert.equal(result.warnings.length, 1);
  assert.match(result.warnings[0], /foot-contact\.js/);
});

test("missing checkout or unrecognized declarations give partial evidence, never a clean scan", t => {
  const {roots, put} = setup(t);
  put("video", "pipeline/run.mjs", "export default {}");
  put("video", "new-command.mjs");
  const result = discover(registry, {...roots, room: path.join(roots.room, "missing")});
  assert.equal(result.issues.length, 2);
  assert.equal(result.data.counts.new, 1);
  assert(!result.data.repositories.room);
  assert.equal(result.data.counts.feature, 0);
});

test("Doctor strict and the post-edit hook detect a new room module, then recover after removal", t => {
  const {roots, put} = setup(t);
  const agent = path.join(roots.video, "agent-system");
  fs.cpSync(path.join(video, "agent-system"), agent, {recursive: true});
  const run = (file, ...args) => spawnSync(process.execPath, [path.join(agent, file), ...args],
    {env: {...process.env, SBP_REPO: roots.video, SBP_SCRIPT_ROOM: roots.room}, input: "PRIVATE", encoding: "utf8", timeout: 15000});
  const scan = () => run("doctor.mjs", "--discovery", "--strict", "--json");
  put("room", "tools/PRIVATE.mjs");
  const result = scan();
  assert.equal(result.status, 2, result.stderr);
  assert.equal(JSON.parse(result.stdout).checks.find(c => c.id === "discovery").status, "warning");
  for (const flag of ["--discovery", "--discovery-agy"]) {
    const hook = run("router/hook.mjs", flag);
    assert.equal(hook.status, 0);
    assert.match(hook.stdout, /A8\.2/);
    assert(!(hook.stdout + hook.stderr).includes("PRIVATE"));
  }
  fs.unlinkSync(path.join(roots.room, "tools/PRIVATE.mjs"));
  assert.equal(scan().status, 0);
  assert.deepEqual(JSON.parse(run("router/hook.mjs", "--discovery").stdout), {});
});
