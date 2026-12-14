import { beam, berth, davit, fittings, workboat } from './marine.js';
const timber = '#a4764c',
  steel = '#445561',
  cream = '#ede7ce',
  blue = '#327079',
  red = '#aa4834',
  glass = '#416777';

function canopy(f, s, t, n, color) {
  for (let i = 0; i < n; i++) {
    const x = s + i * 9;
    for (const side of [-1, 1]) {
      f.solid(steel, x - 4.5, 2.25, t + side * 5, 0.28, 4.5, 0.28);
      beam(f, color, [x, 4.45, t + side * 6.5], [x, 6.3, t], 0.22, 9.02);
      f.box(steel, x, 4.4, t + side * 6.45, 9, 0.19, 0.18);
    }
    f.box(cream, x, 4.34, t, 0.24, 0.21, 11.8);
  }
  for (const side of [-1, 1]) f.solid(steel, s + n * 9 - 4.5, 2.25, t + side * 5, 0.28, 4.5, 0.28);
}
function seating(f, s, t) {
  f.solid(timber, s, 0.48, t, 3, 0.14, 0.65);
  f.box(timber, s, 0.91, t + 0.31, 3, 0.66, 0.11);
  for (const i of [-1, 1]) f.box(steel, s + i, 0.22, t, 0.24, 0.45, 0.62);
}
function ferry({ sea, deck, half }) {
  const s = 195,
    t = half + 9.5;
  sea.hull(blue, s, 0.27, t, 64, 3.55, 15.2);
  for (let k = 0; k < 2; k++) {
    const h = 2 + k * 3.6;
    sea.box(cream, s - 2, h + 1.63, t, 43, 3.45, 12.7);
    sea.box(glass, s - 2, h + 1.94, t, 43.1, 1.43, 12.82);
    for (let i = -22; i <= 18; i += 2.4) sea.box(cream, s + i, h + 1.95, t, 0.17, 1.49, 12.9);
    sea.box(blue, s - 2, h + 3.46, t, 45, 0.26, 13.57);
  }
  sea.box(cream, s + 9, 10.5, t, 9, 2.5, 10);
  sea.box(glass, s + 9, 10.85, t, 9.16, 1.25, 10.1);
  for (const j of [-1, 1]) {
    sea.pole(red, s - 14, 10.8, t + j * 3, 2, 4.9, 2);
    sea.pole(steel, s - 14, 13, t + j * 3, 2.1, 0.65, 2.1);
  }
  canopy(deck, 86, 22, 13, blue);
  for (let i = 0; i < 10; i++) seating(deck, 87 + i * 9, 24);
  for (let i = 0; i < 5; i++) {
    const t = 31 + i * 2.5;
    for (let j = 0; j <= 6; j++) deck.pole(steel, 141 + j * 5, 0.51, t, 0.11, 1, 0.11);
    deck.box(steel, 156, 1.02, t, 30, 0.1, 0.1);
  }
  beam(sea, timber, [180, 1.95, half - 2], [180, 2.23, t - 5.5], 0.24, 4.5);
  for (const k of [-2, 2]) beam(sea, cream, [180 + k, 2.95, half - 2], [180 + k, 3.23, t - 5.5], 0.1);
}
function fish({ sea, deck, half }) {
  for (let k = 0; k < 3; k++) {
    const s = 106 + k * 95;
    workboat(sea, s, half + 5, k === 1 ? red : blue);
    davit(deck, s + 19, half - 5);
    canopy(deck, s - 11, 23, 4, k === 1 ? blue : red);
    for (let i = 0; i < 20; i++) {
      const x = s - 11 + (i % 5) * 4,
        y = 19 + Math.floor(i / 5) * 1.58;
      deck.solid([timber, blue, '#d09744'][i % 3], x, 0.42, y, 2.7, 0.84, 1.27);
      deck.box('#b9c7c2', x, 0.86, y, 2.46, 0.07, 1.06);
    }
  }
}
function marina({ sea, half }) {
  for (const side of [-1, 1]) {
    const t = side * (half + 14);
    sea.box(timber, 195, 0.53, t, 211, 0.55, 2.55);
    beam(sea, timber, [106, 1.94, side * (half - 1)], [106, 0.84, t], 0.24, 2.5);
    for (let i = 0; i < 14; i++) {
      const s = 97 + i * 15;
      sea.box(timber, s, 0.56, t + side * 8, 1.55, 0.47, 15);
      sea.pole(steel, s, 1.1, t + side * 15, 0.44, 3, 0.44);
      if (i % 5 === 1) continue;
      const x = s + 6,
        z = t + side * 8;
      sea.hull(i % 3 ? cream : blue, x, 0.06, z, 11.9, 1.92, 3.92, (-side * Math.PI) / 2);
      sea.box(cream, x, 1.29, z, 2.75, 0.83, 4.85);
      sea.box(glass, x, 1.57, z, 2.8, 0.38, 4.92);
      sea.pole(steel, x, 6.66, z, 0.105, 11.4, 0.105);
      for (const j of [-1, 1]) beam(sea, steel, [x, 12.3, z], [x, 0.91, z + j * 5.2], 0.041);
    }
  }
}
function promenade({ deck, length }) {
  const n = Math.floor((length - 90) / 29);
  for (let i = 0; i < n; i++)
    for (const k of [-1, 1]) {
      const s = 67 + 29 * i,
        t = k * (16 + 5 * Math.sin(i));
      deck.solid('#927f69', s, 0.33, t, 8, 0.66, 6);
      deck.box('#748756', s, 0.68, t, 7.6, 0.12, 5.6);
      deck.pole(timber, s, 2.48, t, 0.45, 3.8, 0.45);
      deck.stone('#678149', s, 5, t, 7, 5.3, 6, i);
      seating(deck, s + 7, t);
    }
}
export function harbor(env) {
  const roles = [];
  for (const p of env.piers) {
    const b = berth(env, p),
      { deck, sea, half, length } = b;
    fittings(deck, length, half);
    roles.push(p.use);
    deck.box('#978975', length / 2, 0.012, 0, length - 10, 0.035, 7);
    for (const k of [-1, 1]) deck.box(cream, length / 2, 0.031, k * 3.33, length - 10, 0.019, 0.12);
    switch (p.use) {
      case 'ferry':
        ferry(b);
        break;
      case 'market':
        fish(b);
        break;
      case 'marina':
        marina(b);
        break;
      case 'park':
        promenade(b);
        break;
      case 'repair':
      case 'rescue':
        davit(deck, 94, half - 4);
        workboat(sea, 116, half + 5, p.use === 'repair' ? blue : red);
        canopy(deck, 90, -24, 6, p.use === 'repair' ? steel : red);
        break;
      case 'heritage':
        for (let i = 0; i < 4; i++) canopy(deck, 76 + i * 68, i % 2 ? 19 : -23, 4, '#885f45');
        break;
      default:
        throw Error('Unassigned pier ' + p.id);
    }
  }
  return roles;
}
