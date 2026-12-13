import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { prepareVenue } from '../../../channel/h3/engine/venue-actions.js';
import { venueVisit } from './continuity.mjs';
import { camGate } from '../cam-gate.mjs';
import { buildH3Episode } from '../build.mjs';
import { ROOT, writeJson } from '../../lib/common.mjs';
import * as venue from '../compile/venues/detached_house.mjs';

// Isolate the draft import before loading the registry. Never write to an episode or a canon pool.
process.env.H3_CHECK_VENUE='detached_house';
const {checkPlan,compileCheckStage}=await import('./check-stage.mjs');
const {testSite}=await import('./catalog.mjs');
const {catalog}=await import('./registry.mjs');
const unit=catalog.units.find(u=>u.id===venue.meta.id);
const fixture=testSite(unit);
const target={unit,venue,site:fixture.id,category:venue.meta.types[0],shell:fixture.shell,source:fixture.source};
const plan=checkPlan(target);
const out=path.join(ROOT,'scratchpad/w10-pilot/walkthrough');
const started=Date.now();
const log=(level,step,s)=>{
  const line=new Date().toISOString()+' ['+level+'] [T:1] [P:detached_house] [STEP:'+step+'] '+s;
  process.stdout.write((process.stdout.isTTY?'\x1b['+({INFO:36,STEP:'1;34',OK:32,WARN:33,ERROR:'1;31'}[level])+'m'+line+'\x1b[0m':line)+'\n');
};
const shot=(t0,t1,pos0,look0,fov=60,pos1=pos0,look1=look0)=>({t0,t1,pos0,pos1,look0,look1,fov});
const act=(op,target,t0,t1,opts={})=>({actor:'you',op,target,t0,t1,...opts});
const walk=(to,t0,t1)=>act('walk',undefined,t0,t1,{to});
const stages=[
  {id:'s01_hall',room:'hall',duration:13.8,start:[0,1.85],yaw:0,actions:[
    act('open','storm_door',.15,1.4),act('exit','storm_door',1.45,2.85),
    walk([.88,3.97],2.85,3.65),walk([1.04,5.15],3.65,4.6),
    act('light','hall__switch',4.65,5.95,{on:true}),walk([.72,3.55],6.35,7.5),
    walk([-.81,4.26],7.5,8.65),act('stairs','family_flight',8.65,13.8),
  ],shots:[
    shot(0,2.85,[1.18,1.68,4.02],[0,1.07,1.98],69,[1.35,1.62,5.18],[0,1.1,3.48]),
    shot(2.85,6.35,[.51,1.6,7.62],[.45,1.16,3.79],53,[.24,1.54,7.1],[1.3,1.13,5.1]),
    shot(6.35,8.65,[1.32,1.87,6.47],[.74,1.06,4.64],65,[1.39,1.72,5.36],[-.78,.97,3.93]),
    shot(8.65,10.15,[.73,1.66,3.14],[-.68,1.08,4.46],63,[.57,1.9,3.72],[-.8,1.89,5.45]),
    shot(10.15,13.8,[-.73,2.12,4.05],[-.81,2.08,5.9],65,[-.69,4.62,5.92],[-.81,4.29,8.55])
  ]},
  {id:'s02_landing',room:'landing',duration:5.6,start:[-.81,8.32],yaw:0,actions:[
    walk([-.81,9.06],0,.45),walk([.8,9.06],.45,1.65),walk([.96,5.17],1.65,4.12),
    act('light','landing__switch',4.12,5.4,{on:true})
  ],shots:[
    shot(0,1.65,[1.26,1.57,6.3],[-.64,1.08,8.8],60,[1.42,1.57,6.14],[.49,1.08,8.97]),
    shot(1.65,5.6,[.12,1.62,3.47],[.94,1.08,8.35],55,[.23,1.49,3.28],[1.24,1.16,5.15])
  ]},
];
async function build(spec,index){
  const {id,room,duration,start,yaw,actions,shots}=spec;
  const selected=plan.floors.flatMap(f=>f.rooms).find(r=>r.id===room);
  const {cast,world:base}=compileCheckStage(target,plan,selected,'clean',path.join(out,'inputs',room));
  const episode='H3-E990';
  const visit=venueVisit({timeline:'pilot_home',state:'clean',power:'normal',
    ...(index?{from:{episode,stage:stages[index-1].id}}:{})},
    {episode,stage:id,site:target.site,world:'pilot',venue,day:1,hour:19.8,out});
  const world=visit.sample(base);
  const raw={title:id,duration,actors:{you:{motion:{start:{pos:start,yaw},segs:[{t0:0,clip:'idle_alert'}]}}},
    camera:{fov:60,shots},venueActions:actions,audio:{}};
  const scene=prepareVenue(world,raw);
  visit.finish(scene);
  if(index) {
    const changes=scene.venueContinuity.changes;
    assert.ok(changes.some(c=>c.id==='storm_door'&&c.open));
    assert.ok(changes.some(c=>c.id==='hall__switch'&&c.on));
  }
  const dir=path.join(out,'stages',id);
  fs.mkdirSync(dir,{recursive:true});
  for(const [key,data] of Object.entries({world,cast,scene}))writeJson(path.join(dir,key+'.json'),data);
  const gate=await camGate({world,cast,scene});
  assert.deepEqual(gate.errors,[]);
  await buildH3Episode(dir,{skipCheck:true});
}
log('INFO','start','2 linked test stages, local fixture, single worker, no production writes');
let built=0;
try {
  for (const [i,s] of stages.entries()) {
    log('STEP',s.id,(i+1)+'/2 '+s.actions.length+' actions');
    await build(s,i);
    built++;
  }
} catch (error) {
  log('ERROR',stages[built].id,error.message);
  process.exitCode=1;
} finally {
  const failed=Number(built<stages.length);
  log(failed?'ERROR':'OK','summary','total=2 success='+built+' failed='+failed+
    ' skipped='+(stages.length-built-failed)+' retries=0 elapsed='+(Date.now()-started)+'ms');
}
