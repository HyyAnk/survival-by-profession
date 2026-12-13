import test from "node:test";
import assert from "node:assert/strict";
import { compileCrowds } from "../../channel/h3/engine/crowd-sim.js";
import { variantIndex } from "../../channel/h3/engine/crowd-identity.js";
import { memberLook } from "../../channel/h3/engine/crowd-wardrobe.js";
import { STREET_CUTS } from "../../channel/h3/engine/zombie-looks.js";

test("a line of neighbours in one dye lot avoids adjacent identical cuts, including on promotion", () => {
  for (const outfit of [undefined,"nurse"]) {
    const members = Array.from({length:48},(_,i)=>({pos:[.85*i,0],shirt:"#355681",outfit}));
    const spawn = () => compileCrowds({world:{},sceneSpec:{duration:1,crowds:[{
      id:"queue",members,handoffs:[{member:7,actor:"featured",at:.8}]
    }]}});
    const sim = spawn();
    const jaw = m => outfit ? memberLook(m).zMouth : variantIndex(m,STREET_CUTS);
    const cuts = sim.members.map(jaw);
    assert.deepEqual(spawn().members.map(jaw),cuts);
    assert.equal(sim.handoffPose("featured").look.zMouth,cuts[7]);
    for (let i=1;i<cuts.length;i++) {
      assert.notEqual(cuts[i],cuts[i-1]);
      assert.equal(sim.members[i].shirt,"#355681");
    }
  }
});
