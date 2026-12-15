import { HEADWEAR, REMOVABLE } from "./wardrobe-accessories.js";
import { OUTFITS } from "./wardrobe.js";

function validateDamage(n) {
  if (!Number.isInteger(n) || n < 0 || n > 4) throw new RangeError("clothingDamage must be 0..4");
  return n;
}

// Episode events use absolute scene numbers and local seconds. Compile one random-access snapshot.
export function sceneClothes(look, events, scene) {
  if (!events?.length) return look;
  const keys = {...look}, pending = [];
  for (const event of [...events].sort((a,b)=>a.scene-b.scene || (a.at??0)-(b.at??0))) {
    if (!Number.isInteger(event.scene) || event.scene<0) throw new RangeError("Invalid wardrobe scene");
    validateEvent(event);
    if (event.scene>scene) continue;
    if (event.scene===scene && event.at>0) {
      pending.push({at:event.at,damage:event.damage,lose:event.lose});
      continue;
    }
    if (event.damage!=null) keys.clothingDamage=event.damage;
    for (const name of event.lose??[]) {
      // Re-expanding a uniform in the renderer must not restore a displaced default hat.
      if (keys[name] && HEADWEAR.includes(name) && keys.outfit) {
        const original = HEADWEAR.find(key => OUTFITS[keys.outfit]?.[key]);
        if (original) keys[original] = null;
      }
      keys[name]=null;
    }
  }
  if (pending.length) keys.wardrobeEvents=pending;
  return keys;
}

function validateEvent(event) {
  if (!Number.isFinite(event.at??0) || (event.at??0)<0) throw new RangeError("Invalid wardrobe time");
  if (event.damage!=null) validateDamage(event.damage);
  if (event.lose!=null && (!Array.isArray(event.lose) || !event.lose.every(name=>REMOVABLE.includes(name)))) {
    throw new RangeError("Unknown wardrobe accessory");
  }
}

// Compile transitions once. Sampling is independent of the last rendered frame.
export function clothingTrack(cfg) {
  const events=[...(cfg.wardrobeEvents??[])].sort((a,b)=>a.at-b.at);
  const damage={value:validateDamage(cfg.clothingDamage??0)};
  const states=[{at:-Infinity, damage:damage.value, lost:new Set()}];
  for (const event of events) {
    validateEvent(event);
    const last=states.at(-1);
    states.push({at:event.at??0,damage:event.damage??last.damage,lost:new Set([...last.lost,...(event.lose??[])])});
  }
  const pieces=[];
  let active;
  return {
    damage, enabled:states.some(s=>s.damage>0),
    get glasses(){return active?.lost.has("glasses") ? null : cfg.glasses;},
    watch(name, object, invert=false) {
      if (states.at(-1).lost.has(name)) pieces.push({name,object,invert});
      if (invert) object.visible=false;
      return object;
    },
    loses(name) { return states.at(-1).lost.has(name); },
    apply(t) {
      const state=states.findLast(s=>s.at<=t);
      if (state===active) return false;
      const changeGlasses=!!active?.lost.has("glasses") !== state.lost.has("glasses");
      active=state;
      damage.value=state.damage;
      for (const {name,object,invert} of pieces) object.visible=state.lost.has(name)===invert;
      return changeGlasses;
    },
  };
}
