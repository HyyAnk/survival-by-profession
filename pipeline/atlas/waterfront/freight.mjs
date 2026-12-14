import { cut } from '../draft/cut.mjs';
import { bakeStreets } from '../../../channel/h3/engine/city-streets.js';
import { banks } from './banks.mjs';
import { connectPiers } from './piers.mjs';
import { pip } from '../lib.mjs';
import { segDist } from '../blocks/geom.mjs';

export function freight() {
  const l = cut('SLT_freight', [98.6, 94.5, 100.4, 96]);
  l.draft = { wave: 44 };
  l.trial = { phase: 'W44', frontages: 0 };
  l.waterfront = { terminal: 'pier:PRT:1374' };
  connectPiers(l);
  const p = l.piers.find((o) => o.id === l.waterfront.terminal);
  const [a, b] = p.dir,
    at = (s, t) => [p.landing[0] + a * s - b * t, p.landing[1] + b * s + a * t];
  const gate = l.roads.find((o) => o.id === 'SLT-S140').line.at(-1);
  const road = [gate, [-82, -49], at(-22, 36), at(-17, 15), at(-8, 4), at(0, 0)];
  l.roads.push({ id: 'SLT-freight', name: 'Quay Road', w: 17, walk: 2.5, cls: 'drive', line: road });
  l.place = l.place.filter(
    (o) => !o.prop || (!pip(o.at, p.poly) && !road.some((v, i) => i && segDist(o.at, road[i - 1], v) < 11)),
  );
  for (const s of [112, 168, 224])
    l.place.push({
      m: 'warehouse_shed',
      at: at(s, -68),
      rot: (-Math.atan2(b, a) * 180) / Math.PI,
      p: { w: 42, d: 26, bays: 5, seed: 300 + s },
    });
  l.waterfront.truck = [
    ...road,
    at(72, 0),
    at(245, 0),
    at(530, 0),
    at(550, 8),
    at(558, 28),
    at(550, 48),
    at(530, 56),
    at(114, 56),
    at(88, 42),
    at(72, 0),
  ];
  l.waterfront.walk = [at(1, -13), at(570, -13)];
  l.streets = bakeStreets(l);
  banks(l);
  return { layout: l, name: 'SLT_freight_w44' };
}
