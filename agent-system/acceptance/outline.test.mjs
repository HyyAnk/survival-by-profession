import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";
import fs from "node:fs";
import {tmpdir} from "node:os";
import path from "node:path";
import {test} from "node:test";
import {pathToFileURL} from "node:url";
import {roomRoot} from "../registry/roots.mjs";
import {advice} from "../router/advice.mjs";
import {createRouter} from "../router/index.mjs";

const room = roomRoot();
const {checkOutline} = await import(pathToFileURL(path.join(room, "tools/outline.mjs")));
const read = name => fs.readFileSync(path.join(room, "rules/outline", name + ".md"), "utf8");
const outline = read("example/concept_v01");
const bible = read("example/bible_v01");
const check = (md, text = bible) => checkOutline(md, {name: "bible_v01.md", text});

test("S2 routing exposes templates for writing, keeps inspection read-only and excludes examples", () => {
  const router = createRouter();
  const [create] = router.route("Viết Story Outline").plans;
  for (const id of ["outline-system", "outline-template", "outline-bible"])
    assert(create.required.some(d => d.id === id));
  assert(!create.required.some(d => d.path.includes("example/")));
  const [review] = router.route("Đọc Story Bible").plans;
  assert.equal(review.mode, "inspect");
  assert.equal(review.id, "story.review");
  const hint = advice("Viết Story Outline, kiểm tra cảnh này dựng được không");
  assert.match(hint, /rules\/outline\/README.md/);
  assert.match(hint, /story.feasibility/);
  assert(hint.length <= 1800);
});

test("the reading copy stands alone and all research, background and review sections are filled", () => {
  const result = check(outline);
  assert.deepEqual(result.errors, []);
  assert.deepEqual(result.warnings, []);
  assert.deepEqual(result.outline.sections, {filled: 7, total: 7});
  assert.deepEqual(result.outline.bible.sections, {filled: 15, total: 15});
  assert.deepEqual(result.outline.bible.review, {filled: 8, total: 8});
  assert(result.outline.words >= 1200 && result.outline.words <= 2000);
  assert.match(outline, /Ngày 0[\s\S]+Ngày 30[\s\S]+Ngày 60/);
  assert.doesNotMatch(outline, /\]\(|bible_v|score_ledger|^### Part|^% CAST/im);
});

test("templates contain instructions only, including when comments and headings use CRLF", () => {
  const result = check(read("OUTLINE").replaceAll("\n", "\r\n"), read("BIBLE"));
  assert(result.errors.length);
  assert.equal(result.outline.sections.filled, 0);
  assert.equal(result.outline.bible.sections.filled, 0);
  assert.equal(result.outline.bible.review.filled, 0);
  assert(result.warnings.every(w => w.includes("mục trống")));
});

test("an unfilled ending, duplicates, wrong order and misplaced internal answers need attention", () => {
  const broken = outline.replace(/## Kết thúc[^]*?(?=## Cảnh nổi bật)/,
    "## Kết thúc\n<!-- giữ chỗ -->\n### Cảnh cuối\n```\nKhông phải truyện\n```\n")
    .replace("## Nhân vật", "## Bí ẩn").replace("## Bí ẩn\n\nHà", "## Nhân vật\n\nHà")
    + "\n## Tổng quan\nThêm.\n## Nội bộ\n% CAST · An";
  const result = check(broken, bible.replace("### Sức kéo", "## Ghi chú\n### Sức kéo"));
  const warnings = result.warnings.join("\n");
  for (const issue of ["trống Kết thúc", "thứ tự", "trùng mục Tổng quan", "ngoài bảy mục",
    "dữ liệu dựng", "thiếu mục Sức kéo"]) assert(warnings.includes(issue), issue + " · " + warnings);
});

test("word target is advisory, preserving short, long, numbered and decomposed Vietnamese text", () => {
  const short = read("OUTLINE").replace(/## (.+)/g, "## 1. $1\nCâu chuyện.").normalize("NFD");
  for (const story of [short, short + " Chờ.".repeat(2100)]) {
    const result = check(story);
    assert.deepEqual(result.warnings, []);
    assert.deepEqual(result.errors, []);
    assert(result.advice.some(a => a.includes("linh hoạt")));
  }
});

test("offline CLI pairs only identical version numbers and never mutates files or discloses notes", t => {
  const dir = fs.mkdtempSync(path.join(tmpdir(), "SBP S2 "));
  t.after(() => {
    assert.equal(path.dirname(dir), path.resolve(tmpdir()));
    assert(path.basename(dir).startsWith("SBP S2 "));
    fs.rmSync(dir, {recursive: true, force: true});
  });
  const save = (file, text) => fs.writeFileSync(path.join(dir, file), text);
  const run = (args, status) => {
    const r = spawnSync(process.execPath, [path.join(room, "tools/check.mjs"), ...args, "--json"],
      {cwd: dir, env: {...process.env, SBP_REPO: path.join(dir, "offline")}, encoding: "utf8", timeout: 5000});
    assert.equal(r.status, status, r.stderr + r.stdout);
    assert.doesNotMatch(r.stdout + r.stderr, /PRIVATE/);
    return r.stdout && JSON.parse(r.stdout);
  };
  save("concept_v02.md", outline);
  save("bible_v01.md", bible);
  const args = ["outline", "concept_v02.md"];
  assert.equal(run(args, 0).status, "editorial_review");
  assert.match(run([...args, "--s2"], 2).warnings.join(" "), /bible_v02.md/);
  const privateNotes = bible + "\nPRIVATE";
  save("bible_v02.md", privateNotes);
  const result = run([...args, "--s2"], 0);
  assert.equal(result.status, "editorial_review");
  assert.equal(result.outline.bible.file, "bible_v02.md");
  assert(!("approved" in result || "score" in result || "counts" in result));
  run(["draft", "concept_v02.md", "--s2"], 1);
  run(["outline", "bible_v02.md", "--s2"], 1);
  assert.deepEqual(fs.readdirSync(dir).sort(), ["bible_v01.md", "bible_v02.md", "concept_v02.md"]);
  assert.equal(fs.readFileSync(path.join(dir, "concept_v02.md"), "utf8"), outline);
  assert.equal(fs.readFileSync(path.join(dir, "bible_v02.md"), "utf8"), privateNotes);
});
