import { CLOSE_SHARE } from "./compile/emphasis.mjs";

const bins = () => ({wide:0, full:0, mediumWide:0, medium:0, close:0, detail:0, unclassified:0});
const round = n => +n.toFixed(4);
const inside = p => p && Math.abs(p.x) <= 1 && Math.abs(p.y) <= 1;
const sizes = h => h >= .36 ? "close" : h >= .235 ? "medium" :
  h >= .175 ? "mediumWide" : h >= .12 ? "full" : "wide";

function figures(cam, bodies, project, blocked) {
  const out = [];
  for (const {id,head,feet,radius} of bodies) {
    const h = project(cam,head);
    if (!inside(h) || blocked(head)) continue;
    const foot = project(cam,feet);
    const height = h.ky*radius;
    const body = foot ? Math.hypot((h.x-foot.x)*16/9,h.y-foot.y)/2 + height/2 : null;
    out.push({id,...h,height,body,cropped:Math.abs(h.y)+height>1 || Math.abs(h.x)+radius*h.kx>1});
  }
  return out.filter(b => !out.some(a => a.z < b.z-.1 &&
    Math.hypot((a.x-b.x)*16/9,a.y-b.y) < a.height*.85));
}

// Normalized projected head diameter is stable even when a character crouches or falls.
// Count an insert separately, since a hand or a prop has no visible head.
export function measureShot({shot, ids, sample, project, hz=4}) {
  if (!(Number.isFinite(hz) && hz>0)) throw new Error("Invalid camera sampling rate");
  const seconds = bins(), required = new Set(ids), visible = new Map();
  let samples = 0, maxHead = 0, maxBody = 0, cropped = 0;
  const duration = shot.t1-shot.t0;
  const start = Math.ceil(shot.t0*hz-1e-7), end = Math.ceil(shot.t1*hz-1e-7);
  const count = Math.max(1,end-start);
  for (let i=0; i<count; i++) {
    const t = start===end ? shot.t0 : (start+i)/hz;
    const {cam,bodies,blocked} = sample(t);
    const seen = figures(cam,bodies,project,blocked);
    for (const b of seen) visible.set(b.id,(visible.get(b.id) || 0)+1);
    const leads = required.size ? seen.filter(b=>required.has(b.id)) : seen;
    const h = Math.max(0,...seen.map(b=>b.height));
    maxHead = Math.max(maxHead,h);
    maxBody = Math.max(maxBody,...leads.map(b=>b.body ?? 0));
    if (leads.some(b=>b.cropped)) cropped++;
    const bin = shot.emphasis === "detail" ? "detail" : h ? sizes(h) : "unclassified";
    seconds[bin] += duration/count;
    samples++;
  }
  const visibility = Object.fromEntries([...required].map(id=>[id,round((visible.get(id)||0)/samples)]));
  return {seconds,samples,maxHead:round(maxHead),maxBody:round(maxBody),cropped:round(cropped/samples),visibility};
}

export function framingSummary(report,shots,warnings) {
  const seconds = bins();
  let samples = 0, prev = null;
  for (const {shot:i,framing:f} of report) {
    if (!f) continue;
    samples += f.samples;
    for (const k in seconds) seconds[k] += f.seconds[k];
    const s = shots[i], duration = s.t1-s.t0;
    const tight = f.seconds.close+f.seconds.detail >= duration*.5;
    if (tight && !s.beat) warnings.push("[CAM_SCALE] shot "+i+" reads close without a named beat");
    if (tight && prev?.tight) warnings.push("[CAM_SCALE] consecutive close-ups at "+s.t0+"s");
    const handInsert = s.emphasis === "detail" && s.cinematic?.role === "detail";
    if (!handInsert && f.cropped > .25) warnings.push("[CAM_EDGE] shot "+i+" crops a head in "+Math.round(f.cropped*100)+"% of samples");
    // A detail shot is checked against the projected hands. Faces may be outside by design.
    for (const [id,share] of Object.entries(handInsert ? {} : f.visibility))
      if (share < .5) warnings.push("[CAM_VISIBILITY] shot "+i+" "+id+" head visible in "+Math.round(share*100)+"% of samples");
    const ids = Object.keys(f.visibility).sort().join("|");
    if (ids && prev?.ids === ids && !s.beat && !prev.beat && prev.look === s.look &&
        Math.abs(prev.height-f.maxHead)<.035 && duration<2.5)
      warnings.push("[CAM_REPEAT] check the cut at "+s.t0+"s with the same subjects and scale");
    prev = {tight,ids,height:f.maxHead,beat:s.beat,look:s.look};
  }
  const total = Object.values(seconds).reduce((a,b)=>a+b,0);
  const share = total ? (seconds.close+seconds.detail)/total : 0;
  if (share>CLOSE_SHARE+1e-6) warnings.push("[CAM_SCALE] close and detail "+round(share*100)+"% of runtime");
  for (const k in seconds) seconds[k] = round(seconds[k]);
  return {seconds,samples,closeShare:round(share)};
}
