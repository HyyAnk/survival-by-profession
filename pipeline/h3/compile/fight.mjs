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
// Summary lines ("Five shots, five down") only kill what is still missing. What it could not place goes to `notes`
// (→ the todo + gaps): the agent / owner reads them; nothing here blocks.

const NUM = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, dozen: 12, twenty: 20 };
const NW = `(\\d+|${Object.keys(NUM).join("|")})`;
const num = (w) => (w == null ? null : /^\d+$/.test(w) ? Number(w) : NUM[w.toLowerCase()] ?? null);

const ARRIVE = /\b(lunges?|comes? at|charges?|comes? through|come through|swings? out|rush(es)?|pours?|make[s]? it|bursts? (in|through)|stumbles? out)\b/i;
const GUN = /\b(fires?|firing|shoots?|shot|shots|drops?|goes still|puts? .{0,30}\binto\b|takes? .{0,20}\bdown)\b/i;
const MELEE = /\b(baton|bat|axe|machete|crowbar|pipe|knife|hammer|sledge)\b|\b(strikes?|clubs?|kicks?|punch(es)?|stabs?|swings? at)\b/i;
const POINT_BLANK = /\b(hand['’]s width|point[- ]blank|at your (face|throat|neck)|teeth|in your face|on top of you)\b/i;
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
const zoneOf = (text) => (ZONE_AT("legs?|knees?|kneecaps?|shins?|thighs?|ankles?").test(text) ? "leg" : ZONE_AT("chest|body|gut|belly|shoulders?|ribs").test(text) ? "torso" : "head");
const AIM_Y = { head: 1.36, torso: 1.05, leg: 0.45 };

export function generateFight(C, f) {
  const { L, people, zombies, at, tr, busy, set, D, subjectOf, findMark, gap, stage, dist, yawTo, r3, WALK, doorGap } = C;
  const ZS = WALK * 1.6; // the dead chase at 160 % of a walk, never a run (owner pace scale 2026-12-09)
  const out = { shots: [], contacts: [], focus: new Map(), notes: [], kills: 0, blows: 0, rounds: 0, arrivals: 0 };
  const living = people.filter((p) => !p.zombie);
  const gunOf = (p) => {
    const s = `${p.hands?.R || ""} ${p.hands?.L || ""} ${p.hands?.holster || ""}`;
    return /shotgun|carbine|rifle|smg/.test(s) ? "long" : /pistol|revolver/.test(s) ? "pistol" : null;
  };
  const meleeItem = (p) => [p.hands?.R, p.hands?.L].find((x) => x && /baton|bat\b|^bat$|axe|machete|crowbar|pipe|knife|hammer|sledge/.test(x)) || null;
  const armed = living.filter((p) => gunOf(p) || meleeItem(p));
  // where a living one stands at t (its walks so far — `at` only holds where it ends up after every line)
  const posOverride = new Map();
  const posL = (id, t) => {
    if (posOverride.has(id)) return posOverride.get(id);
    const p = people.find((x) => x.id === id);
    let pos = p.pos;
    for (const sg of [...tr.get(id).segs].sort((a, b) => a.t0 - b.t0)) {
      if (!Array.isArray(sg.to) || sg.t0 > t) continue;
      const arr = sg.arrive ?? sg.t0 + 1;
      if (t >= arr) pos = sg.to;
      else { const k = (t - sg.t0) / Math.max(0.01, arr - sg.t0); pos = [pos[0] + (sg.to[0] - pos[0]) * k, pos[1] + (sg.to[1] - pos[1]) * k]; }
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
        if (/^(hinged_door|gym_double_doors)$/.test(d.type)) d.openAnim = { openStart: r3(t0 - 0.15), openDur: ajar ? 0.6 : 0.45, openAngle: ajar ? 0.55 : d.type === "gym_double_doors" ? 1.42 : 1.38 };
        else {
          if (!doorGap.has(z.behind)) { doorGap.add(z.behind); gap(stage, { kind: "item", what: `${z.behind} (${d.type}) has no open state: the dead stay behind it — the fight agent opens it` }); }
          return false;
        }
      }
    }
    const from = posZ(z, t0), tp = posL(target.id, t0);
    const v0 = [from[0] - tp[0], from[1] - tp[1]], len = Math.hypot(v0[0], v0[1]) || 1, v = [v0[0] / len, v0[1] / len], perp = [-v[1], v[0]];
    const lat = (k - (n - 1) / 2) * 0.55, back = 0.75 + Math.floor(k / 3) * 0.1;
    const to = [r3(tp[0] + v[0] * back + perp[0] * lat), r3(tp[1] + v[1] * back + perp[1] * lat)];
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
      if (c?.lunge && c.lunge.t0 >= t) tr.get(z.id).segs.splice(tr.get(z.id).segs.indexOf(c.lunge), 1);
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
    const s = tr.get(p.id).segs.filter((x) => x.t0 <= t && x.yaw != null).pop();
    return s ? s.yaw : p.yaw ?? 0;
  };
  const standing = (p) => /^(idle_alert|brace|idle)$/.test(p.base || "idle_alert");

  const shoot = (by, z, tMin, tMax, o) => {
    const l0 = o.l0 ?? tMin;
    const cls = gunOf(by), range = cls === "long" ? 25 : 12, spacing = cls === "long" ? 0.75 : 0.5;
    const bp = posL(by.id, Math.max(tMin, stepUntil.get(by.id) ?? -9));
    let t = Math.max(tMin, (lastShot.get(by.id) ?? -9) + spacing, (z.cameAt ?? 0) + 0.25, stepUntil.get(by.id) ?? -9);
    // out of range and standing: the shots stirred it — it comes on first, the round meets it inside the range
    if (!charge.has(z.id) && dist(posZ(z, t), bp) > range) sendIn(z, by, Math.max(tMin - 0.4, l0));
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
    t = r3(t);
    const zone = o.zone, y = AIM_Y[zone];
    stopAt(z, t);
    const zp = posZ(z, t);
    out.shots.push({ t, actor: by.id, target: [r3(zp[0]), y, r3(zp[1])] });
    // one aim at a time: the last one hands over where this one starts (two aims blended at two bodies = a pop)
    const aims = tr.get(by.id).aim, prevAim = aims[aims.length - 1];
    if (prevAim && prevAim.t1 > t - 0.45) prevAim.t1 = r3(Math.max(prevAim.t0 + 0.2, t - 0.45));
    aims.push({ t0: r3(t - 0.45), t1: r3(t + 0.35), target: { actor: z.id, y }, fade: 0.25, fadeOut: 0.15 });
    if (cls === "pistol") {
      if (o.pointBlank) tr.get(by.id).upper.push({ t0: r3(t - 0.75), clip: "pistol_point_blank", fade: 0.15 }, { t0: r3(t + 0.5), clip: "pistol_aim", fade: 0.2 }), busy.get(by.id).push([t - 0.75, D]);
      else if (!busy.get(by.id).some(([a, b]) => t >= a && t <= b)) { tr.get(by.id).upper.push({ t0: r3(t - 0.5), clip: "pistol_aim", fade: 0.15 }); busy.get(by.id).push([t - 0.5, D]); }
    }
    // turn the feet to it when the aim alone would twist too far
    const want = yawTo(bp, zp), have = yawOf(by, t - 0.6);
    const dy = Math.abs(Math.atan2(Math.sin(want - have), Math.cos(want - have)));
    // (a body at arm's length is met by the aim alone; a turn takes ~0.35 s a radian, and one turn per 0.8 s)
    const lastTurn = tr.get(by.id).segs.filter((x) => x.fightTurn).pop();
    if (dy > 0.6 && standing(by) && dist(bp, zp) > 1.2) {
      const fade = r3(Math.min(0.7, Math.max(0.35, dy * 0.35))), t0 = r3(t - 0.25 - fade);
      if (lastTurn && t0 - lastTurn.t0 < 0.8) Object.assign(lastTurn, { yaw: r3(want) });
      else tr.get(by.id).segs.push({ t0, clip: by.base || "idle_alert", yaw: r3(want), fade, fightTurn: true });
    }
    out.contacts.push({ kind: "fall", t: r3(t + 0.03), actor: z.id, cause: "shot", gun: cls, zone, from: { actor: by.id } });
    lastShot.set(by.id, t);
    out.rounds++;
    if (zone === "head") z.down = true, killed.push(z.id), out.kills++;
    else if (zone === "leg") z.down = "leg";
    return t;
  };
  const strike = (by, z, tMin) => {
    stopAt(z, Infinity);
    out.contacts.push({ kind: "attack", t: "meet", by: by.id, on: z.id, move: "auto", from: r3(tMin) });
    const item = meleeItem(by);
    if (item && !by.fightMelee) by.fightMelee = { item, melee: MELEE_KIND(item) };
    z.down = true;
    killed.push(z.id);
    out.kills++;
    out.blows++;
    return tMin + 0.6;
  };

  // a side-step (0.9 / 1.6 m across the line of fire, inside the set, elbow room from the others) that clears the line; the
  // shooter strafes there facing the target before the round (`tm` moves past the step)
  const stepClear = (by, z, tm, clear) => {
    if (!standing(by)) return false;
    const a = posL(by.id, tm), b = posZ(z, tm), v = [b[0] - a[0], b[1] - a[1]], n = Math.hypot(v[0], v[1]) || 1, perp = [-v[1] / n, v[0] / n];
    const inSet = (p) => [...set.zones.values()].some((Z) => p[0] >= Z.x0 + 0.35 && p[0] <= Z.x1 - 0.35 && p[1] >= Z.z0 + 0.35 && p[1] <= Z.z1 - 0.35);
    for (const d of [0.9, -0.9, 1.6, -1.6]) {
      const to = [r3(a[0] + perp[0] * d), r3(a[1] + perp[1] * d)];
      if (!inSet(to) || people.some((q) => q !== by && !q.behind && dist(q.zombie ? posZ(q, tm) : posL(q.id, tm), to) < 0.8)) continue;
      posOverride.set(by.id, to);
      const ok = clear(z);
      posOverride.delete(by.id);
      if (!ok) continue;
      const t0 = r3(Math.max(tm - 1.0, 0)), arrive = r3(t0 + Math.max(0.7, Math.abs(d) / WALK));
      tr.get(by.id).segs.push({ t0, clip: "walk", to, arrive, strafe: true, yaw: r3(yawTo(to, b)), fade: 0.3 }, { t0: arrive, clip: by.base || "idle_alert", yaw: r3(yawTo(to, b)), fade: 0.3 });
      stepUntil.set(by.id, arrive + 0.15);
      return true;
    }
    return false;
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
    const re = /,\s*(?:and|but|then)\s+|;\s*/gi;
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
    const subj = subjectOf(l, people);
    const poss = living.find((p) => new RegExp(`\\b${p.id}['’]s\\b`, "i").test(text));
    const isMelee = MELEE.test(text) && !/\bfires?\b/i.test(text);
    // who acts: the subject, a possessive ("Rhona's baton"), else every armed living one (a line with no subject)
    let actors = [poss, subj].filter((p) => p && !p.zombie && (gunOf(p) || meleeItem(p)));
    if (!actors.length) actors = subj && !subj.zombie ? [subj] : armed.length ? armed : living.filter((p) => p.id === "you");

    // 1. arrivals
    const nA = arrivalCount(text);
    if (nA) {
      const fromWhom = namedLiving(text.replace(/^.*?\bfrom\b/i, "")) && /\bfrom\b/i.test(text) ? namedLiving(text.replace(/^.*?\bfrom\b/i, "")) : null;
      const mk = findMark(text);
      const throughDoor = /through|door|cell|swings? out|gap|threshold/i.test(text);
      const target = /\b(you|your)\b/i.test(text) || !living.length ? living.find((p) => p.id === "you") : namedLiving(text) || living.find((p) => p.id === "you");
      const ref = fromWhom ? posL(fromWhom.id, l.a) : markPos(mk) || posL(target.id, l.a);
      const pool = zombies.filter((z) => !z.down && !charge.has(z.id))
        .sort((a, b) => (throughDoor ? (!!b.behind - !!a.behind) : (!!a.behind - !!b.behind)) || dist(posZ(a, l.a), ref) - dist(posZ(b, l.a), ref));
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
      if (k < nA) out.notes.push(`${l.id}: "${text.slice(0, 50)}" asks for ${nA} arriving, ${k} could come (% CAST / doors)`);
    }

    // 2. kills
    const gunLine = GUN.test(text) && !isMelee;
    const kc = killCount(text, gunLine || isMelee);
    const want = kc ? (kc.summary ? Math.max(0, kc.n - killed.length) : kc.n) : 0;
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
      let cands = zombies.filter((z) => !z.down && !z.behind);
      if (!cands.length) {
        // nothing in sight: one from behind a door comes through for it ("one drops on the threshold")
        const behind = zombies.filter((z) => !z.down && z.behind).sort((a, b) => dist(posZ(a, l.a), bp) - dist(posZ(b, l.a), bp));
        if (behind.length && (kc && !kc.implied)) { const z = behind[0]; if (sendIn(z, living.find((p) => p.id === "you") || by, l.a + 0.1)) cands = [z]; }
      }
      if (!cands.length) {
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
      const clear = (zz) => !gunOf(by) || isMelee || living.every((q) => {
        if (q === by) return true;
        const a = posL(by.id, tm), b = posZ(zz, tm), qq = posL(q.id, tm), vx = b[0] - a[0], vz = b[1] - a[1], L2 = vx * vx + vz * vz || 1;
        const u = ((qq[0] - a[0]) * vx + (qq[1] - a[1]) * vz) / L2;
        // (0.6 m clear of a friend in front of the muzzle — within 1.5 m the gun would touch a head; 0.45 m further on; one beside
        //  or behind the muzzle, shoulder to shoulder, is not in the way)
        const along = u * Math.sqrt(L2);
        // ("past your ear": the line lets the round go close by a friend further off — never one at the shooter's own muzzle)
        if (past && along >= 1.5) return true;
        return u <= 0 || u >= 1 || along < 0.35 || Math.hypot(a[0] + vx * u - qq[0], a[1] + vz * u - qq[1]) > (along < 1.5 ? 0.6 : 0.45);
      });
      let z = cands.find(clear);
      if (!z) {
        z = cands[0];
        if (!stepClear(by, z, tm, clear)) out.notes.push(`${l.id}: ${by.id} fires at ${z.id} past a friend (no clear line, no side-step clears it) — move one of them`);
      }
      const t = isMelee && meleeItem(by) ? strike(by, z, tm) : gunOf(by) ? shoot(by, z, tm, l.b, { pointBlank: pb && k === 0, zone, l0: l.a }) : strike(by, z, tm);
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
  // after the fight the guns come down (pistol_low), nothing is left aimed at the air
  for (const p of armed) if (gunOf(p) === "pistol" && lastShot.has(p.id)) tr.get(p.id).upper.push({ t0: r3(Math.min(D, Math.max(f.t1, lastShot.get(p.id) + 0.6) + 0.2)), clip: "pistol_low", fade: 0.4 });
  for (const z of zombies) if (!z.down && !z.behind && !charge.has(z.id) && !/z_reach_through|z_pinned/.test(z.base || "")) out.notes.push(`${z.id} stands through the fight (no line sends it in or kills it)`);
  return out;
}
