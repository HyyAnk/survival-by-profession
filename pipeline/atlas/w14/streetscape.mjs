import { offsetPoint, station, widthAt, walkProfile } from '../../../channel/h3/engine/street-section.js';
import { r2, streetIndex } from '../blocks/geom.mjs';
import { name as w13 } from '../w13/frontages.mjs';
import { avenueTree, footprints } from './furniture.mjs';

export const name = 'BEL_downtown_w14';
const lateral = (q, [x, z]) => (z - q.origin[1]) * q.axis[0] - (x - q.origin[0]) * q.axis[1];
const yaw = (q, side) => r2((-Math.atan2(q.axis[1], q.axis[0]) * 180) / Math.PI + (side < 0 ? 180 : 0));

// The local road has no name in V2. Use the actual crossing, never a new street ID.
function localSection(road, linden) {
  if (road?.cls !== 'local' || road.walk !== 3) throw Error('Expected the 3 m local pavements north of Linden');
  const [a, b] = road.line.slice(-2),
    u = lateral(linden, a),
    v = lateral(linden, b);
  if (u * v >= 0) throw Error('Missing local crossing');
  const origin = a.map((x, i) => x + ((b[i] - x) * u) / (u - v));
  const axis = b.map((x, i) => x - a[i]),
    length = Math.hypot(...axis);
  return {
    id: road.id,
    origin,
    axis: axis.map((x) => x / length),
    half: road.w / 2 - road.walk,
    walk: road.walk,
    furniture: 1.2,
    clear: 1.8,
    extent: 86,
  };
}

function avenue(p, q, s, side, offset) {
  const { piece, seed } = p.p;
  let next = piece;
  const main = q.lanes === 6;
  // W13 seeds pin the two forecourts. Move the western shelter closer to the
  // crossing and move the two trees off the clinic and Linden House sight lines.
  if (main && side < 0) {
    if (piece === 'newsstand' || seed === 40176) next = 'bench';
    if (seed === 38197) next = 'bus_stop';
    if (seed === 55422) {
      next = 'lamp';
      s = -31.2;
    }
    if (seed === 94986) s = -26.5;
    if (seed === 69914) s = 24;
  }
  if (main && side > 0) {
    if (seed === 82199) s = 26.4;
    if (seed === 97494) {
      s = 32;
      next = 'bench';
      p.pickup = 'taxi';
    }
    if (seed === 41596) s = -21.6;
    if (seed === 34975) next = 'lamp';
  }
  if (next === 'tree') {
    const blossom = main && side < 0 && Math.abs(s) < 36;
    p.p = avenueTree(seed, blossom ? 'blossom' : main ? 'plane' : 'birch');
    p.treeGrate = true;
  } else if (next === 'lamp') p.p = { piece: next, seed: main ? 1 : 4 };
  else if (next === 'bus_stop') {
    p.p = { piece: next, seed: 1 };
    p.pickup = 'bus';
    offset = 1;
  } else if (next !== piece) p.p = { piece: next, seed };
  p.rot = yaw(q, ['bus_stop', 'lamp'].includes(next) ? -side : side);
  return { s, offset };
}

function localFurniture(p, q, side, s, order) {
  // Warm lanterns, low seating and planting, no overhanging highway fixtures.
  const seq =
    side > 0
      ? ['lamp', 'bench', 'planter', 'lamp', 'bin', 'planter', 'lamp', 'bench', 'planter', 'lamp', 'planter', 'bin']
      : ['bin', 'planter', 'lamp', 'bench', 'hydrant', 'planter', 'lamp', 'bench', 'planter'];
  const piece = seq[order % seq.length];
  p.p = { piece, seed: piece === 'lamp' ? 3 : p.p.seed };
  p.at = offsetPoint(q, s, side * (q.half + 0.68)).map(r2);
  p.rot = yaw(q, side);
}

export function furnish(base) {
  if (base.trial?.phase !== 'W13') throw Error('W14 requires downtown W13');
  const layout = structuredClone(base),
    index = streetIndex(layout);
  const road = (id) => layout.roads.find((r) => r.id === id);
  const main = road('BEL-S123'),
    cross = road('BEL-S58');
  if (main?.section?.lanes !== 6 || cross?.section?.lanes !== 4) throw Error('Missing Langwick or Linden section');
  const local = localSection(road('BEL-S3060'), cross.section);
  layout.streetscape = { local, main: main.id, cross: cross.id };
  const laneProps = [[], []];
  const mark = (p, id) => {
    p.streetZone = id;
    p.walkBoxes = footprints(p.p);
    if (p.pickup === 'taxi') {
      p.taxiPost = 1.46;
      p.walkBoxes.push([r2(p.taxiPost - 0.08), -0.08, r2(p.taxiPost + 0.08), 0.08, 2.05]);
    }
    if (
      p.p.piece !== 'car' &&
      (!index.onWalk(...p.at) ||
        [
          [0.6, 0],
          [-0.6, 0],
          [0, 0.6],
          [0, -0.6],
        ].some(([x, z]) => index.inRoad(p.at[0] + x, p.at[1] + z)))
    )
      throw Error('Off pavement ' + id + ' ' + p.p.piece + ' ' + p.at);
  };
  for (const p of layout.place) {
    if (!p.prop || p.m !== 'street_kit') continue;
    const along = station(local, p.at),
      n = lateral(local, p.at);
    if (!p.lot && Math.abs(along) <= local.extent && Math.abs(along) > 14 && Math.abs(n) < local.half + local.walk) {
      if (p.p.piece === 'car') mark(p, local.id);
      else laneProps[n > 0 ? 1 : 0].push({ p, along });
      continue;
    }
    for (const r of [main, cross]) {
      const q = r.section,
        s = station(q, p.at),
        u = lateral(q, p.at),
        side = Math.sign(u);
      if (Math.abs(s) < (r === main ? 14 : 20) || s < -(r === main ? q.plateau[0] : q.ends[0]) || s > q.plateau[1])
        continue;
      const w = widthAt(r, s, side),
        d = Math.abs(u) - w.half;
      const court = p.lot === 'BEL-FIN-0450' && s < 0 && d > 5 && d < 11;
      if (d < 0 || (!court && d > w.walk)) continue;
      if (!court && d < walkProfile(q.walk, side).furniture) {
        const target = avenue(p, q, s, side, d);
        p.at = offsetPoint(q, target.s, side * (widthAt(r, target.s, side).half + target.offset)).map(r2);
      }
      mark(p, r.id);
      break;
    }
  }
  for (const [i, row] of laneProps.entries()) {
    row.sort((a, b) => a.along - b.along);
    for (const [order, { p, along }] of row.entries()) {
      localFurniture(p, local, i ? 1 : -1, along, order);
      mark(p, local.id);
    }
  }
  const props = layout.place.filter((p) => p.streetZone);
  if (props.filter((p) => p.pickup === 'taxi').length !== 1 || props.filter((p) => p.pickup === 'bus').length !== 2)
    throw Error('Missing pickup sites');
  layout.source += ' + W14 pedestrian streets';
  layout.trial = { ...layout.trial, phase: 'W14', base: w13, streetProps: props.length };
  return layout;
}
