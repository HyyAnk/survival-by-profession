// Street-level details share the City Kit palette. Coordinates are local to
// the face, with z=0 at the building line and positive z towards the street.
export function finish(use, seed) {
  const office = use === 'office' || use === 'landmark',
    bank = use === 'bank';
  const cafe = use === 'cafe' || use === 'bakery',
    food = cafe || use === 'restaurant' || use === 'bar';
  const trim =
    {
      bank: 'brass',
      landmark: 'brass',
      clinic: 'steel_green',
      cafe: 'steel_green',
      bakery: 'wood',
      bar: 'wood_stock',
      restaurant: 'car_1',
      barbershop: 'car_2',
    }[use] ?? (seed % 2 ? 'chrome' : 'metal');
  return {
    use,
    office,
    bank,
    cafe,
    food,
    trim,
    stone: bank || use === 'clinic' ? 'sign' : office ? 'concrete' : 'wall_b',
    frame: food ? 'wood_stock' : 'metal_dark',
  };
}

export function awning(f, x, width, h) {
  const { box, look, lod } = f;
  const y = h - 1.1;
  if (lod === 0) {
    const n = look.cafe ? Math.floor(width / 0.94) * 2 + 1 : 1;
    for (let i = 0; i < n; i++) {
      const color = i % 2 && look.cafe ? 'sign' : look.trim;
      box('cloth', x - width / 2 + ((i + 0.5) * width) / n, y, 0.58, width / n, 0.08, 1.25, color, {
        rotX: 17,
        faces: ['+y', '-y'],
      });
      box('valance', x - width / 2 + ((i + 0.5) * width) / n, y - 0.36, 1.17, width / n, 0.2, 0.06, color, {
        faces: ['+z', '-z'],
      });
    }
  } else box('awning', x, y - 0.17, 0.55, width, 0.19, 1.16, look.trim);
}

export function display(f, x, w, top, i) {
  const { box, look, flat } = f;
  // Clear glass in front of a real display recess. The back panel closes the
  // recess even when seen diagonally from the crossing.
  flat('display back', x, 0.33, -0.49, w, top - 0.34, 'glass_dark');
  if (look.food) {
    box('counter', x, 0.44, -0.3, w - 0.25, 0.57, 0.32, 'wood');
    box('countertop', x, 1.01, -0.28, w - 0.19, 0.08, 0.38, 'wood_light');
    for (const s of [-1, 1]) {
      const u = x + s * w * 0.23;
      flat('pendant lead', u, top - 0.72, -0.29, 0.023, 0.7, 'metal_dark');
      box('pendant', u, top - 0.86, -0.29, 0.28, 0.18, 0.22, 'lamp_glow');
      if (look.cafe) {
        for (const d of [-0.19, 0, 0.19])
          flat('display cup', u + d, 1.09, -0.22, 0.13, 0.16, d === 0 ? 'wood_light' : 'sign');
      } else box('bottle', u, 1.09, -0.29, 0.12, 0.36, 0.13, 'glass_bottle');
    }
  } else if (look.office) {
    flat('lobby shadow', x, 0.2, -0.475, w - 0.2, top * 0.44, 'lens');
    flat('light strip', x, top - 0.42, -0.46, w * 0.74, 0.055, 'lamp_glow');
    if (i % 2 === 0) box('lobby screen', x + w * 0.16, 0.28, -0.27, w * 0.28, 1.28, 0.19, 'wall_b');
  } else {
    flat('frosted band', x, 1.24, -0.15, w - 0.08, 0.32, 'glass_shop');
  }
}

export function cashMachine(f, x) {
  const { box, flat } = f;
  box('cash machine', x, 0.21, 0.08, 1.22, 2.06, 0.42, 'metal_dark');
  flat('cash machine bezel', x, 0.42, 0.302, 1.02, 1.62, 'metal');
  flat('cash machine screen', x, 1.27, 0.32, 0.72, 0.52, 'screen_off');
  flat('cash machine display', x, 1.33, 0.335, 0.6, 0.4, 'screen_on');
  box('keypad shelf', x, 1.07, 0.39, 0.84, 0.075, 0.28, 'metal_dark');
  flat('dispenser', x, 0.79, 0.33, 0.59, 0.085, 'rubber');
  box('terminal hood', x, 2.27, 0.19, 1.39, 0.095, 0.73, 'brass');
}

export function shelter(f, x, w, h) {
  const { look, box, flat, lod } = f;
  const span = Math.min(f.width - 0.2, w + (look.office ? 1.55 : 0.66), f.width - 2 * Math.abs(x) - 0.08);
  const y = Math.max(2.58, h - (look.office ? 1.36 : 1.12));
  const reach = look.office ? 1.85 : 1.25;
  box('entry canopy', x, y, reach / 2 - 0.09, span, 0.16, reach + 0.24, look.office ? 'glass_shop' : look.frame);
  box('canopy rim', x, y - 0.035, reach + 0.04, span + 0.04, 0.23, 0.09, look.trim);
  if (lod) return;
  const n = Math.ceil(span / 1.4);
  for (let i = 0; i <= n; i++)
    box('canopy rib', x + (i / n - 0.5) * (span - 0.13), y - 0.115, reach / 2, 0.08, 0.12, reach, 'metal_dark');
  for (const side of [-1, 1]) {
    const u = x + side * (span * 0.5 - 0.32);
    box('tie', u, y + 0.35, 0.76, 0.047, 0.055, 1.65, 'metal_dark', { rotX: 22 });
    box('downlight', x + side * 0.94, y - 0.056, reach * 0.64, 0.42, 0.06, 0.21, 'lamp_glow');
  }
  if (look.use === 'clinic') {
    const u = x + (x > 0 ? -1 : 1) * (w / 2 - 0.74);
    flat('medical plaque', u, 1.55, 0.12, 0.86, 0.86, 'sign');
    flat('medical cross', u, 1.65, 0.14, 0.22, 0.66, 'steel_green');
    flat('medical cross', u, 1.87, 0.15, 0.66, 0.22, 'steel_green');
  }
  if (look.use === 'barbershop') {
    const u = x + w / 2 - 0.1;
    for (const y of [1.23, 2.38]) box('pole bracket', u, y, 0.12, 0.32, 0.12, 0.52, 'chrome');
    box('barber pole', u, 1.35, 0.22, 0.23, 1.03, 0.24, 'paper');
    for (let i = 0; i < 5; i++)
      box('pole stripe', u, 1.45 + i * 0.18, 0.353, 0.248, 0.083, 0.019, i % 2 ? 'car_2' : 'car_1', { rotZ: 23 });
  }
}

export function towerPortal(f, x, h, top) {
  const { box, flat, board } = f;
  const span = 8.45;
  box('stone portal', x, h - 0.75, 0.27, span, top - h + 0.75, 0.56, 'sign');
  flat('portal glass', x, h + 0.72, 0.57, span - 1.2, top - h - 1.08, 'glass_dark');
  for (const s of [-1, 1]) {
    box('portal jamb', x + s * (span / 2 - 0.29), 0, 0.36, 0.58, top, 0.78, 'sign');
    box('bronze reveal', x + s * (span / 2 - 0.63), 0, 0.53, 0.13, top - 0.15, 0.48, 'brass');
  }
  for (let j = -4; j <= 4; j++) {
    const rise = top - h - 1.12 - 0.22 * Math.abs(j);
    box('stepped grille', x + j * 0.74, h + 0.77, 0.7, 0.105, rise, 0.34, 'brass');
  }
  box('marquee', x, h - 1.39, 1.09, span - 0.61, 0.22, 2.2, 'metal_dark');
  box('marquee trim', x, h - 1.32, 2.21, span - 0.56, 0.11, 0.12, 'brass');
  board(x, h - 0.57, span - 1.62, 1.08, 0.68);
}

export function stonePier(f, x, top, width) {
  const { box, flat, look, lod } = f;
  box('pier', x, 0, -0.09, width, top, 0.5, look.stone);
  if (lod) return;
  box('plinth', x, 0, -0.045, width + 0.1, 0.5, 0.58, 'stone');
  if (look.bank || look.use === 'landmark') {
    box('capital', x, top - 0.34, -0.005, width + 0.17, 0.24, 0.62, look.stone);
    box('collar', x, top - 0.41, 0.02, width + 0.09, 0.075, 0.51, 'brass');
    for (const dx of [-0.13, 0, 0.13]) flat('flute', x + dx, 0.68, 0.169, 0.038, top - 1.22, 'stone');
  } else if (look.office) flat('vertical fin', x, 0.58, 0.173, 0.093, top - 0.62, look.trim);
}
