import {test} from "node:test";
import assert from "node:assert/strict";
import {execFileSync,spawnSync} from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {video} from "../registry/roots.mjs";
import {sourceFingerprint} from "../registry/discovery/files.mjs";
import {createRouter} from "../router/index.mjs";
import {compareBridge,gateResult} from "./compatibility.mjs";
import {summarize} from "./regression.mjs";

function temporary(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(),"SBP A85 "));
  t.after(()=>{
    assert.equal(path.dirname(root),path.resolve(os.tmpdir()));
    assert(path.basename(root).startsWith("SBP A85 "));
    fs.rmSync(root,{recursive:true,force:true});
  });
  return root;
}

test("A8.5 separate verification from review, approval and normal Doctor",()=>{
  const router = createRouter();
  for (const query of ["Chạy kiểm tra A8.5","Kiểm tra tương thích toàn hệ thống, đừng đăng video"]) {
    const result = router.route(query);
    assert.equal(result.status,"matched");
    assert.deepEqual(result.plans.map(p=>[p.id,p.mode]),[["ops.compatibility","inspect"]]);
  }
  assert.equal(router.route("Kiểm tra hệ thống agent").plans[0].id,"ops.doctor");
  assert.equal(router.route("Đừng chạy kiểm tra A8.5").status,"unknown");
  const checks = [{id:"git",status:"warning"},{id:"compatibility.tests",status:"ok"}];
  assert.equal(gateResult(checks,false).decision,"passed");
  assert.equal(gateResult(checks,true).exitCode,2);
  for (const status of ["error","skipped"]) {
    checks[1].status = status;
    assert.equal(gateResult(checks,false).exitCode,1);
    assert.deepEqual(gateResult(checks,true).blocked,["compatibility.tests"]);
  }
});

test("A8.5 gate blocks missing sources, compiler regressions, stale guidance and unearned demo claims",()=>{
  const rows = [["World","sky","sky.js",null,"weather","Mưa","Lộ dấu vết","Thử ánh sáng"]];
  const writing = {label:rows[0][5],idea:rows[0][6],limit:rows[0][7]};
  const proof = {reason:"No local demo"};
  const catalog = {entries:[{id:"sky",engine:"sky.js",compiler:null,build:null,writing}],proof,compilerRevision:"abc"};
  const brief = {entries:[{id:"sky",level:"engine",...writing}],proof,source:"live",compilerAvailable:true};
  assert.deepEqual(compareBridge(rows,catalog,brief).issues,[]);
  for (const edit of [{level:"demo"},{limit:"stale"},{id:"wrong"}])
    assert(compareBridge(rows,catalog,{...brief,entries:[{...brief.entries[0],...edit}]}).issues.length);
  assert(compareBridge(rows,catalog,{...brief,source:"cached"}).issues.length);
  rows[0][3] = "controlWeather";
  assert.match(compareBridge(rows,catalog,brief).issues[0],/compiler/);
  catalog.entries[0].engine = null;
  assert.match(compareBridge(rows,catalog,brief).issues[0],/thiếu nguồn/);
});

test("A8.5 wardrobe evidence is scoped to its own film",()=>{
  const rows = [["Characters","wardrobe","wardrobe.js","planHatMotion","WP5","Mũ","Tháo mũ","Duyệt góc máy"]];
  const writing = {label:"Mũ",idea:"Tháo mũ",limit:"Duyệt góc máy"};
  const proof = {source:"episode",verified:{wardrobe:true},wardrobe:{source:"pilot",verified:{wardrobe:true}}};
  const entry = {id:"wardrobe",engine:"wardrobe.js",compiler:{symbol:"planHatMotion"},build:"pilot",writing};
  const catalog = {entries:[entry],proof,compilerRevision:"abc"};
  const brief = {entries:[{id:"wardrobe",level:"demo",...writing}],proof,source:"live",compilerAvailable:true};
  assert.deepEqual(compareBridge(rows,catalog,brief).issues,[]);
  entry.build = "episode";
  assert.ok(compareBridge(rows,catalog,brief).issues.length);
  delete proof.wardrobe;
  assert.ok(compareBridge(rows,catalog,brief).issues.length);
});

test("A8.5 structured reporter rejects empty, skipped, failed, incomplete and timed-out suites without echoing text",t=>{
  const root = temporary(t), file = path.join(root,"example.test.mjs"), expected = new Map([[file,"fixture"]]);
  const run = code=>{
    const env = {...process.env};
    delete env.NODE_TEST_CONTEXT;
    fs.writeFileSync(file,"import {test} from 'node:test';\n"+code);
    const child = spawnSync(process.execPath,["--test","--test-reporter=./agent-system/doctor/test-report.mjs",file],
      {cwd:video,encoding:"utf8",timeout:10000,env});
    assert.equal(child.error,undefined,child.stderr);
    assert(child.stdout.startsWith("["),child.stderr);
    assert(!child.stdout.includes("PRIVATE"));
    return summarize(child,expected);
  };
  const ok = run('test("PRIVATE",()=>{});');
  assert.deepEqual(ok.issues,[]);
  assert.equal(ok.data.passed,1);
  for (const code of ["",'test.skip("PRIVATE",()=>{});','test("PRIVATE",()=>{throw Error("PRIVATE")});'])
    assert(run(code).issues.length);
  for (const result of [{status:0,stdout:"[]"}, {status:0,stdout:"bad"}, {error:{code:"ETIMEDOUT"}}])
    assert(summarize(result,expected).issues.length);
});

test("A8.5 fingerprints detect edits in dirty and new modules and exclude private story files",t=>{
  const root = temporary(t);
  execFileSync("git",["init","-q",root],{windowsHide:true});
  fs.mkdirSync(path.join(root,"stories","H3-E999"),{recursive:true});
  const put = (file,text)=>fs.writeFileSync(path.join(root,file),text);
  const fingerprint = ()=>sourceFingerprint("room",root,{components:{},documents:{}},[]);
  put("feature.mjs","first");
  const start = fingerprint();
  put("stories/H3-E999/notes.md","PRIVATE");
  assert.equal(fingerprint(),start);
  put("feature.mjs","other");
  const changed = fingerprint();
  assert.notEqual(changed,start);
  put("new.mjs","another");
  assert.notEqual(fingerprint(),changed);
});

test("A8.5 missing room and incompatible options stop before running the regression suite",t=>{
  const absent = path.join(temporary(t),"absent");
  const run = (...args)=>{
    const r = spawnSync(process.execPath,["agent-system/doctor.mjs","--compatibility","--json",...args],
      {cwd:video,encoding:"utf8",timeout:15000,env:{...process.env,SBP_REPO:video,SBP_SCRIPT_ROOM:absent}});
    assert.equal(r.status,1,r.stderr);
    return JSON.parse(r.stdout);
  };
  const report = run();
  assert.equal(report.gate.decision,"blocked");
  assert.equal(report.checks.find(c=>c.id==="compatibility.tests").status,"skipped");
  for (const args of [["--discovery"],["--story","H3-E999"],["--compatibility"]])
    assert.equal(run(...args).error,"doctor-failed");
});
