import test from "node:test";
import assert from "node:assert/strict";
import { AGENT_RADIUS, WALL_REACH_DEAD, compileCrowds, extractObstacles } from "../../../channel/h3/engine/crowd-sim.js";
import { crowdIssues } from "./gates.mjs";

const wall = (id,x,z,w,d) => ({ id,type:"wall_box",size:[w,3,d],pos:[x,1.5,z] });
const opening = { ...wall("front",0,2.7,3.6,.22),openings:[{x:.12,y:0,w:.94,h:2.1}] };
const probe = { id:"probe",kind:"dead",count:40,seed:1211,pace:"z_chase",
  spawn:{box:[-1.08,.72,1.08,1.98]},target:[0,3.7] };
const compile = (world, crowd = probe) => compileCrowds({world,sceneSpec:{duration:4,crowds:[crowd]}});

test("dense crowd stays clear of the wall face and jamb after furniture contacts, smoothing and seek", () => {
  const world = { prefabs:[
    opening, wall("left",-1.8,1.35,.22,2.7), wall("right",1.8,1.35,.22,2.7), wall("back",0,0,3.6,.22),
    {id:"door",type:"hinged_door",pos:[.12,0,2.7],width:.94,state:"closed"},
    {id:"cupboard",type:"dressing",colliders:[{p:[1.45,.65,1.65],s:[.43,1.3,1.7]}]},
  ] };
  assert.deepEqual(crowdIssues(world,{id:"bay",rect:[-1.8,0,1.8,2.7]}),[]);
  const sim = compile(world), walls = extractObstacles(world).solids.filter(s=>s.wall);
  assert.equal(sim.count,40);
  assert.equal(new Set(sim.members.map(m=>[m.x0,m.z0].join(","))).size,40);
  const first = sim.evalMember(5,1/30);
  for (let frame=120; frame>=0; frame--) for (let i=0; i<sim.count; i++) {
    const {x,z} = sim.evalMember(i,frame/30);
    for (const w of walls) {
      const horizontal = w.maxX-w.minX >= w.maxZ-w.minZ;
      const face = horizontal ? x>w.minX && x<w.maxX : z>w.minZ && z<w.maxZ;
      const pad = AGENT_RADIUS + (face ? WALL_REACH_DEAD : 0) - .001;
      if (x>w.minX-pad && x<w.maxX+pad && z>w.minZ-pad && z<w.maxZ+pad)
        assert.fail(`agent ${i} inside ${w.id} at frame ${frame}`);
    }
  }
  assert.deepEqual(sim.evalMember(5,1/30),first);
});

test("a narrow open jamb admits distinct spawns, a fully blocked area fails explicitly", () => {
  const world = {prefabs:[opening]};
  const narrow = compile(world,{...probe,count:2,spawn:{box:[-.05,2.65,.29,2.75]}});
  assert.notEqual(narrow.members[0].x0,narrow.members[1].x0);
  assert.ok(narrow.members.every(m=>Math.abs(m.x0-.12)<.18));
  assert.throws(()=>compile(world,{...probe,spawn:{box:[1,2.65,1.3,2.75]}}),/No clear spawn point.*probe/);
});
