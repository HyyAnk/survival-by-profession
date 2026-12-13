// H3 fight generator v1 (S3 scene compiler, docs/h3-architecture.md "Scene compiler" → "Fight generator").
// Turns a [FIGHT] block (the [FIGHT] line + the combat lines after it, compile-scene.mjs `fights`) into tracks the engine
// already knows, so the fight agent only tunes:
//   arrivals  "comes at you" / "lunges" / "three come through" / "twelve make it" → the dead charge at z_chase (160 % of a
//             walk, engine/pace.js), staggered and spread, out of a door they were behind (the door opens on that line)
//   gun kills "you fire" / "drop two" / "one drops" / "five down" → a round per kill, timed BY DISTANCE: a charging body is
//             shot when it is ~5 m out (inside the gun's range, before it reaches), a point-blank cue ("a hand's width",
//             "at your throat") fires as it lunges; one shooter's rounds ≥ 0.5 s apart (long gun 0.75 s); the shot body
//             falls by engine/ballistics.js (contact `fall`, `cause: "shot"`, `gun`): head = sit then tip over, leg = down
//             toward the round and it crawls on (owner 2026-12-09), pistol in the body = a jolt and it walks on
//   blows     "Rhona's baton takes the third" → an `attack` (`t: "meet"`, `move: "auto"`): the engine steps in, picks the
//             blow and the hit-stop (engine/combat-levels.js, hitstop.js); the holder gets a `melee` weapon in the cast
//   camera    per line: who acts + who they kill + every dead body on the move then (compile-scene frames them, `pan`)
//   v2a (2026-12-11, docs/h3-architecture.md "Fight v2a"): bites ("bites Pruitt's arm") · turning on screen · ankle grabs ·
//             thrown grenades / molotovs (scene `fx`) · reloads / dry clicks · each shooter's rounds at its level's spacing; the
//             set-ups / misses of a level are the ENGINE's (motion-track.js attack expansion), from the cast `combat` compile-scene writes
// Summary lines ("Five shots, five down") only kill what is still missing. What it could not place goes to `notes`
// (→ the todo + gaps): the agent / owner reads them; nothing here blocks.

import { arrivalQuota, doorLane, resumeSearch } from "./crowd-intent.mjs";
import { limitFor } from "../../../channel/h3/engine/combat-levels.js";
import { VEH_RAM_RE, VEH_SHOVE_RE } from "./lexicon.mjs";
import { vehicleAt, vehiclePoint, TWO_WHEEL } from "../../../channel/h3/engine/motion-vehicle.js";
import { vehicleGeo } from "../../../channel/h3/engine/vehicle-geo.js";

const NUM = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, dozen: 12, twenty: 20 };
const NW = `(\\d+|${Object.keys(NUM).join("|")})`;
const num = (w) => (w == null ? null : /^\d+$/.test(w) ? Number(w) : NUM[w.toLowerCase()] ?? null);

const ARRIVE = /\b(lunges?|comes? at|charges?|comes? through|come through|swings? out|rush(es)?|pours?|make[s]? it|bursts? (in|through)|stumbles? out)\b/i;
const GUN = /\b(fires?|firing|shoots?|shot|shots|looses?|drops?|goes still|puts? .{0,30}\binto\b|takes? .{0,20}\bdown)\b/i;
const MELEE = /\b(baton|bat|axe|machete|crowbar|pipe|knife|hammer|sledge|lance|spear|kick|kicks|punch|punches|swings? .{0,16}from)\b|\b(strikes?|clubs?|kicks?|punch(es)?|stabs?|swings? at)\b/i;
const POINT_BLANK = /\b(hand['’]s width|point[- ]blank|at your (face|throat|neck)|teeth|in your face|on top of you)\b/i;
const SLAP_WINDOW = /\b(slaps?|slapping|pounds?|pounding|hammers?|hammering|bangs?|banging)\b.{0,28}\b(glass|window|pane|door glass)\b/i;
const REACH_WINDOW = /\b(reaches?|reaching|claws?|clawing|grabs?|grabbing)\b.{0,28}\b(through|in|into|past)\b.{0,24}\b((?:cracked|broken|smashed|open)\s+)?(?:glass|window|sill|open door)\b/i;
const BONNET_CLIMB = /\b(climbs?|scrambles?|crawls?|heaves?|lands?|throws? (?:itself|himself|herself))\b.{0,28}\b(bonnet|hood|windscreen|windshield)\b/i;
const DRAG_OUT = /\b(yanks?|rips?|pulls?|drags?|hauls?)\b.{0,28}\b(out of|from the seat|by the collar|into the street|out the door)\b/i;
const MELEE_KIND = (item) => (/machete/.test(item) ? "machete" : /knife/.test(item) ? "knife" : /sledge|maul/.test(item) ? "sledge" : /bat\b|^bat$/.test(item) ? "bat"
  : /baton/.test(item) ? { kind: "pipe", color: "#1b1c20" } : "pipe");

/** arrivals in a line: how many come (null = the line does not bring any) */
function arrivalCount(text) {
  if (!ARRIVE.test(text)) return null;
  const m = new RegExp(`\\b${NW}\\s+(?:of them\\s+|more\\s+|dead\\s+)?(?:come|comes|make|charge|lunge|rush|pour|burst|get|stumble)`, "i").exec(text);
  return m ? num(m[1]) : 1;
}
/** kills in a line: { n, summary } (summary = a running total "five down", "twelve lie in it") or null */
function killCount(text, gunLine) {
  const t = text.toLowerCase();
  let m = new RegExp(`\\b${NW}\\s+(?:shots?,\\s*${NW}\\s+)?(?:down|lie|lies|drop|drops|fall|falls|go down|stay down)\\b`).exec(t);
  if (m) {
    const n = num(m[2] ?? m[1]);
    return { n, summary: n > 1 && /\b(down|lie|lies|stay down)\b/.test(m[0]) };
  }
  m = new RegExp(`\\b(?:drop|drops|takes? out|takes? down|kills?|puts? down)\\s+${NW}\\b`).exec(t);
  if (m) return { n: num(m[1]), summary: false };
  return gunLine ? { n: 1, summary: false, implied: true } : null;
}
// where the round goes: only when the line says it ("in the leg", "takes its knee", "into the chest"), else the head (a kill)
const ZONE_AT = (w) => new RegExp(`\\b(?:in|into|through|at|takes?|blows?|shoots?|hits?)\\s+(?:the|its|his|her|their|a|one)?\\s*(?:\\w+\\s+)?(?:${w})\\b|\\b(?:${w})[- ]shot\\b`, "i");
// fight v2a: the dead get hold of a living one and bite; a living one turns on screen; a crawler takes an ankle; a thrown
// grenade / molotov; a reload, a dry click
const BITE = /\b(bites?|bitten|biting|teeth (?:sink|close|find|meet|go)|sinks? (?:its|their) teeth|gets? (?:its|their) teeth)\b/i;
const TURN_VERB = /\b(turns|is turning|has turned|starts? to turn)\b(?!\s+(?:to|round|around|away|back|toward|towards|on|off|the|his|her|its|their|your|and|in|out|over|up|down|from|into|a|an)\b)/i;
const TURN_SIGN = /\b(eyes? (?:open|snap open|come open|go (?:grey|milky|white))|gets? up dead|sits? up|wakes?|comes? back|twitch(?:es)?|jerks? (?:up|awake)|goes? grey)\b/i;
const ANKLE = /\b(?:ankle|by the (?:leg|boot|foot|heel)|(?:grabs?|catches|takes|has|closes on) (?:your|his|her|\w+['’]s) (?:leg|boot|foot|heel))\b/i;
const THROW = /\b(throws?|tosses|lobs?|hurls?|flings?|pitches)\b/i;
const MOLOTOV = /\b(molotov|petrol bomb|fire ?bomb|bottle of (?:petrol|fuel|gas)|burning bottle|lit bottle|the bottle|a bottle)\b/i;
const GRENADE = /\b(grenade|frag|pipe bomb)\b/i;
const RELOAD = /\b(reloads?|reloading|swaps? (?:the |a )?mag(?:azine)?|new mag(?:azine)?|fresh mag(?:azine)?|slaps? (?:in )?(?:a |the )?mag(?:azine)?|thumbs? (?:in )?shells|feeds? (?:it )?shells)\b/i;
const DRY = /\b(dry click|clicks? (?:empty|dry)|(?:it|the gun|the pistol|the rifle|the shotgun) clicks|clicks on (?:an )?empty|out of (?:rounds|ammo|bullets)|the (?:mag|magazine|chamber) is empty|empty gun)\b/i;
const MAG = { pistol: 15, long: 8 };
const BLAST_WORDS = /\b(blast|explodes?|explosion|flames?|bursts?|goes up|go up|fireball|burning|burns?|ablaze|catch(?:es)? fire|shrapnel|bang)\b/i;
const isTurning = (s) => /\b(bitten|infected|turning|fever(?:ish)?|sick)\b/i.test(s || "");
const zoneOf = (text) => (ZONE_AT("legs?|knees?|kneecaps?|shins?|thighs?|ankles?").test(text) ? "leg" : ZONE_AT("chest|body|gut|belly|shoulders?|ribs").test(text) ? "torso" : "head");
const AIM_Y = { head: 1.36, torso: 1.05, leg: 0.45 };

export function generateFight(C, f) {
  const { L, people, zombies, at, tr, busy, set, D, subjectOf, findMark, gap, stage, dist, yawTo, r3, WALK, doorGap, vehCtx, crowdCtx } = C;
  const ZS = WALK * 1.6; // the dead chase at 160 % of a walk, never a run (owner pace scale 2026-12-09)
  const out = { shots: [], contacts: [], fx: [], focus: new Map(), face: new Map(), notes: [], kills: 0, blows: 0, rounds: 0, arrivals: 0, bites: 0, turns: 0, grabs: 0, throws: 0, reloads: 0, vehRams: 0, vehBoards: 0, crowdKills: 0, crowdPromotes: 0, lof: [], pressure: [] };
  const turnedZ = []; // living ones that turned in this fight: fought as dead from then on (taken out of `zombies` at the end)
  const living = people.filter((p) => !p.zombie);
  const vehMap = new Map((vehCtx?.vehicles || []).map((v) => [v.id, v]));
  const riderAt = (id, t) => {
    const rs = vehCtx?.riders?.get(id) || tr.get(id)?.ride || [];
    for (const r of rs) {
      if (!r || !r.vehicle) continue;
      if ((r.t0 != null && t < r.t0 - 1e-4) || (r.t1 != null && t > r.t1 + 1e-4)) continue;
      const vs = vehMap.get(r.vehicle);
      if (!vs) continue;
      const vp = vehicleAt(vs, t);
      const seat = r.onto === "bed" ? "bed" : r.onto === "aisle" ? "aisle_front" : (r.seat || "seat_driver");
      const sp = vehiclePoint(vs, seat, t);
      return { r, vs, vp, seat, onto: r.onto || null, geo: vehicleGeo(vs), isBike: TWO_WHEEL(vs), pos: sp ? [sp.x, sp.z] : [vp.x, vp.z] };
    }
    return null;
  };
  const gunOf = (p) => {
    const s = `${p.hands?.R || ""} ${p.hands?.L || ""} ${p.hands?.variants?.R || ""} ${p.hands?.variants?.L || ""} ${p.hands?.holster || ""}`;
    return /shotgun|carbine|rifle|smg/.test(s) ? "long" : /crossbow/.test(s) ? "crossbow" : /pistol|revolver/.test(s) ? "pistol" : null;
  };
  const meleeItem = (p) => [p.hands?.R, p.hands?.L].find((x) => x && /baton|bat\b|^bat$|axe|machete|crowbar|pipe|knife|hammer|sledge|spear|lance|broom/.test(x)) || null;
  const armed = living.filter((p) => gunOf(p) || meleeItem(p) || riderAt(p.id, f.t0));
  // where a living one stands at t (its walks so far — `at` only holds where it ends up after every line)
  const posOverride = new Map();
  // root motion of one-shots the generator plays (a bitten one staggers back 0.55 m): id → [{ t0, t1, d: [dx, dz] }] — a later
  // walk to a spot starts from wherever the body is, so a shift only counts after the last walk before it
  const shifts = new Map();
  const ROOT_END = { bitten_recoil_arm: -0.55, bitten_recoil_neck: -0.52, bitten_lurch_neck: 0.6 }; // (clips/bite.js `root`, local z)
  const ROOT_DUR = { bitten_recoil_arm: 1.25, bitten_recoil_neck: 1.25, bitten_lurch_neck: 1.25 };
  const posL = (id, t) => {
    if (posOverride.has(id)) return posOverride.get(id);
    const rd = riderAt(id, t);
    if (rd) return rd.pos;
    const p = people.find((x) => x.id === id);
    let pos = p.pos, walkT0 = -Infinity;
    for (const sg of [...tr.get(id).segs].sort((a, b) => a.t0 - b.t0)) {
      if (!Array.isArray(sg.to) || sg.t0 > t) continue;
      walkT0 = sg.t0;
      const arr = sg.arrive ?? sg.t0 + 1;
      if (t >= arr) pos = sg.to;
      else { const k = (t - sg.t0) / Math.max(0.01, arr - sg.t0); pos = [pos[0] + (sg.to[0] - pos[0]) * k, pos[1] + (sg.to[1] - pos[1]) * k]; }
    }
    for (const sh of shifts.get(id) || []) {
      if (sh.t0 < walkT0 || sh.t0 > t) continue;
      const k = Math.min(1, (t - sh.t0) / Math.max(0.01, sh.t1 - sh.t0));
      pos = [pos[0] + sh.d[0] * k, pos[1] + sh.d[1] * k];
    }
    return pos;
  };
  let curText = "";
  const stageNote = C.stageNote || "";
  const charge = new Map(); // dead id → { t0, from, to, arrive, seg, target, lunge }
  const posZ = (z, t) => {
    const c = charge.get(z.id);
    if (!c) return at.get(z.id);
    if (t <= c.t0) return c.from;
    if (t >= c.arrive) return c.to;
    const k = (t - c.t0) / Math.max(0.01, c.arrive - c.t0);
    return [c.from[0] + (c.to[0] - c.from[0]) * k, c.from[1] + (c.to[1] - c.from[1]) * k];
  };
  // first time in [t0, t1] the body is within `d` metres of `p` (t1 if never)
  const whenWithin = (z, p, d, t0, t1) => {
    for (let t = t0; t <= t1; t += 0.05) if (dist(posZ(z, t), p) <= d) return t;
    return t1;
  };
  const lastShot = new Map();
  const killed = []; // in this fight
  const doorOf = (id) => id && set.world.prefabs.find((x) => x.id === id && /^(hinged_door|gym_double_doors|roller_shutter|wall_box|cell_door)$/.test(x.type));
  const doorOpen = (d) => d && (d.state === "open" || d.state === "ajar" || d.state === "broken" || d.openAnim || (d.type === "roller_shutter" && (d.open ?? 0) > 0.25));

  /** the dead `z` goes for `target` from t0 (k of n in a group: spread side by side, staggered) */
  const sendIn = (z, target, t0, k = 0, n = 1, lunge = false, want = null) => {
    if (z.behind) {
      const d = doorOf(z.behind);
      if (d && !doorOpen(d)) {
        // (a door forced a little — "a hand's width", "the gap", held by a shield — opens a body's width, not wide)
        const ajar = /\b(hand['’]s width|gap|give|gives|crack|ajar)\b/i.test(curText) || /\bgap\b/i.test(stageNote);
        if (/^(hinged_door|gym_double_doors)$/.test(d.type) || (d.type === "cell_door" && d.hinged)) d.openAnim = { openStart: r3(t0 - 0.15), openDur: ajar ? 0.6 : 0.45, openAngle: ajar ? 0.55 : d.type === "gym_double_doors" ? 1.42 : 1.38 };
        else {
          if (!doorGap.has(z.behind)) { doorGap.add(z.behind); gap(stage, { kind: "item", what: `${z.behind} (${d.type}) has no open state: the dead stay behind it — the fight agent opens it` }); }
          return false;
        }
      }
    }
    const rdT = riderAt(target.id, t0);
    if (rdT && Math.abs(rdT.vp?.vel || 0) > 1.5 && !charge.has(z.id)) {
      // Zombie arrives ahead on the moving vehicle's road corridor instead of chasing 300 m from origin
      const fx = Math.sin(rdT.vp.yaw), fz = Math.cos(rdT.vp.yaw), rx = -fz, rz = fx;
      const latStart = (k - (n - 1) / 2) * 1.1;
      const ahead = 5.5 + (rdT.isBike ? 1.5 : 0);
      const pStart = [r3(rdT.vp.x + fx * ahead + rx * latStart), r3(rdT.vp.z + fz * ahead + rz * latStart)];
      z.pos = pStart;
      const zt = tr.get(z.id);
      if (zt.start) zt.start.pos = pStart;
      at.set(z.id, pStart);
    }
    const from = posZ(z, t0), tp = posL(target.id, t0);
    const v0 = [from[0] - tp[0], from[1] - tp[1]], len = Math.hypot(v0[0], v0[1]) || 1, v = [v0[0] / len, v0[1] / len], perp = [-v[1], v[0]];
    const lat = (k - (n - 1) / 2) * 0.55, back = 0.75 + Math.floor(k / 3) * 0.1;
    const barrier=z.behind && doorOf(z.behind);
    const to = barrier?.type==="gym_double_doors" && n>3 ? doorLane(barrier,from,k,n) :
      [r3(tp[0] + v[0] * back + perp[0] * lat), r3(tp[1] + v[1] * back + perp[1] * lat)];
    // it sets off so that it gets there as the next blow / round of the narration comes (never to stand in front of the
    // fighter and wait — owner 2026-12-09), but not after its own line is over
    const travel = Math.max(0.6, dist(from, to) / ZS);
    const late = want && want.arrive != null ? Math.min(want.arrive - travel, want.latest) : -Infinity;
    const ts = r3(Math.max(t0, late) + k * 0.3);
    const arrive = r3(ts + travel);
    const seg = { t0: ts, clip: "z_chase", to, arrive, through: true, fade: 0.2 };
    tr.get(z.id).segs.push(seg);
    const c = { t0: ts, from, to, arrive, seg, target: target.id, lunge: null };
    // there and not yet stopped: it goes for the throat (a lunge) or grabs hold (it never stands and waits)
    c.lunge = lunge ? { t0: arrive, clip: "z_lunge_bite", to: { actor: target.id, gap: 0.42 }, fade: 0.1 } : { t0: arrive, clip: "z_grapple", fade: 0.3 };
    tr.get(z.id).segs.push(c.lunge);
    charge.set(z.id, c);
    at.set(z.id, to);
    if (z.behind) {
      const m = set.marks.get(z.behind);
      z.cameAt = r3(m ? ts + dist(from, [m.x, m.z]) / ZS : ts);
      z.behind = null;
    } else z.cameAt ??= 0;
    out.arrivals++;
    return true;
  };
  // the dead body stops where the blow / round finds it (no walking on through it)
  const stopAt = (z, t) => {
    const c = charge.get(z.id);
    if (!c || t >= c.arrive) {
      if (c?.lunge && (c.lunge.t0 >= t || t >= (c.arrive ?? 0))) {
        const idx = tr.get(z.id).segs.indexOf(c.lunge);
        if (idx >= 0) tr.get(z.id).segs.splice(idx, 1);
        c.lunge = null;
      }
      return;
    }
    const p = posZ(z, t + 0.08);
    c.seg.to = p.map(r3);
    c.seg.arrive = r3(t + 0.08);
    c.to = c.seg.to;
    c.arrive = c.seg.arrive;
    if (c.lunge) tr.get(z.id).segs.splice(tr.get(z.id).segs.indexOf(c.lunge), 1), (c.lunge = null);
    at.set(z.id, c.to);
  };
  const yawOf = (p, t) => {
    const rd = riderAt(p.id, t);
    if (rd) return rd.vp.yaw;
    const s = tr.get(p.id).segs.filter((x) => x.t0 <= t && x.yaw != null).pop();
    return s ? s.yaw : p.yaw ?? 0;
  };
  const standing = (p) => !riderAt(p.id, f.t0) && /^(idle_alert|brace|idle)$/.test(p.base || "idle_alert");

  const shoot = (by, z, tMin, tMax, o) => {
    const l0 = o.l0 ?? tMin;
    // (one shooter's rounds: never closer than its level's kill spacing for that gun — combat-levels.js LIMITS, gate FAST)
    const rawCls = gunOf(by), cls = rawCls === "crossbow" ? "pistol" : rawCls;
    const range = cls === "long" ? 25 : 14, lv = C.levels?.get(by.id), lim = lv ? limitFor(lv.gun || lv.level, cls) : null;
    const spacing = Math.max(cls === "long" ? 0.75 : 0.5, lim?.gap ?? 0);
    const bp0 = posL(by.id, Math.max(tMin, stepUntil.get(by.id) ?? -9));
    let t = Math.max(tMin, (lastShot.get(by.id) ?? -9) + spacing, (z.cameAt ?? 0) + 0.25, stepUntil.get(by.id) ?? -9);
    const ride = riderAt(by.id, t);
    const bp = ride ? posL(by.id, t) : bp0;
    // If rider shoots a zombie that was placed far off-road at origin, bring that zombie beside the vehicle's road lane at t
    if (ride && !charge.has(z.id) && dist(posZ(z, t), bp) > range * 0.85) {
      const side = (killed.length % 2 === 0 ? 1 : -1) * 3.4;
      const ahead = 5.5;
      const fx = Math.sin(ride.vp.yaw), fz = Math.cos(ride.vp.yaw);
      const rx = -fz, rz = fx;
      const zpRoad = [r3(bp[0] + fx * ahead + rx * side), r3(bp[1] + fz * ahead + rz * side)];
      z.pos = zpRoad;
      const zt = tr.get(z.id);
      if (zt.segs[0]) zt.segs[0].to = undefined;
      if (zt.start) zt.start.pos = zpRoad;
      at.set(z.id, zpRoad);
      z.posAdjusted = true;
    }
    // out of range and standing: the shots stirred it — it comes on first, the round meets it inside the range
    if (!ride && !charge.has(z.id) && dist(posZ(z, t), bp) > range) sendIn(z, by, Math.max(tMin - 0.4, l0));
    const tBase = t;
    const c = charge.get(z.id);
    if (c && c.arrive > t) {
      if (o.pointBlank) {
        t = Math.max(t, c.arrive + 0.2);
        if (t > tMax + 0.5) out.notes.push(`${z.id} needs until ${c.arrive.toFixed(1)} s to reach ${by.id} (${dist(c.from, bp).toFixed(1)} m at 160 %) — the line has it at point-blank by ${tMax.toFixed(1)} s: layout too far`);
      } else {
        // let it come to ~5 m and fire inside the line; never out of range, never after it reaches
        const tIn = whenWithin(z, bp, range, t, c.arrive), tNear = whenWithin(z, bp, 5, t, c.arrive);
        t = tNear <= tMax - 0.3 ? Math.max(t, tNear) : Math.max(t, tIn, Math.min(tNear, tMax - 0.3));
        t = Math.max(tMin, Math.min(t, c.arrive - 0.3));
        if (t > tMax + 1) out.notes.push(`${z.id}: the round lands ${(t - tMax).toFixed(1)} s after its line (it is ${dist(c.from, bp).toFixed(1)} m off at 160 %)`);
      }
    }
    // (the line-of-fire solver moved the round inside its clause to a moment the line is clear: never before the spacing /
    //  the step, never after a charging body reaches)
    if (o.at != null) {
      t = Math.max(tBase, o.at);
      if (c && !o.pointBlank && c.arrive > tBase) t = Math.min(t, c.arrive - 0.3);
    }
    t = r3(t);
    const zone = o.zone, y = AIM_Y[zone];
    stopAt(z, t);
    // If zombie had a window slap / reach_in board active, end it at the shot
    const zBoards = tr.get(z.id)?.board;
    if (Array.isArray(zBoards)) for (const b of zBoards) if ((b.how === "slap" || b.how === "reach_in") && (b.t1 == null || b.t1 > t)) b.t1 = t;
    const zp = posZ(z, t);
    out.shots.push({ t, actor: by.id, on: z.id, zone, target: [r3(zp[0]), y, r3(zp[1])], ...(rawCls === "crossbow" ? { weapon: "crossbow", gun: "pistol" } : {}) });
    // one aim at a time: the last one hands over where this one starts (two aims blended at two bodies = a pop)
    const aims = tr.get(by.id).aim, prevAim = aims[aims.length - 1];
    if (prevAim && prevAim.t1 > t - 0.45) prevAim.t1 = r3(Math.max(prevAim.t0 + 0.2, t - 0.45));
    aims.push({ t0: r3(t - 0.45), t1: r3(t + 0.35), target: { actor: z.id, y }, fade: 0.25, fadeOut: 0.15 });
    const rideNow = riderAt(by.id, t);
    if (rideNow) {
      // Wave 6d vehicle gun poses
      const across = (zp[0] - rideNow.vp.x) * Math.cos(rideNow.vp.yaw) - (zp[1] - rideNow.vp.z) * Math.sin(rideNow.vp.yaw);
      let aimClip = "car_window_aim_l";
      if (rawCls === "crossbow") aimClip = "xbow_aim_seat";
      else if (rideNow.isBike && rideNow.seat === "seat_pillion" && cls === "long") aimClip = "pillion_longgun_aim";
      else if (rideNow.isBike) aimClip = across > 0.25 ? "bike_pistol_aim_l" : "bike_pistol_aim";
      else if (rideNow.onto === "bed" || rideNow.seat === "bed") aimClip = "bed_shoot_aim";
      else if (rideNow.seat === "hatch_top") aimClip = "hatch_gunner_aim";
      else {
        const seatX = rideNow.geo?.anchors?.[rideNow.seat]?.pos?.[0];
        const winSide = seatX != null ? (seatX >= 0 ? "l" : "r") : (across >= 0 ? "l" : "r");
        aimClip = winSide === "r" ? "car_window_aim_r" : "car_window_aim_l";
      }
      const uList = tr.get(by.id).upper;
      const endAim = r3(Math.min(D, t + 0.65));
      if (!busy.get(by.id).some(([a, b]) => t >= a && t <= b)) {
        uList.push({ t0: r3(Math.max(0, t - 0.55)), clip: aimClip, fade: 0.28 }, { t0: endAim, clip: null, fade: 0.3 });
        busy.get(by.id).push([t - 0.55, endAim]);
      }
    } else if (cls === "pistol") {
      if (o.pointBlank) tr.get(by.id).upper.push({ t0: r3(t - 0.75), clip: "pistol_point_blank", fade: 0.15 }, { t0: r3(t + 0.5), clip: "pistol_aim", fade: 0.2 }), busy.get(by.id).push([t - 0.75, D]);
      else if (!busy.get(by.id).some(([a, b]) => t >= a && t <= b)) { tr.get(by.id).upper.push({ t0: r3(t - 0.5), clip: "pistol_aim", fade: 0.15 }); busy.get(by.id).push([t - 0.5, D]); }
    }
    // turn the feet to it when the aim alone would twist too far (never while riding a vehicle)
    if (!rideNow) {
      const want = yawTo(bp, zp), have = yawOf(by, t - 0.6);
      const dy = Math.abs(Math.atan2(Math.sin(want - have), Math.cos(want - have)));
      // (a body at arm's length is met by the aim alone; a turn takes ~0.35 s a radian, and one turn per 0.8 s)
      const lastTurn = tr.get(by.id).segs.filter((x) => x.fightTurn).pop();
      if (dy > 0.6 && standing(by) && dist(bp, zp) > 1.2) {
        const fade = r3(Math.min(0.7, Math.max(0.35, dy * 0.35))), t0 = r3(t - 0.25 - fade);
        if (lastTurn && t0 - lastTurn.t0 < 0.8) Object.assign(lastTurn, { yaw: r3(want) });
        else tr.get(by.id).segs.push({ t0, clip: by.base || "idle_alert", yaw: r3(want), fade, fightTurn: true });
      }
    }
    out.contacts.push({ kind: "fall", t: r3(t + 0.03), actor: z.id, cause: "shot", gun: cls, zone, from: { actor: by.id } });
    by.fightGun = cls;
    lastShot.set(by.id, t);
    out.rounds++;
    // (the magazine: only told — a reload the narration does not speak would put a gesture against its words)
    const nf = (fired.get(by.id) || 0) + 1;
    fired.set(by.id, nf);
    if (nf === (MAG[cls] ?? 99) + 1) out.notes.push(`${by.id} fires round ${nf} without a reload (a ${cls === "long" ? "long gun holds ~8" : "pistol holds ~15"}) — a reload / dry-click line would fit here (${t.toFixed(1)} s)`);
    if (zone === "head") z.down = true, killed.push(z.id), out.kills++;
    else if (zone === "leg") z.down = "leg";
    return t;
  };
  /** when `shoot` would fire (no side effects): the same spacing / step / charge-distance rules, for a body that is already
   *  on its way or standing in range (the line-of-fire solver checks the line AT this moment, not at the clause start) */
  const planT = (by, z, tMin, tMax, o = {}) => {
    const rawCls = gunOf(by), cls = rawCls === "crossbow" ? "pistol" : rawCls;
    const range = cls === "long" ? 25 : 14, lv = C.levels?.get(by.id), lim = lv ? limitFor(lv.gun || lv.level, cls) : null;
    const spacing = Math.max(cls === "long" ? 0.75 : 0.5, lim?.gap ?? 0);
    const su = stepUntil.get(by.id) ?? -9;
    const bp = posL(by.id, Math.max(tMin, su));
    let t = Math.max(tMin, (lastShot.get(by.id) ?? -9) + spacing, (z.cameAt ?? 0) + 0.25, su);
    const tBase = t, c = charge.get(z.id);
    if (c && c.arrive > t) {
      if (o.pointBlank) t = Math.max(t, c.arrive + 0.2);
      else {
        const tIn = whenWithin(z, bp, range, t, c.arrive), tNear = whenWithin(z, bp, 5, t, c.arrive);
        t = tNear <= tMax - 0.3 ? Math.max(t, tNear) : Math.max(t, tIn, Math.min(tNear, tMax - 0.3));
        t = Math.max(tMin, Math.min(t, c.arrive - 0.3));
      }
    }
    if (o.at != null) {
      t = Math.max(tBase, o.at);
      if (c && !o.pointBlank && c.arrive > tBase) t = Math.min(t, c.arrive - 0.3);
    }
    return { t: r3(t), tBase, latest: c && !o.pointBlank && c.arrive > tBase ? c.arrive - 0.3 : Infinity };
  };
  const strike = (by, z, tMin) => {
    stopAt(z, tMin + 0.45);
    const ride = riderAt(by.id, tMin);
    if (ride && !z.down) {
      // Position zombie alongside the moving vehicle's path so `t: "meet"` intercepts cleanly on the ride
      const tMeet = r3(Math.min(D - 0.4, tMin + 0.45));
      const vp = vehicleAt(ride.vs, tMeet);
      const side = (out.blows % 2 === 0 ? -1 : 1) * (ride.isBike ? 1.15 : 1.35);
      const fx = Math.sin(vp.yaw), fz = Math.cos(vp.yaw);
      const rx = -fz, rz = fx;
      const intercept = [r3(vp.x + rx * side), r3(vp.z + rz * side)];
      const zt = tr.get(z.id);
      if (!charge.has(z.id)) {
        z.pos = intercept;
        if (zt.start) zt.start.pos = intercept;
        at.set(z.id, intercept);
      }
    }
    out.contacts.push({ kind: "attack", t: "meet", by: by.id, on: z.id, move: "auto", from: r3(tMin) });
    const item = meleeItem(by);
    if (item && !by.fightMelee) by.fightMelee = { item, melee: MELEE_KIND(item) };
    z.down = true;
    killed.push(z.id);
    out.kills++;
    out.blows++;
    return tMin + 0.6;
  };

  // ---- fight v2a ----
  const youP = living.find((p) => p.id === "you");
  const victimOf = (text) => namedLiving(text) || (/\b(you|your)\b/i.test(text) ? youP : null);
  const nearestDead = (p, t, test = (z) => !z.down && !z.behind) => zombies.filter(test).sort((a, b) => dist(posZ(a, t), posL(p.id, t)) - dist(posZ(b, t), posL(p.id, t)))[0] || null;
  const dropAfter = (id, t) => { const T = tr.get(id); T.segs = T.segs.filter((s) => s.t0 < t - 1e-6); };
  const fired = new Map();
  /** a bite on a living one: the dead one gets there, grabs (front / from behind), the jaws land, the living one tears free
   *  clutching the bitten place; the dead one is shoved back half a step and stays up (a later line kills it) */
  // who is bitten: the object of the bite ("bites Pruitt's arm", "bites you", "sinks its teeth into Kit"), else "X is bitten"
  const bitten = (text) => {
    const byName = (w) => (/^(you|your)$/i.test(w) ? youP : living.find((p) => [p.id, p.char?.name, p.char?.who].filter(Boolean).some((n) => String(n).toLowerCase().split(/\s+/).includes(w.toLowerCase()))));
    const m = /\b(?:bites?|biting|teeth (?:sink |close |go )?(?:into|in|on))\s+(?:into\s+)?([A-Za-z]+)/i.exec(text) || /\b([A-Za-z]+)(?:['’]s \w+)? (?:is|gets|was) bitten\b/i.exec(text);
    return (m && byName(m[1])) || victimOf(text);
  };
  const bite = (l, text) => {
    const v = bitten(text);
    if (!v) { out.notes.push(`${l.id}: "${text.slice(0, 50)}" bites — no living one named (who is bitten?)`); return null; }
    const tb = r3(Math.max(l.a + 0.35, 0));
    const z = zombies.find((x) => !x.down && charge.get(x.id)?.target === v.id) || nearestDead(v, tb);
    if (!z) { out.notes.push(`${l.id}: ${v.id} is bitten but no dead one is up to do it (% CAST)`); return null; }
    const behind = /\b(behind|from the back|over (?:his|her|your|its) shoulder)\b/i.test(text);
    const arm = !behind && /\b(arm|forearm|wrist|hand|elbow)\b/i.test(text);
    const zp = posZ(z, Math.max(0, tb - 1)), vp = posL(v.id, tb);
    const travel = Math.max(0.4, (dist(zp, vp) - 0.8) / ZS);
    // it comes for him (its charge, if any, is taken over by this one), grabs, bites
    charge.delete(z.id);
    const t0 = r3(Math.max(0, tb - travel));
    dropAfter(z.id, t0);
    const T = tr.get(z.id), V = tr.get(v.id);
    if (dist(zp, vp) > 0.95) T.segs.push({ t0, clip: "z_chase", to: { actor: v.id, gap: 0.8, at: tb }, arrive: tb, through: true, fade: 0.2 });
    const grab = behind ? "z_grab_back" : "z_grab_front", hold = behind ? "z_back_bite" : arm ? "z_arm_bite" : "z_clinch_bite";
    const tBite = r3(tb + 0.6), tFree = r3(Math.min(l.b + 0.6, tb + 1.9));
    // (staged as the bite test stage pipeline/h3/motion-bite-living.mjs A / C / D: the living one's struts keep the snapping face
    //  ON the arm / off the throat — without them the head sinks into his chest)
    T.segs.push({ t0: tb, clip: grab, to: { actor: v.id, gap: 0.8 }, fade: 0.14 }, { t0: tBite, clip: hold, fade: 0.25 });
    dropAfter(v.id, tb - 0.25);
    V.upper.push({ t0: r3(tb - 0.25), clip: null, fade: 0.15 });
    V.aim = V.aim.filter((a) => a.t1 < tb - 0.25);
    if (arm) {
      // C: the forearm thrown up between them is caught and bitten; his other hand shoves its head back (strut 0.92)
      V.segs.push({ t0: r3(tb - 0.25), clip: "arm_guard_bitten", fade: 0.25 });
      out.contacts.push({ kind: "bite", t0: r3(tb + 0.3), t1: r3(tFree + 0.08), by: z.id, on: v.id, point: "elbowL", hands: [{ point: "handL" }, { point: "elbowL" }], handsFrom: r3(tb + 0.35), fade: 0.3, fadeOut: 0.1 },
        { kind: "hold", t0: r3(tb + 0.25), t1: r3(tFree + 0.2), by: v.id, limb: "handR", on: z.id, point: "head", offset: [0.06, 0.08, 0.1], strut: 0.92, hand: "flat", fade: 0.3, fadeOut: 0.12, lean: 0 });
    } else if (behind) {
      // D: grabbed from behind, the arms locked round his chest, the face at his shoulder (no strut: the bite lands)
      V.segs.push({ t0: r3(tb + 0.05), clip: "back_grabbed", fade: 0.22 });
      out.contacts.push({ kind: "bite", t0: r3(tb + 0.4), t1: tFree, by: z.id, on: v.id, point: "shoulderR", hands: false, fade: 0.3, fadeOut: 0.3 });
      for (const limb of ["handL", "handR"]) out.contacts.push({ kind: "hold", t0: r3(tb + 0.3), t1: tFree, by: z.id, limb, on: v.id, point: "chest", hand: "claw", fade: 0.2, fadeOut: 0.3, lean: 0 });
    } else {
      // A: claws on his shoulders; his forearm across its throat holds the face off (struts) until the jaws get through
      const tIn = r3(Math.min(tFree - 0.5, tb + 1.0));
      V.segs.push({ t0: r3(tb + 0.15), clip: "forearm_bar", fade: 0.3 });
      out.contacts.push({ kind: "bite", t0: r3(tb + 0.3), t1: tFree, by: z.id, on: v.id, point: "neck", hands: false, fade: 0.3, fadeOut: 0.3 },
        { kind: "hold", t0: r3(tb + 0.2), t1: tIn, by: v.id, limb: "handR", on: z.id, point: "neck", offset: [-0.09, 0, 0.02], strut: 0.6, hand: "fist", fade: 0.5, fadeOut: 0.3, lean: 0 },
        { kind: "hold", t0: r3(tb + 0.35), t1: tIn, by: v.id, limb: "handL", on: z.id, point: "shoulderR", offset: [0, -0.04, 0.03], strut: 0.8, hand: "flat", fade: 0.3, fadeOut: 0.3, lean: 0 });
      for (const [limb, pt] of [["handL", "shoulderR"], ["handR", "shoulderL"]]) out.contacts.push({ kind: "hold", t0: r3(tb + 0.32), t1: tFree, by: z.id, limb, on: v.id, point: pt, offset: [0, 0.02, 0.03], hand: "claw", fade: 0.2, fadeOut: 0.5, lean: 0 });
    }
    // he tears free, the hand on the bite; it is shoved back half a step and stays up
    const rc = behind ? "bitten_lurch_neck" : arm ? "bitten_recoil_arm" : "bitten_recoil_neck";
    {
      const vy = yawOf(v, tFree), dz = ROOT_END[rc];
      if (!shifts.has(v.id)) shifts.set(v.id, []);
      shifts.get(v.id).push({ t0: tFree, t1: r3(tFree + ROOT_DUR[rc] * 0.75), d: [Math.sin(vy) * dz, Math.cos(vy) * dz] });
    }
    V.segs.push({ t0: tFree, clip: rc, fade: 0.14 });
    T.segs.push({ t0: r3(tFree - 0.04), clip: "z_stagger_back", fade: 0.24 }, { t0: r3(tFree + 0.9), clip: "z_idle", fade: 0.4 });
    at.set(z.id, vp);
    z.biting = tFree; // (no round / blow of the same line takes the biter before it lets go)
    v.bitten = tFree;
    out.bites++;
    return [v.id, z.id];
  };
  /** a living one turns on screen (turn_fast on its feet, turn_slow when the line says it is slow / sick, turn_wake from the
   *  floor); from then on the generator fights it as one of the dead */
  const turn = (l, text, p, li) => {
    const t = r3(l.a + 0.15);
    const lying = /lie_|floor|down|sit_ground|pinned/.test(p.base || "") || /\b(sits? up|wakes?|on the floor|from the floor|gets? up)\b/i.test(text);
    const clip = lying ? "turn_wake" : /\b(slow|slowly|sick|shiver|shak)/i.test(text) ? "turn_slow" : "turn_fast";
    const dur = { turn_wake: 3.6, turn_slow: 6, turn_fast: 2.6 }[clip];
    dropAfter(p.id, t);
    const T = tr.get(p.id);
    T.upper.push({ t0: t, clip: null, fade: 0.2 });
    T.aim = T.aim.filter((a) => a.t1 < t);
    // (it comes up facing the nearest living one — the lunge at the end of turn_fast goes at its prey, not into a body beside it)
    const me = posL(p.id, t);
    const prey = living.filter((q) => q !== p).sort((a, b) => dist(posL(a.id, t), me) - dist(posL(b.id, t), me))[0];
    let aimAt = prey ? posL(prey.id, t) : null;
    // its prey, close by, startles back out of the lunge's reach as the fit starts, facing it (else turn_fast's lunge goes into
    // a body that stands there doing nothing). Where to: ~1.9 m from it, inside the set, never past it, clear of the others —
    // and toward the open side of the set (+z, where the cameras stand) so the one turning, who comes up facing its prey, shows
    // its face rather than its back
    if (prey && standing(prey)) {
      const pp = aimAt, d0 = dist(me, pp);
      // (when the bitten one staggered back into it before the fit, it makes room right then — not at the fit)
      let tb = r3(t + 0.3);
      for (let tt = Math.max(0, t - 3); tt < t; tt += 0.1) if (dist(posL(p.id, tt), posL(prey.id, tt)) < 0.85) { tb = r3(Math.max(tt + 0.25, t - 2.5)); break; }
      // (its legs are free: no walk / step of its own in that window — `busy` is the upper body, a held aim runs to the end)
      const free = !tr.get(prey.id).segs.some((sg) => sg.t0 < tb + 1.4 && (sg.arrive ?? sg.t0 + 0.6) > tb && sg.clip !== (prey.base || "idle_alert"));
      const inSet = (q) => [...set.zones.values()].some((Z) => q[0] >= Z.x0 + 0.35 && q[0] <= Z.x1 - 0.35 && q[1] >= Z.z0 + 0.35 && q[1] <= Z.z1 - 0.35);
      // (stairs and solid fixtures: neither the spot nor the way there goes through them — floor rectangles [cx, cz, hx, hz])
      const solids = (set.world?.prefabs || []).flatMap((x) => {
        if (x.type === "stairs" && x.from && x.dir) { const ax = Math.abs(x.dir[0]) > Math.abs(x.dir[1]); return [[x.from[0] + x.dir[0] * x.run / 2, x.from[2] + x.dir[1] * x.run / 2, ax ? x.run / 2 : x.width / 2, ax ? x.width / 2 : x.run / 2]]; }
        if (x.type === "kit_item" && x.collider === "solid" && Array.isArray(x.size) && x.pos) return [[x.pos[0], x.pos[2], x.size[0] / 2, x.size[2] / 2]];
        return [];
      });
      const hitsSolid = (a, b) => { for (let k = 0; k <= 12; k++) { const x = a[0] + (b[0] - a[0]) * k / 12, z = a[1] + (b[1] - a[1]) * k / 12; if (solids.some((B) => Math.abs(x - B[0]) <= B[2] + 0.3 && Math.abs(z - B[1]) <= B[3] + 0.3)) return true; } return false; };
      const segGap = (a, b, c) => { const vx = b[0] - a[0], vz = b[1] - a[1], L2 = vx * vx + vz * vz || 1, u = Math.max(0, Math.min(1, ((c[0] - a[0]) * vx + (c[1] - a[1]) * vz) / L2)); return Math.hypot(a[0] + vx * u - c[0], a[1] + vz * u - c[1]); };
      if (d0 < 1.7 && free) {
        const a0 = Math.atan2(pp[0] - me[0], pp[1] - me[1]);
        let best = null;
        for (let k = 0; k < 16; k++) {
          const a = (k / 16) * Math.PI * 2, off = Math.abs(Math.atan2(Math.sin(a - a0), Math.cos(a - a0)));
          if (off > 1.75) continue; // (back and to the side of where it stood, never round behind the one turning)
          const to = [r3(me[0] + Math.sin(a) * 1.9), r3(me[1] + Math.cos(a) * 1.9)];
          if (!inSet(to) || segGap(pp, to, me) < 0.55 || hitsSolid(pp, to)) continue;
          if (people.some((q) => q !== prey && q !== p && !q.behind && dist(q.zombie ? posZ(q, tb) : posL(q.id, tb), to) < 0.7)) continue;
          const score = Math.cos(a) * 1.0 - off * 0.35 - dist(pp, to) * 0.15;
          if (!best || score > best.score) best = { to, score };
        }
        if (best) {
          const to = best.to, arrive = r3(tb + Math.max(0.7, dist(pp, to) / 1.1)), face = r3(yawTo(to, me));
          const P = tr.get(prey.id);
          P.segs.push({ t0: tb, clip: "back_step", to, arrive, strafe: true, yaw: face, fade: 0.2 }, { t0: arrive, clip: prey.base || "idle_alert", yaw: face, fade: 0.3 });
          P.segs.sort((x, y) => x.t0 - y.t0);
          stepUntil.set(prey.id, arrive + 0.15);
          aimAt = to; // (the head snaps up and it lunges at where its prey has got to)
        }
      }
    }
    // (a face to the back wall shows no face: the cameras stand on the open side, +z — it comes up turned toward that side
    //  by up to 75°, still at its prey; a profile reads, a back does not)
    let yaw = aimAt ? yawTo(me, aimAt) : undefined;
    if (yaw != null && Math.cos(yaw) < 0.2) {
      const lim = Math.acos(0.2), sg = Math.sign(Math.sin(yaw)) || 1, abs = Math.abs(Math.atan2(Math.sin(yaw), Math.cos(yaw)));
      yaw = sg * Math.max(lim, abs - (75 * Math.PI) / 180);
    }
    if (yaw != null) yaw = r3(yaw);
    T.segs.push({ t0: t, clip, fade: 0.25, ...(yaw != null ? { yaw } : {}) }, { t0: r3(t + dur), clip: "z_idle", fade: 0.3, ...(yaw != null ? { yaw } : {}) });
    const z = { id: p.id, pos: posL(p.id, t), turned: true, cameAt: r3(t + dur), base: "z_idle" };
    at.set(p.id, z.pos);
    zombies.push(z);
    turnedZ.push(z);
    living.splice(living.indexOf(p), 1);
    const k = armed.indexOf(p);
    if (k >= 0) armed.splice(k, 1);
    out.turns++;
    // (the camera of this line shows its face and its prey: compile-scene.mjs faceFrom reads `out.face`)
    if (yaw != null) out.face.set(li, { id: p.id, yaw, prey: prey.id });
    if (t + dur > l.b + 2) out.notes.push(`${l.id}: ${p.id} turns (${clip}, ${dur} s) — it is up as one of the dead only ${(t + dur - l.b).toFixed(1)} s after its line`);
    return prey ? [p.id, prey.id] : [p.id];
  };
  /** a crawler / one down takes a living one's ankle as it passes (engine: `ankle_grab`, it trips them) */
  const ankle = (l, text) => {
    const v = victimOf(text);
    const z = v && (nearestDead(v, l.a, (x) => x.down === "leg" && !x.behind) || nearestDead(v, l.a));
    if (!v || !z) { out.notes.push(`${l.id}: "${text.slice(0, 50)}" — an ankle grab with no ${v ? "dead one to do it" : "living one named"}`); return null; }
    const d = dist(posZ(z, l.a), posL(v.id, l.a));
    if (d > 1.6) out.notes.push(`${l.id}: ${z.id} takes ${v.id}'s ankle from ${d.toFixed(1)} m — bring them together (layout) or the grab misses`);
    out.contacts.push({ kind: "ankle_grab", by: z.id, on: v.id, from: r3(Math.max(0, l.a - 0.4)) });
    out.grabs++;
    return [v.id, z.id];
  };
  const crowdTargetPt = (cr, t = 0) => {
    if (!cr) return null;
    if (cr.held && cr._doorMark) {
      const m = cr._doorMark;
      const outV = { back: [0, -1], front: [0, 1], left: [-1, 0], right: [1, 0] }[m.wall] || [0, -1];
      return [r3(m.x + outV[0] * 1.05), r3(m.z + outV[1] * 1.05)];
    }
    const b = cr.spawn?.box;
    return b ? [r3((b[0] + b[2]) * 0.5), r3((b[1] + b[3]) * 0.5)] : null;
  };
  const activeZombieCrowds = () => (crowdCtx?.zombieCrowds || []).filter((cr) => (cr._avail ?? 0) > 0);
  const promoteFromCrowd = (cr, need, atT, refPt, behindDoorId = null) => {
    if (!cr || !crowdCtx?.promoteZombie || need <= 0 || (cr._avail ?? 0) <= 0) return [];
    const n = Math.min(need, cr._avail);
    const created = [];
    for (let pi = 0; pi < n; pi++) {
      const z = crowdCtx.promoteZombie({ cr, at: atT, near: refPt, behind: behindDoorId });
      if (z) { created.push(z); cr._avail--; out.crowdPromotes++; }
    }
    return created;
  };
  const releaseCrowdFlood = (cr, tFlood, targetPt) => {
    if (!cr || cr._flooded) return;
    cr._flooded = true;
    const doorId = cr.held || cr._doorId;
    delete cr.held;
    if (doorId) {
      const dp = doorOf(doorId);
      if (dp) {
        dp.crowdBreak = { threshold: Math.min(8, cr.count), hold: 1.5 };
        dp.breakAt = r3(tFlood);
        cr.doorBreak = { [doorId]: { threshold: Math.min(8, cr.count), hold: 1.5, breakAt: r3(tFlood) } };
      }
      cr.targets = [
        { t: 0, door: doorId, pace: "z_chase" },
        { t: r3(tFlood), to: targetPt || { actor: "you" }, pace: "z_chase" },
      ];
    } else if (targetPt) {
      cr.target = targetPt;
    }
  };

  /** a thrown grenade / molotov at the thick of the dead (or the mark the line names): the engine throws (throw_lob), the
   *  blast / the fuel sheet does the rest (fx-expand.js); the dead near the grenade's blast count as killed */
  const throwAt = (l, text, by) => {
    const kind = GRENADE.test(text) ? "grenade" : "molotov";
    const t = r3(l.a + 0.2);
    const up = zombies.filter((z) => !z.down && !z.behind);
    const zCrowds = activeZombieCrowds();
    const mk = findMark(text), ref = markPos(mk);
    let to;
    if (ref) to = ref;
    else if (up.length || zCrowds.length) {
      // the thick of them that is clear of the living (≥ 4 m from every one of them): the body with the most others within
      // 2.5 m, the centre of that knot — none clear: the knot farthest from the living (and a note below)
      const at2 = (z) => posZ(z, t + 1.4);
      const centre = (n) => [n.reduce((s, o) => s + at2(o)[0], 0) / n.length, n.reduce((s, o) => s + at2(o)[1], 0) / n.length];
      const clearOf = (p) => Math.min(...living.map((q) => dist(posL(q.id, t), p)));
      const knots = up.map((z) => { const n = up.filter((o) => dist(at2(o), at2(z)) < 2.5); const c = centre(n); return { count: n.length, c, clear: clearOf(c) }; });
      for (const cr of zCrowds) {
        const c = crowdTargetPt(cr, t + 1.4);
        if (c) knots.push({ count: cr._avail, c, clear: clearOf(c) });
      }
      const ok = knots.filter((k) => k.clear >= 4);
      const best = ok.length ? ok.sort((a, b) => b.count - a.count || b.clear - a.clear)[0] : knots.sort((a, b) => b.clear - a.clear)[0];
      to = best.c;
      if (!ok.length) out.notes.push(`${l.id}: every one of the dead is within 4 m of the living — the ${kind} lands ${best.clear.toFixed(1)} m from them (throw it earlier, or at the door / gap mark)`);
    } else { out.notes.push(`${l.id}: ${by.id} throws a ${kind} but nothing is up to throw it at`); return null; }
    if (dist(posL(by.id, t), to) < 4) out.notes.push(`${l.id}: the ${kind} lands ${dist(posL(by.id, t), to).toFixed(1)} m from ${by.id} — too close to the thrower`);
    to = to.map(r3);
    const fuse = 1.0;
    out.fx.push(kind === "grenade" ? { kind, by: by.id, t, to, fuse } : { kind, by: by.id, t, to, spread: 1.6, dur: 10, flee: true });
    const tB = t + 1.25 + (kind === "grenade" ? fuse : 0);
    const R = kind === "grenade" ? 2.6 : 1.6;
    const caught = up.filter((z) => dist(posZ(z, tB), to) < R);
    let crowdEst = 0;
    for (const cr of zCrowds) {
      const cc = crowdTargetPt(cr, tB);
      if (cc && dist(cc, to) <= R + 2.8) {
        const est = Math.min(cr._avail, kind === "grenade" ? Math.max(3, Math.round(cr._avail * 0.45)) : Math.max(2, Math.round(cr._avail * 0.35)));
        crowdEst += est;
        if (kind === "grenade") { cr._avail = Math.max(0, cr._avail - est); out.kills += est; out.crowdKills += est; }
      }
    }
    if (kind === "grenade") for (const z of caught) z.down = true, killed.push(z.id), out.kills++;
    else for (const z of caught) z.burning = true;
    out.throws++;
    blast = { t: tB, kind, n: caught.length, crowdEst };
    return [by.id, ...caught.map((z) => z.id)];
  };
  let blast = null;
  /** a reload / a dry click: the gun stops firing for the clip's time (no round inside it) */
  const reload = (l, text, by, dry) => {
    const rawCls = gunOf(by);
    const cls = rawCls === "crossbow" ? "pistol" : rawCls;
    if (!rawCls) return null;
    const t = r3(Math.max(l.a + 0.2, (lastShot.get(by.id) ?? -9) + 0.3));
    const ride = riderAt(by.id, t);
    if (rawCls === "crossbow" && ride) {
      const T = tr.get(by.id);
      T.upper.push({ t0: t, clip: "xbow_span_seat", fade: 0.18 }, { t0: r3(t + 1.5), clip: "xbow_aim_seat", fade: 0.22 });
      busy.get(by.id).push([t, t + 1.5]);
      lastShot.set(by.id, t + 1.1);
      out.reloads++;
      return by.id;
    }
    const clip = cls === "pistol" ? (dry ? "pistol_dry_fire" : "pistol_reload") : dry ? "dry_fire" : /shotgun/.test(`${by.hands?.R} ${by.hands?.L}`) ? "reload_shells" : "reload";
    const dur = { pistol_dry_fire: 1.3, pistol_reload: 1.6, dry_fire: 1.5, reload: 2.3, reload_shells: 2.8 }[clip];
    const T = tr.get(by.id);
    T.upper.push({ t0: t, clip, fade: 0.15 }, { t0: r3(t + dur), clip: ride ? null : cls === "pistol" ? "pistol_aim" : null, fade: 0.2 });
    T.aim = T.aim.map((a) => (a.t0 < t && a.t1 > t ? { ...a, t1: r3(Math.max(a.t0 + 0.2, t - 0.05)) } : a)).filter((a) => !(a.t0 >= t && a.t0 < t + dur));
    busy.get(by.id).push([t, t + dur]);
    lastShot.set(by.id, t + dur - (cls === "long" ? 0.75 : 0.5) + 0.1);
    if (!dry) fired.set(by.id, 0);
    out.reloads++;
    return by.id;
  };

  // ---- Wave 6d/6e vehicle combat & dead-at-car helpers ----
  const primaryVeh = vehCtx?.vehicles?.[0] || null;
  const vehRiderFor = (text, t) => {
    const named = namedLiving(text) || (/\b(you|your)\b/i.test(text) ? youP : null);
    if (named && riderAt(named.id, t)) return named;
    return living.find((p) => riderAt(p.id, t)) || null;
  };
  const winOfSeat = (seat) => ({ seat_driver: "fl", seat_front: "fr", seat_rear_l: "rl", seat_rear_r: "rr" }[seat] || "fl");
  const vehRam = (l, text) => {
    if (!primaryVeh) return null;
    const tHit0 = r3(Math.min(l.b - 0.15, l.a + 0.35));
    let shoved = false;
    if (VEH_SHOVE_RE.test(text) && vehCtx?.stalledIds?.length) {
      out.vehRams++;
      shoved = true;
    }
    const hasRamKill = VEH_RAM_RE.test(text) || /\b(crush|dead|one|two|three|them)\b/i.test(text);
    const drv = vehRiderFor(text, tHit0);
    if (shoved && !hasRamKill) return drv ? [drv.id] : [];
    const kc = killCount(text, true) || { n: arrivalCount(text) || 1 };
    const wantN = Math.max(1, kc.n || 1);
    const cands = zombies.filter((z) => !z.down && !z.behind)
      .sort((a, b) => (a.vehAction ? 1 : 0) - (b.vehAction ? 1 : 0))
      .slice(0, wantN);
    const hasCrowdDead = activeZombieCrowds().length > 0;
    if (!cands.length && !hasCrowdDead) {
      if (shoved) return drv ? [drv.id] : [];
      out.notes.push(`${l.id}: vehicle ram line has no standing dead (% CAST)`);
      return null;
    }
    if (!TWO_WHEEL(primaryVeh)) primaryVeh.crush = true;
    const focusIds = [];
    if (drv) focusIds.push(drv.id);
    cands.forEach((z, idx) => {
      const tHit = r3(Math.min(l.b - 0.08, tHit0 + idx * 0.22));
      const vp = vehicleAt(primaryVeh, tHit);
      const fx = Math.sin(vp.yaw), fz = Math.cos(vp.yaw), rx = -fz, rz = fx;
      const lat = (idx - (cands.length - 1) * 0.5) * 0.45;
      const pHit = [r3(vp.x + fx * 0.35 + rx * lat), r3(vp.z + fz * 0.35 + rz * lat)];
      const zt = tr.get(z.id);
      z.pos = pHit;
      if (zt.start) zt.start.pos = pHit;
      if (zt.segs[0]) zt.segs[0] = { t0: 0, clip: "z_idle", yaw: r3(vp.yaw + Math.PI) };
      at.set(z.id, pHit);
      out.contacts.push({ kind: "fall", from: { vehicle: primaryVeh.id }, actor: z.id, crush: true, zone: "torso" });
      z.down = true;
      killed.push(z.id);
      out.kills++;
      out.vehRams++;
      focusIds.push(z.id);
    });
    return focusIds;
  };
  const vehDeadBoard = (l, text) => {
    if (!primaryVeh || TWO_WHEEL(primaryVeh)) return null;
    const t0 = r3(Math.max(0.2, l.a + 0.15));
    const victim = vehRiderFor(text, t0);
    const z = zombies.find((x) => !x.down && !x.behind && !x.vehAction) || zombies.find((x) => !x.down && !x.vehAction);
    if (!z) return null;
    const zt = tr.get(z.id);
    const geo = vehicleGeo(primaryVeh);
    if (DRAG_OUT.test(text) && victim) {
      const rd = riderAt(victim.id, t0);
      const door = winOfSeat(rd?.seat || "seat_driver");
      const dj = `door_${door}`;
      const bp = vehiclePoint(primaryVeh, `board_${door}`, t0);
      if (bp) {
        const zp = [r3(bp.x), r3(bp.z)];
        z.pos = zp;
        if (zt.start) zt.start.pos = zp;
        at.set(z.id, zp);
      }
      if (!primaryVeh.joints?.[dj]) {
        (primaryVeh.joints ||= {})[dj] = [[Math.max(0, t0 - 0.3), 62]];
      }
      zt.board = [...(zt.board || []), { t: t0, vehicle: primaryVeh.id, how: "drag_out", door, who: victim.id, dist: 2.2 }];
      const vt = tr.get(victim.id);
      vt.alight = [...(vt.alight || []), { t: t0, vehicle: primaryVeh.id, how: "dragged", by: z.id }];
      z.vehAction = "drag_out";
      out.vehBoards++;
      return [z.id, victim.id];
    }
    if (BONNET_CLIMB.test(text)) {
      const nosePt = vehiclePoint(primaryVeh, "hood", t0) || vehicleAt(primaryVeh, t0);
      const vp = vehicleAt(primaryVeh, t0);
      const zp = [r3((nosePt.x ?? vp.x) + Math.sin(vp.yaw) * 1.4), r3((nosePt.z ?? vp.z) + Math.cos(vp.yaw) * 1.4)];
      z.pos = zp;
      if (zt.start) zt.start.pos = zp;
      at.set(z.id, zp);
      const tBrake = (vehCtx?.brakeTimes || []).find((bt) => bt >= t0 + 0.8) ?? r3(Math.min(D - 0.6, l.b + 1.8));
      zt.board = [...(zt.board || []), { t: t0, vehicle: primaryVeh.id, how: "bonnet", off: tBrake, getup: false }];
      z.vehAction = "bonnet";
      out.vehBoards++;
      return victim ? [z.id, victim.id] : [z.id];
    }
    if ((SLAP_WINDOW.test(text) || REACH_WINDOW.test(text)) && victim) {
      const rd = riderAt(victim.id, t0);
      const win = /\bpassenger\b/i.test(text) ? "fr" : /\bdriver\b/i.test(text) ? "fl" : winOfSeat(rd?.seat || "seat_driver");
      const W = geo?.glass?.windows?.[`door_${win}`];
      const broken = REACH_WINDOW.test(text) || /\b(broken|shattered|open|no glass)\b/i.test(text) || (W && !W.glass);
      const how = broken ? "reach_in" : "slap";
      const bp = vehiclePoint(primaryVeh, `board_${win}`, t0);
      if (bp) {
        const zp = [r3(bp.x), r3(bp.z)];
        z.pos = zp;
        if (zt.start) zt.start.pos = zp;
        at.set(z.id, zp);
      }
      const t1 = r3(Math.min(D, Math.max(t0 + 2.4, l.b + 1.4)));
      zt.board = [...(zt.board || []), { t: t0, vehicle: primaryVeh.id, how, window: win, t1, at: victim.id, ...(broken && W?.glass ? { broken: true } : {}) }];
      z.vehAction = how;
      // Inside rider leans away & fends unless aiming
      if (rd && !busy.get(victim.id).some(([a, b]) => t0 >= a && t0 <= b)) {
        const rightSide = W ? W.side < 0 : /fr|rr/.test(win);
        tr.get(victim.id).segs.push({ t0, clip: rightSide ? "sit_fend_window_m" : "sit_fend_window", fade: 0.3 });
      }
      out.vehBoards++;
      return [z.id, victim.id];
    }
    return null;
  };

  // a side-step (0.9 / 1.6 m across the line of fire, inside the set, elbow room from the others) that clears the line; the
  // shooter strafes there facing the target before the round (`tm` moves past the step)
  // ---- line-of-fire solver (2026-12-11): a round whose line passes a friend is cleared, in this order — the shooter steps
  // (side-steps up to 3.2 m, or forward on a diagonal), a friend ducks (a head shot over a crouch) or steps aside, the round
  // goes to another dead one the line allows, the round moves inside its clause; only what none of these clears is a note.
  const inSetPt = (p, pad = 0.35) => [...set.zones.values()].some((Z) => p[0] >= Z.x0 + pad && p[0] <= Z.x1 - pad && p[1] >= Z.z0 + pad && p[1] <= Z.z1 - pad);
  const SOLIDS = (set.world?.prefabs || []).flatMap((x) => {
    if (x.type === "stairs" && x.from && x.dir) { const ax = Math.abs(x.dir[0]) > Math.abs(x.dir[1]); return [[x.from[0] + x.dir[0] * x.run / 2, x.from[2] + x.dir[1] * x.run / 2, ax ? x.run / 2 : x.width / 2, ax ? x.width / 2 : x.run / 2]]; }
    if (x.type === "kit_item" && x.collider === "solid" && Array.isArray(x.size) && x.pos) return [[x.pos[0], x.pos[2], x.size[0] / 2, x.size[2] / 2]];
    return [];
  });
  // (compile-scene's solids — desks, counters, beds with their default sizes — when it passes them, else the stairs / kit items)
  const inSolid = (p, pad = 0.3) => (C.insideSolid ? !!C.insideSolid(p, pad) : false) || SOLIDS.some((B) => Math.abs(p[0] - B[0]) <= B[2] + pad && Math.abs(p[1] - B[1]) <= B[3] + pad);
  const pathSolid = (a, b) => { for (let k = 0; k <= 10; k++) if (inSolid([a[0] + (b[0] - a[0]) * k / 10, a[1] + (b[1] - a[1]) * k / 10], 0.25)) return true; return false; };
  // (a friend low on the floor — sitting on it, kneeling, crouched — is under a standing shooter's head-high round)
  const LOW = /^(sit_floor|sit_ground|lie_|kneel|crouch|cover_crouch)/;
  const clipAt = (q, t) => { const s = tr.get(q.id).segs.filter((x) => x.t0 <= t && x.clip).sort((a, b) => a.t0 - b.t0).pop(); return s ? s.clip : q.base || "idle_alert"; };
  const lowAt = (q, t) => LOW.test(clipAt(q, t));
  // the legs of `q` are free in [a, b]: on foot, standing, no move / one-shot of its own in the window
  const legsFree = (q, a, b) => standing(q) && !riderAt(q.id, a) && !(q.bitten != null && q.bitten > a - 2) &&
    !tr.get(q.id).segs.some((s) => s.t0 < b && (s.arrive ?? s.t0 + 0.6) > a && s.clip !== (q.base || "idle_alert"));
  /** the shooter steps: side-steps of 0.9–3.2 m across the line, or 1–2 m forward on a diagonal; inside the set, clear of
   *  solids, elbow room from everyone, ≥ 1.3 m from the dead; the round still fits its line (≤ 0.6 s after it) */
  const stepClear = (by, z, tm, tMax, o, lineOk) => {
    if (!standing(by) || riderAt(by.id, tm)) return false;
    const a = posL(by.id, tm), b = posZ(z, tm), v = [b[0] - a[0], b[1] - a[1]], n = Math.hypot(v[0], v[1]) || 1, fw = [v[0] / n, v[1] / n], perp = [-fw[1], fw[0]];
    const offs = [];
    for (const d of [0.9, 1.6, 2.4, 3.2]) offs.push([0, d], [0, -d]);
    for (const f of [1.0, 1.6]) offs.push([f, f], [f, -f]);
    offs.sort((p, q) => Math.hypot(...p) - Math.hypot(...q));
    // (the legs: free from the end of its last move before the round)
    const freeFrom = tr.get(by.id).segs.filter((s) => s.t0 < tm && Array.isArray(s.to)).reduce((m, s) => Math.max(m, (s.arrive ?? s.t0 + 0.6) + 0.1), 0);
    for (const [f, s] of offs) {
      const to = [r3(a[0] + fw[0] * f + perp[0] * s), r3(a[1] + fw[1] * f + perp[1] * s)], d = Math.hypot(f, s);
      if (!inSetPt(to) || inSolid(to) || pathSolid(a, to)) continue;
      if (f > 0 && dist(to, b) < 2.0) continue;
      const t0 = r3(Math.max(tm - 1.0, freeFrom, 0)), arrive = r3(t0 + Math.max(0.7, d / WALK));
      if (tr.get(by.id).segs.some((sg) => sg.t0 > t0 && sg.t0 < arrive + 0.3 && Array.isArray(sg.to))) continue;
      if (people.some((q) => q !== by && !q.behind && !q.down && dist(q.zombie ? posZ(q, arrive) : posL(q.id, arrive), to) < (q.zombie ? 1.3 : 0.8))) continue;
      const su0 = stepUntil.get(by.id);
      posOverride.set(by.id, to);
      stepUntil.set(by.id, arrive + (d <= 1.7 ? 0.15 : 0.45));
      const p = planT(by, z, tm, tMax, o);
      const ok = p.t <= tMax + 0.6 && lineOk(z, p.t, to);
      posOverride.delete(by.id);
      if (su0 == null) stepUntil.delete(by.id); else stepUntil.set(by.id, su0);
      if (!ok) continue;
      const face = r3(yawTo(to, posZ(z, p.t)));
      // (a short step is a side-step facing the target; a longer one walks there and turns — a 2.4 m strafe slid its feet, E902 s02)
      if (d <= 1.7) tr.get(by.id).segs.push({ t0, clip: "walk", to, arrive, strafe: true, yaw: face, fade: 0.3 }, { t0: arrive, clip: by.base || "idle_alert", yaw: face, fade: 0.3 });
      else tr.get(by.id).segs.push({ t0, clip: "walk", to, arrive, fade: 0.3 }, { t0: arrive, clip: by.base || "idle_alert", yaw: face, fade: 0.35 });
      stepUntil.set(by.id, arrive + (d <= 1.7 ? 0.15 : 0.45));
      out.lof.push(`${by.id} steps ${d.toFixed(1)} m${f > 0 ? " forward" : " aside"} to fire at ${z.id} (${p.t.toFixed(1)} s)`);
      return true;
    }
    return false;
  };
  /** the friends in the way at the moment of the round duck (a head shot, ≥ 1.2 m in front of the muzzle) or step aside
   *  (0.9–1.4 m across the line) — only friends whose legs are free; all of them or none */
  const friendClear = (by, z, tS, blockersAt, lineOk, zone) => {
    const bl = blockersAt(z, tS);
    if (!bl.length || bl.length > 2) return false;
    const plan = [];
    const a = posL(by.id, tS), b = posZ(z, tS), v = [b[0] - a[0], b[1] - a[1]], n = Math.hypot(v[0], v[1]) || 1, perp = [-v[1] / n, v[0] / n];
    for (const { q, along } of bl) {
      // (an armed friend fights in this fight — its own blows / rounds may come in any later clause: it is never the one
      //  that ducks or steps aside; nor one with a contact of its own round the round)
      if (gunOf(q) || meleeItem(q) || !legsFree(q, tS - 1.3, tS + 0.6)) return false;
      if (out.contacts.some((c) => (c.by === q.id || c.on === q.id) && Math.abs((typeof c.t === "number" ? c.t : c.from ?? c.t0 ?? -99) - tS) < 2)) return false;
      if (zone === "head" && along >= 1.2) { plan.push({ q, duck: true }); continue; }
      const qq = posL(q.id, tS);
      let got = null;
      for (const d of [1.0, -1.0, 1.4, -1.4]) {
        const to = [r3(qq[0] + perp[0] * d), r3(qq[1] + perp[1] * d)];
        if (!inSetPt(to) || inSolid(to) || pathSolid(qq, to)) continue;
        if (people.some((o2) => o2 !== q && !o2.behind && !o2.down && dist(o2.zombie ? posZ(o2, tS) : posL(o2.id, tS), to) < (o2.zombie ? 1.1 : 0.75))) continue;
        posOverride.set(q.id, to);
        const ok = !blockersAt(z, tS).some((x) => x.q === q);
        posOverride.delete(q.id);
        if (ok) { got = to; break; }
      }
      if (!got) return false;
      plan.push({ q, to: got });
    }
    // (all clear together?)
    for (const pz of plan) if (pz.to) posOverride.set(pz.q.id, pz.to);
    const lows = new Set(plan.filter((pz) => pz.duck).map((pz) => pz.q.id));
    const ok = lineOk(z, tS, null, lows);
    for (const pz of plan) posOverride.delete(pz.q.id);
    if (!ok) return false;
    for (const pz of plan) {
      const Q = tr.get(pz.q.id), base = pz.q.base || "idle_alert", yaw = r3(yawOf(pz.q, tS - 1.3));
      if (pz.duck) {
        Q.segs.push({ t0: r3(tS - 0.5), clip: "crouch", yaw, fade: 0.25 }, { t0: r3(tS + 0.55), clip: base, yaw, fade: 0.35 });
        stepUntil.set(pz.q.id, tS + 0.9);
        out.lof.push(`${pz.q.id} ducks as ${by.id} fires over at ${z.id} (${tS.toFixed(1)} s)`);
      } else {
        const t0 = r3(tS - 1.2), arrive = r3(tS - 0.35);
        Q.segs.push({ t0, clip: "walk", to: pz.to, arrive, strafe: true, yaw, fade: 0.3 }, { t0: arrive, clip: base, yaw, fade: 0.3 });
        stepUntil.set(pz.q.id, arrive + 0.15);
        out.lof.push(`${pz.q.id} steps aside for ${by.id}'s round at ${z.id} (${tS.toFixed(1)} s)`);
      }
    }
    return true;
  };
  const stepUntil = new Map();
  const markPos = (m) => (m ? (set.marks.has(m.label) ? [set.marks.get(m.label).x, set.marks.get(m.label).z] : m.pos) : null);
  const namedLiving = (text) => {
    const low = text.toLowerCase();
    return living.find((p) => p.id !== "you" && [p.id, p.char?.who, p.char?.name].filter(Boolean).some((n) => new RegExp(`\\b${String(n).toLowerCase().replace(/[^a-z0-9 ]/g, "")}\\b`).test(low)));
  };

  // a line splits at ", and" / ";" where a new living one acts ("You drop two, and Rhona's baton takes the third"); a clause
  // with no living subject stays with the one before it ("You fire, and the man on the booking desk goes still"). Each clause
  // gets its share of the line's time by its place in the text.
  const clausesOf = (line) => {
    const parts = [];
    const re = /,\s*(?:and|but|then|until)\s+|;\s*/gi;
    let last = 0, m;
    while ((m = re.exec(line.text))) { parts.push([last, m.index]); last = m.index + m[0].length; }
    parts.push([last, line.text.length]);
    const out2 = [];
    for (const [s0, s1] of parts) {
      const txt = line.text.slice(s0, s1);
      const sj = subjectOf({ ...line, text: txt }, people);
      const own = sj && !sj.zombie || living.some((p) => new RegExp(`^\\s*${p.id}['’]s\\b`, "i").test(txt));
      if (out2.length && !own) { const c = out2[out2.length - 1]; c.text = line.text.slice(c.s0, s1); c.s1 = s1; continue; }
      out2.push({ s0, s1, text: txt });
    }
    const n = line.text.length || 1;
    return out2.map((c) => ({ ...line, text: c.text, a: line.a + (line.b - line.a) * (c.s0 / n), b: line.a + (line.b - line.a) * (c.s1 / n) }));
  };

  const CL = [];
  for (let i = f.i0; i <= f.i1; i++) if (!L[i].dialogue) for (const c of clausesOf(L[i])) CL.push({ i, c });
  const hits = (txt) => !!(GUN.test(txt) || MELEE.test(txt) || killCount(txt, false));
  // when the narration next strikes after clause ci (its clause start + the aim), or null
  const nextHit = (ci) => { for (let j = ci + 1; j < CL.length; j++) if (hits(CL[j].c.text)) return CL[j].c.a + 0.55; return null; };

  for (let i = f.i0; i <= f.i1; i++) {
    if (L[i].dialogue) continue;
    const focus = new Set();
    for (const { c: l } of CL.filter((x) => x.i === i)) {
    const ci = CL.findIndex((x) => x.c === l);
    const text = l.text;
    curText = text;
    const cleanForSubj = text.replace(/^(?:behind|past|beside|over)\s+(?:your|his|her|\w+['’]s)\s+(?:shoulder|ear|back|head),?\s*/i, "");
    const namedAct = namedLiving(cleanForSubj);
    const subj = namedAct && /\b(?:fires?|shoots?|levels?|swings?|strikes?|drops?)\b/i.test(cleanForSubj) ? namedAct : subjectOf({ ...l, text: cleanForSubj }, people);
    const poss = living.find((p) => new RegExp(`\\b${p.id}['’]s\\b`, "i").test(text));
    const isMelee = MELEE.test(text) && !/\b(?:fires?|shoots?|bolts?)\b/i.test(text);
    // who acts: the subject, a possessive ("Rhona's baton"), else every armed living one (a line with no subject)
    let actors = [poss, subj, namedAct].filter((p, idx, arr) => p && !p.zombie && arr.indexOf(p) === idx && (gunOf(p) || meleeItem(p)));
    if (!actors.length) actors = subj && !subj.zombie ? [subj] : armed.length ? armed : living.filter((p) => p.id === "you");

    // 1. arrivals (including crowd > 12 handoffs & doorway flood integration)
    const nA = arrivalQuota(arrivalCount(text),killCount(L[i].text,false),out.arrivals,text);
    if (nA) {
      const fromWhom = namedLiving(text.replace(/^.*?\bfrom\b/i, "")) && /\bfrom\b/i.test(text) ? namedLiving(text.replace(/^.*?\bfrom\b/i, "")) : null;
      const mk = findMark(text);
      const throughDoor = /through|door|cell|swings? out|gap|threshold/i.test(text);
      const floodCue = /\b(pours?|floods?|swarms?|surges?|spills?)\b/i.test(text);
      const target = /\b(you|your)\b/i.test(text) || !living.length ? living.find((p) => p.id === "you") : namedLiving(text) || living.find((p) => p.id === "you");
      const ref = fromWhom ? posL(fromWhom.id, l.a) : markPos(mk) || posL(target.id, l.a);
      let pool = zombies.filter((z) => !z.down && !charge.has(z.id))
        .sort((a, b) => (throughDoor ? (!!b.behind - !!a.behind) : (!!a.behind - !!b.behind)) || dist(posZ(a, l.a), ref) - dist(posZ(b, l.a), ref));
      if (pool.length < nA && activeZombieCrowds().length) {
        const need = nA - pool.length;
        const cr = activeZombieCrowds().find((c) => !mk || !c._doorId || c._doorId === mk.label) || activeZombieCrowds()[0];
        const doorId = cr.held || cr._doorId || null;
        const refDoor = cr._doorMark ? [cr._doorMark.x, cr._doorMark.z] : ref;
        const cap = floodCue || nA > 16 ? 6 : 12;
        const extra = promoteFromCrowd(cr, Math.min(need, cap), r3(Math.max(0.05, l.a - 0.05)), refDoor, doorId);
        pool = [...pool, ...extra];
        if ((floodCue || nA > pool.length) && cr._avail > 0) {
          releaseCrowdFlood(cr, Math.max(0.1, l.a), posL(target.id, l.a));
        }
      }
      const lunge = /\blunges?\b/i.test(text);
      let k = 0;
      // a clause that only brings them in: they arrive as the next blow / round comes (kills in the same clause: at once)
      const nh = GUN.test(text) || MELEE.test(text) || killCount(text, false) ? null : nextHit(ci);
      const want = nh != null ? { arrive: nh + 0.35, latest: Math.max(l.a + 0.1, L[i].b - 0.3) } : null;
      // "at you" / a name = that one; else each goes for the living one nearest it (they do not all pile onto one body)
      const explicit = /\b(you|your)\b/i.test(text) || namedLiving(text);
      const nearestLiving = (z) => living.filter((p) => !/sit_|pin_hold|kneel/.test(p.base || "")).sort((a, b) => dist(posL(a.id, l.a), posZ(z, l.a)) - dist(posL(b.id, l.a), posZ(z, l.a)))[0] || target;
      const picked = pool.slice(0, nA), byT = new Map();
      for (const z of picked) { const tg = explicit ? target : nearestLiving(z); if (!byT.has(tg)) byT.set(tg, []); byT.get(tg).push(z); }
      for (const [tg, zs] of byT) zs.forEach((z, kk) => { if (sendIn(z, tg, l.a + 0.1, kk, zs.length, lunge, want)) { if ((z.cameAt ?? 0) <= L[i].b) focus.add(z.id); focus.add(tg.id); k++; } });
      const crowdCovered = floodCue && activeZombieCrowds().length > 0;
      if (k < nA && !crowdCovered) out.notes.push(`${l.id}: "${text.slice(0, 50)}" asks for ${nA} arriving, ${k} could come (% CAST / doors)`);
    }

    // 1b. fight v2a: bites, turning on screen, ankle grabs, thrown grenades / molotovs, reloads / dry clicks
    if (BITE.test(text) && !/\bbites? (?:down|back|(?:her|his|my|your) (?:lip|tongue))\b/i.test(text)) (bite(l, text) || []).forEach((x) => focus.add(x));
    {
      const tp = [subj, namedLiving(text)].find((p) => p && !p.zombie && p.id !== "you" && living.includes(p));
      const sign = TURN_VERB.test(text) || TURN_SIGN.test(text);
      if (tp && sign && (tp.bitten != null || isTurning(tp.state) || /\b(grey|milky|dead|infected|bitten|wrong)\b/i.test(text))) turn(l, text, tp, i).forEach((x) => focus.add(x));
    }
    if (ANKLE.test(text) && /\b(grabs?|catch(?:es)?|closes?|hand|fingers|claws?|seizes?|snatch(?:es)?|takes?|has)\b/i.test(text)) (ankle(l, text) || []).forEach((x) => focus.add(x));
    const thrower = [poss, subj].find((p) => p && !p.zombie && living.includes(p)) || youP;
    if (THROW.test(text) && (GRENADE.test(text) || MOLOTOV.test(text)) && thrower) (throwAt(l, text, thrower) || []).forEach((x) => focus.add(x));
    const gunner = [poss, subj, ...actors].find((p) => p && !p.zombie && gunOf(p));
    if (gunner && DRY.test(text)) [reload(l, text, gunner, true)].forEach((x) => x && focus.add(x));
    if (gunner && RELOAD.test(text)) [reload(l, text, gunner, false)].forEach((x) => x && focus.add(x));

    // 1c. Wave 6d/6e: vehicle ramming, plow_shove, window slap / reach_in, bonnet climb, collar drag_out
    let vehHandled = false;
    if (primaryVeh && (SLAP_WINDOW.test(text) || REACH_WINDOW.test(text) || BONNET_CLIMB.test(text) || DRAG_OUT.test(text))) {
      const vb = vehDeadBoard(l, text);
      if (vb) { vb.forEach((x) => focus.add(x)); vehHandled = true; }
    }
    if (primaryVeh && (VEH_RAM_RE.test(text) || VEH_SHOVE_RE.test(text)) && !GUN.test(text) && !isMelee) {
      const vr = vehRam(l, text);
      if (vr) { vr.forEach((x) => focus.add(x)); vehHandled = true; }
    }

    // 2. kills (a line about the blast / the fire just after a throw counts the blast's dead — it fires no rounds)
    const blastLine = !!blast && l.a <= blast.t + 3 && !isMelee && (BLAST_WORDS.test(text) || THROW.test(text));
    const gunLine = GUN.test(text) && !isMelee && !blastLine;
    const kc = vehHandled ? null : killCount(text, gunLine || isMelee);
    let want = kc ? (kc.summary ? Math.max(0, kc.n - killed.length) : kc.n) : 0;
    if (blastLine && kc && !kc.implied) {
      const totalCaught = blast.n + (blast.crowdEst || 0);
      if (blast.kind === "grenade" && kc.n !== totalCaught && !kc.summary) out.notes.push(`${l.id}: the line has ${kc.n} down, the grenade's blast catches ${totalCaught} — move the throw (\`fx\` to) or the dead`);
      if (blast.kind === "molotov") out.notes.push(`${l.id}: ${totalCaught} of the dead are in the fire, the line has ${kc.n} down — check they go down (burning dead flee, they are not killed by the engine)`);
      want = 0;
      blast = null;
    }
    const pb = POINT_BLANK.test(text);
    const zone = zoneOf(text);
    const mk = findMark(text);
    let ai = 0;
    const tMin0 = l.a + 0.55;
    const tNext = new Map(actors.map((p) => [p.id, tMin0]));
    for (let k = 0; k < want; k++) {
      // the most pressing body still up: one that charges (soonest there), then the nearest — at the mark the line names
      const by = actors[ai++ % actors.length];
      if (!by) break;
      const tm = tNext.get(by.id), bp = posL(by.id, tm);
      let cands = zombies.filter((z) => !z.down && !z.behind && !(z.biting > tm));
      if (!cands.length) {
        // nothing in sight: one from behind a door comes through for it ("one drops on the threshold")
        const behind = zombies.filter((z) => !z.down && z.behind).sort((a, b) => dist(posZ(a, l.a), bp) - dist(posZ(b, l.a), bp));
        if (behind.length && (kc && !kc.implied)) { const z = behind[0]; if (sendIn(z, living.find((p) => p.id === "you") || by, l.a + 0.1)) cands = [z]; }
      }
      if (!cands.length) {
        // Crowd kills (> 12 bodies): fire into the crowd & record scene.crowdKills[]
        const cr = activeZombieCrowds().find((c) => !c.held || doorOpen(doorOf(c.held)) || /\b(crush|gap|door|crowd|horde|pack|mass|swarm|threshold)\b/i.test(text));
        if (cr && gunOf(by) && crowdCtx?.crowdKills) {
          const rem = Math.min(want - k, cr._avail);
          const aimPt = markPos(mk) || crowdTargetPt(cr, tm);
          if (aimPt && rem > 0) {
            const rawCls = gunOf(by), cls = rawCls === "crossbow" ? "pistol" : rawCls;
            const lv = C.levels?.get(by.id), lim = lv ? limitFor(lv.gun || lv.level, cls) : null;
            const spacing = Math.max(cls === "long" ? 0.75 : 0.5, lim?.gap ?? 0);
            const shotsN = Math.min(rem, 4);
            let tLast = r3(Math.max(tm, (lastShot.get(by.id) ?? -9) + spacing));
            for (let si = 0; si < shotsN; si++) {
              const tS = r3(tLast + si * spacing);
              out.shots.push({ t: tS, actor: by.id, crowdId: cr.id, zone, target: [r3(aimPt[0]), AIM_Y[zone], r3(aimPt[1])] });
              crowdCtx.crowdKills.push({
                t: r3(tS + .04), shotT: tS, actor: by.id, zone, at: aimPt.map(r3),
                r: rem > 3 ? 3.2 : 1.8, count: si === shotsN - 1 ? rem - si : 1,
                fall: zone === "leg" ? "crumple" : "back", from: bp.map(r3), crowdId: cr.id,
              });
              lastShot.set(by.id, tS);
              out.rounds++;
            }
            const aims = tr.get(by.id).aim, prevAim = aims[aims.length - 1];
            if (prevAim && prevAim.t1 > tLast - 0.45) prevAim.t1 = r3(Math.max(prevAim.t0 + 0.2, tLast - 0.45));
            aims.push({ t0: r3(tLast - 0.45), t1: r3(tLast + (shotsN - 1) * spacing + 0.35), target: [r3(aimPt[0]), AIM_Y[zone], r3(aimPt[1])], fade: 0.25, fadeOut: 0.15 });
            if (cls === "pistol" && !riderAt(by.id, tLast) && !busy.get(by.id).some(([a, b]) => tLast >= a && tLast <= b)) {
              tr.get(by.id).upper.push({ t0: r3(tLast - 0.5), clip: "pistol_aim", fade: 0.15 });
              busy.get(by.id).push([tLast - 0.5, D]);
            }
            cr._avail -= rem;
            out.kills += rem;
            out.crowdKills += rem;
            focus.add(by.id);
            break;
          }
        }
        if (gunOf(by) && k === 0) {
          // fire at the door they push on (no kill)
          const wait = zombies.find((z) => !z.down && z.behind);
          const m = (wait && set.marks.get(wait.behind)) || [...set.marks.values()].find((x) => /double_door|door|shutter/.test(x.kind));
          if (m) { const t = r3(Math.max(tm, (lastShot.get(by.id) ?? -9) + 0.5)); out.shots.push({ t, actor: by.id, target: [m.x, 1.2, m.z] }); lastShot.set(by.id, t); out.rounds++; focus.add(by.id); }
        }
        break;
      }
      const ref = markPos(mk);
      cands.sort((a, b) => {
        const ca = charge.get(a.id), cb = charge.get(b.id);
        if (ref && !ca && !cb) return dist(posZ(a, tm), ref) - dist(posZ(b, tm), ref);
        if (!!cb - !!ca) return !!cb - !!ca;
        if (ca && cb) return ca.arrive - cb.arrive;
        return dist(posZ(a, tm), bp) - dist(posZ(b, tm), bp);
      });
      const past = /\bpast\b/i.test(text);
      // friends in the line of fire of `by` at `zz` at time t: { q, along } (a friend low on the floor is under a head-high
      // round; 0.6 m clear of a friend in front of the muzzle — within 1.5 m the gun would touch a head; 0.45 m further on; one
      // beside or behind the muzzle, shoulder to shoulder, is not in the way; "past your ear": the line lets the round go close
      // by a friend further off — never one at the shooter's own muzzle)
      const blockersAt = (zz, t, from = null, lows = null) => {
        const a = from || posL(by.id, t), b = posZ(zz, t), vx = b[0] - a[0], vz = b[1] - a[1], L2 = vx * vx + vz * vz || 1;
        const res = [];
        for (const q of living) {
          if (q === by) continue;
          if (zone === "head" && (lowAt(q, t) || lows?.has(q.id))) continue;
          const qq = posL(q.id, t), u = ((qq[0] - a[0]) * vx + (qq[1] - a[1]) * vz) / L2, along = u * Math.sqrt(L2);
          if (past && along >= 1.5) continue;
          if (u <= 0 || u >= 1 || along < 0.35 || Math.hypot(a[0] + vx * u - qq[0], a[1] + vz * u - qq[1]) > (along < 1.5 ? 0.6 : 0.45)) continue;
          res.push({ q, along });
        }
        return res;
      };
      const lineOk = (zz, t, from = null, lows = null) => !gunOf(by) || isMelee || !blockersAt(zz, t, from, lows).length;
      const po = { pointBlank: pb && k === 0, zone, l0: l.a };
      let z = null, at0 = null;
      if (!gunOf(by) || isMelee) z = cands[0];
      else {
        // (the most pressing body first; another one only if the line names no spot, or one at the spot it names)
        const allowed = cands.filter((c, ci2) => ci2 === 0 || !ref || dist(posZ(c, tm), ref) <= 2.5);
        const tryAs = (zz) => {
          const p = planT(by, zz, tm, l.b, po);
          if (lineOk(zz, p.t)) return true;
          if (stepClear(by, zz, tm, l.b, po, lineOk)) return true;
          return friendClear(by, zz, p.t, blockersAt, lineOk, zone);
        };
        // 1–2. the shooter steps / a friend ducks or steps aside, for the body the line means
        if (tryAs(cands[0])) z = cands[0];
        // 3. another dead one the line allows
        if (!z) for (const zz of allowed.slice(1)) if (tryAs(zz)) { z = zz; out.lof.push(`${by.id} takes ${zz.id} instead of ${cands[0].id} (no clear line at ${cands[0].id})`); break; }
        // 4. the round moves inside its clause to a moment the line is clear (bodies and friends move)
        if (!z) for (const zz of allowed) {
          const p = planT(by, zz, tm, l.b, po);
          for (let tt = p.tBase; tt <= Math.min(l.b + 0.4, p.latest); tt += 0.1) {
            if (!lineOk(zz, tt)) continue;
            z = zz; at0 = r3(tt);
            out.lof.push(`${by.id}'s round at ${zz.id} waits for a clear line (${p.t.toFixed(1)} → ${tt.toFixed(1)} s)`);
            break;
          }
          if (z) break;
        }
        if (!z) {
          z = cands[0];
          const bl = blockersAt(z, planT(by, z, tm, l.b, po).t);
          out.notes.push(`${l.id}: ${by.id} fires at ${z.id} past ${bl.map((x) => x.q.id).join(" / ") || "a friend"} (no step, duck, other target or moment clears the line — ${bl.some((x) => !standing(x.q)) ? "the friend is held in place" : "the set is too tight"}) — move one of them`);
        }
      }
      const t = isMelee && meleeItem(by) ? strike(by, z, tm) : gunOf(by) ? shoot(by, z, tm, l.b, { ...po, ...(at0 != null ? { at: at0 } : {}) }) : strike(by, z, tm);
      tNext.set(by.id, t + 0.05);
      focus.add(by.id).add(z.id);
    }
    if (!focus.size && subj) focus.add(subj.id);
    }
    // every dead body on the move during the line is in the picture
    const l = L[i];
    for (const [id, c] of charge) if (c.t0 < l.b && c.arrive > l.a - 0.3 && !killed.includes(id) && (zombies.find((z) => z.id === id).cameAt ?? 0) <= l.b) { focus.add(id); focus.add(c.target); }
    // a dead body still behind its door is off the set: never frame it
    for (const id of [...focus]) { const z = zombies.find((x) => x.id === id); if (z && z.behind) focus.delete(id); }
    if (focus.size) out.focus.set(i, [...focus]);
  }
  // after the fight the guns come down (pistol_low on foot), nothing is left aimed at the air
  for (const p of armed) if (gunOf(p) === "pistol" && lastShot.has(p.id) && !riderAt(p.id, Math.max(f.t1, lastShot.get(p.id) + 0.6))) tr.get(p.id).upper.push({ t0: r3(Math.min(D, Math.max(f.t1, lastShot.get(p.id) + 0.6) + 0.2)), clip: "pistol_low", fade: 0.4 });
  // ---- pressure (2026-12-11, owner: the dead never wait to be hit, never stand through a fight): one of the dead that no
  // line sends in or kills keeps coming at the living — on a road, it comes out of the shoulder ahead of the moving vehicle,
  // lunges at it as it passes and chases after it (falling behind, or pounding on it where it stops); on foot it closes in
  // on the nearest living one in a slow spiral (circling for an opening, never straight onto a fighter it cannot reach) at
  // a zombie's paces (wander 20 % · limp 72 % · chase 160 %, never a run) and is still coming, ~2.3 m off, when the stage
  // (or the next fight, whose lines may bring it in) begins. The dead the script holds (cuffed, tied …) are left alone.
  const nextT0 = Math.min(D, C.nextT0 ?? D);
  const ZW = WALK * 0.2, ZL = WALK * 0.72;
  const held = (z) => /\b(cuffed|handcuffed|zip[- ]?tied|tied|chained|shackled|strapped|restrained)\b/i.test(`${z.state || ""} ${z.note || ""}`) && !/\b(break(s|ing)?|broke|snap(s|ping)?|slip(s|ping)?|tear(s|ing)?|free)\b/i.test(`${z.state || ""} ${z.note || ""}`);
  const gaitFor = (v) => (v > ZL * 1.15 ? "z_chase" : v > ZW * 1.6 ? "z_limp" : "z_wander");
  const lastBusy = (id) => tr.get(id).segs.reduce((m, s) => Math.max(m, s.arrive ?? s.t0), 0);
  /** on a road: the vehicle the living ride is moving in the fight — out of the shoulder ahead, a lunge as it passes, the chase */
  const pressRoad = (z, k, n, tB) => {
    const moving = [];
    for (let t = f.t0; t <= Math.min(f.t1, tB - 1); t += 0.25) for (const q of living) { const rd = riderAt(q.id, t); if (rd && Math.abs(rd.vp.vel || 0) > 2) { moving.push({ t, q, rd }); break; } }
    if (!moving.length) return false;
    const pk = moving[Math.min(moving.length - 1, Math.floor(((k + 0.5) / n) * moving.length))];
    const { rd } = pk, tk = r3(pk.t), vs = rd.vs, sp = Math.abs(rd.vp.vel);
    const frame = (t) => { const v = vehicleAt(vs, Math.max(0, Math.min(D, t))); const fx = Math.sin(v.yaw), fz = Math.cos(v.yaw); return { p: [v.x, v.z], fw: [fx, fz], rt: [-fz, fx], vel: v.vel || 0 }; };
    const geo = rd.geo || {}, halfW = (geo.width ?? geo.size?.[0] ?? (rd.isBike ? 0.8 : 2.1)) / 2, halfL = (geo.length ?? geo.size?.[2] ?? (rd.isBike ? 2.1 : 4.6)) / 2;
    const side = k % 2 ? 1 : -1, lat = halfW + 1.4 + (Math.floor(k / 2) % 3) * 0.45;
    const off = (F, d, s2 = lat) => [r3(F.p[0] + F.rt[0] * side * s2 + F.fw[0] * d), r3(F.p[1] + F.rt[1] * side * s2 + F.fw[1] * d)];
    const Fk = frame(tk), M = off(Fk, 0);
    // where it comes from: the road the vehicle will reach ~7 m on, out on its shoulder
    const ahead = (d) => { const ta = tk + d / Math.max(2, sp); return ta <= D ? frame(ta) : { ...Fk, p: [Fk.p[0] + Fk.fw[0] * d, Fk.p[1] + Fk.fw[1] * d] }; };
    const S = off(ahead(7), 0, lat + 1.4);
    const tS = r3(Math.max(0.2, tk - dist(S, M) / ZS));
    const t0 = 0; // (it is out on the road from the start of the stage, drifting toward the traffic lane)
    const lenW = Math.min(14, ZW * Math.max(0, tS - t0));
    const S0 = off(ahead(7 + lenW), 0, lat + 2.0);
    if (dist(S0, posL(pk.q.id, 0)) < 6) return false;
    z.pos = S0;
    z.yaw = r3(yawTo(S0, S));
    at.set(z.id, S0);
    const T = tr.get(z.id);
    T.segs = [];
    // (its drift ends as the vehicle comes: the head comes up for half a second — the sound stirs it — and it goes from a stand
    //  (wander → chase blended on the move skidded its feet, 46–83 mm a frame); it swipes at the vehicle as it goes by — the
    //  one-shot carries the turn, a 170° turn inside a running chase slid the feet)
    const tSw = r3(tk - 0.35);
    if (tS - 0.45 - t0 > 0.6) T.segs.push({ t0, clip: "z_wander", to: S, arrive: r3(tS - 0.45), fade: 0.3 }, { t0: r3(tS - 0.45), clip: "z_idle", yaw: r3(yawTo(S, M)), fade: 0.3 });
    T.segs.push({ t0: tS, clip: "z_chase", to: M, arrive: tSw, fade: 0.2 }, { t0: tSw, clip: "z_claw_swipe", yaw: r3(Math.atan2(-Fk.rt[0] * side, -Fk.rt[1] * side)), fade: 0.15 });
    // after it: to the back of where the vehicle is at the end — there before the end = it pounds on the stopped vehicle
    const Fb = frame(tB), G = [r3(Fb.p[0] - Fb.fw[0] * (halfL + 1.0) + Fb.rt[0] * side * (halfW + 0.5)), r3(Fb.p[1] - Fb.fw[1] * (halfL + 1.0) + Fb.rt[1] * side * (halfW + 0.5))];
    const tC = r3(tk + 0.45), dd = dist(M, G), tArr = r3(tC + Math.max(0.6, dd / ZS));
    let how;
    if (tArr <= tB - 0.4 && Math.abs(Fb.vel) < 0.5) {
      T.segs.push({ t0: tC, clip: "z_chase", to: G, arrive: tArr, fade: 0.3 }, { t0: tArr, clip: "z_bang", yaw: r3(yawTo(G, Fb.p)), fade: 0.3 });
      at.set(z.id, G);
      how = `pounds on the stopped vehicle from ${tArr.toFixed(1)} s`;
    } else {
      const k2 = Math.min(1, ((tB - tC) * ZS) / Math.max(0.01, dd)), Gc = [r3(M[0] + (G[0] - M[0]) * k2), r3(M[1] + (G[1] - M[1]) * k2)];
      T.segs.push({ t0: tC, clip: "z_chase", to: Gc, arrive: r3(Math.max(tC + 0.6, tB)), through: true, fade: 0.3 });
      at.set(z.id, Gc);
      how = "falls behind, still chasing at the end";
    }
    z.pressed = { t0: tS, t1: tB };
    out.pressure.push(`${z.id}: out of the ${side > 0 ? "right" : "left"} shoulder at ${tS.toFixed(1)} s, swipes at the passing ${vs.model?.id || vs.model || vs.id} at ${tk.toFixed(1)} s, chases it — ${how}`);
    return true;
  };
  /** on foot: a slow spiral in on the nearest living one, still coming at the end */
  const pressFoot = (z, k, tA, tB) => {
    const foe = (t, p) => living.filter((q) => !riderAt(q.id, t)).sort((a, b) => dist(posL(a.id, t), p) - dist(posL(b.id, t), p))[0] || null;
    const p0 = posZ(z, tA), tg = foe(tA, p0);
    if (!tg || tB - tA < 1.2) return false;
    const c0 = posL(tg.id, tA), r0 = dist(p0, c0), Rend = Math.min(r0, 2.3);
    const span = tB - tA, need = ZW * span, straight = Math.max(0, r0 - Rend), rm = Math.max(1.2, (r0 + Rend) / 2);
    // the turn round its prey that makes the way about as long as a wander would go (half a circle at most)
    const theta = straight >= need ? 0 : Math.min(Math.PI, Math.sqrt(need * need - straight * straight) / rm);
    const a0 = Math.atan2(p0[0] - c0[0], p0[1] - c0[1]);
    const N = Math.max(1, Math.ceil(span / 2.2));
    const pathFor = (sg) => {
      const pts = [];
      for (let i = 1; i <= N; i++) {
        const u = i / N, ti = tA + span * u, ci = posL(tg.id, ti), r = r0 + (Rend - r0) * u, a = a0 + sg * theta * u;
        let pt = [r3(ci[0] + Math.sin(a) * r), r3(ci[1] + Math.cos(a) * r)];
        if (!inSetPt(pt, 0.4) || inSolid(pt, 0.25)) return null;
        // (never onto another living one, never into the body of one of the dead on its feet)
        if (living.some((q) => q !== tg && dist(posL(q.id, ti), pt) < 1.0)) return null;
        pts.push({ t: r3(ti), pt });
      }
      return pts;
    };
    const k0 = k % 2 ? -1 : 1;
    let path = pathFor(k0) || pathFor(-k0);
    if (!path) {
      // no room to circle: straight in, slowly (it still ends ~2.3 m off)
      const ci = posL(tg.id, tB), d = dist(p0, ci), to = d > Rend ? [r3(ci[0] + (p0[0] - ci[0]) * Rend / d), r3(ci[1] + (p0[1] - ci[1]) * Rend / d)] : p0;
      if (!inSetPt(to, 0.4) || inSolid(to, 0.25) || pathSolid(p0, to)) return false;
      path = [{ t: r3(tB), pt: to }];
    }
    const T = tr.get(z.id);
    let prev = p0, tPrev = r3(tA);
    T.segs = T.segs.filter((s) => s.t0 < tA - 1e-6);
    for (const { t, pt } of path) {
      const len = dist(prev, pt);
      if (len > 0.05) T.segs.push({ t0: tPrev, clip: gaitFor(len / Math.max(0.3, t - tPrev)), to: pt, arrive: t, through: true, fade: 0.3 });
      prev = pt; tPrev = t;
    }
    if (!T.segs.some((s) => s.t0 >= tA - 1e-6)) return false;
    at.set(z.id, prev);
    z.pressed = { t0: tA, t1: tB };
    out.pressure.push(`${z.id}: closes in on ${tg.id} from ${dist(p0, c0).toFixed(1)} m in a ${(theta * 180 / Math.PI).toFixed(0)}° spiral, ${tA.toFixed(1)}–${tB.toFixed(1)} s, still coming ${Rend.toFixed(1)} m off at the end`);
    return true;
  };
  for (const z of zombies) {
    const c=charge.get(z.id);
    if (!c || z.down || z.biting || held(z) || z.vehAction || z.turned) continue;
    const end=resumeSearch({motion:tr.get(z.id),charge:c,until:nextT0,
      people:living.map(p=>p.id),position:(id,t)=>riderAt(id,t)?null:posL(id,t),
      clear:(a,b)=>inSetPt(b,.25) && !pathSolid(a,b)});
    if (end) at.set(z.id,end);
  }
  const loose = zombies.filter((z) => !z.down && !z.behind && !z.turned && !z.vehAction && !held(z) && !/z_reach_through|z_pinned/.test(z.base || "") &&
    !charge.has(z.id) && !z.biting && !(z.pressed && z.pressed.t1 >= nextT0));
  loose.forEach((z, k) => {
    const tA = r3(Math.max(f.t0, z.cameAt ?? 0, z.pressed?.t1 ?? 0, lastBusy(z.id) > f.t0 ? lastBusy(z.id) : 0));
    const onRoad = living.some((q) => riderAt(q.id, f.t0) || riderAt(q.id, f.t1));
    const ok = (onRoad && !z.pressed && pressRoad(z, k, loose.length, nextT0)) || pressFoot(z, k, tA, nextT0);
    if (!ok) out.notes.push(`${z.id} stands through the fight (no line sends it in or kills it, and no room to keep it coming — hold it off frame / behind a door, or give it a line)`);
  });
  // (the turned leave the dead list again: the scene's cast keeps them as the living figure that turns — engine/turn.js)
  for (const z of turnedZ) zombies.splice(zombies.indexOf(z), 1);
  out.turned = turnedZ.map((z) => z.id);
  return out;
}
