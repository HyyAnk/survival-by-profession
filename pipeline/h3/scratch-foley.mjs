import { prefabSurface } from "../../channel/h3/engine/impact-material.js";
import { audioTime, roomProfile } from "./impact-foley.mjs";

const sounds = {
  metal:["claw-scrape-metal","dead-fingers-scrape"],
  wood:["nails-scrape-wood-door","claw-door-wood"],
};
// These recordings start with room tone or a slow approach. Start inside the
// scrape so that a 340 ms stroke doesn't end before the first audible contact.
const sampleOffset = {
  "claw-scrape-metal":1.05, "dead-fingers-scrape":.50,
  "nails-scrape-wood-door":1.18, "claw-door-wood":.81,
};

// Camera and hand motion use scene time. Both ends of a stroke need the
// inverse stage clock so the mix stops when the wrist actually leaves.
export function scratchFoley(track,scene,world,spatialForPoint,addCue) {
  for (const {t,end,point,door} of track.scratches ?? []) {
    const at = audioTime(scene,t);
    if (at == null) continue;
    const seconds = +((audioTime(scene,end) ?? scene.duration)-at).toFixed(3);
    if (seconds < .08) continue;
    const leaf = world.prefabs?.find(p => p?.type === "hinged_door" && (p.id || p.type) === door);
    if (!leaf || leaf.foley === false) continue;
    const material = prefabSurface(leaf) === "wood" ? "wood" : "metal";
    const sp = spatialForPoint(point,t);
    const space = roomProfile(world,point,sp.room);
    const tag = track.id+" scratch "+door;
    const cue = addCue("scratch",sounds[material],at,.76*(1-.55*sp.dist),tag,tag+t,sp,
      {material,space,seconds,stageAt:+t.toFixed(3)});
    if (cue) cue.sampleOffset = sampleOffset[cue.name];
  }
}
