import { site } from '../draft/site.mjs';
import { settlements } from '../w32/settlements.mjs';
import { createTerrain } from '../../../channel/atlas/ground/terrain.mjs';
function crossing(world, area, v) {
  const {
      at: [x, z],
      bearing: a,
    } = v,
    side = v.id === 'V-eastbridge' ? 1 : -1;
  const { l, road, prop, building, finish, km } = site(world, area, [x - 0.8, z - 0.55, x + 0.8, z + 0.55], 36);
  const t = createTerrain(l.terrain.layers),
    c = Math.cos(a),
    s = Math.sin(a);
  const point = (u, b) => [u * c - b * s, u * s + b * c],
    angle = (-a * 180) / Math.PI;
  const end = 800 / c;
  road(
    v.road,
    world.roads.find((r) => r.id === v.road).name,
    [point(-end, 0), [0, 0], point(end, 0)],
    side === 1 ? 10 : 14,
    0,
    'arterial',
  );
  const main = [
    [0, 0],
    [0, side * 115],
    [side * 40, side * 155],
    [side * 232, side * 155],
    [side * 268, side * 116],
    [side * 268, 0],
  ];
  road(
    v.id + '-green',
    v.name + ' Lane',
    main.map((p) => point(...p)),
    7,
    1.4,
  );
  l.landStrips = [];
  l.draft.settlement = v.id;
  for (let i = 0; i < 8; i++)
    for (const dir of [-1, 1]) {
      const u = side * (53 + 24 * i),
        b = side * 155 + dir * (21 + (i % 3)),
        at = point(u, b),
        rot = angle + (dir > 0 ? 180 : 0);
      const shop = i < 2 && dir === side,
        tenant = side > 0 ? ['bakery', 'bank'][i] : ['cafe', 'restaurant'][i];
      building(
        shop ? 'shopfront_walkup' : 'detached_house',
        at,
        rot,
        { w: shop ? 16 : 11, d: 12, floors: i % 3 ? 1 : 2, ...(shop ? { tenant } : {}) },
        t.heightAt(...km(at)),
        shop ? v.name + ' ' + tenant : null,
      );
      l.landStrips.push({
        line: [point(u, b - dir * 5), point(u, side * 155 + dir * 4)],
        width: shop ? 13 : 3.8,
        lift: -0.021,
        color: '#b59f80',
      });
      prop('tree', point(u + 8, b - dir * 10), 0, { kind: i % 3 ? 'birch' : 'round' });
      prop('fence', point(u - 6, b - dir * 11), angle, { w: 7 }, 'yard_kit');
      if (i % 2 === 0) prop('lamp', point(u + 7, side * 155 + dir * 5));
    }
  for (let i = 0; i < 4; i++) {
    const at = point(side * (62 + 49 * i), -side * 34);
    building(
      'warehouse_shed',
      at,
      angle + (side === 1 ? 0 : 180),
      { w: 29, d: 16, bays: 3 },
      t.heightAt(...km(at)),
      i === 0 ? v.name + ' Exchange' : null,
    );
    l.landStrips.push({
      line: [point(side * (62 + 49 * i), -side * 6), at],
      width: 18,
      lift: -0.024,
      color: '#a49982',
    });
  }
  prop('gazebo', point(side * 134, side * 77), 0, { size: 8 }, 'park_kit');
  for (let i = 0; i < 32; i++)
    prop('tree', point(side * (28 + 6.5 * i), side * (42 + 8 * Math.sin(i * 0.71))), 0, {
      kind: i % 4 ? 'plane' : 'birch',
    });
  return finish();
}
export function crossroads(w) {
  const centres = settlements(w);
  return [
    ['SLT_cliffhaven', 'V-cliffhaven'],
    ['IRV_eastbridge', 'V-eastbridge'],
  ].map(([area, id]) =>
    crossing(
      w,
      area,
      centres.find((v) => v.id === id),
    ),
  );
}
