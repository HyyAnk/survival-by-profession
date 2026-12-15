import assert from "node:assert/strict";
import test from "node:test";
import { installRigAssets } from "../../headless-rig.mjs";
import { rigAsset, rigAssetsFor } from "../../../../channel/h3/engine/assets.js";
import { getClip } from "../../../../channel/h3/engine/clips/index.js";
import { dimsFromFig } from "../../../../channel/h3/engine/motion-ik.js";
import { compileTrack, evalTrack, trackEvents } from "../../../../channel/h3/engine/motion-track.js";
import { createFigure3 } from "../../../../channel/h3/engine/rig3.js";
import { createTurns } from "../../../../channel/h3/engine/turn.js";

const figure = (cfg={}) => createFigure3(cfg, {cinematic:true,groupedHands:true});
const turn = (fig,track) => createTurns({},new Map([["actor",fig]]),new Map([["actor",track]]));
const trackFor = (fig,segs,duration) => compileTrack({segs},{duration,dims:dimsFromFig(fig),seed:1});
const extraClaws = (cfg,spec) => rigAssetsFor([["actor",cfg]],{actors:{actor:spec}})
  .filter(asset=>asset.startsWith("claw_")).sort();

test("preload reaches both zombie clips and living turn clips without inflating ordinary motion",()=>{
  const variants=["claw_limp","claw_reach"];
  const motion={segs:[{clip:"walk"}]};
  assert.deepEqual(extraClaws({},{motion}),[]);
  assert.deepEqual(extraClaws({zombie:true},{motion}),variants);
  assert.deepEqual(extraClaws({zombie:true},{tracks:[{hands:{R:"flat"}}]}),variants);
  for(const clip of ["turn_fast","turn_slow","turn_wake"]) {
    const segs=[{clip}];
    for(const layer of [{segs},{upper:segs},{layers:[{segs}]}])
      assert.deepEqual(extraClaws({},{motion:layer}),variants);
  }
});

// The GLB cache is populated progressively in this isolated test process.
test("the procedural claw keeps both living hands covered without any downloaded models",async t=>{
  t.after(await installRigAssets([]));
  const fig=figure(), turns=turn(fig,trackFor(fig,[{t0:0,clip:"turn_fast"}],3));
  for(const time of [1.3,1.29,2,.1]) {
    turns.applyHands(time);
    for(const side of ["L","R"]) {
      const [living,dead]=fig["hand"+side].children;
      assert.equal(living.visible,time<1.3);
      assert.equal(dead.children.filter(node=>node.visible).length,time<1.3?0:1);
    }
    turns.apply(time);
    for(const side of ["L","R"]) {
      const [living,dead]=fig["hand"+side].children;
      assert.equal(living.visible,time<1.3);
      assert.equal(dead.visible,time>=1.3);
      const meshes=[];
      dead.traverseVisible(o=>{if(o.isMesh)meshes.push(o);});
      assert.equal(meshes.length>0,time>=1.3);
    }
  }
});

function expectClaw(fig,side,asset) {
  const [living,dead]=fig["hand"+side].children;
  assert.equal(living.visible,!asset);
  assert.equal(dead.visible,!!asset);
  if(!asset) return;
  assert.equal(dead.scale.x,side==="R"?-1:1);
  const surfaces=[];
  dead.traverseVisible(o=>{if(o.isMesh) surfaces.push(o.geometry);});
  assert.deepEqual(surfaces.map(g=>g.uuid),Object.values(rigAsset(asset)).map(g=>g.uuid));
}

test("all three transformations swap on the clip event and stay reversible at different rates",async t=>{
  t.after(await installRigAssets(["fist","hand","claw","claw_reach","claw_limp"]));
  for(const name of ["turn_fast","turn_slow","turn_wake"]) {
    const fig=figure();
    const track=trackFor(fig,[{t0:0,clip:name,rate:1.25}],getClip(name).dur+1);
    const at=trackEvents(track).find(e=>e.name==="turn_dead").t;
    const turns=turn(fig,track);
    assert.equal(turns.isDead("actor",at),true);
    assert.equal(turns.isDead("somebody",at),false);
    for(const time of [at+.2,at-.001,at,at-.01]) {
      const frame=evalTrack(track,time);
      fig.setHands(frame.hands);
      fig.setExpr(frame.expr);
      turns.apply(time);
      assert.equal(turns.isDead("actor",time),time>=at);
      for(const side of ["L","R"]) {
        expectClaw(fig,side,time<at?null:frame.hands==="spread"?"claw_reach":"claw");
        if(time<at) assert.ok(fig.handShape(side,frame.hands).visible);
      }
    }
  }
});

test("the same sampled hand cues work on both original and newly turned zombies",async t=>{
  t.after(await installRigAssets(["fist","hand","claw","claw_reach","claw_limp"]));
  const fig=figure(), native=figure({zombie:true});
  const track=trackFor(fig,[{t0:0,clip:"turn_fast"},{t0:2.6,clip:"z_idle"},
    {t0:3.8,clip:"z_rail_claw"},{t0:5.5,clip:"z_dead_still"}],8);
  const turns=turn(fig,track);
  assert.equal(turn(native,track),null);
  for(const [time,L,R] of [[4.5,"reach","claw"],[6,"limp","limp"],[3.2,"claw","claw"],
    [1.4,"reach","reach"],[4.5,"reach","claw"]]) {
    const frame=evalTrack(track,time);
    for(const f of [native,fig]) {
      f.setHands(frame.hands);
      f.setExpr(frame.expr);
    }
    turns.apply(time);
    assert.deepEqual(native.getHands(),{L,R});
    for(const [side,shape] of Object.entries({L,R}))
      expectClaw(fig,side,shape==="claw"?"claw":"claw_"+shape);
  }
  fig.setHandSide("R","limp");
  turns.apply(4.5);
  expectClaw(fig,"R","claw_limp");
  expectClaw(fig,"L","claw_reach");
});
