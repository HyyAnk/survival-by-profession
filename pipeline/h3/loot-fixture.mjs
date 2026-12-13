import { readFile } from "node:fs/promises";
import { Scene, MeshBasicMaterial, Vector3 } from "../../channel/h3/vendor/three.module.js";
import { createFigure3 } from "../../channel/h3/engine/rig3.js";
import { dimsFromFig } from "../../channel/h3/engine/motion-ik.js";
import { compileSceneTracks, evalTrack, applyTrackResult } from "../../channel/h3/engine/motion-track.js";
import { createWave7Items } from "../../channel/h3/engine/motion-handoff.js";
import { FIST } from "../../channel/h3/engine/items.js";
import { compileLoot } from "./compile/loot.mjs";

export const sceneBase = () => ({ duration:30, actors:{you:{motion:{start:{pos:[0,0],yaw:0},segs:[{t0:0,clip:"idle_alert"}]}}} });
export const drawerPlan = () => ({
  fixtures:[{id:"cab", kit:{id:"furniture",variant:"filing_cabinet"},pos:[0,0,0]}],
  items:[{id:"bag",kit:{id:"bag",variant:"duffel"},at:{actor:"you",hand:"L"}},
    ...["a","b"].map((id,i)=>({id,kit:{id:"food_can",variant:"can"},at:{place:"cab",slot:"drawer_1",offset:[i*.18-.09,0,0]}}))],
  cues:[{place:"cab",slot:"drawer_1",items:["a","b"],bag:"bag",search:true,close:true}],
});

export async function sampleLoot(plan, spec = sceneBase()) {
  const result = plan ? compileLoot(spec,plan) : null;
  const kitDir = new URL("../../channel/atlas/kit/", import.meta.url);
  const itemKit = { LIB:{}, palette:JSON.parse(await readFile(new URL("palette.json",kitDir))) };
  for (const obj of [...spec.items,...spec.placedItems]) {
    const id = obj.kit.id;
    itemKit.LIB[id] ??= await import(new URL("models/"+id+".mjs", kitDir));
  }
  const scene = new Scene(), cast = {rig:"d",jacket:"#496775",trousers:"#293946",shoes:"#312923",hair:"crop"};
  const fig = createFigure3(cast,{toonGrad:null,inkMat:new MeshBasicMaterial({color:0x151515})});
  scene.add(fig.root);
  const figures = new Map([["you",fig]]);
  const motionTracks = compileSceneTracks(spec,[["you",cast]],()=>dimsFromFig(fig));
  const props = createWave7Items({sceneSpec:spec,world:{},scene,figures,itemKit,motionTracks});
  function frame(t) {
    const res = evalTrack(motionTracks.get("you"),t);
    applyTrackResult(fig,res);
    fig.setHands?.(res.hands);
    props.update(t);
    props.applyTwoHandAndHands(t,new Map(),new Map());
    scene.updateMatrixWorld(true);
    return fig.handR.localToWorld(new Vector3(...FIST.R));
  }
  function point(id,name) {
    const pos = new Vector3();
    props.getAnchorWorld(id,name,pos);
    return pos;
  }
  return {props, frame, point, spec, result, fig};
}
