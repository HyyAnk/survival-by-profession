import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { analyzeH3Foley, buildH3Foley } from "./fx-foley.mjs";
import { simulateCrowds } from "./compile/crowd-audit.mjs";
import { posedTracks } from "./compile/cinematic-view.mjs";
import { evalTrack } from "../../channel/h3/engine/motion-track.js";

const glass = {name:"glass-break",at:.7,source:[3.1,-.62],radius:14.5};
function stage({motion={},door={},group={},sfx=[glass],actor={},time,sky}={}) {
  const world={sky,prefabs:[
    {type:"wall_box",pos:[0,1.42,0],size:[.24,2.84,22],openings:[{x:-1.85,y:0,w:1.65,h:2.38}]},
    {type:"hinged_door",id:"hall",pos:[0,0,1.85],rotY:Math.PI/2,width:1.65,state:"closed",...door},
  ]};
  const dead={motion:{start:{pos:[-3.1,-.25],yaw:-.6},segs:[{t0:0,clip:"z_idle"}],...motion},...actor};
  const crowds=[{id:"aisle",seed:53,members:[{pos:[-4.7,.7],yaw:-1.5}],...group}];
  const pos=[-2,1.5,4],look=[-.3,1,1.8];
  const camera={shots:[{t0:0,t1:12,pos0:pos,pos1:pos,look0:look,look1:look}]};
  const scene={actors:{dead},duration:12,camera,crowds,sfx,time};
  return {world,scene,cast:{actors:{dead:{zombie:true,rig:"d"}}},epDir:process.cwd()};
}
const simulate = ({scene,cast,world}) => simulateCrowds(scene,cast,world);
const track = ({scene,cast,world}) => posedTracks(scene,cast,world).get("dead");
const scratches = async data => (await analyzeH3Foley(data)).cues.filter(c=>c.k==="scratch");

test("two material-specific strokes follow the real contact on both clocks",async()=>{
  for (const material of ["wood","metal"]) {
    const data=stage({door:{impactMaterial:material},time:{hold:.3,speed:.75}});
    const tr=track(data), cues=await scratches(data);
    assert.equal(cues.length,2);
    assert.notEqual(cues[0].name,cues[1].name);
    assert.deepEqual(cues,await scratches(data));
    for (const [i,c] of cues.entries()) {
      assert.equal(c.material,material);
      assert.ok(Math.abs(c.at-(.3+c.stageAt/.75))<.002);
      assert.ok(Math.abs(c.seconds-[.42,.34][i]/.75)<.002);
      const reach=evalTrack(tr,c.stageAt+.02).reaching.handL;
      assert.ok(reach.w===1 && reach.gap<.003);
    }
  }
});

test("opening, another sound or an exit ends a stroke and cancels the next one",async()=>{
  for (const opts of [{door:{openAnim:{openStart:4.6,openDur:.8}}},
    {sfx:[glass,{...glass,at:4.6,source:[-4,2]}]},{actor:{hideAt:4.6}}]) {
    const cues=await scratches(stage(opts));
    assert.equal(cues.length,1);
    assert.ok(Math.abs(cues[0].at+cues[0].seconds-4.6)<.002);
  }
  for (const opts of [{motion:{scratch:false}},{door:{glass:true}},{door:{foley:false}},
    {actor:{foley:false}},{actor:{hideAt:4}},{sfx:[]},
    {sfx:[glass,{name:"claw-scrape-metal",at:4.3,dur:1.1}]}])
    assert.deepEqual(await scratches(stage(opts)),[]);
});

test("only nearby, free crowd listeners turn to the leaf and the original listener keeps its route",()=>{
  const motion={scratchRadius:6},door={openAnim:{openStart:5.34,openDur:.86}};
  const data=stage({motion,door}), sim=simulate(data), tr=track(data), silent=track(stage({door}));
  const early=sim.evalMember(0,4.3), turn=sim.evalMember(0,4.65);
  assert.equal(early.attention,null);
  assert.ok(turn.attention.yaw>.4 && Math.abs(turn.x-early.x)<.01);
  assert.ok(sim.evalMember(0,7).x>-3);
  const found=sim.evalMember(0,10);
  assert.ok(Math.hypot(found.x,found.z-1.85)<.55);
  assert.deepEqual(sim.evalMember(0,4.65),turn);
  for(const t of [3.3,4.4,5,6.4,8,10]) assert.deepEqual(evalTrack(tr,t),evalTrack(silent,t));
  for (const opts of [{},{motion:{scratchRadius:3}},{motion:{scratchRadius:0}},
    {motion,group:{hearing:false}},{motion,group:{stir:false}},{motion:{...motion,scratch:false}}])
    assert.ok(Math.abs(simulate(stage(opts)).evalMember(0,8).x+4.7)<.01);
  for(const scratchRadius of [-1,Infinity,"6",null]) assert.throws(()=>track(stage({motion:{scratchRadius}})),/scratchRadius/);
});

test("manual audio and muted Foley leave the physical stimulus intact",async()=>{
  const data=stage({motion:{scratchRadius:6},sfx:[glass,{name:"dead-fingers-scrape",at:4.35}]});
  assert.deepEqual(await scratches(data),[]);
  data.scene.foley=false;
  assert.ok(simulate(data).evalMember(0,8).x>-2);
});

test("the mastered WAV contains two audible scrapes separated by a quiet gap",async t=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),"h3-scratch-"));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  const outFile=path.join(dir,"foley.wav");
  for (const impactMaterial of ["metal","wood"]) {
    const args={...stage({door:{impactMaterial}}),epDir:dir,outFile};
    const result=await buildH3Foley(args);
    assert.equal(result.byKind.scratch,2);
    assert.equal(result.cached,false);
    assert.equal((await buildH3Foley(args)).cached,true);
    const wav=spawnSync("ffmpeg",["-v","error","-i",outFile,"-ac","1","-ar","16000","-f","s16le","-"]);
    assert.equal(wav.status,0,wav.stderr.toString());
    const pcm=new Int16Array(wav.stdout.buffer,wav.stdout.byteOffset,wav.stdout.length/2);
    const peak=(a,b)=>Math.max(...pcm.subarray(a*16000,b*16000).map(Math.abs));
    assert.ok(peak(4.41,4.77)>250 && peak(4.98,5.26)>250);
    assert.ok(peak(4.82,4.94)<10);
  }
});
