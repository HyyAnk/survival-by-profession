import {test} from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {spawnSync} from "node:child_process";
import {fileURLToPath} from "node:url";
import {extractRequirements} from "./requirements.mjs";
import {generateVariants} from "./variants.mjs";
import {bindEpisode,loadVisit} from "./bindings.mjs";
import {boundStage} from "./bound-stage.mjs";
import {digest,readBindings} from "./binding-store.mjs";

const fixture=fileURLToPath(new URL("./fixtures/script.json",import.meta.url));
const episode=JSON.parse(fs.readFileSync(fixture));
const report=extractRequirements(episode);
const {candidates}=generateVariants(report,[{site:report.sites[0].site,shell:{door:[0,0,0],
  poly:[[16,6.56],[-48.24,59.12],[-49.99,55.39],[-50.35,-5.05],[6.5,-5.05],[6.86,-1.46]]}}]);
const visit={n:12,site:"ALD-hospital",place:"Hospital",roomId:"lobby",day:20,lines:[{text:"Return to the lobby."}]};
const later={episode_id:"H3-E992",front:{timeline:"pilot"},scenes:[visit]};
function scratch(t) {
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),"h3-bind-"));
  t.after(()=>fs.rmSync(dir,{force:true,recursive:true}));
  return dir;
}
const registry=dir=>path.join(dir,"venue-bindings.json");
const saved=dir=>fs.readFileSync(registry(dir),"utf8");

test("pins all rooms, resolves earlier visits and reuses the exact plan on a new scene number",t=>{
  const dir=scratch(t), initial=bindEpisode(dir,episode,candidates);
  assert.ok(initial.ready && !initial.replayed);
  assert.equal(initial.visits.length,6);
  assert.equal(readBindings(dir).sites.length,5);
  assert.equal(initial.visits[5].predecessor.scene,1);
  assert.equal(initial.visits[5].checks.find(c=>c.kind==="revisit").status,"pass");
  const before=saved(dir);
  assert.ok(bindEpisode(dir,episode,candidates).replayed);
  assert.equal(saved(dir),before);
  const next=bindEpisode(dir,later);
  assert.equal(next.visits[0].predecessor.scene,6);
  assert.equal(next.visits[0].version,initial.visits[0].version);
  assert.deepEqual(loadVisit(dir,later,12).blockout,loadVisit(dir,episode,1).blockout);
  assert.ok(bindEpisode(dir,episode,candidates).replayed);
  assert.throws(()=>loadVisit(dir,later,1),/Unbound/);
});

test("a temporary exhibit leaves the clear hall available to the next episode",t=>{
  const dir=scratch(t);
  bindEpisode(dir,episode,candidates);
  const mall={...later,scenes:[{...visit,site:"test-mall",place:"Mall"}]};
  bindEpisode(dir,mall);
  const first=loadVisit(dir,episode,2), next=loadVisit(dir,mall,12);
  assert.equal(first.visit.version,next.visit.version);
  assert.ok(first.blockout.display);
  assert.ok(!next.blockout.display && !next.blockout.boxes.some(b=>b.kind==="display"));
  assert.ok(!next.geometry.lobby.props.includes("display"));
  assert.equal(next.blockout.prefabs[0].colliders.length+1,first.blockout.prefabs[0].colliders.length);
});

test("requires a real, earlier, same-timeline predecessor and a compatible active room",t=>{
  const dir=scratch(t);
  assert.throws(()=>bindEpisode(dir,later,[candidates[0]]),/predecessor/);
  assert.ok(!fs.existsSync(registry(dir)));
  bindEpisode(dir,episode,candidates);
  const before=saved(dir);
  assert.throws(()=>bindEpisode(dir,{...later,front:{timeline:"different"}}),/No measured/);
  assert.throws(()=>bindEpisode(dir,later,[{...candidates[0],timeline:"wrong"}]),/timeline/);
  assert.throws(()=>bindEpisode(dir,{...later,episode_id:"H3-E990"}),/Out-of-order/);
  assert.throws(()=>bindEpisode(dir,{...later,scenes:[{...visit,day:null},{...visit,n:13,day:2}]}),/Earlier/);
  assert.throws(()=>bindEpisode(dir,{...later,scenes:[{...visit,roomId:"newWing"}]}),/Unverified/);
  assert.throws(()=>bindEpisode(dir,{...later,scenes:[{...visit,venueId:"mall"}]}),/identity/);
  assert.equal(saved(dir),before);
});

test("ignores external verdicts and rolls back the entire episode when any rehearsal fails",t=>{
  const dir=scratch(t);
  assert.throws(()=>bindEpisode(dir,episode,candidates,{scenes:{1:{fov:9}}}),/Unverified/);
  assert.throws(()=>bindEpisode(dir,episode,candidates,{scenes:{5:{starts:{follower:0}}}}),/Unverified/);
  assert.ok(!fs.existsSync(registry(dir)));
  bindEpisode(dir,episode,candidates);
  const before=saved(dir), changed=structuredClone(candidates[0]);
  changed.plan.notes.push("modified");
  assert.throws(()=>bindEpisode(dir,later,[changed]),/Stale/);
  const {plan,geometry,blockout}=changed;
  changed.version=digest({plan,geometry,blockout});
  assert.throws(()=>bindEpisode(dir,later,[changed]),/Locked architecture/);
  assert.throws(()=>bindEpisode(dir,{...episode,lines:episode.lines.slice(0,-1)},candidates),/Stale/);
  assert.throws(()=>bindEpisode(dir,episode,candidates,{scenes:{1:{fov:70}}}),/Stale/);
  assert.throws(()=>loadVisit(dir,{...episode,other:true},1),/stale/);
  assert.equal(saved(dir),before);
});

test("rejects busy writers, non-local targets and damaged records",t=>{
  const dir=scratch(t);
  assert.throws(()=>bindEpisode(os.tmpdir(),episode,candidates),/subdirectory/);
  bindEpisode(dir,episode,candidates);
  const file=registry(dir), before=saved(dir);
  fs.mkdirSync(file+".lock");
  assert.throws(()=>bindEpisode(dir,later),/busy/);
  assert.equal(saved(dir),before);
  fs.rmdirSync(file+".lock");
  const copy=JSON.parse(before);
  copy.data.sites[0].version="wrong";
  fs.writeFileSync(file,JSON.stringify(copy));
  assert.throws(()=>loadVisit(dir,episode,1),/Damaged/);
  copy.sha256=digest(copy.data);
  fs.writeFileSync(file,JSON.stringify(copy));
  assert.throws(()=>loadVisit(dir,episode,1),/Stale/);
});

test("stages measured positions, a full orbit and the timed first-person take without an extra body",t=>{
  const dir=scratch(t);
  bindEpisode(dir,episode,candidates,{scenes:{1:{fov:64}}});
  const lobby=boundStage(dir,episode,1), mall=boundStage(dir,episode,2), hub=boundStage(dir,episode,5);
  const observed=lobby.proof.cameras[0];
  assert.equal(lobby.scene.camera.shots[0].fov,64);
  assert.deepEqual(lobby.scene.camera.shots[0].pos0,observed.poses[0].pos);
  assert.deepEqual(Object.values(lobby.scene.actors).map(({motion:{start:{pos,y}}})=>[pos[0],y,pos[1]]),observed.subjects);
  assert.equal(mall.scene.camera.shots.length,mall.proof.cameras[0].poses.length-1);
  assert.deepEqual(mall.scene.camera.shots.at(-1).look1,mall.proof.cameras[0].poses.at(-1).look);
  assert.equal(boundStage(dir,episode,2,{camera:"wide"}).scene.camera.shots.length,1);
  assert.throws(()=>boundStage(dir,episode,2,{camera:"invalid"}),/Missing measured/);
  assert.equal(Object.keys(hub.cast.actors).length,0);
  assert.equal(hub.scene.camera.shots.at(-1).t1,hub.proof.cameras[0].seconds);
  assert.throws(()=>boundStage(dir,episode,5,{seconds:1}),/retime/);
});

test("bind and stage CLI use the same registry and preserve JSON-only stdout",t=>{
  const dir=scratch(t), file=path.join(dir,"variants.json");
  fs.writeFileSync(file,JSON.stringify({candidates}));
  const cli=fileURLToPath(new URL("../../venue-fit.mjs",import.meta.url));
  const run=(...args)=>spawnSync(process.execPath,[cli,...args],{encoding:"utf8",maxBuffer:4*1024*1024});
  const result=run("bind",fixture,file,dir);
  assert.equal(result.status,0,result.stderr);
  assert.ok(JSON.parse(result.stdout).ready);
  assert.equal(JSON.parse(run("stage",fixture,"1",dir).stdout).world.activeRoom,"lobby");
  assert.equal(run("stage",fixture,"100",dir).status,2);
});
