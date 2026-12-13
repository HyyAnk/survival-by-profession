import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import {Scene,MeshBasicMaterial} from "../../../channel/h3/vendor/three.module.js";
import "../../../channel/h3/engine/clips/index.js";
import {compileSceneTracks,evalTrack,rootAt} from "../../../channel/h3/engine/motion-track.js";
import {dimsForRig} from "../../../channel/h3/engine/motion-ik.js";
import {createWorldColliders} from "../../../channel/h3/engine/colliders.js";
import {buildWorldPrefabs} from "../../../channel/h3/engine/prefabs.js";
import {compileCrowds} from "../../../channel/h3/engine/crowd-sim.js";
import {resolveCut,shotCamAt} from "../../../channel/h3/engine/cutaway.js";
import {project} from "../projection.mjs";
import {readJson} from "../../lib/common.mjs";
import {loadEpisode} from "../episode.mjs";

const dir=process.env.H3_DEMO_PART;
const local={skip:!dir && "Set H3_DEMO_PART to the freshly directed Part"};
const fps=30;
function gym() {
  const place=loadEpisode(dir).places[1];
  const read=file=>readJson(path.join(place.dir,file+".json"));
  const first=Math.round(place.start*fps), last=Math.round((place.start+place.duration)*fps);
  return {world:read("world"),cast:read("cast"),scene:place.scene,frames:last-first,first,start:Math.round(first/fps*1000)/1000};
}

test("the protected door stays framed through the pressure beat",local,t=>{
  const {scene,world,frames}=gym();
  const shots=scene.camera.shots;
  assert.deepEqual(world.prefabs.find(p=>p.id==="gym_doors").booms,[11.4]);
  const shield=scene.items.find(i=>i.name==="long_shield").attach.at(-1);
  assert.ok(shield.mode==="world" && shield.t+shield.blend<=shots.at(-1).t0);
  assert.equal(frames,1652);
  const host=world.prefabs.find(p=>p.id==="wall_corridor_left");
  const extension=world.prefabs.find(p=>p.id==="corridor_return");
  assert.equal(extension.collider,false);
  assert.equal(extension.pos[0],host.pos[0]);
  assert.ok(Math.abs(extension.pos[2]-extension.size[2]/2-host.pos[2]-host.size[2]/2)<1e-6);
  let locked=0, inside=0, total=0;
  for(const s of shots) {
    assert.deepEqual(s.pos0,s.pos1);
    if (s.look0.every((v,i)=>s.look1[i]===v)) locked+=s.t1-s.t0;
    const cut=resolveCut(world,s);
    assert.deepEqual(cut.errors,[]);
    assert.ok(!cut.hidden.has(world.prefabs.indexOf(extension)));
    const farWall=world.prefabs.findIndex(p=>p.id==="gym_front");
    assert.ok(farWall>=0 && !cut.hidden.has(farWall));
    for(const id of ["gym_doors","wall_corridor_left"]) {
      assert.ok(s.cut.anchors.includes(id));
      assert.ok(!cut.hidden.has(world.prefabs.findIndex(p=>p.id===id)));
    }
  }
  for(let i=0;i<frames;i++) {
    const time=i/fps;
    if(time<11 || time>=42.632) continue;
    total++;
    const shot=shots.find(s=>s.t0<=time && time<s.t1);
    const cam=shotCamAt(shot,time);
    const marks=[[-7.11,1.15,0],[-7.11,1.75,-.64],[-7.11,1.75,.64]];
    if(marks.every(p=>{ const q=project(cam,p);return q && Math.abs(q.x)<.97 && Math.abs(q.y)<.97; })) inside++;
  }
  t.diagnostic(JSON.stringify({frames,inside,total,locked}));
  assert.ok(inside/total>=.85);
  assert.ok(locked/scene.duration>=.7);
});

function simulate({world,cast,scene}) {
  const tracks=compileSceneTracks(scene,Object.entries(cast.actors),(_,c)=>dimsForRig(c.rig??cast.rig,c),null,world);
  const colliders=createWorldColliders(),mat=new MeshBasicMaterial();
  const ctx={scene:new Scene(),colliders,darkMetalMat:mat,glassMat:mat,surface:()=>mat,toonMat:()=>mat};
  const door=buildWorldPrefabs(ctx,world.prefabs.filter(p=>p.id==="gym_doors")).built[0];
  const position=(id,t)=>tracks.has(id)?rootAt(tracks.get(id),t):null;
  const sim=compileCrowds({sceneSpec:scene,world,cast,actorPosFn:position,rootOf:position});
  for(const tr of tracks.values()) tr.solidsAt=()=>colliders;
  for(const z of [-1.8,1.8]) colliders.setBox("wall"+z,[-7,1.6,z],[16,3.2,.2]);
  return {tracks,update:t=>door.update(t,sim.doorState(door.id,t))};
}

test("no one-frame root jumps with moving door colliders, no orphaned crowd actors",local,t=>{
  const data=gym(), {scene,frames}=data;
  assert.equal(scene.crowds[0].count,48);
  assert.equal(scene.crowds[0].handoffs?.length??0,0);
  assert.equal(Object.keys(scene.actors).length,16);
  assert.deepEqual(new Set(scene.contacts.map(c=>c.on??c.actor)),new Set(Array.from({length:12},(_,i)=>"dead"+(i+1))));
  const {tracks,update}=simulate(data),previous=new Map();
  const max={people:0,zombies:0};
  for(let i=0;i<frames;i++) {
    const time=Math.max(0,(i+data.first)/fps-data.start);
    update(time);
    for(const [id,tr] of tracks) {
      const root=evalTrack(tr,time).root, prev=previous.get(id);
      if (prev) {
        const delta=Math.hypot(root.x-prev.x,root.z-prev.z,(root.y??0)-(prev.y??0));
        const k=tr.zombie?"zombies":"people";
        max[k]=Math.max(max[k],delta);
        assert.ok(delta<.16, id+" moved "+delta+"m at "+time);
      }
      previous.set(id,root);
    }
  }
  t.diagnostic(JSON.stringify({frames,max}));
});
