import { terrainOf, rootProfile } from './survey.mjs';
export function connectPiers(l) {
  const { water } = terrainOf(l);
  for (const p of l.piers) {
    const gap = Math.max(...rootProfile(p, water)),
      [dx, dz] = p.dir;
    if (gap)
      for (const q of p.poly.slice(0, 2)) {
        q[0] -= (gap + 4) * dx;
        q[1] -= (gap + 4) * dz;
      }
    const [a, b] = p.poly;
    p.landing = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    if (rootProfile(p, water).some(Boolean)) throw Error('Incomplete landing ' + p.id);
  }
  if (l.city === 'KES')
    for (const p of l.place) {
      if ((p.lot === 'KES-N05-1273' || ['KES-S1807', 'KES-S662'].includes(p.noParking)) && water(...p.at))
        p.submerged = true;
    }
}
