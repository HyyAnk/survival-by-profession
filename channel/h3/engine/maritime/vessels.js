import * as T from '../../vendor/three.module.js';
import { fleet, hull } from './hulls.js';
import { parts } from './parts.js';

function cargo(type, { box, beam }, l, b, h) {
  const deep = l > 160;
  const rows = deep ? 10 : 7,
    cols = deep ? 12 : 8;
  const colours = ['car_1', 'car_2', 'car_9', 'car_3', 'car_5', 'car_8', 'car_6', 'car_11'];
  if (type === 'tanker') {
    for (const z of [-4, 0, 4]) beam([-0.28 * l, h + 0.75, z], [0.34 * l, h + 0.75, z], 0.85, 'metal');
    for (let i = -2; i <= 3; i++) {
      box(i * 17, h + 0.4, 0, 11, 0.72, 23, 'car_8');
      box(i * 17, h + 1.5, 0, 1.6, 1.5, 13, 'car_5');
    }
  } else {
    const pitch = deep ? 13 : 10.3;
    for (let i = 0; i < rows; i++)
      for (let j = 0; j < cols; j++) {
        const count = (deep ? 4 : 3) + ((i * 11 + j * 7) % 3) - (i === rows - 1 ? 1 : 0);
        for (let k = 0; k < count; k++)
          box(
            -l * 0.23 + i * pitch,
            h + 1.3 + 2.62 * k,
            (j - (cols - 1) / 2) * 2.48,
            pitch - 0.42,
            2.57,
            2.41,
            colours[(i * 7 + j * 3 + k * 13) % 8],
          );
      }
  }
  const x = -l * 0.36,
    y = h + (deep ? 18 : 13);
  box(x, (h + y) / 2, 0, l * 0.09, y - h, b * 0.69, 'car_3');
  box(x, y + 1.5, 0, l * 0.113, 3, b * 0.93, 'glass_dark');
  box(x, y + 3.4, 0, l * 0.117, 0.84, b * 0.96, 'car_3');
  box(x - l * 0.075, h + 10, 0, l * 0.04, 20, b * 0.35, 'car_1');
  box(x - l * 0.075, h + 20, 0, l * 0.042, 2, b * 0.36, 'tire');
  for (let i = 0; i < 4; i++) box(x, y - 2 - i * 2.6, 0, l * 0.092, 0.58, b * 0.7, 'glass_dark', true);
  beam([x, y + 3, 0], [x, y + 11, 0], 0.62, 'metal');
  beam([x, y + 8, -4], [x, y + 8, 4], 0.4, 'metal');
}

function passenger(type, { box, beam }, l, b, h) {
  const cruise = type === 'cruise',
    tiers = cruise ? 9 : type === 'ferry' ? 3 : 2;
  const floor = cruise ? 3.15 : 2.45;
  for (let i = 0; i < tiers; i++) {
    const y = h + i * floor,
      span = l * (0.8 - 0.024 * i),
      w = b * (0.88 - 0.014 * i);
    box(-l * 0.035, y + floor * 0.48, 0, span, floor, w, 'car_3');
    box(-l * 0.035, y + floor * 0.59, 0, span + 0.16, floor * 0.43, w + 0.18, 'glass_dark');
    box(-l * 0.035, y + floor, 0, span + 0.28, 0.19, w + 0.55, 'line');
    for (let j = -span / 2; j < span / 2; j += cruise ? 4 : 2.4)
      box(j - l * 0.035, y + floor * 0.55, 0, 0.19, floor * 0.8, w + 0.23, 'car_3', true);
  }
  const y = h + tiers * floor;
  box(l * 0.17, y + 1, 0, l * 0.13, 2, b * 0.82, 'glass_dark');
  box(l * 0.17, y + 2.2, 0, l * 0.14, 0.5, b * 0.84, 'line');
  box(-l * 0.16, y + floor, 0, l * 0.073, floor * 2, b * 0.42, 'car_1');
  box(-l * 0.16, y + floor * 2, 0, l * 0.075, 0.6, b * 0.43, 'tire');
  beam([0, y, 0], [0, y + floor * 3, 0], 0.38, 'metal');
  if (cruise)
    for (const s of [-1, 1]) for (let i = -4; i < 5; i++) box(i * 15, h + 6, s * b * 0.46, 12, 2.6, 2.15, 'car_5');
}

function small(type, { box, beam }, l, b, h, material, group) {
  if (type === 'sail') {
    const geo = new T.BufferGeometry();
    geo.setAttribute(
      'position',
      new T.Float32BufferAttribute(
        [0, h + 14, 0, -5.6, h + 2, 0, 0, h + 2, 0, 0.2, h + 12, 0, 0.2, h + 1, 0, 5, h + 1, 0],
        3,
      ),
    );
    geo.computeVertexNormals();
    const sails = new T.Mesh(geo, material);
    sails.name = 'sails';
    group.add(sails);
    beam([0, h, 0], [0, h + 14.5, 0], 0.14, 'metal_dark');
  }
  if (['kayak', 'jetski', 'skiff'].includes(type)) {
    box(0, h + 0.08, 0, l * 0.54, 0.16, b * 0.65, 'tire');
    if (type === 'jetski') box(0.4, h + 0.36, 0, 1, 0.56, 0.8, 'car_3');
    if (type === 'skiff') for (const x of [-1, 1]) box(x, h + 0.2, 0, 0.38, 0.32, 1.54, 'wood');
    return;
  }
  if (type === 'barge') {
    box(-2, h + 0.62, 0, 23, 1.24, 5.8, 'car_8');
    box(-2, h + 1.27, 0, 22, 0.1, 5.3, 'metal_dark');
  }
  const x = type === 'barge' ? -13 : l * 0.09,
    scale = Math.min(1, b / 5);
  const decks = ['yacht', 'tug'].includes(type) ? 2 : 1;
  for (let i = 0; i < decks; i++) {
    const y = h + i * 2.35 * scale,
      w = b * (0.72 - 0.12 * i),
      d = type === 'barge' ? 4 : l * (0.46 - i * 0.15);
    box(x - i, y + 0.58 * scale, 0, d, 1.16 * scale, w, 'car_3');
    box(x - i, y + 1.64 * scale, 0, d * 0.92, 1.02 * scale, w * 0.94, 'glass_dark');
    box(x - i, y + 2.23 * scale, 0, d * 0.99, 0.2 * scale, w, 'line');
  }
  if (type === 'trawler' || type === 'tug') {
    for (const s of [-1, 1]) {
      beam([-l * 0.35, h, s * b * 0.38], [-l * 0.3, h + 5, s * b * 0.3], 0.23, 'car_5');
      for (let i = -2; i <= 2; i++) box(i * l * 0.15, h * 0.7, s * b * 0.5, 1, 0.95, 0.45, 'tire');
    }
    beam([-l * 0.3, h + 5, -b * 0.3], [-l * 0.3, h + 5, b * 0.3], 0.25, 'car_5');
  }
  if (type === 'yacht') beam([-1, h + 4, 0], [-3, h + 8, 0], 0.27, 'metal');
}

export function vessel(type, { material, colour, sail, palette }) {
  const spec = fleet[type];
  if (!spec) throw RangeError('Unknown craft ' + type);
  const group = new T.Group(),
    d = parts(group, material, palette);
  group.name = type;
  group.add(hull(spec, palette, colour));
  const [l, b, h] = spec;
  if (['container', 'tanker', 'feeder'].includes(type)) cargo(type, d, l, b, h);
  else if (['ferry', 'cruise', 'excursion'].includes(type)) passenger(type, d, l, b, h);
  else small(type, d, l, b, h, sail, group);
  d.finish();
  return group;
}
