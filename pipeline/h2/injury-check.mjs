#!/usr/bin/env node
// injury-check.mjs — the injury continuity gate (injury pass, motion 47, 2026-11-24; guide/injuries.md). Every shot of every hurt
// character, in story order, against its injury state (cast.json characters.<id>.injury / a variant's, stage.injury.<key>, the
// actor's own `injury`, its `hurt` / `treat` steps):
//   SIDE    a dressing / limp written by hand on the other side (body_add / cast body bandage_leg, arm_sling, splint, limp_arm,
//           bandage_arm, bandage_hand, ankle_wrap … with another leg / hand index than the injury; a go `leg` that disagrees)
//   RUN     a bad leg moving faster than a hobble (> 0.8 figure heights / s; the engine turns walk / run / sprint into the limp —
//           a fast one skates), a light leg sprinting
//   TWOHAND a bad arm (arm / hand / shoulder) in a two-hand job: pair_carry bearer, lift / haul / drag of a person, a ladder climb,
//           a two-hand weapon (sledge, splitting axe, a long gun fired without aim1_long)
//   HAND    the hurt hand holds a prop (idx 1 = `prop`, idx 0 = `prop2`) — the engine pins that arm in its sling
//   KICK    a kick / knee / sweep on a hurt leg (the engine makes it a shove)
//   POP     an injury there at the start of a shot that was not there at the end of the shot before IN THE SAME SCENE, with no `hurt`
//   GONE    the other way round (an injury that vanished inside one scene; `heal` days are between scenes)
//   ITEM    the dressing changed between two shots of one scene without a `treat` step
//   LOW     hurt / treat / injury on a shot below motion 47 (the engine draws nothing of it)
// Usage: node pipeline/h2/injury-check.mjs <ep dir> [--part N | --file h2/parts/pNN.json] [--report] [--json <out>]
// Clean = the summary line only.
import fs from "node:fs";
import path from "node:path";
import { active, castList, castHasInjury, norm, kinds, handicap, dayOfBar, HOWS } from "./injury-lib.mjs";
import { takeView, takeIdAt } from "./takes.mjs"; // Master Take (round 3): a take is checked once, on its own clock

const args = process.argv.slice(2);
const dir = args.find((a) => !a.startsWith("--") && !/^\d+$/.test(a) && !/\.json$/.test(a)) || args[0];
if (!dir) { console.error("usage: injury-check.mjs <ep dir> [--part N | --file <part file>] [--report] [--json <out>]"); process.exit(1); }
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const PART = opt("--part", null), FILE = opt("--file", null), JOUT = opt("--json", null);
const rj = (p, d) => { try { return JSON.parse(fs.readFileSync(p, "utf8")); } catch { return d; } };
const cast = rj(path.join(dir, "h2", "cast.json"), { characters: {} }), C = cast.characters || {};
const plan = rj(path.join(dir, "shots.json"), { shots: [], scenes: {} });
const plates = rj(path.join(dir, "h2", "plates_meta.json"), {});
const meta = new Map((plan.shots || []).map((s) => [s.id, s]));
const fmt = (t) => (t == null ? "?" : `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`);
const tOf = (v, dur) => (typeof v === "string" && /%$/.test(v) ? (parseFloat(v) / 100) * dur : +v || 0);
const idOf = (a) => String(a.who || "").split("@")[0];
const isDead = (a) => { const c = C[idOf(a)]; return (c && (c.kind === "zombie" || c.kind === "animal")) || /^(dead|z[a-z]*_|W\d+)|zombie|^animal:/.test(String(a.who || "")); };

// the shots: part files (when asked) over shots.json, in story order
let shots;
if (PART || FILE) {
  const files = FILE ? [FILE] : fs.readdirSync(path.join(dir, "h2", "parts")).filter((f) => /^p\d+\.json$/.test(f) && +f.slice(1, 3) === +PART).map((f) => path.join("h2", "parts", f));
  shots = files.flatMap((f) => (rj(path.isAbsolute(f) ? f : path.join(dir, f), { shots: [] }).shots || []).map((s) => ({ ...(meta.get(s.id) || {}), ...s })));
} else shots = (plan.shots || []).slice();
shots = takeView(shots, Object.fromEntries(meta)).filter((s) => s.stage && Array.isArray(s.stage.actors) && s.stage.look !== "recap").sort((a, b) => (a.start ?? 0) - (b.start ?? 0));

const anyInjury = castHasInjury(cast) || shots.some((s) => s.stage.injury || s.stage.actors.some((a) => a.injury || (a.do || []).some((q) => q && (q.hurt || q.treat))));
if (!anyInjury) { console.log("injury-check: no injuries"); if (JOUT) fs.writeFileSync(JOUT, "[]"); process.exit(0); }

const hAt = (plate, y) => { const g = ((plates[plate] || {}).ground) || [[540, 160], [1080, 330]]; const [[y0, h0], [y1, h1]] = g; return Math.max(20, h0 + ((y - y0) * (h1 - h0)) / ((y1 - y0) || 1)); };
const LEGACY = { bandage_leg: ["leg", "leg"], burn_wrap: ["leg", "leg"], ankle_wrap: ["leg", "leg"], arm_sling: ["arm", "hand"], limp_arm: ["arm", "hand"], bandage_arm: ["arm", "hand"], bandage_hand: ["hand", "hand"], splint: ["arm", "hand"], wrist_tape: ["hand", "hand"], hand_wrap: ["hand", "hand"] };
const LEGACY_DEF = { bandage_leg: 1, burn_wrap: 0, ankle_wrap: 1, arm_sling: 1, limp_arm: 0, bandage_arm: 1, bandage_hand: 1, splint: null, wrist_tape: 1, hand_wrap: 1 };
const TWO_W = /^(sledge|sledgehammer|splitting_axe|pickaxe|fire_axe_2h|light_pole|ranging_pole|track_bar|log|beam|stretcher)$/;
const LONG_GUN = /^(carbine|marksman|shotgun|rifle|smg|lmg|hunting_rifle|air_rifle)$/;
const KICKP = /kick|knee|sweep/;

// E041 gate pass — `support` (guide/everyday-acting.md, motion 20): the HELPER's go moves both; the supported one has no go of its own
// meanwhile. Its position after a supported walk = the helper's. supportsOf → [{ helper, s0, s1 }] for one key; posOf = a plan actor's
// position at t from its x / y and its go steps (linear)
function supportsOf(st, key, dur) {
  const out = [];
  for (const b of st.actors || []) {
    let open = null;
    for (const q of (b.do || []).slice().sort((p, r) => tOf(p.t, dur) - tOf(r.t, dur))) {
      if (!q || !("support" in q)) continue;
      const t = tOf(q.t, dur), tg = q.support && typeof q.support === "object" ? q.support.target : null;
      if (open) { open.s1 = t; out.push(open); open = null; }
      if (tg === key) open = { helper: b, s0: t, s1: dur };
    }
    if (open) out.push(open);
  }
  return out.sort((p, r) => p.s0 - r.s0);
}
function posOf(b, t, dur) {
  let x = b.x, y = b.y; if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
  for (const q of (b.do || []).filter((q) => q && q.go && Array.isArray(q.go.to)).sort((p, r) => tOf(p.t, dur) - tOf(r.t, dur))) {
    const t0 = tOf(q.t, dur); if (t >= t0 + (q.go.dur || 1)) { x = q.go.to[0]; y = q.go.to[1]; continue; }
    if (t > t0) { const u = (t - t0) / (q.go.dur || 1); x += (q.go.to[0] - x) * u; y += (q.go.to[1] - y) * u; }
    break;
  }
  return [x, y];
}
const rows = [];
const add = (code, s, key, msg, t) => rows.push({ code, id: t != null ? takeIdAt(s, t) : s.id, vt: fmt((s.start ?? 0) + (t || 0)), key, msg });
// per actor: the state left at the end of its last shot (scene, entries by at → kinds)
const last = new Map();
let nShots = 0;
for (const s of shots) {
  const st = s.stage, dur = s.dur || ((s.end ?? 0) - (s.start ?? 0)) || 4, motion = st.motion || cast.motion || 1;
  const day = st.day != null ? +st.day : dayOfBar(s.bar || ((plan.scenes || {})[s.scene] || {}).bar);
  let counted = false;
  const mem = st.look === "memory"; // H2-E045 pass C: a memory shot (another day) neither checks nor sets the scene's continuity
  for (const a of st.actors) {
    if (isDead(a)) continue;
    const key = a.key || idOf(a), id = idOf(a);
    const steps = (a.do || []).slice().sort((p, q) => tOf(p.t, dur) - tOf(q.t, dur));
    const hurts = steps.filter((q) => q && q.hurt).map((q) => ({ t: tOf(q.t, dur), n: norm(typeof q.hurt === "string" ? { at: q.hurt } : { sev: q.hurt.by === "crush" || q.hurt.by === "blast" ? "bad" : "light", ...q.hurt }) })).filter((h) => h.n);
    const treats = steps.filter((q) => q && q.treat).map((q) => { const T = typeof q.treat === "string" ? { how: q.treat } : q.treat; return { t: tOf(q.t, dur), at: T.at, how: HOWS.includes(T.how) ? T.how : "bandage" }; });
    const L0 = active(cast, a, st, day);
    if (!L0.length && !hurts.length && !treats.length) { if (mem) continue; const p = last.get(id); if (p && p.scene != null && p.scene === s.scene && p.L.size && a.injury === false) for (const at of p.L.keys()) add("GONE", s, key, `${at} was there at the end of the shot before (same scene) — \`injury: false\` takes it off`); last.set(id, { scene: s.scene, L: new Map() }); continue; }
    counted = true;
    if (motion < 47) { add("LOW", s, key, `injuries / hurt / treat at motion ${motion} — the engine draws them from motion 47 (stage.motion: 47 or cast.json motion)`); }
    // the state at the start (entries + their dressings) and at the end (after the shot's hurts / treats)
    const start = new Map(L0.map((e) => [e.at, { e, kinds: e.treated === false ? "" : kinds(e).slice().sort().join("+") }]));
    const end = new Map(start);
    for (const h of hurts) end.set(h.n.at, { e: { ...h.n, k: 1 }, kinds: "", hurtT: h.t });
    for (const r of treats) { const at = r.at || [...end.keys()].find((k) => !end.get(k).kinds) || [...end.keys()][0]; const x = end.get(at); if (!x) continue; const kn = kinds(x.e, r.how); if (kn) end.set(at, { ...x, kinds: (r.how === "sling" ? [...new Set([...x.kinds.split("+").filter(Boolean).filter((k) => k !== "patch"), ...kn])] : kn).slice().sort().join("+") }); }
    // continuity against the shot before in the same scene
    const prev = last.get(id);
    if (!mem && prev && prev.scene != null && prev.scene === s.scene) {
      for (const [at, x] of start) {
        if (hurts.some((h) => h.n.at === at && h.t < 0.05)) continue;
        const p = prev.L.get(at);
        if (p === undefined) add("POP", s, key, `${at} is there from the first frame but was not at the end of the shot before (same scene) — add a \`hurt\` step there, or move the injury's \`from\` day`);
        else if (p !== x.kinds && !treats.some((r) => !r.at || r.at === at)) add("ITEM", s, key, `${at} shows ${x.kinds || "no dressing"}, the shot before ended with ${p || "no dressing"} — a \`treat\` step, or the cast entry's \`item\``);
      }
      for (const at of prev.L.keys()) if (!start.has(at)) add("GONE", s, key, `${at} was there at the end of the shot before (same scene) and is gone — heal it between scenes (\`heal\` day)`);
    }
    if (!mem) last.set(id, { scene: s.scene, L: new Map([...end].map(([k, v]) => [k, v.kinds])) });
    // what the injuries forbid in this shot
    const all = [...end.values()].map((x) => ({ ...x.e, from: x.hurtT ?? -1 }));
    const legs = all.filter((e) => e.part === "leg"), arms = all.filter((e) => e.part === "arm" || e.part === "hand" || e.part === "shoulder");
    // SIDE: hand-written dressings / a written limp leg on the other side
    const body = [...((C[id] && C[id].body) || []), ...((((C[id] || {}).variants || {})[String(a.who || "").split("@")[1]] || {}).body || []), ...(a.body_add || [])].map((b) => (typeof b === "string" ? { type: b } : b));
    for (const b of body) {
      const L = LEGACY[b.type]; if (!L) continue;
      const part = L[0], idx = part === "leg" ? b.leg ?? LEGACY_DEF[b.type] : b.hand ?? LEGACY_DEF[b.type];
      const mine = all.filter((e) => (part === "leg" ? e.part === "leg" : e.part !== "leg" && e.part !== "side" && e.part !== "head"));
      if (mine.length && idx != null && !mine.some((e) => e.idx === idx)) add("SIDE", s, key, `${b.type} on ${part} ${idx} but the injury is ${mine.map((e) => e.at).join(", ")} — drop the hand-written item (the engine draws the dressing) or fix its side`);
    }
    for (const q of steps) if (q.go && q.go.gait === "limp" && q.go.leg != null && legs.length && !legs.some((e) => e.idx === q.go.leg)) add("SIDE", s, key, `go at ${tOf(q.t, dur).toFixed(2)} s limps on leg ${q.go.leg} but the injury is ${legs.map((e) => e.at).join(", ")}`);
    // RUN
    const badLeg = legs.find((e) => e.sev === "bad"), lightLeg = legs.find((e) => e !== badLeg);
    let x = a.x ?? 960, y = a.y ?? 900, ownT = -1;
    const sup = supportsOf(st, key, dur);
    for (const q of steps) {
      if (!q.go || !Array.isArray(q.go.to)) continue;
      const t0 = tOf(q.t, dur);
      // E041 gate pass: walked on a helper's arm (`support`) since its own last move — it starts this go where the helper left it
      const sv = sup.filter((v) => v.s0 < t0 && v.s0 >= ownT).pop(); if (sv) { const P = posOf(sv.helper, Math.min(sv.s1, t0), dur); if (P) { x = P[0]; y = P[1]; } }
      ownT = t0 + (q.go.dur || 1);
      const d = Math.hypot(q.go.to[0] - x, q.go.to[1] - y), h = hAt(st.plate, (y + q.go.to[1]) / 2), v = d / Math.max(0.05, q.go.dur || 1) / h;
      x = q.go.to[0]; y = q.go.to[1];
      const g = q.go.gait || "walk"; if (/crawl|climb|slide|swim|jump|fly|rope|roll/.test(g)) continue;
      if (badLeg && t0 + (q.go.dur || 1) > badLeg.from && v > 0.8) add("RUN", s, key, `go at ${t0.toFixed(2)} s moves ${v.toFixed(2)} figure heights / s on a bad leg (${badLeg.at}) — a hobble is ≤ 0.8: give the go more time or a shorter way`, t0);
      else if (!badLeg && lightLeg && t0 + (q.go.dur || 1) > lightLeg.from && g === "sprint") add("RUN", s, key, `a sprint at ${t0.toFixed(2)} s on a hurt leg (${lightLeg.at}) — the engine runs it; write run`, t0);
      if (arms.some((e) => e.sev === "bad") && /climb/.test(g)) add("TWOHAND", s, key, `a ladder climb at ${t0.toFixed(2)} s with a bad arm (${arms.map((e) => e.at).join(", ")})`);
    }
    // TWOHAND + HAND
    const badArm = arms.filter((e) => e.sev === "bad");
    if (badArm.length) {
      const hold = (k) => { const out = []; let p = a[k]; if (p) out.push([0, p]); for (const q of steps) if (q[k] !== undefined) out.push([tOf(q.t, dur), q[k]]); return out; };
      for (const e of badArm) {
        for (const [t, p] of hold(e.idx === 1 ? "prop" : "prop2")) if (p && t + 0.01 >= Math.max(0, e.from)) { add("HAND", s, key, `the hurt hand (${e.at}) holds ${typeof p === "string" ? p : p.type} from ${t.toFixed(2)} s — the sling pins that arm: move it to hand ${1 - e.idx} (${e.idx === 1 ? "prop2" : "prop"})`); break; }
      }
      const props = [a.prop, a.prop2, ...steps.flatMap((q) => [q.prop, q.prop2])].filter(Boolean).map((p) => (typeof p === "string" ? p : p.type));
      const tw = props.find((p) => TWO_W.test(p)); if (tw) add("TWOHAND", s, key, `${tw} (a two-hand tool) with a bad arm (${badArm.map((e) => e.at).join(", ")})`);
      const lg = props.find((p) => LONG_GUN.test(p));
      if (lg && (st.objects || []).some((o) => o.type === "gunfire" && o.actor === key) && ![a.pose, ...steps.map((q) => q.pose)].some((p) => p === "aim1_long")) add("TWOHAND", s, key, `fires the ${lg} with a bad arm — the engine pins the arm (one-hand hold): write pose aim1_long`);
      if ((st.objects || []).some((o) => o.type === "pair_carry" && (o.a === key || o.b === key))) add("TWOHAND", s, key, `a bearer of a pair_carry with a bad arm`);
      for (const q of steps) if (q.lift || q.haul || q.drag) add("TWOHAND", s, key, `${q.lift ? "lift" : q.haul ? "haul" : "drag"} at ${tOf(q.t, dur).toFixed(2)} s with a bad arm`);
    }
    // KICK
    if (handicap(all).noKick) for (const q of steps) { const K = q.strike, ps = K && typeof K.pose === "string" ? K.pose : ""; if (KICKP.test(ps)) add("KICK", s, key, `${ps} at ${tOf(q.t, dur).toFixed(2)} s on a hurt leg (${legs.map((e) => e.at).join(", ")}) — the engine makes it a shove: write a hand / weapon blow`); }
  }
  if (counted) nShots++;
}
if (JOUT) fs.writeFileSync(JOUT, JSON.stringify(rows, null, 1));
const lines = rows.map((r) => `${r.code.padEnd(7)} ${r.id} · ${r.vt} · ${r.key}: ${r.msg}`);
if (args.includes("--report") || rows.length <= 60) for (const l of lines) console.log(l); else { for (const l of lines.slice(0, 60)) console.log(l); console.log(`… ${rows.length - 60} more (--report)`); }
const cnt = {}; for (const r of rows) cnt[r.code] = (cnt[r.code] || 0) + 1;
console.log(`injury-check: ${nShots} shot(s) with injuries · ${rows.length ? Object.entries(cnt).map(([k, v]) => `${k} ${v}`).join(" · ") : "clean"}`);
process.exit(rows.length && !args.includes("--report") ? 1 : 0);
