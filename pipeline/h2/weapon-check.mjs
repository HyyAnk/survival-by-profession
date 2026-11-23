// H2 — weapon list check (2026-11-23 debt pass). Every fight-matrix weapon (rig H2.MATRIX.WEAPON, guns aside) must be:
//   · a "real hand weapon" in the tier table (weapon-kinds.mjs MELEE → combat-tiers.mjs: dead per shot, kill spacing)  — else exit 1
//   · listed for the loadout / drop kits (rig H2.WEAP_RE)                                                            — else a warning
// and its foley class (blade / blunt, weapon-kinds.mjs BLADE) is printed. Run it after adding a weapon:  node pipeline/h2/weapon-check.mjs [--all]
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { CHANNEL_DIR, parseArgs } from "../lib/common.mjs";
import { El } from "./engine-node.mjs";
import { BLADE, NOT_MELEE } from "./weapon-kinds.mjs";
import { tierOf } from "./combat-tiers.mjs";

const args = parseArgs();
const ctx = { document: { createElementNS: (n, t) => new El(t), createElement: (t) => new El(t), querySelector: () => null }, console, Math, JSON };
ctx.window = ctx; vm.createContext(ctx);
ctx.H2_DATA = { cast: { motion: 99, characters: {} }, world: {}, plates: {}, env: null }; // the highest level: every gated WEAPON entry shows
vm.runInContext(fs.readFileSync(path.join(CHANNEL_DIR, "h2", "rig.js"), "utf8"), ctx, { filename: "rig.js" });
const H = ctx.H2, W = H.MATRIX.WEAPON, RE = H.WEAP_RE, isM = H.isMelee || ((k) => RE.test(k));
const names = [...new Set([...Object.keys(W), ...Object.getOwnPropertyNames(W)])].filter((k) => W[k] && W[k].fam !== "longgun").sort();
let bad = 0, warn = 0;
const rows = [];
for (const k of names) {
  const tier = tierOf(k), kit = isM(k), cls = BLADE.test(k) ? "blade" : "blunt";
  const err = tier !== "melee" && !NOT_MELEE[k] ? `tier "${tier}" (add it to weapon-kinds.mjs MELEE, or to NOT_MELEE with the reason)` : "", wn = !kit ? "not a held weapon for the kits (H2.isMelee: motion-21 stow / draw / drop skip it)" : "";
  if (err) bad++; if (wn) warn++;
  if (err || (wn && args.all) || args.all) rows.push(`${err ? "✗" : wn ? "!" : "✓"} ${k.padEnd(18)} fam ${W[k].fam.padEnd(7)} len ${String(W[k].len).padEnd(5)} foley ${cls.padEnd(6)} ${err} ${wn}`.trimEnd());
}
console.log(rows.join("\n"));
console.log(`weapon-check: ${names.length} matrix weapons · ${bad} not counted as a hand weapon · ${Object.keys(NOT_MELEE).length} improvised / burner by design · ${warn} outside the kits' weapons (H2.isMelee; the improvised extinguisher / burner on purpose)`);
process.exit(bad ? 1 : 0);
