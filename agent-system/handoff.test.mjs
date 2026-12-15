import {test} from "node:test";
import assert from "node:assert/strict";
import {spawnSync, spawn} from "node:child_process";
import fs from "node:fs";
import {createHash} from "node:crypto";
import {tmpdir} from "node:os";
import path from "node:path";
import {roomRoot, video} from "./registry/roots.mjs";
import {reviewedSample} from "./acceptance/writing-fixture.mjs";

const id = "H3-E999", final = id + "_script_final.md", drive = "exampleDriveFile123";

const {draft, review: fightReview} = reviewedSample(["---", "story_id: " + id, "production_method: H3", "status: draft",
  "world: {id: W01}", "parts: [1,2,3,4,5,6,7,8,9,10]", "combat: {level: ORDINARY}",
  "mass_kill: [{day: 21}, {day: 49}]", "---", "The last ferry returns.",
  ...Array(10).fill("You reach the pier. [FIGHT]"), "@ STATUS", "> SCORECARD"].join("\n"));
const locked = draft.replace("status: draft", "status: locked\nlocked_on: 2026-12-14\nversion: v01");
const notes = ["- 2026-12-14 [approve concept_v01.md] Duyệt đề cương.",
  "- 2026-12-14 [lock draft_v01.md] Khóa bản này.",
  "- 2026-12-14 [deliver " + final + "] " + drive + " tracker row 12",
  "- 2026-12-14 [reopen concept_v01.md] Mở lại phần kết."].join("\n");

function sandbox(t) {
  const base = fs.mkdtempSync(path.join(tmpdir(), "SBP handoff "));
  t.after(() => {
    assert.equal(path.dirname(path.resolve(base)), path.resolve(tmpdir()));
    assert(path.basename(base).startsWith("SBP handoff "));
    fs.rmSync(base, {recursive: true, force: true});
  });
  const room = path.join(base, "Moved Room"), v = path.join(base, "Moved Video");
  const story = path.join(room, "stories", id + "_pilot_port");
  fs.mkdirSync(story, {recursive: true});
  for (const file of ["tools/workspace.mjs", "tools/agent-router.mjs", "tools/handoff.mjs", "tools/handoff"])
    fs.cpSync(path.join(roomRoot(), file), path.join(room, file), {recursive: true});
  for (const file of ["agent-system/handoff.mjs", "agent-system/registry/roots.mjs"])
    fs.cpSync(path.join(video, file), path.join(v, file));
  const env = {...process.env, SBP_SCRIPT_ROOM: room, SBP_REPO: video};
  const write = (file, value) => fs.writeFileSync(path.join(story, file), value);
  const sCli = path.join(room, "tools/handoff.mjs"), vCli = path.join(v, "agent-system/handoff.mjs");
  function run(cli, args, status = 0, override = {}) {
    const r = spawnSync(process.execPath, [cli, ...args], {cwd: base, encoding: "utf8", env: {...env, ...override}, timeout: 5000});
    assert.equal(r.status, status, r.stderr + r.stdout);
    return status === 1 ? r.stderr : JSON.parse(r.stdout);
  }
  const save = (rev, action, args, status, by = "test") =>
    run(sCli, [id, action, "--by", by, "--rev", String(rev), ...args], status);
  return {story, room, v, write, run, sCli, vCli, save, env};
}

function setup(t) {
  const fixture = sandbox(t);
  const {save, write} = fixture;
  const outline = () => save(0, "outline", ["--file", "concept_v01.md", "--summary", "Kể đến cái kết."]);
  const approve = () => save(1, "approve", ["--note", "1"]);
  const recordDraft = () => save(2, "draft", ["--file", "draft_v01.md", "--summary", "Viết xong."]);
  const lock = status => save(3, "lock", ["--file", final, "--note", "2", "--checks", "fixture only"], status);
  write("notes.md", notes);
  write("concept_v01.md", "Con phà quay về.");
  write("draft_v01.md", draft);
  return {...fixture, outline, approve, recordDraft, lock};
}

test("S0A: one project reads the selected revision across both entry points without writing or disclosing prose", t => {
  const {room, story, run, outline, approve, write, save} = setup(t);
  const fromV = path.join(video, "agent-system/router/route.mjs");
  const fromS = path.join(room, "tools/agent-router.mjs");
  const read = (request, exit = 0) => run(fromV, [request, "--story", id], exit);
  const initial = run(fromV, ["--story", id], 2);
  assert.equal(initial.story.status, "unrecorded");
  assert.equal(initial.plans[0].id, "story.resume");
  assert(!fs.existsSync(path.join(story, "handoff")));
  outline();
  const review = read("Cho tôi đọc Story Outline E999");
  assert(read("story.create", 2).story.attention.length);
  assert.deepEqual(review.roots, {video, room});
  assert.deepEqual(review.story, run(fromS, ["--story", id, "story.review"]).story);
  assert.equal(review.story.folder, story);
  assert.equal(review.story.outline, "concept_v01.md");
  assert(read("Duyệt Story Outline v02", 2).story.attention.some(a => a.includes("phiên bản")));
  assert(read("story.write", 2).story.attention.some(a => a.includes("duyệt")));
  assert(read("story.check", 2).story.attention.length);
  assert(read("story.lock", 2).story.attention.length);
  assert.equal(read("story.approve", 2).story.rev, 1);
  approve();
  assert(read("story.approve", 2).story.attention.some(a => a.includes("ghi trùng")));
  save(2, "checkpoint", ["--summary", "PRIVATE", "--next", "PRIVATE", "--open", "PRIVATE"]);
  const next = read("Viết tiếp câu chuyện H3-E999");
  assert.equal(next.story.approvalLine, 1);
  assert.equal(next.story.hasOpenItems, true);
  assert.equal(next.story.rev, 3);
  assert.doesNotMatch(JSON.stringify(next), /PRIVATE|Con phà quay về|Duyệt đề cương\./);
  save(3, "draft", ["--file", "draft_v01.md", "--summary", "PRIVATE"]);
  assert.equal(read("story.check").story.draft, "draft_v01.md");
  assert.equal(read("story.lock", 2).status, "review");
  assert(!fs.existsSync(path.join(story, final)));
  write("concept_v01.md", "PRIVATE");
  const stale = read("story.write", 2).story;
  assert.equal(stale.stage, "review_required");
  assert(stale.issueCount > 0 && !stale.approvalLine && !stale.outline);
  assert.equal(stale.rev, 4);
});

test("S0A: story lookup stays explicit, rejects conflicting targets and never falls back to another room", t => {
  const {run, story, room} = sandbox(t);
  const cli = path.join(video, "agent-system/router/route.mjs");
  const offline = {SBP_SCRIPT_ROOM: path.join(room, "missing")};
  assert(!run(cli, ["story.review"], 0, offline).story);
  assert.match(run(cli, ["story.review", "--story", id], 1, offline), /SBP_SCRIPT_ROOM/);
  for (const args of [["--story", "E999"], ["--story"], ["--story", id, "--story", id],
    ["Sửa phần kết E001", "--story", id], ["--list", "--story", id], ["camera.fix", "--story", id],
    ["--story", "H3-E001"]]) assert.match(run(cli, args, 1), /ERROR/);
  assert.deepEqual(fs.readdirSync(story), []);
});

test("A7: read the ending, revise the whole Outline, approve v02 once and resume from another process", t => {
  const {story, room, write, run, sCli, vCli, save} = sandbox(t);
  const route = (query, code = 0) => run(path.join(room, "tools/agent-router.mjs"), [query], code);
  const first = "Bến tắt đèn vì mất điện. Người lái phà đón cả xóm. Một tàu cứu hộ bất ngờ xuất hiện.";
  const revised = "Từ đầu, người lái phà dạy con gái đọc tín hiệu đèn. Khi bến mất điện, cô bé dùng đèn xe dẫn phà về. " +
    "Anh đưa cả xóm qua sông, rồi tháo máy phà để cấp điện cho trạm xá. Hai cha con mất kế sinh nhai.";
  write("concept_v01.md", first);
  write("notes.md", "Hồ sơ kiểm thử trong thư mục tạm.\n");
  save(0, "outline", ["--file", "concept_v01.md", "--summary", "Mở đầu và kết thúc chuyến phà."]);
  const before = run(sCli, [id, "--history"]);
  assert.deepEqual(route("Góp ý phần kết, chưa sửa kịch bản").plans.map(p => p.mode), ["inspect"]);
  assert.deepEqual(run(vCli, [id, "--history"]).history, before.history);
  assert.equal(route("Sửa kết thúc H3-E999").plans[0].id, "story.revise");
  const note = line => fs.appendFileSync(path.join(story, "notes.md"), "- 2026-12-14 " + line + "\n");
  note("Giả lập góp ý: bỏ cứu viện tình cờ, để nghề của nhân vật quyết định cái kết.");
  write("concept_v02.md", revised);
  save(1, "outline", ["--file", "concept_v02.md", "--summary", "Gieo tín hiệu đèn, bỏ tàu cứu hộ."]);
  assert.equal(fs.readFileSync(path.join(story, "concept_v01.md"), "utf8"), first);
  assert.deepEqual(route("Tôi duyệt Outline v02, viết trọn câu chuyện, chưa khóa tập", 2).plans.map(p => p.id),
    ["story.approve", "story.write"]);
  note("[approve concept_v02.md] Giả lập duyệt bản đã bỏ tàu cứu hộ.");
  save(2, "approve", ["--note", "3"], 0, "editor");
  write("draft_v01.md", "He taught her to read the dock lights long before the power failed.");
  save(3, "checkpoint", ["--summary", "Đang viết draft_v01.md", "--next", "Hoàn thiện hồi cuối",
    "--open", "Giữ chi tiết tháo máy phà"], 0, "writer");
  const reading = run(vCli, [id, "--history"]);
  assert.equal(reading.outline.file, "concept_v02.md");
  assert.equal(reading.approval.line, 3);
  assert.equal(reading.open, "Giữ chi tiết tháo máy phà");
  assert.equal(reading.next, "Hoàn thiện hồi cuối");
  assert.equal(reading.history.filter(e => e.action === "approve").length, 1);
  assert.equal(reading.stage, "approved");
  assert.equal(reading.comparison.source, "absent");
  assert(!reading.lock && !reading.delivery && !fs.existsSync(path.join(story, final)));
  fs.appendFileSync(path.join(story, "draft_v01.md"),
    "\nShe flashed the headlights twice. He followed her signal and brought the last families across." +
    "\nBy dawn his ferry engine was running the clinic generator. Neither of them had a job to go back to.");
  save(reading.rev, "draft", ["--file", "draft_v01.md", "--summary", "Hoàn tất truyện mẫu.", "--open", "-"], 0, "writer");
  const finished = run(vCli, [id, "--history"]);
  assert.equal(finished.stage, "draft");
  assert.equal(finished.draft.file, "draft_v01.md");
  assert.equal(finished.outline.file, "concept_v02.md");
  assert.equal(finished.history.filter(e => e.action === "approve").length, 1);
  assert(!finished.open && !finished.lock && !finished.delivery && !fs.existsSync(path.join(story, final)));
});

test("separate processes resume by ID, record explicit decisions and compare a received file and V source", t => {
  const {story, v, write, run, sCli, vCli, save, outline, approve, recordDraft, lock} = setup(t);
  for (const name of ["router", "registry", "task-routes.json", "components.json", "documents.json"])
    fs.cpSync(path.join(video, "agent-system", name), path.join(v, "agent-system", name), {recursive: true});
  const ingest = code => run(path.join(v, "agent-system/router/route.mjs"), ["production.ingest", "--story", id], code);
  assert.deepEqual(run(vCli, ["--list"]).stories, [id]);
  assert.equal(run(sCli, [id]).status, "unrecorded");
  assert(!fs.existsSync(path.join(story, "handoff")));
  outline();
  assert.equal(run(vCli, [id]).stage, "outline");
  approve();
  assert.equal(run(sCli, [id]).stage, "approved");
  recordDraft();
  write(final, locked);
  assert.match(lock(1), /fights\.json/);
  write("draft_v01.fights.json", fightReview);
  assert.equal(lock().stage, "locked_local");
  assert(ingest(2).story.attention.some(a => a.includes("Drive")));
  const received = [id, "--file", path.join(story, final)];
  assert.equal(run(vCli, received, 2).comparison.candidate, "match");
  save(4, "deliver", ["--note", "3", "--drive", drive]);
  const result = run(vCli, [...received, "--history"]);
  assert.equal(result.stage, "delivery_recorded");
  assert.equal(result.history.length, 5);
  assert.equal(result.comparison.source, "absent");
  assert(!fs.existsSync(path.join(v, "episodes")));
  const folder = path.join(v, "episodes", id + "_pilot_zombie");
  const source = path.join(folder, "source");
  fs.mkdirSync(source, {recursive: true});
  fs.writeFileSync(path.join(source, "script_final.md"), locked);
  const sha = createHash("sha256").update(locked).digest("hex").slice(0, 16);
  fs.writeFileSync(path.join(source, "meta.json"), JSON.stringify({episode_id: id, sha, drive_file_id: drive}));
  fs.writeFileSync(path.join(folder, "episode.json"), JSON.stringify({episode_id: id}));
  assert.equal(run(vCli, received).comparison.source, "match");
  const preview = ingest(0).story;
  assert.equal(preview.videoSource, "match");
  assert.equal(preview.final, final);
  assert(!JSON.stringify(preview).includes(drive));
  fs.writeFileSync(path.join(source, "meta.json"), JSON.stringify({episode_id: id, sha, drive_file_id: "otherFileId"}));
  assert.match(run(vCli, [id], 2).issues.join(), /Drive file IDs/);
  assert.equal(run(vCli, [id, "--file", path.join(story, "draft_v01.md")], 2).comparison.candidate, "different");
  fs.writeFileSync(path.join(source, "script_final.md"), "another version");
  assert.equal(run(vCli, [id], 2).comparison.source, "different");
  assert.equal(ingest(2).story.videoSource, "different");
  assert.equal(fs.readFileSync(path.join(source, "script_final.md"), "utf8"), "another version");
});

test("drift, a new outline, withdrawal and stale agents cannot silently reuse approval", t => {
  const {write, run, sCli, save, outline, approve} = setup(t);
  outline();
  save(1, "approve", ["--note", "2"], 1);
  save(1, "draft", ["--file", "draft_v01.md", "--summary", "test"], 1);
  approve();
  write("notes.md", notes.replace("Duyệt đề cương.", "Khác."));
  const drift = run(sCli, [id], 2);
  assert.match(drift.issues.join(), /notes.md/);
  assert.equal(drift.stage, "review_required");
  assert.equal(drift.recordedStage, "approved");
  write("notes.md", notes);
  save(2, "reopen", ["--note", "4"]);
  save(3, "approve", ["--note", "1"], 1);
  write("concept_v01.md", "changed");
  assert.match(run(sCli, [id], 2).issues.join(), /Changed/);
  write("concept_v02.md", "Con phà không trở lại.");
  const change = ["--file", "concept_v02.md", "--summary", "Sửa kết"];
  save(2, "outline", change, 1);
  const result = save(3, "outline", change);
  assert.equal(result.approval, undefined);
  assert.equal(result.stage, "outline");
  save(4, "approve", ["--note", "1"], 1);
});

test("checkpoints preserve pending questions while V is offline and reject writes from V", t => {
  const {story, env, run, sCli, vCli, save, outline} = setup(t);
  outline();
  save(1, "checkpoint", ["--summary", "Đã đọc", "--next", "Đọc lại kết", "--open", "Số phận thuyền trưởng"]);
  const result = run(sCli, [id], 0, {SBP_REPO: path.join(story, "absent")});
  assert.equal(result.next, "Đọc lại kết");
  assert.equal(result.open, "Số phận thuyền trưởng");
  assert.equal(result.stage, "outline");
  assert.match(run(vCli, [id, "approve", "--note", "1", "--rev", "2", "--by", "test"], 1), /read-only/);
  assert.match(run(vCli, [id], 1, {SBP_SCRIPT_ROOM: env.SBP_SCRIPT_ROOM + " absent"}), /SBP_SCRIPT_ROOM/);
  assert.equal(run(sCli, [id]).rev, 2);
  save(2, "approve", ["--note", "1"]);
  const done = save(3, "draft", ["--file", "draft_v01.md", "--summary", "Đã sửa", "--open", "-"]);
  assert.equal(done.open, "");
  assert.equal(done.lastUpdate.summary, "Đã sửa");
});

test("a newer unrecorded file pauses approval, and a new outline resets the active draft", t => {
  const {run, sCli, save, outline, approve, recordDraft, write} = setup(t);
  outline(); approve(); recordDraft();
  write("concept_v02.md", "Đổi kết thúc");
  const stale = run(sCli, [id], 2);
  assert.match(stale.issues.join(), /Unrecorded newer version/);
  assert.equal(stale.stage, "review_required");
  const result = save(3, "outline", ["--file", "concept_v02.md", "--summary", "Kết mới"]);
  assert.equal(result.stage, "outline");
  assert(!result.approval && !result.draft && !result.final);
  assert.equal(run(sCli, [id, "--history"]).history[2].artifact.file, "draft_v01.md");
  save(4, "draft", ["--file", "draft_v01.md", "--summary", "Not yet approved"], 1);
});

test("an initial work-in-progress checkpoint does not imply an approved story", t => {
  const {save, run, sCli} = setup(t);
  const start = save(0, "checkpoint", ["--summary", "Đã có kết quả chọn nghề", "--next", "Lên Outline"]);
  assert.equal(start.stage, "preparing");
  assert(!start.approval);
  assert.equal(run(sCli, [id]).rev, 1);
  save(1, "approve", ["--note", "1"], 1);
});

test("a wrong ID, draft edits and altered final content invalidate lock", t => {
  const {write, run, sCli, outline, approve, recordDraft, lock} = setup(t);
  outline(); approve(); recordDraft();
  for (const bad of [draft, locked.replace(id, "H3-E001"), locked.replace("ferry", "boat"), locked.replace("W01", "W02")]) {
    write(final, bad);
    lock(1);
  }
  write(final, locked);
  write("draft_v01.md", draft + "Changed.");
  lock(1);
  assert.equal(run(sCli, [id], 2).rev, 3);
});

test("concurrent saves yield a single complete revision and no temporary files", async t => {
  const {story, run, sCli, env} = setup(t);
  const attempt = by => new Promise((resolve, reject) => {
    const p = spawn(process.execPath, [sCli, id, "outline", "--by", by, "--file", "concept_v01.md",
      "--rev", "0", "--summary", "test"], {env, stdio: "ignore", timeout: 5000});
    p.on("error", reject);
    p.on("close", resolve);
  });
  assert.deepEqual((await Promise.all([attempt("one"), attempt("two")])).sort(), [0, 1]);
  assert.equal(run(sCli, [id]).rev, 1);
  assert.deepEqual(fs.readdirSync(path.join(story, "handoff")), ["000001.json"]);
});

test("ambiguous folders, unsafe names and corrupted history fail closed", t => {
  const {room, write, run, sCli, save, outline} = setup(t);
  run(sCli, ["../H3-E999"], 1);
  save(0, "outline", ["--file", "../concept_v01.md", "--summary", "test"], 1);
  outline();
  write("handoff/000001.json", "{");
  assert.match(run(sCli, [id], 1), /Restore/);
  fs.mkdirSync(path.join(room, "stories", id + "_other"));
  assert.match(run(sCli, [id], 1), /Multiple/);
});
