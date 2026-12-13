import { buildModel } from '../../../channel/atlas/kit/kit.mjs';
import * as street from '../../../channel/atlas/kit/models/street_kit.mjs';
import { r2 } from '../blocks/geom.mjs';

// Bake from the near mesh even when the first tile H3 prepares is the far one.
// The canopy, parasol, lamp arms and shelter roof never close a walking lane.
const model = (p, city) => buildModel(street, { ...p, city }, 0, { street_kit: street });
function bounds(parts) {
  const pts = parts.flatMap((o) => o.tris).filter((v) => v[1] < 2.05);
  if (!pts.length) throw Error('No pedestrian footprint');
  const axis = (i) => pts.map((v) => v[i]);
  const x = axis(0),
    z = axis(2);
  return [
    Math.min(...x),
    Math.min(...z),
    Math.max(...x),
    Math.max(...z),
    Math.min(2.05, Math.max(...parts.flatMap((o) => o.tris.map((v) => v[1])))),
  ].map(r2);
}

export function footprints(p, city = 'BEL') {
  const { parts, errors } = model(p, city);
  if (errors.length) throw Error(p.piece + ': ' + errors.join(', '));
  if (p.piece === 'bollards') return parts.map((o) => bounds([o]));
  if (p.piece === 'bus_stop') return parts.filter((o) => o.at[1] < 2.05).map((o) => bounds([o]));
  return [bounds(parts)];
}

export function avenueTree(seed, kind, city = 'BEL') {
  // Lift the lowest branch above a person's head, including on small seed variants.
  const p = { piece: 'tree', kind, seed, scale: 1, form: kind === 'conifer' ? 3 : seed % 2 };
  const leaves = model(p, city).parts.filter((o) => o.mat.startsWith('leaf') || o.mat.startsWith('blossom'));
  const low = Math.min(...leaves.flatMap((o) => o.tris.map((v) => v[1])));
  // Narrow verges cannot accommodate an oversized crown just to raise its lowest branch.
  if (kind === 'tall' && low < 2.25 / 1.12) return avenueTree(seed, 'birch', city);
  if (!Number.isFinite(low) || low < 1) throw Error('Unexpected crown for seed ' + seed);
  p.scale = Math.ceil(Math.max(0.93, 2.25 / low) * 100) / 100;
  return p;
}
