import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {readFileSync} from "node:fs";
import path from "node:path";
import {test} from "node:test";
import {loadRegistry} from "../registry/index.mjs";
import {roomRoot} from "../registry/roots.mjs";
import {advice} from "../router/advice.mjs";
import {createRouter} from "../router/index.mjs";

const room = roomRoot();
const registry = loadRegistry();
const router = createRouter();
const read = file => readFileSync(path.join(room, file), "utf8");
const required = task => router.lookup(task).required.map(doc => doc.id);
const modules = [
  "identity", "principles", "characters", "profession", "structure",
  "voice", "visual", "continuity", "review", "production",
].map(name => "writing-" + name);

test("the local index links all ten active writing modules and keeps the example separate", () => {
  const index = read(registry.document("writing-v7").path);
  const used = new Set(["create", "review", "write"].flatMap(step => required("story." + step)));
  for (const [i, id] of modules.entries()) {
    const doc = registry.document(id);
    assert.equal(doc.repo, "room");
    assert.equal(doc.status, "active");
    assert(doc.path.startsWith("rules/v7/" + String(i + 1).padStart(2, "0") + "_"));
    assert(index.includes("](" + path.basename(doc.path) + ")"));
    assert(read(doc.path).trim());
    assert(used.has(id), id);
  }
  assert.equal(registry.document("writing-example").status, "example");
  assert.equal(registry.document("writing-rules", "PHẦN A").status, "active");
});

test("early story work selects narrative modules without requiring production sources", () => {
  const expected = {
    resume: ["story-revisions"], create: [...modules.slice(0, 6), "writing-review", "outline-system", "outline-bible", "outline-template"], review: ["writing-voice", "writing-review"], approve: ["story-revisions"],
    revise: ["writing-principles", "writing-voice", "writing-continuity", "writing-review", "outline-system", "story-revisions"],
  };
  for (const [step, topics] of Object.entries(expected)) {
    const ids = required("story." + step);
    assert.deepEqual(new Set(ids), new Set(["room-rules", "writing-v7", "owner-notes", "stories", ...topics]));
  }
  for (const task of ["story.write", "story.check", "story.lock"]) {
    assert(required(task).includes("writing-production"));
    assert(required(task).includes("room-current"));
  }
});

test("second-person narration reaches both reading languages and the editorial pass", () => {
  for (const step of ["create", "review", "revise", "write", "check"]) {
    assert(required("story." + step).includes("writing-voice"), step);
  }
  for (const id of ["outline-system", "writing-rounds", "writing-session"]) {
    assert(read(registry.document(id).path).includes("06_NARRATION_DIALOGUE.md"), id);
  }
  for (const id of ["writing-example", "outline-example"]) {
    const prose = read(registry.document(id).path).split(/^## Câu chuyện$/m).at(-1);
    assert.match(prose, /Ngày 0[^\n]*\bbạn\b/iu, id);
    assert.match(prose, /Ngày 60[^\n]*\bbạn\b/iu, id);
  }
});

test("editorial quality follows the story through writing and stays separate from job scoring", () => {
  for (const step of ["create", "revise", "review", "write", "check"]) {
    assert(required("story." + step).includes("writing-review"), step);
  }
  const review = read(registry.document("writing-review").path);
  const sections = review.split(/^#{2,3} /m);
  for (const heading of ["Bảng điểm 100", "Chấm riêng từng trận trên 100"]) {
    const section = sections.find(text => text.startsWith(heading));
    assert(section, heading);
    const weights = [...section.matchAll(/^\| [^|]+ \| (\d+) \|/gm)].map(match => Number(match[1]));
    assert.equal(weights.length, 10, heading);
    assert.equal(weights.reduce((sum, weight) => sum + weight, 0), 100, heading);
  }
  for (const id of ["outline-system", "writing-rounds"]) {
    assert(read(registry.document(id).path).includes("09_EDITORIAL_REVIEW.md"), id);
  }
});

test("hook gives stage-specific reading, including combined requests, without echoing prose", () => {
  for (const [query, docs] of [
    ["Góp ý phần kết", ["09_EDITORIAL_REVIEW"]],
    ["Viết câu chuyện mới", ["01_CHANNEL_IDENTITY", "05_STORY_STRUCTURE", "06_NARRATION_DIALOGUE"]],
    ["Duyệt Outline, hoàn thiện kịch bản", ["06_NARRATION_DIALOGUE", "10_PRODUCTION_CONTRACT"]],
  ]) {
    const message = advice(query + " PRIVATE");
    assert(message.length <= 1800);
    assert(!message.includes("PRIVATE"));
    for (const file of docs) assert(message.includes("S/rules/v7/" + file + ".md"), message);
  }
});

test("the prose example reaches editorial review offline, without a score or an approval", () => {
  const example = registry.document("writing-example").path;
  const source = read(example);
  assert.doesNotMatch(source, /^(---|### Part |% |@ |>|production_method:|score_ledger:|building_map:)/m);
  assert.match(source, /Ngày 0[\s\S]+Ngày 30[\s\S]+Ngày 60/);
  for (const stage of ["concept", "outline"]) {
    const output = execFileSync(process.execPath, ["tools/check.mjs", stage, example, "--json"], {
      cwd: room, env: {...process.env, SBP_REPO: path.join(room, "__offline__")},
      encoding: "utf8", stdio: ["ignore", "pipe", "pipe"],
    });
    const report = JSON.parse(output);
    assert.equal(report.stage, stage);
    assert.equal(report.status, "editorial_review");
    assert.deepEqual(report.errors, []);
    assert.deepEqual(report.warnings, []);
    assert(report.deferred.length);
    assert(!("score" in report || "approved" in report));
  }
  assert.equal(read(example), source);
});
