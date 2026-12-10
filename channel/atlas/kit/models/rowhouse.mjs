// Rowhouse — the narrow terraced house of residential_dense streets: raised ground floor behind a front stoop,
// party walls left and right, a box bay beside the door, a small back stoop into the yard.
// The seed picks the roof (flat with cornice / pitched / mansard with dormers), the door side, the stoop height and the
// bay (none / ground floor / full height); the city theme picks the colours.

export const meta = {
  id: 'rowhouse',
  kit: 1,
  group: 'building',
  title: 'Terraced rowhouse with front stoop',
  status: 'approved',
  author: 'trial-agent',
  serves: ['rowhouse', 'house'],
  zones: ['residential_dense'],
  params: {
    w: { min: 5, max: 8, step: 1 },            // frontage along the street (X): wanted.json asks for 5–8 m
    d: { min: 12, max: 16, step: 2 },          // lot depth (Z): 2.8 m stoop strip + the house + 1.5 m back stoop
    floors: { min: 2, max: 3 },
    corner: { bool: true },                    // true = end of the terrace, the +X side faces a street
    corner_l: { bool: true },                  // true = end of the terrace, the -X side faces a street
    open_r: { bool: true },                    // true = the +X side is exposed to an alley/yard
    open_l: { bool: true },                    // true = the -X side is exposed to an alley/yard
  },
  defaults: { w: 6, d: 14, floors: 3, corner: false, corner_l: false, open_r: false, open_l: false, seed: 1 },
  anchors: ['entrance', 'back_door'],
  signs: [],
  samples: [
    { name: 'flat roof, full bay, 6 m, 3 floors', w: 6, d: 14, floors: 3, seed: 35 },
    { name: 'pitched roof, 5 m, 2 floors', w: 5, d: 14, floors: 2, seed: 14 },
    { name: 'plain front, 7 m, 2 floors', w: 7, d: 14, floors: 2, seed: 24 },
    { name: 'pitched roof, full bay, 6 m, 3 floors', w: 6, d: 14, floors: 3, seed: 5 },
    { name: 'end of terrace, mansard, 8 m, 3 floors', w: 8, d: 16, floors: 3, corner: true, seed: 41 },
  ],
};

const FH = 3.2;      // floor height (a house: every floor is an upper-floor height)
const RISE = 0.15;   // one step
const TREAD = 0.28;
const FRONT = 2.8;   // strip between the pavement and the front wall (the stoop lives here)
const BACK = 1.5;    // strip behind the back wall (the back stoop)

export function build(k, p) {
  const { w, d, floors, corner, corner_l, open_r, open_l } = p;

  // every seeded choice first, in a fixed order, so all three LODs draw the same house
  const roof = k.pick(['flat', 'flat', 'gable', 'gable', 'mansard'], 'roof');
  const side = k.chance(0.5, 'door on +X') ? 1 : -1;                    // the door is on the +X or the −X half
  const raise = k.pick([0.6, 0.9], 'stoop height');                       // height of the ground floor above the pavement
  const bayKind = k.pick(['none', 'ground', 'ground', 'full', 'full'], 'bay');

  const D = d - FRONT - BACK, z0 = (BACK - FRONT) / 2;    // the house itself: depth and centre
  const zf = z0 + D / 2, zb = z0 - D / 2;                 // front and back wall
  const H = floors * FH, top = raise + H;
  const steps = Math.round(raise / RISE) - 1;             // steps below the landing
  const cols = w >= 7 ? 3 : 2, margin = 0.05 * w, pitch = (w - 2 * margin) / cols;
  const colX = (pitch * (cols - 1)) / 2;                  // |x| of the outer window column
  const doorX = side * colX, doorCol = side > 0 ? cols - 1 : 0;
  const bayRows = bayKind === 'none' ? 0 : bayKind === 'ground' ? 1 : floors;

  // 1. massing (lod 2)
  k.box([0, 0, z0], [w, raise, D], 'wall_c', { name: 'plinth', skip: ['+y'] });
  const body = k.box([0, raise, z0], [w, H, D], 'wall_a', { name: 'house', skip: ['-y', '+y'] });
  let roofTop = top;
  if (roof === 'gable') {
    const rh = Math.round(D * 0.28 * 10) / 10;
    k.gable([0, top, z0], [w, rh, D + 0.6], 'roof_pitch', { ridge: 'x', name: 'pitched roof' });
    roofTop = top + rh;
  } else if (roof === 'mansard') {
    k.frustum([0, top, z0], [w, 2.6, D + 0.2], [w, D - 2.0], 'roof_pitch', { name: 'mansard' });
    roofTop = top + 2.6;
  } else {
    k.box([0, top, z0], [w, 0.45, D + 0.5], 'trim', { name: 'cornice', solid: false });
    k.box([0, top + 0.45, z0], [w - 0.4, 0.08, D - 0.2], 'roof_flat', { name: 'roof deck', solid: false, skip: ['-y'] });
    roofTop = top + 0.53;
  }

  // 2. the front: door column + window columns; a bay takes the columns beside the door
  k.windows(body, '+z', { cols, rows: floors, w: 1.2, h: 1.6, y0: 0.95, dy: FH, margin,
    skip: (c, r) => (c === doorCol ? r === 0 : r < bayRows) });
  // the door stands on a raised box: the kit's own frame would share its underside with the door leaf (coplanar), so the
  // frame is drawn here, 6 cm longer at the foot (it ends inside the stoop landing)
  k.door(body, '+z', { x: doorX, w: 1.1, h: 2.3, mat: 'accent', frame: null });
  if (k.lod === 0) k.panel(body, '+z', { x: doorX, y: -0.06, w: 1.34, h: 2.48 }, 'trim', { proud: 0.03, lod: 0, name: 'door frame' });
  if (bayRows) {
    const bayW = (cols - 2) * pitch + 1.9, bd = 0.7, bayX = -side * pitch / 2;
    const underCornice = bayKind === 'full' && roof === 'flat';   // the bay runs up into the cornice
    const bayTop = raise + bayRows * FH - (underCornice ? 0 : bayKind === 'full' ? 0.5 : 0.2);
    const bay = k.box([bayX, 0, zf + bd / 2], [bayW, bayTop, bd], 'wall_b', { lod: 1, name: 'bay', solid: false, skip: ['-z', '+y'] });
    k.windows(bay, '+z', { cols: cols - 1, rows: bayRows, w: 1.2, h: 1.6, y0: raise + 0.95, dy: FH,
      margin: cols === 2 ? 0.2 : (bayW - 2 * pitch) / 2 });
    if (underCornice) k.box([bayX, top, zf + 0.25 + bd / 2], [bayW + 0.5, 0.45, bd], 'trim', { lod: 1, name: 'bay cornice', solid: false, skip: ['-z'] });
    else k.wedge([bayX, bayTop, zf + (bd + 0.15) / 2], [bayW + 0.2, 0.5, bd + 0.15], 'roof_pitch', { lod: 1, name: 'bay roof' });
  }
  if (roof === 'mansard') {
    k.panel(body, '+z', { x: 0, y: H - 0.3, w, h: 0.3 }, 'trim', { proud: 0.25, lod: 1, name: 'eaves cornice' });
    for (let c = 0; c < cols; c++) {
      const x = -w / 2 + margin + (c + 0.5) * pitch;
      const dormer = k.box([x, top + 0.5, zf - 0.6], [1.3, 1.7, 1.0], 'roof_pitch', { lod: 1, name: 'dormer', solid: false, skip: ['-z', '-y'] });
      k.windows(dormer, '+z', { cols: 1, rows: 1, w: 0.9, h: 1.1, y0: 0.3, margin: 0.05 });
    }
  }

  // 3. the front stoop: landing at the door, steps down to the pavement (one ramp at mid distance)
  const sw = 1.5, land = 1.25, run = steps * TREAD;
  k.box([doorX, 0, zf + land / 2], [sw, raise, land], 'concrete', { lod: 1, name: 'stoop landing', solid: false,
    skip: k.lod === 0 ? ['-z', '+x', '-x'] : ['-z'] });
  if (k.lod === 0) {
    for (let i = 1; i <= steps; i++) {
      k.box([doorX, 0, zf + land + (i - 0.5) * TREAD], [sw, raise - i * RISE, TREAD], 'concrete', { lod: 0, name: 'step', solid: false, skip: ['-z'] });
    }
    for (const s of [-1, 1]) {                                        // cheek walls
      const x = doorX + s * (sw / 2 + 0.11);
      k.box([x, 0, zf + land / 2], [0.22, raise + 0.35, land], 'wall_c', { lod: 0, name: 'stoop cheek', solid: false, skip: ['-z'] });
      k.wedge([x, 0, zf + land + (run + 0.15) / 2], [0.22, raise + 0.3, run + 0.15], 'wall_c', { lod: 0, name: 'stoop cheek slope' });
    }
    k.box([doorX, raise + 2.5, zf + 0.3], [1.7, 0.14, 0.6], 'trim', { lod: 0, name: 'door hood', solid: false, skip: ['-z'] });
    k.box([side * (w / 2 - 0.15), raise + 0.1, zf + 0.07], [0.12, H - 0.3, 0.12], 'metal_dark', { lod: 0, name: 'downpipe', solid: false, skip: ['-z'] });
  } else if (k.lod === 1) {
    k.wedge([doorX, 0, zf + land + run / 2], [sw, raise - RISE, run], 'concrete', { lod: 1, name: 'stoop ramp' });
  }

  // 4. the back: windows, a plain door on the door side, a small stoop with steps along the wall
  const backCol = side > 0 ? 0 : cols - 1;                            // '-z' face: its column 0 is at world +X
  k.windows(body, '-z', { cols, rows: floors, w: 1.0, h: 1.3, y0: 1.1, dy: FH, margin, frame: null,
    skip: (c, r) => c === backCol && r === 0 });
  k.door(body, '-z', { x: -doorX, w: 1.0, h: 2.2, anchor: 'back_door', frame: null });
  k.box([doorX, 0, zb - 0.7], [1.5, raise, 1.4], 'concrete', { lod: 1, name: 'back landing', solid: false, skip: ['+z'] });
  const dir = -side;                                                  // the back steps run towards the middle of the house
  if (k.lod === 0) {
    for (let i = 1; i <= steps; i++) {
      k.box([doorX + dir * (0.75 + (i - 0.5) * TREAD), 0, zb - 0.5], [TREAD, raise - i * RISE, 1.0], 'concrete',
        { lod: 0, name: 'back step', solid: false, skip: ['+z', dir > 0 ? '-x' : '+x'] });
    }
  } else if (k.lod === 1) {
    k.wedge([doorX + dir * (0.75 + run / 2), 0, zb - 0.5], [run, raise - RISE, 1.0], 'concrete', { lod: 1, name: 'back ramp', high: dir > 0 ? '-x' : '+x' });
  }

  // 5. the street or exposed sides of an end-of-terrace house
  for (const s of ['+x', '-x']) {
    const isCorner = s === '+x' ? corner : corner_l, isOpen = s === '+x' ? open_r : open_l;
    if (isCorner) {
      k.windows(body, s, { cols: Math.max(2, Math.round(D / 3.2)), rows: floors, w: 1.2, h: 1.6, y0: 0.95, dy: FH, margin: 0.9 });
    } else if (isOpen) {
      k.windows(body, s, { cols: 2, rows: floors, w: 0.9, h: 1.3, y0: 1.05, dy: FH, margin: 1.5, frame: k.lod === 0 ? 'trim' : null });
    }
    if (isCorner || isOpen) {
      k.panel(body, s, { x: 0, y: 0.04, w: D - 0.6, h: 0.18 }, 'trim', { proud: 0.05, flat: true, lod: 1 });
    }
  }

  // 6. roof detail: a chimney on the party wall, a hatch on a flat roof
  const chX = -side * (w / 2 - 0.45);
  if (roof === 'flat') {
    k.box([chX, top + 0.45, z0 - D / 4], [0.6, 1.5, 0.9], 'chimney', { lod: 1, name: 'chimney', solid: false });
    k.box([-chX * 0.5, top + 0.45, z0 + D / 5], [1.0, 0.4, 1.2], 'metal', { lod: 0, name: 'roof hatch', solid: false });
  } else {
    k.box([chX, top + 0.2, z0 - D / 4], [0.6, roofTop - top + 0.7, 0.9], 'chimney', { lod: 1, name: 'chimney', solid: false });
  }
}
