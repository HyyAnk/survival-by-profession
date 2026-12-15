import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import {test} from "node:test";
import {pathToFileURL} from "node:url";
import {roomRoot,video} from "../registry/roots.mjs";
import {sample,sandbox,reviewedSample} from "./writing-fixture.mjs";
import {analyze,capabilities,feasibility} from "../../pipeline/h3/bridge/index.mjs";
import {hash,seal,openPacket} from "../../pipeline/h3/bridge/packet.mjs";
import {extractRequirements} from "../../pipeline/h3/venue/fit/requirements.mjs";
import {generateVariants} from "../../pipeline/h3/venue/fit/variants.mjs";
import {bindEpisode} from "../../pipeline/h3/venue/fit/bindings.mjs";

const id="H3-E999";
const json=file=>JSON.parse(fs.readFileSync(file));
const original=sample().replaceAll("BEL-pier","BEL-aquarium")
  .replace("You hear the bell.", "You walk to the gate. You are afraid.");
const {draft,review: fightReview}=reviewedSample(original);
const locked=draft.replace("status: draft","status: locked\nlocked_on: 2026-12-14");

test("S5 catalogue separates evidence and searches live catalogues",()=>{
  const {entries,proof}=capabilities();
  assert.equal(new Set(entries.map(e=>e.group)).size,10);
  assert(entries.every(e=>e.engine));
  assert(entries.some(e=>e.compiler && !e.build));
  assert(entries.filter(e=>e.build).every(e=>proof.verified[e.id]));
  assert(capabilities("chair").matches.some(m=>m.kind==="item"));
  assert(capabilities("walk").matches.some(m=>m.kind==="compiler cue"));
  assert(capabilities("ALD-hospital").matches.some(m=>m.kind==="site"));
});

test("S5 extracts intent, source lines and missing features without rewriting the draft",async()=>{
  const md=draft.replace("loadout: []","needs: [{kind: item, what: Missing basket}]\nloadout: []");
  const notes={draftHash:hash(md),scenes:[{n:1,features:[{id:"paper_folding",priority:"story"},{id:"sky",priority:"optional"}]}]};
  const plan={parts:[{part:1,scenes:[{day:1,action:"Chờ phà."}],rhythm:"Chậm"}]};
  const {data}=await analyze(md,{notes,plan});
  assert.equal(data.venues.design.totals.scenes,10);
  assert(data.venues.design.needs.some(n=>n.what==="Missing basket"));
  assert.equal(data.scenes.length,10);
  const first=data.scenes[0];
  assert.equal(first.direction.intent,"Chờ phà.");
  assert.equal(first.cast[0].who,"You");
  assert(first.actions.some(a=>a.cues.includes("walk")));
  assert(first.emotions.some(e=>e.value==="afraid"));
  assert(data.continuity.parts[1].start.some(row=>row.field==="emotion" && row.value==="afraid"));
  assert(data.requests.some(r=>r.kind==="vehicle" && r.what.includes("ferry")));
  assert(data.requests.some(r=>r.what==="Missing basket"));
  assert(data.review.some(r=>r.what.includes("paper_folding")));
  assert.equal(data.requests.at(-1).priority,"optional");
  await assert.rejects(analyze(md+"\n",{notes}),/stale/);
  notes.scenes[0].events=[{line:"not-here"}];
  await assert.rejects(analyze(md,{notes}),/source line/);
});

test("S5 checks all seven domains across Parts, requiring a matching, unchanged previous packet",async()=>{
  const first=locked.replace(id,"H3-E998").replace("home_city:", "series: {id: S01, part: 1}\nhome_city:");
  const events=["character","knowledge","relationship","prop","building","vehicle","world"].map(domain=>
    ({domain,subject:"ferry",field:"state",value:"A",line:"s1_002"}));
  const notes={draftHash:hash(first),scenes:[{n:1,events}]};
  const source={id:"H3-E998",approval:"fixture",lock:"fixture",sha256:hash(first)};
  const packet=await analyze(first,{mode:"locked",source,notes});
  assert.equal(packet.data.continuity.end.filter(x=>x.subject==="ferry").length,7);
  const second=draft.replace("home_city:", "series: {id: S01, part: 2, prev: H3-E998, offset: 10}\nhome_city:")
    .replace(/> DAY (\d+) ·/g,(_,n)=>"> DAY "+(Number(n)+10)+" ·");
  const next={draftHash:hash(second),scenes:[{n:2,events:[{...events[1],line:"s2_002",before:"A",value:"B"}]},
    {n:3,events:[{...events[1],line:"s3_002",before:"A",value:"C"}]}]};
  const result=await analyze(second,{previous:packet,notes:next});
  const conflict=result.data.continuity.conflicts.find(c=>c.event.domain==="knowledge");
  assert.equal(conflict.prior.part,2);
  assert.equal(conflict.prior.value,"B");
  assert(result.data.review.some(r=>r.kind==="continuity"));
  assert((await analyze(second)).data.continuity.incomplete);
  await assert.rejects(analyze(second,{previous:seal({...packet.data,id:"H3-E997"})}),/Wrong/);
  packet.data.id=id;
  assert.throws(()=>openPacket(packet),/changed/);
});

test("S5 verifies routes, rehearsal and immutable binding evidence in a separate registry",async t=>{
  await assert.rejects(feasibility({scenes:[]}),/No venue scenes/);
  const earlyNeeds=await feasibility({scenes:[{n:1,site:"ALD-hospital",place:"Hospital",
    requirements:[{kind:"sightline",value:{from:1,to:3}}]}]});
  assert(earlyNeeds.requests.some(r=>r.kind==="sightline" && r.priority==="story"));
  const ep=json(path.join(video,"pipeline/h3/venue/fit/fixtures/script.json"));
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),"S5-fit-"));
  t.after(()=>fs.rmSync(dir,{force:true,recursive:true}));
  const {candidates}=generateVariants(extractRequirements(ep),[{site:"ALD-hospital",shell:{door:[0,0,0],
    poly:[[16,6.56],[-48.24,59.12],[-49.99,55.39],[-50.35,-5.05],[6.5,-5.05],[6.86,-1.46]]}}]);
  const early=await feasibility(ep,{candidates});
  assert(early.requests.some(r=>r.priority==="story"));
  const travel=await feasibility({scenes:[{n:1,site:"BEL-aquarium",place:"Aquarium"},
    {n:2,site:"BEL-central",place:"Central"}]});
  assert(travel.routes[0].result.km>0);
  assert(early.rehearsal.sites[0].candidates[0].scenes[0].proof.sightlines.length);
  assert.deepEqual(fs.readdirSync(dir),[]);
  bindEpisode(dir,ep,candidates);
  const file=path.join(dir,"venue-bindings.json"), before=hash(fs.readFileSync(file));
  assert.equal((await feasibility(ep,{bindings:dir})).visits.length,6);
  ep.lines[0].text+=" ";
  assert((await feasibility(ep,{bindings:dir})).requests.some(r=>r.kind==="binding"));
  assert.equal(hash(fs.readFileSync(file)),before);
});

function run(root,entry,args,code=0) {
  const out=spawnSync(process.execPath,[entry,...args],{cwd:root,encoding:"utf8",timeout:120000,windowsHide:true,
    maxBuffer:16*1024*1024,env:{...process.env,SBP_REPO:video}});
  assert.equal(out.status,code,(out.stderr+out.stdout).slice(0,1300));
  return out;
}
test("S5 local ledger → repeatable export → isolated ingest → real compiler with test timing",async t=>{
  const {root}=sandbox(t), folder=path.join(root,"stories",id);
  for (const name of ["bridge.mjs","bridge","workspace.mjs","handoff.mjs","handoff"])
    fs.cpSync(path.join(roomRoot(),"tools",name),path.join(root,"tools",name),{recursive:true});
  for (const name of ["packet.mjs","beats.mjs"])
    fs.cpSync(path.join(video,"pipeline/h3/bridge",name),path.join(root,"pipeline/h3/bridge",name));
  fs.mkdirSync(folder,{recursive:true});
  const put=(name,text)=>fs.writeFileSync(path.join(folder,name),text);
  const save=(n,action,...flags)=>run(root,"tools/handoff.mjs",[id,action,"--rev",String(n),"--by","fixture",...flags]);
  const publish=(rev,code=0)=>run(root,"tools/bridge.mjs",["export",id,"--rev",String(rev)],code);
  put("notes.md","- 2026-12-14 [approve concept_v01.md] Fixture approval.\n- 2026-12-14 [lock draft_v01.md] Fixture lock.");
  put("concept_v01.md","Bến phà.");
  save(0,"outline","--file","concept_v01.md","--summary","Fixture");
  save(1,"approve","--note","1");
  put("draft_v01.md",draft);
  save(2,"draft","--file","draft_v01.md","--summary","Draft");
  publish(3,1);
  assert(!fs.existsSync(path.join(folder,"production")));
  put("draft_v01.fights.json",fightReview);
  save(3,"ready","--checks","fixture");
  const name=id+"_script_final.md";
  put(name,locked);
  save(4,"lock","--note","2","--file",name,"--checks","fixture");
  publish(4,1);
  put("draft_v01.bridge.json",JSON.stringify({draftHash:hash(draft),scenes:[{n:1,intent:"Watch the light."}]}));
  const out=JSON.parse(publish(5).stdout);
  assert.equal(out.status,"exported");
  const snapshot=JSON.parse(run(root,"tools/bridge.mjs",["preview",id]).stdout);
  assert.equal(snapshot.source.sha256,hash(draft));
  assert.equal(snapshot.mode,"preview");
  assert.equal(snapshot.scenes[0].direction.source,"agent");
  const needs=JSON.parse(run(root,"tools/bridge.mjs",["gaps",id]).stdout);
  assert.equal(needs.source,hash(draft));
  assert.equal(needs.mode,"preview");
  assert.deepEqual(needs.changes.entries,[]);
  assert.equal(JSON.parse(publish(5).stdout).status,"unchanged");
  const src=path.join(out.folder,name), adapter=path.join(out.folder,"bridge.json");
  assert.equal(fs.readFileSync(src,"utf8"),locked);
  const ingest=["--file",src,"--bridge",adapter,"--folder",id+"_isolated"];
  const dir=path.join(root,"episodes",id+"_isolated");
  fs.writeFileSync(src,locked+"\n");
  run(root,"pipeline/ingest.mjs",ingest,1);
  assert(!fs.existsSync(dir));
  fs.writeFileSync(src,locked);
  run(root,"pipeline/ingest.mjs",ingest);
  const ep=json(path.join(dir,"episode.json"));
  const design=json(path.join(dir,"production-design.json"));
  assert.equal(design.phase,"script");
  assert.equal(design.totals.scenes,10);
  assert.equal(ep.bridge.sha256,out.sha256);
  const entries=ep.lines.filter(l=>l.scene===1 && l.text.includes("You walk")).map(l=>({id:l.id,start:0,end:4}));
  assert.equal(entries.length,1);
  fs.writeFileSync(path.join(dir,"timeline.json"),JSON.stringify({estimated:true,duration:4,entries}));
  const compile=path.join(video,"pipeline/h3/compile-scene.mjs");
  run(root,compile,[dir,"--scenes","1","--stages-only","--sets-local"],2);
  run(root,compile,[dir,"--scenes","1","--stages-only","--sets-local","--estimated-ok"]);
  const report=json(path.join(dir,"h3/compile_report.json"));
  assert.equal(report.productionDesign.source,design.source);
  assert.equal(report.productionDesign.checked,1);
  const sets=json(path.join(dir,"h3/production-design.json"));
  assert.equal(sets.locations.flatMap(p=>p.visits).filter(v=>v.evidence==="uncompiled").length,9);
  assert.equal(report.bridge.sha256,out.sha256);
  const back=JSON.parse(run(root,"tools/bridge.mjs",["gaps",adapter,"--report",path.join(dir,"h3/compile_report.json")]).stdout);
  assert.equal(back.packageHash,out.sha256);
  assert.equal(back.coverage.compiledAt,report.compiled_at);
  assert.equal(back.coverage.missing.length,9);
  assert.equal(back.source,hash(locked));
  assert(back.requests.some(r=>r.origin==="script"));
  for (const gap of report.gaps) assert(back.requests.some(r=>r.origin==="compiler" && r.what===gap.what));
  assert.equal(JSON.parse(publish(5).stdout).status,"unchanged");
  const built=json(path.join(dir,"h3/stages",report.stages[0].id,"scene.json"));
  assert.equal(built.storyBrief.emotions[0].value,"afraid");
  assert.equal(built.storyBrief.direction.intent,"Watch the light.");
  assert(report.bridge.requests.length);
  await verifyDashboard(t,root,dir,src,report);
  fs.appendFileSync(adapter," ");
  publish(5,1);
  put("draft_v01.md",draft+"\n");
  publish(5,1);
});

async function verifyDashboard(t,root,dir,src,report) {
  const {createDashboard}=await import(pathToFileURL(path.join(roomRoot(),"tools/dashboard/server.mjs")));
  fs.cpSync(path.join(roomRoot(),"rules/outline/example"),path.join(root,"rules/outline/example"),{recursive:true});
  const server=await createDashboard(root,root);
  await new Promise(ok=>server.listen(0,"127.0.0.1",ok));
  t.after(()=>new Promise(ok=>server.close(ok)));
  const api="http://127.0.0.1:"+server.address().port+"/api/";
  const status=()=>fetch(api+"production/"+id).then(r=>r.json());
  const voice=path.join(dir,"voice");
  fs.mkdirSync(voice,{recursive:true});
  fs.writeFileSync(path.join(voice,"narration.wav"),"RIFFfixture");
  const current=await status();
  assert.equal(current.ingested,true,JSON.stringify(current.issues));
  assert.equal(current.packs[0].current,true);
  assert.equal(current.stages,1);
  assert.equal(current.media[0].type,"audio/wav");
  const url=api+"media/"+id+"?index=0";
  const bytes=await fetch(url,{headers:{Range:"bytes=0-3"}});
  assert.equal(bytes.status,206);
  assert.equal(await bytes.text(),"RIFF");
  assert.equal((await fetch(url,{headers:{Range:"bytes=500-"}})).status,416);
  fs.appendFileSync(src," ");
  assert((await status()).packs[0].error);
  fs.writeFileSync(src,locked);
  report.bridge.sha256="stale";
  fs.writeFileSync(path.join(dir,"h3/compile_report.json"),JSON.stringify(report));
  assert((await status()).issues.length);
  fs.appendFileSync(path.join(dir,"source/script_final.md")," ");
  assert.equal((await fetch(url)).status,404);
}
