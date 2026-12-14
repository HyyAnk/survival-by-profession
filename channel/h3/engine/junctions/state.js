import { frames } from './sections.js';
export const junctionModes = ['normal', 'evacuation', 'blackout', 'flood', 'abandoned'];
export function operation(junction, disaster) {
  const mode =
    disaster?.junction ??
    (disaster?.day >= 8 ? 'abandoned' : disaster?.day > 0 ? 'evacuation' : disaster?.blackout ? 'blackout' : 'normal');
  if (!junctionModes.includes(mode)) throw Error('Invalid junction mode ' + mode);
  const flooded = mode === 'flood' && junction.tunnel;
  const closed =
    mode === 'abandoned'
      ? [...junction.decks, ...(junction.tunnel ? [junction.tunnel] : [])].map((d) => d.id)
      : flooded
        ? [junction.tunnel.id]
        : [];
  return { mode, closed, blackout: mode === 'blackout' || mode === 'abandoned' || disaster?.blackout === true };
}
export function flood(out, tunnel) {
  const [a, b, c, d] = frames(tunnel.line);
  const level = b.y + 3.2;
  const edge = (high, low) => {
    const t = (level - low.y) / (high.y - low.y);
    return [low.x + (high.x - low.x) * t, level, low.z + (high.z - low.z) * t];
  };
  const [left, right] = frames([edge(a, b), edge(d, c)]);
  out.band('water', left, right, -7.35, 7.35, 0);
  for (const f of [a, d]) {
    out.box('edge', f, 0, 0.04, 12, 0.92, 0.55);
    for (let i = -5; i <= 5; i += 2) out.box('warning', f, i, 0.24, 1, 0.52, 0.6);
    out.colliders.push({
      id: tunnel.id + ':closure:' + f.s,
      model: 'barricade',
      center: [f.x, f.z],
      rot: f.rot,
      half: [0.3, 6],
      y0: f.y,
      h: 1,
    });
  }
}
