import { createTerrain } from '../../../channel/atlas/ground/terrain.mjs';
import { segDist } from '../blocks/geom.mjs';
export function village({ l, km, road, prop, building }) {
  const T = createTerrain(l.terrain.layers),
    level = (x, z) => T.heightAt(...km([x, z]));
  road(
    'WV-market',
    'Market Street',
    [
      [-628, -200],
      [-628, -465],
      [-440, -465],
      [-440, -394],
    ],
    9,
    1.8,
  );
  road(
    'WV-cross',
    'School Walk',
    [
      [-628, -394],
      [-544, -394],
    ],
    6,
    1.5,
  );
  road(
    'WV-orchard',
    'Orchard Row',
    [
      [800, -278],
      [1100, -278],
      [1100, -200],
      [800, -200],
    ],
    6,
    1,
  );
  road(
    'WV-brook',
    'Brook End',
    [
      [-485.7144, 100],
      [-795, 100],
      [-795, -42],
      [-668, -42],
      [-668, 100],
    ],
    7,
    1,
  );
  const path = (line, width, color = '#bca881') => l.landStrips.push({ line, width, color, lift: -0.032 });
  function frontage(x, z, rot, i, tenant) {
    const a = (rot * Math.PI) / 180,
      s = Math.sin(a),
      c = Math.cos(a),
      at = (dx, dz) => [x + dx * c + dz * s, z - dx * s + dz * c];
    const h = level(x, z);
    building(
      tenant ? 'shopfront_walkup' : i % 5 === 1 ? 'rowhouse' : 'detached_house',
      [x, z],
      rot,
      { w: tenant ? 16 : 10 + (i % 3), d: 12, floors: 1 + (i % 3 === 0 ? 1 : 0), ...(tenant ? { tenant } : {}) },
      h,
      tenant?.toUpperCase(),
    );
    path([at(0, 5), at(0, 19)], tenant ? 18 : 3.5);
    prop('tree', at(8, 9), 0, { kind: i % 3 ? 'round' : 'birch' });
    if (tenant) {
      prop('bench', at(-6, 13), rot);
      prop('lamp', at(8, 14));
    } else {
      prop('fence', at(-7, 12), rot, { w: 8 }, 'yard_kit');
      prop(i % 2 ? 'carport' : 'shed', at(-8, -9), rot, { w: 5, d: 4 }, 'yard_kit');
      prop('mailbox', at(-3, 14), rot);
      if (i % 3 === 0) prop('car', at(5, 11), rot + 90);
    }
  }
  for (let i = 0; i < 8; i++) {
    frontage(-649 - (i % 3), -238 - i * 28, 90, i, ['pharmacy', 'bank', 'clinic', 'restaurant'][i]);
    if (i < 5) frontage(-606, -245 - i * 27, -90, i + 1);
  }
  for (let i = 0; i < 6; i++) {
    frontage(-597 + i * 26, -486 - (i % 3), 0, i);
    frontage(-595 + i * 26, -444, 180, i + 1);
  }
  for (let i = 0; i < 9; i++) {
    frontage(842 + i * 28, -299 - (i % 3), 0, i, i === 1 ? 'cafe' : null);
    if (i !== 3 && i !== 4) frontage(842 + i * 28, -222, 180, i + 2);
  }
  for (let i = 0; i < 9; i++) {
    frontage(-759 + i * 27, 122 + (i % 4), 180, i, i === 6 ? 'bakery' : null);
    if (i !== 3 && i < 7) frontage(-759 + i * 27, 79, 0, i + 2);
  }
  for (let i = 0; i < 4; i++) frontage(-816, -16 + i * 26, 90, i);
  for (const [x, z] of [
    [-504, -302],
    [-730, 12],
    [950, -249],
  ]) {
    prop('gazebo', [x, z], 0, { size: 7 }, 'park_kit');
    prop('picnic', [x - 13, z + 7], 0, { size: 5 }, 'park_kit');
    prop('playground', [x + 14, z - 8], 0, { size: 10 }, 'park_kit');
    path(
      [
        [x - 23, z],
        [x + 23, z],
      ],
      2.6,
    );
  }
  for (const [x, z] of [
    [-605, -207],
    [833, -207],
    [-550, 107],
  ])
    prop('bus_stop', [x, z]);
  for (const [x, z] of [
    [-730, 12],
    [-500, -300],
    [950, -249],
  ]) {
    for (let k = -2; k <= 2; k++) {
      prop('tree', [x + 11 * k, z - 17 + Math.sin(k) * 2], 0, { kind: k % 2 ? 'plane' : 'birch' });
      if (k !== 0) prop('fence', [x + 11 * k, z - 19], 0, { w: 11 }, 'yard_kit');
    }
  }
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 9; j++) {
      const x = 841 + 8 * j,
        z = -365 + 10 * i;
      prop('tree', [x, z], 0, { kind: i % 3 ? 'round' : 'birch' });
    }
  for (let i = 0; i < 12; i++) prop('fence', [826 + i * 8, -318], 0, { w: 8 }, 'yard_kit');
  for (let i = 0; i < 31; i++) {
    const z = -151 + i * 8,
      x = -609 + i * 5.7;
    path(
      [
        [x, z],
        [-323, z],
      ],
      8.1,
      i % 6 < 3 ? '#97a154' : '#9ba556',
    );
    if (i !== 12) prop('fence', [x - 5, z], -54.5, { w: 9.8 }, 'yard_kit');
    if (i % 3 === 0) prop('tree', [x + 8, z], 0, { kind: 'round' });
  }
  path(
    [
      [-342, -200],
      [-342, -134],
      [-510, -134],
    ],
    4,
  );
  for (let i = 0; i < 13; i++) {
    prop('tree', [-467 + 10 * i, -164 + 2 * Math.sin(i)], 0, { kind: i % 2 ? 'round' : 'plane' });
    prop('tree', [-382 + 5 * i, -76 + 3 * Math.cos(i)], 0, { kind: 'round' });
  }
  // Keep older tree rows, lane markers and fences away from the new cross streets.
  l.place = l.place.filter(
    (p) =>
      !p.prop ||
      !l.roads.slice(3).some((r) => r.line.some((q, i) => i && segDist(p.at, r.line[i - 1], q) < r.w / 2 + 1.1)),
  );
  l.draft.communities = ['Westvale Green', 'Orchard Row', 'Brook End'];
}
export function hedges(l, prop) {
  for (const [i, f] of l.fields.entries()) {
    const { x, z, w, d } = f;
    if (i % 3 !== 0)
      for (let j = 6; j < d - 4; j += 8) {
        if ((j > 45 && j < 66) || j % 37 < 6) continue;
        prop('tree', [x - 3 + Math.sin(j * 0.34), z + j], 0, { kind: j % 5 ? 'round' : 'tall' });
      }
    if (i % 2)
      l.landStrips.push({
        line: [
          [x, z - 4],
          [x + w * 0.45, z - 5],
          [x + w, z - 4],
        ],
        width: 3.6,
        color: '#778344',
        lift: -0.03,
      });
  }
  for (let j = 0; j < 10; j++)
    for (let i = 0; i < 15; i++) {
      const x = -565 + i * 11,
        z = 390 + j * 12;
      prop('tree', [x + Math.sin(i + j), z], 0, { kind: 'round' });
    }
  l.fields.push({ x: -571, z: 384, w: 172, d: 124, crop: 'orchard' });
  l.landStrips.push({
    line: [
      [-571, 385],
      [-571, 511],
      [-395, 511],
      [-395, 385],
      [-571, 385],
    ],
    width: 4,
    color: '#b69f74',
    lift: -0.02,
  });
}
