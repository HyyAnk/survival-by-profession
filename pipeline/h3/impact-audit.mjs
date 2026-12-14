// Read the actual rendered transforms. Measurements are in metres and seconds.
const round = x => Math.round(x * 10000) / 10000;
const xyz = node => node.position.clone().setFromMatrixPosition(node.matrixWorld);
const near = (a,b) => Math.abs(a-b) < .001;

// Sample in stage seconds and invert the edit clock only for playback.
export function sampleTimes(at, duration, clock) {
  const start = clock(0), end = clock(duration);
  if (at < start || at > end) return [];
  const times = [];
  for (const offset of [-1/30, Math.min(.001,end-at), .025, .06, .10, .14, .22, .35, .52]) {
    const stage = at + offset;
    if (stage < start || stage > end) continue;
    let lo = 0, hi = duration;
    for (let i=0; i<36; i++) {
      const mid = (lo+hi)/2;
      if (clock(mid) < stage) lo = mid;
      else hi = mid;
    }
    times.push(hi);
  }
  return times;
}

function motionSample(fig, pose) {
  if (!fig?.root.visible || !fig.head || !fig.pelvis) return null;
  const origin = xyz(fig.root), head = xyz(fig.head), chest = xyz(fig.chestAnchor ?? fig.pelvis);
  const feet = ["L","R"].map(side => {
    const lock = pose?.feet?.[side], ankle = fig["ankle"+side];
    if (!ankle || !(lock?.w > .999) || lock.stepping || pose.reaching?.["foot"+side]?.w > 0) return null;
    return xyz(ankle);
  });
  const wrists = [fig.handL, fig.handR].filter(Boolean).map(n => xyz(n));
  return { origin, head, feet, inside: wrists.some(p => p.distanceTo(chest) < .065 || p.distanceTo(head) < .125) };
}

function movement(a,b,dt) {
  if (!a || !b || dt <= 0) return {};
  const rootTravel = round(a.origin.distanceTo(b.origin)), headTravel = round(a.head.distanceTo(b.head));
  const jump = rootTravel > .08 + 5*dt || headTravel > .15 + 12*dt;
  const plantedTravel = Math.max(...b.feet.map((p,i) => {
    const q = a.feet[i];
    return p && q ? Math.hypot(p.x-q.x,p.z-q.z) : 0;
  }));
  return { jump, rootTravel, headTravel, plantedTravel:round(plantedTravel),
    slide: plantedTravel > .005, inside:b.inside };
}

function measureFx(scene, index, p, camera) {
  let nearest = Infinity, area = 0, burst = null;
  const range = Math.max(.1,camera.position.distanceTo(p));
  for (const obj of scene.children) {
    if (!obj.visible || obj.userData.contactIndex !== index) continue;
    if (obj.name === "contact streak") {
      const tip = obj.position.clone().set(0,.5,0).applyMatrix4(obj.matrixWorld);
      nearest = Math.min(nearest, tip.distanceTo(p));
    } else if (obj.name === "contact flecks") {
      burst = round(xyz(obj).distanceTo(p));
      for (const m of obj.children) if (m.visible) {
        const d = Math.max(.1,xyz(m).distanceTo(camera.position));
        area += Math.PI*m.scale.x*m.scale.y*m.material.opacity*(range/d)**2;
      }
    }
  }
  return { tip: Number.isFinite(nearest) ? round(nearest) : null, burst,
    // Projected opaque-equivalent area against a reference head silhouette.
    coverage: round(area/(Math.PI*.2**2)) };
}

export function readContact(frame, index, sampleSurface, prior, evalTrack) {
  const {scene,camera,shotEvents,figures,motionTracks,t,crowdSim} = frame;
  const ev = shotEvents[index], p = ev.surface?.point ?? ev.crowdPoint ?? ev.target;
  const ndc = p.clone().project(camera);
  const track = motionTracks.get(ev.on);
  const body = motionSample(figures.get(ev.on), track && evalTrack(track,t));
  const hit = track?.hits.find(h => near(h.t,ev.impactT) && h.region);
  const member = ev.crowdId && crowdSim?.impacts.find(h => h.event === ev);
  const crowd = member && crowdSim.evalMember(member.i,t);
  const drift = ev.surface?.point ? round(sampleSurface(ev.surface).distanceTo(p)) : null;
  let hidden = false;
  for (let m = ev.surface?.mesh; m; m = m.parent) if (!m.visible) hidden = true;
  const clip = track?.segs.findLast(s => s.t0 <= ev.impactT + .002)?.clip?.name;
  return { body, t, sample: {
    at: round(t), offset: round(t-ev.impactT), drift, hidden,
    onCamera: [ndc.x,ndc.y,ndc.z].every(n => Math.abs(n) <= 1),
    resolved: ev.on ? !!ev.surface : ev.crowdId ? !!member : true,
    reacted: ev.on ? !!hit || !!track?.segs.some(s => near(s.t0,ev.impactT) && s.impact)
      : crowd ? !crowd.alive : !ev.crowdId,
    signature: hit ? [clip,hit.region,hit.contactSide,hit.mode,round(hit.side ?? 0)].join("/") : null,
    ...movement(prior?.body,body,t-(prior?.t ?? t)), ...measureFx(scene,index,p,camera),
  }};
}

export function auditContacts(rows) {
  const issues = [];
  const flag = (row,code,level="warn") => issues.push({code,level,index:row.index,actor:row.actor,at:row.at});
  let previous, run = 0;
  for (const row of rows) {
    const samples = row.samples, first = samples.find(s => s.offset >= 0);
    if (!first || !first.resolved) {
      flag(row,"CONTACT_MISSING","error");
      previous = null;
      continue;
    }
    if (row.linked && [first.tip, first.burst].some(gap => gap == null || gap > .012)) flag(row,"CONTACT_GAP","error");
    if (row.linked && !first.reacted) flag(row,"REACTION_TIME","error");
    if (row.mark && samples.some(s => s.offset >= 0 && !s.hidden && (s.drift == null || s.drift > .004))) flag(row,"MARK_DRIFT","error");
    if (samples.some(s => s.coverage > .22)) flag(row,"FX_COVERAGE");
    if (!first.onCamera || first.hidden) flag(row,"OFF_CAMERA");
    if (samples.some(s => s.jump)) flag(row,"MOTION_JUMP");
    if (samples.some(s => s.inside)) flag(row,"BODY_OVERLAP");
    if (samples.some(s => s.slide)) flag(row,"FOOT_SLIDE");
    run = first.signature && first.signature === previous ? run+1 : 1;
    if (run === 3) flag(row,"REPEATED_REACTION");
    previous = first.signature;
  }
  return { total:rows.length, errors:issues.filter(i => i.level === "error").length, issues, rows };
}
