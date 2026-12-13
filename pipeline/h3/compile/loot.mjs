// Compile an authored interaction window into normal H3 clips, joint curves and item hand-offs.
// Build on copies so an invalid or overlapping cue never leaves half an action in the scene.
import { REACTION_CLIPS } from "../../../channel/h3/engine/clips/loot-reactions.js";
import { pickUp } from "./loot-pickup.mjs";
import { storage } from "./loot-storage.mjs";
import { getClip } from "../../../channel/h3/engine/clips/index.js";

const round = x => Math.round(x * 1000) / 1000;
const fixtures = {
  filing_cabinet: ["open_drawer_high", "take_drawer", "drawer_1", .78],
  desk: ["open_drawer_mid", "take_low", "drawer_1", .8],
  wardrobe: ["open_cabinet", "take_braced", "door_l", .75],
  fridge: ["open_fridge", "take_braced", "door", .84],
  metal_locker: ["open_locker", "take_braced", "door", .74],
  shop_shelf: [null, "take_braced", null, .73],
  bookcase: [null, "take_braced", null, .64],
};

function requireLoot(ok, message) {
  if (!ok) throw new Error("[LOOT] " + message);
}

function container(ctx, cue) {
  const { placed, at, play, transfer, joint, free, item } = ctx;
  const fix = placed.get(cue.place);
  const variant = fix?.kit?.variant ?? fix?.kit?.params?.variant;
  requireLoot(fixtures[variant], "Unknown fixture " + cue.place);
  const [open, take, part, dist] = fixtures[variant];
  const doors = variant === "wardrobe" ? ["door_l","door_r"] : [part];
  const drawer = part === "drawer_1";
  const ids = cue.items ?? [];
  requireLoot(Array.isArray(ids), "Expected an item list");
  free("R");
  if (variant === "wardrobe") free("L");
  ctx.face(fix, dist, variant === "desk" ? .44 : 0);
  if (open && !cue.open) {
    const seg = play(open);
    for (const name of doors) joint(fix.id, name, seg, name === "door_l" ? "L" : "R");
  }
  if (cue.search) play(drawer ? (variant === "desk" ? "drawer_crouch" : "drawer_sweep") : "cabinet_look");
  if (!ids.length) play("container_empty");
  if (cue.mood) {
    requireLoot(cue.mood !== "fumble", "Use a release cue with a landing point");
    react(ctx,cue);
  }
  for (const [index, id] of ids.entries()) {
    const from = at.get(id);
    requireLoot(from?.place === fix.id && from.slot != null, id + " missing from " + fix.id);
    if (cue.slot != null) requireLoot(String(from.slot) === String(cue.slot), id + " in wrong slot");
    if (drawer) requireLoot(["drawer","drawer_1","1"].includes(String(from.slot)) &&
      !(variant === "desk" && String(from.slot) === "1"), "Expected a drawer slot for " + id);
    const height = fix.slots?.[from.slot]?.pos?.[1] ?? item(id).height;
    const clip = height > 1.4 ? "take_high" : height < .8 ? "take_low" : index ? "take_next" : take;
    transfer("take", id, play(clip), { from });
    if (cue.bag) {
      if (at.get(cue.bag)?.mount === "pack") {
        const pack = {bag:cue.bag, item:id};
        if (!item(cue.bag).zipKeys?.at(-1)[1]) storage(ctx,{...pack,op:"open"});
        storage(ctx,{...pack,op:"stow"});
      } else ctx.store(id, cue.bag);
    }
    else requireLoot(index === ids.length-1, "A destination is required for multiple items");
  }
  if (cue.close) {
    requireLoot(drawer || variant === "wardrobe", "No closing clip for " + variant);
    const fullHand = [...at.values()].some(s=>s?.actor===ctx.actor && s.hand==="R");
    requireLoot(drawer || !fullHand, "Free both hands before closing the wardrobe");
    const fast = cue.close === "fast" || fullHand;
    const seg = play(drawer ? (fast ? "shut_drawer_hip" : "shut_drawer") : "cabinet_close_" + (fast ? "fast" : "soft"));
    for (const name of doors) joint(fix.id, name, seg, name === "door_l" ? "L" : "R", true);
  }
}

function react(ctx, cue) {
  requireLoot(REACTION_CLIPS.some(c=>c.name==="loot_"+cue.mood), "Unknown reaction "+cue.mood);
  const seg = ctx.play("loot_"+cue.mood);
  if (cue.mood !== "fumble") return;
  requireLoot(cue.world?.length >= 3 && cue.world.every(Number.isFinite), "Specify where the item lands");
  ctx.transfer("put",cue.item,seg,{to:{world:cue.world},fall:true,contact:false});
}

function createWindow(scene, cue, at, items, placed) {
  const actor = cue.actor ?? "you";
  const motion = scene.actors[actor]?.motion;
  requireLoot(motion, "Missing actor " + actor);
  const start = cue.t ?? 0;
  let time = start;
  const segs = [], events = [];
  const item = id => {
    requireLoot(items.has(id), "Unknown item " + id);
    return items.get(id);
  };
  const heldBy = hand => {
    for (const [id, state] of at) if (state?.actor === actor && state.hand === hand) return id;
  };
  const free = hand => {
    const id = heldBy(hand);
    requireLoot(id === undefined, actor + " " + hand + " holds " + id);
  };
  function play(clip) {
    const c = getClip(clip);
    requireLoot(c, "Missing clip " + clip);
    const seg = { t0:time, clip, fade:.16 };
    segs.push(seg);
    time = round(time + c.dur);
    return seg;
  }
  function transfer(act, id, seg, data, hand = "R") {
    const prop = item(id);
    if (act === "stow") requireLoot(prop.kit.id !== "bag", "Cannot nest bag " + id);
    if (act === "take" || act === "draw") free(hand);
    else requireLoot(at.get(id)?.actor === actor && at.get(id)?.hand === hand, id + " not held by " + actor);
    events.push({ t:"clip", clip:seg.clip, clipStart:seg.t0, act, item:id, hand, contact:true, ...data });
    at.set(id, data.to ? { ...data.to, ...(data.to.mount ? {actor} : {}) } : {actor, hand});
  }
  function store(id, bag) {
    requireLoot(item(bag).kit.id === "bag" && at.get(bag)?.actor === actor && at.get(bag).hand === "L",
      "Hold " + bag + " in the left hand before packing");
    transfer("stow", id, play("stuff_bag"), {to:{item:bag}});
  }
  function joint(target, name, seg, hand, close = false) {
    const c = getClip(seg.clip);
    if (!close) scene.itemKeys.push({target, joint:name, by:{actor, clip:seg.clip, hand, after:seg.t0-.001}});
    else {
      const t = u => round(seg.t0 + c.dur*u);
      scene.itemKeys.push({target, joint:name, keys:[[t(c.grab?.u ?? .23), name === "drawer_1" ? .3 : 90], [t(c.release?.u ?? .7),0]]});
    }
  }
  function face(fix, d, x) {
    const a = fix.rotY ?? 0, cos = Math.cos(a), sin = Math.sin(a);
    const pos = [fix.pos[0]+sin*d+cos*x,fix.pos[2]+cos*d-sin*x].map(round);
    const yaw = round(a+Math.PI);
    if (time === 0) motion.start = { pos, yaw };
    else {
      const last = [...motion.segs,...segs].filter(s=>s.t0<=time && s.to).at(-1)?.to ?? motion.start.pos;
      const distance = Math.hypot(pos[0]-last[0],pos[1]-last[1]);
      if (distance > .04) {
        segs.push({t0:time, clip:"walk", to:pos, arrive:round(time+distance/1.2), fade:.18});
        time = round(time+distance/1.2+.12);
      }
      segs.push({t0:time, clip:"idle_alert", yaw, fade:.2});
      time = round(time+.6);
    }
  }
  function finish() {
    requireLoot(Number.isFinite(start) && start >= 0 && time <= scene.duration, "Window exceeds scene at " + time);
    const outside = s => s.t0 < start || s.t0 >= time;
    requireLoot(!(motion.items ?? []).some(e => (e.clipStart ?? e.t) >= start && (e.clipStart ?? e.t) < time), "Item cue overlap");
    motion.segs = [...motion.segs.filter(outside), ...segs];
    if (time < scene.duration && !motion.segs.some(s => s.t0 === time)) motion.segs.push({t0:time, clip:"idle_alert", fade:.2});
    motion.segs.sort((a,b)=>a.t0-b.t0);
    motion.items = [...(motion.items ?? []), ...events];
    return time;
  }
  return { actor, at, item, placed, play, transfer, heldBy, free, face, joint, store, finish };
}

export function compileLoot(source, plan) {
  const scene = { actors:structuredClone(source.actors), duration:source.duration,
    items:structuredClone([...(source.items ?? []), ...(plan.items ?? [])]), placedItems:[...(source.placedItems ?? []), ...(plan.fixtures ?? [])],
    itemKeys:[...(source.itemKeys ?? [])] };
  const items = new Map(scene.items.filter(i=>i.kit).map(i=>[i.id,i]));
  const placed = new Map(scene.placedItems.map(i=>[i.id,i]));
  requireLoot(items.size === scene.items.filter(i=>i.kit).length && placed.size === scene.placedItems.length, "Duplicate item or fixture");
  const at = new Map([...items].map(([id,i])=>[id, i.at]));
  const occupied = new Set();
  for (const [id,state] of at) {
    requireLoot(state, "Missing initial position for "+id);
    const {fillWeight} = items.get(id);
    requireLoot(fillWeight == null || (Number.isFinite(fillWeight) && fillWeight >= 0), "Invalid fillWeight for "+id);
    if (state.item) requireLoot(items.get(state.item)?.kit.id === "bag" && state.item !== id,"Missing bag for "+id);
    if (!state.hand) continue;
    const key = state.actor+"/"+state.hand;
    requireLoot(scene.actors[state.actor] && !occupied.has(key), "Invalid or occupied hand "+key);
    occupied.add(key);
  }
  for (const bag of items.values()) {
    if (bag.kit.id !== "bag" || bag.at?.mount !== "pack") continue;
    requireLoot(scene.actors[bag.at.actor], "Missing pack owner");
    bag.packOwner = bag.at.actor;
    bag.packPath ??= [{ t:0, point:"back" }];
    bag.zipKeys ??= [[0,0]];
  }
  let end = 0;
  for (const cue of plan.cues) {
    const t = cue.t ?? end;
    requireLoot(t >= end, "Overlapping loot windows");
    const ctx = createWindow(scene, {...cue,t}, at, items, placed);
    if (cue.op === "pickup") pickUp(ctx,cue);
    else if (cue.op === "react") react(ctx,cue);
    else if (cue.op) storage(ctx,cue);
    else container(ctx, cue);
    end = ctx.finish();
  }
  const carried = [...items.values()].filter(i => at.get(i.id)?.actor && !i.packPath?.at(-1).world);
  const owners = new Set(carried.map(i=>i.id));
  scene.lootInventory = [...carried,...[...items.values()].filter(i=>owners.has(at.get(i.id)?.item))].map(({packPath,zipKeys, ...i}) => ({
    ...i, at:at.get(i.id), ...(packPath ? {packPath:[{...packPath.at(-1), t:0}], zipKeys:[[0,zipKeys.at(-1)[1]]]} : {}),
  }));
  Object.assign(source, scene);
  return { end, inventory:Object.fromEntries(at) };
}
