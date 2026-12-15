import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import {pathToFileURL} from "node:url";
import {test} from "node:test";
import {roomRoot,video} from "../registry/roots.mjs";
import {compareFeatures,featureIndex} from "../registry/discovery/features.mjs";
import {advice} from "../router/advice.mjs";
import {sample,sandbox} from "./writing-fixture.mjs";
import {verifyDemoEngine} from "../../pipeline/h3/demo-source.mjs";
import {analyze,brief,feedback} from "../../pipeline/h3/bridge/index.mjs";
import {compilerCode,compilerUses,demoEvidence} from "../../pipeline/h3/bridge/evidence.mjs";
import {hash,seal} from "../../pipeline/h3/bridge/packet.mjs";

const id = "H3-E999";
const locked = sample().replaceAll("BEL-pier","BEL-aquarium")
  .replace("status: draft","status: locked\nlocked_on: 2026-12-14");
const source = {id,rev:5,approval:"fixture",lock:"fixture",sha256:hash(locked)};
const notes = {draftHash:source.sha256,scenes:[{n:1,intent:"Giữ bí mật.",features:[
  {id:"dialogue",priority:"story",line:"s1_002"},{id:"signal_lamp",priority:"optional"}]}]};
const app = path.join(roomRoot(),"tools/bridge.mjs");

test("A8.4 writer brief uses live evidence, Vietnamese and selective agent guidance",()=>{
  const result = brief();
  assert.deepEqual(result.entries.map(e=>e.id),featureIndex().capabilities);
  assert(result.entries.every(e=>e.label && e.idea && e.limit));
  assert.equal(brief("mẤt ĐIỆN").entries[0].id,"disaster");
  assert.equal(brief("may quay").entries[0].id,"shots");
  assert.equal(brief("bOi").entries[0].id,"swim");
  const hands = brief("bàn tay").entries.find(e=>e.id==="hands");
  assert.equal(hands.level,"compiler");
  assert.match(hands.limit,/ngón trỏ.*ngón cái/);
  assert.equal(brief("đan ngón").entries[0].id,"hands");
  const acting = brief("diễn xuất xuyên cảnh").entries[0];
  assert.equal(acting.id,"performance");
  assert.equal(acting.level,"compiler");
  assert.equal(brief("đám đông").entries.find(e=>e.id==="crowd").level,"compiler");
  assert.equal(brief("Automated Film QA").entries.find(e=>e.id==="film-qa").level,"compiler");
  assert.deepEqual(brief("no-such-id").entries,[]);
  const lookup = spawnSync(process.execPath,[app,"brief","thoi tiet"],{encoding:"utf8",env:{...process.env,SBP_REPO:video}});
  assert.equal(lookup.status,0,lookup.stderr);
  assert.equal(JSON.parse(lookup.stdout).entries[0].id,"sky");
  const offline = spawnSync(process.execPath,[app,"brief"],{encoding:"utf8",env:{...process.env,SBP_REPO:app}});
  assert.equal(offline.status,1);
  assert.match(offline.stderr,/SBP_REPO/);
  assert.equal(offline.stdout,"");
  for (const task of ["story.create","story.write","story.revise"]) assert.match(advice(task),/bridge\.mjs brief/);
  assert.doesNotMatch(advice("story.review"),/bridge\.mjs/);
  assert.match(advice("Khả năng mới của H3"),/script\.bridge/);
  assert.match(advice("Đối chiếu gói H3"),/script\.needs/);
});

test("A8.4 an unchanged Room reads a new capability, integration loss and retirement from a relocated V",t=>{
  const {root} = sandbox(t);
  const put = (file,body)=>{
    const destination = path.join(root,file);
    fs.mkdirSync(path.dirname(destination),{recursive:true});
    fs.writeFileSync(destination,body);
  };
  const bridge = "pipeline/h3/bridge";
  fs.cpSync(path.join(video,bridge),path.join(root,bridge),{recursive:true});
  fs.cpSync(path.join(video,"pipeline/h3/demo-source.mjs"),path.join(root,"pipeline/h3/demo-source.mjs"));
  // Share unrelated dependencies while isolating the catalogue, compiler and engine sources.
  for (const name of ["compile/lexicon","compile/vehicles","venue/fit/compare","venue/fit/bindings",
    "venue/fit/requirements","venue/fit/rehearse"]) {
    const file = "pipeline/h3/"+name+".mjs";
    put(file,"export * from "+JSON.stringify(pathToFileURL(path.join(video,file)).href)+";");
  }
  const file = bridge+"/capabilities.mjs", original = fs.readFileSync(path.join(root,file),"utf8");
  const row = ["Weather","fixture-mist","mist.js","addMist","fog","Sương thử","Giấu bến phà.","Thử tầm nhìn."];
  const read = ()=>{
    const r = spawnSync(process.execPath,[app,"brief"],{encoding:"utf8",env:{...process.env,SBP_REPO:root}});
    assert.equal(r.status,0,r.stderr);
    return JSON.parse(r.stdout).entries.find(e=>e.id===row[1]);
  };
  put(file,original.replace("const features = [","const features = [\n  "+JSON.stringify(row)+","));
  assert.equal(read().level,"missing");
  put("channel/h3/engine/mist.js","export function addMist() {}");
  const compiler = "pipeline/h3/compile-scene.mjs";
  const header = "import {addMist} from '../../channel/h3/engine/mist.js';\n";
  put(compiler,header+"addMist();");
  assert.deepEqual(read(),{id:row[1],level:"compiler",label:row[5],idea:row[6],limit:row[7]});
  put(compiler,header+"// addMist();");
  assert.equal(read().level,"engine");
  put(file,original);
  assert.equal(read(),undefined);
});

test("A8.4 static discovery rejects duplicate IDs and missing writing guidance",()=>{
  const scan = text=>compareFeatures("video",file=>file.endsWith("capabilities.mjs") ? text :
    fs.readFileSync(path.join(video,file),"utf8"),featureIndex());
  const file = fs.readFileSync(path.join(video,"pipeline/h3/bridge/capabilities.mjs"),"utf8");
  assert.deepEqual(scan(file).issues,[]);
  const problem = scan(file.replace("const features = [",'const features = [\n ["Weather","sky","test.js"],'));
  assert.equal(problem.issues.length,2);
  assert(problem.issues.every(i=>i.includes("sky")));
  const symbol = "doThing";
  const use = body=>compilerUses(compilerCode("import {doThing} from './m';\n"+body),symbol);
  assert(!use("// doThing()\n/* doThing() */\n'plain doThing()'; otherdoThing();"));
  assert(use("doThing (42)"));
  assert(!compilerUses(compilerCode("function doThing() {}"),symbol));
});

test("A8.4 missing, partial, stale and mismatched demos cannot certify operations",t=>{
  const {root} = sandbox(t);
  assert.equal(demoEvidence(root).reason,"No local demo");
  const engine = path.join(root,"channel/h3/engine"), folder = path.join(root,"episodes/_h3_demo_s1-test");
  const stage = "s01_test", dir = path.join(folder,stage,"video");
  fs.cpSync(engine,path.join(dir,"assets/h3"),{recursive:true});
  fs.mkdirSync(path.join(folder,"source"));
  fs.writeFileSync(path.join(dir,"index.html"),"fixture");
  const write = (file,value)=>fs.writeFileSync(path.join(folder,file),JSON.stringify(value));
  const demo = {episode:id,scene:1,stage,engine:verifyDemoEngine(engine,engine),duration:2,shots:3,dialogue:2,visemes:1};
  write("demo.json",demo);
  assert(!demoEvidence(root).verified);
  const report = {episode:id,stages:[{id:stage,scene:1,start:0,end:2,shots:3,cam_errors:0,speech:2}]};
  write("compile_report.json",report);
  assert.deepEqual(demoEvidence(root).verified,{shots:true,dialogue:true,visemes:false});
  write("compile_report.json",{...report,episode:"H3-E001"});
  assert(!demoEvidence(root).verified);
  write("source/compile_report.json",report);
  assert(!demoEvidence(root).verified,"Never choose between competing compilation reports");
  fs.unlinkSync(path.join(folder,"compile_report.json"));
  assert.deepEqual(demoEvidence(root).verified,{shots:true,dialogue:true,visemes:false});
  write("source/compile_report.json",{...report,episode:"H3-E001"});
  assert(!demoEvidence(root).verified);
  write("source/compile_report.json",report);
  fs.writeFileSync(path.join(engine,"changed.js"),"new source");
  assert(!demoEvidence(root).verified);
});

test("A8.4 source-linked gaps survive demos and old packets, reject changed data and unrelated reports",async()=>{
  const packet = await analyze(locked,{source,notes,mode:"locked"});
  assert(packet.data.review.some(r=>r.id==="dialogue" && r.line==="s1_002"));
  const stale = structuredClone(notes);
  stale.scenes[0].features[0].line="s2_002";
  await assert.rejects(analyze(locked,{source,notes:stale,mode:"locked"}),/Invalid scene feature/);
  const before = structuredClone(packet.data);
  before.registry.entries = before.registry.entries.filter(e=>!["swim","hands"].includes(e.id));
  before.registry.entries.push({id:"retired",engine:"old.js"});
  before.registry.entries.find(e=>e.id==="sky").compiler={symbol:"wasHere"};
  delete before.registry.compilerRevision;
  before.requests = before.requests.filter(r=>r.kind!=="feature");
  const old = seal(before), original = JSON.stringify(old);
  const gap = {kind:"move",what:"Missing signal"};
  const report = {episode:id,bridge:{sha256:old.sha256},gaps:[{...gap,first:"s1"}],
    stages:[1,2].map(scene=>({id:"s"+scene,scene,gaps:[gap]}))};
  const result = feedback(old,report);
  assert.equal(result.changes.compilerChanged,null);
  assert.equal(result.changes.incompleteBaseline,true);
  assert(result.changes.entries.some(e=>e.id==="swim" && e.reasons.includes("added")));
  assert(result.changes.entries.some(e=>e.id==="hands" && e.reasons.includes("added")));
  assert(result.changes.entries.some(e=>e.id==="retired" && e.reasons.includes("removed")));
  assert(result.changes.entries.some(e=>e.id==="sky" && e.to==="engine"));
  assert.deepEqual(result.requests.filter(r=>r.origin==="compiler").map(r=>r.scene),[1,2]);
  assert.equal(result.coverage.missing.length,8);
  assert.throws(()=>feedback(old,{...report,stages:[...report.stages,report.stages[0]]}),/duplicate/);
  assert(result.review.some(r=>r.id==="dialogue" && r.intent==="Giữ bí mật." && r.part===1));
  assert(result.requests.some(r=>r.id==="signal_lamp" && r.current==="unknown" && r.priority==="optional"));
  assert.equal(JSON.stringify(old),original);
  assert.throws(()=>feedback(old,{...report,episode:"H3-E111"}),/exact locked/);
  assert.throws(()=>feedback(old,{...report,bridge:{sha256:"stale"}}),/exact locked/);
  old.data.id="H3-E111";
  assert.throws(()=>feedback(old),/changed/);
});
