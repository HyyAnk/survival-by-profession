const steel = '#465560',
  stone = '#ada79a';
export function approaches(env, kit) {
  const { frame, heightAt, waterAt, streets } = env;
  let sections = 0;
  for (const pc of kit.place) {
    if (pc.p.kind !== 'ramp' || Math.hypot(...pc.at) > 800) continue;
    const { at, box, pole, solid } = frame(pc.at, pc.dir, heightAt);
    for (const side of [-1, 1]) {
      const t = side * (pc.half + 7.5);
      for (let s = -pc.len / 2 + 5; s < pc.len / 2 - 3; s += 4) {
        const [x, z] = at(s, t);
        if (waterAt(x, z) || streets.inRoad(x, z) || env.occupied(x, z, 2.6)) continue;
        box('#9a998f', s, -0.046, t, 4.04, 0.15, 3.2);
        box(stone, s, 0.065, t + side * 1.55, 4, 0.18, 0.22);
        box('#555c59', s, 0.035, t - side * 1.26, 3.98, 0.03, 0.29);
        if (sections % 4 === 0) {
          solid(steel, s, 0.45, t + side * 1.48, 0.18, 0.9, 0.18);
          pole('#ffe2a3', s, 0.97, t + side * 1.48, 0.21, 0.18, 0.21);
          box(steel, s, 1.09, t + side * 1.48, 0.25, 0.08, 0.25);
          for (let k = -4; k <= 4; k++) box(steel, s + k * 0.11, 0.057, t - side * 1.26, 0.05, 0.025, 0.33);
        }
        sections++;
      }
    }
  }
  return sections;
}
export function underpass({ frame, piers, bridge }) {
  const pr = piers.find((p) => p.id === 'pier:HFR:1433');
  if (!pr) return 0;
  const { at, box, pole } = frame(pr.landing, pr.dir, pr.top + 0.06);
  for (let s = 7; s <= 99; s += 2) {
    const roof = bridge(...at(s, 0));
    if (roof != null && roof - pr.top < 4.8) throw Error('Low Narrows passage');
    box('#807e72', s, 0, 0, 2.01, 0.036, 5.5);
    for (const side of [-1, 1]) {
      box('#dacba9', s, 0.023, side * 2.52, 2, 0.016, 0.11);
      if (s % 12 !== 7) continue;
      pole('#4d5858', s, 0.55, side * 3.8, 0.19, 1.1, 0.19);
      pole('#f3d29a', s, 1.13, side * 3.8, 0.21, 0.16, 0.21);
    }
  }
  return 94;
}
