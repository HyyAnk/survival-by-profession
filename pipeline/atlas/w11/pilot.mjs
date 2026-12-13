import { bakeStreets, streetsKey } from '../../../channel/h3/engine/city-streets.js';
import { makeSection } from '../../../channel/h3/engine/street-section.js';
import { alignStreetProps, refitLot } from './refit.mjs';
import { dressCorners, shopSide, officeSide, lindenSide } from './sidewalks.mjs';

export const corners = ['0437', '0441', '0450', '0451'].map((n) => 'BEL-FIN-' + n);
export const origin = [569.0914771741018, -386.4188260966598];
export const baseline = 'BEL_downtown_w5';

export function validateSource(layout, atlas, lots, usage) {
  if (
    layout.atlas_version !== 2 ||
    atlas.version !== 2 ||
    layout.city !== 'BEL' ||
    layout.blocks?.version !== 2 ||
    layout.frame.origin_km.join() !== '121,91.4' ||
    layout.streets?.key !== streetsKey(layout)
  )
    throw Error('Expected Bellhaven downtown W5 with matching V2 street polygons');
  const ids = new Set([...lots, ...atlas.landmarks, ...atlas.reserves, ...atlas.features].map((l) => l.id));
  const venues = Object.values(atlas.venue_sites);
  const featured = new Set(
    Object.values(usage.episodes).flatMap((e) => Object.keys(e.lots).filter((id) => e.lots[id] === 'featured')),
  );
  for (const id of [...featured, ...venues.flat()]) {
    if (!ids.has(id) || corners.includes(id)) throw Error('Missing or protected site: ' + id);
  }
  for (const id of corners) {
    if (layout.lots.find((l) => l.id === id)?.kind !== 'filler') throw Error('Missing or locked corner: ' + id);
  }
  return { featured: [...featured], venues: venues.length };
}

export function pilot(base, variant) {
  if (!['B', 'C', 'B2'].includes(variant)) throw Error('Expected B, C or B2');
  const layout = structuredClone(base);
  const roads = ['BEL-S123', 'BEL-S58'].map((id) => layout.roads.find((r) => r.id === id));
  const [langwick, linden] = roads;
  const median = variant === 'C' ? 4 : 0;
  langwick.section = makeSection(langwick, origin, {
    lanes: 6,
    carriageway: 20,
    walk: variant === 'B2' ? { negative: shopSide, positive: officeSide } : 6,
    median,
    plateau: [156, 156],
    ends: [216, 216],
    opening: 19,
  });
  linden.section = makeSection(linden, origin, {
    lanes: 4,
    carriageway: 14,
    walk: variant === 'B2' ? { negative: lindenSide, positive: lindenSide } : 6,
    plateau: [34, 44],
    ends: [51, 66],
  });
  const lots = layout.lots.filter((l) => corners.includes(l.id)).map((l) => refitLot(layout, l, roads));
  const props = alignStreetProps(layout, roads);
  if (variant === 'B2') props.corners = dressCorners(layout, langwick, linden);
  layout.streets = bakeStreets(layout);
  layout.trial = { phase: 'W11', variant, base: baseline, origin, lots, props };
  return layout;
}
