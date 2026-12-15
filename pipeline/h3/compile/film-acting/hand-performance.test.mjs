import assert from "node:assert/strict";
import test from "node:test";
import * as itemsApi from "../../../../channel/h3/engine/items.js";
import {handSchedule, usesHumanHands} from "../../../../channel/h3/engine/hand-performance.js";

test("archived stages keep their original hand selection and reviews require the grouped rig",()=>{
  assert.equal(usesHumanHands({}),false);
  assert.equal(usesHumanHands({handModel:"grouped"}),true);
  assert.equal(usesHumanHands({handModel:"classic"}),false);
  assert.equal(usesHumanHands({filmActing:{hold:{fingers:{}}}}),true);
  assert.throws(()=>usesHumanHands({handModel:"other"}));
  assert.throws(()=>usesHumanHands({handModel:"classic",filmActing:{hands:"grouped"}}));
});

test("directed clasps require a matching hand or shoulder and preserve plain holds",()=>{
  const base={kind:"hold",by:"a",on:"b",limb:"handL",point:"handR",hand:"grip"};
  const read=(update,handModel="grouped")=>usesHumanHands({handModel,contacts:[{...base,...update}]});
  assert.equal(read({},"classic"),false);
  assert.equal(read({clasp:"interlace"}),true);
  assert.equal(read({clasp:"wrist",limb:"handR",point:"handL"}),true);
  assert.equal(read({clasp:"shoulder",point:"shoulderR",hand:"open"}),true);
  assert.throws(()=>read({clasp:"wrist"},"classic"),/requires grouped/);
  for(const change of [{clasp:"unknown"},{clasp:"shoulder"},{point:"handL"},{offset:[.01,0,0]},
    {kind:"other"},{keepHand:true},{on:"a"},{hand:"open"},{clasp:null}])
    assert.throws(()=>read({clasp:"interlace",...change}),/contacts\[0\]/);
});

const actor=()=>({root:{visible:true}});
function ownerAt(overrides) {
  const figures=new Map([["a",actor()],["b",actor()]]);
  const {sample,busy}=handSchedule({scene:{},figures,itemsApi,...overrides});
  return t=>{
    sample(t);
    return ["a","b"].flatMap(id=>["L","R"].filter(side=>busy(id,side)).map(side=>id+side));
  };
}

test("handoff reserves the outgoing wrist during a blend, then frees it even on reverse seek",()=>{
  const entry={spec:{hideAt:6},states:[{t:1,actor:"a",hand:"L"},
    {t:2,actor:"b",hand:"R",mode:"hand",blend:.3},{t:3,actor:"b",mode:"stow",mount:"wrist_l"},
    {t:4,actor:"a",mode:"hand",twoHand:[[4,0],[5,1]]}]};
  const read=ownerAt({sceneItems:{entries:[entry]}});
  for(const [t,want] of [[0,[]],[1,["aL"]],[2.1,["aL","bR"]],[2.3,["bR"]],[3,[]],
    [4,["aR"]],[5,["aL","aR"]],[6,[]],[2.1,["aL","bR"]],[.5,[]]]) assert.deepEqual(read(t),want);
});

test("implicit support needs a real grip, explicit ownership survives missing anchors",()=>{
  const item={meta:{twoHand:true},anchor:name=>name==="other" ? {pos:[0,0,0]} : null};
  const entry={spec:{},item,states:[{t:0,actor:"a",hand:"R"},
    {t:1,actor:"a",hand:"R",supportGrip:"other"},{t:2,actor:"a",hand:"L",twoHand:true}]};
  const read=ownerAt({wave7Items:{entries:[entry]}});
  assert.deepEqual(read(0),["aR"]);
  assert.deepEqual(read(1),["aL","aR"]);
  assert.deepEqual(read(2),["aL","aR"]);
  assert.deepEqual(read(.5),["aR"]);
});

test("busy hands include attachment layers, explicit contact, hidden actors and transformation",()=>{
  const figures=new Map([["a",actor()],["b",actor()]]);
  const read=ownerAt({figures,turns:{isDead:(id,t)=>id==="a" && t>=5},
    scene:{ik:[{t0:0,t1:1,actor:"a",side:"R"}],rehearsal:[{t0:1,t1:2,kind:"pull",actor:"a",other:"b",side:"L"}]},
    wave7Items:{entries:[{spec:{},states:[{t:2,mode:"wrists",actor:"b"},{t:3,mode:"hidden"}]}],
      grip2Windows:[{t0:3,t1:4,actor:"b",hand:"L"}]}});
  assert.deepEqual(read(.2),["aR"]);
  assert.deepEqual(read(1),["aL","bR"]);
  assert.deepEqual(read(2),["bL","bR"]);
  assert.deepEqual(read(3),["bL"]);
  assert.deepEqual(read(5),["aL","aR"]);
  assert.deepEqual(read(4),[]);
  figures.get("a").heldItems=[{visible:true,userData:{hand:"L",opts:{twoHand:false}}}];
  figures.get("b").root.visible=false;
  assert.deepEqual(read(4),["aL","bL","bR"]);
});
