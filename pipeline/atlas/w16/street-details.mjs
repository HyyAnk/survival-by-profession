import { segDist, streetIndex } from '../blocks/geom.mjs';
import { shopUses } from '../w12/frontage.mjs';
import { entranceObstacles, portal } from '../w13/frontages.mjs';
import { avenueTree, footprints } from '../w14/furniture.mjs';
import { station, widthAt } from '../../../channel/h3/engine/street-section.js';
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
function architecture(layout, roads, index, protectedIds, style) {
  const obstacles = entranceObstacles(layout);
  const lots = new Set(layout.lots.filter((l) => l.kind === 'filler' && !protectedIds.has(l.id)).map((l) => l.id));
  for (const p of layout.place) {
    if (
      p.prop ||
      p.frontage ||
      !lots.has(p.lot) ||
      style.retain?.(p) ||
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
    const frontage = portal({ ...p, p: params }, index, local, layout.city);
    if (!frontage) continue;
    p.p = params;
    p.frontage = frontage;
    p.finish =
      tenant && (style.brickShops || ['cafe', 'bakery', 'bar', 'restaurant'].includes(tenant))
        ? 'brick'
        : (style.stone ?? 'limestone');
  }
}
function furniture(layout, roads, index, style) {
  for (const p of layout.place) {
    if (p.lot || p.streetZone || p.m !== 'street_kit' || p.p.piece === 'car' || !index.onWalk(...p.at)) continue;
    const road = roads.find((r) =>
      r.line.some((b, i) => {
        if (!i) return false;
        const d = segDist(p.at, r.line[i - 1], b);
        const half = r.section?.surface ? widthAt(r, station(r.section, p.at)).half : r.w / 2 - r.walk;
        return d >= half + 0.65 && d <= half + 1.8;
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
      p.p = avenueTree(seed, style.tree, layout.city);
      p.treeGrate = true;
    } else if (piece === 'lamp') p.p = { piece, seed: style.lamp };
    p.streetZone = road.id;
    p.walkBoxes = footprints(p.p, layout.city);
  }
}
export function detailStreets(layout, protectedIds, style) {
  const roads = layout.roads.filter((r) => r.role),
    index = streetIndex(layout);
  furniture(layout, roads, index, style);
  architecture(layout, roads, index, protectedIds, style);
  // One bounded RG map per active layout, independent of the distant network.
  layout.streetFinish = { sites: [[-1024, -768, 2048, 1536]], density: 2 };
  for (const p of layout.place)
    if (p.frontage || p.walkBoxes) {
      if (Math.abs(p.at[0]) > 1020 || Math.abs(p.at[1]) > 764) throw Error('Outside street light map ' + p.at);
      p.lightSite = 0;
    }
  return {
    frontages: layout.place.filter((p) => p.frontage).length,
    streetProps: layout.place.filter((p) => p.streetZone).length,
  };
}
