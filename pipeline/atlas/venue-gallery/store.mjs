import fs from 'node:fs';
import path from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { decisionAllowed, dependencies } from '../../h3/venue/catalog.mjs';
import { VENUE_STATES } from '../../../channel/h3/engine/venue-environment.js';

const sha = s => createHash('sha256').update(s).digest('hex');
const statusField = /(\bexport\s+const\s+meta\s*=\s*\{[^}]*?\bstatus\s*:\s*["'])(\w+)(["'])/;
const read = (file, fallback = null) => fs.existsSync(file) ? JSON.parse(fs.readFileSync(file,'utf8')) : fallback;
const reject = (message, status = 400) => { throw Object.assign(new Error(message), { status }); };
function replace(file, text) {
  const pending = file + '.' + randomUUID() + '.tmp';
  try {
    fs.writeFileSync(pending, text, { flag:'wx' });
    fs.renameSync(pending, file);
  } finally {
    if (fs.existsSync(pending)) fs.unlinkSync(pending);
  }
}

function evidence(dir, id, state, hashes) {
  const report = read(path.join(dir,'report.json'));
  if (!report || report.id !== id || report.state !== state) return null;
  const { site, source, total, rooms, issues, sheets, finished, sha256 } = report;
  const plan = read(path.join(dir,'plan.json'));
  const floors = Array.isArray(plan?.floors) ? plan.floors : [];
  const ids = floors.flatMap(f=>Array.isArray(f?.rooms) ? f.rooms.map(r=>r?.id) : []);
  const valid = s => typeof s === 'string' && /^[a-zA-Z0-9_-]+$/.test(s);
  const exists = file => fs.statSync(path.join(dir,file),{throwIfNoEntry:false})?.isFile();
  const plans = floors.map(({level},i)=>({level,file:i ? 'plan-level-'+level+'.png' : 'plan.png'}));
  const assets = Array.isArray(sheets) && sheets.length === Math.ceil(total/4) &&
    sheets.every((s,i)=>s==='sheet-'+String(i+1).padStart(2,'0')+'.jpg' && exists(s)) &&
    plans.length > 0 && plans.every(p=>Number.isInteger(p.level) && exists(p.file));
  const complete = !!(finished && report.complete === true && total > 0 && Array.isArray(rooms) &&
    rooms.length === total && ids.length === total && new Set(ids).size === total &&
    new Set(plans.map(p=>p.level)).size === plans.length && site && site === plan?.site &&
    ids.every(r=>valid(r) && rooms.includes(r)) && assets);
  const current = hashes.includes(sha256);
  const passed = complete && current && report.passed === true && Array.isArray(issues) && issues.length === 0;
  return { state, current, complete, passed, finished, site, source, issues:Array.isArray(issues) ? issues : [], rooms:Array.isArray(rooms) ? rooms : [],
    plans:assets ? plans : [], sheets:assets ? sheets : [], plan:current && finished && floors.length ? plan : null };
}

export function venueStore(root) {
  const listFile = path.join(root,'channel/atlas/venue_sets.json');
  const unitsDir = path.join(root,'pipeline/h3/compile/venues');
  const notesDir = path.join(root,'channel/atlas/venue_reviews');
  const moduleFile = id => path.join(unitsDir,id+'.mjs');
  const results = (id, state) => path.join(root,'episodes','_venue_'+id,'h3',state);
  function entry(u, platform) {
    const file = moduleFile(u.id);
    const source = fs.existsSync(file) ? fs.readFileSync(file,'utf8') : '';
    const blocked = dependencies(u).filter(p=>platform[p]?.state !== 'done');
    const status = source ? statusField.exec(source)?.[2] || 'wip' : blocked.length ? 'blocked' : 'free';
    const notesFile = path.join(notesDir,u.id+'.json');
    const notes = read(notesFile, []);
    const hash = sha(source), last = notes.at(-1);
    const checked = last?.resultHash === hash ? [hash,last.hash] : [hash];
    const checks = source ? VENUE_STATES.map(s=>evidence(results(u.id,s),u.id,s,checked)).filter(Boolean) : [];
    const primary = checks.find(c=>c.state==='clean');
    const passed = !blocked.length && checks.length === VENUE_STATES.length && checks.every(c=>
      c.passed && c.plans.length >= u.floors && c.site===primary?.site && c.source===primary.source &&
      c.rooms.length === primary.rooms.length && c.rooms.every(r=>primary.rooms.includes(r)));
    const revision = sha(JSON.stringify([hash,notes,checks,blocked,u]));
    return { id:u.id, name:u.name.split(' — ')[0], wave:u.wave, kind:u.kind, floors:u.floors, status,
      blocked, revision, hash, passed, notes, checks, file, notesFile, source, unit:u };
  }
  function lookup(id) {
    const { units,platform } = read(listFile);
    const u = units.find(u=>u.id===id);
    if (!u) reject('Không tìm thấy phim trường',404);
    return entry(u,platform);
  }
  function catalog() {
    const { units,platform } = read(listFile);
    return units.map(u=>{
      const {id,name,wave,status,revision,kind,blocked} = entry(u,platform);
      return {id,name,wave,status,revision,kind,blocked};
    });
  }
  function review(id, payload) {
    if (!payload || typeof payload.revision !== 'string') reject('Thiếu phiên bản phim trường.');
    const {revision,decision,note}=payload;
    const data=lookup(id);
    const {hash,notes,source,file,notesFile,status,passed}=data;
    if (data.revision!==revision) reject('Dữ liệu đã thay đổi. Xem lại trước khi gửi.',409);
    if (typeof note !== 'string' || note.length>4000) reject('Ghi chú không hợp lệ.');
    if (!decisionAllowed({status,decision,notes:note,passed,current:true}))
      reject('Cần đủ kết quả đạt để duyệt hoặc ghi chú để trả về sửa.',409);
    const next=source.replace(statusField,(_,start,old,end)=>start+decision+end);
    if (next===source) reject('Không cập nhật được trạng thái.',409);
    fs.mkdirSync(notesDir,{recursive:true});
    const event={at:new Date().toISOString(),decision,note:note.trim(),hash,resultHash:sha(next)};
    replace(notesFile,JSON.stringify([...notes,event],null,2)+'\n');
    try {
      if (sha(fs.readFileSync(file))!==hash) reject('Phiên bản mới đã được lưu. Vui lòng kiểm tra lại.',409);
      replace(file,next);
    } catch(error) {
      replace(notesFile,JSON.stringify(notes,null,2)+'\n');
      throw error;
    }
    return {status:decision,event};
  }
  return {catalog,lookup,review,results};
}
