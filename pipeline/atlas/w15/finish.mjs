import { name as base } from '../w14/streetscape.mjs';
export const name = 'BEL_downtown_w15';

// Four disconnected sites. Keep the empty kilometres between them out of the light map.
// [west, north, width, depth] in layout metres, in packing order.
const sites = [
  [318, -480, 512, 216],
  [-160, -40, 88, 88],
  [-700, 165, 56, 56],
  [-644, 288, 56, 56],
];
export function finishStreets(layout) {
  if (layout.trial?.phase !== 'W14') throw Error('W15 requires downtown W14');
  const place = layout.place.map((p) => {
    if (!p.frontage && !p.walkBoxes) return p;
    const radius = p.frontage ? Math.hypot(p.p.w, p.p.d) * 0.5 + 6 : p.p?.piece === 'lamp' ? 8 : 4;
    const site = sites.findIndex(
      ([x, z, w, d]) =>
        p.at[0] - x >= radius && p.at[1] - z >= radius && x + w - p.at[0] >= radius && z + d - p.at[1] >= radius,
    );
    if (site < 0) throw Error('Outside W15 light map: ' + p.at);
    const finish =
      p.frontage && ['cafe', 'bakery', 'bar', 'restaurant'].includes(p.frontage.use) ? 'brick' : 'limestone';
    return { ...p, lightSite: site, ...(p.frontage ? { finish } : {}) };
  });
  return {
    ...layout,
    place,
    streetFinish: { sites: structuredClone(sites) },
    source: layout.source + ' + W15 street materials',
    trial: { ...layout.trial, phase: 'W15', base },
  };
}
