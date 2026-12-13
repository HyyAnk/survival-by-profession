import { restraintKind } from "../../../channel/h3/engine/restraint-state.js";
import { exposeBoundExpressions, initialZombieHold, retainZombiePose } from "./zombie-restraints.mjs";
import { defaultStowMount } from "./layout.mjs";

// The original loadout uses scene.items[].attach, separate from the Wave 7 prop.
// Free both hands while the paired clip plays. A later authored change wins.
function stowLoadout(scene, actor, start, duration) {
  const t = Math.max(0, start - 0.1);
  const active = scene.items.filter(it => it.attach?.length).map(it => {
    const state = it.attach.findLast(s => (s.t ?? 0) <= t);
    return { it, state };
  }).filter(({ state }) => state?.actor === actor);
  const mounts = new Set(active.map(({ state }) => state.mount).filter(Boolean));
  for (const { it, state } of active) {
    if (state.mode !== "hand") continue;
    const preferred = defaultStowMount(it.id, it.params?.variant);
    const mount = [preferred, "belt_r", "pelvis_back", "back", "shoulder_r"].find(m => !mounts.has(m));
    if (!mount) continue;
    mounts.add(mount);
    const end = Math.round((start + duration) * 1000) / 1000;
    const changed = it.attach.some(s => s.t > t && s.t <= end);
    it.attach.push({ t: Math.round(t * 1000) / 1000, mode: "stow", actor, mount });
    if (!changed && end < scene.duration) it.attach.push({ ...state, t: end });
    it.attach.sort((a, b) => a.t - b.t);
  }
}

// Material selection for the existing paired and passive motion clips.
export function restraintRequest(text, clip) {
  if (/\b(?:hand)?cuff(?:s|ed)?\b/i.test(text) || clip === "cuff_to_rail") {
    return { ids: ["cutters_lock"], variants: ["cuffs"], label: "handcuffs" };
  }
  if (/\b(rope|cord)\b/i.test(text)) return { ids: ["rope"], variants: ["coil", "hank"], label: "rope" };
  if (/\bzip[- ]?tie[sd]?\b/i.test(text)) return { ids: ["zip_tie"], label: "zip tie" };
  return { ids: ["zip_tie", "rope"], variants: ["standard", "heavy", "coil", "hank"], label: "wrist restraint" };
}

export function createRestraintPlan(scene, itemState, pushItem, makeId, zombies = []) {
  const dead = new Set(zombies.map(p => p.id));
  const worn = new Map();
  for (const it of scene.items) {
    if (it.at?.wrists || it.at?.restraint === "wrists") {
      const actor = it.at.actor;
      const first = scene.actors[actor]?.motion?.segs?.[0]?.clip;
      worn.set(actor, { item: it.id, ready: 0, rail: !!it.at.rail, rear: /^(?:z_)?bound_back_/.test(first) });
    }
  }

  for (const p of zombies) {
    if (worn.has(p.id) || !scene.actors[p.id]?.motion) continue;
    const clip = initialZombieHold(p.state);
    if (clip) passive(p.id, clip, p.state, 0, null, 0);
  }

  function attach(actor, item, ready, rail = false) {
    worn.set(actor, { item, ready, rail });
    itemState.set(item, { mode: "wrists", actor });
  }

  // S3 may already have generated ordinary locomotion before the survival pass.
  // Preserve the path and timing while keeping the correct arms until release.
  function keepPose(actor, until) {
    const state = worn.get(actor);
    if (!state) return;
    for (const seg of scene.actors[actor]?.motion?.segs || []) {
      if (seg.t0 < state.ready - 0.001 || seg.t0 >= until) continue;
      if (dead.has(actor)) {
        retainZombiePose(seg, state);
        continue;
      }
      if (seg.clip === "idle_alert" || seg.clip === "idle") seg.clip = state.rail ? "cuff_to_rail" : "bound_stand";
      if (state.rail) continue;
      if (seg.clip === "walk" || seg.clip === "jog") seg.clip = "bound_walk";
      if (seg.clip === "sit_chair") seg.clip = "bound_sit";
    }
  }

  function performance(clip, item, target, rear) {
    const id = item?.id ?? worn.get(target)?.item;
    const metal = restraintKind(scene.items.find(it => it.id === id)) === "cuffs";
    if (clip === "zip_tie_wrists" && (metal || rear)) {
      return { giver: metal ? "cuff_wrists" : clip, receiver: rear ? "cuffed_back" : "cuffed" };
    }
    if (clip === "untie") return { giver: metal ? "uncuff" : "untie", receiver: worn.get(target)?.rear ? "released_back" : "released" };
    return { giver: clip, receiver: "zip_tied" };
  }

  function pair(source, target, item, start, duration, rear = false) {
    stowLoadout(scene, source, start, duration);
    pushItem(source, { t: "clip", after: start, act: "bind", item, to: { actor: target } });
    attach(target, item, start + duration);
    worn.get(target).rear = rear;
  }

  // A passive description introduces an already worn prop. No duplicate handheld
  // prop is drawn and no other actor's loadout is consumed.
  function passive(actor, clip, text, start, spot, duration) {
    if (worn.has(actor) && (clip !== "cuff_to_rail" || worn.get(actor).rail)) return;
    const request = restraintRequest(text, clip);
    const id = request.ids[0];
    const variant = request.variants?.[0] || (id === "rope" ? "coil" : "standard");
    const to = { actor };
    if (clip === "cuff_to_rail") {
      const [x, z] = spot.pos, yaw = spot.yaw;
      to.rail = [x - 0.36 * Math.cos(yaw) + 0.28 * Math.sin(yaw), 0.96,
        z + 0.36 * Math.sin(yaw) + 0.28 * Math.cos(yaw)];
    }
    const item = worn.get(actor)?.item ?? makeId(variant);
    if (worn.has(actor)) {
      keepPose(actor, start);
      pushItem(actor, { t: start, act: "unbind", item, to: { actor } });
    } else scene.items.push({ id: item, kit: { id, variant } });
    const timed = clip === "zip_tied" ? { t: "clip", after: start } : { t: start };
    pushItem(actor, { ...timed, act: "bind", item, to });
    attach(actor, item, clip === "zip_tied" ? start + duration : start, !!to.rail);
    if (dead.has(actor)) worn.get(actor).rear = /^(?:z_)?bound_back_/.test(clip);
  }

  function release(source, target, start, duration) {
    stowLoadout(scene, source, start, duration);
    const prior = worn.get(target);
    if (!prior) return;
    keepPose(target, start);
    pushItem(source, { t: "clip", after: start, act: "unbind", item: prior.item, to: { actor: target } });
    itemState.set(prior.item, { mode: "hidden" });
    worn.delete(target);
  }

  function finish() {
    for (const actor of worn.keys()) keepPose(actor, Infinity);
    for (const id of dead) {
      const actor = scene.actors[id];
      if (actor?.motion?.segs) exposeBoundExpressions(actor, scene.duration);
    }
  }

  return { worn, pair, passive, release, performance, finish };
}
