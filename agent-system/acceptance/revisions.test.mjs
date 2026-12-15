import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import {tmpdir} from "node:os";
import {test} from "node:test";
import {roomRoot, video} from "../registry/roots.mjs";
import {createRouter} from "../router/index.mjs";

const id = "H3-E999";
const example = name => fs.readFileSync(path.join(roomRoot(), "rules/outline/example", name + "_v01.md"), "utf8");
const text = example("concept"), bible = example("bible");
const summary = ["--summary", "Đổi kết và giữ lại chiếc thìa."];
const log = [
  "[feedback concept_v01.md] PRIVATE Hà phải tự chọn ở lại.",
  "[approve concept_v02.md] Đồng ý với kết mới.",
  "[approve concept_v03.md] Đồng ý bản đã khôi phục.",
  "[feedback concept_v01.md] Ghi nhớ cho phần tiếp theo.",
  "[feedback concept_v01.md] Quyết định chung.",
  "[feedback concept_v01.md] Góp ý cho cảnh cửa.",
  "[feedback concept_v01.md] Kết cho riêng tập này.",
].map(s => "- 2026-12-14 " + s).join("\n");

function fixture(t) {
  const root = fs.mkdtempSync(path.join(tmpdir(), "SBP S3 "));
  t.after(() => {
    assert.equal(path.dirname(root), path.resolve(tmpdir()));
    assert(path.basename(root).startsWith("SBP S3 "));
    fs.rmSync(root, {recursive: true, force: true});
  });
  const dir = path.join(root, "stories", id + "_example");
  fs.mkdirSync(dir, {recursive: true});
  for (const file of ["tools/handoff.mjs", "tools/handoff", "tools/workspace.mjs"])
    fs.cpSync(path.join(roomRoot(), file), path.join(root, file), {recursive: true});
  const write = (file, body) => fs.writeFileSync(path.join(dir, file), body);
  const read = file => fs.readFileSync(path.join(dir, file), "utf8");
  const run = (args, status = 0, cli = path.join(root, "tools/handoff.mjs")) => {
    const r = spawnSync(process.execPath, [cli, ...args], {cwd: root, encoding: "utf8", timeout: 12000,
      env: {...process.env, SBP_REPO: video, SBP_SCRIPT_ROOM: root}});
    assert.equal(r.status, status, r.stderr + r.stdout);
    return status === 1 ? r.stderr : JSON.parse(r.stdout);
  };
  const save = (rev, action, args, status) => run([id, action, "--by", "editor", "--rev", String(rev), ...args], status);
  const publish = (rev, file, status) => save(rev, file.startsWith("draft") ? "draft" : "outline",
    ["--file", file, ...summary], status);
  write("notes.md", log);
  write("concept_v01.md", text);
  write("bible_v01.md", bible);
  return {dir, write, read, run, save, publish};
}

test("two rounds, independent resume, impact evidence, exact diff and restore as a new approval candidate", t => {
  const {save, run, publish, read, write} = fixture(t);
  assert.equal(run([id]).workflow, "NEW");
  assert.equal(save(0, "begin", ["--phase", "outline", ...summary]).workflow, "OUTLINE_DRAFT");
  assert.equal(publish(1, "concept_v01.md").workflow, "OWNER_REVIEW");
  const feedback = ["--scope", "character", "--target", "Hà", "--note", "1"];
  save(2, "feedback", feedback);
  save(3, "feedback", feedback, 1);
  const route = run(["story.revise", "--story", id], 0, path.join(video, "agent-system/router/route.mjs"));
  assert.equal(route.story.pendingFeedback, 1);
  assert.equal(route.story.bible, "bible_v01.md");
  assert(!JSON.stringify(route).includes("PRIVATE"));
  const {impact} = run([id, "--impact", "Hà"]);
  assert.equal(impact.checks.length, 6);
  assert(impact.checks.every(c => c.anchors.length));
  assert(impact.hits.some(h => h.file === "concept_v01.md" && h.line && h.text.includes("Hà")));
  assert.equal(run([id, "--impact", ".*"]).impact.hits.length, 0);
  const resolve = ["--feedback", "3", "--outcome", "applied", ...summary];
  save(3, "resolve", [...resolve, "--checks", "Chưa thay bản"], 1);
  assert.equal(save(3, "begin", ["--phase", "revision", ...summary]).workflow, "REVISION");
  write("concept_v02.md", text.replace("Bạn bước sang bên.", "Hà ở lại."));
  write("bible_v02.md", bible.replace("Hà trao", "Hà giữ"));
  publish(4, "concept_v02.md");
  save(5, "resolve", resolve, 1);
  save(5, "resolve", [...resolve, "--checks", "Đã rà sáu hướng, điểm nghề phải đối chiếu lại."]);
  const diff = run([id, "--diff", "concept_v01.md", "--to", "concept_v02.md"]).diff;
  assert.match(diff.text.changes, /Hà ở lại/);
  assert.match(diff.bible.changes, /Hà giữ/);
  const approved = save(6, "approve", ["--note", "2"]);
  assert.equal(approved.workflow, "OUTLINE_APPROVED");
  assert.equal(save(7, "begin", ["--phase", "writing", ...summary]).workflow, "WRITING");
  write("draft_v01.md", "You hear the bell.");
  assert.equal(publish(8, "draft_v01.md").workflow, "EDITORIAL_REVIEW");
  save(9, "ready", ["--checks", "Not complete"], 1);
  write("concept_v01.md", "An accidental overwrite");
  const restore = ["--file", "concept_v01.md", ...summary];
  save(8, "restore", restore, 1);
  const restored = save(9, "restore", restore);
  assert.equal(restored.workflow, "OWNER_REVIEW");
  assert(!restored.approval && !restored.draft);
  assert.equal(read("concept_v03.md"), text);
  assert.equal(read("bible_v03.md"), bible);
  assert.equal(read("concept_v01.md"), "An accidental overwrite");
  assert.equal(run([id, "--diff", "concept_v01.md", "--to", "concept_v03.md"]).diff.text.changes, "");
  save(10, "approve", ["--note", "3"]);
  save(11, "restore", ["--file", "draft_v01.md", ...summary], 1);
  const resumed = run([id, "--review"]);
  assert.equal(resumed.approval.line, 3);
  assert.equal(resumed.review.versions.at(-1).restoredFrom, "concept_v01.md");
  assert.equal(resumed.review.decisions.length, 2);
  assert.deepEqual(resumed.review.recheckAfterRestore,
    [{file: "concept_v03.md", from: "concept_v01.md", feedback: [3]}]);
  assert.match(resumed.review.feedback[0].note, /PRIVATE/);
  assert.equal(resumed.review.feedback[0].resolution.file, "concept_v02.md");
  assert.equal(resumed.review.feedback[0].status, "applied");
  assert.deepEqual(resumed.pendingFeedback, []);
});

test("scope controls discovery, feedback stays tied to its original note and cannot edit prose", t => {
  const {save, run, publish, read, write} = fixture(t);
  publish(0, "concept_v01.md");
  for (const [i, scope] of ["series", "channel", "scene", "episode"].entries())
    save(i + 1, "feedback", ["--scope", scope, "--target", "airport", "--note", String(i + 4)]);
  assert.deepEqual(run(["--shared"]).feedback.map(f => f.scope), ["channel"]);
  assert.deepEqual(run(["--shared", "--series", "airport"]).feedback.map(f => f.scope), ["series", "channel"]);
  assert.equal(run(["--shared", "--series", "other"]).feedback.length, 1);
  save(5, "feedback", ["--scope", "other", "--target", "x", "--note", "1"], 1);
  assert.equal(read("concept_v01.md"), text);
  assert.equal(run([id]).workflow, "OWNER_REVIEW");
  write("notes.md", log.replace("Quyết định chung.", "Changed."));
  assert(run([id, "--review"], 2).review.feedback[1].invalid);
  assert(run(["--shared"], 2).feedback[0].invalid);
  assert.equal(run([id], 2).rev, 5);
});

test("restore protects unrecorded files, rejects damaged snapshots and preserves a draft under the same approval", t => {
  const {dir, write, read, save, publish, run} = fixture(t);
  const first = publish(0, "concept_v01.md");
  write("bible_v02.md", "Keep this");
  const args = ["--file", "concept_v01.md", ...summary];
  save(1, "restore", args, 1);
  assert(!fs.existsSync(path.join(dir, "concept_v02.md")));
  assert.equal(read("bible_v02.md"), "Keep this");
  write("concept_v02.md", "Ngày 60.");
  publish(1, "concept_v02.md");
  save(2, "approve", ["--note", "2"]);
  write("draft_v01.md", "One.");
  publish(3, "draft_v01.md");
  write("draft_v02.md", "Two.");
  publish(4, "draft_v02.md");
  const result = save(5, "restore", ["--file", "draft_v01.md", ...summary]);
  assert.equal(result.approval.line, 2);
  assert.equal(read("draft_v03.md"), "One.");
  write("review/snapshots/" + first.outline.sha256, "corrupt");
  save(6, "restore", args, 1);
  run([id, "--diff", "../concept_v01.md", "--to", "concept_v02.md"], 1);
  run([id, "--diff", "concept_v01.md", "--to", "draft_v01.md"], 1);
  assert.equal(run([id]).rev, 6);
  assert(!fs.existsSync(path.join(dir, "concept_v03.md")));
});

test("natural requests keep comparison and restoration separate", () => {
  const router = createRouter();
  for (const [prompt, task] of [["So sánh outline v01 và v02", "story.compare"],
    ["Khôi phục bản v01", "story.restore"], ["Xem lại góp ý", "story.compare"]])
    assert.deepEqual(router.route(prompt).plans.map(p => p.id), [task]);
});
