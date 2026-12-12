import test from "node:test";
import assert from "node:assert/strict";
import { Object3D, PerspectiveCamera } from "../../channel/h3/vendor/three.module.js";
import { finishPortraits, createPortrait } from "../../channel/h3/engine/portrait-detail.js";
import { createFigure3 } from "../../channel/h3/engine/rig3.js";

test("projected size, frame edges and scene capacity limit detail, speakers retain priority",()=>{
  const camera=new PerspectiveCamera(45,16/9,.01,200);
  const cast=Array.from({length:24},(_,i)=>{
    const head=new Object3D();
    head.position.z=-2-i*.02;
    return {head,root:head,portraitPending:true,finishPortrait(d){this.detail=d;}};
  });
  cast[21].head.position.z=-50;
  cast[22].speaking=true;
  cast[23].head.position.x=100;
  finishPortraits(cast,camera);
  assert.equal(cast.filter(f=>f.detail==="full").length,9);
  assert.equal(cast.filter(f=>f.detail==="medium").length,10);
  assert.equal(cast[21].detail,"far");
  assert.equal(cast[22].detail,"full");
  assert.equal(cast[23].detail,"hidden");
  camera.position.z=40;
  finishPortraits(cast,camera);
  assert.equal(cast[0].detail,"far");
  camera.position.z=0;
  finishPortraits(cast,camera);
  assert.equal(cast[0].detail,"full");
});

test("medium portraits reuse a single canvas and skip subpixel changes",()=>{
  let draws=0;
  const paint=createPortrait(()=>null,(_,level,d)=>{draws++; return {map:d.map || {},level};});
  const a=paint("calm",0,{gazeX:.2},null,"medium");
  assert.equal(a,paint("calm",0,{gazeX:1.8},null,"medium"));
  assert.equal(draws,1);
  assert.equal(paint("calm",2,{gazeX:2},null,"full").map,a.map);
  assert.equal(draws,2);
});

test("expression, acting and speech together upload once on the final camera pass",()=>{
  let clear=0;
  const ctx=new Proxy({}, {get:(_,k)=>()=>{ if(k==="clearRect")clear++; }});
  globalThis.document={createElement:()=>({getContext:()=>ctx})};
  try {
    const f=createFigure3({build:"broad"},{cinematic:true});
    f.setExpr("worried",{});
    const map=f.faceMat.map;
    f.beginPortrait();
    f.setExpr("panic",{});
    f.setLife({blink:.4,gazeX:5,gazeY:2});
    f.setTalk(3);
    assert.equal(clear,0);
    f.finishPortrait("full");
    assert.equal(clear,1);
    assert.equal(f.faceMat.map,map);
    f.beginPortrait();
    f.setExpr("dead_closed");
    f.finishPortrait("far");
    assert.notEqual(f.faceMat.map,map);
  } finally { delete globalThis.document; }
});
