// H2 — fight matrix (2026-11-07): every weapon × every situation, staged by the engine itself and measured.
//   node pipeline/h2/fight-matrix.mjs <episode / stage dir> [--plate id] [--weapons knife,bar,…] [--situations stand,crouch,…] [--sheet]
// Writes h2/parts/matrix.json in that dir (one 2 s shot per cell: the attacker with the weapon, one dead in the situation, a strike
// `pose: "auto"` at 1.0 s — or aimed gunfire for the gun rows), runs reach-check on it and prints a table: the blow the engine chose
// and the gap (rig units; ✗ = out of reach / standing on the body / a round missing by > 6). --sheet also snapshots every contact
// (preview.mjs → h2/preview/matrix/snaps/contact-sheet.jpg). Exit 1 when any cell fails. Guide: pipeline/h2/guide/fight-matrix.md.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { readJson, parseArgs, CHANNEL_DIR } from "../lib/common.mjs";

const args = parseArgs();
const dir = path.resolve(args._[0] || ".");
const HERE = path.dirname(fileURLToPath(import.meta.url));
const ep = readJson(path.join(dir, "episode.json"));
const meta = readJson(path.join(dir, "h2", "plates_meta.json"));
const cast = readJson(path.join(dir, "h2", "cast.json"));
const plate = args.plate || Object.keys(meta).find((k) => meta[k] && meta[k].ground) || Object.keys(meta)[0];
const M = meta[plate] || {};
const g = Array.isArray(M.ground) ? M.ground : [[900, 260], [1080, 260]];
const Y = Math.round(Math.min(1000, Math.max(g[0][0], g[1][0]) - 60));
const px = g[0][1] + ((Y - g[0][0]) / ((g[1][0] - g[0][0]) || 1)) * (g[1][1] - g[0][1]);
const S = +(px / 100).toFixed(3); // explicit size: the same for every figure (a stair step above / below does not change it)
const world = readJson(path.join(CHANNEL_DIR, "h2", "worlds", `${(ep.front && ep.front.world && ep.front.world.id) || "W01"}.json`), {});
const ZW = Object.keys(world.variants || {})[0] || "dead";
const hero = Object.keys(cast.characters || {}).find((k) => (cast.characters[k].role || "") === "hero") || "you";

const WEAPONS = {
  knife: { prop: { type: "combat_knife" } }, knife_l: { prop: { type: "pistol" }, prop2: { type: "combat_knife" }, hand: 0 },
  cake_knife: { prop: { type: "cake_knife" } }, shears: { prop: { type: "pruning_shears" } }, // H2-E035 A: knife family (20.2 / 7.4 past the fist)
  bar: { prop: { type: "pry_bar" } }, axe: { prop: { type: "fire_axe" } }, bat: { prop: { type: "bat", wood: "ash" }, pose: "bat_stance" }, // H2-E031 A: the two-hand bat poses (bat_swing_* / bat_chop*)
  bat_handle: { prop: { type: "bat_handle" }, pose: "twin_guard" }, // H2-E031 A: a broken bat = the spike family (14)
  sledge: { prop: { type: "sledgehammer" }, pose: "sledge_ready" }, staff: { prop: { type: "staff" }, pose: "staff_ready" }, fork: { prop: { type: "pitchfork", upright: false }, pose: "staff_ready" },
  point: { prop: { type: "lab_point" }, prop2: { type: "safety_screen" }, pose: "push" }, // one-hand point + the screen in hand 0 (H2-E018)
  podger: { prop: { type: "podger" }, pose: "twin_guard" }, // H2-E030: the spike family (one hand, hand 1)
  marlinspike: { prop: { type: "marlinspike" }, pose: "twin_guard" }, // H2-E043 pass A: a sailor's steel spike = the spike family (14)
  stand: { prop: { type: "coat_stand" }, pose: "stand_ready" }, // H2-E030: the stand family (coat_stand, base first, two hands)
  pole: { prop: { type: "light_pole" }, pose: "pole_ready", far: 2.05 }, clamp: { prop: { type: "light_clamp" }, pose: "bar_ready" }, sling: { prop: { type: "sling_shackle" }, pose: "bar_ready" }, // H2-E020 v05 … + H2-E028 sling (clamp family, 33): light_pole (reach ≈ 3 m) + light_clamp
  sword: { prop: { type: "sword" }, pose: "sword_ready" }, butt: { prop: { type: "carbine" }, pose: "ready" }, boot: {},
  halligan: { prop: { type: "halligan" }, pose: "bar_ready" }, // H2-E036 A: the halligan bar = bar family (len 34)
  cleaver: { prop: { type: "cleaver" }, pose: "bar_ready", minMotion: 12 }, // H2-E035 B: motion 12 = the bar family (len 18); a lower motion lists it only when named
  // H2-E019 A (motion 14; a lower motion lists them only when named): the golf iron (bat family 46, two-hand bat poses), the gold ribbon
  // scissors + the noodle strainer (halligan looks: bar family 34), the telescopic baton (bar family 24)
  golf: { prop: { type: "golf_club", iron: true }, pose: "bat_stance", minMotion: 14 }, ribbon_scissors: { prop: { type: "halligan", look: "ribbon_scissors" }, pose: "bar_ready", minMotion: 14 },
  strainer: { prop: { type: "halligan", look: "strainer" }, pose: "bar_ready", minMotion: 14 }, tele_baton: { prop: { type: "baton", tele: true }, pose: "bar_ready", minMotion: 14 },
  wrench: { prop: { type: "wrench", look: "torque" }, pose: "bar_ready", minMotion: 15 }, // H2-E037 C3: motion 15 = the wrench in the bar family (len 23, no swing_low)
  slasher: { prop: { type: "hedge_slasher" }, pose: "bat_stance", minMotion: 16 }, // H2-E038 v08: Cass's long-handled hedge slasher (bat family, len 46, two-hand bat poses)
  // H2-E016 pass A weapons (rows added in pass B, 2026-11-20 — the matrix stage was rebuilt then: pipeline/h2/matrix_stage): the two-hand
  // coupling pin (bar 20), the flanged city mace (bar 48), the track bar (bar 62: floor blow tbar_ground), the gavel (bar 12)
  coupling_pin: { prop: { type: "coupling_pin", bagged: false }, pose: "bar_ready" }, mace: { prop: { type: "mace", look: "flanged" }, pose: "bar_ready" },
  track_bar: { prop: { type: "track_bar" }, pose: "bar_ready" }, gavel: { prop: { type: "gavel" }, pose: "bar_ready" },
  // motion 40 (2026-11-23, riot kit + splitting axe; a lower motion lists them only when named): the riot baton (bar 28), the baton with a
  // riot shield in hand 0 (the motion-40 guard + over-the-rim blows), the splitting axe (sledge 44: two-hand heavy blows, never a thrust)
  riot_baton: { prop: { type: "riot_baton" }, pose: "bar_ready", minMotion: 40 }, riot_shield: { prop: { type: "riot_baton" }, prop2: { type: "riot_shield", rim: "#1c1d20" }, pose: "shield_guard", minMotion: 40 },
  split_axe: { prop: { type: "splitting_axe" }, pose: "sledge_ready", minMotion: 40 },
  spade: { prop: { type: "spade" }, pose: "bat_stance", minMotion: 52 }, // H2-E041 fix pass: the spade = bat family 46 (swings + blade jabs)
  rifle_fire: { prop: { type: "carbine" }, pose: "ready", fire: true }, pistol_fire: { prop: { type: "pistol" }, pose: "pistol_low", fire: "turn" },
};
const RISE = 11; // one stair tread (rig units)
const SITS = {
  stand: { pose: "z_stand" }, crouch: { pose: "z_crouch_over" }, kneel: { pose: "kneel" }, lower: { pose: "z_stand", dy: RISE }, higher: { pose: "z_stand", dy: -RISE },
  crawl: { pose: "z_crawl", lying: 1 }, prone: { pose: "z_prone_reach", lying: 1 }, supine: { pose: "z_supine_claw", lying: 1, face: 1 },
  emerge: { pose: "z_stand", emerge: true }, toward: { pose: "z_lie_toward_reach", lying: 1 },
  // H2-E020 v05 (only when named in --situations): a dead one standing ~1 m / ~1.75 m BELOW (a pile under a rail, the foot of a ladder)
  below: { pose: "z_stand", dy: 55, opt: true }, below2: { pose: "z_stand", dy: 100, opt: true },
  // water pass (motion 43, 2026-11-23; only when named): a dead one IN the water — wading waist-deep on the hero's own floor, then standing in
  // the water beside a dock / deck / boat the hero stands on (its feet ≈ 0.8 / 1.0 body heights below, cut waist / chest deep: `sink`)
  wade: { pose: "z_stand", sink: 0.5, opt: true }, water_waist: { pose: "z_stand", dy: 80, sink: 0.5, opt: true }, water_chest: { pose: "z_stand", dy: 100, sink: 0.72, opt: true },
};
const wl = String(args.weapons || Object.keys(WEAPONS).filter((w) => !WEAPONS[w].minMotion || (cast.motion || 1) >= WEAPONS[w].minMotion).join(",")).split(",").filter((w) => WEAPONS[w]);
const sl = String(args.situations || Object.keys(SITS).filter((k) => !SITS[k].opt).join(",")).split(",").filter((s) => SITS[s]);
const shots = [];
for (const w of wl) for (const sit of sl) {
  const Wp = WEAPONS[w], St = SITS[sit], id = `mx_${w}__${sit}`, ax = 640;
  const zx = St.lying ? ax + Math.round(1.6 * 100 * S) : ax + Math.round((Wp.far ?? 1.25) * 100 * S); // standing: beyond the longest reach (the step-in only steps in)
  const hero_ = { who: hero, key: "a", x: ax, y: Y, s: S, face: 1, pose: Wp.pose || "stand", ...(Wp.prop ? { prop: Wp.prop } : {}), ...(Wp.prop2 ? { prop2: Wp.prop2 } : {}), do: [] };
  const z = { who: ZW, key: "z", x: zx, y: Y + Math.round((St.dy || 0) * S), s: S, face: St.face || -1, pose: St.pose, offWalk: true, do: [] };
  if (St.emerge) z.do.push({ t: 0, emerge: { dur: 2.4, hole: true } });
  if (St.sink) z.sink = { depth: St.sink, edge: "water" }; // water pass: cut at the water line (the body stands on the bed below)
  const stage = { plate, actors: [hero_, z], objects: [] };
  if (Wp.fire) stage.objects.push({ type: "gunfire", actor: "a", shots: [1.0], target: "z", pt: "head", ...(Wp.fire === "turn" ? { turn: false } : {}) });
  else hero_.do.push({ t: 1.0, strike: { target: "z", pose: "auto", weight: "kill", pt: "head", ...(Wp.hand != null ? { hand: Wp.hand } : {}) } });
  shots.push({ id, start: 0, end: 2.0, stage });
}
const rel = "h2/parts/matrix.json";
fs.mkdirSync(path.join(dir, "h2", "parts"), { recursive: true });
fs.writeFileSync(path.join(dir, rel), JSON.stringify({ note: "fight-matrix.mjs output — every weapon × situation (generated; rewritten on every run)", shots }, null, 1));

// reach-check every cell (all rows)
let out = "";
try { out = execFileSync(process.execPath, [path.join(HERE, "reach-check.mjs"), dir, "--file", rel, "--all", "--guns"], { encoding: "utf8", maxBuffer: 1 << 26 }); }
catch (e) { out = (e.stdout || "") + (e.stderr || ""); }
const cell = {};
let cur = null;
for (const line of out.split(/\r?\n/)) {
  const h = /^(mx_\S+): /.exec(line); if (h) { cur = h[1]; continue; }
  if (!cur) continue;
  const b = /^\s*(!?)\s+[\d.]+s \S+→\S+ (\S+)\s+\S+\s*(·[^g]*)?gap\s+(-?[\d.]+) u/.exec(line);
  if (b) { cell[cur] = { bad: b[1] === "!", pose: b[2], gap: +b[4], onBody: !!b[3] }; continue; }
  const r = /^\s*(!?)\s+[\d.]+s \S+→\S+ gunfire.*bore passes ([\d.]+) u/.exec(line);
  if (r) cell[cur] = { bad: r[1] === "!", pose: "gunfire", gap: +r[2] };
}
// table
const head = ["weapon".padEnd(11), ...sl.map((s) => s.padEnd(22))].join("");
const lines = [head];
let fails = 0;
for (const w of wl) {
  const row = [w.padEnd(11)];
  for (const sit of sl) {
    const c = cell[`mx_${w}__${sit}`];
    if (!c) { row.push("— (no contact)".padEnd(22)); fails++; continue; }
    if (c.bad) fails++;
    row.push(`${c.bad ? "✗" : "✓"} ${c.pose.slice(0, 15)} ${c.gap.toFixed(1)}${c.onBody ? " BODY" : ""}`.padEnd(22));
  }
  lines.push(row.join(""));
}
const md = `# Fight matrix — ${path.basename(dir)} · plate ${plate} · s ${S}\n\n\`\`\`\n${lines.join("\n")}\n\`\`\`\n\n✓/✗ = reach-check (gap in rig units to the head surface; a round: how far the bore passes from the point). ${fails} cell(s) fail.\n`;
fs.mkdirSync(path.join(dir, "h2", "fights"), { recursive: true });
fs.writeFileSync(path.join(dir, "h2", "fights", "matrix.md"), md);
console.log(lines.join("\n"));
console.log(`\n${shots.length} cells · ${fails} fail · table → ${path.join(dir, "h2", "fights", "matrix.md")}`);
if (args.sheet) {
  try { const r = execFileSync(process.execPath, [path.join(HERE, "preview.mjs"), dir, "--file", rel, "--tag", "matrix", "--at", "0.52"], { encoding: "utf8", maxBuffer: 1 << 26 }); console.log(r.trim().split("\n").pop()); }
  catch (e) { console.log("sheet failed:", String(e.stdout || e.message).slice(-300)); }
}
process.exit(fails ? 1 : 0);
