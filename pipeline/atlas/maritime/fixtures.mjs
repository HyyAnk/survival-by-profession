import { read } from '../draft/publish.mjs';
import { createTerrain } from '../../../channel/atlas/ground/terrain.mjs';
import { chartLayout } from '../../../channel/h3/engine/maritime/chart.js';
export const areas = [
  'SLT_seaport_w38',
  'BEL_oldharbor_w21',
  'KES_narrows_w21',
  'THW_downtown_w21',
  'ALD_river_w21',
  'IRV_downtown_w21',
];
export function site(name) {
  const layout = chartLayout(read('layout', name)),
    t = layout.terrain;
  const terrain = createTerrain(t.layers, { seed: t.seed, W: t.region_km[0], H: t.region_km[1], urban: t.urban });
  const km = (x, z) => [layout.frame.origin_km[0] + x / 1000, layout.frame.origin_km[1] + z / 1000];
  return { layout, waterAt: (x, z) => terrain.waterAt(...km(x, z)), bed: (x, z) => terrain.heightAt(...km(x, z)) };
}
