import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {spawnSync} from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import {roomRoot, video} from "../registry/roots.mjs";

export const words = n => Array(n).fill("light").join(" ");
const ruleParts = [1, 2, 3, 4, 6, 7, 8, 9];

export function sample() {
  const header = [
    "---", "story_id: H3-E999", "production_method: H3", "format: one-video", "status: draft",
    'days: "0-60"', "world: {id: W01}", "home_city: BEL", "opening: {frame: F3}", "combat: {level: ORDINARY}",
    "building_map: [{place: Pier, site: BEL-pier}]", "loadout: []",
    "mass_kill: [{day: 21, how: diversion}, {day: 49, how: evacuation}]",
    "parts: [1,2,3,4,5,6,7,8,9,10]", "mystery: {question: Who, answer: Jo, open_question: Why}",
    "thumbnail: {hook: LAST BOAT, headline: Home, scenes: [1,2,3,4,5,6]}",
    "scores: {expected: {trapped: 5, breakout: 5, together: 5, index: 50, label: FUNCTIONAL}, trapped: 4, breakout: 5, together: 5, index: 47, label: FUNCTIONAL, profile: 50, story_adj: -3}",
    "score_ledger: [{axis: trapped, delta: -1, part: 1, why: late, quote: missed the ferry}]", "---",
  ];
  for (let n = 1; n <= 10; n++) {
    header.push("### Part " + n + " · Crossing", "> DAY " + n + " · 10:00 · PIER", "% CAST · You",
      "You missed the ferry. [HOOK] [JOB:REFLEX] [SURVIVAL] [FIGHT]");
    if (ruleParts.includes(n)) header.push("@ RULE · " + (ruleParts.indexOf(n) + 1) + " · Follow the light.");
    if (n !== 10) header.push("@ STATUS · DAY " + n + " · Food: 1 · Water: 2");
    if (n === 1) header.push("@ STATUS · DAY 1 · Food: 2 · Water: 2");
    header.push(...Array(n <= 5 ? 40 : 24).fill(words(20) + "."), "You hear the bell. [CLIFF]");
  }
  return [...header, "> SCORECARD", "Expected: Functional, fifty. Proved: Functional, forty-seven.", "The ferry file closed."].join("\n");
}

// Explicit editorial outcomes for tests which publish a draft. Parser fixtures remain unchanged.
export function reviewedSample(source = sample()) {
  const fights = [], mass = [];
  const draft = source.replaceAll("[FIGHT]", () => {
    const n = fights.length + 1;
    const kind = n <= 2 ? "Rescue Kill" : n === 3 ? "Team Fight" : n === 4 ? "Defensive Fight" : "Kill";
    const quote = "The runner lies dead at pier " + n + ".";
    fights.push({kind, quote, direct: n !== 3 ? 1 : 0, shared: n === 3 ? 1 : 0,
      saved: "Ferry passenger", effect: "The passenger reaches shore."});
    return "[FIGHT]\n" + quote;
  }).replace("> SCORECARD", () => {
    mass.push({day: 21, minimum: 300, quote: "The fire killed three hundred zombies. [WIDE]"},
      {day: 49, minimum: 400, quote: "Four hundred more died in the collapse. [WIDE]"});
    return mass.map(m => m.quote).join("\n") + "\n> SCORECARD";
  });
  const review = JSON.stringify({draftHash: createHash("sha256").update(draft).digest("hex"),
    fights, mass, profession: "A ferry worker", progression: "Learns to delegate", variety: "Pier and gates",
    consequences: "The ship is gone"});
  return {draft, review};
}

export function sandbox(t) {
  const base = path.join(video, "pipeline");
  const root = fs.mkdtempSync(path.join(base, ".check-s0b-"));
  t.after(() => {
    assert.equal(path.dirname(root), base);
    assert(path.basename(root).startsWith(".check-s0b-"));
    fs.rmSync(root, {recursive: true, force: true});
  });
  for (const file of ["pipeline/ingest.mjs", "pipeline/atlas/lib.mjs", "pipeline/atlas/current/catalogue.mjs",
    "channel/atlas/venue_sets.json", "pipeline/h3/venue/catalog.mjs", "pipeline/h3/venue/lot-geometry.mjs",
    "pipeline/h3/venue/film-sets.mjs",
    ...["design","design-io","design-evidence","design-report","requirements","contract","narrative",
      "compare","measure","plan-facts"].map(s=>"pipeline/h3/venue/fit/"+s+".mjs"),
    "channel/h3/engine/atlas-area.js", "channel/h3/engine/face-performance.js", "channel/h3/engine/visemes.js",
    ...["common", "production-method", "script", "score-v7", "h3-writing",
      "script-check", "script-source", "atlas-sites", "layout", "continuity"].map(s => "pipeline/lib/" + s + ".mjs")])
    fs.cpSync(path.join(video, file), path.join(root, file));
  const id = "0".repeat(64), build = path.join(root, "channel/atlas/build");
  fs.mkdirSync(path.join(build, "releases", id), {recursive: true});
  fs.writeFileSync(path.join(build, "current.json"), JSON.stringify({schema: 1, id, layouts: [{name: "BEL", base: "BEL"}]}));
  fs.writeFileSync(path.join(build, "releases", id, "atlas.json"), JSON.stringify({
    cities: [{id: "BEL", name: "Bellhaven"}], landmarks: [{id: "BEL-pier", name: "Pier", city: "BEL"}]}));
  const file = path.join(root, "story draft.md");
  const run = (command, args, expected, repo = root) => {
    const r = spawnSync(process.execPath, [command, ...args], {cwd: root, windowsHide: true, timeout: 15000,
      env: {...process.env, SBP_REPO: repo}, encoding: "utf8"});
    assert.equal(r.status, expected, r.stderr + r.stdout);
    return r;
  };
  const check = (stage, expected = 0, repo) => JSON.parse(run(path.join(roomRoot(), "tools/check.mjs"),
    [...(stage ? [stage] : []), file, "--json"], expected, repo).stdout);
  const ingest = code => run("pipeline/ingest.mjs", ["--file", file, "--folder", "isolated"], code);
  return {root, file, check, ingest, write: md => fs.writeFileSync(file, md)};
}
