// World coordinates keep the same clusters in the detailed and horizon meshes.
// [east km, south km, falloff radius in km], followed by the design ranges.
const plans = {
  BEL: {
    centres: [
      [121, 91.4, 1.65],
      [122, 92.5, 1.1],
      [124, 94, 1.45],
    ],
    peak: 45,
    base: 12,
    density: 0.92,
  },
  SLT: {
    centres: [
      [95.72, 89.02, 0.82],
      [94.3, 86.5, 0.48],
    ],
    peak: 34,
    base: 9,
    density: 0.68,
  },
  IRV: {
    centres: [
      [72.96, 56.18, 0.78],
      [75.2, 58.15, 0.52],
    ],
    peak: 29,
    base: 8,
    density: 0.55,
  },
  KES: {
    centres: [
      [123.35, 78.85, 0.66],
      [123, 77.1, 0.9],
    ],
    peak: 26,
    base: 7,
    density: 0.45,
  },
  THW: {
    centres: [
      [139.93, 88.62, 0.46],
      [141.38, 88.35, 0.58],
    ],
    peak: 23,
    base: 6,
    density: 0.36,
  },
  ALD: {
    centres: [
      [37, 32.2, 0.52],
      [41, 35.2, 0.48],
    ],
    peak: 22,
    base: 5,
    density: 0.28,
  },
};
export function skyline(city, origin, at, seed) {
  const plan = plans[city];
  if (!plan) return null;
  const x = origin[0] + at[0] / 1000,
    z = origin[1] + at[1] / 1000;
  const weight = Math.max(0, ...plan.centres.map(([a, b, r]) => 1 - Math.hypot(x - a, z - b) / r));
  const fraction = (Math.imul(seed ^ 0x2468, 2654435761) >>> 0) / 4294967296;
  return {
    tower: fraction < plan.density * Math.sqrt(weight),
    floors: 20 + Math.round((plan.peak - 20) * weight * (0.58 + (0.42 * (seed % 17)) / 16)),
    base: plan.base,
  };
}
export function distantKind(layout, lot) {
  if (!layout.draft?.skyline || lot.kind !== 'office_tower') return lot.kind;
  return skyline(lot.city, layout.frame.origin_km, lot.c, lot.seed)?.tower ? 'office_tower' : 'mixed_midrise';
}
