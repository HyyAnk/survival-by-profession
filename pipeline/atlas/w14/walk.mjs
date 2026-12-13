import { offsetPoint } from '../../../channel/h3/engine/street-section.js';

// From Greywater Bank's forecourt, across both zebras, past the corner cafe,
// then round the block onto the smaller street. Coordinates in layout metres.
export function walkRoute(layout) {
  const { main, cross, local } = layout.streetscape;
  const point = (id) => (s, u) => offsetPoint(layout.roads.find((r) => r.id === id).section, s, u);
  const a = point(main),
    b = point(cross);
  const side = (s) => offsetPoint(local, s, local.half + local.furniture + local.clear / 2);
  const points = [
    a(-27, 19.4),
    a(-27, 14.5),
    a(-25.2, 12.8),
    a(-16.2, 12.8),
    a(-14.6, 11.55),
    a(-14.6, -12.6),
    a(-13.5, -14.1),
    b(-17.6, 10.35),
    b(-17.6, -8.95),
    b(-19.2, -10),
    b(-34, -10),
    b(-51, -9.15),
    b(-60.6, -9.15),
    side(10.7),
    side(14),
    side(42),
  ];
  let duration = 0;
  const segs = points.slice(1).map((to, i) => {
    const start = points[i],
      t0 = duration;
    duration += Math.hypot(to[0] - start[0], to[1] - start[1]) / 1.38;
    return { t0, clip: 'walk', to, arrive: duration, smooth: 0.65 };
  });
  const start = { pos: points[0], yaw: Math.atan2(points[1][0] - points[0][0], points[1][1] - points[0][1]) };
  return { spec: { start, segs }, duration };
}
