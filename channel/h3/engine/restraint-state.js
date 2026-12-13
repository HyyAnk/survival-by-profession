// These performances are safe to share. Tasks performed by the helper stay human-only.
const shared = new Set([
  "zip_tied", "cuffed", "cuffed_back", "released", "released_back", "cuff_to_rail",
  "bound_stand", "bound_sit", "bound_walk", "bound_back_stand", "bound_back_sit", "bound_back_walk",
  "bound_kneel", "bound_back_kneel", "bound_lie", "ankles_bound_lie", "bound_chair", "bound_post",
  "bound_struggle", "bound_back_struggle", "bound_break_free",
]);
export const sharedRestraint = name => shared.has(name);

// Wave 7 worn props share the same item timeline as their carried / stowed form.
export function restraintKind(spec) {
  const kit = spec?.kit;
  const variant = spec?.params?.variant ?? kit?.params?.variant ?? kit?.variant;
  if (kit?.id === "cutters_lock" && variant === "cuffs") return "cuffs";
  if (kit?.id === "zip_tie" && [undefined, "standard", "heavy"].includes(variant)) return kit.id;
  if (kit?.id === "rope" && [undefined, "coil", "hank"].includes(variant)) return kit.id;
  if (kit?.id === "duct_tape" && variant === "strip") return "tape";
  return null;
}

export function wornState(to, t) {
  const site = to.restraint ?? "wrists";
  return { t, actor: to.actor, mode: site === "wrists" ? "wrists" : "worn", site, rail: to.rail };
}

export const isWorn = state => state?.mode === "wrists" || state?.mode === "worn";

export function restraintErrors(scene) {
  const errors = [];
  const items = new Map((scene.items || []).map(it => [it?.id, it]));
  const actors = scene.actors || {};
  function check(id, to, where) {
    const type = restraintKind(items.get(id));
    const site = to?.restraint ?? "wrists";
    const sites = { wrists: ["zip_tie", "cuffs", "rope"], ankles: ["zip_tie", "rope", "cuffs"],
      chair: ["rope"], post: ["rope"], mouth: ["tape"] };
    if (!Object.hasOwn(sites, site) || !sites[site].includes(type)) errors.push(where + ": unsupported restraint " + id + " on " + site);
    if (to?.rail != null && site !== "wrists") errors.push(where + ": rail requires a wrist attachment");
    if (!Object.hasOwn(actors, to?.actor)) errors.push(where + ": missing restraint actor " + to?.actor);
    if (to?.rail != null && !(Array.isArray(to.rail) && to.rail.length === 3 && to.rail.every(Number.isFinite))) {
      errors.push(where + ": rail must be a world point [x,y,z]");
    }
  }
  for (const it of items.values()) {
    if (!it?.at?.wrists && it?.at?.restraint == null) continue;
    check(it.id, it.at, it.id);
    if (it.at.hand || it.at.mount || it.at.world || it.at.place != null ||
        (it.at.wrists && it.at.restraint && it.at.restraint !== "wrists")) {
      errors.push(it.id + ": conflicting starting locations");
    }
  }
  for (const [actor, a] of Object.entries(actors)) {
    if (!Array.isArray(a?.motion?.items)) continue;
    for (const ev of a.motion.items) {
      if (ev?.act !== "bind" && ev?.act !== "unbind") continue;
      const where = actor + "." + ev.act + "(" + ev.item + ")";
      if (ev.act === "bind") check(ev.item, ev.to, where);
      else if (!items.has(ev.item) || !Object.hasOwn(actors, ev.to?.actor)) errors.push(where + ": unknown item or actor");
      if (ev.t !== "clip" && !(Number.isFinite(ev.t) && ev.t >= 0)) errors.push(where + ": invalid time");
      if (ev.after != null && !(Number.isFinite(ev.after) && ev.after >= 0)) errors.push(where + ": invalid after");
    }
  }
  return errors;
}

// Older Wave 7 stages transferred the strap to the recipient's fist. Upgrade only
// a matched pair at the release of this particular clip. Ordinary gifts stay gifts.
export function legacyWristTransfer(ev, spec, actors, actor, t) {
  if (ev.act !== "give" || ev.t !== "clip" || !restraintKind(spec) || restraintKind(spec) === "tape") return false;
  const recipient = actors[ev.to?.actor]?.motion?.segs;
  return actors[actor]?.motion?.segs?.some(s =>
    s.clip === "zip_tie_wrists" && t >= s.t0 && t <= s.t0 + 2.61 &&
    recipient?.some(r => r.clip === "zip_tied" && Math.abs(r.t0 - s.t0) < 0.03));
}

export function restraintTime(ev, events, cursor) {
  const tags = ev.act === "bind" ? ["zip_cinch", "cuff_close"] : ["untie_snap", "cuff_open", "wrists_free"];
  const after = Math.max(ev.after ?? 0, cursor);
  const hit = events.find(e => tags.includes(e.name) && e.t >= after && (!ev.clip || ev.clip === e.clip));
  if (!hit) throw new Error("[RESTRAINT] " + ev.item + ": missing " + tags.join("/") + " after " + after);
  return hit.t;
}

export function addRestraintState(entry, ev) {
  const prior = entry.states.at(-1);
  const actor = ev.to.actor;
  if (ev.act === "unbind" && (!isWorn(prior) || prior.actor !== actor)) {
    throw new Error("[RESTRAINT] " + ev.item + " is not worn by " + actor);
  }
  if (ev.act === "bind" && isWorn(prior)) {
    throw new Error("[RESTRAINT] " + ev.item + " already worn by " + prior.actor);
  }
  entry.states.push(ev.act === "bind"
    ? { ...wornState(ev.to, ev.t), _i: ev._order }
    : { t: ev.t, mode: "hidden", _i: ev._order });
}
