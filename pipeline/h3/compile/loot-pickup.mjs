import { PICKUP_CLIPS } from "../../../channel/h3/engine/clips/loot-pickup.js";

function pickStyle(item, cue, index, ctx) {
  if (cue.style) return cue.style;
  // Physical estimates only suggest acting when the supporting hand is available.
  if (ctx.heldBy("L") === undefined) {
    if (item.massKg >= 6) return "heavy";
    if (item.size >= .6) return "long";
  }
  if (item.twoHand || item.kit.id === "plank") return "long";
  if (cue.corner) return "corner";
  if (cue.moving) return "stride";
  if (cue.inspect) return "inspect";
  if (index) return "repeat";
  if (item.size <= .07) return "pinch";
  if (cue.posture==="kneel" || cue.posture==="squat") return cue.posture;
  return "quick";
}

export function pickUp(ctx, cue) {
  const ids = cue.items ?? [cue.item];
  if (!ids.length) throw new Error("[LOOT] No pickup items");
  for(const [i,id] of ids.entries()) {
    const item = ctx.item(id), from = ctx.at.get(id);
    if (!Array.isArray(from?.world) || from.world.length < 3 || !from.world.every(Number.isFinite))
      throw new Error("[LOOT] Expected world position for "+id);
    const [x,y,z] = from.world;
    const style = pickStyle(item,cue,i,ctx);
    const both = style==="long" || style==="heavy";
    if (both) ctx.free("L");
    const clip = y > 1.4 ? "take_high" : y >= .85 ? "take_braced" : y>.35 ? "take_low" : "loot_pick_"+style;
    if (y<0 || y>1.77 || (y<=.35 && !PICKUP_CLIPS.some(c=>c.name===clip))) throw new Error("[LOOT] Invalid height or pickup style");
    const yaw = cue.yaw ?? Math.PI;
    const reach = y>.35 ? .435 : style==="stride" ? .562 : .394;
    ctx.face({pos:[x,y,z],rotY:yaw-Math.PI}, reach, both ? -.248 : style==="corner" ? -.278 : -.105);
    const options = both ? {twoHand:true,hang:true,hangYaw:Math.PI/2} : {shape:style==="pinch"?"pinch":"grip"};
    ctx.transfer("take",id,ctx.play(clip),{from,...options});
    if (cue.bag) ctx.store(id,cue.bag);
  }
}
