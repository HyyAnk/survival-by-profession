import { createTerrain } from '../../../channel/atlas/ground/terrain.mjs';
import { clearance } from '../countryside/clearance.mjs';
export function waterside({ l, prop, building, km }, reservoir) {
  const strip = (line, width, color, lift = -0.025) => (l.landStrips ??= []).push({ line, width, color, lift });
  if (reservoir) {
    l.works = [
      {
        line: [
          [0, -115],
          [0, 81],
        ],
        width: 70,
      },
    ];
    for (const side of [-1, 1])
      strip(
        [
          [side * 39, -12],
          [side * 39, -89],
        ],
        5,
        '#938978',
      );

    for (const side of [-1, 1]) {
      const X = side * 255;
      strip(
        [
          [X, 6],
          [X, 30],
        ],
        14,
        '#9b9283',
      );
      strip(
        [
          [X - 30, 21],
          [X + 30, 21],
        ],
        9,
        '#938c81',
      );
      strip(
        [
          [X, -7],
          [X, -62],
          [side * 171, -62],
          [side * 148, -45],
        ],
        6,
        '#aa997c',
      );
      for (let j = 0; j < 6; j++) prop('bollards', [X - 25 + j * 10, 16]);
      prop('shed', [side * 178, -48], 0, { w: 12, d: 8 }, 'yard_kit');
      prop('car', [X - 12, 22]);
      prop('lamp', [X + 19, 18]);
    }
    strip(
      [
        [-146, -46],
        [146, -46],
      ],
      4,
      '#a39984',
    );
    for (let i = -8; i <= 8; i++) prop('fence', [i * 16, -41], 0, { w: 16, variant: 2 }, 'yard_kit');
    for (const x of [-42, 42])
      strip(
        [
          [x, 12],
          [x, 53],
          [x, 66],
        ],
        5,
        '#8e887a',
      );
  } else {
    for (const p of l.place.filter((p) => !p.prop)) {
      const x = p.at[0],
        z = Math.abs(x) > 240 ? -185 : -210;
      strip(
        [
          [x, -235],
          [x, z],
        ],
        3.8,
        '#ad9b7d',
      );
      prop('tree', [x - 9, -224], 0, { kind: 'birch' });
      prop('fence', [x + 11, -223], 0, { w: 13 }, 'yard_kit');
    }
    for (const s of [-1, 1]) {
      building('warehouse_shed', [s * 334, -234], 180, { w: 23, d: 15, bays: 2 }, 3.9, 'LEVEE STORES');
      strip(
        [
          [s * 334, -226],
          [s * 334, -174],
          [s * 315, -158],
        ],
        6,
        '#948777',
      );
      prop('shed', [s * 310, -216], 0, { w: 8, d: 5 }, 'yard_kit');
      prop('bus_stop', [s * 184, -213]);
    }
    strip(
      [
        [-466, 4],
        [-467, 65],
        [-404, 90],
      ],
      4,
      '#978467',
    );
    strip(
      [
        [462, 5],
        [480, 80],
        [446, 117],
      ],
      4,
      '#978467',
    );
    prop('gazebo', [-422, 80], 0, { size: 7 }, 'park_kit');
    prop('picnic', [458, 103], 0, { size: 6 }, 'park_kit');
  }
  const T = createTerrain(l.terrain.layers),
    dry = clearance(l);
  const edge = [],
    [w, d] = l.size_m;
  for (let i = -w / 2; i < w / 2; i += 5)
    for (let j = -d / 2; j < d / 2; j += 5) {
      const x = i + 1.8 * Math.sin(i * 77 + j * 41),
        z = j + 1.8 * Math.cos(i * 13 - j * 7);
      if (reservoir && Math.abs(x) < 46 && Math.abs(z) < 99) continue;
      if (!dry(x, z, 1) || T.waterAt(...km([x, z]))) continue;
      const water = [
        [5, 0],
        [-5, 0],
        [0, 5],
        [0, -5],
        [9, 6],
        [-9, -6],
      ]
        .map(([a, b]) => T.waterAt(...km([x + a, z + b])))
        .find(Boolean);
      if (!water) continue;
      const h = T.heightAt(...km([x, z]));
      if (Math.abs(h - water.level) > 2.2) continue;
      edge.push([+x.toFixed(2), +z.toFixed(2), reservoir && water.kind === 'river' ? 'stone' : 'rush']);
      if (edge.length % 11 === 0) prop('tree', [x, z], 0, { kind: reservoir ? 'birch' : 'tall' });
    }
  l.waterside = { reservoir, edge };
}
