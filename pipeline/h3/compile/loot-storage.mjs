import { POCKETS } from "../../../channel/h3/engine/clips/loot-storage.js";
import { getClip } from "../../../channel/h3/engine/clips/index.js";

const fail = msg => { throw new Error("[LOOT] "+msg); };
const stamp = (seg,u) => Math.round(1000*(seg.t0+getClip(seg.clip).dur*u))/1000;

function pocket(ctx, cue) {
  const {item:id, pocket:slot, op} = cue;
  if (!Object.hasOwn(POCKETS,slot)) fail("Unknown pocket "+slot);
  const to = {actor:ctx.actor,pocket:slot};
  const prev = ctx.at.get(id);
  if (op === "draw") {
    if (prev?.pocket !== slot || prev.actor !== ctx.actor) fail(id+" is not in "+slot);
    ctx.transfer("draw",id,ctx.play("pocket_draw_"+slot),{from:to});
  } else {
    ctx.transfer("stow",id,ctx.play("pocket_stow_"+slot),{to});
  }
}

function changePosition(ctx, bag, dest, world) {
  const keys = bag.packPath;
  const move = (clip, phases) => {
    const seg = ctx.play(clip);
    const {t, ...prev} = keys.at(-1);
    keys.push({...prev,t:seg.t0});
    for (const [u,point] of phases) keys.push({ t:stamp(seg,u), ...(point==="floor" ? {world} : {point}) });
  };
  const here = keys.at(-1).point ?? "floor";
  if (here===dest) return;
  if (here==="back") {
    move("pack_slip",[[.38,"back"],[1,"side"]]);
    move("pack_front",[[1,"front"]]);
  } else if (here==="floor") {
    world = keys.at(-1).world;
    move("pack_lift",[[.37,"floor"],[1,"front"]]);
  }
  if (dest==="back") {
    move("pack_wear",[[.38,"side"],[.8,"back"]]);
    ctx.play("pack_tighten");
  } else if (dest==="floor") {
    if (!world?.every(Number.isFinite) || world.length!==3) fail("Specify floor coordinates for "+bag.id);
    world = [world[0],world[1]+.386,world[2]];
    move("pack_lower",[[.63,"floor"]]);
  }
}
export function storage(ctx, cue) {
  if (cue.pocket) {
    if (!["draw","stow"].includes(cue.op)) fail("Invalid pocket operation");
    return pocket(ctx,cue);
  }
  const bag = ctx.item(cue.bag);
  const held = ctx.at.get(bag.id);
  if (bag.kit.id !== "bag" || held?.actor !== ctx.actor) fail("Unavailable bag "+bag.id);
  if (held.hand==="L") {
    if (cue.op==="stow") return ctx.store(cue.item,bag.id);
    if (cue.op!=="draw" || ctx.at.get(cue.item)?.item!==bag.id) fail("Wrong bag item");
    return ctx.transfer("draw",cue.item,ctx.play("pack_draw"),{from:{item:bag.id}});
  }
  if (held.mount!=="pack") fail("Expected pack mount");
  ctx.free("L");
  bag.packOwner = ctx.actor;
  bag.packPath ??= [{t:0,point:"back"}];
  bag.zipKeys ??= [[0,0]];
  const dest = cue.position ?? (bag.packPath.at(-1).world ? "floor" : "front");
  if (!["front","floor","back"].includes(dest)) fail("Invalid pack position");
  if (dest==="back" && cue.op!=="move") fail("Swing the pack forward first");
  const open = bag.zipKeys.at(-1)[1];
  if (dest==="back" && open) fail("Close the pack before wearing");
  changePosition(ctx,bag,dest,cue.world);
  const suffix = dest==="floor" ? "_floor" : "";
  if (cue.op==="move") return;
  if (cue.op==="open" || cue.op==="close") {
    const v = Number(cue.op==="open");
    if (open===v) fail("Pack already "+cue.op);
    const seg=ctx.play("pack_"+cue.op+suffix);
    bag.zipKeys.push([stamp(seg,.23),open],[stamp(seg,.76),v]);
    return;
  }
  if (!open) fail("Open "+bag.id+" first");
  if (cue.op==="sort" || cue.op==="hold") return ctx.play(suffix?"rummage_bag":"pack_"+cue.op);
  if (cue.op==="draw") {
    if (ctx.at.get(cue.item)?.item!==bag.id) fail(cue.item+" is not in "+bag.id);
    ctx.transfer("draw",cue.item,ctx.play("pack_draw"+suffix),{from:{item:bag.id}});
  } else if (cue.op==="stow") {
    const size = ctx.item(cue.item).fillWeight > .35 ? "large":"small";
    ctx.transfer("stow",cue.item,ctx.play("pack_"+size+suffix),{to:{item:bag.id}});
  } else fail("Unknown storage operation "+cue.op);
}
