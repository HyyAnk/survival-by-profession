import { village, hedges } from '../w33/westvale.mjs';
import { site } from '../draft/site.mjs';
const crops = [
  ['#b7a45a', '#c5b36b'],
  ['#829351', '#91a15d'],
  ['#a08b62', '#ac966d'],
  ['#798e4d', '#7f9654'],
];
function farmland(l, prop) {
  const strips = (l.landStrips = []);
  function strip(line, width, color, lift = -0.04) {
    strips.push({ line, width, color, lift });
  }
  l.fields = [];
  function plot(x, z, w, d, index) {
    const pair = crops[index % 4];
    l.fields.push({ x, z, w, d, crop: ['grain', 'pasture', 'fallow', 'forage'][index % 4] });
    const n = Math.floor((index % 2 ? w : d) / 6);
    for (let i = 0; i < n; i++) {
      const v = i * 6 + 3;
      strip(
        index % 2
          ? [
              [x + v, z],
              [x + v, z + d],
            ]
          : [
              [x, z + v],
              [x + w, z + v],
            ],
        6,
        pair[i % 2],
      );
    }
  }
  for (const [i, x] of [-300, -26, 248, 522, 814].entries()) {
    plot(x, -173 + i * 3, 248 - i * 7, 256 - i * 3, i);
    plot(x, 109, 248, 210 - (i % 3) * 19, i + 2);
    if (i < 4) plot(x, -726, 225, 204, 3 - i);
  }
  for (let i = 0; i < 3; i++) plot(-298 + i * 312, -482, 285, 250, i + 1);
  for (let i = 0; i < 4; i++) plot(255 + i * 218, 348, 196, 227, i);
  // Gravel forecourts connect the loading doors, house and co-op to the lane.
  for (const [x, z, w, d] of [
    [776, -456, 35, 57],
    [829, -413, 49, 49],
    [800, -504, 39, 22],
    [-365, -219, 57, 34],
    [-498, -206, 75, 8],
  ]) {
    for (let i = 0; i < w; i += 4)
      strip(
        [
          [x - w / 2 + i, z - d / 2],
          [x - w / 2 + i, z + d / 2],
        ],
        4,
        '#b29978',
        -0.025,
      );
  }
  for (let i = 0; i < 6; i++)
    for (const side of [-1, 1]) {
      const z = -246 - i * 25;
      strip(
        [
          [-440 + side * 16, z],
          [-440 + side * 4, z],
        ],
        3.4,
        '#b99f7d',
        -0.02,
      );
    }
  for (let i = 0; i < 80; i++) {
    const x = 700 + ((i * 53) % 260),
      z = -551 - ((i * 23) % 65);
    prop('tree', [x, z], 0, { kind: i % 3 ? 'round' : 'tall' });
  }
  for (let i = 0; i < 52; i++) {
    const z = -476 + ((i * 47) % 177);
    prop('tree', [905 + ((i * 19) % 37), z], 0, { kind: 'plane' });
  }
  for (let i = 0; i < 24; i++) prop('tree', [-624 + i * 12, -181 + (i % 4) * 3], 0, { kind: i % 4 ? 'round' : 'tall' });
  for (let i = 0; i < 19; i++) prop('fence', [714 + i * 12, -536], 0, { w: 12 }, 'yard_kit');
  for (let i = 0; i < 6; i++)
    prop('pallets', [781 + (i % 2) * 4, -435 + Math.floor(i / 2) * 5], 0, { w: 3, d: 2 }, 'yard_kit');
  for (let i = 0; i < 3; i++) plot(955, -703 + 176 * i, 253, i === 2 ? 30 : 156, i + 2);
  const track = [
    [800, -202],
    [800, 96],
    [522, 96],
    [512, 327],
    [120, 327],
  ];
  l.draft.track = track;
  strip(track, 5.2, '#ac956e', 0.018);
  for (const dx of [-0.9, 0.9])
    strip(
      [
        [800 + dx, -192],
        [800 + dx, 90],
      ],
      0.42,
      '#806d51',
      0.048,
    );
  // A drainage cut runs between two plots. The access track stays on its southern side.
  const ditch = [
    [-195, 88],
    [495, 88],
    [712, 88],
  ];
  l.terrain.layers.earthworks.lines.push({
    line: [
      [-195, 88, 36.2],
      [495, 88, 35.9],
      [712, 88, 35.8],
    ],
    r: 2.2,
    blend: 5,
  });
  strip(ditch, 3.6, '#597d76', 0.05);
  for (let i = 0; i < 150; i++) {
    const x = -275 + ((i * 73) % 1020),
      z = (i % 2 ? -503 : 338) + (i % 3) * 2;
    prop('tree', [x, z], 0, { kind: i % 5 ? 'tall' : 'round' });
  }
  for (let i = 0; i < 76; i++) prop('tree', [-313 + ((i * 91) % 1080), -218 - (i % 3) * 2], 0, { kind: 'tall' });
}
export function westvale(w) {
  const ctx = site(w, 'BEL_westvale', [27.8, 81.4, 30.6, 83.6], 24);
  const { l, road, building, prop, finish } = ctx;
  l.draft.poi = 'P15';
  l.draft.region = 'Westvale Plains';
  road(
    'R9',
    'Forest & Coast Road',
    [
      [-1342.857, -1100],
      [-700, -200],
      [228.571, 1100],
    ],
    14,
    1,
    'arterial',
  );
  road(
    'P15-lane',
    'Miller Lane',
    [
      [-700, -200],
      [-440, -200],
      [800, -200],
      [800, -500],
    ],
    7,
    0,
  );
  road(
    'WV-green',
    'Green Lane',
    [
      [-440, -200],
      [-440, -394],
      [-544, -394],
      [-544, -200],
    ],
    8,
    1.4,
  );
  for (let i = 0; i < 6; i++)
    for (const side of [-1, 1]) {
      const x = -440 + side * 22,
        z = -246 - i * 25;
      building(
        'detached_house',
        [x, z],
        -side * 90,
        { w: 10 + (i % 3), d: 11, floors: i % 3 ? 1 : 2 },
        38.6 + i * 0.16,
      );
      prop('tree', [x + side * 8, z + 8], 0, { kind: 'round' });
      prop('fence', [x, z - 10], 0, { w: 17 }, 'yard_kit');
    }
  for (let i = 0; i < 4; i++)
    building('detached_house', [-568, -250 - i * 34], 90, { w: 12, d: 10, floors: 1 }, 38.2 + i * 0.23);
  building('shopfront_walkup', [-520, -220], 0, { w: 16, d: 12, floors: 2, tenant: 'bakery' }, 38.3, 'WESTVALE BAKERY');
  building('shopfront_walkup', [-478, -220], 0, { w: 14, d: 12, floors: 1, tenant: 'cafe' }, 38.3, 'THE GREEN');
  building('warehouse_shed', [-365, -246], 0, { w: 40, d: 28, bays: 5 }, 38.4, 'GRAIN CO-OP');
  for (let i = 0; i < 4; i++) prop('pallets', [-379 + i * 6, -224], 0, { w: 3, d: 2 }, 'yard_kit');
  building('detached_house', [800, -521], 0, { w: 14, d: 12, floors: 2 }, 42.6, 'MILLER FARM');
  building('warehouse_shed', [755, -455], 90, { w: 34, d: 26, bays: 3 }, 42, 'MILLER');
  building('warehouse_shed', [857, -412], -90, { w: 32, d: 18, bays: 3 }, 42);
  for (let i = 0; i < 4; i++) prop('shed', [828 + i * 14, -500], 0, { w: 8, d: 6 }, 'yard_kit');
  for (let i = 0; i < 16; i++) prop('fence', [791, -387 + i * 10], 90, { w: 10 }, 'yard_kit');
  for (let i = 0; i < 8; i++) {
    prop('lamp', [-601 + i * 35, -195]);
    prop('tree', [818, -377 + i * 19], 0, { kind: 'birch' });
  }
  farmland(l, prop);
  hedges(l, prop);
  village(ctx);
  return finish();
}
