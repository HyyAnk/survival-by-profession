import { streetsKey } from '../../../channel/h3/engine/city-streets.js';
import { detailStreets } from '../w16/street-details.mjs';
import { localNetwork } from '../w16/network.mjs';
import { applySections } from './sections.mjs';

export function prepareArea(base, area, plan, style) {
  if (
    !style ||
    base.city !== area.slice(0, 3) ||
    base.atlas_version !== 2 ||
    base.blocks?.version !== 2 ||
    base.size_m?.join() !== (style.size ?? [1600, 1100]).join() ||
    base.trial ||
    base.streets?.key !== streetsKey(base) ||
    style.at.some((v, i) => Math.abs(v - base.frame.origin_km[i]) > 1e-7)
  )
    throw Error('Invalid W5 input ' + area);
  const layout = structuredClone(base);
  layout.network = localNetwork(plan, layout);
  return layout;
}

export function finishArea(layout, area, style, protectedIds, phase) {
  applySections(layout, area, style.sections);
  const counts = detailStreets(layout, protectedIds, style);
  layout.source += ' + ' + phase + ' ' + area;
  layout.trial = { phase, base: area + '_w5', ...counts };
  return layout;
}
