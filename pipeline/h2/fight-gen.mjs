// H2 fight choreographer (H2-E029 engine pass C, 2026-11-06) — the channel's standard way to stage a fight.
//   node pipeline/h2/fight-gen.mjs <episode dir> <shot id | path/to/<shot id>.fight.json> [--part h2/parts/pNN.json] [--dry] [--check] [--strip]
// Reads <ep>/h2/fights/<shot id>.fight.json (a compact choreography), writes the shot's actors / objects / crowd / sfx / cam into the
// part file that holds the shot (by id; generated items carry `gen: "fight"` and are replaced on every run, everything else in the
// shot is kept). Every zombie is timed to arrive in range for its beat (reach read off the engine's own pose geometry), bodies drop /
// tumble / go over rails / get dragged clear, facings never flip mid-blow (a twin_turn before a blow at the other side), every round
// names its target, one SFX per contact. Fits the beats into the shot's duration (shots.json) or reports that it does not fit.
//   --dry    print the timeline (beats, spots, arrivals, warnings) and write nothing
//   --check  after writing: validate.mjs + reach-check.mjs on the shot
//   --strip  after writing: a 9-sample strip → <ep>/h2/fights/<shot id>.strip.jpg
// Format, recipes, timings: pipeline/h2/guide/close-quarters.md "Fight choreographer".
// H2-SP01 pass C: beat `cleave { targets?: [2–3 keys] | n, pose?, wind?, gap? }` — one level blade stroke through two or three dead placed
// along the blade (SPECIAL; a laser_blade / sword in hand 1): one strike at the farthest with `cleave` = the nearer ones.
// H2-E038 A (flame weeder, guide/fights-combat.md "Flame weeder fights"): beats `burn { target?, burst?, fall?, run?, style?, dist? }`
// (one dead: the attacker plants and fires; it is placed ≈ 1.5 figure heights out, keeps coming, catches at T + 0.08 and drops
// 1–3 s later), `burn_pair { targets?: [a, b] }` (one burst, two dead), `sweep_burn { targets?: [3–4 keys] | n }` (one sweep over a
// line 1.2–2.1 heights out, they catch one after another) — each writes ONE strike { pose: "burn" | "wand_sweep", target | targets,
// burst?, burn?: { fall, run, style } } (the engine picks wand_aim / _low / _up and adds each target's burn); the attacker must hold a
// `weeder_wand` in hand 1. `pole_hold { target?, by?, until? }`: the catch pole (`catch_pole`, default by = the teammate holding
// one) hooks the dead one at pole length (fist + 86 units) and holds it — a hold, never a kill; the finishing blow keeps its spot.
// H2-E016 A (guide/fights-combat.md "Missed blows that ring (H2-E016)"): beats `miss_ring { target?, ring?: false }` (an auto blow that
// MISSES — swung from 14 units too far back (the engine's miss `short`), the end stops short of the head, rings off stone / a rail / a door frame: strike `miss: "ring"` = no hit + a spark;
// the dead one keeps coming), `second_blow { target? (default: this attacker's last target) }` (an auto KILL on the same dead one — at
// ORDINARY the one after a miss lands; never set up again), `drag_free { target (a living actor of the fight), to, at? ("collar"), dur? }`
// (an ally pulls someone out from under / away: step `drag { …, alive: true }`). A baton / bar / bat in hand 1 makes `stab_up` the swing
// up from the floor (`supine_swing`); a bar of len ≥ 55 (track_bar) makes `chop_down` the end rammed down (`tbar_ground`).
import fs from "node:fs";
import { active as injActive, handicap as injHandicap } from "./injury-lib.mjs"; // injury pass (motion 47, guide/injuries.md)
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { readJson, writeJson, parseArgs } from "../lib/common.mjs";
import { loadEngine } from "./engine-node.mjs";
import { loadPlatesMeta } from "./data.mjs";
import { tierOf, isGunTier, maxTier, limitFor, fmtMax, BURN_REACH } from "./combat-tiers.mjs";

const args = parseArgs();
const dir = path.resolve(args._[0] || ".");
let fightPath = args._[1];
if (!fightPath) { console.error("usage: fight-gen.mjs <episode dir> <shot id | file.fight.json> [--part …] [--dry] [--check] [--strip]"); process.exit(2); }
if (!/\.json$/.test(fightPath)) fightPath = path.join(dir, "h2", "fights", `${fightPath}.fight.json`);
fightPath = path.resolve(fightPath);
const FG = readJson(fightPath);
const shotId = FG.shot || path.basename(fightPath).replace(/\.fight\.json$/, "");
const errors = [], warns = [];
const ERR = (m) => errors.push(m), WARN = (m) => warns.push(m);
const NOTES = []; // changes fight-gen made to a written beat (printed, not warnings)

// ---------------- the shot, its part file, its plate
const plan = readJson(path.join(dir, "shots.json"), { shots: [] });
const planShot = (plan.shots || []).find((s) => s.id === shotId) || {};
const partsDir = path.join(dir, "h2", "parts");
let partFile = args.part ? path.resolve(dir, args.part) : FG.part ? path.resolve(dir, FG.part) : null;
if (!partFile && fs.existsSync(partsDir)) for (const f of fs.readdirSync(partsDir).filter((x) => /\.json$/.test(x)).sort()) { const j = readJson(path.join(partsDir, f), {}); if ((j.shots || []).some((s) => s.id === shotId)) { partFile = path.join(partsDir, f); break; } }
if (!partFile) { console.error(`no part file holds ${shotId}: give --part h2/parts/pNN.json (created when missing)`); process.exit(2); }
const part = readJson(partFile, { part: null, shots: [] });
let pshot = (part.shots || []).find((s) => s.id === shotId);
if (!pshot) { pshot = { id: shotId, stage: {} }; (part.shots ||= []).push(pshot); }
pshot.stage ||= {};
const stage = pshot.stage;
const plate = FG.plate || stage.plate;
if (!plate) { console.error(`${shotId}: no plate (fight "plate" or the part shot's stage.plate)`); process.exit(2); }
stage.plate = plate;
const DUR = +(FG.dur ?? (planShot.end != null && planShot.start != null ? planShot.end - planShot.start : planShot.dur)) || 0; // the build / preview length (end − start)
if (!(DUR > 0)) { console.error(`${shotId}: no duration (shots.json dur, or "dur" in the fight file)`); process.exit(2); }
const metaAll = loadPlatesMeta(dir), meta = metaAll[plate] || {};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
if (!metaAll[plate]) WARN(`plate "${plate}" has no plates_meta entry: default ground, no spots / rails`);

// ---------------- the engine (pose geometry, the same numbers the stage uses)
const E = loadEngine(dir), H = E.ctx.H2, CQ = H.CQB, cast = E.ctx.H2_DATA.cast, world = E.ctx.H2_DATA.world;
const isKnifeTy = (ty) => ty === "combat_knife" || ty === "kunai" || !!(ty && H.MATRIX && H.MATRIX.WEAPON && H.MATRIX.WEAPON[ty] && H.MATRIX.WEAPON[ty].fam === "knife"); // H2-E035 A: any knife-family weapon (cake_knife, pruning_shears) is a knife
const STR0 = { light: { wind: 0.22, swing: 0.07, hold: 0.067, catch: 0.13 }, heavy: { wind: 0.36, swing: 0.1, hold: 0.1, catch: 0.2 }, kill: { wind: 0.42, swing: 0.1, hold: 0.167, catch: 0.27 } };
// owner 2026-11-06 (H2-E029 review: "fights hesitate — no stopping, no waiting"): tempo "fierce" is the DEFAULT — every blow is a
// snap (wind-up × 0.4, a 2-frame hit-stop, catch-up × 0.4: the engine's strikeW), written as strike.tempo "fierce"; the dead come
// in at a run and lunge straight into the blow. "tempo": "cinematic" in the fight file = the old held wind-up + long hit-stop.
const TEMPO = FG.tempo || "fierce", FIERCE = TEMPO === "fierce";
const STR = FIERCE ? Object.fromEntries(Object.entries(STR0).map(([k, w]) => [k, { wind: w.wind * 0.4, swing: w.swing, hold: Math.min(w.hold, 0.067), catch: w.catch * 0.4 }])) : STR0;
const specOf = (who) => { if (/^animal:/.test(who || "")) return { kind: "animal", species: String(who).slice(7).split("@")[0], height: 1 }; try { return H.resolve(cast, who, world, 0); } catch (e) { ERR(`unknown character "${who}"`); return { height: 1, body: [] }; } };

// ---------------- ground lines (plates_meta ground / grounds in the engine's array form or the measure brief's { name: { ground, line } })
const gList = Array.isArray(meta.grounds) ? meta.grounds.map((g) => ({ ...g, name: g.id })) : Object.entries(meta.grounds || {}).map(([name, g]) => ({ ...g, name }));
const gByName = (n) => gList.find((g) => g.name === n) || null;
// the y of a ground polyline at x (null outside its x range: off the end of a stair flight the actor's own floor holds)
const lineY = (line, x) => { if (!line || line.length < 2) return null; for (let i = 0; i < line.length - 1; i++) { const [a, b] = [line[i], line[i + 1]]; if ((x - a[0]) * (x - b[0]) <= 0 && a[0] !== b[0]) return a[1] + ((x - a[0]) / (b[0] - a[0])) * (b[1] - a[1]); } return null; };
const groundPx = (G, y) => { const [a, b] = G, u = (y - a[0]) / ((b[0] - a[0]) || 1); return Math.max(20, a[1] + u * (b[1] - a[1])); };
// figure scale (px per rig unit) at a foot point, on a named ground or the plate's own
const scaleAt = (x, y, gname) => { const g = gname ? gByName(gname) : null; return groundPx((g && g.ground) || meta.ground || [[540, 160], [1080, 330]], y) / 100; };
// a named spot / [x, y] → [x, y]; "left" / "right" = just off the frame edge on the actor's line
const spotOf = (v, y0) => { if (Array.isArray(v)) return v; if (typeof v === "string" && meta.spots && meta.spots[v]) { const p = meta.spots[v]; return Array.isArray(p) ? p : [p.x, p.y]; } if (v === "left") return [-120, y0]; if (v === "right") return [2040, y0]; ERR(`unknown spot "${v}" on ${plate}`); return [960, y0 ?? 900]; };
const yOnGround = (x, y, gname) => { const g = gname ? gByName(gname) : null; const ly = g && g.line ? lineY(g.line, x) : null; return ly != null ? ly : y; };
// the engine form of the named grounds this shot stands on (stage.grounds), so a figure on a stair gets its scale and slope
const usedGrounds = new Set();
const stageGround = (name) => { const g = gByName(name); if (!g) return null; const out = { id: name, ground: g.ground || meta.ground, ...(g.line ? { line: [g.line[0], g.line[g.line.length - 1]] } : {}) }; if (g.area) out.area = g.area; else if (g.poly) out.poly = g.poly; else if (g.line) { const xs = g.line.map((p) => p[0]), ys = g.line.map((p) => p[1]); out.poly = [[Math.min(...xs) - 20, Math.min(...ys) - 40], [Math.max(...xs) + 20, Math.max(...ys) - 40], [Math.max(...xs) + 20, Math.max(...ys) + 40], [Math.min(...xs) - 20, Math.min(...ys) + 40]].map((p) => p.map(Math.round)); } return out; };

// ---------------- time: numbers (s) or "NN%" of the shot
const tOf = (v) => (typeof v === "string" && /%$/.test(v) ? (parseFloat(v) / 100) * DUR : +v);
const r3 = (v) => Math.round(v * 1000) / 1000, rx = (v) => Math.round(v);

// ---------------- the cast of the fight
const HERO = FG.hero || {};
const actors = {}; // key → { key, who, spec, x, y, face, s, h (px per unit × height), ground, pose, prop, prop2, do: [], team?, dead? }
const mkActor = (o, kind) => {
  const key = o.key || String(o.who).split("@")[0], spec = specOf(o.who), [x, y0] = spotOf(o.at ?? o.from ?? [960, 900]);
  const y = yOnGround(x, y0, o.ground), s = o.s || scaleAt(x, y, o.ground);
  if (o.ground) usedGrounds.add(o.ground);
  return (actors[key] = { key, who: o.who, spec, x, y, face: o.face ?? 1, s, h: s * (spec.height || 1), ground: o.ground, pose: o.pose, prop: o.prop, prop2: o.prop2, do: [], kind, src: o });
};
// hands: "twin" | "knife_pistol" | "pistol" | "knife" | { "0": prop, "1": prop }
const sheath = ((specOf(HERO.who || "you").body) || []).find((b) => b.type === "knife_sheaths") || {};
const KNIFE = { type: "combat_knife", color: sheath.color || "#17181b", ...(sheath.short ? { short: true } : {}), ...(sheath.reverse ? { reverse: true } : {}) };
const PISTOL = { type: "pistol", halo: true };
const handsOf = (h) => h === "twin" ? { 0: KNIFE, 1: KNIFE } : h === "knife_pistol" ? { 0: KNIFE, 1: PISTOL } : h === "pistol" ? { 1: PISTOL } : h === "knife" ? { 0: KNIFE } : h && typeof h === "object" ? h : {};
const hero = mkActor({ who: "you", ...HERO }, "hero");
{ const hd = handsOf(HERO.hands ?? "twin"); hero.prop = hd[1] ?? null; hero.prop2 = hd[0] ?? null; hero.pose ||= hero.prop && (hero.prop.type === "combat_knife" || hero.prop.type === "kunai") ? "twin_guard" : hero.prop && /bow$/.test(hero.prop.type) ? "bow_ready" : hero.prop && hero.prop.type === "crossbow" ? "ready" : "stand"; } // archery 2026-11-23: a bow / crossbow at the ready
for (const t of FG.team || []) { const a = mkActor(t, "team"); a.pose ||= "stand"; if (t.hands) { const hd = handsOf(t.hands); a.prop = hd[1] ?? null; a.prop2 = hd[0] ?? null; } }
// motion 34 (2026-11-22, guide/gunmen.md): LIVING GUNMEN — guards / raiders who shoot back. `gunmen: [{ id, who, at, face?, gun?:
// "pistol" | "carbine" | "shotgun" | … | prop, cover?: spot | [x, y] (he starts crouched there), pose?, expr? }]`; their beats:
// enemy_fire, take_cover, reload, surrender, move; the hero / team shoot them with fire_at.
for (const g of FG.gunmen || []) {
  const at = g.cover ?? g.at, a = mkActor({ ...g, key: g.id || g.key, at }, "gunman");
  a.prop = g.prop || (typeof g.gun === "object" ? g.gun : { type: g.gun || "pistol" });
  const pty = a.prop && (typeof a.prop === "string" ? a.prop : a.prop.type), pistol = pty === "pistol" || pty === "revolver";
  if (g.cover != null) { a.pose = g.pose || "crouch"; a._cover = { t: 0, pose: a.pose }; } else a.pose = g.pose || (pistol ? "pistol_low" : "ready");
  if (!a.src.expr) a.src.expr = "determined";
}
// motion 35 (2026-11-22, guide/hand-to-hand.md): living OPPONENTS fought hand to hand — `opponents: [{ id, who, at, face?, pose? ("guard"),
// prop?, expr? }]`; beats `attack` (either way, with the defence) and `slam` (also at the dead).
for (const o of FG.opponents || []) { const a = mkActor({ ...o, key: o.id || o.key }, "opponent"); a.pose = o.pose || "guard"; if (!a.src.expr) a.src.expr = "determined"; }
const typeOf = (p) => (p ? (typeof p === "string" ? p : p.type) : null);
// combat levels (motion 10, guide/fight-levels.md): each fighter's level (cast.json characters.<id>.combat, its arc by the shot's day,
// a shot's stage.combat.<key>, the fight file's "level" / team[].level) sets how often a kill is set up, the gaps, the dead it can take
const LVL = { SPECIAL: { max: 40, gap: 0.22, fin: 16 } /* H2-SP01 */, ELITE: { max: 16, gap: 0.45, fin: 8 }, SKILLED: { max: 10, gap: 0.7, fin: 3 }, ORDINARY: { max: 6, gap: 1.2, fin: 2 } }; // max / gap here = a melee weapon; the checks use combat-tiers.mjs (level × weapon, 2026-11-09)
const DAY = (() => { const bar = planShot.bar || ((plan.scenes || {})[planShot.scene] || {}).bar || "", m = /DAY\s+(\d+)/i.exec(bar); return m ? +m[1] : null; })();
const levelOf = (A) => {
  if ((cast.motion || 1) < 10 || !A) return null;
  const nm = (v) => (typeof v === "string" ? { level: v } : v || null), lv = (o) => (o && LVL[o.level] ? o : null);
  const own = lv(nm(A.src && A.src.level)) || (A.kind === "hero" ? lv(nm(FG.level)) : null) || lv(nm((stage.combat || {})[A.key])) || lv(nm(((planShot.stage || {}).combat || {})[A.key]));
  const c = ((cast.characters || {})[String(A.who).split("@")[0]] || {}).combat, base = lv(nm(c));
  let level = own ? own.level : base ? base.level : null;
  if (!own && base && DAY != null) for (const a of base.arc || []) if (a.day <= DAY && LVL[a.level]) level = a.level;
  if (!level) return null;
  const gun = (own && own.gun) || (base && base.gun) || level;
  return { level, gun: LVL[gun] ? gun : level, ...LVL[level] };
};
for (const A of Object.values(actors)) A.lv = levelOf(A);
// injury pass (motion 47, guide/injuries.md): a fighter hurt on this day fights below its level — kills spaced × 1.3 (bad) / × 1.12
// (light), fewer dead at once (× 0.7 / × 0.9); a hurt leg never kicks or sweeps (the beat becomes a shove, said below)
for (const A of Object.values(actors)) {
  if (Math.max(cast.motion || 1, FG.motion || 0, (stage && stage.motion) || 0, ((planShot.stage || {}).motion) || 0) < 47) break;
  A.inj = injActive(cast, { ...(A.src || {}), key: A.key, who: A.who }, { ...(planShot.stage || {}), ...(stage || {}) }, DAY);
  if (!A.inj.length) continue;
  A.hc = injHandicap(A.inj);
  if (A.lv) A.lv = { ...A.lv, gap: +(A.lv.gap * A.hc.gapMul).toFixed(2), max: Math.max(1, Math.floor(A.lv.max * A.hc.maxMul)), fin: A.hc.legBad ? Math.min(A.lv.fin, 2) : A.lv.fin, hurt: A.hc.sum };
}
if ((cast.motion || 1) >= 10 && !hero.lv) WARN(`the hero has no combat level (cast.json characters.${String(hero.who).split("@")[0]}.combat) — the fight is staged as before motion 10`);
if (hero.lv && hero.lv.level !== "ELITE" && hero.lv.level !== "SPECIAL" && ["twin", "knife_pistol"].includes(HERO.hands ?? "twin")) WARN(`hands "${HERO.hands ?? "twin"}" (two weapons) is an ELITE kit — ${hero.lv.level} fights with one weapon (hands "knife" / "pistol" / { "1": prop })`);

// lanes: { R: { side: 1, from, gap (× figure height, 0.45), gait, ground, choke (true: one body wide, a queue), clear: "<teammate key>", clear_to, fall } }
const LANES = {};
for (const [name, L] of Object.entries(FG.lanes || { R: {} })) LANES[name] = { name, side: L.side ?? (name === "L" ? -1 : 1), gap: L.gap ?? 0.45, gait: L.gait || (FIERCE ? "run" : "shamble"), choke: L.choke !== false, ...L, list: [] };
const ZV = FG.mix || ["zcr_tux", "zcr_suit_navy", "zcr_gown_gold", "zcr_guard", "zcr_maid", "zcr_porter", "zcr_croupier", "zcr_bellboy", "zcr_gown_black", "zcr_gown_teal"];
let zn = 0;
const dead = {};
const addDead = (o) => { const L = LANES[o.lane || "R"] || Object.values(LANES)[0]; const id = o.id || `z${++zn}`; const z = { id, lane: L.name, who: o.who || ZV[Object.keys(dead).length % ZV.length], state: o.state, enter: o.enter || "walk", from: o.from, edge: o.edge, src: o, beats: [] }; dead[id] = z; L.list.push(z); return z; };
for (const d of FG.dead || []) addDead(d);
for (const L of Object.values(LANES)) for (let i = L.list.length; i < (L.n || 0); i++) addDead({ lane: L.name });

// ---------------- beats: normalise, fit into the shot
const KIND = { thrust: "blade", hook: "blade", up: "blade", slash: "blade", low: "blade", cross: "blade", brace: "brace", shot: "gun", shot_back: "gun", point_blank: "gun", fire: "gun",
  club: "melee", punch: "melee", kick: "melee", shove: "melee", swing: "melee", hook: "melee", sweep: "melee", stab_down: "ground", chop_down: "ground", stomp: "ground", shoot_down: "gun", hit: "auto", knocked: "knocked", kick_off: "floor", stab_up: "floor", push_off: "floor", roll: "roll", getup: "getup", grabbed: "grabbed", elbow_back: "escape", headbutt_back: "escape", stab_back: "escape", duck_out: "escape", throw_over: "throw", drag: "drag", burn: "burn", burn_pair: "burn", sweep_burn: "burn", pole_hold: "pole", pump: "step", dry: "step", draw_knives: "step", draw_pistol: "step", holster: "step", sheathe: "step", move: "move" };
let beats = (FG.beats || []).map((b, i) => ({ ...b, i, t: tOf(b.t), by: b.by || hero.key }));
for (const b of beats) if (b.kind === "pole_hold" && !(FG.beats[b.i] || {}).by) { const c = Object.values(actors).find((a) => a.kind === "team" && [a.prop, a.prop2].some((p) => typeOf(p) === "catch_pole")); if (c) b.by = c.key; } // H2-E038 A: the teammate with the catch pole
for (const b of beats) if (b.kind === "shoot_down") { b.kind = b.by === hero.key ? "shot" : "fire"; b._down = true; } // ground-fight kit
for (const b of beats) { const A = actors[b.by]; if (A && A.hc && A.hc.noKick && (b.kind === "kick" || b.kind === "sweep" || b.kind === "kick_off")) { WARN(`beat ${b.i} (${b.kind}): ${A.key} fights on a hurt leg (${A.hc.sum}) — no kicks: a shove instead (guide/injuries.md)`); b.kind = b.kind === "kick_off" ? "push_off" : "shove"; } } // injury pass (motion 47)
KIND.pain = "pain"; // H2-E034 B1: the back-pain beat (handled before the blows)
Object.assign(KIND, { enemy_fire: "efire", take_cover: "cover", fire_at: "fireat", surrender: "surr", reload: "reload" }); // motion 34: living gunmen
Object.assign(KIND, { attack: "attack", slam: "slam" }); // motion 35: hand to hand
// archery pass 2026-11-23 (guide/archery.md "Fight-gen archery beats"): `arrow` / `bolt` (a shoot at the dead one: bow / crossbow in hand —
// quick?, fire?, pt?, kill?, move?), `span` (the crossbow spanned again: dur?, rate?), `pull_arrow` (the last dead one shot: its arrow
// pulled out; target?)
Object.assign(KIND, { arrow: "gun", bolt: "gun", span: "span", pull_arrow: "pull" });
// animals pass 1 (2026-11-23, guide/animals-farm-site.md "Animals pass 1"): a DOG teammate (team `who: "dog"` cast entry or "animal:labrador")
// — `dog_bite { t, by: <dog key>, target, part?: "leg" | "arm", hold? (1.2), topple?: true }` (it lunges in and holds the dead one: a hold,
// never a kill — the hero finishes it), `dog_bark { t, by, target?, dur? (1.6) }`
Object.assign(KIND, { dog_bite: "dogbite", dog_bark: "dogbark" });
KIND.cleave = "cleave"; // H2-SP01 engine pass C: one level blade stroke through two or three dead (SPECIAL)
KIND.miss_ring = "auto"; KIND.second_blow = "auto"; KIND.drag_free = "dragfree"; // H2-E016 A
for (const b of beats) if (b.kind === "miss_ring") { b.kill = false; b._miss = b.ring === false ? true : "ring"; b.finisher = false; } else if (b.kind === "second_blow") { if (b.kill === undefined) b.kill = true; b.finisher = false; }
for (const b of beats) if (!KIND[b.kind]) ERR(`beat ${b.i}: unknown kind "${b.kind}" (${Object.keys(KIND).join(", ")})`);
// the end of each beat (its blow + the fall / the drag) decides whether the fight fits
const burnN = (b) => (b.kind === "burn" ? 1 : b.kind === "burn_pair" ? 2 : Array.isArray(b.targets) ? b.targets.length : clamp(b.n ?? 3, 2, 4));
const burstOf = (b) => +(b.burst ?? 0.5 + 0.25 * (burnN(b) - 1));
const endOf = (b) => KIND[b.kind] === "span" ? b.t + Math.max(1.4, b.dur ?? 2.4) : KIND[b.kind] === "pull" ? b.t + 1.2 : KIND[b.kind] === "efire" || KIND[b.kind] === "fireat" ? b.t + (b.rounds ?? 2) * (b.gap ?? 0.2) + 0.6 : KIND[b.kind] === "reload" ? b.t + (b.dur ?? 1.4) : KIND[b.kind] === "burn" ? b.t + burstOf(b) + 0.5 : b.t + (KIND[b.kind] === "drag" || KIND[b.kind] === "dragfree" ? (b.dur ?? 2) + 0.5 : KIND[b.kind] === "throw" ? 1.6 : b.after === "tumble" ? 1.2 : 0.9);
{
  const span = Math.max(0, ...beats.map(endOf), ...(FG.grabs || []).map((g) => tOf(g.t) + 0.5));
  if (span > DUR) {
    const k = (DUR - 0.15) / span;
    if (FG.fit === "none" || k < 0.8) ERR(`the fight needs ${span.toFixed(2)} s, the shot has ${DUR.toFixed(2)} s (${FG.fit === "none" ? "fit: none" : `would need a ${(k * 100).toFixed(0)} % squeeze, the limit is 80 %`}) — cut beats or move them to the next shot`);
    else { WARN(`beats squeezed to ${(k * 100).toFixed(0)} % to fit the ${DUR.toFixed(2)} s shot`); for (const b of beats) b.t *= k; for (const g of FG.grabs || []) g._t = tOf(g.t) * k; }
  } else if (span < 0.55 * DUR && beats.length) WARN(`the fight ends at ${span.toFixed(2)} s of ${DUR.toFixed(2)} s — motion runs to the cut: add beats, a living queue (lanes n) or a crowd`);
}
beats.sort((a, b) => a.t - b.t);

// ---------------- geometry of a blow
const W = (k) => STR[k] || STR.heavy;
const bladePose = (kind, hand) => `blade_${kind}_${hand === 0 ? "l" : "r"}`;
const heldBy = (A, hand, t) => { let p = hand === 0 ? A.prop2 : A.prop; for (const s of A.do) { if (s.t > t) break; if (hand === 0 && s.prop2 !== undefined) p = s.prop2; if (hand === 1 && s.prop !== undefined) p = s.prop; } return typeof p === "string" ? { type: p } : p; };
// the furthest reach of a pose toward the target (rig units), the striking hand's real tool included
// motion 33 (2026-11-22): `tool` = the held weapon's length past the fist for a pose without its own reachTip (a rod / bar / bat blow
// written by kind) — before, those were spaced as if bare-handed and the engine's step-in walked the hero through the queue (E018 lab rod)
const reachOf = (pose, tool) => { const P = H.POSE[pose](), J = H.joints(P), xs = [...J.hand, ...J.foot].map((q) => q[0]); if (P.reachTip != null) xs.push(H.toolTip(J, P.reachTip, P.cqb && P.cqb.hand)[0]); else if (tool) xs.push(H.toolTip(J, tool, 1)[0]); return Math.max(...xs); };
// a zombie's head (rig units, its own frame) in a pose — for the climbers' low blows
const headOf = (pose, cyc) => { const J = H.joints(cyc && H.CYCLE[cyc] ? H.CYCLE[cyc](0) : H.POSE[pose]()); return J.head.c; };
const zSpec = (z) => (z.spec ||= specOf(z.who));

// ---------------- the hero's position over time (moves) and facing
const where = (A, t) => { let x = A.x, y = A.y; for (const s of A.do) { if (s.t > t) break; if (s.go) { x = s.go.to[0]; y = s.go.to[1]; } } return [x, y]; };
const facing = {}; // key → current facing as beats are laid out
const lastZ16 = {}; // H2-E016 A: key → the last dead one this attacker struck (second_blow)
const lastBlow = {}; // key → { T, w } (the hit-stop + catch-up must end before the next wind-up)

// ---------------- motion 34: living gunmen (guide/gunmen.md)
const inCover34 = (V, T) => !!(V._cover && V._cover.t <= T + 1e-6 && !(V._cover.until != null && V._cover.until <= T));
const gunOf34 = (A, T) => { const p1 = heldBy(A, 1, T), p0 = heldBy(A, 0, T); return p1 && H.isGun(p1.type) ? [p1, 1] : p0 && H.isGun(p0.type) ? [p0, 0] : [p1, 1]; };
const shotSfx34 = (ty, T) => { const k = (H.GUN[ty] || {}).kind || "pistol"; if (k === "shotgun") SFX(IN ? "shotgun-blast-indoor" : "shotgun-blast", T); else if (k === "pistol") SFX(`pistol-shot-${IN ? "indoor" : "outdoor"}`, T); else SFX("rifle-shot", T); };
// pop out of cover to fire (a kneeling aim over the cover), back down after
const popOut34 = (A, t0, t1, ty) => { if (!inCover34(A, t0)) return; const long = ty && ty !== "pistol" && ty !== "revolver"; A.do.push({ t: r3(Math.max(0, t0 - 0.3)), pose: long ? "aim_kneel" : "kneel", blend: 0.2, gen: 1 }, { t: r3(t1 + 0.35), pose: A._cover.pose || "crouch", blend: 0.25, gen: 1 }); };
const gunmenOut = {}; // gunman key → the time he is out of the fight (down / surrendered / disarmed / wounded)
function gunBeat34(b, A, kind, T, ax, ay) {
  if (gunmenOut[A.key] != null && gunmenOut[A.key] <= T && kind !== "surr") { ERR(`beat ${b.i} (${b.kind}): ${A.key} is out of the fight since ${gunmenOut[A.key].toFixed(2)} s`); return; }
  if (kind === "cover") { // run / roll to cover and crouch (kneel) behind it
    const to = spotOf(b.to ?? A.src.cover, ay), how = b.how || "run", dist = Math.abs(to[0] - ax) / A.h, dur = b.dur ?? Math.max(0.3, Math.min(1.2, dist / (how === "roll" ? 140 : 220)));
    const dir = Math.sign(to[0] - ax) || A.face, face = b.face ?? (b.toward != null ? Math.sign(spotOf(b.toward, ay)[0] - to[0]) || A.face : A.face);
    A.do.push({ t: r3(T), go: { to: [rx(to[0]), rx(yOnGround(to[0], to[1], A.ground))], gait: how === "roll" ? "tuck_roll" : "run", dur: r3(dur), face: dir }, gen: 1 },
      { t: r3(T + dur + 0.01), pose: b.pose || "crouch", blend: 0.15, face, gen: 1 });
    if (how === "roll") SFX("body-roll-floor", T + 0.1, "a body rolling fast across a hard floor, a thump and a scuff");
    A._cover = { t: T + dur, pose: b.pose || "crouch" };
    return;
  }
  if (kind === "reload") {
    const dur = b.dur ?? 1.4, low = inCover34(A, T);
    A.do.push({ t: r3(T), cycle: { name: "reload", rate: 0.6, ...(low ? { pose: "crouch" } : {}) }, gen: 1 }, { t: r3(T + dur), cycle: null, gen: 1 });
    SFX("rifle-reload", T + 0.2);
    return;
  }
  if (kind === "surr") { // throws the gun down, hands up
    if (A._gunGone == null || A._gunGone > T) A.do.push({ t: r3(T), drop: { hand: gunOf34(A, T)[1] }, gen: 1 }); // (a gun already shot / dropped out of his hand stays on the floor)
    A.do.push({ t: r3(T + 0.25), pose: "hands_up", blend: 0.3, expr: "scared", gen: 1 });
    gunmenOut[A.key] = T + 0.25;
    return;
  }
  const [gun, hd] = gunOf34(A, T), ty = typeOf(gun);
  if (!gun || !H.isGun(ty)) { ERR(`beat ${b.i} (${b.kind}): ${A.key} holds no gun at ${T.toFixed(2)} s`); return; }
  const gk = (H.GUN[ty] || {}).kind || "pistol", n = b.rounds ?? (gk === "pistol" ? 2 : gk === "shotgun" ? 1 : 3), gap = b.gap ?? (gk === "pistol" ? 0.22 : gk === "shotgun" ? 0.7 : 0.11);
  const shots = Array.from({ length: n }, (_, k) => r3(T + k * gap)), t1 = shots[shots.length - 1];
  const oneHand = ty === "pistol" || ty === "revolver", aimTurn = A.kind === "hero" && oneHand ? { turn: false, hand: hd } : {};
  if (kind === "efire") { // fire AT a living one: the rounds miss on purpose unless `hit: "wound"` (the last round wounds)
    const V = actors[b.target || hero.key]; if (!V) { ERR(`beat ${b.i} (enemy_fire): target "${b.target}" is not the hero / a teammate / a gunman`); return; }
    const covered = inCover34(V, T), wound = b.hit === "wound";
    const miss = b.miss ?? (covered ? "cover" : true);
    popOut34(A, T, t1, ty);
    objects.push({ type: "gunfire", actor: A.key, shots, target: V.key, pt: "head", miss: wound ? Math.max(0, n - 1) : miss, ...(wound ? { wound: b.at || "arm" } : { kill: false }), ...(Array.isArray(b.cover) ? { cover: b.cover } : {}), ...(b.coverKind ? { coverKind: b.coverKind } : {}), ...aimTurn, gen: "fight" });
    shots.forEach((t) => shotSfx34(ty, t));
    // the one shot at reacts as the first round cracks past (owner: never a sitting duck under fire)
    const react = b.react ?? (covered ? "duck" : V.src.cover != null || b.to != null ? "cover" : "duck");
    const tr = T + 0.06;
    if (react === "duck") { V.do.push({ t: r3(tr), pose: covered ? "cower" : "duck_slip", blend: 0.08, gen: 1 }, { t: r3(t1 + 0.45), pose: covered ? V._cover.pose || "crouch" : V.pose || "stand", blend: 0.3, gen: 1 }); SFX(covered ? "bullet-ricochet" : "bullet-whiz-ear", T + 0.1); }
    else if (react === "cover") { const [vx, vy] = where(V, tr); gunBeat34({ i: b.i, kind: "take_cover", to: b.to ?? V.src.cover, how: b.how, toward: [A.x, A.y] }, V, "cover", tr, vx, vy); SFX("bullet-whiz-ear", T + 0.1); }
    else if (react === "none" && !covered) WARN(`beat ${b.i} (enemy_fire): ${V.key} stands in the open under fire and does not react (react: "none") — owner rule: dodge, duck or dive for cover`);
    if (wound) SFX("bullet-graze-grunt", t1 + 0.05);
    return;
  }
  // fire_at: the hero / a teammate shoots a gunman — result "down" (default) | "wound" (at: arm | leg | side) | "disarm" | "miss"
  const G = actors[b.target]; if (!G || G.kind !== "gunman") { ERR(`beat ${b.i} (fire_at): target "${b.target}" is not a gunman of the fight (gunmen: [{ id … }])`); return; }
  const res = b.result || "down";
  popOut34(A, T, t1, ty);
  const fx = res === "down" ? { pt: b.pt || "chest", kill: true } : res === "wound" ? { wound: b.at || "arm" } : res === "disarm" ? { disarm: true } : { miss: true, kill: false };
  if ((res === "disarm" || res === "wound" || res === "down") && n > 1) fx.miss = Array.from({ length: n }, (_, k) => (k < n - 1 ? (k % 2 ? "feet" : "high") : null)); // the last round does it
  objects.push({ type: "gunfire", actor: A.key, shots, target: G.key, ...aimTurn, ...fx, gen: "fight" });
  shots.forEach((t) => shotSfx34(ty, t));
  if (res === "down") { G.do.push({ t: r3(t1 + 0.04), drop: { hand: gunOf34(G, t1)[1] }, gen: 1 }); gunmenOut[G.key] = t1; G._gunGone = t1; dropSfx(t1 + 0.6); }
  if (res === "disarm") { gunmenOut[G.key] = t1; G._gunGone = t1; SFX("gun-knocked-from-hand", t1 + 0.02, "a pistol struck by a bullet and knocked out of a hand, a sharp metallic clang and a clatter on the ground"); } // the engine drops the gun (gunfire disarm)
  if (res === "wound") { gunmenOut[G.key] = t1; if ((b.at || "arm") === "arm") G._gunGone = t1; SFX("bullet-graze-grunt", t1 + 0.05); } // a hit arm lets go of the gun (engine)
}

// ---------------- motion 35: hand to hand (guide/hand-to-hand.md)
// blow → [pose, wind, pt]: the martial-arts kit (guide/fights-combat.md "Martial arts kit")
const BLOW35 = { jab: ["jab", null, "head"], cross: ["cross", null, "head"], hook: ["hook", null, "head"], uppercut: ["uppercut", "uppercut_load", "head"],
  elbow: ["elbow_strike", null, "head"], palm: ["palm_strike", null, "head"], lunge: ["lunge_punch", null, "chest"], knee: ["knee_strike", null, "chest"],
  front_kick: ["front_kick", "front_kick_load", "chest"], roundhouse: ["roundhouse", "roundhouse_load", "head"], side_kick: ["side_kick", "side_kick_load", "chest"],
  push_kick: ["push_kick", null, "chest"], sweep: ["sweep_kick", null, "knee"], shove: ["shove", null, "chest"] };
function handBeat35(b, A, kind, T, ax, ay) {
  if (kind === "slam") { // grab the head, drive it into something hard (a dead one: the kill; the living: a knockout)
    const into = spotOf(b.into, ay);
    let tgt = b.target && actors[b.target] ? actors[b.target] : null, z = null;
    if (!tgt) { z = pickZ(b, b.lane || (b.side === -1 ? "L" : b.side === 1 ? "R" : undefined) || (Object.values(LANES).find((L) => L.list.some((q) => !q.taken)) || {}).name); if (!z) return; z.taken = true; zSpec(z); }
    const side = Math.sign(into[0] - ax) || A.face, key = tgt ? tgt.key : z.id;
    if (z) { // it comes in to arm's length on the attacker's other side from the wall, then is driven into it
      const hz = scaleAt(ax, ay, A.ground) * (zSpec(z).height || 1);
      z.spot = [rx(ax - side * 0 + side * 30 * A.h), rx(ay)]; z.beats.push({ T, kind: "slam", by: A.key, arrive: T - 0.5 }); killT[z.id] = T; z.lockSpot = true;
      void hz;
    }
    A.do.push({ t: r3(T), slam: { target: key, into: into.map(rx), ...(b.kill != null ? { kill: b.kill } : {}), ...(b.ko != null ? { ko: b.ko } : {}), ...(b.style ? { style: b.style } : {}) }, gen: 1 });
    SFX("head-slam-wall", T, "a head slammed hard into a wooden wall, one heavy dull crack and a thud");
    if (z || b.kill === true || b.ko !== false) dropSfx(T + 0.55);
    return;
  }
  // attack: a hand-to-hand blow at a living one (an opponent at the hero / team, or the hero at an opponent)
  const V = actors[b.target]; if (!V) { ERR(`beat ${b.i} (attack): target "${b.target}" is not the hero / a teammate / an opponent`); return; }
  const bl = BLOW35[b.blow || "cross"]; if (!bl) { ERR(`beat ${b.i} (attack): blow "${b.blow}" (${Object.keys(BLOW35).join(", ")})`); return; }
  const [pose, wind0, pt0] = bl, res = b.result || "hit", side = Math.sign(V.x - ax) || A.face;
  if (!H.POSE[pose]) { ERR(`beat ${b.i} (attack): the engine has no pose ${pose}`); return; }
  const wind = b.wind === false ? undefined : b.wind || wind0 || undefined;
  const K = { target: V.key, pose, ...(wind ? { wind } : {}), pt: b.pt || pt0, weight: res === "ko" ? "heavy" : res === "down" ? "heavy" : "light", tempo: b.tempo || (FIERCE ? "fierce" : "firm"), vary: false, finisher: false,
    ...(b.defend && b.defend !== "hit" ? { defend: b.defend } : {}),
    ...(res === "ko" ? { ko: true } : res === "down" ? { down: "back", hit: { getup: b.getup ?? 1.4 } } : { down: false, hit: { pose: (b.pt || pt0) === "head" ? "hit_head" : "hit_gut", push: 8 } }) };
  if (b.blow === "knee") K.grip = { actor: V.key, at: "head", hand: "both" };
  if ((facing[A.key] ?? A.face) !== side) A.do.push({ t: r3(Math.max(0, T - 0.45)), face: side, gen: 1 });
  facing[A.key] = side;
  A.do.push({ t: r3(T), strike: K, gen: 1 });
  const isKick = /kick|knee|sweep/.test(pose);
  if (!b.defend || b.defend === "hit") SFX(isKick ? "kick-body" : "punch-body-thud", T);
  else SFX(b.defend === "block" ? "punch-block-forearm" : "punch-whoosh-miss", T, b.defend === "block" ? "a punch smacking into a raised forearm, a short slap and thud" : "a fist whooshing past a head, a fast swish");
  if (res === "ko" || res === "down") dropSfx(T + 0.55);
}

// ---------------- lay out the beats
const killT = {}; // zombie id → the time it drops (to free the queue, end grabs)
const sfx = [];
// 2026-11-22: with auto foley on (h2/cast.json foley: 1, guide/foley.md) the engine hears steps, blows, swings, body falls and plain
// gunshots at their exact frame — the generic cues are not written (a body drop at T + 0.55 doubled the real fall); the special
// ones stay (whiz, ricochet, graze, a gun shot apart, a head slammed into a wall, knife draws, pumps, drags …)
const FOLEY_ON = cast.foley === 1 || cast.foley === true;
const GENERIC_SFX = /^(bow-release|crossbow-shot|arrow-hit|pistol-shot-(indoor|outdoor)|rifle-shot|shotgun-blast(-indoor)?|body-drop-(carpet|concrete)|punch-body-thud|kick-body|punch-whoosh-miss|punch-block-forearm|knife-swish|knife-thrust|gun-club-thud|extinguisher-head-clang)$/;
const SFX = (name, at, desc, vol) => { if (FOLEY_ON && GENERIC_SFX.test(name)) return; sfx.push({ name, at: r3(Math.max(0, at)), desc, ...(vol ? { vol } : {}), gen: "fight" }); };
const IN = FG.indoor !== false, FLOOR = FG.floor || (IN ? "carpet" : "concrete");
const dropSfx = (t) => SFX(FLOOR === "water" ? "body-splash-water" : FLOOR === "concrete" ? "body-drop-concrete" : "body-drop-carpet", t, FLOOR === "carpet" ? "a heavy body dropping flat onto a carpeted floor, one dull muffled thud" : undefined);
const objects = [];
const pickZ = (b, lane) => {
  if (b.target && b.target !== "auto") { if (!dead[b.target] && !actors[b.target]) ERR(`beat ${b.i}: target "${b.target}" is not a zombie / actor of the fight`); return dead[b.target] || null; }
  const L = LANES[lane] || Object.values(LANES)[0];
  let z = L.list.find((q) => !q.taken);
  if (!z) z = addDead({ lane: L.name });
  return z;
};
for (const b of beats) {
  const A = actors[b.by];
  if (!A) { ERR(`beat ${b.i}: "by" ${b.by} is not the hero or a teammate`); continue; }
  let kind = KIND[b.kind]; const T = b.t, [ax, ay] = where(A, T);
  // H2-E034 B1: a `hook` with a knife in hand (kunai, combat knife, any knife-family weapon) and no pole in hand 1 is the CQB knife hook
  // (blade_hook_l / _r, a curved slash), never the light-pole hook catch
  if (b.kind === "hook") { const isKnife = (p) => { const ty = typeOf(p); if (!ty) return false; const W = H.MATRIX && H.MATRIX.WEAPON && H.MATRIX.WEAPON[ty]; return ty === "kunai" || ty === "combat_knife" || !!(W && W.fam === "knife"); }; const t1 = typeOf(heldBy(A, 1, T)); if (!["light_pole", "boat_hook"].includes(t1) && (isKnife(heldBy(A, 1, T)) || isKnife(heldBy(A, 0, T)))) kind = "blade"; }
  facing[A.key] ??= A.face;
  if (kind === "move") { const to = spotOf(b.to, ay); A.do.push({ t: r3(T), go: { to: [rx(to[0]), rx(yOnGround(to[0], to[1], A.ground))], gait: b.gait || "run", dur: b.dur, ...(b.face ? { face: b.face } : {}) } }); if (A._cover) A._cover.until = T; continue; }
  // ---- motion 34 (guide/gunmen.md): living gunmen — fire that misses on purpose, cover, a gunman shot down / wounded / disarmed
  if (["efire", "cover", "fireat", "surr", "reload"].includes(kind)) { gunBeat34(b, A, kind, T, ax, ay); continue; }
  if (kind === "attack" || kind === "slam") { handBeat35(b, A, kind, T, ax, ay); continue; } // motion 35: hand to hand
  // H2-E034 B1: `pain` beat { t, kind: "pain", pose? ("back_pain" | "back_pain_high" | "back_pain_front"), dur? (1.0), expr? ("worried"),
  // recover? (the pose after; default the hero's held pose) } — "your back burns" after a run of kills
  if (b.kind === "pain") {
    const dur = b.dur ?? 1.0, pp = b.pose || "back_pain";
    if (!H.POSE[pp]) { ERR(`beat ${b.i} (pain): unknown pose ${pp}`); continue; }
    A.do.push({ t: r3(T), pose: pp, blend: 0.3, expr: b.expr || "worried" }, { t: r3(T + dur), pose: b.recover || A.pose || "stand", blend: 0.45, expr: A.expr || null });
    continue;
  }
  if (kind === "dogbark") { A.do.push({ t: r3(T), bark_at: { ...(b.target && dead[b.target] ? { target: b.target } : {}), ...(b.dur != null ? { dur: b.dur } : {}) }, gen: 1 }); continue; } // animals pass 1
  if (kind === "dogbite") { // animals pass 1: the dog's bite (the dead one keeps coming in like a shot one: it is met on its way)
    if (!A.spec || A.spec.kind !== "animal") { ERR(`beat ${b.i} (dog_bite): by "${b.by}" is not an animal teammate`); continue; }
    const z = pickZ(b, b.lane || "R"); if (!z) continue; z.taken = true; zSpec(z);
    A.do.push({ t: r3(T), bite: { target: z.id, ...(b.part ? { part: b.part } : {}), ...(b.hold != null ? { hold: b.hold } : {}), ...(b.topple ? { topple: true } : {}), ...(b.pull != null ? { pull: b.pull } : {}) }, gen: 1 });
    z.beats.push({ T, kind: "shot", by: A.key }); continue;
  }
  if (kind === "span") { A.do.push({ t: r3(T), span: b.dur != null || b.rate != null || b.by ? { ...(b.dur != null ? { dur: b.dur } : {}), ...(b.rate != null ? { rate: b.rate } : {}), ...(b.by ? { by: b.by } : {}) } : true, gen: 1 }); continue; } // archery 2026-11-23 (by: "hand" = spanned by hand)
  if (kind === "pull") { const tg = b.target && b.target !== "auto" ? b.target : lastZ16[A.key]; if (!tg) { ERR(`beat ${b.i} (pull_arrow): no target and no dead one shot before it`); continue; } A.do.push({ t: r3(T), pull_arrow: { target: tg }, gen: 1 }); continue; }
  if (kind === "step") {
    const m = { pump: { pump: true }, dry: { dry_fire: b.hand != null ? { hand: b.hand } : true }, draw_knives: { draw_knives: b.hand != null ? { hand: b.hand, to: b.to } : b.to ? { to: b.to } : true }, draw_pistol: { draw_pistol: { hand: b.hand ?? 1, to: b.to || "pistol_low", ...(b.aim != null ? { aim: b.aim } : {}) } }, holster: { holster_pistol: b.hand != null ? { hand: b.hand } : true }, sheathe: { sheathe_knives: true } }[b.kind];
    A.do.push({ t: r3(T), ...m });
    if (b.kind === "pump") SFX("shotgun-pump", T + 0.05);
    if (b.kind === "dry") SFX("gun-dry-click", T, "a pistol / shotgun trigger clicking on an empty chamber, one dry metallic click");
    if (b.kind === "draw_knives") SFX("knife-draw", T + 0.2);
    if (b.kind === "draw_pistol") SFX("holster-draw", T + 0.1, "a pistol drawn fast from a leather hip holster, a short leather scrape and click");
    continue;
  }
  // ---- hero-down kit (guide/ground-fights.md "Down"): roll away along the floor / get up
  if (kind === "roll") {
    const to = spotOf(b.to, ay), dur = b.dur ?? 0.8;
    A.do.push({ t: r3(T), go: { to: [rx(to[0]), rx(yOnGround(to[0], to[1], A.ground))], gait: "tuck_roll", dur, face: Math.sign(to[0] - ax) || A.face }, gen: 1 }, { t: r3(T + dur + 0.01), pose: "crouch", blend: 0.1, face: b.face ?? A.face, gen: 1 }); // comes up facing the fight again
    A._rolled = true; SFX("body-roll-floor", T + 0.1, "a body rolling fast across a hard floor, a thump and a scuff");
    continue;
  }
  if (kind === "getup") {
    if (A._rolled) A.do.push({ t: r3(T), pose: b.pose || A.src.pose || "stand", blend: b.dur ?? 0.45, gen: 1 });
    else A.do.push({ t: r3(T), rise: { dur: b.dur ?? 0.9 }, gen: 1 });
    A._rolled = false; A._down = false;
    continue;
  }
  if (kind === "dragfree") { // H2-E016 A: an ally pulls a LIVING actor out from under / away (by the collar)
    const P2 = actors[b.target]; if (!P2) { ERR(`beat ${b.i}: drag_free target "${b.target}" is not an actor of the fight (hero / team)`); continue; }
    A.do.push({ t: r3(T), drag: { target: P2.key, at: b.at || "collar", alive: true, to: spotOf(b.to, ay).map(rx), ...(b.dur ? { dur: b.dur } : {}) } });
    SFX(IN ? "body-drag-carpet" : "body-drag-concrete", T + 0.5, IN ? "a heavy body dragged backwards across a carpeted floor, cloth scraping" : undefined);
    continue;
  }
  if (kind === "drag") { // a teammate drags a body clear by the ankles / collar
    const z = dead[b.target]; if (!z) { ERR(`beat ${b.i}: drag target "${b.target}" is not a zombie`); continue; }
    A.do.push({ t: r3(T), drag: { target: z.id, at: b.at || "ankle", to: spotOf(b.to, ay).map(rx), ...(b.dur ? { dur: b.dur } : {}) } });
    SFX(IN ? "body-drag-carpet" : "body-drag-concrete", T + 0.5, IN ? "a heavy body dragged backwards across a carpeted floor, cloth scraping" : undefined);
    continue;
  }
  const laneOf = () => b.lane || (b.side === -1 ? "L" : b.side === 1 ? "R" : undefined) || (Object.values(LANES).find((L) => L.list.some((q) => !q.taken)) || {}).name;
  // ---- H2-E038 A: the flame weeder — one burst at 1 / 2 / 3–4 dead (they keep coming, catch one after another, fall 1–3 s later)
  if (kind === "burn") {
    const names = Array.isArray(b.targets) ? b.targets : b.target && b.target !== "auto" ? [b.target] : [], n = names.length || burnN(b);
    if (b.kind === "burn_pair" && n !== 2) WARN(`beat ${b.i} (burn_pair): ${n} targets — a pair is two (burn / sweep_burn for 1 / 3–4)`);
    if (b.kind === "sweep_burn" && (n < 3 || n > 4)) WARN(`beat ${b.i} (sweep_burn): ${n} targets — a sweep takes 3–4 (burn_pair for two)`);
    if (typeOf(heldBy(A, 1, T)) !== "weeder_wand") WARN(`beat ${b.i} (${b.kind}): ${A.key} holds no weeder_wand in hand 1 at ${T.toFixed(2)} s (hands: { "1": "weeder_wand" })`);
    const zs = [];
    for (let k = 0; k < n; k++) { const z = pickZ({ ...b, target: names[k] ?? "auto" }, laneOf()); if (z) { z.taken = true; zSpec(z); zs.push(z); } }
    if (!zs.length) continue;
    const side = LANES[zs[0].lane].side;
    if (zs.some((z) => LANES[z.lane].side !== side)) WARN(`beat ${b.i} (${b.kind}): targets on both sides — one burst fires one way`);
    const turnNeeded = (facing[A.key] ?? A.face) !== side, lead = turnNeeded ? (b.turn ?? 0.15) : 0, burst = burstOf({ ...b, targets: zs });
    if (lastBlow[A.key]) { const need = lastBlow[A.key].T + lastBlow[A.key].w.hold + lastBlow[A.key].w.catch + lead; if (T < need - 1e-3) ERR(`beat ${b.i}: ${A.key}'s ${b.kind} at ${T.toFixed(2)} s comes too soon after the blow / burst at ${lastBlow[A.key].T.toFixed(2)} s — earliest ${need.toFixed(2)} s`); }
    lastBlow[A.key] = { T: T + burst, w: { hold: 0, catch: 0.1 } };
    const d0 = b.dist ?? (zs.length === 1 ? 1.5 : 1.2), step = zs.length > 1 ? Math.max(0.2, Math.min(0.35, (2.1 - d0) / (zs.length - 1))) : 0;
    zs.forEach((z, k) => {
      const L = LANES[z.lane], dk = d0 + k * step, c = T + 0.08 + (k * burst) / zs.length;
      if (!z.lockSpot) { const hz = scaleAt(ax, ay, L.ground) * (z.spec.height || 1), sx = ax + side * dk * 100 * A.h, dy = L.ground || zs.length === 1 ? 0 : [0, 0.06, -0.05, 0.1][k % 4] * 100 * hz; z.spot = [rx(sx), rx(L.ground ? yOnGround(sx, ay, L.ground) : ay + dy)]; }
      const reachU = Math.abs(z.spot[0] - ax) / A.h;
      if (reachU > BURN_REACH) WARN(`beat ${b.i} (${b.kind}): ${z.id} stands ${reachU.toFixed(0)} units out — the flame reaches ${BURN_REACH} (≈ 4 m)`);
      z.beats.push({ T, kind: b.kind, by: A.key, arrive: c - 0.05, tier: "long", burstId: b.i });
      killT[z.id] = c + 0.1; // finished when it catches (it burns on; the queue may move)
      z.fallT = typeof b.fall === "number" ? Math.max(c, tOf(b.fall)) : c + 1.9;
      if ((typeof b.fall === "number" ? z.fallT : c + 1.2) > DUR) WARN(`beat ${b.i} (${b.kind}): ${z.id} catches at ${c.toFixed(2)} s and falls after the cut (${DUR.toFixed(2)} s) — it burns on out of the shot`);
      SFX("fire-whoosh", c, undefined, 0.7);
      if (z.fallT < DUR) dropSfx(z.fallT + 0.05);
    });
    const sub = { ...(b.fall != null ? { fall: typeof b.fall === "number" ? r3(tOf(b.fall)) : b.fall } : {}), ...(b.run != null ? { run: b.run } : {}), ...(b.style ? { style: b.style } : {}) };
    const K = { pose: b.kind === "sweep_burn" ? "wand_sweep" : "burn", ...(zs.length === 1 ? { target: zs[0].id } : { targets: zs.map((z) => z.id) }), ...(b.burst != null ? { burst: b.burst } : {}), ...(Object.keys(sub).length ? { burn: sub } : {}) };
    if (turnNeeded) { K.face = side; if (b.turn) K.turn = b.turn; }
    A.do.push({ t: r3(T), strike: K });
    facing[A.key] = side;
    SFX("flame-weeder-burst", T, "a farm flame weeder firing one burst: a hard gas whoosh and a roaring tongue of fire, short, no screams");
    continue;
  }
  // ---- H2-E038 A: the catch pole — the cable loop hooks one dead at pole length and holds it (a hold, never a kill)
  if (kind === "pole") {
    const z = pickZ(b, laneOf()); if (!z) continue;
    z.taken = true; zSpec(z);
    const L = LANES[z.lane], side = L.side;
    if (![heldBy(A, 1, T), heldBy(A, 0, T)].some((p) => typeOf(p) === "catch_pole")) WARN(`beat ${b.i} (pole_hold): ${A.key} holds no catch_pole at ${T.toFixed(2)} s`);
    const P = H.POSE.catch_hold ? H.POSE.catch_hold() : null, fist = P ? Math.max(...H.joints(P).hand.map((q) => q[0])) : 28;
    if (!z.lockSpot) { const sx = ax + side * 95 * A.h; /* the engine walks the held dead one to feet 95 units ahead of the holder (the loop at its neck) */ z.spot = [rx(sx), rx(L.ground ? yOnGround(sx, ay, L.ground) : ay)]; z.lockSpot = true; }
    z.beats.push({ T, kind: "pole_hold", by: A.key, arrive: T - 0.1 });
    const turnNeeded = (facing[A.key] ?? A.face) !== side;
    A.do.push({ t: r3(T), ...(turnNeeded ? { face: side } : {}), pole_hold: { target: z.id, ...(b.until != null ? { until: r3(tOf(b.until)) } : {}) } });
    facing[A.key] = side;
    SFX("catch-pole-snare", T, "a steel cable loop on a catch pole snapping tight round a neck: a metallic zip and a hard jerk");
    continue;
  }
  // ---- H2-SP01 engine pass C: `cleave { targets?: [2–3 keys] | n (2), pose? ("sword_cut_side"), wind? }` — ONE level stroke of the blade in
  // hand 1 through two or three dead standing along it (SPECIAL, guide/fights-combat.md "Cleave"): they are placed on the attacker's line at
  // the blade's tip, middle and root (a little apart in depth), the strike goes at the farthest with `cleave` = the nearer ones (the engine
  // drops each as the blade passes it, 0.05 s apart, each with its own fall). One blow for the spacing / the gates.
  if (kind === "cleave") {
    const names = Array.isArray(b.targets) ? b.targets : [], n = names.length || clamp(b.n ?? 2, 2, 3);
    if (A.lv && A.lv.level !== "SPECIAL") WARN(`beat ${b.i} (cleave): two or three to a stroke is the SPECIAL kit — ${A.lv.level} kills one at a time`);
    const held = heldBy(A, 1, T), fam = held && H.MATRIX && H.MATRIX.WEAPON[held.type] ? H.MATRIX.WEAPON[held.type].fam : null;
    if (fam !== "sword") WARN(`beat ${b.i} (cleave): ${A.key} holds no blade in hand 1 at ${T.toFixed(2)} s (laser_blade / sword)`);
    const zs = [];
    for (let k = 0; k < n; k++) { const z = pickZ({ ...b, target: names[k] ?? "auto" }, laneOf()); if (z) { z.taken = true; zSpec(z); zs.push(z); } }
    if (!zs.length) continue;
    if (zs.length < 2) WARN(`beat ${b.i} (cleave): only one dead free — a cleave takes two or three`);
    if (zs.some((z) => LANES[z.lane].choke !== false)) WARN(`beat ${b.i} (cleave): lane ${zs[0].lane} is a choke (one body wide: each waits for the one ahead to drop) — give the cleave's lane "choke": false so two or three stand in the blade's sweep together`);
    const side = LANES[zs[0].lane].side, turnNeeded = (facing[A.key] ?? A.face) !== side;
    if (zs.some((z) => LANES[z.lane].side !== side)) WARN(`beat ${b.i} (cleave): targets on both sides — one stroke cuts one way`);
    const pose = b.pose || "sword_cut_side", wind = b.wind === false ? undefined : b.wind || "sword_side_wind", w = W("kill"), lead = w.swing + (wind ? w.wind : 0) + (turnNeeded ? (b.turn ?? 0.15) : 0);
    if (lastBlow[A.key]) { const need = lastBlow[A.key].T + lastBlow[A.key].w.hold + lastBlow[A.key].w.catch + lead; if (T < need - 1e-3) ERR(`beat ${b.i}: ${A.key}'s cleave at ${T.toFixed(2)} s comes too soon after the blow at ${lastBlow[A.key].T.toFixed(2)} s — earliest ${need.toFixed(2)} s`); }
    lastBlow[A.key] = { T, w };
    const P = H.POSE[pose](), J = H.joints(P), tipX = H.toolTip(J, P.reachTip ?? 50, 1)[0], fistX = J.hand[1][0], gap = b.gap ?? 0.05;
    zs.forEach((z, k) => {
      const L = LANES[z.lane], u = zs.length === 1 ? 0.8 : 0.82 - (k * 0.5) / (zs.length - 1), hz = scaleAt(ax, ay, L.ground) * (z.spec.height || 1);
      if (!z.lockSpot) { const sx = ax + side * ((fistX + (tipX - fistX) * u) * A.h + 6 * hz), dy = L.ground ? 0 : [0, 0.08, -0.07][k % 3] * 100 * hz; z.spot = [rx(sx), rx(L.ground ? yOnGround(sx, ay, L.ground) : ay + dy)]; }
      z.beats.push({ T, kind: "cleave", by: A.key, hand: 1, arrive: T - 0.12, burstId: "cleave" + b.i }); // one stroke: one blow for the kill spacing
      killT[z.id] = T + k * gap + w.hold; dropSfx(T + 0.75 + k * gap);
    });
    const K = { target: zs[0].id, cleave: zs.slice(1).map((z) => z.id), pose, ...(wind ? { wind } : {}), weight: "kill", pt: "head", ...(FIERCE ? { tempo: "fierce" } : {}), ...(b.gap != null ? { cleaveGap: b.gap } : {}), step: false };
    if (turnNeeded) { K.face = side; if (b.turn) K.turn = b.turn; }
    A.do.push({ t: r3(T), strike: K });
    facing[A.key] = side;
    SFX("laser-blade-sweep", T - w.swing - 0.02, "a blade of light swept hard through the air: a bright electric hum rising to a sizzle, short");
    SFX("laser-blade-cut", T, "a blade of light cutting through two bodies in one stroke: two quick hot sizzles a beat apart, no gore");
    continue;
  }
  if (b.kind === "second_blow" && (!b.target || b.target === "auto") && lastZ16[A.key]) b.target = lastZ16[A.key]; // H2-E016 A
  const z = pickZ(b, laneOf());
  if (!z) continue;
  lastZ16[A.key] = z.id;
  z.taken = true;
  const L = LANES[z.lane], side = L.side;
  zSpec(z);
  // ---- grab kit (guide/ground-fights.md "Grabbed"): it comes in at the hero's back and wraps its arms round the chest; the
  // hero sways in the hold until an escape beat: elbow_back / headbutt_back (it staggers back, an elbow knocks it down),
  // stab_back (a blade back past the hip, a kill), duck_out (he drops out of the hold and turns; it stumbles into the gap)
  if (kind === "grabbed") {
    const f = facing[A.key] ?? A.face;
    if (side === f) WARN(`beat ${b.i} (grabbed): ${z.id} comes from the ${L.name} lane — in front of ${A.key} (facing ${f}); a grab from behind comes from the lane at the back`);
    const hz = scaleAt(ax, ay, L.ground) * (z.spec.height || 1), d = 24 * A.h + 10.9 * hz;
    z.spot = [rx(ax - f * d), ay]; z.lockSpot = true;
    z.beats.push({ T, kind: "grabbed", by: A.key, arrive: T - 0.04 });
    const nx = beats.find((q) => q.t > T && KIND[q.kind] === "escape" && (!q.target || q.target === z.id)), until = nx ? nx.t : DUR;
    const sw = { dur: r3(Math.max(0.3, until - T + 0.05)), amp: 3, rate: 2.2, lean: 3 };
    z.extra = [...(z.extra || []), { t: r3(T - 0.05), pose: "z_grab_back", blend: 0.1, face: f }, { t: r3(T), grip: { actor: A.key, at: "chest", hand: "both" } }, { t: r3(T), struggle: sw }];
    A.do.push({ t: r3(T), pose: "grabbed_back", blend: 0.08, gen: 1 }, { t: r3(T), jolt: { lean: -10, ht: -6, dur: 0.3 }, gen: 1 }, { t: r3(T), struggle: sw, gen: 1 });
    SFX("cloth-grab-yank", T, "a fist grabbing a jacket collar and yanking someone back, rough cloth, a gasp");
    continue;
  }
  if (kind === "escape") {
    const f = facing[A.key] ?? A.face, back = -f, hk = b.kind, rec = b.pose || A.src.pose || "stand";
    z.beats.push({ T, kind: hk, by: A.key, arrive: T });
    z.extra = [...(z.extra || []), { t: r3(T - 0.01), grip: null }, { t: r3(T - 0.01), struggle: null }];
    A.do.push({ t: r3(T - 0.14), struggle: null, gen: 1 });
    if (hk === "duck_out") {
      const hz = scaleAt(ax, ay, L.ground) * (z.spec.height || 1);
      A.do.push({ t: r3(T - 0.1), pose: "duck_slip", blend: 0.1, gen: 1 }, { t: r3(T), slide: { d: 30, dir: f, dur: 0.35 }, gen: 1 }, { t: r3(T + 0.42), face: back, pose: rec, blend: 0.22, gen: 1 });
      z.extra.push({ t: r3(T + 0.02), pose: "z_stand", blend: 0.15 }, { t: r3(T + 0.02), slide: { d: 14, dir: f, dur: 0.4 } }, { t: r3(T + 0.02), jolt: { lean: 18, ht: 10, dur: 0.4 } }, { t: r3(T + 0.62), face: -f });
      SFX("cloth-grab-tear", T, "a hand grabbing hard at a suit sleeve, a sharp rip of cloth and a struggle");
    } else {
      const knifeIn = (h) => { const p = heldBy(A, h, T); return p && isKnifeTy(p.type); }; // H2-E034 A: a kunai is a knife
      const hand = hk === "stab_back" ? b.hand ?? (knifeIn(1) ? 1 : knifeIn(0) ? 0 : 1) : null;
      if (hk === "stab_back" && !knifeIn(hand)) WARN(`beat ${b.i} (stab_back): ${A.key}'s hand ${hand} holds no knife at ${T.toFixed(2)} s`);
      const M2 = { elbow_back: ["elbow_back", "elbow_back_load", "heavy"], headbutt_back: ["rear_headbutt", "headbutt_load", "light"], stab_back: [hand === 0 ? "knife_back_l" : "knife_back_r", hand === 0 ? "knife_back_wind_l" : "knife_back_wind_r", "kill"] }[hk];
      const kill = hk === "stab_back" ? b.kill !== false : b.kill === true;
      const K2 = { target: z.id, pose: M2[0], wind: b.wind === false ? undefined : M2[1], weight: kill ? "kill" : M2[2], pt: "head", step: false, recover: rec,
        ...(kill ? { down: "back" } : hk === "elbow_back" ? { down: "back", hit: { getup: b.getup ?? 1.2, push: 22, dir: back } } : { hit: { push: 16, dir: back } }), ...(hand != null ? { hand } : {}), ...(FIERCE ? { tempo: "fierce" } : {}) };
      A.do.push({ t: r3(T), strike: K2, gen: 1 }, { t: r3(T + 0.42), face: back, gen: 1 });
      if (hk === "headbutt_back") z.extra.push({ t: r3(T + 0.35), pose: "z_stand", blend: 0.3 });
      if (hk !== "stab_back") z.extra.push({ t: r3(T - 0.26), slide: { d: 10, dir: f, dur: 0.2 } }); // it lunges in to bite: the elbow / the head meets it
      if (kill) { killT[z.id] = T + 0.05; dropSfx(T + 0.7); }
      SFX(hk === "stab_back" ? "knife-thrust" : "punch-body-thud", T);
    }
    facing[A.key] = back;
    continue;
  }
  if (kind === "knocked") { // it lunges into the hero, who goes down on its back; it comes down on top (kneeling over the legs)
    const hz = scaleAt(ax, ay, L.ground) * (z.spec.height || 1), Ps = H.POSE.supine_stab(), tip = H.toolTip(H.joints(Ps), 12.6, 1);
    z.spot = [rx(ax + side * 26 * A.h), ay]; z.lockSpot = true;
    z.beats.push({ T, kind: "knocked", by: A.key, arrive: T - 0.1 });
    const top = [rx(ax + side * tip[0] * A.h + side * 35 * hz), ay]; // its head over the knife's point when the hero stabs up
    z.ontop = top;
    z.extra = [...(z.extra || []), { t: r3(T + 0.299), pose: "z_on_top", blend: 0.01 }, { t: r3(T + 0.3), go: { to: top, dur: 0.35, pose: "z_on_top", face: -side } }, { t: r3(T + 0.7), snap: { dur: 1.6, rate: 2.6, amp: 6 } }];
    A.do.push({ t: r3(T + 0.02), fall: { style: "back", then: "supine_guard", dur: 0.7 }, gen: 1 });
    A._down = true;
    SFX("body-fall-floor", T + 0.55, "a body slammed down on its back onto a hard floor, a heavy thud and a gasp");
    continue;
  }
  if (kind === "floor") { // from the floor, at the one on top (or close): a kick, a stab up, a shove
    const M2 = { kick_off: ["lie_back_kick", "lie_back_load"], stab_up: ["supine_stab", "supine_stab_wind"], push_off: ["supine_push", "supine_guard"] }[b.kind];
    const W16 = b.kind === "stab_up" && H.POSE.supine_swing ? (H.MATRIX.WEAPON[typeOf(heldBy(A, 1, T))] || null) : null; // H2-E016 A: a club swung up from the floor
    if (W16 && (W16.fam === "bar" || W16.fam === "bat")) { M2[0] = "supine_swing"; M2[1] = "supine_swing_wind"; }
    const kill = b.kind === "stab_up" ? b.kill !== false : b.kill === true;
    const K2 = { target: z.id, pose: M2[0], wind: b.wind === false ? undefined : M2[1], weight: kill ? "kill" : b.kind === "push_off" ? "light" : "heavy", pt: kill ? "head" : "chest", step: false, ...(M2[0] === "supine_swing" ? { tool: W16.len } : {}),
      ...(kill ? { down: "fwd" } : { down: "back", hit: { getup: b.getup ?? 1.3, push: b.kind === "push_off" ? 18 : 26, dir: side } }), ...(FIERCE ? { tempo: "fierce" } : {}) };
    if (b.kind === "kick_off") K2.smear = { foot: 0 };
    A.do.push({ t: r3(T), strike: K2, gen: 1 });
    z.beats.push({ T, kind: b.kind, by: A.key, arrive: T });
    if (kill) { killT[z.id] = T + 0.05; dropSfx(T + 0.7); }
    SFX(b.kind === "stab_up" ? "knife-thrust" : b.kind === "kick_off" ? "kick-body" : "punch-body-thud", T);
    continue;
  }
  if (kind === "gun") { // a round at a zombie: turn:false for the hero's one-hand gun (the arm aims), a teammate turns as usual
    { // archery 2026-11-23: an `arrow` / `bolt` beat, or any shot with a bow / crossbow in hand = a `shoot` step (the engine nocks, draws,
      // releases; a crossbow aims like a long gun); the arrow / bolt hits after its flight
      const held = [heldBy(A, 1, T), heldBy(A, 0, T)].map(typeOf).find((ty) => /bow$|^longbow$|crossbow/.test(ty || ""));
      if (b.kind === "arrow" || b.kind === "bolt" || held) {
        if (!held) WARN(`beat ${b.i}: ${b.kind} with no bow / crossbow in hand`);
        const xb = /crossbow/.test(held || "") || b.kind === "bolt";
        const last = A._shoot38;
        if (!xb && last != null && T - last < (b.quick ? 0.9 : 1.4) && b.nock !== false) WARN(`beat ${b.i}: a bow shot ${(T - last).toFixed(2)} s after the last — the nock needs ≥ ${b.quick ? 0.9 : 1.4} s (quick: true, or space it)`);
        A._shoot38 = T;
        A.do.push({ t: r3(T), shoot: { to: { actor: z.id, pt: b.pt || "head" }, ...(b.quick ? { quick: true } : {}), ...(b.fire ? { fire: true } : {}), ...(b.kill === false ? { kill: false } : {}), ...(b.move ? { move: true } : {}), ...(b.nock === false ? { nock: false } : {}), ...(b.recover === false ? { recover: false } : {}) }, gen: 1 });
        SFX(xb ? "crossbow-shot" : "bow-release", T);
        const fl = xb ? 0.12 : 0.3;
        SFX("arrow-hit", T + fl);
        z.beats.push({ T, kind: "shot", by: A.key, tier: "pistol" });
        lastZ16[A.key] = z.id;
        const head = ["head", "face", "neck"].includes(b.pt || "head");
        killT[z.id] = b.kill === false || (!head && b.kill !== true) ? null : T + fl + 0.05;
        if (killT[z.id] != null) dropSfx(T + fl + 0.7);
        continue;
      }
    }
    const hd = b.hand ?? (heldBy(A, 1, T) && H.isGun(heldBy(A, 1, T).type) ? 1 : heldBy(A, 0, T) && H.isGun(heldBy(A, 0, T).type) ? 0 : 1);
    const gun = heldBy(A, hd, T), oneHand = gun && gun.type === "pistol";
    const turn = b.kind === "fire" ? b.turn ?? !oneHand : false;
    // motion 10: an ORDINARY shooter fires one round that misses (the engine aims it past the head) just before the one that drops it
    const missT = A.lv && A.lv.gun === "ORDINARY" && b.kill !== false && T > 0.4 ? T - 0.3 : null;
    objects.push({ type: "gunfire", actor: A.key, shots: missT != null ? [r3(missT), r3(T)] : [r3(T)], target: z.id, pt: b.pt || "head", ...(turn ? {} : { turn: false, hand: hd, ...(b.kind === "point_blank" ? { pose: "pistol_point_blank", hit: { with: [A.key] } } : {}) }), ...(b.kill === false ? { kill: false } : {}), gen: "fight" });
    const kindG = gun && H.GUN[gun.type] ? H.GUN[gun.type].kind : "pistol";
    if (missT != null) SFX(kindG === "shotgun" ? (IN ? "shotgun-blast-indoor" : "shotgun-blast") : `pistol-shot-${IN ? "indoor" : "outdoor"}`, missT);
    SFX(kindG === "shotgun" ? (IN ? "shotgun-blast-indoor" : "shotgun-blast") : `pistol-shot-${IN ? "indoor" : "outdoor"}`, T, kindG === "shotgun" ? (IN ? "a pump shotgun blast in a closed room, a huge boom and a short ringing tail" : undefined) : `one sharp pistol shot ${IN ? "in a closed corridor, a hard crack with a short echo" : "outdoors, a hard crack rolling away"}`);
    z.beats.push({ T, kind: "shot", by: A.key, hand: hd, tier: (() => { const t = tierOf(gun && gun.type); return isGunTier(t) ? t : "pistol"; })() });
    killT[z.id] = b.kill === false ? null : T + 0.05;
    if (b.kill !== false) dropSfx(T + 0.8);
    continue;
  }
  // 2026-11-23 (backlog H2-E029 sloped queue): a NAMED standing blow (thrust / slash / club …) at a dead one standing clearly higher or
  // lower on a sloped lane (a stair flight) cannot reach its head — it becomes `hit` (the fight matrix picks the blow for that head height,
  // the engine places it by the head). `exact: true` on the beat keeps the written blow.
  if ((kind === "blade" || kind === "melee") && !b.exact && z && !z.state && L.ground) {
    const g = gByName(L.ground);
    if (g && g.line) {
      const sxE = ax + side * 60 * A.h, dy = yOnGround(sxE, ay, L.ground) - ay;
      if (Math.abs(dy) > 0.12 * A.h * 100) { NOTES.push(`beat ${b.i}: ${b.kind} → hit (${z.id} stands ${Math.round(dy)} px ${dy > 0 ? "lower" : "higher"} on ${L.ground}; exact: true keeps it)`); kind = "auto"; }
    }
  }
  // blows: the pose, its reach, the target's spot on the attacker's ground line
  const turnNeeded = (facing[A.key] ?? A.face) !== side;
  let pose, wind, hand = b.hand, weight = b.kill === false ? "heavy" : "kill", pt = b.pt || (b.kill === false ? "chest" : "head"), extra = {};
  if (kind === "blade" || kind === "brace") {
    const knifeIn = (h) => { const p = heldBy(A, h, T); return p && isKnifeTy(p.type); }; // H2-E034 A: a kunai is a knife
    if (hand == null) { const both = knifeIn(0) && knifeIn(1); hand = both ? ((A._alt = (A._alt ?? 1) ^ 1)) : knifeIn(0) ? 0 : 1; }
    if (!knifeIn(hand)) WARN(`beat ${b.i} (${b.kind}): ${A.key}'s hand ${hand} holds no knife at ${T.toFixed(2)} s`);
    pose = kind === "brace" ? `blade_brace_${hand === 0 ? "l" : "r"}` : b.kind === "cross" ? "blade_cross" : bladePose(b.kind, hand); // H2-E034 B1: `cross` = the two-blade X (one pose, no _l / _r)
    wind = b.wind === false || kind === "brace" ? undefined : b.wind || (turnNeeded && b.kind !== "low" ? undefined : H.POSE[`${pose}_wind`] ? `${pose}_wind` : undefined);
    const held = heldBy(A, hand, T);
    var reachPose = held && held.short && H.POSE[pose + "__short"] ? pose + "__short" : pose;
  } else if (kind === "auto") {
    // fight matrix (guide/fight-matrix.md): the blow of the weapon in `hand` (empty = boots) for where the head is — standing, a body
    // on the floor (the dead's `state`), coming up through it; the engine resolves the same choice (`pose: "auto"`) and places by the head
    { const W = H.MATRIX.WEAPON, ty1 = typeOf(heldBy(A, 1, T)), ty0 = typeOf(heldBy(A, 0, T)); hand = hand ?? (!W[ty1] && W[ty0] ? 0 : 1); } // the armed hand (as the engine)
    const held = heldBy(A, hand, T), ty = held ? held.type : null, lying = ["prone", "supine", "crawl", "toward", "away", "emerge"].includes(z.state);
    const hzA = scaleAt(ax, ay, L.ground) * (zSpec(z).height || 1);
    const pick = H.MATRIX.pickBlow(ty, lying ? -11 : (-84 * hzA) / A.h, { lying, hand });
    if (!pick) { ERR(`beat ${b.i} (hit): no blow for ${ty || "empty hands"}`); continue; }
    pose = pick.pose; wind = b.wind === false ? undefined : pick.wind; var reachPose = pose; pt = "head"; z._pick = pick; z._lying = lying;
    if (lying) extra.ground = true;
  } else if (kind === "ground") {
    // ground-fight kit: a blow at a body on the floor — the pose by the weapon in hand (guide/ground-fights.md)
    const h1 = heldBy(A, 1, T), h0 = heldBy(A, 0, T), t1 = h1 && h1.type, t0 = h0 && h0.type;
    if (b.kind === "stomp") [pose, wind] = ["stomp_head", "stamp_up"];
    else if (b.kind === "stab_down") {
      const spk = t1 && H.MATRIX.WEAPON[t1] && H.MATRIX.WEAPON[t1].fam === "spike"; // H2-E030: a podger in hand 1 stabs down too
      const k0 = isKnifeTy(t0), k1 = isKnifeTy(t1) || spk; // H2-E034 A: kunai
      if (hand == null) hand = k1 && !k0 ? 1 : k0 && !k1 ? 0 : ((A._alt = (A._alt ?? 1) ^ 1));
      if (!(hand === 0 ? k0 : k1)) WARN(`beat ${b.i} (stab_down): ${A.key}'s hand ${hand} holds no knife at ${T.toFixed(2)} s`);
      if (hand === 0 && t1 === "pistol") [pose, wind] = ["kp_ground_stab", "kp_ground_wind"];
      else if (hand === 1 && spk) [pose, wind] = ["spike_ground", "blade_ground_r_wind"];
      else [pose, wind] = [`blade_ground_${hand === 0 ? "l" : "r"}`, `blade_ground_${hand === 0 ? "l" : "r"}_wind`];
    } else { // chop_down: by the tool in hand 1
      if (t1 === "sledgehammer") [pose, wind] = ["sledge_ground_smash", "sledge_lift"];
      else if (t1 === "staff" || t1 === "pitchfork") [pose, wind] = ["staff_ground_thrust", "staff_ground_wind"];
      else if (t1 === "light_pole" || t1 === "boat_hook") [pose, wind] = ["pole_ground", "pole_ground_wind"]; // H2-E020 v05: the pole's steel end rammed down
      else if (t1 === "sword") [pose, wind] = ["sword_cut_follow", "sword_high"];
      else if (t1 && H.MATRIX.WEAPON[t1] && H.MATRIX.WEAPON[t1].fam === "spike") [pose, wind] = ["spike_ground", "blade_ground_r_wind"]; // H2-E030: podger (spike family)
      else if (t1 && H.MATRIX.WEAPON[t1] && H.MATRIX.WEAPON[t1].fam === "bar" && H.MATRIX.WEAPON[t1].len >= 55 && H.POSE.tbar_ground) [pose, wind] = ["tbar_ground", "tbar_ground_wind"]; // H2-E016 A: a track bar's end rammed down
      else if (t1 === "lab_point") [pose, wind] = ["point_floor", "point_floor_wind"]; // fight matrix `point` family (one hand, the screen kept)
      else if (t1 && H.isGun(t1) && t1 !== "pistol") [pose, wind] = ["butt_down", "butt_wind"];
      else [pose, wind] = ["bar_ground_chop", "bar_ground_wind"];
      if (!t1) WARN(`beat ${b.i} (chop_down): ${A.key} holds nothing in hand 1 at ${T.toFixed(2)} s`);
    }
    if (b.wind === false) wind = undefined;
    var reachPose = pose; pt = "head"; extra.ground = true;
  } else {
    // a "punch" with a long gun in hand is the stock driven into it (butt stroke: a two-handed gun keeps both hands on it); else a cross
    const longGun = heldBy(A, 1, T) && H.isGun(heldBy(A, 1, T).type) && heldBy(A, 1, T).type !== "pistol";
    const M = { club: ["gun_club", "gun_club_wind"], punch: longGun ? ["butt_strike", "butt_wind"] : ["cross", undefined], kick: ["front_kick", "front_kick_load"], shove: ["shove", undefined], swing: ["bar_swing", "bar_swing_wind"] }[b.kind] || ["shove"];
    [pose, wind] = M; var reachPose = pose;
    if (b.kind === "shove") { weight = "light"; extra = { hit: { push: 16 }, down: false }; pt = "chest"; }
    if (b.kind === "kick" || b.kind === "punch" || b.kind === "swing") if (b.kill !== true) { weight = "heavy"; pt = "chest"; extra = { down: "back", hit: { getup: b.getup ?? 1.2 } }; }
    if (b.kind === "club" && b.kill === false) { pt = "chest"; extra = { down: "back", hit: { getup: b.getup ?? 1.2 } }; }
    if (b.kind === "kick") extra.smear = { foot: 1 };
    if (b.kind === "swing") extra.smear = { hand: 1, tip: 12 };
    // H2-E020 v05 (light_pole in hand 1): `hook` = the hook catch — `at: "legs"` (default: drops it onto its hands, alive, a crawler for a
    // chop_down) | "collar" (pulled off its feet, sits down hard and gets up); `sweep` = the pole swung into the body (driven back, gets up)
    if (b.kind === "hook" || b.kind === "sweep") {
      if (!["light_pole", "boat_hook"].includes(typeOf(heldBy(A, 1, T)))) WARN(`beat ${b.i} (${b.kind}): ${A.key} holds no light_pole in hand 1 at ${T.toFixed(2)} s`);
      weight = "heavy";
      if (b.kind === "sweep") { [pose, wind] = ["pole_sweep", "pole_sweep_wind"]; reachPose = pose; pt = "chest"; extra = { down: "back", hit: { getup: b.getup ?? 1.2 } }; }
      else if (b.at === "collar") { [pose, wind] = ["pole_hook", "pole_hook_wind"]; reachPose = pose; pt = "neck"; extra = { recover: "pole_pull", down: "back", hit: { getup: b.getup ?? 1.4 } }; }
      else { [pose, wind] = ["pole_hook_low", "pole_hook_wind"]; reachPose = pose; pt = "knee"; extra = { recover: "pole_pull_low", down: "legs", hit: { push: 0 } }; } // pulled, not driven back: it falls where the chop_down expects it
    }
  }
  if (b.kill === false && kind === "blade") extra = { down: "back", hit: { getup: b.getup ?? 1.2 } };
  // motion 33 (weapon profiles): a blow written by KIND with a long weapon in the striking hand (swing / club / punch with a rod, bar,
  // bat, slasher …) reaches with that weapon's real length (fight matrix WEAPON len): the dead one is spaced for it, the strike carries
  // `tool` (engine step-in, smear, reach-check) — a kick / shove / knee keeps the body's reach
  // H2-E043 pass E4: a boat hook with `len` (shorter / longer than 150) reaches with its own length — the dead one is spaced for the
  // pole pose's `~h<len>` variant (the engine strikes with the same variant; an `auto` blow's point recomputed for it)
  { const HM = H.MATRIX, hk = HM && HM.hookLen ? HM.hookLen(heldBy(A, hand ?? 1, T)) : null;
    if (hk && typeof reachPose === "string") { const v = HM.hookPose(reachPose, hk); if (v !== reachPose) { reachPose = v; if (z._pick && kind === "auto") z._pick = { ...z._pick, sp: HM.strikePoint(v, HM.famKind("pole"), hk) }; } } }
  let toolLen = null;
  if (!["auto", "blade", "brace", "ground"].includes(kind) && typeof reachPose === "string" && !/kick|shove|knee|stomp|push/.test(reachPose) && H.POSE[reachPose] && H.POSE[reachPose]().reachTip == null) {
    const hh = heldBy(A, hand ?? 1, T), Wt = hh && H.MATRIX && H.MATRIX.WEAPON[hh.type];
    if (Wt && Wt.len && !(H.isGun && H.isGun(hh.type))) { toolLen = Wt.len; if (extra.tool === undefined) extra.tool = toolLen; if (extra.smear && extra.smear.tip != null) extra.smear = { ...extra.smear, tip: toolLen }; }
  }
  const w = W(weight), lead = w.swing + (wind ? w.wind : 0) + (turnNeeded ? (b.turn ?? 0.15) : 0);
  // spacing: the last blow's hit-stop + catch-up must be over before this one winds up
  if (lastBlow[A.key]) { const need = lastBlow[A.key].T + lastBlow[A.key].w.hold + lastBlow[A.key].w.catch + lead; if (T < need - 1e-3) ERR(`beat ${b.i}: ${A.key}'s ${b.kind} at ${T.toFixed(2)} s comes too soon after the blow at ${lastBlow[A.key].T.toFixed(2)} s — earliest ${need.toFixed(2)} s (hit-stop + catch-up${turnNeeded ? " + the turn" : ""}${wind ? " + wind-up" : ""})`); }
  lastBlow[A.key] = { T, w };
  let sx, sy;
  if (kind === "brace") { sx = ax + side * 38 * A.h; sy = ay; }
  else if (kind === "throw") { sx = ax + side * 30 * A.h; sy = ay; }
  else if (b.kind === "low" && z.enter === "climb") {
    // a climber: its head at the blade's point (the point ≈ at the hero's feet level, past the edge)
    // (the head 10 units short of the point, as every placed blow: the kill recoil throws it back onto the point)
    const P = H.POSE[reachPose](), J = H.joints(P), tip = H.toolTip(J, P.reachTip, P.cqb.hand), hd = headOf(z.src.pose || "z_climb_side");
    const hz = scaleAt(ax, ay) * (z.spec.height || 1);
    sx = ax + side * (tip[0] - 10) * A.h - (-side) * hd[0] * hz; sy = ay + tip[1] * A.h - hd[1] * hz + 3 * hz;
    extra.step = false;
  } else if (kind === "auto" && !z._lying) { // the weapon's end ≈ 9 units into the head (the recoil throws it back onto it); a standing one's head leans 12 toward the attacker
    const hz = scaleAt(ax, ay, L.ground) * (zSpec(z).height || 1), xHead = ax + side * (z._pick.sp[0] - 9) * A.h;
    sx = xHead + side * 12 * hz; sy = L.ground ? yOnGround(sx, ay, L.ground) : ay;
  } else if (kind === "ground" || kind === "auto") {
    const P = H.POSE[reachPose](), J = H.joints(P), hi = hand ?? (P.cqb && P.cqb.hand) ?? 1;
    const low = [...J.hand, ...J.foot].filter((p) => p[1] > -26).sort((p, q) => q[0] - p[0]);
    const sp = P.reachTip != null ? H.toolTip(J, P.reachTip, hi) : low[0] || J.hand[1];
    const st = z.state || "prone", zp = { prone: "z_prone_reach", supine: "z_supine_claw", crawl: "z_crawl", toward: "z_lie_toward_reach", away: "z_lie_away" }[st];
    // the head a step further out than the blow reaches: the attacker steps in over the wind-up (the engine's ground step-in), it does not stand on it
    const hz = scaleAt(ax, ay, L.ground) * (zSpec(z).height || 1), headX = ax + side * (sp[0] + 16) * A.h;
    if (zp) { const hd = headOf(zp)[0], fz = Math.abs(hd) < 4 ? -side : -side * Math.sign(hd); z.gface = fz; sx = headX - fz * hd * hz; } // a depth-lying body: its head is at its spot
    else sx = headX; // coming up through the floor: its head rises at its spot
    sy = L.ground ? yOnGround(sx, ay, L.ground) : ay;
    if (!z.state) WARN(`beat ${b.i} (${b.kind}): ${z.id} has no state — taken as prone (give the dead state: "prone" | "supine" | "crawl" | "emerge")`);
  } else {
    const ly = yOnGround(ax, ay, L.ground), hz = scaleAt(ax, ly, L.ground) * (z.spec.height || 1);
    sx = ax + side * (reachOf(reachPose, toolLen) * A.h + 2 * hz + (b.kind === "hook" && b.at !== "collar" ? 26 * hz : 0)); sy = L.ground ? yOnGround(sx, ay, L.ground) : ay; // H2-E020 v05: a running dead one's knees lead its feet — the hook meets them at the pole's end
    if (Math.abs(sy - ay) > 0.06 * A.h * 100) WARN(`beat ${b.i}: ${z.id} stands ${Math.round(sy - ay)} px off ${A.key}'s ground line at the blow — the blow may pass over / under it`);
  }
  if (!z.lockSpot) z.spot = [rx(sx), rx(sy)]; // a grabbing / knocked-down one keeps its first spot (the engine places the blow by its head)
  if (b.kind === "hook" && b.at !== "collar") { z.lockSpot = true; z.hookedAt = { x: z.spot[0], side }; } // H2-E020 v05: hooked off its legs — it falls where it stood
  z.beats.push({ T, kind: b.kind, by: A.key, hand, arrive: T - (kind === "brace" ? 0.15 : 0.12) }); // it lunges into the blow: the attacker winds up while it comes
  // the attacker's steps
  if (kind === "brace") {
    const until = b.until != null ? tOf(b.until) : null;
    A.do.push({ t: r3(T), pose, blend: 0.2, grip: { actor: z.id, at: "neck", hand }, gen: 1 });
    z.brace = { T, until, by: A.key, hand };
    if (until != null) A.do.push({ t: r3(until), grip: null });
    facing[A.key] = side;
    continue;
  }
  if (kind === "throw") {
    const rail = b.rail ? (Array.isArray(b.rail) ? { line: [b.rail, b.rail] } : (meta.rails || {})[b.rail]) : null;
    if (!rail) { ERR(`beat ${b.i}: throw_over needs rail: "<rails name>" | [x, y]`); continue; }
    const rxp = rx(sx + side * 8 * A.h), ryp = rx(lineY(rail.line, rxp) ?? rail.line[0][1]);
    const to = b.to !== undefined ? (b.to ? spotOf(b.to) : null) : rail.drop_to === "off" || rail.drop_to == null ? null : [rx(rxp + side * 70 * A.h), rail.drop_to];
    A.do.push({ t: r3(T), throw_over: { target: z.id, rail: [rxp, ryp], dur: 0.6, to: to ? to.map(rx) : null, fall: { dur: b.fall ?? 0.9, spin: 0.5 } } });
    killT[z.id] = T + 0.3; z.thrown = true;
    if (to) dropSfx(T + 0.27 + (b.fall ?? 0.9));
    z.beats[z.beats.length - 1].arrive = T - 0.15;
    continue;
  }
  if (kind === "ground" || (kind === "auto" && z._lying)) { // the step in over the body (a planned go, so aimed rounds after it know where the attacker stands)
    let to = [rx(ax + side * 16 * A.h), ay]; const tg = Math.max(0, T - lead - 0.3);
    if (z.hookedAt && kind === "ground") { // H2-E020 v05: hooked off its legs, it lies face down where it stood: the pole's end ≈ 9 into its head
      const hzk = scaleAt(ax, ay, L.ground) * (zSpec(z).height || 1), hx = z.hookedAt.x - z.hookedAt.side * headOf("z_prone_reach")[0] * hzk;
      const Pk = H.POSE[reachPose](), Jk = H.joints(Pk), tipX = Pk.reachTip != null ? H.toolTip(Jk, Pk.reachTip, 1)[0] : 40;
      to = [rx(hx - side * (tipX - 9) * A.h), ay];
    }
    A.do.push({ t: r3(tg), go: { to, dur: 0.28, gait: "walk", face: side }, gen: 1 });
  }
  if (kind === "auto") { pose = "auto"; if (b.wind === false) extra.wind = undefined; } // the engine picks the same blow and places it by the head
  const K = { target: z.id, pose, ...(wind && kind !== "auto" ? { wind } : {}), weight, pt, ...(hand != null && kind === "blade" ? { hand } : {}), ...(FIERCE ? { tempo: "fierce" } : {}), ...extra };
  if (turnNeeded) { K.face = side; if (b.turn) K.turn = b.turn; }
  if (z.brace && z.brace.by === A.key && z.brace.until == null) { z.brace.until = T - (wind ? w.wind : 0) - w.swing - 0.12; A.do.push({ t: r3(z.brace.until), grip: null }); K.step = false; }
  if (b.after === "fold" || (b.after == null && L.choke && b.kill !== false && kind === "blade")) K.down = K.down ?? "fold";
  if (b.flash !== undefined) K.flash = b.flash;
  if (b.recover) K.recover = b.recover;
  // motion 8 (fight variety, guide/fight-variety.md): about one standing kill in four is set up by a body blow 0.5 s before
  // it (the engine picks a front kick / a shove / a knee by the distance) — the dead one comes in early enough to be met by it
  if ((cast.motion || 1) >= 8 && weight === "kill" && !z.state && z.enter !== "climb" && ["melee", "auto", "blade"].includes(kind) && K.step !== false && b.finisher !== false
      && (b.finisher === true || (z.beats.length === 1 && (b.i * 7 + 3) % (A.lv ? A.lv.fin : 4) === (A.lv && A.lv.fin === 2 ? 1 : 0)))) { // motion 10: ELITE 1 in 8, SKILLED 1 in 3, ORDINARY 1 in 2
    K.finisher = true;
    const zb = z.beats[z.beats.length - 1]; if (zb && zb.T === T) zb.arrive = Math.min(zb.arrive, T - 0.64); // in place just before the set-up blow
  }
  if (b.vary !== undefined) K.vary = b.vary; // H2-E034 B1: the beat's motion-8 flags reach the strike it writes
  if (b.finisher === false) K.finisher = false;
  if (b._miss) { K.miss = b._miss; K.step = false; K.weight = "heavy"; delete K.down; delete K.hit; delete K.finisher; K.vary = false; } // H2-E016 A: miss_ring
  A.do.push({ t: r3(T), strike: K });
  facing[A.key] = side;
  // SFX: the swish / swing, the contact, the body landing
  if (kind === "blade") { SFX("knife-swish", T - w.swing - 0.02, "a short sharp knife swish through the air, close"); SFX("knife-thrust", T); }
  else if (b.kind === "stab_down") SFX("knife-thrust", T);
  else if (b._miss) SFX(b._miss === "ring" ? "melee-miss-ring" : "melee-swish-miss", T, b._miss === "ring" ? "a heavy steel club swung hard and missing, ringing off stone: one bright metallic clang with a short ring, no body hit" : "a heavy club swung hard through empty air, one deep whoosh"); // H2-E016 A
  else if (kind === "auto") { const fam = z._pick && z._pick.fam; if (fam === "knife" || fam === "spike") SFX("knife-thrust", T); else if (fam === "point") SFX("point-hit-dull", T, "a steel rod driven into a dead man's head, one short dull thud, no gore, dry"); else if (fam === "longgun") SFX("gun-club-thud", T, "a wooden shotgun stock swung hard into a head, one dull heavy thud, no gore"); else if (fam === "boot") SFX(z._lying ? "stomp-head" : "kick-body", T, z._lying ? "a boot stamping down hard on a head on the floor, one dull heavy thud, no gore" : undefined); else SFX(z._lying ? "melee-floor-chop" : "melee-head-hit", T, z._lying ? "a heavy tool brought down hard onto a head on the floor, one dull crunching thud into the floor, no gore" : "a heavy tool swung hard into a head, one dull crunching thud, no gore"); }
  else if (b.kind === "chop_down") SFX("melee-floor-chop", T, "a heavy tool brought down hard onto a head on the floor, one dull crunching thud into the floor, no gore");
  else if (b.kind === "stomp") SFX("stomp-head", T, "a boot stamping down hard on a head on the floor, one dull heavy thud, no gore");
  else if (b.kind === "club") SFX("gun-club-thud", T, "a wooden shotgun stock swung hard into a head, one dull heavy thud, no gore");
  else if (b.kind === "swing") SFX("extinguisher-head-clang", T);
  else if (b.kind === "kick") SFX("kick-body", T);
  else SFX("punch-body-thud", T, "a hard fist / shove landing on a body, one deep dull thump");
  if (b.kill !== false && b.after !== "tumble" && b.after !== "over") { killT[z.id] = T + w.hold; dropSfx(T + 0.75); }
  if (b.kill === false) killT[z.id] = null;
  // after the kill: a tumble down the lane into the ones behind, or over a rail
  if (b.after === "tumble") {
    const dist = (b.dist ?? 1.5) * (z.spec.height || 1) * 100 * scaleAt(sx, sy, L.ground), tx = rx(sx + side * dist), to = [tx, rx(L.ground ? yOnGround(tx, sy, L.ground) : sy)];
    const behind = L.list.filter((q) => q !== z && !q.taken).slice(0, b.knock ?? 2);
    z.after = { t: T + w.hold + 0.005, tumble: { to, dur: b.dur ?? 0.9, spin: b.spin ?? 1, ...(L.ground ? { slope: "auto" } : {}), knock: behind.map((q, k) => (k === 0 && b.knock_down !== false ? { actor: q.id, hit: { down: { style: "back", ...(L.ground ? { slope: "auto" } : {}) }, getup: 1.0 } } : q.id)) } };
    killT[z.id] = T + w.hold; dropSfx(T + 0.9);
  }
  if (b.after === "over") {
    const rail = b.rail ? (Array.isArray(b.rail) ? { line: [b.rail, b.rail] } : (meta.rails || {})[b.rail]) : null;
    if (!rail) ERR(`beat ${b.i}: after "over" needs rail`);
    else { const rxp = rx(sx + side * 6 * A.h), ryp = rx(lineY(rail.line, rxp) ?? rail.line[0][1]); const hz = scaleAt(sx, sy) * (z.spec.height || 1); z.after = { t: T + w.hold + 0.005, fall_off: { pivot: [+((rxp - sx) * -side / hz).toFixed(1), +((ryp - sy) / hz).toFixed(1)], dir: -1, to: rail.drop_to === "off" || rail.drop_to == null ? null : [rx(rxp + side * 60 * hz), rail.drop_to] } }; killT[z.id] = T + w.hold; }
  }
}

// ---------------- a lane's `clear`: teammates drag each body clear (by the ankles) so the doorway never jams — they take turns, walk
// to the body, drag it to `clear_to` and come back for the next
for (const L of Object.values(LANES)) {
  if (!L.clear) continue;
  const crew = (Array.isArray(L.clear) ? L.clear : [L.clear]).map((k) => actors[k]).filter(Boolean);
  if (!crew.length) { ERR(`lane ${L.name}: clear "${L.clear}" is not a teammate`); continue; }
  const busy = new Map(crew.map((c) => [c.key, 0])), pos = new Map(crew.map((c) => [c.key, [c.x, c.y]]));
  const to = spotOf(L.clear_to ?? [hero.x - L.side * 420, hero.y], hero.y);
  let k = 0;
  for (const z of [...L.list].sort((a, b) => (killT[a.id] ?? 1e9) - (killT[b.id] ?? 1e9))) {
    const kt = z.fallT ?? killT[z.id]; // H2-E038 A: a burning one is dragged once it has fallen
    if (kt == null || z.thrown || z.after || !z.spot) continue;
    const C = crew.reduce((a, c) => (busy.get(c.key) < busy.get(a.key) ? c : a), crew[(k++) % crew.length]);
    const hz = scaleAt(z.spot[0], z.spot[1], L.ground) * (zSpec(z).height || 1), feet = z.spot[0]; // the engine grips from the planned spot (the push slide rides along)
    const stand = [rx(feet + L.side * 20.3 * hz - L.side * 16 * C.h), z.spot[1]], from = pos.get(C.key);
    const t0 = Math.max(busy.get(C.key), kt + 0.5), walk = Math.max(0.3, Math.abs(stand[0] - from[0]) / (75 * C.h)), dd = Math.max(1.0, Math.abs(to[0] - stand[0]) / (55 * C.h));
    if (t0 + walk + 0.45 + dd > DUR - 0.1) { WARN(`lane ${L.name}: no time left to drag ${z.id} clear (it lies where it fell)`); continue; }
    C.do.push({ t: r3(t0), go: { to: stand, dur: r3(walk), gait: "walk", face: L.side } }, { t: r3(t0 + walk + 0.02), drag: { target: z.id, at: "ankle", to: to.map(rx), dur: r3(dd) } });
    SFX(IN ? "body-drag-carpet" : "body-drag-concrete", t0 + walk + 0.6, IN ? "a heavy body dragged backwards across a carpeted floor, cloth scraping" : undefined);
    busy.set(C.key, t0 + walk + 0.45 + dd + 0.35); pos.set(C.key, [to[0], to[1]]);
  }
}

// ---------------- the dead: where they stand, how they come in, the queue, waiting alive
const zActors = [];
// ground-fight kit: the floor already spoken for — every dead with a blow spot, and every crawler's end — so one coming up / lying down
// later never lands on them (the order the dead are built in does not matter)
const RESERVED = Object.values(dead).filter((d) => d.state && d.state !== "wall" && (d.spot || d.state === "crawl")).map((d) => {
  const L = LANES[d.lane] || Object.values(LANES)[0], hzH = scaleAt(hero.x, hero.y, L.ground) * (zSpec(d).height || 1);
  return { id: d.id, x: d.spot ? d.spot[0] : hero.x + L.side * 180 * hzH, y: d.spot ? d.spot[1] : hero.y, lying: d.state !== "emerge" };
});
for (const L of Object.values(LANES)) {
  // queue order: by the first beat on each zombie, the rest (the living queue) after
  const order = [...L.list].sort((a, b) => (a.beats[0] ? a.beats[0].T : 1e9) - (b.beats[0] ? b.beats[0].T : 1e9));
  const front = order.find((z) => z.spot) || null, fx = front ? front.spot[0] : hero.x + L.side * 300, fy = front ? front.spot[1] : hero.y;
  const gapPx = (z) => L.gap * 100 * scaleAt(fx, fy, L.ground) * (z.spec ? z.spec.height || 1 : 1);
  const onLane = (q) => [q[0], L.ground ? yOnGround(q[0], q[1], L.ground) : q[1]]; // 2026-11-23: an off-frame / default start stands on the lane's ground line (a stair queue)
  const from = L.from != null ? (Array.isArray(L.from) ? L.from : onLane(spotOf(L.from, fy))) : onLane([fx + L.side * 900, fy]);
  order.forEach((z, i) => {
    zSpec(z);
    const hz = scaleAt(fx, fy, L.ground) * (z.spec.height || 1), A = { key: z.id, who: z.who, face: -L.side, pose: z.src.pose || "z_stand", expr: "zombie", do: [], gen: "fight" };
    if (L.ground) { A.ground = L.ground; usedGrounds.add(L.ground); }
    const slot = (k) => { const x = rx(fx + L.side * k * gapPx(z)); return [x, rx(L.ground ? yOnGround(x, fy, L.ground) : fy)]; };
    const beat = z.beats[0], arrive = beat ? beat.arrive ?? beat.T - 0.3 : null;
    let at = z.from ? spotOf(z.from, fy) : null;
    if (z.state === "wall") { // wall kit (guide/ground-fights.md "Wall"): out of a hole in the wall / a vent, then in to its first beat
      const hole = z.src.hole, pm = (meta.holes || {})[hole], hxy = Array.isArray(hole) ? hole : Array.isArray(pm) ? pm : pm && pm.x != null ? [pm.x, pm.y] : null;
      if (!hxy) { ERR(`${z.id}: state "wall" needs hole: [x, y] or a plates_meta holes name`); return; }
      const land = z.src.land ? spotOf(z.src.land, fy) : [rx(hxy[0]), rx(hero.y)], dur = z.src.dur ?? 2.2;
      A.x = land[0]; A.y = land[1]; A.face = Math.sign(hero.x - land[0]) || -L.side;
      const go = beat && z.spot ? Math.hypot(z.spot[0] - land[0], z.spot[1] - land[1]) : 0, walk = go > 4 ? go / (((({ shamble: 120, walk: 140, run: 300 })[L.gait] || 120) * hz) / 2.6) : 0, aT = beat ? beat.arrive ?? beat.T - 0.3 : DUR;
      const tOut = z.src.out != null ? tOf(z.src.out) : Math.max(0.1, (["shot", "fire"].includes(beat && beat.kind) ? beat.T - (z.src.low ? 0.42 : 0.35) * dur : aT - walk - dur - 0.1));
      A.do.push({ t: r3(tOut), wall_out: { at: hole, dur, ...(z.src.break ? { break: true } : {}), ...(z.src.low != null ? { low: z.src.low } : {}) } });
      if (walk && !["shot", "fire"].includes(beat.kind)) {
        A.do.push({ t: r3(tOut + dur + 0.05), go: { to: z.spot, dur: r3(Math.max(0.3, walk)), gait: L.gait, face: Math.sign(z.spot[0] - land[0]) || A.face } });
        const late = tOut + dur + 0.05 + walk - aT; if (late > 0.06) WARN(`${z.id} comes out of the wall ${late.toFixed(2)} s late for the ${beat.kind} at ${beat.T.toFixed(2)} s — give it out: earlier or move the beat`);
      }
      if (z.after) A.do.push(z.after);
      zActors.push(A); return;
    }
    if (z.state) { // ground-fight kit: on the floor or under it
      const st = z.state, hz0 = scaleAt(hero.x, hero.y, L.ground) * (zSpec(z).height || 1);
      // shot from a distance (no blow spot): a crawler comes in to ≈ 1.8 figure heights from the hero by the shot; a body lies there
      let end = z.spot || (st === "crawl" ? [rx(hero.x + L.side * 180 * hz0), hero.y] : z.from ? spotOf(z.from, fy) : st === "emerge" ? [rx(hero.x + L.side * 230 * hz0), hero.y] : slot(0));
      // room: never come up / lie down where another body already is (≥ 0.8 figure heights apart) — step out along the lane
      // (a body on the floor takes its whole length: its spot ± 1.1 figure heights)
      const occ = [...zActors.map((o) => ({ x: o.x, y: o.y, lying: /^z_(prone|supine|crawl|lie)/.test(typeof o.pose === "string" ? o.pose : "") })), ...RESERVED.filter((r) => r.id !== z.id)];
      const takesAt = (p) => occ.some((o) => Math.abs(o.x - p[0]) < (o.lying ? 70 : 45) * hz0 && Math.abs(o.y - p[1]) < 30 * hz0);
      const takes = () => takesAt(end);
      if (!z.spot && takes()) { // the nearest free place in frame: 2.3 / 1.6 / 3 / 3.8 figure heights out, the lane's side first
        const cand = [2.3, 1.8, 2.8, 1.4, 3.3, 3.8, 4.5].flatMap((k) => [L.side, -L.side].map((sd) => [rx(hero.x + sd * k * 100 * hz0), end[1]])).filter((p) => p[0] > 120 && p[0] < 1800);
        const free = cand.find((p) => !takesAt(p)); if (free) end = free;
        if (!free) { end = cand[0] || end; WARN(`${z.id}: no free floor near the hero to ${st === "emerge" ? "come up" : "lie"} — it shares a spot`); }
      }
      A.pose = { prone: "z_prone_reach", supine: "z_supine_claw", crawl: "z_crawl", emerge: "z_stand", toward: "z_lie_toward_reach", away: "z_lie_away" }[st] || "z_prone_reach";
      if (z.gface != null) A.face = z.gface;
      if (st === "prone" || st === "supine" || st === "toward" || st === "away") { A.x = end[0]; A.y = end[1]; if (st === "prone") A.do.push({ t: 0.05, cycle: { name: "z_floor_claw", rate: 1.1 + (i % 3) * 0.15 } }); }
      else if (st === "crawl") { // crawls in on its belly, arriving as the blow lands
        const speed = 32 * hz / 1.8, aT = beat ? beat.arrive ?? beat.T - 0.3 : DUR, d = Math.min(Math.abs((z.from ? spotOf(z.from, fy)[0] : end[0] + L.side * 600) - end[0]), speed * Math.max(0.5, aT - 0.05));
        A.x = rx(end[0] + L.side * d); A.y = end[1]; A.face = -L.side;
        A.do.push({ t: r3(Math.max(0, aT - d / speed)), go: { to: end, dur: r3(Math.max(0.3, d / speed)), gait: "z_crawl", face: -L.side } });
      } else if (st === "emerge") { // up through the floor: a blow at the floor meets the head as it comes over the lip
        // a blow at the floor lands as the head is just over the lip (42 % of the climb)
        const dur = z.src.dur ?? 1.8, t0 = beat ? (dead[z.id].beats[0] && ["stab_down", "chop_down", "stomp"].includes(dead[z.id].beats[0].kind) ? beat.T - 0.42 * dur : beat.T - dur - 0.3) : (z.src.at ?? 0.5);
        A.x = end[0]; A.y = end[1]; A.offWalk = true; // the feet are under the floor while it climbs
        A.do.push({ t: r3(Math.max(0, t0)), emerge: { dur, hole: z.src.hole !== false } });
      }
      if (z.after) A.do.push(z.after);
      zActors.push(A); return;
    }
    if (z.enter === "climb") {
      // climbing up an edge: starts below it (hidden by the plate's occluder), climbs, stands at the edge / is met by a low blow
      const end = z.spot || (z.edge ? spotOf(z.edge) : slot(0)), drop = 0.9 * 100 * hz;
      A.x = end[0]; A.y = rx(end[1] + drop); const c0 = Math.max(0, (arrive ?? 1) - (z.src.climb ?? 1.2));
      // hidden until it starts to climb (the plate's edge / bus side occluder hides the rest), then up the side
      if (c0 > 0.05) { A.hidden = true; A.do.push({ t: r3(c0), show: true }); }
      A.do.push({ t: r3(c0), go: { to: end, dur: z.src.climb ?? 1.2, cycle: z.src.cycle || "z_climb_side", rate: 1.1, face: -L.side } });
      // killed at the edge: it drops back off (into the water / out of frame) unless the beat says where
      if (beat && killT[z.id] != null && !z.after) A.do.push({ t: r3(killT[z.id] + 0.01), fall_off: { to: null, drop: z.src.drop ?? 700, dur: 0.7, spin: 0.25 } });
      if (z.after) A.do.push(z.after);
      if (beat && beat.kind === "low") A.pose = z.src.cycle ? z.src.pose || "z_stand" : "z_climb_side";
      zActors.push(A); return;
    }
    // speeds (stage px / s at this size): the walk-in by the lane's gait, the press-up in a queue, the last lunge into the blow
    const SPD = { shamble: 120, walk: 140, run: 300 }, speed = (SPD[L.gait] || 120) * hz / 2.6, lunge = Math.max(speed, 300 * hz / 2.6);
    const goTo = (t, to, dur, gait) => { if (Math.abs(to[0] - cur[0]) < 2 && Math.abs(to[1] - cur[1]) < 2) return; A.do.push({ t: r3(Math.max(0, t)), go: { to, dur: r3(Math.max(0.2, dur)), gait: gait || L.gait, face: -L.side } }); cur = to.slice(); };
    const ahead = order.slice(0, i);
    let cur, tFree = 0;
    if (L.choke) {
      // one body wide: the queue stands slot behind slot (slot 0 = the blow's spot); each moves up a slot as the one in front drops
      // and the next lunges in from slot 1 straight into its blow. With a lane `from`, the whole queue first walks in from there.
      const s0 = i === 0 && z.spot ? z.spot : slot(i);
      if (L.from != null && !at) {
        // the queue walks in at the lane's gait, starting just far enough out to put its head on its spot by the first beat
        const f0 = Array.isArray(L.from) ? L.from : onLane(spotOf(L.from, fy)), lead0 = order[0], sp0 = lead0.spot ? lead0.spot[0] : fx, a0 = lead0.beats[0] ? lead0.beats[0].arrive : 1;
        const d0 = Math.min(Math.abs(f0[0] - sp0), speed * Math.max(0.3, a0 - 0.05)), x0 = sp0 + L.side * d0;
        cur = [rx(x0 + L.side * i * gapPx(z)), rx(L.ground ? yOnGround(x0, f0[1], L.ground) : f0[1])];
        A.x = cur[0]; A.y = cur[1];
        goTo(a0 - d0 / speed, s0, d0 / speed); tFree = a0;
      } else { cur = at ? at.slice() : s0.slice(); A.x = cur[0]; A.y = cur[1]; }
      for (let j = 0; j < ahead.length; j++) {
        const kt = killT[ahead[j].id];
        if (kt == null) continue;
        if (beat && z.spot && j === ahead.length - 1) break; // the last one ahead drops: the lunge below
        goTo(Math.max(tFree, kt + 0.12), slot(Math.max(0, i - j - 1)), 0.45, "shamble"); tFree = Math.max(tFree, kt + 0.12) + 0.45;
      }
    } else {
      // open floor: straight in from `from`, starting just far enough out to arrive on time (in frame and moving from the start)
      const f0 = at || from, d0 = z.spot ? Math.abs(f0[0] - z.spot[0]) : 0, aT = beat && z.spot ? beat.arrive : null;
      const reach = aT != null ? Math.min(d0 + i * 0.08 * gapPx(z), speed * Math.max(0.3, aT - 0.05)) : d0; // later ones a touch further out, if there is time
      cur = z.spot ? [rx(z.spot[0] + L.side * reach), rx(L.ground ? yOnGround(z.spot[0] + L.side * reach, z.spot[1], L.ground) : z.spot[1])] : f0.slice(); // 2026-11-23: on a stair lane it starts on the flight, not level with its spot
      if (at) cur = at.slice();
      A.x = cur[0]; A.y = cur[1];
    }
    if (beat && z.spot) {
      const d = Math.hypot(z.spot[0] - cur[0], z.spot[1] - cur[1]), prevKill = ahead.length && L.choke ? killT[ahead[ahead.length - 1].id] : null;
      const v = L.choke && ahead.length ? lunge : speed, dur = d / v, t0 = Math.max(tFree, prevKill != null ? prevKill + 0.1 : 0, beat.arrive - dur);
      const late = t0 + dur - beat.arrive;
      if (late > 0.06 && d > 4) WARN(`${z.id} reaches its spot ${late.toFixed(2)} s late for the ${beat.kind} at ${beat.T.toFixed(2)} s${prevKill != null ? ` (the one ahead drops at ${prevKill.toFixed(2)} s)` : ""} — give the beat ≥ ${(beat.T + late).toFixed(2)} s, open the queue, or start it closer`);
      goTo(t0, z.spot, Math.max(0.2, Math.min(dur, beat.arrive - t0 > 0.2 ? beat.arrive - t0 : dur)), L.choke && ahead.length ? "run" : undefined);
      // alive while it waits at the front: teeth snapping
      const wait = beat.T - (t0 + Math.max(0.2, dur));
      if (wait > 0.35 && beat.kind !== "brace") A.do.push({ t: r3(beat.T - wait + 0.05), snap: { dur: r3(Math.min(wait - 0.15, 2.5)), rate: 2.6, amp: 7 } });
      // held off at arm's length (leaning back against the forearm), struggling; let go, it surges forward into the finishing blow
      if (beat.kind === "brace") { A.pose = { base: "z_stand", lean: 6 }; A.do.push({ t: r3(Math.max(0, z.brace.T)), struggle: { dur: r3(Math.max(0.5, (z.brace.until ?? DUR) - z.brace.T)), amp: 4, rate: 1.4, lean: 3 } }); if (z.brace.until != null && z.brace.until < DUR) A.do.push({ t: r3(z.brace.until), pose: "lunge", blend: 0.25 }); }
    } else if (beat && !z.spot) {
      // shot from a distance: it keeps coming (a round stops a move where it lands) — never standing frozen
      // motion 8: the shot dead of an open lane each drop at their own place — the first far out, later ones closer (the pressure
      // grows), a little in front / behind each other — walking in to it from just far enough back, inside the walk area (they used
      // to start and stop on one spot and pile up)
      const T = beat.T;
      let t0 = Math.max(tFree, 0.05), to = L.choke ? slot(Math.max(1, i - ahead.filter((q) => killT[q.id] != null && killT[q.id] < T).length)) : [rx(cur[0] + (hero.x + L.side * 120 * hz - cur[0]) * 0.6), cur[1]];
      if ((cast.motion || 1) >= 8 && !L.choke && !z.from) {
        const shot = order.filter((q) => q.beats[0] && !q.spot && ["shot", "fire"].includes(q.beats[0].kind)), k = shot.indexOf(z), n = shot.length;
        if (k >= 0 && n > 1) {
          const H100 = 100 * hz, dk = 2.6 - (1.3 * k) / (n - 1), dy = L.ground ? 0 : [0, 0.08, -0.05, 0.12, -0.08, 0.04][k % 6] * H100;
          const wa = Array.isArray(meta.walk) ? meta.walk : [60, 0, 1860, 1080], xMin = wa[0] + 40, xMax = wa[2] - 40;
          to = [rx(clamp(hero.x + L.side * dk * H100, xMin, xMax)), rx(cur[1] + dy)];
          const sp = ({ shamble: 120, walk: 140, run: 300 }[L.gait] || 120) * hz / 2.6, walkT = Math.max(0.8, T - 0.05);
          // from where it would have to start; one held back at the edge waits there (swaying, staggered) and sets off in time
          const want = to[0] + L.side * sp * walkT, x0 = clamp(want - L.side * (want !== clamp(want, xMin, xMax) ? k * 16 * hz : 0), xMin, xMax);
          cur = [rx(x0), to[1]]; A.x = cur[0]; A.y = cur[1];
          to = [rx(to[0] - L.side * sp * 0.4), to[1]]; // still coming when the round lands (it stops the move)
          const walkDur = Math.abs(to[0] - cur[0]) / sp || 0.6; t0 = Math.max(0.05, T + 0.4 - walkDur);
          if (t0 > 0.3) A.do.push({ t: 0, struggle: { dur: r3(t0), amp: 3, rate: 0.9 + (k % 3) * 0.2, lean: 2, phase: k * 1.1 } });
          goTo(t0, to, walkDur);
          if (z.after) A.do.push(z.after);
          if (z.extra) A.do.push(...z.extra);
          zActors.push(A); return;
        }
      }
      // 2026-11-23 (archery pass): a queue slot behind where it stands (slot 1 for the front one, a narrow walk area) made the shot dead
      // walk AWAY from the shooter — it comes on a few steps toward the hero instead
      if ((to[0] - cur[0]) * L.side > 2) to = [rx(cur[0] - L.side * 40 * hz), cur[1]];
      goTo(t0, to, Math.max(0.6, (T - t0) / 0.8));
    } else if (!beat) {
      // the living queue: a slow shuffle and a sway, never frozen
      A.do.push({ t: 0, struggle: { dur: r3(DUR), amp: 3, rate: 0.7 + (i % 3) * 0.17, lean: 2, phase: i * 1.3 } });
    }
    if (z.after) A.do.push(z.after);
    if (z.extra) A.do.push(...z.extra);
    zActors.push(A);
  });
}

// ---------------- grabs: a zombie gets a teammate (by the waistcoat / hair / arm) and drags them; let go when it drops
for (const g of FG.grabs || []) {
  const V = actors[g.who], z = dead[g.zombie];
  if (!V || !z) { ERR(`grab: who "${g.who}" / zombie "${g.zombie}" not in the fight`); continue; }
  const t = g._t ?? tOf(g.t), Z = zActors.find((a) => a.key === z.id), side = g.side ?? (Z ? Math.sign(Z.x - V.x) || 1 : 1);
  if (!Z) continue;
  const gap = rx(0.36 * 100 * V.h);
  Z.x = rx(V.x + side * gap); Z.y = V.y; Z.face = -side; Z.pose = "grapple"; Z.do = Z.do.filter((s) => !s.go);
  const rel = killT[z.id] ?? DUR, pull = g.pull ? spotOf(g.pull, V.y) : [rx(V.x + side * 1.2 * 100 * V.h), V.y], dur = Math.max(0.5, rel - t - 0.2);
  Z.do.push({ t: r3(t), grip: { actor: V.key, at: g.at || "chest", hand: "both" } }, { t: r3(t + 0.15), go: { to: pull.map(rx), dur: r3(dur), gait: "walk", pose: "grapple", face: -side } });
  V.face = side; V.do.push({ t: r3(t), attach: { to: z.id, dx: -side * gap, blend: 0.05 }, pose: "pulled", blend: 0.15 }, { t: r3(t), struggle: { dur: r3(dur + 0.15), amp: 5, rate: 2.2, lean: 4 } }, { t: r3(t + 0.1), grip: { actor: z.id, at: "hand1", hand: "both" } });
  if (rel < DUR) V.do.push({ t: r3(rel + 0.02), attach: null }, { t: r3(rel + 0.02), grip: null }, { t: r3(rel + 0.06), pose: "stagger", blend: 0.15 }, { t: r3(rel + 0.7), pose: V.src.pose || "stand", blend: 0.4 });
  SFX("cloth-grab-struggle", t, "a hand grabbing a waistcoat, cloth pulled tight, a gasp, scuffling feet");
}

// ---------------- combat level checks (motion 10): how many dead a fighter takes, how close its kills follow, never surrounded at ORDINARY
for (const A of Object.values(actors)) {
  const L = A.lv; if (!L) continue;
  const tg = new Set(beats.filter((b) => b.by === A.key && b.target && b.target !== "auto").map((b) => b.target));
  const nDead = Math.max(tg.size, Object.values(dead).filter((z) => z.beats.some((x) => x.by === A.key)).length);
  // weapon tiers (combat-tiers.mjs, owner 2026-11-09): the strongest weapon held / fired in the shot sets the dead it can take
  const heldT = [A.prop, A.prop2, ...A.do.flatMap((d) => [d.prop, d.prop2])].filter(Boolean).map((p) => tierOf(typeof p === "string" ? p : p.type));
  const meleeT = maxTier(heldT.map((t) => (isGunTier(t) ? "melee" : t)));
  const gunT = Object.values(dead).flatMap((z) => z.beats.filter((x) => x.by === A.key && x.tier).map((x) => x.tier));
  const HM = (A.hc && A.hc.maxMul) || 1, HG = (A.hc && A.hc.gapMul) || 1; // injury pass (motion 47): a hurt fighter takes fewer, slower
  const shotT = maxTier([meleeT, ...gunT]), LT0 = limitFor(L.level, shotT), LT = LT0.max != null && HM < 1 ? { ...LT0, max: Math.max(1, Math.floor(LT0.max * HM)) } : LT0;
  if (LT.max != null && nDead > LT.max) WARN(`${A.key} (${L.level}${A.hc ? ", hurt: " + A.hc.sum : ""}, ${shotT}) fights ${nDead} dead in this shot — the level with this weapon takes at most ${fmtMax(LT.max)} (guide/fight-levels.md): split the fight, add a choke, an ally or an escape`);
  const kills = Object.values(dead).map((z) => z.beats.filter((x) => x.by === A.key && x.kind !== "pole_hold")).filter((x) => x.length).map((x) => x.reduce((p, q) => (q.T >= p.T ? q : p))).sort((p, q) => p.T - q.T); // H2-E038 A: a pole hold is no kill
  for (let i = 1; i < kills.length; i++) {
    const a = kills[i - 1], b = kills[i]; if (a.burstId != null && a.burstId === b.burstId) continue; // one burst = one burn
    const gap = +((a.tier && b.tier ? Math.max(limitFor(L.level, a.tier).gap, limitFor(L.level, b.tier).gap) : limitFor(L.level, meleeT).gap) * HG).toFixed(2);
    if (b.T - a.T < gap - 0.02) { WARN(`${A.key} (${L.level}) kills at ${a.T.toFixed(2)} and ${b.T.toFixed(2)} s — ${L.level} ${a.tier && b.tier ? "firing a " + b.tier + " gun" : "by hand"} needs ≥ ${gap} s between kills`); break; }
  }
  if (L.level === "ORDINARY") {
    const sides = new Set(Object.values(dead).filter((z) => z.beats.some((x) => x.by === A.key)).map((z) => LANES[z.lane].side));
    if (sides.size > 1 && Object.values(LANES).some((Ln) => !Ln.choke)) WARN(`${A.key} (ORDINARY) is attacked from both sides on open floor — an ORDINARY fighter is never surrounded: one side, or a choke`);
    if (beats.some((b) => b.by === A.key && ["shot_back", "brace"].includes(b.kind))) WARN(`${A.key} (ORDINARY): shot_back / brace are trained moves — not at this level`);
  }
}

// ---------------- camera: calm, framing the hero and the fight (no shake on blows)
let cam = stage.cam;
if (FG.cam !== "keep") {
  if (FG.cam && typeof FG.cam === "object") cam = FG.cam;
  else {
    // the hero, the team, every zombie that fights (where it starts, every place it walks to) — not the queue far behind
    const fighting = zActors.filter((A) => dead[A.key] && (dead[A.key].beats.length || (FG.grabs || []).some((g) => g.zombie === A.key)));
    const pts = [[hero.x, hero.y, hero.h], ...Object.values(actors).map((a) => [a.x, a.y, a.h]), ...fighting.flatMap((A) => [[A.x, A.y, hero.h], ...A.do.filter((s) => s.go).map((s) => [s.go.to[0], s.go.to[1], hero.h])]).filter((p) => p[0] > -60 && p[0] < 1980)];
    const x0 = Math.min(...pts.map((p) => p[0] - 25 * p[2])), x1 = Math.max(...pts.map((p) => p[0] + 25 * p[2])), yT = Math.min(...pts.map((p) => p[1] - 105 * p[2])), yB = Math.max(...pts.map((p) => p[1] + 8 * p[2]));
    const z = Math.max(1, Math.min(1.8, 1720 / Math.max(1, x1 - x0), 1000 / Math.max(1, yB - yT), (0.4 * 1080) / (100 * hero.h)));
    const cx = (x0 + x1) / 2, cy = (yT + yB) / 2;
    cam = { from: [rx(cx), rx(cy), +z.toFixed(3)], to: [rx(cx + 12 * hero.face), rx(cy), +(z * 1.03).toFixed(3)], ease: "inOut" };
  }
}

// ---------------- offWalk (2026-11-23, backlog H2-E029): a fighter on a named ground with a line (stair flight, wall top, roof) or whose
// places in frame are mostly outside the plate's walk area gets `offWalk` (validate's "feet leave the walk area" — agents added it by hand)
const offWalkN = [];
{
  const W = Array.isArray(meta.walk) && meta.walk[2] > meta.walk[0] ? meta.walk : null;
  const out = (p) => W && (p[0] < W[0] - 60 || p[0] > W[2] + 60 || p[1] < W[1] - 25 || p[1] > W[3] + 25);
  const mark = (A, src) => {
    if (A.offWalk || (src && src.offWalk != null)) return;
    const g = A.ground ? gByName(A.ground) : null;
    const pts = [[A.x, A.y], ...(A.do || []).filter((q) => q.go && Array.isArray(q.go.to)).map((q) => q.go.to)].filter((p) => p[0] > -40 && p[0] < 1960);
    if ((g && g.line) || (pts.length && pts.filter(out).length > pts.length / 2)) { A.offWalk = true; offWalkN.push(A.key); }
  };
  for (const a of Object.values(actors)) mark(a, a.src);
  for (const A of zActors) mark(A, dead[A.key] && dead[A.key].src);
}

// ---------------- write the shot
// restraints pass (2026-11-24, guide/restraints.md "Fighting bound"): a fighter written with `bound` (hero / team / opponent) keeps it in
// the shot, holds nothing (hands / props dropped, warned), and its blows are what tied hands allow — a hand / weapon blow is written as the
// engine draws it: front-tied → rs_hammer (the joined fists, the head) / front_kick; back-tied → rs_headbutt / front_kick / shoulder_ram; a
// body on the floor → stomp_head (a kill is always the head blow)
const RS_OK = /kick|knee|stomp|sweep|headbutt|shoulder_ram|stand_ram|^rs_hammer|^rs_headbutt/;
for (const a of Object.values(actors)) {
  const B = a.src && a.src.bound; if (!B || a.kind === "dead") continue;
  const hands = typeof B === "string" ? B : B.hands || "front"; if (hands === "none") continue;
  if (a.prop || a.prop2) { WARN(`${a.key} is bound (hands ${hands}) — its props are dropped`); a.prop = null; a.prop2 = null; }
  let n = 0;
  for (const q of a.do) {
    if (!q.strike) continue;
    const K = q.strike, base = typeof K.pose === "string" ? K.pose.split("~")[0] : "";
    if (RS_OK.test(base) && !(hands === "back" && /^rs_hammer/.test(base))) { K.vary = false; continue; }
    const low = K.ground || /^(lie|z_prone|z_crawl|knocked)/.test(String(K.state || "")), kill = K.weight === "kill", k = n++;
    const [pose, wind, pt] = low ? ["stomp_head", undefined, "head"] : hands === "front" ? (kill || k % 2 === 0 ? ["rs_hammer", "rs_hammer_wind", "head"] : ["front_kick", "front_kick_load", "chest"]) : kill || k % 3 === 0 ? ["rs_headbutt", "headbutt_load", "head"] : k % 3 === 1 ? ["front_kick", "front_kick_load", "chest"] : ["shoulder_ram", "shoulder_ram_wind", "chest"];
    q.strike = { ...K, pose, ...(wind ? { wind } : {}), pt, vary: false, finisher: false };
  }
}
const actorOut = (a) => { const o = { who: a.who, key: a.key, x: rx(a.x), y: rx(a.y), face: a.face, pose: a.pose, gen: "fight" }; if (a.s && a.src.s) o.s = a.s; if (a.ground) o.ground = a.ground; if (a.prop) o.prop = a.prop; if (a.prop2) o.prop2 = a.prop2; if (a.offWalk || a.src.offWalk) o.offWalk = true; if (a.src && a.src.bound !== undefined) o.bound = a.src.bound; if (a.src.expr || a.kind === "hero") o.expr = a.src.expr || "determined"; const d = a.do.map(({ gen, ...s }) => s).sort((p, q) => p.t - q.t); if (d.length) o.do = d; return o; };
const keep = (list) => (list || []).filter((x) => x.gen !== "fight");
stage.actors = [...keep(stage.actors), ...Object.values(actors).map(actorOut), ...zActors.map((A) => ({ ...A, do: A.do.sort((p, q) => p.t - q.t) }))];
stage.objects = [...keep(stage.objects), ...objects];
if (FG.crowd) stage.crowd = [...keep(stage.crowd), ...FG.crowd.map((c) => ({ ...c, gen: "fight" }))];
if (usedGrounds.size && gList.length) { const gs = [...usedGrounds].map(stageGround).filter(Boolean); stage.grounds = [...(stage.grounds || []).filter((g) => !usedGrounds.has(g.id)), ...gs]; }
if (cam) stage.cam = cam;
// motion 10: a level set in the fight file (hero "level", team[].level) is the shot's level for the engine too
for (const A of Object.values(actors)) { const v = (A.kind === "hero" ? A.src.level ?? FG.level : A.src.level); if (v) stage.combat = { ...(stage.combat || {}), [A.key]: v }; }
if (FG.sfx !== false) pshot.sfx = [...keep(pshot.sfx), ...sfx.sort((a, b) => a.at - b.at)];

// ---------------- report
const line = (s) => console.log(s);
line(`${shotId} · ${plate} · ${DUR.toFixed(2)} s · hero ${hero.key} at (${rx(hero.x)}, ${rx(hero.y)}) · ${Object.keys(dead).length} dead · ${beats.length} beats`);
if (args.dry || args.verbose) {
  for (const b of beats) { const z = Object.values(dead).find((q) => q.beats.some((x) => x.T === b.t && x.by === b.by)); line(`  ${b.t.toFixed(2).padStart(5)} s  ${String(b.by).padEnd(9)} ${String(b.kind).padEnd(10)}${b.hand != null ? ` h${b.hand}` : "   "}  → ${z ? `${z.id} at (${z.spot ? z.spot.join(", ") : "-"})${z.beats[0] && z.beats[0].arrive != null ? ` arrives ≤ ${z.beats[0].arrive.toFixed(2)} s` : ""}` : "-"}`); }
  for (const A of zActors) line(`  ${A.key.padEnd(5)} ${A.who.padEnd(16)} from (${A.x}, ${A.y}) · ${A.do.filter((s) => s.go).map((s) => `${s.t.toFixed(2)}→(${s.go.to.join(",")})`).join(" ") || "stays"}`);
}
for (const n of NOTES) line(`  · ${n}`);
if (offWalkN.length) line(`  offWalk (stair / wall top / roof, or off the walk area): ${offWalkN.join(", ")}`);
for (const w of warns) line(`  ! ${w}`);
for (const e of errors) line(`  ERROR ${e}`);
if (errors.length) { line(`${errors.length} error(s): nothing written`); process.exit(1); }
if (args.dry) { line("dry run: nothing written"); process.exit(0); }
writeJson(partFile, part);
line(`→ ${path.relative(dir, partFile)} (${stage.actors.length} actors, ${stage.objects.length} objects, ${(pshot.sfx || []).length} sfx)`);
const rel = path.relative(dir, partFile);
const tool = (t, extra) => { try { return execFileSync(process.execPath, [path.join(path.dirname(fileURLToPath(import.meta.url)), t), dir, "--file", rel, "--shots", shotId, ...extra], { encoding: "utf8" }); } catch (e) { return String(e.stdout || "") + String(e.stderr || ""); } };
if (args.check) { process.stdout.write(tool("validate.mjs", []).split("\n").filter((l) => /ERROR|!|stage shots|reach/.test(l)).join("\n") + "\n"); process.stdout.write(tool("reach-check.mjs", ["--all"]).trim().split("\n").slice(-14).join("\n") + "\n"); }
if (args.strip) {
  const tag = `fight_${shotId}`;
  tool("preview.mjs", ["--tag", tag, "--at", "0.04,0.15,0.26,0.37,0.48,0.59,0.7,0.81,0.96"]);
  const sheet = path.join(dir, "h2", "preview", tag, "snaps", "contact-sheet.jpg"), out = path.join(path.dirname(fightPath), `${shotId}.strip.jpg`);
  if (fs.existsSync(sheet)) { fs.copyFileSync(sheet, out); line(`strip → ${out}`); } else line("strip: preview failed (run preview.mjs by hand)");
}
