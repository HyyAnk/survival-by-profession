// Passage windows are in scene seconds. Keep the first opening for legacy
// consumers, but closing and reopening must also survive a backwards seek.
export function doorTiming(sp) {
  const windows = [];
  let start = sp.state === "open" ? 0 : null;
  function close(t) {
    if (start != null && t > start) windows.push([start,t]);
    start = null;
  }
  if (sp.openAnim) {
    const a = sp.openAnim;
    if (start == null && Math.abs(a.openAngle ?? 1.38) >= 1.1)
      start = a.openStart + Math.max(.01,a.openDur ?? .8);
    if (a.closeStart != null && Math.abs(a.restAngle ?? a.baseAngle ?? (sp.state === "open" ? 1.4 : 0)) < 1.1)
      close(a.closeStart);
  } else if (sp.venueDoors) {
    if (sp.open != null) start = sp.open >= .94 ? 0 : null;
    for (const e of sp.venueDoors) {
      if (e.op === "close") close(e.t0);
      if (e.op === "open" && start == null) start = e.t1;
    }
  } else start ??= sp.swing?.openAt ?? sp.openAt;
  close(Infinity);
  const swingSide = sp.swing === "out" || sp.swingDir === "out" ? -1 : 1;
  const swingReach = sp.type === "gym_double_doors" ? (sp.width ?? 2.4)/2 : (sp.width ?? 1.15);
  return { windows, openAt:windows[0]?.[0] ?? null, swingSide, swingReach };
}

export function passageStart(door,t,hold=0) {
  if (door.brokenAt != null && t >= door.brokenAt) return door.brokenAt;
  if (!door.windows) return door.openAt != null && t >= door.openAt ? door.openAt : null;
  for (const [start,end] of door.windows) if (t >= start && t+hold < end) return start;
  return null;
}

export function nextPassage(door,t,hold) {
  if (passageStart(door,t,hold) != null) return t;
  let next = door.brokenAt ?? Infinity;
  for (const [start,end] of door.windows) if (start > t && start+hold < end) next = Math.min(next,start);
  return next;
}

// Return the fraction along the segment, including a crossing at either end.
export function doorCrossing(d,x,z,point,pad) {
  const a = (x-d.cx)*d.nx + (z-d.cz)*d.nz;
  const b = (point[0]-d.cx)*d.nx + (point[1]-d.cz)*d.nz;
  if (Math.abs(a-b) < 1e-6 || a*b > 0) return null;
  const u = a/(a-b);
  const across = (x+(point[0]-x)*u-d.cx)*d.nz - (z+(point[1]-z)*u-d.cz)*d.nx;
  return Math.abs(across) <= d.halfW + pad ? u : null;
}
