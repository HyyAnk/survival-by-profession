// H2 — the injury state of a character on a day (injury pass, motion 47, 2026-11-24; guide/injuries.md). The pipeline twin of the
// engine's INJ47 (channel/h2/src/stage/99t_injury47.js): h2-merge (stage.day), injury-check.mjs (the continuity gate), fight-gen /
// fight-level (the handicap) read the same rules.
//   entry { at: leg_l|leg_r|arm_l|arm_r|hand_l|hand_r|side|shoulder(_l|_r)|head, sev: light|bad, from?: day, heal?: day, item?, treated? }
//   index: 0 = left / support side, 1 = right / the prop hand (leg_r = leg 1, arm_r = arm 1)
export const SIDE = { leg_l: ["leg", 0], leg_r: ["leg", 1], arm_l: ["arm", 0], arm_r: ["arm", 1], hand_l: ["hand", 0], hand_r: ["hand", 1],
  side: ["side", 0], ribs: ["side", 0], shoulder: ["shoulder", 0], shoulder_l: ["shoulder", 0], shoulder_r: ["shoulder", 1], head: ["head", 0] };
export const HOWS = ["tourniquet", "splint", "sling", "bandage", "stitch", "pills", "water"];
export const BYS = ["graze", "cut", "fall", "blast", "crush", "strain"];

export function norm(e) {
  if (!e) return null;
  if (typeof e === "string") e = { at: e };
  const m = SIDE[e.at]; if (!m) return null;
  return { at: e.at, part: m[0], idx: m[1], sev: e.sev === "bad" ? "bad" : "light", from: e.from, heal: e.heal, item: e.item, treated: e.treated, k: Number.isFinite(e.k) ? e.k : null };
}
export function kAt(e, day) {
  if (e.k != null) return e.k;
  if (day == null) return e.from != null ? 0 : 1;
  if (e.from != null && day < e.from) return 0;
  if (e.heal != null && day >= e.heal) return 0;
  if (e.sev === "light" && e.heal != null) { const a = e.from ?? day; return Math.max(0.3, Math.min(1, 1 - (0.7 * (day - a)) / Math.max(1, e.heal - a))); }
  return 1;
}
// the cast entry's list for a `who` ("id" / "id@a+b": a variant's `injury` replaces the base's, later variants win — like rig resolve)
export function castList(cast, who) {
  const [id, vr] = String(who || "").split("@"), c = ((cast && cast.characters) || {})[id];
  if (!c) return [];
  let L = c.injury;
  if (vr) for (const v of vr.split("+")) { const V = (c.variants || {})[v]; if (V && V.injury !== undefined) L = V.injury; }
  return Array.isArray(L) ? L : L ? [L] : [];
}
export const castHasInjury = (cast) => Object.values((cast && cast.characters) || {}).some((c) => (Array.isArray(c.injury) ? c.injury.length : c.injury) || Object.values(c.variants || {}).some((v) => v && (Array.isArray(v.injury) ? v.injury.length : v.injury)));
// the injuries an actor carries INTO a shot (before its own hurt / treat steps): the actor's `injury` > stage.injury.<key> > the cast's
export function active(cast, actor, stage, day) {
  if (!actor || actor.injury === false) return [];
  const key = actor.key || String(actor.who || "").split("@")[0], st = stage || {};
  let src = Array.isArray(actor.injury) ? actor.injury : st.injury && st.injury[key] !== undefined ? st.injury[key] : castList(cast, actor.who);
  if (!Array.isArray(src)) src = src ? [src] : [];
  const d = actor.day != null ? +actor.day : st.day != null ? +st.day : day;
  return src.map(norm).filter(Boolean).map((e) => ({ ...e, k: kAt(e, d) })).filter((e) => e.k > 0);
}
// the dressings an injury shows (same table as the engine's kinds47)
export function kinds(e, how) {
  if (!how && (e.item === false || e.item === "none")) return [];
  if (!how && e.item) return [].concat(e.item);
  const P = e.part, bad = e.sev === "bad", limb = P === "leg" || P === "arm" || P === "shoulder" || P === "hand";
  if (how === "tourniquet") return limb ? ["tq"] : [];
  if (how === "splint") return P === "leg" || P === "arm" ? ["splint"] : P === "hand" ? ["mitt"] : [];
  if (how === "sling") return P === "arm" || P === "shoulder" ? ["wrap", "sling"] : P === "hand" ? ["mitt", "sling"] : [];
  if (how === "stitch") return P === "side" ? ["ribs"] : P === "head" ? ["head"] : ["patch"];
  if (how === "pills" || how === "water") return null;
  if (P === "leg") return bad && how !== "bandage" ? ["splint"] : ["wrap"];
  if (P === "arm" || P === "shoulder") return bad && how !== "bandage" ? ["wrap", "sling"] : ["wrap"];
  if (P === "hand") return ["mitt"];
  if (P === "side") return ["ribs"];
  return ["head"];
}
// a fighter hurt: the handicap the fight gates read (owner rule: a hurt fighter fights below its level)
export function handicap(list) {
  const bad = list.filter((e) => e.sev === "bad" && e.k >= 0.5), light = list.filter((e) => e.sev !== "bad" && e.k >= 0.5);
  const legBad = bad.some((e) => e.part === "leg"), armBad = bad.some((e) => e.part === "arm" || e.part === "shoulder" || e.part === "hand");
  const noKick = list.some((e) => e.part === "leg" && (e.sev === "bad" || e.k >= 0.5));
  const gapMul = bad.length ? 1.3 : light.length ? 1.12 : 1, maxMul = bad.length ? 0.7 : light.length ? 0.9 : 1;
  return { legBad, armBad, noKick, gapMul, maxMul, any: list.length > 0, sum: list.map((e) => `${e.at}${e.sev === "bad" ? " (bad)" : ""}`).join(", ") };
}
export const dayOfBar = (bar) => { const m = /DAY\s+(\d+)/i.exec(String(bar || "")); return m ? +m[1] : null; };
