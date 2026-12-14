import { fleet } from './hulls.js';
import { pierFrame } from './parts.js';

const berths = {
  cargo: ['container', 'feeder', 'tug'],
  yard: ['tanker', 'feeder', 'tug'],
  passenger: ['cruise', 'ferry', 'excursion'],
  marina: ['yacht', 'sail', 'launch', 'speedboat', 'jetski'],
  fish: ['trawler', 'skiff', 'trawler', 'launch'],
  ferry: ['ferry', 'excursion', 'launch'],
  tug: ['tug', 'barge'],
  river: ['excursion', 'kayak', 'skiff'],
  barge: ['skiff'],
};
const traffic = {
  shipping: ['tanker', 'container', 'feeder'],
  coastal: ['yacht', 'excursion', 'sail', 'ferry', 'speedboat'],
  leisure: ['launch', 'yacht', 'speedboat', 'jetski', 'sail'],
  barge: ['barge', 'tug'],
};

export function footprint({ type, x, z, angle }, margin = 0) {
  const [l, b] = fleet[type],
    c = Math.cos(angle),
    s = Math.sin(angle);
  return [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ].map(([i, j]) => {
    const a = i * (l / 2 + margin),
      d = j * (b / 2 + margin);
    return [x + c * a + s * d, z - s * a + c * d];
  });
}

export function overlaps(a, b) {
  for (const p of [a, b])
    for (let i = 0; i < 2; i++) {
      const dx = p[i + 1][0] - p[i][0],
        dz = p[i + 1][1] - p[i][1];
      const project = ([x, z]) => x * dz - z * dx,
        A = a.map(project),
        B = b.map(project);
      if (Math.max(...A) < Math.min(...B) || Math.max(...B) < Math.min(...A)) return false;
    }
  return true;
}

export function shippingLanes(layout) {
  return layout.maritime.lanes.map(({ kind, a, b, halfWidth }) => {
    const dx = b[0] - a[0],
      dz = b[1] - a[1],
      angle = Math.atan2(-dz, dx),
      length = Math.hypot(dx, dz);
    return { kind, angle, length, halfWidth, at: (s) => [a[0] + (dx * s) / length, a[1] + (dz * s) / length] };
  });
}

export function arrange(layout, waterAt) {
  const boats = [],
    blocked = layout.piers.map((p) => p.poly);
  const lanes = shippingLanes(layout);
  for (const { line } of layout.terrain.bridges) {
    const [[x, z], [u, v]] = line.map((p) => p.map((x, i) => (x - layout.frame.origin_km[i]) * 1000));
    const d = Math.hypot(u - x, v - z),
      a = (48 * (v - z)) / d,
      b = (48 * (x - u)) / d;
    blocked.push([
      [x + a, z + b],
      [u + a, v + b],
      [u - a, v - b],
      [x - a, z - b],
    ]);
  }
  function place(type, [x, z], angle, source) {
    const boat = { type, x, z, angle, ...source };
    const poly = footprint(boat, 1);
    if (blocked.some((p) => overlaps(p, poly))) return false;
    if (![...poly, [x, z]].every((p) => waterAt(...p))) return false;
    boats.push(boat);
    blocked.push(poly);
    return true;
  }
  for (const p of layout.piers) {
    const list = berths[p.role];
    if (!list) continue;
    const { point, length, angle, half } = pierFrame(p);
    for (const side of [1, -1]) {
      let cursor = length > 80 ? 38 : 5;
      for (let i = 0; i < 12 && cursor < length - 3; i++) {
        let type = list[(i + (side === 1 ? 0 : 1)) % list.length];
        if (type === 'cruise' && boats.some((b) => b.type === type)) type = side < 0 ? 'yacht' : 'excursion';
        const [l, b] = fleet[type];
        if (cursor + l > length - 2) continue;
        const at = point(cursor + l / 2, side * (half + b / 2 + 2.2));
        if (place(type, at, angle + (side < 0 ? Math.PI : 0), { pier: p.id, side })) {
          cursor += l + (l > 80 ? 28 : length < 80 ? 4 : 16 + ((i * 13) % 37));
        } else cursor += 9;
      }
    }
  }
  for (const lane of lanes) {
    const list = traffic[lane.kind];
    const count = Math.min(
      list.length,
      Math.max(2, Math.floor(lane.length / (lane.kind === 'shipping' ? 530 : 145))),
    );
    for (let i = 0; i < count; i++) {
      const type = list[i],
        distance = (lane.length * (i + 0.5)) / count;
      place(type, lane.at(distance), lane.angle, { lane, distance });
    }
  }
  return boats;
}
