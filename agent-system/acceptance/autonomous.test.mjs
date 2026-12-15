import assert from "node:assert/strict";
import {test} from "node:test";
import {spawnSync} from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import {pathToFileURL} from "node:url";
import {roomRoot, video} from "../registry/roots.mjs";
import {sample, sandbox} from "./writing-fixture.mjs";
import {advice} from "../router/advice.mjs";

const room = roomRoot(), id = "H3-E999";
const {newPlan, checkPlan} = await import(pathToFileURL(path.join(room, "tools/writing/plan.mjs")));
const approved = "Cô tự chọn chuyến phà cuối.";
const dates = [0, 7, 14, 23, 30, 31, 37, 45, 53, 60];
const script = sample().replace(/> DAY (\d+) ·/g, (_, n) => "> DAY " + dates[n - 1] + " ·")
  .replace("You hear the bell.", 'YOU: "Wait for the bell."\nYou hear the bell.')
  .replace("> SCORECARD", "She takes the last ferry.\n> SCORECARD");

function complete(plan) {
  plan.commitments = [approved];
  for (const p of plan.parts) {
    p.scenes = [{day: p.scenes[0].day, action: "Chuyển người qua bến."}];
    Object.assign(p, {turn: "Chờ tín hiệu", setupPayoff: "Tiếng chuông", narration: "Giới hạn thời gian",
      dialogue: "Nhường lời cho người lái phà", rhythm: "Dồn dập rồi lắng"});
  }
  return plan;
}

function setup(t) {
  const {root} = sandbox(t);
  for (const file of ["tools/workspace.mjs", "tools/handoff.mjs", "tools/handoff", "tools/write.mjs", "tools/writing",
    "tools/bridge.mjs", "tools/bridge"])
    fs.cpSync(path.join(room, file), path.join(root, file), {recursive: true});
  const folder = path.join(root, "stories", id + "_ferry");
  fs.mkdirSync(folder, {recursive: true});
  const write = (file, body) => fs.writeFileSync(path.resolve(folder, file), body);
  const read = file => fs.readFileSync(path.resolve(folder, file), "utf8");
  const invoke = (tool, args, expected = 0) => {
    const bridge = tool === "bridge";
    const r = spawnSync(process.execPath, ["tools/" + tool + ".mjs", ...bridge ? args : [id, ...args]],
      {cwd: root, env: {...process.env, SBP_REPO: bridge ? video : root}, timeout: 15000,
        maxBuffer: 8 * 1024 * 1024, windowsHide: true, encoding: "utf8"});
    assert.equal(r.status, expected, r.stderr + r.stdout);
    return r.status === 1 ? r.stderr : JSON.parse(r.stdout);
  };
  const run = (args, status) => invoke("write", args, status);
  const save = (n, action, ...args) => invoke("handoff", [action, "--by", "agent", "--rev", String(n), ...args]);
  const status = (exit = 0) => invoke("handoff", ["--review"], exit);
  write("notes.md", "- 2026-12-14 [approve concept_v01.md] Duyệt và viết toàn bài.\n" +
    "- 2026-12-14 [feedback concept_v01.md] Giữ tiếng chuông.");
  write("concept_v01.md", approved);
  write("bible_v01.md", "Tín hiệu ở bến.");
  save(0, "outline", "--file", "concept_v01.md", "--summary", "Outline");
  return {run, save, read, write, folder, status, invoke};
}

function begin(f) {
  f.save(1, "approve", "--note", "1");
  f.save(2, "begin", "--phase", "writing", "--summary", "Viết theo yêu cầu.");
  const {work} = f.run(["plan", "--rev", "3"]);
  const plan = complete(JSON.parse(f.read(path.join(work, "plan.json"))));
  f.write(path.join(work, "plan.json"), JSON.stringify(plan));
  return work;
}

function annotate(form) {
  form.matches[0].part = 10;
  form.matches[0].quote = "She takes the last ferry.";
  for (const round of form.rounds) Object.assign(round, {finding: round.topic + " đã rà tại bến.", action: "Giữ lời hứa."});
  for (const item of form.audience) Object.assign(item, {
    part: 10, quote: "She takes the last ferry.", response: "Đã đối chiếu cảnh chia tay tại bến.",
  });
  form.ending = "Cô lên phà.";
  form.additions = ["Thêm tiếng chuông."];
  form.warnings = "Đã đối chiếu cảnh thử.";
  form.feedback.forEach(row => { row.response = "Đã giữ tiếng chuông."; });
  return form;
}

test("S4 binds planning to an actual writing session and validates offset, actions and evidence", t => {
  const f = setup(t);
  f.run(["plan", "--rev", "1"], 1);
  f.save(1, "approve", "--note", "1");
  f.run(["plan", "--rev", "2"], 1);
  const plan = complete(newPlan({}, 60));
  checkPlan(plan, {}, approved);
  assert.equal(plan.parts[9].scenes[0].day, 120);
  assert.throws(() => checkPlan(plan, {}, "Khác."), /passages/);
  plan.parts[4].scenes[0].day = 30;
  assert.throws(() => checkPlan(plan, {}, approved), /Part 5/);
  assert(!fs.existsSync(path.join(f.folder, "writing")));
});

test("S4 ten internal Parts, ten reviews, reader copies, owner report and exactly one approval", t => {
  const f = setup(t), work = begin(f);
  const saveText = md => f.write(path.join(work, "script.md"), md);
  assert.equal(f.run(["plan", "--rev", "3"]).status, "resuming");
  assert.equal(f.run(["check"]).nextPart, 1);
  assert.match(f.invoke("handoff", ["draft", "--file", "draft_v01.md", "--rev", "3", "--by", "test",
    "--summary", "Bypass"], 1), /finish/);
  for (let n = 1; n <= 10; n++) {
    saveText(script.split("### Part " + (n + 1) + " ·")[0]);
    const result = f.run(["check"]);
    assert.equal(result.nextPart, n < 10 ? n + 1 : null);
    assert.equal(result.report.parts.length, n);
  }
  f.save(3, "feedback", "--scope", "scene", "--target", "Bến", "--note", "2");
  f.run(["prepare", "--rev", "3"], 1);
  const prepare = () => f.run(["prepare", "--rev", "4"]);
  const finish = ["finish", "--rev", "4", "--by", "editor", "--vi"];
  const pending = prepare();
  assert.equal(pending.status, "independent_review");
  const {file: snapshot, source, response} = pending.independent;
  const original = f.read(path.join(work, snapshot));
  assert.equal(original.match(/^## Part /gm).length, 10);
  assert.match(original, /### DAY 0 · 10:00 · PIER/);
  assert.doesNotMatch(original, /score_ledger|% CAST|\[HOOK\]|plan\.json|R10/);
  assert.equal(prepare().independent.source, source);
  assert.match(f.run(finish, 1), /independent subagent/);
  for (const name of ["draft_v01.md", "read_en_v01.md"]) assert(!fs.existsSync(path.join(f.folder, name)));
  const reportFile = path.join(work, response);
  const raw = JSON.stringify({source, reviewer: "reader-test", summary: "The bell is heard before boarding.", findings: []});
  f.write(reportFile, raw);
  const file = path.join(work, prepare().review);
  const form = JSON.parse(f.read(file));
  assert.match(f.run(finish, 1), /evidence/);
  annotate(form);
  const update = () => f.write(file, JSON.stringify(form));
  form.rounds[5].finding = "";
  update();
  assert.match(f.run(finish, 1), /R6/);
  annotate(form);
  assert.equal(form.rounds.at(-1).id, "R10");
  assert.equal(form.audience.length, 10);
  const last = form.rounds.pop();
  update();
  assert.match(f.run(finish, 1), /R10/);
  form.rounds.push(last);
  form.audience[0].part = 1;
  update();
  assert.match(f.run(finish, 1), /R10.*knowledge/);
  annotate(form);
  form.audience.at(-1).response = "";
  update();
  assert.match(f.run(finish, 1), /R10.*objection/);
  annotate(form);
  form.decisions = ["Đổi kết?"];
  update();
  assert.equal(f.run(finish, 2).status, "decision_required");
  form.decisions = [];
  update();
  saveText(script + "\n");
  assert.match(f.run(finish, 1), /prepare/);
  saveText(script);
  f.write(path.join(work, "read_vi.md"), "Tóm tắt.");
  assert.match(f.run(finish, 1), /Vietnamese/);
  f.write(path.join(work, "read_vi.md"), dates.map((d, i) => "## Part " + (i + 1) + "\nNgày " + d + " ở bến.").join("\n"));
  f.write("changes_v01.md", "Keep");
  f.run(finish, 1);
  assert.equal(f.read("changes_v01.md"), "Keep");
  assert(!fs.existsSync(path.join(f.folder, "draft_v01.md")));
  fs.unlinkSync(path.join(f.folder, "changes_v01.md"));
  const done = f.run(finish);
  assert.equal(done.status, "EDITORIAL_REVIEW");
  assert.equal(done.rev, 5);
  assert.deepEqual(done.pendingFeedback, [4]);
  assert.equal(f.read("draft_v01.md"), script);
  const preview = f.invoke("bridge", ["preview", id], 2);
  assert.equal(preview.scenes[0].direction.intent, "Chuyển người qua bến.");
  assert.equal(preview.scenes[9].direction.source, "plan");
  assert(preview.review.some(r => r.what.includes("BEL-pier")));
  const reader = f.read("read_en_v01.md");
  assert.match(reader, /Wait for the bell/);
  assert.match(reader, /She takes the last ferry/);
  assert.match(reader, /Expected: Functional/);
  assert.doesNotMatch(reader, /CAST|\[HOOK\]|@ RULE|score_ledger|production_method/);
  assert.match(f.read("changes_v01.md"), /Thêm tiếng chuông/);
  assert.match(f.read("read_vi_v01.md"), /Ngày 60/);
  f.run(finish, 1);
  assert.equal(f.status().review.decisions.length, 1);
  assert.equal(f.status().workflow, "EDITORIAL_REVIEW");
  assert(!f.status().lock);
  f.write(reportFile, raw + "\n");
  assert.equal(f.status(2).workflow, "REVIEW_REQUIRED");
  f.write(reportFile, raw);
  f.write("read_en_v01.md", "Changed");
  assert.equal(f.status(2).workflow, "REVIEW_REQUIRED");
});

test("S4 binds one independent read to v01, resolves findings on the corrected text and exempts v02", t => {
  const f = setup(t), work = begin(f);
  const save = (name, value) => f.write(path.join(work, name), JSON.stringify(value));
  const prepare = (exit = 0) => f.run(["prepare", "--rev", "3"], exit);
  const finish = ["finish", "--rev", "3", "--by", "editor"];
  f.write(path.join(work, "script.md"), script);
  const {file, source, response} = prepare().independent;
  const initial = f.read(path.join(work, file));
  f.write(path.join(work, file), initial + "x");
  assert.match(prepare(1), /Changed independent reading/);
  f.write(path.join(work, file), initial);
  const finding = {severity: "major", part: 1, quote: "Wait for the bell.", issue: "Which signal?",
    suggestion: "Specify two bells."};
  const report = {source, reviewer: "fresh-reader", summary: "Check the boarding signal.", findings: [finding,
    {...finding, severity: "minor", quote: "You hear the bell.", issue: "Does she board?", suggestion: "Show her boarding."}]};
  save(response, {...report, source: "wrong"});
  assert.match(prepare(1), /original source/);
  save(response, {...report, findings: [{...finding, part: 2}]});
  assert.match(prepare(1), /finding 1/);
  save(response, report);
  const formFor = name => annotate(JSON.parse(f.read(path.join(work, name))));
  const before = prepare().review;
  const form = formFor(before);
  save(before, form);
  assert.match(f.run(finish, 1), /finding 1/);
  form.responses = [{finding: 1, outcome: "fixed", part: 1, quote: "Wait for the bell.", reason: "Specified signal."},
    {finding: 2, outcome: "kept", part: 10, quote: "She takes the last ferry.", reason: "Boarding shown in the ending."}];
  save(before, form);
  assert.match(f.run(finish, 1), /did not change/);
  f.write(path.join(work, "script.md"), script.replace("Wait for the bell.", "Wait for two bells."));
  assert.match(f.run(finish, 1), /prepare/);
  const after = prepare().review;
  assert.notEqual(before, after);
  assert.equal(f.read(path.join(work, file)), initial);
  const revised = formFor(after);
  revised.responses = form.responses;
  save(after, revised);
  assert.match(f.run(finish, 1), /finding 1/);
  revised.responses[0].quote = "Wait for two bells.";
  save(after, revised);
  assert.match(f.run([...finish.slice(0, -1), "fresh-reader"], 1), /cannot be the writer/);
  assert.equal(f.run(finish).rev, 4);
  assert.match(f.read("read_en_v01.md"), /Wait for two bells/);
  assert.doesNotMatch(f.read("read_en_v01.md") + f.read("changes_v01.md"), /fresh-reader|Which signal/);
  f.save(4, "begin", "--phase", "revision", "--summary", "Adjust the final scene.");
  const next = f.run(["plan", "--rev", "5"]);
  const planFile = path.join(next.work, "plan.json");
  f.write(planFile, JSON.stringify(complete(JSON.parse(f.read(planFile)))));
  f.write(path.join(next.work, "script.md"), script);
  assert.equal(f.run(["prepare", "--rev", "5"]).status, "editorial_review");
  assert(!fs.readdirSync(next.work).some(x => x.startsWith("first-read-")));
});

test("S4 refuses a broken timeline, bad score, changed Bible, wrong story or withdrawn approval", t => {
  const f = setup(t), work = begin(f);
  for (const bad of [script.replace("DAY 30", "DAY 12"), script.replace("quote: missed the ferry", "quote: missing"),
    script.replace(id, "H3-E998"), script.replace("status: draft", "status: locked")]) {
    f.write(path.join(work, "script.md"), bad);
    assert.equal(f.run(["prepare", "--rev", "3"], 2).status, "blocked");
  }
  f.write("bible_v01.md", "Different");
  assert.match(f.run(["check"], 1), /Changed bible/);
  f.write("bible_v01.md", "Tín hiệu ở bến.");
  f.write("notes.md", f.read("notes.md") + "\n- 2026-12-14 [reopen concept_v01.md] Xem lại.");
  f.save(3, "reopen", "--note", "3");
  f.run(["check"], 1);
  assert(!fs.existsSync(path.join(f.folder, "draft_v01.md")));
});

test("combined owner requests retain S4 routing without asking for Part approvals", () => {
  const hint = advice("Duyệt Outline, hoàn thiện kịch bản");
  assert.match(hint, /rules\/writing\/README.md/);
  assert(hint.length <= 1800);
});
