import { Worker, workerData, parentPort } from "node:worker_threads";
import "../../../channel/h3/engine/clips/index.js";
import { compileSceneTracks, evalTrack, worldJoints } from "../../../channel/h3/engine/motion-track.js";
import { dimsForRig } from "../../../channel/h3/engine/motion-ik.js";

const fps = 30;
function performer({ scene,cast,world }) {
  const tracks = compileSceneTracks(structuredClone(scene),Object.entries(cast.actors),
    (_,c) => dimsForRig(c.rig ?? cast.rig,c),null,world);
  return (actor,frame) => {
    const t = frame/fps, tr = tracks.get(actor);
    const p = evalTrack(tr,t), joints = worldJoints(tr,p);
    const contacts = (scene.contacts ?? []).filter(c => (c.by === actor || c.on === actor) && c.t0 <= t && t < c.t1)
      .map(c => [c.kind,c.by,c.limb,c.on,c.point]);
    const pose = [p.root.x,p.root.z,p.root.yaw,...["pelvisP","headP","haLP","haRP","anLP","anRP","elLP","elRP","knLP","knRP"]
      .flatMap(k => joints[k].toArray())];
    if (!pose.every(Number.isFinite)) throw new Error("Invalid pose " + frame);
    return { frame,pose,clip:p.clip,support:["L","R"].filter(s => p.feet[s].planted),contacts };
  };
}

function sample(at,actor,frame,prev) {
  const row = at(actor,frame);
  row.velocity = row.pose.slice(0,2).map((v,i) => (v-prev.pose[i])*fps);
  return row;
}

function continueTake({source,requests}) {
  const at = performer(source);
  return requests.map(({actor,last,count}) => {
    const result = [];
    let prev = last;
    for (let i=0;i<count;i++) {
      prev = sample(at,actor,prev.frame+1,prev);
      result.push(prev);
    }
    return result;
  });
}

if (workerData?.kind === "h3-continuation") parentPort.postMessage(continueTake(JSON.parse(workerData.payload)));

const difference = (a,b) => Math.max(...a.map((n,i) => Math.abs(n-b[i])));
export function compareContinuation(last,expected,actual) {
  if (expected.length !== actual.length || !actual.length) throw new Error("Incomplete continuation");
  let maxPose = 0, maxVelocity = 0;
  for (const [i,a] of actual.entries()) {
    const e = expected[i];
    if (a.frame !== last.frame+1+i || a.frame !== e.frame) throw new Error("Repeated or skipped frame");
    for (const key of ["clip","support","contacts"])
      if (JSON.stringify(e[key]) !== JSON.stringify(a[key])) throw new Error("Changed " + key + " at " + a.frame);
    maxPose = Math.max(maxPose,difference(e.pose,a.pose));
    maxVelocity = Math.max(maxVelocity,difference(e.velocity,a.velocity));
  }
  if (!(maxPose < 1e-6 && maxVelocity < 1e-6)) throw new Error("Discontinuous pose or velocity");
  return { first:actual[0].frame,last:actual.at(-1).frame,frames:actual.length,maxPose,maxVelocity,
    support:last.support,contacts:last.contacts,speed:Math.hypot(...actual[0].velocity) };
}

// Source is a frozen motion score, not baked future poses. Only the previous frame crosses the seam.
// The worker compiles its own tracks and seeks straight to the next tick, without a warm-up.
export async function verifyHandoff({scene,cast,world},cuts) {
  const source = {scene,cast,world}, at = performer(source);
  const requests = [], reference = [];
  for (const {actor,frame,count = 90} of cuts) {
    if (!Number.isInteger(frame) || frame < 2 || !Number.isInteger(count) || count < 1 ||
        frame+count-1 >= scene.duration*fps) throw new Error("Bad continuation window");
    let prev = at(actor,frame-2);
    const last = sample(at,actor,frame-1,prev);
    requests.push({actor,last,count});
    prev = last;
    reference.push(Array.from({length:count},(_,i) => prev = sample(at,actor,frame+i,prev)));
  }
  const payload = JSON.stringify({source,requests});
  const rows = await new Promise((resolve,reject) => {
    const worker = new Worker(new URL(import.meta.url),{ execArgv:[],workerData:{kind:"h3-continuation",payload} });
    worker.once("message",resolve);
    worker.once("error",reject);
    worker.once("exit",code => { if (code) reject(new Error("Continuation worker exited " + code)); });
  });
  return requests.map(({actor,last},i) => ({actor,checkpoint:last,...compareContinuation(last,reference[i],rows[i])}));
}
