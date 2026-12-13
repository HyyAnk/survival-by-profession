import { site } from '../draft/site.mjs';
function pass(w) {
  const { l, road, prop, building, finish } = site(w, 'ALD_corrin', [36.8, 8.45, 38.4, 9.55], 23);
  road(
    'R1',
    'Greywater Highway',
    [
      [-410, -550, 846],
      [-360, -300, 839],
      [-300, 0, 832],
      [-240, 300, 804],
      [-190, 550, 826],
    ],
    20,
    0,
    'arterial',
  );
  road(
    'P01-approach',
    'Lookout Switchback',
    [
      [-300, 0, 832],
      [-265, 45, 834],
      [-210, 67, 838],
      [140, 67, 867],
      [173, 54, 869],
      [181, 27, 870],
      [163, 2, 872],
      [110, 0, 875],
      [0, 0, 884],
      [-115, 0, 875],
    ],
    9,
    1.5,
  );
  for (const band of l.terrain.layers.earthworks.lines) {
    band.r = 14;
    band.blend = 90;
  }
  for (const [i, x] of [-100, -77, -54, -31, -8, 15, 38, 61, 84].entries()) {
    const h = x < 0 ? 884 + (x * 9) / 115 : 884 - (x * 9) / 110;
    building('detached_house', [x, -18], 0, { w: 11, d: 10, floors: (i % 2) + 1 }, h);
    prop('lamp', [x, 3.6]);
  }
  for (let i = 0; i < 5; i++)
    building('rowhouse', [-92 + 40 * i, 86], 180, { w: 8, d: 12, floors: 2 }, 838 + ((118 + i * 40) * 29) / 350);
  for (let x = -100; x <= 100; x += 10) prop('fence', [x, 8], 0, { w: 10, variant: 2 }, 'yard_kit');
  for (let x = -90; x <= 90; x += 30) prop('bench', [x, 6]);
  for (let i = 0; i < 260; i++) {
    const x = -195 + ((i * 73) % 470),
      z = (i % 2 ? -41 : 126) + (i % 2 ? -1 : 1) * ((i * 37) % 124);
    prop('tree', [x, z], 0, { kind: 'conifer' });
  }
  l.draft.poi = 'P01';
  return finish();
}
function dam(w) {
  const { l, road, grade, prop, building, finish } = site(w, 'ALD_wren', [46.25, 19, 47.75, 20.2], 23);
  road(
    'R31-spur',
    'Dam Road',
    [
      [-490, 600, 171],
      [-480, 180, 177],
      [-410, 0, 181.8],
      [-200, 0, 183],
      [200, 0, 183],
      [420, 0, 181],
    ],
    12,
    2,
  );
  grade(
    [
      [-200, 0, 183],
      [200, 0, 183],
    ],
    14,
    32,
  );
  for (let x = -190; x <= 190; x += 10) {
    for (const z of [-6.6, 6.6]) prop('fence', [x, z], 0, { w: 10, variant: 2 }, 'yard_kit');
    if ((x + 190) % 40 === 0) prop('lamp', [x, -5]);
  }
  for (const x of [-255, 255]) building('warehouse_shed', [x, 36], 180, { w: 32, d: 20, bays: 3 }, 181, 'WREN HYDRO');
  for (let i = 0; i < 86; i++)
    prop('tree', [(i % 2 ? 1 : -1) * (300 + ((i * 13) % 96)), 40 + ((i * 47) % 162)], 0, { kind: 'birch' });
  l.draft.landmark = 'ALD-dam';
  return finish();
}
function flats(w, flood) {
  const { l, km, road, prop, building, finish } = site(
    w,
    flood ? 'KES_flood' : 'KES_flats',
    [143.35, 73.55, 144.65, 74.45],
    23,
  );
  const pool = (name, level, poly) => l.terrain.layers.lakes.push({ name, pool_m: level, poly: poly.map(km) });
  pool('Reed channel', 1.1, [
    [-400, 105],
    [-155, 72],
    [145, 89],
    [470, 140],
    [430, 187],
    [108, 148],
    [-95, 129],
    [-385, 165],
  ]);
  if (flood)
    pool('Seasonal overflow', 1.9, [
      [-163, -82],
      [80, -66],
      [215, 24],
      [125, 88],
      [-155, 71],
      [-240, 30],
    ]);
  const a = [-365, 0, 2.6],
    b = [365, 0, 2.6];
  road('K-west', 'Flats Way', [[-650, 0, 2], a]);
  road('K-east', 'Flats Way', [b, [650, 0, 2]]);
  if (!flood) road('K-low', 'Low Crossing', [a, [-245, 0, 1.5], [240, 0, 1.5], b]);
  road(
    'K-levee',
    'North Levee',
    [a, [-320, -160, 3.4], [-235, -204, 3.6], [240, -204, 3.6], [319, -155, 3.4], b],
    11,
    2,
  );
  for (let x = -210; x <= 210; x += 42) prop('lamp', [x, -200]);
  for (let x = -270; x <= 270; x += 60) building('detached_house', [x, -240], 0, { w: 10, d: 9, floors: 1 }, 3.8);
  if (flood) for (const x of [-350, 350]) prop('fence', [x, 0], 90, { w: 8 }, 'yard_kit');
  for (let i = 0; i < 125; i++) prop('tree', [-396 + ((i * 67) % 810), 195 + ((i * 43) % 72)], 0, { kind: 'tall' });
  for (let i = 0; i < 30; i++) prop('tree', [-248 + ((i * 79) % 495), -265 - ((i * 43) % 34)], 0, { kind: 'plane' });
  l.draft.landmark = 'KES-refuge';
  l.draft.access = {
    state: flood ? 'flood' : 'dry',
    closed: flood ? ['K-low'] : [],
    car: flood ? 'K-levee' : 'K-low',
    foot: 'K-levee',
  };
  return finish();
}
export const regions = (w) => [pass(w), dam(w), flats(w, false), flats(w, true)];
