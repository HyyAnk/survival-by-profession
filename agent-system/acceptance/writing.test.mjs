import assert from "node:assert/strict";
import {test} from "node:test";
import {spawnSync} from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import {roomRoot, video} from "../registry/roots.mjs";
import {pathToFileURL} from "node:url";
import {parseScript, splitFrontmatter} from "../../pipeline/lib/script.mjs";
import {scriptSource} from "../../pipeline/lib/script-source.mjs";

import {words, sample, sandbox, reviewedSample} from "./writing-fixture.mjs";

const fixture = name => fs.readFileSync(path.join(video, "pipeline/fixtures", name + ".md"), "utf8");

test("B1 maps eight visible cards to ten chapters and catches missing, extra and misplaced cards", () => {
  const md = sample();
  assert.deepEqual(parseScript(md).warnings, []);
  for (const [bad, part] of [[md.replace("@ RULE · 5", "@ RULE · 6"), 6],
    [md.replace("### Part 6", "@ RULE · 5 · Extra\n### Part 6"), 5],
    [md.replace("@ RULE · 8 · Follow the light.", ""), 9],
    [md.replace("@ RULE · 2", "@ RULE · 2 · Duplicate\n@ RULE · 2"), 2]]) {
    assert(parseScript(bad).warnings.some(w => w.includes("B1:") && w.includes("Part " + part)));
  }
});

test("B2 checks individual sentences, dialogue and danger separately and preserves legacy H2", () => {
  const md = sample().replace(words(20) + ".", [words(21) + ". " + words(25) + ".", words(26) + ".",
    words(15) + ". [DANGER]", words(16) + ". [FIGHT]", 'YOU: "' + words(21) + '."'].join("\n"));
  const {warnings} = parseScript(md);
  assert.equal(warnings.filter(w => w.startsWith("B2:")).length, 2);
  assert(warnings.some(w => w.includes("limit 15")));
  assert(warnings.some(w => w.includes("limit 25")));
  assert(warnings.some(w => w.startsWith("Dialogue line")));
  const old = parseScript(md.replaceAll("H3", "H2"));
  assert(old.warnings.some(w => w.startsWith("Sentence over 20")));
  assert(old.warnings.some(w => w.includes('Part 5 has no "@ RULE"')));
  assert(!old.warnings.some(w => /^B[12]:/.test(w)));
  assert.equal(parseScript(fixture("E000_script_final")).method, "H2");
});

test("H3 uses a single cold line and defers only future payoffs. Exhibit stays retired", () => {
  const line = "You hear the ferry bell beyond the last light.";
  const md = sample().replace("frame: F3}", "frame: F1}\ncold_open: {day: 7, from: pier, cut: light}")
    .replace("> DAY 1", "> COLD OPEN · DAY 7 · PIER\n" + line + " [COLD]\n> DAY 1");
  assert(!parseScript(md.split("### Part 2")[0], {stage: "draft"}).warnings.some(w => /cold/i.test(w)));
  assert(parseScript(md).warnings.some(w => /repeated word/.test(w)));
  assert.deepEqual(parseScript(md.replace("> DAY 7 · 10:00 · PIER\n% CAST · You\nYou missed the ferry. [HOOK]",
    "> DAY 7 · 10:00 · PIER\n% CAST · You\n" + line + " [HOOK]")).warnings, []);
  assert(parseScript(md.replace(line, "Too short.")).warnings.some(w => w.includes("8–15")));
  assert(parseScript(sample().replace("F3", "F4")).warnings.some(w => w.includes("retired")));
});

test("scoring v7 checks actual evidence, profile delta and proved values only at completion", () => {
  for (const [before, after, fragment] of [["missed the ferry}", "lost the key}", "not in Part"],
    ["story_adj: -3", "story_adj: 4", "story_adj"], ["index: 47", "index: 60", "scores.index"]]) {
    const md = sample().replace(before, after);
    assert(parseScript(md).warnings.some(w => w.includes(fragment)), fragment);
    assert(!parseScript(md.split("### Part 2")[0], {stage: "draft"}).warnings.some(w => w.includes(fragment)));
  }
});

test("Fight review needs distinct outcomes bound to each passage, apart from mass events", async () => {
  const {assessFights} = await import(pathToFileURL(path.join(roomRoot(), "tools/handoff/fights.mjs")));
  const {draft, review} = reviewedSample();
  const script = splitFrontmatter(draft);
  const hash = JSON.parse(review).draftHash;
  const check = r => assessFights(script, r, hash);
  assert.deepEqual(check(JSON.parse(review)), {fights: 10, wins: 10, rescues: 2, teams: 1, direct: 9, shared: 1});
  for (const invalidate of [
    r => r.draftHash = "stale",
    r => r.fights.pop(),
    r => r.fights[0].quote = r.fights[1].quote,
    r => r.fights[0].quote = r.mass[0].quote,
    r => r.fights[0].direct = 0,
    r => r.fights[0].kind = "Kill",
    r => r.fights[3].direct = -1,
    r => r.fights[3].direct = 0,
    r => r.fights[2].shared = 0,
    r => r.fights[9].direct = 0,
    r => r.fights[9].kind = "Escape",
    r => r.fights[3].quote = "You missed the ferry. [HOOK] [JOB:REFLEX] [SURVIVAL] [FIGHT]",
    r => Object.assign(r.fights[3], {kind: "Escape", direct: 0}),
    r => r.mass[1].minimum = 399,
    r => r.mass[0].quote = r.fights[0].quote,
    r => r.progression = ""
  ]) {
    const changed = JSON.parse(review);
    invalidate(changed);
    assert.throws(() => check(changed), undefined, invalidate.toString());
  }
  for (const quote of ["The dead are coming.", "You almost kill it.", "You don't kill it.", "You escape."]) {
    const r = JSON.parse(review);
    const body = script.body.replace(r.fights[4].quote, quote);
    r.fights[4].quote = quote;
    assert.throws(() => assessFights({...script, body}, r, hash), /evidence #5/);
  }
  const r = JSON.parse(review), target = r.fights[3].quote;
  const delayed = extra => assessFights({...script, body: script.body.replace(target, extra + target)}, r, hash);
  assert.doesNotThrow(() => delayed("You slip.\nYou stand.\n"));
  assert.throws(() => delayed("You slip.\nYou stand.\nYou slip again.\n"), /evidence #4/);
  assert.throws(() => delayed("You wait. ".repeat(19) + "\n"), /shorten/);
  for (const level of ["SKILLED", "ELITE"]) {
    script.front.combat.level = level;
    assert.throws(() => check(JSON.parse(review)), /Expected .* fights/);
  }
});

test("S3 ready verifies the actual final draft without locking and resets on revision", t => {
  const {root} = sandbox(t);
  for (const file of ["tools/handoff.mjs", "tools/handoff", "tools/workspace.mjs"])
    fs.cpSync(path.join(roomRoot(), file), path.join(root, file), {recursive: true});
  const story = path.join(root, "stories/H3-E999_example");
  fs.mkdirSync(story, {recursive: true});
  const write = (name, data) => fs.writeFileSync(path.join(story, name), data);
  const save = (n, action, ...args) => {
    const r = spawnSync(process.execPath, ["tools/handoff.mjs", "H3-E999", action,
      "--rev", String(n), "--by", "editor", ...args], {env: {...process.env, SBP_REPO: root},
      encoding: "utf8", cwd: root, timeout: 10000});
    assert.equal(r.status, 0, r.stderr);
    return JSON.parse(r.stdout);
  };
  write("notes.md", "- 2026-12-14 [approve concept_v01.md] Duyệt bản thử.");
  write("concept_v01.md", "Chuyến phà cuối.");
  save(0, "outline", "--file", "concept_v01.md", "--summary", "Outline");
  save(1, "approve", "--note", "1");
  const reviewed = reviewedSample();
  write("draft_v01.md", reviewed.draft);
  write("draft_v01.fights.json", reviewed.review);
  save(2, "draft", "--file", "draft_v01.md", "--summary", "First");
  const ready = save(3, "ready", "--checks", "Read the complete story and checked the evidence.");
  assert.equal(ready.workflow, "PRODUCTION_READY");
  assert.equal(ready.finalWarnings, 0);
  assert(!ready.lock && !ready.final && !ready.delivery);
  write("draft_v02.md", sample().replace("Crossing", "Crossing again"));
  const changed = save(4, "draft", "--file", "draft_v02.md", "--summary", "Revised");
  assert.equal(changed.workflow, "EDITORIAL_REVIEW");
  assert.equal(changed.finalWarnings, undefined);
});

test("concept and outline accept prose offline without inventing approval or script requirements", t => {
  const {root, write, check} = sandbox(t);
  write("Người lái phà nhận ra ánh đèn của con gái và quay về bến.");
  for (const stage of ["concept", "outline"]) {
    const result = check(stage, 0, path.join(root, "offline"));
    assert.equal(result.status, "editorial_review");
    assert(!result.counts && !result.approved && !result.warnings.length);
  }
  write("# Truyện\n<!-- no content -->");
  assert.equal(check("outline", 2).status, "blocked");
});

test("draft checks only written parts. The legacy command stays diagnostic", t => {
  const {check, write} = sandbox(t);
  write(sample().split("### Part 2")[0]);
  assert.equal(check("draft").status, "in_progress");
  assert.equal(check("final", 2).status, "blocked");
  write(fixture("H3-E902_script_final"));
  const r = check("draft", 2);
  assert(!r.warnings.some(w => /Part 9|Act 2|score_ledger|SCORECARD/.test(w)));
  assert(r.warnings.some(w => w.includes("B1: Part 1")));
  assert.deepEqual(check(""), r);
});

test("final, production and isolated ingest agree on source identity, warnings and scoring", t => {
  const {root, write, check, ingest} = sandbox(t);
  write(sample());
  const final = check("final");
  assert.equal(final.status, "checked");
  assert.match(final.score.summary, /FUNCTIONAL 47/);
  assert.equal(check("production", 2).status, "blocked");
  assert.match(ingest(2).stderr, /not "locked"/);
  write(sample().replace("status: draft", "status: archived"));
  assert.equal(check("final", 2).status, "blocked");
  const locked = sample().replace("status: draft", "status: locked\nlocked_on: 2026-12-14");
  write(locked.replace("2026-12-14", "2026-02-31"));
  assert(check("production", 2).errors.some(e => e.includes("locked_on")));
  for (const bad of [locked.replace("W01", "W02"), locked.replace("H3-E999", "H3-SP999"),
    locked.replace("production_method: H3", "production_method: H2")]) {
    write(bad);
    assert.equal(check("production", 2).status, "blocked");
    assert(scriptSource(parseScript(bad)).errors.length);
    assert.match(ingest(2).stderr, /STOP/);
  }
  assert(!fs.existsSync(path.join(root, "episodes")));
  write(locked);
  assert.equal(check("production").status, "checked");
  const changed = locked.replace("@ RULE · 5", "@ RULE · 7").replace(words(20) + ".", words(26) + ".");
  write(changed);
  const report = check("production", 2);
  assert.equal(report.status, "review");
  assert(!fs.existsSync(path.join(root, "channel/atlas/usage.json")));
  ingest(0);
  const output = JSON.parse(fs.readFileSync(path.join(root, "episodes/isolated/episode.json"), "utf8"));
  assert.deepEqual(output.warnings, report.warnings);
  assert.equal(output.episode_id, "H3-E999");
});
