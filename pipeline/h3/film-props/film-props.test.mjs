import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { Group, Scene, Vector3 } from "../../../channel/h3/vendor/three.module.js";
import { createSceneItems, getAnchorWorld, makeItem } from "../../../channel/h3/engine/items.js";
import { stopwatchFace } from "../../../channel/h3/engine/stopwatch.js";
import { proposal, reviewRefs, stageProps } from "./catalog.mjs";
import { prepareProps } from "./e047.mjs";
import * as stopwatch from "./models/stopwatch.mjs";
import * as megaphone from "./models/megaphone.mjs";
import * as bus from "../../../channel/atlas/kit/models/bus.mjs";
import * as paperwork from "../../../channel/atlas/kit/models/paperwork.mjs";

const palette = JSON.parse(fs.readFileSync(new URL("../../../channel/atlas/kit/palette.json",import.meta.url)));
const kit = {palette,LIB:{stopwatch,megaphone,bus,paperwork}};
function fixture() {
  return {
    compiled:{filmProps:[{prop:"timer",id:"stopwatch",variant:"meet",sha256:proposal("stopwatch").hash,status:"review"}]},
    items:[{name:"timer",id:"stopwatch",params:{variant:"meet",state:"new"},attach:[
      {t:1,mode:"hand",actor:"nell",hand:"L"},
      {t:2,mode:"stow",actor:"you",mount:"wrist_l",mountAnchor:"wrist"},
    ]}],
  };
}

test("only registered review items with exact hashes and unique identities are staged",t=>{
  assert.equal(reviewRefs({items:[{id:"paperwork"}]}).size,0);
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),"film-props-"));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  fs.mkdirSync(path.join(dir,"models"));
  const file=path.join(dir,"items.json");
  fs.writeFileSync(file,'{"models":[]}');
  const refs=reviewRefs(fixture());
  assert.throws(()=>stageProps(dir,new Map([["stopwatch","old"]])),/Stale/);
  stageProps(dir,refs);
  assert.deepEqual(JSON.parse(fs.readFileSync(file)).models.map(m=>m.id),["stopwatch"]);
  assert.deepEqual(fs.readFileSync(path.join(dir,"models/stopwatch.mjs")),fs.readFileSync(proposal("stopwatch").file));
  assert.throws(()=>stageProps(dir,refs),/already owns/);
  assert.throws(()=>proposal("../arbitrary"),/Unknown/);
  for (const change of [
    s=>s.items.push(s.items[0]), s=>s.items[0].params.state="bogus", s=>s.items[0].params.variant="unknown",
    s=>s.compiled.filmProps[0].sha256="old", s=>s.compiled.filmProps=[], s=>s.items[0].at={},
    s=>s.compiled.filmProps[0].status="approved",
  ]) {
    const scene=fixture();
    change(scene);
    assert.throws(()=>reviewRefs(scene),/film prop/i);
  }
});

test("locked episode required even when the two prop IDs match",async()=>{
  await assert.rejects(prepareProps({episode_id:"H3-E047"},[]),/stale/);
});

test("watch hides before pickup and returns to the left wrist after backwards seek",()=>{
  const figures=new Map();
  for (const actor of ["you","nell"]) {
    const root=new Group(), handL=new Group(), handR=new Group();
    root.add(handL,handR);
    root.position.set(actor==="you"?3:1,0,0);
    handL.position.set(-0.3,1,0.2);
    handL.rotation.z=0.44;
    figures.set(actor,{root,handL,handR});
  }
  const api=createSceneItems({sceneSpec:fixture(),figures,scene:new Scene(),itemKit:kit});
  const entry=api.byName.get("timer");
  for (const t of [3,1.2,0,2.2]) {
    api.update(t);
    assert.equal(entry.wrapper.visible,t>=1);
    if (t<1) continue;
    assert.equal(entry.active.actor,t<2?"nell":"you");
    if (t>=2) {
      const target=figures.get("you").handL.localToWorld(new Vector3(0,0.03,0));
      const centre=new Vector3();
      assert.ok(getAnchorWorld(entry.item,"wrist",centre));
      assert.ok(centre.distanceTo(target)<1e-6);
    }
  }
});

test("carried loudhailer clears a hanging arm and follows the actor's facing",()=>{
  const root=new Group(), handL=new Group();
  root.add(handL);
  root.rotation.y=0.8;
  handL.rotation.x=-1;
  const sceneSpec={items:[{name:"depot_horn",id:"megaphone",params:{variant:"depot",state:"worn"},
    attach:[{t:0,mode:"hand",actor:"hale",hand:"L"},{t:2,mode:"world",pos:[1,0.11,2]}]}]};
  const api=createSceneItems({sceneSpec,scene:new Scene(),figures:new Map([["hale",{root,handL}]]),itemKit:kit});
  const entry=api.byName.get("depot_horn");
  api.update(3);
  assert.deepEqual(entry.wrapper.position.toArray(),[1,0.11,2]);
  api.update(1);
  assert.ok(entry.wrapper.quaternion.angleTo(root.quaternion)<1e-6);
});

test("LCD tracks the story cut and flashes only at the alarm, independent of seek order",()=>{
  const spec={start:2,seconds:600,jump:6,alarm:16};
  assert.equal(stopwatchFace(spec,16).flash,true);
  assert.equal(stopwatchFace(spec,16.3).flash,false);
  assert.equal(stopwatchFace(spec,23).text,"00:00");
  assert.equal(stopwatchFace(spec,5).text,"09:57");
  assert.equal(stopwatchFace(spec,6).text,"00:10");
  assert.equal(stopwatchFace({start:1,seconds:1200},1).text,"20:00");
  assert.equal(stopwatchFace({running:5},6).text,"RUN");
});

test("coach placard and marker palette are isolated from other instances",()=>{
  const coach=routeNumber=>makeItem(kit,"bus",{params:{variant:"coach",routeNumber,seed:6}});
  assert.equal(coach(6).group.getObjectByName("coach-number-6").children.length,7);
  assert.equal(coach(undefined).group.getObjectByName("coach-number-6"),undefined);
  const marker=finish=>makeItem(kit,"paperwork",{params:{variant:"marker",seed:4,finish}});
  const normal=marker(), special=marker("black-white-cap");
  assert.notEqual(normal.group.children[0].material.color.getHex(),special.group.children[0].material.color.getHex());
  assert.equal(normal.group.children[0].material.color.getHex(),marker().group.children[0].material.color.getHex());
});
