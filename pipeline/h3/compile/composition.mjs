// Compile story intent before choosing optics. Keep vehicle rigs and explicit world cameras intact.
const spans = { geography: 4.6, action: 2.65, travel: 2.7, dialogue: 1.92, observe: 2.2, reaction: 1.65 };

export function composeShot(shot, position) {
  if (!shot.frame || shot.frame.vehicle) return shot;
  const { intent, subjects, t0, t1 } = shot;
  const ids = [...new Set(subjects)];
  if (!ids.length) return shot;
  const samples = Array.from({length: 7}, (_, i) => t0 + (t1 - t0) * i / 6);
  const groups = samples.map(t => ids.map(id => position(id, t)).filter(Boolean));
  const spread = Math.max(0, ...groups.flatMap(group => group.flatMap(([x,z]) =>
    group.map(([a,b]) => Math.hypot(x-a, z-b)))));
  const centres = groups.filter(g => g.length).map(g =>
    [0,1].map(k => g.reduce((sum, p) => sum + p[k], 0) / g.length));
  const travel = Math.max(0, ...centres.map(([x,z]) => Math.hypot(x-centres[0][0],z-centres[0][1])));
  const size = Math.max(spans[intent] ?? spans.observe, (spread + 1.5) * 9/16);
  const frame = { on: ids.length === 1 ? ids[0] : ids, from: shot.frame.from ?? 0, size: +size.toFixed(3) };
  if (intent === "dialogue" || intent === "reaction") frame.shift = [0, -.22];
  if (shot.emphasis === "face") {
    frame.size = "close";
    delete frame.shift;
  }
  if (intent === "dialogue" && ids.length === 2) {
    frame.two = ids;
    delete frame.on;
  }
  // Leave ground below a moving pair and a little height above a crowded foreground.
  if (intent === "action" || intent === "geography") frame.height = ids.length > 2 ? 2.1 : 1.65;
  if (shot.crowdView) {
    frame.height = 2.78;
    frame.size = Math.max(frame.size, 5.3);
  }
  return { ...shot, subjects: ids, frame, follow: travel > .35 || intent === "action" ? "pan" : "still" };
}
