import { prepareArea, finishArea } from '../w17/area.mjs';
import { riverGardens } from './river-gardens.mjs';
import { districts } from './districts.mjs';
export { network } from './network.mjs';

export const baselines = Object.keys(districts).map((area) => area + '_w5');

export function developArea(base, area, plan, protectedIds) {
  const style = districts[area];
  const layout = prepareArea(base, area, plan, style);
  finishArea(layout, area, style, protectedIds, 'W18');
  if (area === 'ALD_river') {
    riverGardens(layout);
    layout.trial.streetProps = layout.place.filter((p) => p.streetZone).length;
  }
  return layout;
}
