import fs from "node:fs";
import path from "node:path";
import { readJson, writeJson } from "../../lib/common.mjs";
import { beat } from "../compile/attention.mjs";

function segment(actor, time, clip) {
  const s = actor.motion.segs.find(k => k.t0 === time && k.clip === clip);
  if (!s) throw new Error("Review E902 " + clip + " at " + time);
  return s;
}

function bench({ constable, dead2, dead3 }) {
  // Leave room between the two faces as the knees give way. The third body
  // stays outside the arc of the fall and closes the gap after the release.
  segment(dead2,19.45,"z_grab_front").to.gap = .798;
  segment(dead2,22.35,"z_drag_down").rootScale = 1.015;
  segment(dead3,23.3,"z_pounce_floor").to.gap = 1.32;
  segment(dead3,28.7,"z_drag_self").to.gap = 1.26;
  beat(constable.motion,"brace_resist",22.4,23.27,.72);
}

function desk({ actors, contacts }) {
  const { officer1, officer2, officer3 } = actors;
  // Keep the supporting shoulder within reach. Recoil through the torso
  // instead of pulling both arms a full step behind their contact marks.
  for (const actor of [officer1, officer2, officer3]) {
    for (const k of actor.motion.segs) {
      if (k.clip !== "hold_off" || k.t0 === 12.6) continue;
      k.clip = "pin_hold";
      if (k.t0 < 36.8) beat(actor.motion,"weight_give",k.t0+.09,k.t0+1.38,.59);
    }
  }
  for (const c of contacts) {
    if (c.on === "dead1" && c.kind === "hold" && c.lean === 0) c.lean = .84;
  }
  segment(officer1,25.5,"pin").to = [6.27,.55];
  segment(officer1,43,"walk").to = [6.4,.68];
  segment(officer3,13.6,"back_step").to = [5.61,.44];
  segment(officer3,15.5,"walk").to = [5.69,-.02];
  // Match the descent to the elbow before the arm runs out of reach.
  Object.assign(segment(officer2,38.9,"walk"),{ t0:38.5, arrive:39.04 });
  Object.assign(segment(officer2,39.54,"kneel"),{ t0:39.04, fade:.42 });
}

export function stageFifth(scene, analysis) {
  if (analysis.edit !== "E" || scene.compiled?.episode !== "H3-E902" || scene.compiled.scene !== 1 ||
      scene.duration !== 80.964 || scene.camera.shots.length !== 29 || analysis.marks?.floor !== 23.246)
    throw new Error("Expected E902 take E with the original floor timing");
  bench(scene.actors);
  desk(scene);
  for (const { motion } of Object.values(scene.actors)) motion.contactBalance = true;
}

export function prepareFifth(takes) {
  const src = path.join(takes,"E"), dst = path.join(takes,"F");
  const scene = readJson(path.join(src,"scene.json"));
  const analysis = readJson(path.join(src,"analysis.json"));
  stageFifth(scene,analysis);
  fs.mkdirSync(dst,{ recursive:true });
  for (const file of ["cast.json","world.json","audio"])
    fs.cpSync(path.join(src,file),path.join(dst,file),{ recursive:true });
  writeJson(path.join(dst,"scene.json"),scene);
  writeJson(path.join(dst,"analysis.json"),{ ...analysis, edit:"F", previousEdit:"E" });
  return dst;
}
