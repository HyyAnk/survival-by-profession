import assert from "node:assert/strict";
import test from "node:test";
import path from "node:path";
import { readJson } from "../../lib/common.mjs";
import { Vector3 as V } from "../../../channel/h3/vendor/three.module.js";
import "../../../channel/h3/engine/clips/index.js";
import { compileSceneTracks, evalTrack, worldJoints, compileTrack } from "../../../channel/h3/engine/motion-track.js";
import { dimsForRig } from "../../../channel/h3/engine/motion-ik.js";
import { createWorldColliders } from "../../../channel/h3/engine/colliders.js";
import { contactAllowance, capsulePush, boxPush, nearbySolids, bodyShells } from "../../../channel/h3/engine/contact-shells.js";

test("only two active zombies can compress by 10% of the thinner diameter", () => {
  const z={zombie:true,segs:[],killedAt:4,inactive:[{t0:0,t1:1}]};
  const human={zombie:false,segs:[]};
  assert.equal(contactAllowance(z,z,2),.1);
  for (const t of [0,4,6]) assert.equal(contactAllowance(z,z,t),0);
  for (const pair of [[z,human],[human,z],[human,human]]) assert.equal(contactAllowance(...pair,2),0);
  const body=[new V(),new V(0,1,0),.1], from=new V(1,0,0), p=new V(.14,.2,0);
  assert.ok(Math.abs(capsulePush(p,.05,body,from).length()-.01)<1e-8);
  assert.equal(capsulePush(p,.05,body,from,.1),null);
  assert.equal(contactAllowance(z,{...z,segs:[{t0:1,clip:{name:"z_dead_still"}}]},2),0);
});

test("approach stops at the near face of a desk, a rotated box and a thin moving door", () => {
  const c=createWorldColliders();
  c.setBox("desk",[0,.5,0],[1,1,1],"surface");
  c.setObb("cabinet",[0,.5,0],[.2,.5,.1],Math.PI/2);
  c.setDoor("leaf",[0,0,0],1,2,.04,Math.PI/2);
  c.setWater("pool",{});
  const boxes=nearbySolids(c,{x:0,z:0},1);
  assert.equal(boxes.length,3);
  const push=(b,x,z)=>boxPush(new V(x,.5,z),.04,b,new V(1,.5,z));
  assert.ok(Math.abs(push(boxes[0],.42,0).x-.12)<1e-6);
  assert.ok(Math.abs(push(boxes[1],0,0).x-.14)<1e-6);
  assert.ok(Math.abs(push(boxes[2],-.2,.4).x-.26)<1e-6);
  c.setDoor("leaf",[0,0,0],1,2,.04,0);
  assert.equal(push(nearbySolids(c,{x:0,z:0},1)[2],-.2,.4),null);
});

test("a hand reaching into a solid stops outside it without stretching the arm", () => {
  const dims=dimsForRig("d");
  const tr=compileTrack({start:{pos:[0,0],yaw:0},solidContacts:true,segs:[{clip:"idle_alert",t0:0}],
    reach:[{t0:0,t1:2,limb:"handL",target:[.16,1.2,.44],hand:"flat"}]}, {duration:2,dims});
  const pose=()=>worldJoints(tr,evalTrack(tr,1));
  const original=pose();
  const colliders=createWorldColliders();
  tr.solidsAt=()=>colliders;
  colliders.setBox("wall",[0,1,.35],[2,2,.1]);
  const changed=pose();
  assert.ok(original.haLP.z>.3 && changed.haLP.z<.27);
  assert.ok(Math.abs(changed.elLP.distanceTo(changed.haLP)-dims.arm2*dims.scale)<1e-6);
});

test("a shared frame separates a close pair consistently after a reverse seek",()=>{
  const actor=z=>({motion:{solidContacts:true,start:{pos:[0,z],yaw:z ? Math.PI : 0},
    segs:[{t0:0,clip:"idle_alert"}]}});
  const make=()=>compileSceneTracks({duration:2,actors:{a:actor(0),b:actor(.3)}},
    [["a",{}],["b",{}]],()=>dimsForRig("d"));
  const first=make(), reverse=make();
  const at=(tracks,id,t)=>worldJoints(tracks.get(id),evalTrack(tracks.get(id),t));
  const a=at(first,"a",.5), b=at(first,"b",.5);
  assert.ok(a.headP.distanceTo(b.headP)>=2*a._dims.headR*a._dims.scale-1e-6);
  at(reverse,"a",1.8);
  const rb=at(reverse,"b",.5), ra=at(reverse,"a",.5);
  for (const key of ["headP","pelvisP","haLP","haRP"]) {
    assert.deepEqual(a[key],ra[key]);
    assert.deepEqual(b[key],rb[key]);
  }
});

const takes=process.env.H3_DEMO_TAKES;
function measure(take) {
  const read=k=>readJson(path.join(takes,take,k+".json"));
  const scene=read("scene"), cast=read("cast");
  const tracks=compileSceneTracks(structuredClone(scene),Object.entries(cast.actors),
    (_,c)=>dimsForRig(c.rig??cast.rig,c),null,read("world"));
  const holds=scene.contacts.filter(c=>c.kind==="hold");
  const y=new V(0,1,0);
  let hits=0,total=0,plants=0,slip=0,headExcess=0;
  const ids=[...tracks.keys()];
  const radius=id=>tracks.get(id).dims.headR*tracks.get(id).dims.scale;
  for (let i=0;i<Math.round(scene.duration*30);i++) {
    const t=i/30;
    const bodies=new Map(ids.map(id=>[id,worldJoints(tracks.get(id),evalTrack(tracks.get(id),t))]));
    for (const [k,a] of ids.entries()) for (const b of ids.slice(k+1)) {
      const allowed=2*Math.min(radius(a),radius(b))*contactAllowance(tracks.get(a),tracks.get(b),t);
      const distance=bodies.get(a).headP.distanceTo(bodies.get(b).headP);
      headExcess=Math.max(headExcess,radius(a)+radius(b)-allowed-distance);
    }
    for (const c of holds) {
      if (t<c.t0+(c.fade??.2) || t>=c.t1-(c.fadeOut??.25)) continue;
      const parts=bodyShells(bodies.get(c.on));
      const j=bodies.get(c.by), side=c.limb.at(-1), wrist=j["ha"+side+"P"], rotation=j._F["ha"+side+"Q"];
      const lengths=[0,.035,.07,.1,.13,.155].slice(0,c.hand==="grip" ? 4 : c.hand==="fist" ? 3 : 6);
      const inside=lengths.some(d=>{
        const p=new V(0,-d*j._dims.scale,0).applyQuaternion(rotation).applyAxisAngle(y,j._yaw).add(wrist);
        return parts.some(shell=>capsulePush(p,.016*j._dims.scale,shell,j["sh"+side+"P"])?.length()>.001);
      });
      if (inside) hits++;
      total++;
    }
    for (const c of scene.actors.constable.motion.reach) {
      if (c.t0<42 || c.t1>=48 || c.limb!=="handR" || t<c.t0+(c.fade??.2) || t>=c.t1-(c.fadeOut??.25)) continue;
      plants++;
      slip=Math.max(slip,bodies.get("constable").haRP.distanceTo(new V(...c.target)));
    }
  }
  return {hits,total,plants,slip,headExcess};
}

test("G preserves the edit, clears held bodies and transfers support across all 2,429 frames",
  {skip:!takes && "Set H3_DEMO_TAKES to an E902 demo with G"}, t=>{
    const read=v=>readJson(path.join(takes,v,"scene.json"));
    const f=read("F"),g=read("G");
    for (const a of Object.values(f.actors)) a.motion.solidContacts=true;
    assert.deepEqual(g,f);
    const before=measure("F"), after=measure("G");
    t.diagnostic(JSON.stringify({before,after}));
    assert.equal(after.total,before.total);
    assert.ok(before.total>9800 && before.hits>0);
    assert.equal(after.hits,0);
    assert.ok(after.headExcess<.001);
    assert.ok(after.plants===92 && after.slip<.01);
  });
