import { bakeStreets, streetsKey } from '../../../channel/h3/engine/city-streets.js';
import { makeSection } from '../../../channel/h3/engine/street-section.js';
import { segDist, streetIndex } from '../blocks/geom.mjs';
import { alignStreetProps } from '../w11/refit.mjs';
import { shopUses } from '../w12/frontage.mjs';
import { entranceObstacles, portal } from '../w13/frontages.mjs';
import { avenueTree, footprints } from '../w14/furniture.mjs';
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

// Test the shop window, not the lot centre. The frontage must face that road.
function facing(p, roads) {
  const t = (p.rot * Math.PI) / 180,
    dx = Math.sin(t),
    dz = Math.cos(t);
  const x = p.at[0] + (dx * p.p.d) / 2,
    z = p.at[1] + (dz * p.p.d) / 2;
  return roads.some((r) =>
    r.line.some(([bx, bz], i) => {
      if (!i) return false;
      const [ax, az] = r.line[i - 1],
        u = bx - ax,
        v = bz - az;
      if (Math.abs(dx * u + dz * v) > 0.34 * Math.hypot(u, v)) return false;
      const f = ((x - ax) * u + (z - az) * v) / (u * u + v * v);
      if (!(f >= 0 && f <= 1)) return false;
      const dist = (ax + u * f - x) * dx + (az + v * f - z) * dz;
      return dist >= r.w / 2 - 1 && dist <= r.w / 2 + 8;
    }),
  );
}
function architecture(layout, roads, index, protectedIds, port) {
  const obstacles = entranceObstacles(layout);
  const lots = new Set(layout.lots.filter((l) => l.kind === 'filler' && !protectedIds.has(l.id)).map((l) => l.id));
  for (const p of layout.place) {
    if (
      p.prop ||
      p.frontage ||
      !lots.has(p.lot) ||
      !['shopfront_walkup', 'office_midrise', 'office_tower'].includes(p.m) ||
      !facing(p, roads)
    )
      continue;
    const tenant = shopUses.get(p.name);
    if (p.m === 'shopfront_walkup' && !tenant) continue;
    const local = obstacles.filter(
      (o) => Math.hypot(o.at[0] - p.at[0], o.at[1] - p.at[1]) < Math.hypot(p.p.w, p.p.d) / 2 + 7,
    );
    const params = tenant ? { ...p.p, tenant } : p.p;
    const frontage = portal({ ...p, p: params }, index, local);
    if (!frontage) continue;
    p.p = params;
    p.frontage = frontage;
    p.finish = tenant && (port || ['cafe', 'bakery', 'bar', 'restaurant'].includes(tenant)) ? 'brick' : 'limestone';
  }
}
function furniture(layout, roads, index, port) {
  for (const p of layout.place) {
    if (p.lot || p.streetZone || p.m !== 'street_kit' || p.p.piece === 'car' || !index.onWalk(...p.at)) continue;
    const road = roads.find((r) =>
      r.line.some((b, i) => {
        if (!i) return false;
        const d = segDist(p.at, r.line[i - 1], b);
        return d >= r.w / 2 - r.walk + 0.65 && d <= r.w / 2 - r.walk + 1.8;
      }),
    );
    if (
      !road ||
      [
        [0.6, 0],
        [-0.6, 0],
        [0, 0.6],
        [0, -0.6],
      ].some(([dx, dz]) => index.inRoad(p.at[0] + dx, p.at[1] + dz))
    )
      continue;
    const { piece, seed } = p.p;
    if (piece === 'tree') {
      p.p = avenueTree(seed, port ? 'birch' : 'plane');
      p.treeGrate = true;
    } else if (piece === 'lamp') p.p = { piece, seed: port ? 4 : 1 };
    p.streetZone = road.id;
    p.walkBoxes = footprints(p.p);
  }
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
  const roads = layout.roads.filter((r) => r.role),
    index = streetIndex(layout);
  furniture(layout, roads, index, port);
  architecture(layout, roads, index, protectedIds, port);
  // One bounded RG map per active layout. Keep the two sites 10 km apart out of each other's texture.
  layout.streetFinish = { sites: [[-1024, -768, 2048, 1536]], density: 2 };
  for (const p of layout.place)
    if (p.frontage || p.walkBoxes) {
      if (Math.abs(p.at[0]) > 1000 || Math.abs(p.at[1]) > 744) throw Error('Outside Bellhaven light map ' + p.at);
      p.lightSite = 0;
    }
  layout.source += ' + W16 Bellhaven';
  layout.trial = {
    ...base.trial,
    phase: 'W16',
    base: port ? harborBase : downtownBase,
    frontages: layout.place.filter((p) => p.frontage).length,
    streetProps: layout.place.filter((p) => p.streetZone).length,
  };
  return layout;
}
