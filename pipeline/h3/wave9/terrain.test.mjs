import test from "node:test";
import assert from "node:assert/strict";
import { fixture } from "./fixture.mjs";
import { GROUND_REST } from "../../../channel/h3/engine/clips/ground-rest.js";
import { bodySpheres } from "../../../channel/h3/engine/motion-ik.js";

test("body clears compound terrain in world space for different headings",()=>{
  const surfaceAt=(x,z)=>.15*x+.18*z+.35;
  for(const yaw of [0,1.12,-2.5]) for(const name of ["lie_prone","lie_left","lie_supine",...GROUND_REST.filter(c=>c.support.kind==="ground").map(c=>c.name)]) {
    const {j,D,root}=fixture(name,undefined,{surfaceAt,yaw})(.6);
    for(const [k,p,r] of bodySpheres(j._F,D)) {
      const x=root.x+D.scale*(Math.cos(root.yaw)*p.x+Math.sin(root.yaw)*p.z);
      const z=root.z+D.scale*(-Math.sin(root.yaw)*p.x+Math.cos(root.yaw)*p.z);
      assert.ok(root.y+D.scale*(p.y-r*Math.hypot(1,.15,.18))>=surfaceAt(x,z)-.001,name+" "+k);
    }
  }
});
test("rough ground and excessive slope require a new mark",()=>{
  assert.throws(()=>fixture("lie_left",undefined,{surfaceAt:(x,z)=>z>.6?.23:0})(.15),/Uneven/);
  assert.throws(()=>fixture("ground_slope",{kind:"ground",slope:[.7,0]}),/slope/);
});
test("crossed ankles, supporting palms, room under table and curb",()=>{
  const {j}=fixture("ground_cross")(0);
  assert.ok(j.anLP.x<j.anRP.x && j.knLP.x>j.knRP.x);
  const hands=fixture("ground_hands")(0);
  assert.ok(Math.abs(hands.j.haLP.y-hands.D.handR*hands.D.scale)<.003);
  const low=fixture("ground_under_table")(0);
  assert.ok(low.j.headP.y+low.D.headR*low.D.scale<.7);
  assert.ok(fixture("ground_curb")(0).j.pelvisP.y<.3);
});
