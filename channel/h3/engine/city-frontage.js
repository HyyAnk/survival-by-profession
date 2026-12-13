import { createKit } from '../../atlas/kit/kit.mjs';
import { finish, awning, cashMachine, display, shelter, stonePier, towerPortal } from './frontage-detail.js';

// A facade is drawn once in street coordinates, including on the return at a corner.
function face(k, pl, side, look, signs) {
  const { w, d } = pl.p,
    width = side ? d : w,
    edge = (side ? w : d) / 2;
  const at = (x, y, z) => (side ? [side * (edge + z), y, -side * x] : [x, y, edge + z]);
  const box = (name, x, y, z, a, b, c, mat, opt = {}) =>
    k.box(at(x, y, z), [a, b, c], mat, {
      name,
      rotY: side * 90,
      solid: false,
      skip: ['-z'],
      faces: k.lod === 1 && c < 0.65 ? ['+z'] : null,
      ...opt,
    });
  const flat = (name, x, y, z, a, b, mat) => box(name, x, y, z - 0.006, a, b, 0.012, mat, { faces: ['+z'] });
  function board(x, y, a, b, z = 0.19) {
    box('fascia', x, y, z, a, b, 0.12, 'sign');
    if (!k.lod)
      signs.push({
        slot: 'name',
        face: side === 1 ? '+x' : side === -1 ? '-x' : '+z',
        center: at(x, y + b / 2, z),
        size: [a, b],
        proud: 0.12,
      });
  }
  return { box, flat, board, width, side, look, lod: k.lod };
}

function glazing(f, x, w, h, i) {
  const { look, box, flat, lod } = f;
  const sill = look.office ? 0.22 : look.bank ? 0.68 : 0.46,
    top = h - 0.76;
  const backdrop = look.bank || i % 2 ? 'glass' : 'glass_shop';
  if (!lod && !look.bank) display(f, x, w, top, i);
  flat('shop glass', x, sill, -0.082, w, top - sill, !lod && !look.bank ? 'glass_clear' : backdrop);
  box('stall riser', x, 0, -0.22, w, sill, 0.57, look.stone);
  box('window sill', x, sill - 0.08, -0.015, w, 0.11, 0.25, look.frame);
  if (!lod) {
    const n = Math.max(2, Math.round(w / (look.office ? 1.55 : 1.26)));
    for (let j = 0; j <= n; j++)
      box('mullion', x + w * (j / n - 0.5), sill, -0.046, 0.078, top - sill, 0.15, look.frame, {
        faces: ['+z', '+x', '-x'],
      });
    box('transom', x, top - 0.65, -0.036, w, 0.085, 0.16, look.frame);
    if (look.bank) {
      flat('frosted band', x, 1.28, -0.06, w, 0.38, 'glass_shop');
      box('rail', x, 1.68, 0.025, w, 0.044, 0.07, 'brass');
    }
  }
  if (look.food) awning(f, x, w + 0.09, h);
}

function entrance(f, x, span, h, recess, door) {
  const { look, box, flat, lod } = f;
  const z = -recess,
    [w, dh] = door,
    top = h - 0.76;
  box('vestibule', x, 0, z - 0.045, span, top, 0.08, 'glass_dark');
  box('soffit', x, top, z / 2, span, 0.14, recess + 0.03, look.frame, { skip: [] });
  for (const s of [-1, 1]) {
    box('reveal', x + s * (span / 2 - 0.045), 0, z / 2, 0.09, top, recess, look.frame);
    box('jamb', x + s * (w / 2 + 0.04), 0, z + 0.055, 0.11, dh + 0.13, 0.13, look.trim);
  }
  flat('entrance glass', x, 0, z + 0.033, w, dh, 'glass');
  box('door head', x, dh, z + 0.058, w + 0.21, 0.12, 0.15, look.trim);
  if (!lod) {
    box('stile', x, 0.03, z + 0.07, 0.066, dh, 0.1, look.frame);
    for (const s of [-1, 1]) {
      box('handle', x + s * 0.14, 0.94, z + 0.176, 0.047, 0.72, 0.07, look.bank ? 'brass' : 'chrome');
      flat('kick plate', x + (s * w) / 4, 0.06, z + 0.062, w / 2 - 0.08, 0.23, look.frame);
      box('sconce', x + s * (span / 2 - 0.14), 1.72, -0.045, 0.16, 0.67, 0.22, 'lamp_glow');
    }
    flat('door stripe', x, 1.24, z + 0.054, w, 0.064, 'sign');
  }
  if (look.office && !lod) {
    for (const s of [-1, 1])
      flat('sidelight', x + (s * (w + span)) / 4, 0.21, z + 0.028, (span - w) / 2 - 0.23, top - 0.48, 'glass_shop');
    if (top > dh + 0.32) flat('overlight', x, dh + 0.18, z + 0.04, w, top - dh - 0.25, 'glass_shop');
  }
  if (look.use !== 'landmark') shelter(f, x, span, h);
}

function elevation(f, p, h, top, door, hasName) {
  const { width, side, look, box, flat, board, lod } = f;
  const n = side ? Math.round(width / 5) : p.count,
    pitch = width / n;
  const col = look.bank ? 0.64 : look.office ? 0.46 : 0.34,
    band = h - 0.76;
  box('lintel', 0, band, -0.156, width, 0.76, 0.56, look.food ? look.trim : look.stone);
  box('cornice', 0, h - 0.115, 0.075, width + 0.06, 0.115, 0.37, look.frame);
  if (top > h + 0.1) {
    box('mezzanine', 0, h, -0.19, width, top - h, 0.37, look.stone);
    const floors = Math.round((top - h) / 3.5),
      rise = (top - h) / floors;
    for (let j = 0; j < floors; j++)
      flat('mezzanine glass', 0, h + 0.32 + j * rise, 0.015, width - 0.42, rise - 0.58, 'glass_dark');
  }
  for (let i = 0; i <= n; i++) {
    const x = (i - n / 2) * pitch;
    stonePier(f, x + (i === 0 ? 0.5 : i === n ? -0.5 : 0) * col, band, col);
    if (top > h + 0.1) {
      box(
        'podium fin',
        Math.max(-width / 2 + 0.18, Math.min(width / 2 - 0.18, x)),
        h,
        0.07,
        0.32,
        top - h,
        0.18,
        look.stone,
      );
      if (!lod && i < n)
        for (const dx of [1 / 3, 2 / 3]) flat('mezzanine divider', x + pitch * dx, h, 0.044, 0.085, top - h, 'metal');
    }
    if (i === n) break;
    const u = x + pitch / 2,
      span = pitch - col;
    if (!side && Math.abs(u - p.entry) < 0.01) entrance(f, u, span, h, p.recess, door);
    else {
      glazing(f, u, span, h, i);
      if (look.bank && !side && !lod && i === (p.entry > 0 ? 0 : n - 1)) cashMachine(f, u);
    }
  }
  if (!side && look.use === 'landmark') towerPortal(f, p.entry, h, top);
  else if (hasName) {
    const length = Math.min(width - 0.8, look.bank ? 7.4 : look.food ? 6.6 : 7.8);
    const x =
      side || look.food ? 0 : Math.max((length - width) / 2 + 0.2, Math.min((width - length) / 2 - 0.2, p.entry));
    board(x, h - 0.714, length, 0.56);
  }
}

// The kit owns all upper floors. Replace only its base, leaving rear service
// anchors and doors intact. Keep the original bounding envelope for terrain.
export function applyFrontage(r, pl) {
  const p = pl.frontage,
    { w, d, seed } = pl.p;
  const h = r.notes['shop height'] ?? r.notes['lobby height'];
  const top = r.parts.find((o) => o.name === 'podium')?.size[1] ?? h;
  const look = finish(p.use, seed),
    k = createKit({ lod: r.lod, seed }),
    signs = [];
  const pitch = w / p.count,
    opening = pitch - (look.bank ? 0.64 : look.office ? 0.46 : 0.34);
  const door = [look.office ? 2.6 : look.bank ? 2.35 : 1.65, Math.min(h - 1.04, look.office ? 3.05 : 2.63)];
  const a = r.anchors.find((a) => a.name === 'entrance');
  a.pos = [p.entry, 0, d / 2 - p.recess + 0.93];
  a.door = door;
  const upper = r.parts.filter((part) => {
    if ((part.on?.face === '-z' && part.at[1] < h) || part.name === 'loading canopy') return true;
    if (part.at[1] < top - 0.001) return false;
    // The outer pane is enough for thin upper windows on busy shop fronts.
    if (r.lod || pl.m !== 'shopfront_walkup' || part.prim !== 'box' || !part.on || part.rotY) return true;
    const face = part.on.face;
    if (part.size[face[1] === 'z' ? 2 : 0] > 0.1 || part.tris.length <= 6) return true;
    k.box(part.at, part.size, part.mat, { faces: [face], solid: false }).on = part.on;
    return false;
  });
  const core = d - p.recess;
  k.box([0, 0, -p.recess / 2], [w, top, core], look.stone, {
    name: 'podium core',
    skip: ['+z', '+y', ...(p.side === 1 || pl.landmark ? ['+x'] : []), ...(p.side === -1 || pl.landmark ? ['-x'] : [])],
  });
  k.box([0, top - 0.12, 0], [w, 0.12, d], look.stone, { faces: ['+y', '-y'] });
  if (r.lod === 2) {
    const front = d / 2 - p.recess;
    for (const s of [-1, 1]) {
      const width = w / 2 - s * p.entry - opening / 2;
      const outside = s > 0 ? '+x' : '-x';
      k.box([(s * (w - width)) / 2, 0, front + p.recess / 2], [width, top, p.recess], look.stone, {
        faces: ['+z', s > 0 ? '-x' : '+x', outside],
      });
      if (p.side === s || pl.landmark)
        k.box([(s * w) / 2, 0, -p.recess / 2], [0.02, top, core], look.stone, { faces: [outside] });
    }
    k.box([p.entry, h - 0.76, front + p.recess / 2], [opening, top - h + 0.76, p.recess], look.stone, {
      faces: ['+z', '-y'],
    });
    k.box([p.entry, 0, front + 0.02], [opening, h - 0.76, 0.04], 'glass_dark', { faces: ['+z'] });
  } else {
    for (const s of [-1, 1])
      if (p.side !== s && !pl.landmark)
        k.box([s * (w / 2 - 0.09), 0, d / 2 - p.recess / 2], [0.18, top, p.recess], look.stone, {
          faces: [s > 0 ? '+x' : '-x', '+y'],
        });
    for (const side of pl.landmark ? [0, -1, 1] : p.side ? [0, p.side] : [0])
      elevation(face(k, pl, side, look, signs), p, h, top, door, !!pl.name);
  }
  const built = k.result();
  r.parts = upper.concat(built.parts);
  r.tris = r.parts.reduce((n, o) => n + o.tris.length / 3, 0);
  r.errors.push(...built.errors);
  r.signs = signs;
  return r;
}

// Split the footprint into a core and returns. Canopies never block walking.
// The same three boxes are used by the viewer, director and actor path checks.
export function entranceBoxes(pl, base) {
  const { entry, recess, count } = pl.frontage,
    { w, d } = pl.p;
  const half = w / count / 2 - 0.42;
  const c = Math.cos(base.rot),
    s = Math.sin(base.rot);
  function rect(id, x, z, width, depth) {
    return {
      ...base,
      id: base.id + id,
      center: [pl.at[0] + x * c + z * s, pl.at[1] - x * s + z * c],
      half: [width / 2, depth / 2],
    };
  }
  const boxes = [rect('', 0, -recess / 2, w, d - recess)];
  for (const side of [-1, 1]) {
    const width = w / 2 - side * entry - half;
    boxes.push(rect(':return' + side, (side * (w - width)) / 2, (d - recess) / 2, width, recess));
  }
  return boxes;
}
