import { Worker } from 'node:worker_threads';
import fs from 'node:fs';
import path from 'node:path';
import { VENUE_STATES } from '../../../channel/h3/engine/venue-environment.js';
import { venueStore } from './store.mjs';

function preview(id,room,state,site) {
  return new Promise((resolve,reject)=>{
    const worker = new Worker(new URL('./preview-worker.mjs',import.meta.url),{workerData:{id,room,state,site}});
    const timer = setTimeout(()=>{
      worker.terminate();
      reject(new Error('Dựng cảnh quá thời gian.'));
    },60000);
    worker.once('error',reject);
    worker.once('message',resolve);
    worker.once('exit',code=>{
      clearTimeout(timer);
      if (code!==0) reject(new Error('Không dựng được cảnh.'));
    });
  });
}

function previews(store) {
  const cache=new Map();
  return async (data, room, state)=>{
    const {id,hash,checks} = data;
    const check=checks.find(c=>c.state===state && c.plan);
    // A missing state must not move a review to the first city of the same type.
    const reference=check || checks.find(c=>c.current && c.source==='atlas');
    const site=reference?.source==='atlas' ? reference.site : undefined;
    const key=[id,hash,site || '',state,room || ''].join(':');
    if (check && Array.isArray(check.rooms) && (!room || check.rooms.includes(room))) {
      const {plan,site,source}=check;
      const name=room || check.rooms[0];
      const folder=path.join(store.results(id,state),'stages',name);
      const files=['world','cast','scene'].map(k=>[k,path.join(folder,k+'.json')]);
      if (/^[\w-]+$/.test(name) && files.every(([,f])=>fs.existsSync(f)))
        return {plan,site,source,room:name,captured:true,stage:Object.fromEntries(files.map(([k,f])=>[k,JSON.parse(fs.readFileSync(f,'utf8'))]))};
    }
    if (!cache.has(key)) {
      const result=preview(id,room,state,site).catch(error=>{cache.delete(key);throw error;});
      cache.set(key,result);
      if(cache.size>8) cache.delete(cache.keys().next().value);
    }
    const result=await cache.get(key);
    if (room && result.room!==room) throw Object.assign(new Error('Không tìm thấy phòng.'),{status:404});
    return result;
  };
}

export function venueRoutes(root,{body,json}) {
  const store=venueStore(root), fetchPreview=previews(store);
  return async function route(req,res,url) {
    try {
      if (url==='/api/venues' && req.method==='GET') return json(res,200,store.catalog());
      const m=/^\/api\/venues\/(\w+)(?:\/(review|room|media)(?:\/([\w.-]+(?:~[\w.-]+)?))?)?$/.exec(url);
      if (!m) return json(res,404,{error:'Không tìm thấy đường dẫn.'});
      const [,id,op,key]=m;
      if (req.method==='POST' && op==='review' && !key) {
        if (req.headers.origin && !['http://localhost:','http://127.0.0.1:'].some(prefix=>req.headers.origin===prefix+req.socket.localPort) ||
          !req.headers['content-type']?.startsWith('application/json')) return json(res,403,{error:'Chỉ lưu từ Kho 3D trên máy này.'});
        return json(res,200,store.review(id,await body(req)));
      }
      if (req.method!=='GET') return json(res,405,{error:'Yêu cầu không hợp lệ.'});
      const data=store.lookup(id);
      const {revision,status,unit,checks,blocked,notes,passed,source}=data;
      if (op==='media') {
        const [state,file]=key?.includes('~') ? key.split('~') : ['clean',key];
        const report=checks.find(c=>c.state===state);
        if (!report?.plan || ![...report.sheets,...report.plans.map(p=>p.file)].includes(file)) return json(res,404,{error:'Không có ảnh kiểm tra.'});
        const contents=fs.readFileSync(path.join(store.results(id,state),file));
        res.writeHead(200,{'Content-Type':file.endsWith('.png')?'image/png':'image/jpeg','Cache-Control':'no-store'});
        return res.end(contents);
      }
      const detail={unit,revision,status,notes,blocked,passed,checks:checks.map(({plan,...c})=>c)};
      if (!op) return json(res,200,detail);
      const [state,room]=key?.includes('~') ? key.split('~') : ['clean',key];
      if (!source || op!=='room' || !VENUE_STATES.includes(state) || (room && !/^[\w-]+$/.test(room))) return json(res,404,{error:'Chưa có cảnh 3D.'});
      const result=await fetchPreview(data,room,state);
      if (revision!==store.lookup(id).revision) return json(res,409,{error:'Cảnh vừa thay đổi. Vui lòng thử lại.'});
      const floors=result.plan.floors.map(f=>({level:f.level,rooms:f.rooms.map(({id,name,rect})=>({id,name,rect}))}));
      return json(res,200,{...result,plan:undefined,floors,revision});
    } catch(error) {
      if (!error.status) console.error(new Date().toISOString(),'[ERROR] [STEP:venue-gallery]',url,error.message);
      return json(res,error.status || 500,{error:error.status?error.message:'Không đọc được dữ liệu phim trường. Vui lòng thử lại.'});
    }
  };
}
