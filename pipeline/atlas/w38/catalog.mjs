import { survey } from './survey.mjs';
const program = {
  BEL: [
    ['grand', 2, 98, 'stack', 'Bay Bridge approach via Harbor Boulevard'],
    ['centralcut', 2, 88, 'underpass', 'Through traffic towards downtown'],
    ['southlink', 0, 1, 'loop', 'Transfer between expressways'],
    ['airgate', 0, 79, 'trumpet', 'Airport approach'],
    ['midtown', 0, 6, 'viaduct', 'Cross-city through traffic'],
    ['kingsgate', 1, 85, 'flyover', 'Southern distributor'],
  ],
  SLT: [
    ['portlink', 1, 7, 'trumpet', 'Freight access to Calstead'],
    ['coastlink', 2, 8, 'flyover', 'Coastal distributor'],
    ['pemstead', 0, 68, 'underpass', 'Downtown bypass'],
  ],
  IRV: [
    ['millgate', 0, 83, 'viaduct', 'Industrial corridor'],
    ['belfield', 1, 74, 'flyover', 'Bay Expressway distributor'],
    ['corbin', 0, 58, 'loop', 'Heavy transport interchange'],
  ],
  KES: [
    ['baylink', 0, 6, 'flyover', 'Narrows approach on low ground'],
    ['belgate', 2, 63, 'viaduct', 'Elevated shore access'],
  ],
  ALD: [['walfield', 0, 18, 'cut', 'Hillside through route']],
  THW: [['fairfield', 0, 26, 'low', 'Low suburban crossing']],
};
export function catalogue(world, locked) {
  const scan = survey(world, locked);
  return Object.entries(program).flatMap(([city, plans]) => {
    const hits = scan(
      city,
      plans.map(([, n]) => city + '-S' + n),
    );
    return plans.map(([key, a, b, kind, purpose]) => {
      const matches = hits.filter(
        (h) =>
          (key !== 'fairfield' || Math.abs(h.at[1] - 91.95) < 0.01) &&
          (key !== 'corbin' || Math.abs(h.at[0] - 65.63) < 0.01) &&
          (key !== 'pemstead' || h.at[0] < 95) &&
          h.roads.join() === [city + '-S' + a, city + '-S' + b].join(),
      );
      const candidates = matches.filter(
        (h, i) => matches.findIndex((b) => Math.hypot(...b.at.map((x, k) => x - h.at[k])) < 0.001) === i,
      );
      if (candidates.length !== 1) throw Error(key + ': expected one dry intersection, found ' + candidates.length);
      return { ...candidates[0], id: city + '_' + key, kind, purpose };
    });
  });
}
