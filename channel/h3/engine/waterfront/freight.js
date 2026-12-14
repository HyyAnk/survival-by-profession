import { beam, berth, fittings } from './marine.js';
const colors = ['#b65438', '#28647a', '#487a77', '#d6943b', '#e2d7bb', '#6d8998', '#923d34'];
const ink = '#374551',
  ivory = '#e3e1c9',
  yellow = '#e3a137';

function stack(f, s, t, levels, seed, base = 0) {
  for (let k = 0; k < levels; k++) {
    const h = base + k * 2.59;
    f.box(colors[(seed + k * 3) % colors.length], s, h + 1.29, t, 12.05, 2.56, 2.42);
    for (const side of [-1, 1]) {
      f.box(ink, s, h + 2.53, t + side * 1.2, 12.1, 0.09, 0.09);
      f.box('#bfc1b3', s + 6.05, h + 1.31, t + side * 0.63, 0.075, 2.28, 0.085);
    }
  }
}
function gantry(f, s) {
  const red = '#bd5739';
  for (const x of [-8, 8])
    for (const t of [79, 103]) {
      f.solid(ink, s + x, 1.2, t, 5.4, 2.4, 2.6);
      beam(f, red, [s + x, 2, t], [s + x * 0.63, 31, t], 1.9);
      beam(f, red, [s + x, 3, t], [s - x * 0.63, 29, t], 0.52);
    }
  for (const x of [-5, 5]) {
    f.box(red, s + x, 30, 110, 1.5, 2.1, 87);
    f.box(red, s + x, 43, 102, 1.42, 27, 1.5);
    for (const end of [68, 134, 152]) beam(f, ink, [s + x, 56, 102], [s + x, 31, end], 0.21);
    beam(f, red, [s + x, 31, 74], [s + x, 55, 102], 0.85);
  }
  for (const t of [72, 90, 102, 126, 151]) f.box(red, s, 30, t, 11.5, 2, 1.6);
  f.box(ink, s, 56, 102, 12, 2, 2);
  f.box(ivory, s, 34, 78, 12, 6, 10);
  f.box(yellow, s, 28.3, 120, 11, 2, 5);
  for (const d of [-4, 4]) f.pole(ink, s + d, 24, 120, 0.13, 8, 0.13);
  f.box(yellow, s, 20, 120, 12, 1.2, 3);
}
function freighter(f) {
  f.hull('#233f50', 391, 1.1, 128, 218, 13, 31);
  f.hull('#a54431', 391, -2.5, 128, 219, 9, 31.3);
  f.box('#82766b', 375, 7.3, 128, 151, 0.6, 28);
  for (let i = 0; i < 9; i++)
    for (let j = 0; j < 9; j++) stack(f, 340 + i * 12.5, 117 + j * 2.7, 2 + ((i + j) % 3), i * 7 + j, 7.62);
  for (let i = 0; i < 4; i++) {
    f.box(ivory, 313, 9.5 + i * 3.6, 128, 20 - i * 1.7, 3.65, 24 - i);
    f.box('#355264', 313, 10.4 + i * 3.6, 128, 20.2 - i * 1.7, 0.92, 24.2 - i);
  }
  f.box(ink, 303, 21, 128, 5, 11, 6);
  f.box('#cb6443', 303, 24, 128, 5.2, 2.9, 6.2);
  f.pole(ivory, 319, 26, 128, 0.65, 12, 0.65);
  f.box(ivory, 319, 30, 128, 0.42, 0.4, 9);
}
function yard(f) {
  for (const t of [0, 56, -13])
    f.box(
      t < 0 ? '#7d9788' : '#777879',
      t === 56 ? 322 : 286,
      0.01,
      t,
      t === 56 ? 416 : 570,
      0.043,
      t < 0 ? 4 : 12,
    );
  for (let i = 0; i < 56; i++) f.box(ivory, 5 + i * 10, 0.042, 0, 4, 0.02, 0.17);
  for (let i = 0; i < 32; i++) {
    const a = ((i + 0.5) * Math.PI) / 32;
    f.box('#777879', 530 + 28 * Math.sin(a), 0.009, 28 - 28 * Math.cos(a), 3.55, 0.044, 12, -a);
  }
  beam(f, '#777879', [114, 0.02, 56], [88, 0.02, 42], 0.04, 12);
  beam(f, '#777879', [88, 0.02, 42], [72, 0.02, 0], 0.04, 12);
  for (const t of [-8, 8]) {
    f.solid(yellow, 30, 3, t, 1.1, 6, 1.1);
    f.box(ink, 30, 6, t, 6, 0.5, 2);
  }
  f.box(ink, 30, 6.3, 0, 6, 0.45, 18);
  f.solid(ivory, 30, 1.75, 13, 6, 3.5, 4);
  f.box('#345565', 30, 2.22, 13, 6.1, 1.3, 4.1);
  for (let k = 0; k < 8; k++) {
    const t = 17 + k * 4;
    f.box(ivory, 58, 0.034, t - 2, 30, 0.033, 0.12);
    if (k % 3 === 1) continue;
    f.solid(ink, 57, 0.91, t, 14, 0.7, 2.6);
    for (const s of [51.5, 53, 59, 63])
      for (const side of [-1, 1]) {
        f.box('#262c30', s, 0.51, t + side * 1.13, 1.04, 1.02, 0.44);
        f.box('#a29b89', s, 0.52, t + side * 1.37, 0.54, 0.54, 0.06);
      }
    f.box(colors[k % 7], 55, 2.37, t, 10, 2.76, 2.52);
    f.box(ivory, 62, 1.86, t, 3.1, 2.9, 2.62);
    f.box('#37505a', 62, 2.55, t, 3.2, 0.8, 2.7);
  }
  for (const t of [79, 103]) f.box(ink, 386, 0.07, t, 270, 0.14, 0.34);
  for (const s of [349, 401, 441]) gantry(f, s);
}
export function terminal(env) {
  const p = env.piers.find((q) => q.id === env.layout.waterfront.terminal);
  const { deck, sea, length, half } = berth(env, p);
  fittings(deck, length, half);
  yard(deck);
  freighter(sea);
  for (let i = 0; i < 24; i++)
    for (let j = 0; j < 8; j++) {
      const s = 149 + i * 15.6,
        t = 17 + 3.1 * j,
        k = 1 + ((i + j * 3) % 4);
      if (i % 6 === 5) continue;
      stack(deck, s, t, k, i + j * 7);
      if (j === 0) deck.solid('#878679', s, 0.07, t + 10.85, 12.1, 0.14, 24.4);
    }
  for (let i = 0; i < 14; i++)
    for (let j = 0; j < 6; j++) {
      stack(deck, 284 + i * 15, -36 - j * 4, 1 + ((i + j) % 3), i * 5 + j);
      if (!j) deck.solid('#878679', 284 + i * 15, 0.07, -46, 12.1, 0.14, 22.5);
    }
  return { cranes: 3, warehouses: 3, ship: 1 };
}
