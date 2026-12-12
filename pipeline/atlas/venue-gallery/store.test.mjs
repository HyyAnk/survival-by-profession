import assert from 'node:assert/strict';
import { test } from 'node:test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { venueStore } from './store.mjs';
import { venueRoutes } from './routes.mjs';
import { VENUE_STATES } from '../../../channel/h3/engine/venue-environment.js';

function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'venue-gallery-test-'));
  t.after(() => fs.rmSync(root, {recursive:true, force:true}));
  const write = (file, data) => {
    fs.mkdirSync(path.dirname(file), {recursive:true});
    fs.writeFileSync(file, typeof data === 'string' ? data : JSON.stringify(data));
  };
  const unit = {id:'sample', name:'Sample', wave:1, kind:'type', floors:2, needs:['floors']};
  const platform = {P0a:{state:'done'}, P0b:{state:'done'}};
  const list = () => write(path.join(root,'channel/atlas/venue_sets.json'), {units:[unit],platform});
  list();
  const file = path.join(root,'pipeline/h3/compile/venues/sample.mjs');
  write(file, 'export const meta = { id: "sample", status: "review", version: 1 };\n');
  const store = venueStore(root);
  const lookup = () => store.lookup(unit.id);
  const report = (state, overrides={}) => {
    const dir = store.results(unit.id,state);
    const floors = ['hall','office'].map((id,level)=>({level,rooms:[{id}]}));
    const data = {id:unit.id, state, sha256:lookup().hash, site:'test-sample', source:'fixture',
      total:2, rooms:['hall','office'], finished:new Date().toISOString(), sheets:['sheet-01.jpg'],
      complete:true, passed:true, issues:[], ...overrides};
    write(path.join(dir,'plan.json'), {site:data.site, floors});
    write(path.join(dir,'report.json'), data);
    for (const f of ['plan.png','plan-level-1.png','sheet-01.jpg']) write(path.join(dir,f),f);
    return dir;
  };
  const full = () => VENUE_STATES.forEach(state=>report(state));
  const approve = () => store.review(unit.id, {revision:lookup().revision,decision:'approved',note:''});
  return {root,file,unit,platform,list,store,lookup,report,full,approve};
}

test('return requires review and a note, persists one event and rejects stale submissions', t=>{
  const {store,lookup,approve,file} = fixture(t);
  assert.throws(()=>store.lookup('unknown'), {status:404});
  assert.throws(approve, {status:409});
  const first = lookup();
  const payload = {decision:'changes',note:'   ',revision:first.revision};
  assert.throws(()=>store.review('sample',payload), {status:409});
  payload.note = '  Sửa tường  ';
  store.review('sample',payload);
  assert.throws(()=>store.review('sample',payload), {status:409});
  assert.throws(()=>store.review('sample',{...payload,revision:lookup().revision}), {status:409});
  assert.match(fs.readFileSync(file,'utf8'), /status: "changes"/);
  assert.deepEqual(lookup().notes.map(e=>e.note), ['Sửa tường']);
  assert.equal(store.catalog()[0].status,'changes');
});

test('five current checks allow a decision and keep their evidence after a status change', t=>{
  const {full,lookup,approve,file,report} = fixture(t);
  full();
  assert.equal(lookup().passed,true);
  assert.equal(approve().status,'approved');
  assert.equal(lookup().passed,true);
  assert.equal(lookup().status,'approved');
  assert.throws(approve, {status:409});
  report('clean');
  assert.equal(lookup().passed,true);
  fs.appendFileSync(file,'// updated\n');
  assert.equal(lookup().passed,false);
});

test('stale, failed, partial and mismatched checks cannot be approved', t=>{
  const {full,lookup,approve,report,store} = fixture(t);
  full();
  const revision = lookup().revision;
  for (const invalid of [
    {sha256:'old'}, {complete:false}, {finished:null}, {issues:['overlap']},
    {passed:false}, {rooms:['hall']}, {rooms:['hall','hall']}, {site:'elsewhere'}, {state:'unknown'},
  ]) {
    report('looted',invalid);
    assert.throws(approve,{status:409});
  }
  assert.throws(()=>store.review('sample',{revision,decision:'changes',note:'Revise'}),{status:409});
  assert.equal(lookup().notes.length,0);
});

test('every floor and sheet is required, including the platform release', t=>{
  const {full,approve,report,unit,platform,list,lookup} = fixture(t);
  full();
  for (const file of ['plan.png','plan-level-1.png','sheet-01.jpg','plan.json']) {
    fs.unlinkSync(path.join(report('clean'),file));
    assert.throws(approve,{status:409});
  }
  report('clean');
  unit.floors=3;
  list();
  assert.throws(approve,{status:409});
  unit.floors=2;
  platform.P0b.state='open';
  list();
  assert.deepEqual(lookup().blocked,['P0b']);
  assert.throws(approve,{status:409});
});

test('review route validates origin and payload and rejects a duplicate decision', async t=>{
  const {root,lookup,full} = fixture(t);
  full();
  const route = venueRoutes(root,{body:req=>req.payload,json:(_,status,data)=>({status,data})});
  const local='http://127.0.0.1:4321';
  const post = (payload,origin=local)=>route({method:'POST',payload,socket:{localPort:4321},
    headers:{origin,'content-type':'application/json'}}, {}, '/api/venues/sample/review');
  const payload={decision:'approved',revision:lookup().revision,note:''};
  assert.equal((await post(payload,'http://example.org')).status,403);
  assert.equal((await post(null)).status,400);
  assert.equal((await post({...payload,note:'x'.repeat(4001)})).status,400);
  const responses=await Promise.all([post(payload),post(payload)]);
  assert.deepEqual(responses.map(r=>r.status),[200,409]);
  assert.equal(lookup().notes.length,1);
});

test('media is limited to declared current artifacts from the selected state', async t=>{
  const {root,report} = fixture(t);
  const route = venueRoutes(root,{json:(_,status)=>status});
  const get = key=>route({method:'GET'}, {writeHead(){},end:b=>b.toString()}, '/api/venues/sample/media/'+key);
  report('overrun');
  assert.equal(await get('overrun~plan-level-1.png'),'plan-level-1.png');
  assert.equal(await get('overrun~report.json'),404);
  assert.equal(await get('clean~plan.png'),404);
  report('overrun',{sha256:'old'});
  assert.equal(await get('overrun~plan.png'),404);
});
