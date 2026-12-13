import { prepareArea, finishArea } from './area.mjs';
import { areas } from './sections.mjs';
export { cityNetwork as network } from './network.mjs';

const profiles = {
  IRV_foundry: { at: [65.5, 57.3], size: [1800, 1200], tree: 'tall', lamp: 1, brickShops: true },
  IRV_station: { at: [75.2, 58.15], tree: 'plane', lamp: 1, brickShops: true },
  // The continuous Lynmore ramp railing fronts all six bays. Retain this office's original entrance.
  IRV_downtown: {
    at: [72.8, 56.05],
    retain: (p) => p.lot === 'IRV-DTN-0897' && p.p.seed === 73018,
    tree: 'birch',
    lamp: 3,
    brickShops: true,
  },
  KES_narrows: { at: [123.8, 79.15], tree: 'tall', lamp: 4, stone: 'slate' },
};
export const baselines = areas.map((area) => area + '_w5');

export function developArea(base, area, plan, protectedIds) {
  const layout = prepareArea(base, area, plan, profiles[area]);
  if (area === 'KES_narrows') {
    // S0 stops at the W5 crop. Continue to its next surveyed point, on the suspension span axis.
    const end = layout.roads.find((r) => r.id === 'KES-S0').line.at(-1);
    const [x, z] = layout.frame.origin_km;
    const approach = plan.expressway.map(([a, b]) => [Math.round((a - x) * 1000), Math.round((b - z) * 1000)]);
    const index = approach.findIndex((p) => p[0] === end[0] && p[1] === end[1]);
    const join = approach[index + 1];
    if (index < 0 || join?.[0] !== end[0] || !(join[1] > end[1])) throw Error('Unverified Narrows approach');
    layout.bridgeApproach = { bridge: 'F-narrows', road: 'KES-S0', join };
  }
  return finishArea(layout, area, profiles[area], protectedIds, 'W17');
}
