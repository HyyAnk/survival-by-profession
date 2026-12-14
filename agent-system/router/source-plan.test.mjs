import {test} from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import {readFileSync} from "node:fs";
import {spawnSync} from "node:child_process";
import {loadRegistry} from "../registry/index.mjs";
import {roomRoot, video} from "../registry/roots.mjs";
import {createRouter} from "./index.mjs";

const registry = loadRegistry();
const router = createRouter();

test("A8.3 covers the original 770 gaps with distinct owners without hiding future additions", () => {
  const baseline = JSON.parse(readFileSync(new URL("../registry/discovery/initial-gaps.json", import.meta.url)));
  assert.equal(baseline.video.length, 770);
  assert.equal(baseline.video.filter(file => file.endsWith(".md")).length, 3);
  for (const file of baseline.video) {
    assert.equal(registry.forPath("video", file).length, 1, file);
    if (file.endsWith(".md")) assert.equal(router.sources("video", [file]).files[0].registration, "document");
  }
  for (const file of ["pipeline/new-command.mjs", "pipeline/h3/new-command.mjs",
    "pipeline/lib/new-command.mjs", "channel/h3/engine/future.js", "pipeline/atlas/w99/new.mjs"])
    assert.deepEqual(registry.forPath("video", file), [], file);
  for (const [file, id] of [
    ["pipeline/h2/part-gates.mjs", "h2.maintenance"], ["pipeline/h3/venue/fit/bindings.mjs", "venue.fit"],
    ["pipeline/h3/venue/site-plan.mjs", "venue.sets"], ["channel/h3/engine/clips/acting.js", "h3.motion"],
    ["channel/h3/engine/face-performance.js", "h3.characters"], ["channel/h3/engine/city-stream.js", "h3.city"],
    ["pipeline/atlas/w44/release.mjs", "world.release"], ["pipeline/remote/bench.ps1", "h3.render"],
    ["channel/h3/engine/steady-pan.js", "h3.camera"], ["pipeline/lib/loudness.mjs", "h3.audio"],
    ["Mo Kho 3D.bat", "world.kit"], ["channel/audio/WISHLIST.md", "h3.audio"]
  ]) assert.deepEqual(registry.forPath("video", file), [id], file);
});

test("A8.3 maintenance guidance follows engineering work, separately from assessment and editorial tasks", () => {
  for (const task of router.list()) {
    const plan = router.lookup(task.id);
    const refs = plan.required.filter(doc => doc.id === "architecture-maintenance");
    assert.equal(refs.length, Number(task.mode === "edit" && task.roles.includes("ENGINEER")), task.id);
  }
  assert.equal(router.route("Cập nhật dữ liệu kiến trúc").plans[0].id, "ops.maintain");
  assert.equal(router.route("Đánh giá ảnh hưởng kiến trúc").plans[0].mode, "inspect");
  assert.equal(router.route("Đừng cập nhật bản đồ hệ thống").status, "unknown");
});

test("A8.3 links paths to live tasks, documents and downstream consumers across projects", () => {
  const plan = router.sources("video", ["channel\\h3\\engine\\foot-contact.js", "channel/h3/mocap/SOURCES.md",
    "./channel/h3/engine/foot-contact.js", "channel/h3/engine/clips/acting.js"]);
  assert.equal(plan.mode, "inspect");
  assert.equal(plan.status, "matched");
  assert.deepEqual(plan.files.map(f => f.registration), ["source", "document", "directory"]);
  assert(plan.files[1].referencedBy.includes("animation.motion"));
  assert.equal(plan.components.length, 1);
  const [owner] = plan.components;
  assert.equal(owner.id, "h3.motion");
  assert(owner.routes.includes("animation.motion"));
  assert(owner.consumers.includes("h3.scene-compiler"));
  assert(owner.affected.includes("room.dashboard"));
  const [mirror] = router.sources("room", ["rules/repo/series-sequel-h3.md"]).files;
  assert.deepEqual(mirror.document.original, {repo: "video", path: "docs/series-sequel-h3.md"});
  assert(mirror.referencedBy.includes("story.write"));
  assert.equal(router.sources("room", ["rules/owner_notes.md"]).status, "review");
  assert.equal(router.sources("room", ["rules/writing/new.md"]).files[0].registration, "missing-document");
  const story = router.sources("room", ["stories/H3-E999/notes.md", ".local/reader-example/story.md"]);
  assert(story.files.every(f => f.registration === "outside-scan"));
  assert.equal(router.sources("video", ["agent-system/components.json"]).files[0].registration, "source");
});

test("A8.3 both CLI entry points agree, returning review for unknown paths and rejecting invalid input", () => {
  const room = roomRoot();
  const invoke = (script, ...args) => spawnSync(process.execPath, [script, "--source", ...args],
    {encoding: "utf8", windowsHide: true, timeout: 5000, env: {...process.env, SBP_REPO: video, SBP_SCRIPT_ROOM: room}});
  const v = path.join(video, "agent-system/router/route.mjs");
  const s = path.join(room, "tools/agent-router.mjs");
  const fromV = invoke(v, "room", "dashboard/ui.js"), fromS = invoke(s, "room", "dashboard/ui.js");
  assert.equal(fromV.status, 0, fromV.stderr);
  assert.equal(fromS.status, 0, fromS.stderr);
  assert.equal(fromV.stdout, fromS.stdout);
  assert.equal(JSON.parse(fromV.stdout).components[0].id, "room.dashboard");
  const missing = invoke(v, "video", "future/file.mjs");
  assert.equal(missing.status, 2);
  assert.equal(JSON.parse(missing.stdout).files[0].registration, "missing-owner");
  for (const args of [["video"], ["other", "a"], ["room", "../a"], ["room", "C:\\a"], ["video", "--story", "H3-E999"]])
    assert.equal(invoke(v, ...args).status, 1, args.join(" "));
});
