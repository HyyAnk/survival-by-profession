#!/usr/bin/env node
// fight-level.mjs — combat levels gate (motion 10, owner 2026-11-08, guide/fight-levels.md). Every fight shot of the hero is
// checked against the hero's level (h2/cast.json characters.<hero>.combat, its `arc` by the shot's Situation Bar day, a shot's
// stage.combat.<key>):
//   - COUNT:    more dead fought in one shot than the level × weapon takes (combat-tiers.mjs: ELITE bare 12 · melee 16 · pistol
//               20 · long gun 30 · heavy no limit; SKILLED 7 · 10 · 12 · 20 · no limit; ORDINARY 4 · 6 · 8 · 12 · 40)
//   - FAST:     two kills closer than the level × weapon allows (melee ELITE 0.45 s · SKILLED 0.7 s · ORDINARY 1.2 s; two gun kills
//               in a row: the gun's gap, e.g. long gun 0.3 / 0.45 / 0.8 s)
//   - KIT:      a move above the level (two weapons at once or a `combo` below ELITE; firing on the move at ORDINARY)
//   - HURT:     (motion 47, guide/injuries.md) a kick on a hurt leg; a hurt hero (injury on the shot's day) gets COUNT × 0.7 / 0.9 and FAST × 1.3 / 1.12
//   - SURROUND: ORDINARY attacked from both sides within 1.5 s (an ORDINARY fighter is never surrounded: one side or a choke)
//   - H2-SP01 pass C: a strike's `cleave: [keys]` (one stroke through two or three) — each named dead one is a kill (COUNT), the stroke's
//     kills are ONE blow for FAST (measured from the stroke to the next blow)
//   - H2-E038 A (flame weeder): a BURN strike (combat-tiers.mjs isBurnStrike: pose burn / wand_aim* / wand_sweep, or auto with a
//     weeder_wand in the striking hand) is a long-gun-tier kill of EACH target (COUNT; they fall 1–3 s later); FAST measures the
//     spacing between burn strikes (the targets of one burst are one burst), a burn next to a hand kill keeps the hand spacing; the
//     burner is the farmer's tool (no KIT flag at SKILLED); the hero's `flame_jet` + a dead's own `burn` field count the same way
//     (grouped by the jet's burst); `pole_hold` is a hold, never a kill.
// Static (reads the part files; fight-gen's own warnings say the same while generating). Clean = no line printed.
// H2-E018 v12 E6 (2026-11-22): a shot with `stage.slowmo` is judged on its STAGE clock (slowmo.mjs stageEnd): blows / rounds written
// after that clock ends (the slow window's lag) never play and are not counted; spacing is in stage seconds (the clock of the steps).
// Usage: node pipeline/h2/fight-level.mjs <ep dir> [--part N | --file h2/parts/pNN.json] [--json]
import fs from "node:fs";
import path from "node:path";
import { active as injActive, handicap as injHandicap, dayOfBar } from "./injury-lib.mjs"; // injury pass (motion 47): a hurt hero fights below its level
import { stageEnd } from "./slowmo.mjs"; // H2-E018 v12 E6: a slow-motion shot is judged on its stage clock
import { LIMITS, tierOf, isGunTier, maxTier, gunfireTier, limitFor, fmtMax, isBurnStrike, burnSchedule, actorBurn, jetBursts, loadoutSlots, withLoadout, m26Shot, archShot } from "./combat-tiers.mjs";

const args = process.argv.slice(2);
const dir = args.find((a) => !a.startsWith("--"));
if (!dir) { console.error("usage: fight-level.mjs <ep dir> [--part N | --file <part file>] [--json]"); process.exit(1); }
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const jIdx = args.indexOf("--json");
const JSONFILE = jIdx >= 0 && args[jIdx + 1] && !args[jIdx + 1].startsWith("--") ? args[jIdx + 1] : null;
const JSONOUT = jIdx >= 0 && !JSONFILE;
const REPORT = args.includes("--report");
const PART = opt("--part", null), FILE = opt("--file", null);
const rj = (p) => JSON.parse(fs.readFileSync(p, "utf8"));
const castJ = rj(path.join(dir, "h2", "cast.json")), cast = castJ.characters || {};
const CAST_MOTION = castJ.motion || 1; // a shot's stage.motion ≥ 10 turns the levels on for that shot (H2-E030 v06: cast at 9, new shots at 23)
const HERO = Object.entries(cast).find(([, c]) => c.role === "protagonist")?.[0] || "you";
const C0 = cast[HERO] && cast[HERO].combat;
const LV = LIMITS; // level × weapon tier (combat-tiers.mjs, owner 2026-11-09)
const shotsJ = fs.existsSync(path.join(dir, "shots.json")) ? rj(path.join(dir, "shots.json")) : { shots: [], scenes: {} };
const meta = new Map((shotsJ.shots || []).map((s) => [s.id, s]));
const fmt = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
const pct = (v, dur) => (typeof v === "string" && /%$/.test(v) ? (parseFloat(v) / 100) * dur : +v);
const WEAPON = /knife|pistol|carbine|rifle|marksman|shotgun|sword|axe|_bar|bat\b|cricket_bat|hammer|baton|club|sledge|staff|pitchfork|pole|podger|marlinspike|machete|crowbar|lab_point|coat_stand|pallet_stand|weeder_wand/;
const typeOf = (p) => (p ? (typeof p === "string" ? p : p.type || "") : "");
const isZ = (who) => { const id = String(who || "").split("@")[0], c = cast[id]; return (c && c.kind === "zombie") || /@dead|^W\d+|zombie|^dead|^z[a-z]*_/.test(String(who || "")); };

const levelFor = (st, m) => {
  const ov = (st.combat || {})[HERO]; let lv = ov ? (typeof ov === "string" ? ov : ov.level) : C0 && (typeof C0 === "string" ? C0 : C0.level);
  if (!ov && C0 && C0.arc) { const bar = m.bar || ((shotsJ.scenes || {})[m.scene] || {}).bar || "", d = /DAY\s+(\d+)/i.exec(bar); if (d) for (const a of C0.arc) if (a.day <= +d[1]) lv = a.level; }
  return LV[lv] ? lv : null;
};
const files = FILE ? [FILE] : fs.readdirSync(path.join(dir, "h2", "parts")).filter((f) => /^p\d+\.json$/.test(f)).sort().filter((f) => !PART || +f.slice(1, 3) === +PART).map((f) => path.join("h2", "parts", f));
const report = [];
let fights = 0, noLevel = 0;
for (const f of files) {
  for (const s of (rj(path.isAbsolute(f) ? f : path.join(dir, f)).shots || []).map((x) => archShot(m26Shot(x)))) { // motion 26 macro steps → strikes; archery 2026-11-23: shoot / arrow → rounds
    const st = s.stage; if (!st || !st.actors || st.look === "recap") continue; // H2-E033 R: recap shots = the previous episode
    if ((st.motion || CAST_MOTION) < 10) continue; // no combat levels below motion 10
    const hero = st.actors.find((a) => String(a.who || "").split("@")[0] === HERO); if (!hero) continue;
    const m = meta.get(s.id) || {}, dur = stageEnd(st, s.dur || m.dur || ((m.end ?? 0) - (m.start ?? 0)) || 4), hk = hero.key || HERO; // E6: stage clock
    const strikes = (hero.do || []).filter((d) => (d.strike || d.combo) && !(st.slowmo && !st.time && pct(d.t, dur) > dur + 0.05)).map((d) => ({ t: pct(d.t, dur), K: d.strike || d.combo, combo: !!d.combo })).map((x) => (!x.combo && isBurnStrike(hero, x.K, x.t, dur) ? { ...x, burn: true } : x));
    const jets = (st.objects || []).filter((o) => o.type === "flame_jet" && o.actor === hk); // H2-E038 A: the hero's flame weeder written by hand
    const rides = new Set([hero.on, hero.ride, hero.in, hero.vehicle].filter((v) => typeof v === "string"));
    const guns = (st.objects || []).filter((o) => o.type === "gunfire" && (o.actor === hk || (o.vehicle && rides.has(o.vehicle))));
    if (!strikes.length && !guns.length && !jets.length) continue;
    fights++;
    const lvl = levelFor(st, m); if (!lvl) { noLevel++; continue; }
    const issues = [];
    // weapon tiers: every prop the hero holds in the shot + every gun it fires (combat-tiers.mjs)
    const hdo = withLoadout(hero, loadoutSlots(cast[HERO], hero)); // motion 21: draws / swaps from the loadout count as held weapons
    const held = [typeOf(hero.prop), typeOf(hero.prop2), ...hdo.flatMap((d) => [d.prop !== undefined ? typeOf(d.prop) : "", d.prop2 !== undefined ? typeOf(d.prop2) : ""])].filter(Boolean);
    const heldT = held.map(tierOf), gunHeld = held.find((p) => isGunTier(tierOf(p)));
    const meleeT = maxTier(heldT.map((t) => (isGunTier(t) ? "melee" : t))); // a gun's butt / a stock is a real weapon
    guns.forEach((o) => { o._tier = gunfireTier(o, gunHeld); });
    const shotT = maxTier([meleeT, ...guns.map((o) => o._tier), ...(strikes.some((x) => x.burn) || jets.length ? ["long"] : [])]), L0 = limitFor(lvl, shotT);
    // injury pass (motion 47, guide/injuries.md): HURT — the hero's injuries on this shot's day are a handicap: fewer dead at once
    // (× 0.7 bad / × 0.9 light), kills further apart (× 1.3 / × 1.12); a hurt leg never kicks (the engine makes it a shove)
    const HC = (st.motion || CAST_MOTION) >= 47 ? injHandicap(injActive(castJ, hero, st, dayOfBar(m.bar || ((shotsJ.scenes || {})[m.scene] || {}).bar))) : { gapMul: 1, maxMul: 1, any: false };
    const L = HC.any && L0.max != null ? { ...L0, max: Math.max(1, Math.floor(L0.max * HC.maxMul)) } : L0;
    const gapOf = (lv, tier) => limitFor(lv, tier).gap * (HC.gapMul || 1);
    const zx = Object.fromEntries(st.actors.filter((a) => isZ(a.who)).map((a) => [a.key || String(a.who).split("@")[0], a.x]));
    // kills: a kill blow, or the first round at a dead one
    const kills = [], tg = new Set();
    for (const x of strikes) { if (x.burn) { burnSchedule(x.K, x.t).forEach((b) => { if (zx[b.key] === undefined) return; tg.add(b.key); kills.push({ t: x.t, tgt: b.key, gun: true, tier: "long", burst: "s" + x.t, fall: b.fall }); }); continue; }
      const tgt = x.K.target; if (tgt && zx[tgt] !== undefined) tg.add(tgt); const cl = !x.combo && Array.isArray(x.K.cleave) && x.K.cleave.length ? "c" + x.t : null;
      if (!x.combo && (x.K.weight === "kill" || cl)) kills.push({ t: x.t, tgt, stroke: cl }); if (x.combo && x.K.weight !== "light") kills.push({ t: x.t, tgt });
      // H2-SP01 pass C: a cleave — ONE stroke, every dead one it passes is a kill (COUNT), all of them one stroke for FAST
      if (cl) x.K.cleave.forEach((k, i) => { if (zx[k] === undefined) return; tg.add(k); kills.push({ t: x.t + (i + 1) * (x.K.cleaveGap ?? 0.05), tgt: k, stroke: cl }); }); }
    for (const o of guns) { const ts = (o.shots || []).map((v) => pct(v, dur)).sort((a, b) => a - b), list = o.targets || []; let cur = o.target ?? null; const seen = new Set();
      ts.forEach((t, i) => { if (list[i] != null) cur = list[i]; if (st.slowmo && !st.time && t > dur + 0.05) return; /* E6: never fired (after the stage clock) */ if (typeof cur === "string" && zx[cur] !== undefined) { tg.add(cur); if (!seen.has(cur) && o.kill !== false) { seen.add(cur); kills.push({ t, tgt: cur, gun: true, tier: o._tier }); } } }); }
    if (jets.length) { const B = jets.flatMap((o) => jetBursts(o, dur)); // a dead's own burn field, caught in one of the hero's bursts
      for (const a of st.actors) { if (!isZ(a.who)) continue; const k = a.key || String(a.who).split("@")[0], b = actorBurn(a, dur); if (!b || kills.some((q) => q.tgt === k)) continue;
        const i = B.findIndex(([t0, t1]) => b.at >= t0 - 0.1 && b.at <= t1 + 0.3); if (i < 0) continue; tg.add(k); kills.push({ t: B[i][0], tgt: k, gun: true, tier: "long", burst: "j" + i, fall: b.fall }); } }
    kills.sort((a, b) => a.t - b.t);
    if (L.max != null && tg.size > L.max) issues.push({ k: "COUNT", t: 0, msg: `${tg.size} dead fought in one shot — ${lvl} with ${{ bare: "bare hands / improvised things", melee: "a melee weapon", pistol: "a pistol", long: "a long gun", heavy: "a heavy gun" }[shotT]} takes at most ${fmtMax(L.max)}` });
    for (let i = 1; i < kills.length; i++) {
      const a = kills[i - 1], b = kills[i]; if (a.burst != null && a.burst === b.burst) continue; // one burst = one burn
      if (a.stroke && a.stroke === b.stroke) continue; // H2-SP01 pass C: one cleave stroke = one blow
      const gap = a.gun && b.gun ? Math.max(gapOf(lvl, a.tier), gapOf(lvl, b.tier)) : gapOf(lvl, meleeT);
      if (b.t - a.t < gap - 0.02) { issues.push({ k: "FAST", t: a.t, msg: `kills at ${a.t.toFixed(2)} and ${b.t.toFixed(2)} s — ${lvl} ${a.gun && b.gun ? (a.burst != null && b.burst != null ? "burning (flame weeder, long-gun tier)" : "firing a " + b.tier + " gun") : "by hand"} needs ≥ ${gap} s between kills` }); break; }
    }
    if (HC.noKick) for (const x of strikes) { const ps = typeof x.K.pose === "string" ? x.K.pose : ""; if (/kick|knee|sweep/.test(ps)) issues.push({ k: "HURT", t: x.t, msg: `a ${ps} at ${x.t.toFixed(2)} s on a hurt leg (${HC.sum}) — the engine makes it a shove; write a hand blow` }); }
    if (lvl !== "ELITE" && lvl !== "SPECIAL") { // SPECIAL (H2-SP01) has the whole kit
      let p1 = typeOf(hero.prop), p0 = typeOf(hero.prop2), twin = WEAPON.test(p1) && WEAPON.test(p0);
      for (const d of hdo) { if (d.prop !== undefined) p1 = typeOf(d.prop); if (d.prop2 !== undefined) p0 = typeOf(d.prop2); if (WEAPON.test(p1) && WEAPON.test(p0)) twin = true; }
      if (twin) issues.push({ k: "KIT", t: 0, msg: `two weapons in hand — an ELITE kit (${lvl} fights with one)` });
      if (strikes.some((x) => x.combo)) issues.push({ k: "KIT", t: strikes.find((x) => x.combo).t, msg: `a combo — martial-arts chains are ELITE` });
    }
    if (lvl === "ORDINARY") {
      const goes = (hero.do || []).filter((d) => d.go).map((d) => [pct(d.t, dur), pct(d.t, dur) + (d.go.dur || 0.6)]);
      const onMove = [...guns.flatMap((o) => (o.shots || []).map((v) => pct(v, dur))), ...strikes.filter((x) => x.burn).map((x) => x.t)].find((t) => goes.some(([a, b]) => t > a + 0.05 && t < b - 0.05));
      if (onMove != null) issues.push({ k: "KIT", t: onMove, msg: `fires on the move at ${onMove.toFixed(2)} s — ORDINARY stops to shoot` });
      const hx = hero.x ?? 960, side = (k) => Math.sign((zx[k] ?? hx) - hx) || 1;
      const ev = kills.filter((k) => k.tgt).map((k) => ({ t: k.t, s: side(k.tgt) }));
      for (let i = 1; i < ev.length; i++) if (ev[i].s !== ev[i - 1].s && ev[i].t - ev[i - 1].t < 1.5) { issues.push({ k: "SURROUND", t: ev[i - 1].t, msg: `dead from both sides within ${(ev[i].t - ev[i - 1].t).toFixed(2)} s — ORDINARY is never surrounded (one side, a choke, an ally)` }); break; }
    }
    if (issues.length) report.push({ part: f, id: s.id, vt: m.start != null ? fmt(m.start) : "?", level: lvl, tier: shotT, issues });
  }
}
if (JSONOUT) { console.log(JSON.stringify(report, null, 1)); process.exit(0); }
if (JSONFILE) fs.writeFileSync(path.resolve(JSONFILE), JSON.stringify(report, null, 1));
for (const r of report) console.log(`${r.id} · ${r.vt} · ${r.level}/${r.tier}  ` + r.issues.map((i) => `${i.k} ${i.msg}`).join(" | "));
const count = {}; for (const r of report) for (const i of r.issues) count[i.k] = (count[i.k] || 0) + 1;
console.log(`fight-level · ${fights} fight shots${noLevel ? ` (${noLevel} without a level: cast.json characters.${HERO}.combat)` : ""} · ${report.length} with issues${report.length ? " · " + Object.entries(count).map(([k, v]) => `${k} ${v}`).join(" · ") : ""}`);
process.exit(report.length && !REPORT ? 1 : 0);
