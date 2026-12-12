import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { readJson } from "../../lib/common.mjs";
import { Scene, MeshBasicMaterial, Vector3 } from "../../../channel/h3/vendor/three.module.js";
import { buildWorldPrefabs } from "../../../channel/h3/engine/prefabs.js";
import { createWorldColliders } from "../../../channel/h3/engine/colliders.js";
import { nearbySolids, boxPush } from "../../../channel/h3/engine/contact-shells.js";
import "../../../channel/h3/engine/clips/index.js";
import { compileSceneTracks, evalTrack, worldJoints } from "../../../channel/h3/engine/motion-track.js";
import { dimsForRig } from "../../../channel/h3/engine/motion-ik.js";

function makeDoor(spec) {
  const colliders = createWorldColliders(), material = new MeshBasicMaterial();
  const ctx = { scene:new Scene(), colliders, getTex:()=>null, surface:()=>material,
    darkMetalMat:material, glassMat:material, clearGlassMat:material };
  const {built:[door]} = buildWorldPrefabs(ctx,[spec]);
  return {door,colliders};
}

const fixture = { type:"hinged_door", id:"test", pos:[3,.3,-2], width:1.04, height:2.24,
  glass:true, clearGlass:true, glassWidth:.46, glassHeight:.26, glassY:.2, openHatch:true,
  rotY:.57, openAnim:{openStart:1,openDur:.5,openAngle:1.2} };

// Use the rendered leaf's matrix as the reference, independent of the collider transform.
function probe(spec, cases) {
  const {door,colliders} = makeDoor(spec);
  for (const t of [0,1.25,2,0]) {
    door.update(t);
    door.root.updateMatrixWorld(true);
    const origin = door.leaf.localToWorld(new Vector3());
    const boxes = nearbySolids(colliders,origin,1.5);
    for (const [x,y,r,blocked] of cases) {
      const at = z=>door.leaf.localToWorld(new Vector3(x,y,z));
      for (const z of [-.32,.32]) {
        assert.equal(boxes.some(box=>boxPush(at(z),r,box,at(-z))?.length()>1e-6),
          blocked, JSON.stringify({x,y,r,t,z,hinge:spec.hinge}));
      }
    }
  }
}

test("the empty hatch turns with either hinge, leaving the frame solid",()=>{
  for (const hinge of ["right","left"]) probe({...fixture,hinge},[
    [0,.2,.055,false], [.12,.2,.055,false], [0,.2,.21,true],
    [0,.30,.055,true], [0,.10,.055,true], [.21,.2,.055,true], [-.21,.2,.055,true],
    [0,-.45,.05,true], [0,.55,.05,true],
  ]);
});

test("the handle still blocks a narrow probe inside a wide opening",()=>{
  probe({...fixture,hinge:"left",glassWidth:.86,glassHeight:.7,glassY:0},
    [[.36,-.06,.015,true],[.36,.10,.015,false]]);
});

test("a transparent pane and a door without a cutout both stop hands",()=>{
  probe({...fixture,openHatch:false},[[0,.2,.05,true]]);
  probe({...fixture,glass:false},[[0,.2,.05,true]]);
});

const takes = process.env.H3_DEMO_TAKES;
test("E902 G reaches through both faces of the real door throughout all five holds",
  {skip:!takes && "Set H3_DEMO_TAKES to the E902 takes directory"}, t=>{
    const read=k=>readJson(path.join(takes,"G",k+".json"));
    const scene=read("scene"), world=read("world"), cast=read("cast");
    const sp=world.prefabs.find(p=>p.id==="cell_hatches");
    const {door,colliders}=makeDoor(sp);
    const actor=scene.actors.dead5, cfg=cast.actors.dead5;
    assert.equal(actor.motion.solidContacts,true);
    const tracks=compileSceneTracks({duration:scene.duration, actors:{dead5:actor}},[["dead5",cfg]],
      (_,c)=>dimsForRig(c.rig??cast.rig,c),null,world);
    const tr=tracks.get("dead5"), d=tr.dims;
    tr.solidsAt=()=>colliders;
    const [x,y,z]=sp.pos, centerY=y+sp.height/2+sp.glassY, half=(sp.thickness??.08)/2;
    let wrists=0, forward=Infinity, margin=Infinity, head=Infinity;
    const windows=new Set();
    for(let f=0;f<scene.duration*30;f++) {
      const time=f/30;
      const grips=actor.motion.reach.filter(r=>time>=r.t0+.2 && time<r.t1-.21);
      if (!grips.length) continue;
      door.update(time);
      const j=worldJoints(tr,evalTrack(tr,time));
      head=Math.min(head,z-half-j.headP.z-d.headR*d.scale);
      for(const cue of grips) {
        windows.add(cue.t0);
        const side=cue.limb.at(-1), a=j["el"+side+"P"], b=j["ha"+side+"P"];
        forward=Math.min(forward,b.z-z-half);
        wrists++;
        for(const face of [z-half,z+half]) {
          const u=(face-a.z)/(b.z-a.z);
          assert.ok(u>=0 && u<=1,"arm blocked at frame "+f+" "+side);
          const p=a.clone().lerp(b,u);
          const free=Math.min(sp.glassWidth/2-Math.abs(p.x-x),sp.glassHeight/2-Math.abs(p.y-centerY));
          margin=Math.min(margin,free-d.limbR*d.scale);
        }
      }
    }
    t.diagnostic(JSON.stringify({wrists,forward,margin,head}));
    assert.equal(windows.size,5);
    assert.equal(wrists,2562);
    assert.ok(forward>.025 && margin>.005 && head>.03);
  });
