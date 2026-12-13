import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import path from "node:path";
import {extractRequirements} from "./requirements.mjs";
import {compareRequirements} from "./compare.mjs";
import {generateVariant,generateVariants} from "./variants.mjs";
import {rehearse} from "./rehearse.mjs";
import {bindEpisode,loadVisit} from "./bindings.mjs";

function rejectControls(report,candidates) {
  const controls=[
    ["opaque glazing",0,b=>b.boxes.filter(x=>x.kind==="glass").forEach(x=>x.transparent=false)],
    ["narrow exhibit lens",1,null,{fov:15}],
    ["closed hatch",2,b=>b.hatch.open=false],
    ["missing water",3,b=>b.boxes=b.boxes.filter(x=>x.kind!=="water")],
    ["simultaneous transfer",4,null,{starts:{follower:0}}],
  ];
  return controls.map(([name,index,edit,settings])=>{
    const group=report.sites[index], candidate=structuredClone(candidates[index]);
    edit?.(candidate.blockout);
    const options={scenes:{[index+1]:settings}};
    const result=rehearse({...report,sites:[group]},[candidate],options);
    const scene=result.sites[0].candidates[0].scenes[0];
    assert.equal(scene.status,"fail",name);
    return {name,rejected:scene.checks.filter(c=>c.status==="fail" && c.priority==="required").map(c=>c.kind)};
  });
}

function continuity(history,report,base,later) {
  const file=path.join(history,"venue-bindings.json");
  const before=readFileSync(file,"utf8");
  const changed=structuredClone(report.sites[0]);
  changed.requirements.filter(r=>r.kind==="roomSize").forEach(r=>r.value.width+=1);
  const alternative=generateVariant(changed,{basePlan:base});
  assert.throws(()=>bindEpisode(history,later,[alternative]),/Locked architecture/);
  assert.equal(readFileSync(file,"utf8"),before);
  return {name:"changed lobby on return",rejected:["locked architecture"],historyUnchanged:true};
}

function evidence(visits,block) {
  const [hospital,mall,cellar,pool,station,again,returned]=visits;
  for (const v of visits) {
    assert.ok(v.checks.every(c=>c.priority!=="required" || c.status==="pass"));
    assert.equal(v.proof.issues.length,0);
  }
  const glass=hospital.proof.sightlines[0],orbit=mall.proof.cameras.find(c=>c.kind==="orbit");
  assert.ok(glass.bidirectional && glass.panes.length && hospital.proof.cameras[0].subjects.length===2);
  assert.equal(glass.to,3);
  assert.deepEqual(block[1].display.s,[12,4,8]);
  assert.equal(block[1].display.clearance,2);
  assert.ok(orbit.poses.length>100 && mall.proof.perimeter.length===5);
  assert.ok(block[2].hatch.open && cellar.proof.routes[0].points.at(-1)[1]<0);
  assert.ok(block[3].pool && pool.proof.routes[0].points.at(-1)[1]>0);
  assert.equal(cellar.proof.cameras[0].targets.length,3);
  assert.equal(pool.proof.cameras[0].targets.length,4);
  const track=station.proof.cameras[0];
  assert.ok(station.proof.routes.length===2 && station.proof.crowd.length>=12);
  assert.ok(track.kind==="track" && track.poses.at(-1).pos[1]>track.poses[0].pos[1]);
  for (const [previous,next] of [[hospital,again],[again,returned]]) {
    const {episode,scene,version}=previous;
    assert.deepEqual(next.predecessor,{episode,scene,version});
    assert.equal(next.version,hospital.version);
    assert.equal(next.planHash,hospital.planHash);
    assert.equal(next.measurementHash,hospital.measurementHash);
  }
  assert.ok(returned.proof.sightlines[0].bidirectional);
  return {
    hospital:{glass,stairsSeconds:hospital.proof.routes[0].seconds},
    mall:{display:block[1].display,orbitSamples:orbit.poses.length},
    cellar:{hatch:block[2].hatch.id,arrival:cellar.proof.routes[0].points.at(-1)},
    pool:{water:block[3].pool,arrival:pool.proof.routes[0].points.at(-1)},
    transfer:{actors:station.proof.routes.map(r=>r.actor),crowd:station.proof.crowd.length,
      samples:track.poses.length,seconds:track.seconds},
    returns:[hospital,again,returned].map(({episode,scene,day,version})=>({episode,scene,day,version})),
  };
}

export function pilotCases(history,base,episode,later) {
  const requirements=extractRequirements(episode);
  const baseline=compareRequirements(requirements,[{id:"pilot",plan:base}]);
  const gaps=baseline.sites[0].candidates[0].scenes[0].checks.filter(c=>c.status==="fail").map(c=>c.kind);
  for (const kind of ["roomSize","atrium","glazedGallery","visibleStairs","sightline"]) assert.ok(gaps.includes(kind),kind);
  const variants=generateVariants(requirements,[base]);
  assert.deepEqual(variants.issues,[]);
  assert.equal(variants.candidates.length,5);
  const rehearsal=rehearse(requirements,variants.candidates);
  assert.ok(rehearsal.rehearsed && !rehearsal.ready);
  const controls=rejectControls(requirements,variants.candidates);
  const first=bindEpisode(history,episode,variants.candidates);
  controls.push(continuity(history,requirements,base,later));
  const next=bindEpisode(history,later);
  assert.ok(first.ready && next.ready);
  const visits=[...first.visits,...next.visits];
  const blocks=first.visits.map(v=>loadVisit(history,episode,v.scene).blockout);
  assert.deepEqual(loadVisit(history,later,11).blockout,blocks[0]);
  return {requirements,baseline,variants,rehearsal,report:{gaps,controls,...evidence(visits,blocks)}};
}
