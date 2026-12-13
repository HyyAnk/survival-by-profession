import { detailStreets } from './street-details.mjs';
import { bakeStreets, streetsKey } from '../../../channel/h3/engine/city-streets.js';
import { makeSection } from '../../../channel/h3/engine/street-section.js';
import { alignStreetProps } from '../w11/refit.mjs';
import { name as downtownBase } from '../w15/finish.mjs';
import { localNetwork } from './network.mjs';

export const downtown = 'BEL_downtown_w16',
  harbor = 'BEL_oldharbor_w16',
  harborBase = 'BEL_oldharbor_w5';

function brookford(layout) {
  const road = layout.roads.find((r) => r.id === 'BEL-S95');
  const [a, b] = road.line;
  const origin = a.map((v, i) => (v + b[i]) / 2);
  road.section = makeSection(road, origin, {
    lanes: 4,
    carriageway: 14,
    plateau: [67, 67],
    ends: [94, 94],
    walk: { negative: { furniture: 1.8, clear: 2.7, front: 1 }, positive: { furniture: 1.8, clear: 2.7, front: 1 } },
  });
  alignStreetProps(layout, [road]);
  layout.streets = bakeStreets(layout);
}

export function expand(base, plan, protectedIds) {
  const port = base.frame.origin_km.join() === '110.5,92.15';
  if (
    base.city !== 'BEL' ||
    base.atlas_version !== 2 ||
    base.blocks?.version !== 2 ||
    base.size_m.join() !== '1600,1100' ||
    base.streets.key !== streetsKey(base) ||
    (port ? base.trial != null : base.frame.origin_km.join() !== '121,91.4' || base.trial?.phase !== 'W15')
  )
    throw Error('Invalid Bellhaven baseline');
  const layout = structuredClone(base);
  layout.network = localNetwork(plan, layout);
  if (port) brookford(layout);
  const counts = detailStreets(
    layout,
    protectedIds,
    port ? { tree: 'birch', lamp: 4, brickShops: true } : { tree: 'plane', lamp: 1 },
  );
  layout.source += ' + W16 Bellhaven';
  layout.trial = {
    ...base.trial,
    phase: 'W16',
    base: port ? harborBase : downtownBase,
    ...counts,
  };
  return layout;
}
