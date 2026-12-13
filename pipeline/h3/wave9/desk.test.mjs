import test from "node:test";
import assert from "node:assert/strict";
import { fixture } from "./fixture.mjs";
import { DESK } from "../../../channel/h3/engine/clips/desk.js";
import { movingChairs } from "../../../channel/h3/engine/desk-contact.js";
import { Vector3 } from "../../../channel/h3/vendor/three.module.js";
const desk=(height,edge=.31)=>({kind:"seat",height:.42,table:{height,edge}});
test("desks validate reach and underside at compile time",()=>{
  for (const support of [desk(.54),desk(1.7),desk(.74,.9),desk(.72,NaN)])
    assert.throws(()=>fixture("desk_type",support),/able|knee/);
});
test("wrist height follows top, typing releases alternate hands, napping clears the top",()=>{
  for(const height of [.7,.76,.84]) for(const {name,dur,slide,stand} of DESK) {
    if (slide) continue;
    const play=fixture(name,stand?undefined:desk(height));
    for(let i=0;i<20;i++) {
      const {j,D}=play(i*dur/20), top=stand?.76:height;
      assert.ok(j.headP.y-D.headR*D.scale>top-.002,name);
      for(const k of name==="desk_one_hand"?["haRP"]:["haLP","haRP"]) {
        assert.ok(j[k].y-D.handR*D.scale>top-.003,name+" "+k);
      }
      if(name==="desk_palms") assert.ok(Math.abs(j.haRP.y-D.handR*D.scale-top)<.002);
      if(name==="desk_type") assert.ok(Math.abs(j.haRP.y+j.haLP.y-2*top-(2*D.handR+.026)*D.scale)<.002);
    }
  }
});
test("chair follows the same eased path as pelvis and rewinds with its collider",()=>{
  const support={kind:"seat",at:[0,.42,-.46],travel:.19,chair:"c"};
  const play=fixture("desk_pull_in",support);
  const group={position:new Vector3()};
  const seg={t0:0,clip:DESK.find(c=>c.name==="desk_pull_in"),rate:1,support};
  let box;
  const step=movingChairs(new Map([["a",{segs:[seg]}]]),new Map([["c",{group}]]),{setObb:(_,p)=>box=p});
  for(const t of [0,1,2,.66,0]) {
    step(t);
    assert.ok(Math.abs(play(t).j.pelvisP.z-group.position.z)<.0001);
    assert.ok(play(t).j.anLP.distanceTo(play(0).j.anLP)<.0001);
    assert.equal(group.position.z,box[2]);
  }
});
