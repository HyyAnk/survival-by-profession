// Tests for the layout / % STAGE / props / loadout / fortify checks (pipeline/lib/layout.mjs, docs/script-agent-layout-continuity-prompt.md).
//   node pipeline/fixtures/test-layout.mjs        → exit 0 when every expectation holds
// H3-E900_layout_ok.md must pass clean (also the places + continuity checks ingest runs); H3-E901_layout_errors.md carries one
// deliberate error per check; H2 scripts (E000, and the ok fixture re-labelled H2) must be untouched.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseScript } from "../lib/script.mjs";
import { checkPlaces } from "../lib/atlas-sites.mjs";
import { checkContinuity } from "../lib/continuity.mjs";
import { checkLayout, carryOn, resolveItem, doorKinds } from "../lib/layout.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const read = (f) => fs.readFileSync(path.join(HERE, f), "utf8");
let fails = 0;
const ok = (cond, msg) => { if (!cond) { fails++; console.log(`  FAIL ${msg}`); } };

// 1. the clean fixture
{
  const md = read("H3-E900_layout_ok.md");
  const p = parseScript(md);
  const lay = checkLayout(p.front, p.lines);
  const pl = checkPlaces(p.front, p.lines);
  const co = await checkContinuity(p.front, p.lines);
  ok(lay.used, "ok fixture: layout checks are used");
  for (const w of [...lay.warnings, ...pl.warnings, ...co.warnings]) ok(false, `ok fixture warns: ${w}`);
  ok(lay.needs.length === 0, `ok fixture: no needs (${lay.needs.map((n) => n.what).join(", ")})`);
  const s1 = lay.stage.find((s) => s.scene === 1);
  const c = (t) => s1?.clauses.find((x) => x.text.startsWith(t));
  ok(c("dead from")?.ref === "front_shutter" && c("dead from")?.kind === "door", "% STAGE: dead from front_shutter = a door");
  ok(c("you at")?.kind === "mark" && c("you at")?.note === "cover" && c("you at")?.who_id === "you", "% STAGE: you at desk (cover) = a mark, note cover");
  ok(c("baton")?.hold?.slot === "right" && c("baton")?.hold?.item === "baton", "% STAGE: baton right hand = a hold");
  ok(c("Kit")?.who_id === "kit", "% STAGE: Kit → kit");
  ok(c("exit")?.ref === "stairs_up", "% STAGE: exit stairs_up");
  const s3 = lay.stage.find((s) => s.scene === 3);
  ok(s3?.clauses[0].screen === "LEFT" && s3?.clauses[0].who === "you", "% STAGE: LEFT/RIGHT still accepted (you LEFT by the air units)");
  ok(carryOn(lay.loadout, "you", 5)?.right?.item === "baton", "carry Day 5: baton in the right hand");
  ok(carryOn(lay.loadout, "you", 9)?.right?.variant === "machete" && carryOn(lay.loadout, "you", 9)?.left?.prop === "long_shield", "carry Day 9: machete right, the long shield left (slots merge)");
  ok(carryOn(lay.loadout, "you", 31)?.belt.length === 0, "carry Day 31: pistol lost");
  ok(carryOn(lay.loadout, "kit", 1) === null && carryOn(lay.loadout, "kit", 2)?.right?.item === "pry_bar", "Kit carries the crowbar from Day 2");
  const fs0 = lay.fortify[0];
  ok(fs0?.place === "the custody suite" && fs0?.at === "front_shutter" && fs0?.broken_day === 23 && fs0?.item?.item === "locker_safe", "fortify resolves its place, door and item");
  const door = lay.places[0]?.doors.find((d) => d.id === "front_shutter");
  ok(door?.item === "door" && door?.variant === "roller" && door?.prefab === "roller_shutter", "door kind roller → items.json door.roller, prefab roller_shutter");
  ok(lay.places[0]?.zones.find((z) => z.id === "cells")?.states.length === 2, "zone states by day");
}

// 2. the fixture with deliberate errors: every check must fire
{
  const p = parseScript(read("H3-E901_layout_errors.md"));
  const lay = checkLayout(p.front, p.lines);
  const all = lay.warnings.join("\n");
  const expect = [
    [/zone cells state "haunted"/, "unknown zone state"],
    [/mark desk item — .*no variant "throne"/, "unknown item variant on a mark"],
    [/mark bench is in zone "yard"/, "mark in an unknown zone"],
    [/id "lobby" used twice/, "duplicate id"],
    [/door front_shutter kind "portcullis"/, "unknown door kind"],
    [/door cage_door opens on zone "attic"/, "door on an unknown zone"],
    [/props "the long shield": no items.json id/, "prop without an id (old v6 form)"],
    [/props "the brass lantern": "storm_lantern" is not in/, "prop with an unknown item"],
    [/loadout of you, Day 0: "laser_rifle" is not in/, "loadout item not in items.json"],
    [/right holds 2 things/, "two things in one hand"],
    [/loadout of you: day 70 is outside the story/, "loadout day outside the story"],
    [/fortify "sofa against the door": day 64 is outside/, "fortify day outside the story"],
    [/fortify "desk wall": broken_day 4/, "broken_day before its day"],
    [/fortify "chain on the armoury door": zone "armoury" is in no layout/, "fortify in an unknown zone"],
    [/fortify "boards on the window": at "window" is no mark or door/, "fortify at an unknown mark"],
    [/"sandbag_wall_xl" is not in/, "fortify item not in items.json"],
    [/"front_shuter" is no zone, mark or door/, "% STAGE typo"],
    [/"helipad" is no zone, mark or door of "the custody suite" \(it is in "the hospital roof"\)/, "% STAGE mark of another place"],
    [/you holds shotgun, but the loadout on Day 0/, "% STAGE weapon not in the loadout"],
  ];
  for (const [re, what] of expect) ok(re.test(all), `errors fixture: no warning for ${what}`);
  const refs = lay.needs.map((n) => n.ref || n.what);
  for (const r of ["laser_rifle", "storm_lantern", "sandbag_wall_xl", "furniture.throne"]) ok(refs.includes(r), `errors fixture: ${r} is not a need`);
  ok(lay.needs.some((n) => /the long shield/.test(n.what)), "errors fixture: a prop without an id is a need");
}

// 3. H2 scripts are untouched
{
  const e0 = parseScript(fs.readFileSync(path.join(HERE, "E000_script_final.md"), "utf8"));
  ok(!checkLayout(e0.front, e0.lines).used, "E000 (H2-era fixture): checks unused");
  const h2 = parseScript(read("H3-E900_layout_ok.md").replace("production_method: H3", "production_method: H2"));
  const r = checkLayout(h2.front, h2.lines);
  ok(!r.used && !r.warnings.length, "the ok fixture labelled H2: checks unused");
}

// 4. vocabulary sanity: door kinds come from items.json, every prefab named exists in prefabs.js
{
  const pre = fs.readFileSync(path.join(HERE, "..", "..", "channel", "h3", "engine", "prefabs.js"), "utf8");
  for (const k of ["roller", "wood", "steel", "glass", "bars", "double", "hatch"]) ok(doorKinds().includes(k), `door kind ${k}`);
  for (const pf of ["roller_shutter", "hinged_door", "cell_door", "gym_double_doors", "hatch_claw"]) ok(new RegExp(`\\b${pf}\\(ctx`).test(pre), `prefab ${pf} in prefabs.js`);
  ok(resolveItem("machete").item === "knife" && resolveItem("felling_axe").variant === "felling_axe", "bare variant names resolve");
  ok(!resolveItem("rifle").ok || resolveItem("rifle").item, "rifle resolves or asks");
  ok(!resolveItem("glass").ok && /bottle\.glass|door\.glass/.test(resolveItem("glass").why), "an ambiguous variant asks for id.variant");
}

console.log(fails ? `${fails} failure(s)` : "layout tests: all passed");
process.exit(fails ? 1 : 0);
