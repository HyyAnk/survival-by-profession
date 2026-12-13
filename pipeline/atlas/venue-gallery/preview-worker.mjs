// Keep draft imports isolated from the gallery process and from other unit previews.
import { parentPort, workerData } from 'node:worker_threads';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const {id,room,state,site} = workerData;
process.env.H3_CHECK_VENUE = id;
const { checkTarget, checkPlan, compileCheckStage } = await import('../../h3/venue/check-stage.mjs');
const target = await checkTarget(id,site);
const plan = checkPlan(target);
const selected = plan.floors.flatMap(f=>f.rooms).find(r=>r.id===room) || plan.floors[0].rooms[0];
const dir = fs.mkdtempSync(path.join(os.tmpdir(),'h3-preview-'));
try {
  const stage = compileCheckStage(target,plan,selected,state,dir);
  parentPort.postMessage({ plan, site:target.site, source:target.source, room:selected.id, captured:false, stage });
} finally {
  for (const file of fs.readdirSync(dir,{recursive:true}).reverse()) {
    const item=path.join(dir,file);
    if (fs.statSync(item).isDirectory()) fs.rmdirSync(item);
    else fs.unlinkSync(item);
  }
  fs.rmdirSync(dir);
}
