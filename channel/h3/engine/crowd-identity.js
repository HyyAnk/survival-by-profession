import { STREET_CUTS } from "./zombie-looks.js";

// Resolve once at casting time. Camera distance and allocation order never select a look.
export function variantIndex(member, count) {
  if (member.streetCut != null && count === STREET_CUTS) return member.streetCut;
  if (member.crowdId == null || member.localIdx == null) return Math.floor((member.seed ?? 0) * 997) % count;
  let hash = 2166136261;
  for (const ch of String(member.crowdId) + "/" + member.localIdx) {
    hash = Math.imul(hash ^ ch.charCodeAt(0), 16777619);
  }
  return (hash >>> 0) % count;
}

export function crowdIdentity(member, variants) {
  const kind = member.living ? "living" : "dead";
  const vi = variantIndex(member, variants[kind].length);
  const look = member.actorLook ?? { ...variants[kind][vi], seed: vi * 7 + 3 };
  return { vi, look, key: member.actorLook ? "actor/" + member.promoteActor : kind + "/" + vi };
}

// A slot is tied to its mesh cut. Reuse it across frames, never across incompatible outfits.
export function createLookPool(makeFigure) {
  const groups = new Map();
  const active = [];
  function reset() {
    for (const slot of active) slot.fig.root.visible = false;
    active.length = 0;
    for (const group of groups.values()) group.used = 0;
  }
  function take({ key, look }, zombie) {
    let group = groups.get(key);
    if (!group) {
      group = { slots: [], used: 0 };
      groups.set(key, group);
    }
    const index = group.used++;
    const slot = group.slots[index] ??= makeFigure(look, zombie, key.startsWith("actor/") ? key.slice(6) : null);
    active.push(slot);
    return slot;
  }
  return { active, reset, take };
}
