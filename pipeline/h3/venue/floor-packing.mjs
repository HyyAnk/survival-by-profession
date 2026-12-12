// P0b. Local x runs along the street, z points away from it. Rectangles share exact edges.
const metre = n => Math.round(n * 100) / 100;
const total = list => list.reduce((sum, r) => sum + (r.w ?? 6), 0);
const midpoint = (range, fallback) => range ? (range[0] + range[1]) / 2 : fallback;
const spanning = r => ["hall", "atrium", "mezzanine"].includes(r.kind);
const core = r => ["stair_core", "lift_core"].includes(r.kind);
const regular = r => !spanning(r) && !core(r) && !r.wing && r.kind !== "yard" && r.row !== "spine";
const bounds = rooms => [Math.min(...rooms.map(r => r.rect[0])), Math.min(...rooms.map(r => r.rect[1])),
  Math.max(...rooms.map(r => r.rect[2])), Math.max(...rooms.map(r => r.rect[3]))];

export function dimensions(program, shell, levels) {
  const shape = program.shape ?? "double";
  if (!["double", "L", "T", "U"].includes(shape)) throw new Error("Unknown wing shape " + shape);
  const rooms = program.rooms;
  const spans = rooms.filter(spanning).sort((a,b) => (b.kind === "atrium") - (a.kind === "atrium"));
  const annex = Math.max(...Array.from({length:levels}, (_, level) => spans.filter(r =>
    (r.floor ?? 0) <= level && level < (r.floor ?? 0) + (r.kind === "atrium" ? r.span ?? levels : 1))
    .reduce((n,r) => n + (r.w ?? 10),0)));
  const yard = rooms.find(r => r.kind === "yard");
  const yardDepth = yard?.d ?? (yard ? 10 : 0);
  const wings = shape === "U" ? 2 : shape === "double" ? 0 : 1;
  const wingLength = wings ? program.wingLength ?? 10 : 0;
  const width = metre(midpoint(program.corridor?.width, 2.4));
  const front = metre(midpoint(program.front?.depth, 6));
  const depth = metre(front + width + midpoint(program.back?.depth, 7));
  const storey = program.storeyHeight ?? (rooms.some(r => r.kind === "mezzanine") ? 5.2 : 3.6);
  if (rooms.some(r => r.kind === "mezzanine") && storey < 4.8) throw new Error("Mezzanine requires storeyHeight >= 4.8");
  if (![storey, front, width, depth, wingLength, yardDepth].every(Number.isFinite) ||
      storey < 2.8 || width < 1.5 || front < 2 || depth - front - width < 3 ||
      (wings && wingLength < 3) || (yard && yardDepth < 6)) throw new Error("Invalid storey, corridor, wing or yard dimensions");
  if (shell?.poly && depth + wingLength + yardDepth > Math.max(...shell.poly.map(p => p[1])) + 0.01)
    throw new Error("Storeys exceed shell depth");
  if (shell?.height && levels * storey > shell.height + 0.01) throw new Error("Storeys exceed shell height");
  const required = Math.max(wings === 2 ? 32 : wings ? 24 : 14, ...Array.from({ length: levels }, (_, level) =>
    total(rooms.filter(r => regular(r) && (r.floor ?? 0) === level && r.row !== "back"))));
  const half = Math.min(program.width ? program.width / 2 : Math.max(required / 2, levels > 1 ? 10 : 7),
    shell?.poly ? -Math.min(...shell.poly.map(p => p[0])) : Infinity,
    shell?.poly ? Math.max(...shell.poly.map(p => p[0])) - annex : Infinity);
  if (half < (wings === 2 ? 14 : wings ? 10 : 4)) throw new Error("Shell too narrow for program wings and halls");
  const centers = { double: [], T: [0], L: [half - 5], U: [-half + 5, half - 5] }[shape];
  if (rooms.some(r => r.wing != null && (!Number.isInteger(r.wing) || r.wing < 1 || r.wing > wings)))
    throw new Error("Room references an unknown wing");
  return { half, front, width, depth, storey, centers, wingLength, yardDepth, spans, yard, levels };
}

function generated(id, kind, name) {
  return { id, kind, name, furnish: false, words: [name, id, name + " entrance", name + " doors"] };
}

function place(room, level, rect, row) {
  const [x, z, X, Z] = rect.map(metre);
  if (X - x < 1.45 || Z - z < 1.45) throw new Error("Too little space for " + room.id);
  return { ...room, floor: level, row, name: room.name || room.id, rect: [x, z, X, Z], marks: room.marks || [], words: room.words || [] };
}

function strip(rooms, a, b, c, d, level, row, vertical = false) {
  const sum = total(rooms);
  let t = 0;
  return rooms.map(r => {
    const start = t;
    t += (r.w ?? 6) / sum;
    const rect = vertical ? [a, b + (d-b)*start, c, b + (d-b)*t] : [a + (c-a)*start, b, a + (c-a)*t, d];
    return place(r, level, rect, row);
  });
}

function facade(list, level, d, entrance) {
  const main = list.find(r => r.id === entrance) || list[0];
  if (!main) return [];
  if (list.length === 1) return [place(main, level, [-d.half, 0, d.half, d.front], "front")];
  const others = list.filter(r => r !== main);
  const left = others.filter((r, i) => r.side === -1 || (!r.side && i % 2 === 1));
  const right = others.filter(r => !left.includes(r));
  const edge = Math.min(main.w ? main.w / 2 : 3, d.half - 1.5);
  const a = left.length ? -edge : -d.half, b = right.length ? edge : d.half;
  return [place(main, level, [a, 0, b, d.front], "front"),
    ...strip(left, -d.half, 0, a, d.front, level, "front"), ...strip(right, b, 0, d.half, d.front, level, "front")];
}

function rear(list, coreSpecs, level, d) {
  const z = d.front + d.width;
  const gaps = [];
  let x = -d.half;
  for (const cx of d.centers) {
    gaps.push([x, cx - d.width / 2]);
    x = cx + d.width / 2;
  }
  gaps.push([x, d.half]);
  const largest = () => gaps.reduce((a, b) => a[1] - a[0] >= b[1] - b[0] ? a : b);
  const result = [];
  for (const spec of coreSpecs) {
    const range = largest(), width = spec.w ?? (spec.kind === "stair_core" ? 3.4 : 2.8);
    if (range[1] - range[0] < width) throw new Error("No space for aligned core " + spec.id);
    const room = level ? { ...spec, id: spec.id + "_f" + level, marks: [], door: undefined } : spec;
    result.push(place({ ...room, core: spec.id, furnish: false }, level, [range[0], z, range[0]+width, d.depth], "back"));
    range[0] += width;
  }
  const groups = gaps.map(() => []);
  for (const room of list) {
    const ratios = gaps.map(([lo, hi], i) => (hi - lo) / (groups[i].length + 1));
    groups[ratios.indexOf(Math.max(...ratios))].push(room);
  }
  groups.forEach((rooms, i) => result.push(...strip(rooms, gaps[i][0], z, gaps[i][1], d.depth, level, "back")));
  return result;
}

function packWings(list, level, d) {
  const rooms = [];
  d.centers.forEach((cx, index) => {
    const a = cx - d.width/2, b = cx + d.width/2, end = d.depth + d.wingLength;
    const id = "wing_" + (index+1) + "_f" + level;
    rooms.push(place({ ...generated(id, "corridor", "wing " + (index+1) + " corridor"), axis: "z" },
      level, [a, d.front+d.width, b, end], "spine"));
    const assigned = list.filter(r => r.wing === index + 1);
    const left = assigned.filter((r, i) => r.side === -1 || (!r.side && i % 2 === 0));
    const right = assigned.filter(r => !left.includes(r));
    rooms.push(...strip(left, cx-5, d.depth, a, end, level, "wing", true),
      ...strip(right, b, d.depth, cx+5, end, level, "wing", true));
  });
  return rooms;
}

export function packFloor(program, d, level) {
  const list = program.rooms.filter(r => (r.floor ?? 0) === level);
  const main = list.find(r => r.row === "spine") || generated("corridor_f" + level, "corridor", "main corridor");
  const coreSpecs = program.rooms.filter(core);
  if (d.levels > 1 && !coreSpecs.some(r => r.kind === "stair_core")) coreSpecs.push(generated("stairs", "stair_core", "main staircase"));
  if (program.lift && !coreSpecs.some(r => r.kind === "lift_core")) coreSpecs.push(generated("lift", "lift_core", "passenger lift"));
  const rooms = [
    ...facade(list.filter(r => regular(r) && r.row !== "back"), level, d, program.entrance?.room),
    place({ ...main, axis: "x" }, level, [-d.half, d.front, d.half, d.front+d.width], "spine"),
    ...rear(list.filter(r => regular(r) && r.row === "back"), coreSpecs, level, d),
    ...packWings(list, level, d),
  ];
  let x = d.half;
  for (const r of d.spans) {
    const edge = x + (r.w ?? 10), base = r.floor ?? 0;
    if (level === base || (r.kind === "atrium" && level > base && level < base + (r.span ?? d.levels))) {
      const room = level === base ? r : { ...generated(r.id + "_gallery_f" + level, "gallery", r.name + " gallery"), atrium: r.id };
      const atrium = r.kind === "atrium" ? { bottom: base, top: Math.min(base+(r.span ?? d.levels), d.levels)-1 } : null;
      rooms.push(place({ ...room, furnish: false, ...(atrium ? { shaft:atrium } : {}) }, level, [x, 0, edge, d.depth], "span"));
      x = edge;
    }
  }
  if (!level && d.yard) {
    const z = d.depth + d.wingLength;
    if (!rooms.some(r => r.rect[3] === z && !r.outdoor && r.row !== "span")) {
      rooms.push(place(generated("yard_link", "corridor", "yard access"), level,
        [-d.half,d.front+d.width,d.half,z],"back"));
    }
    rooms.push(place({ ...d.yard, furnish: false, outdoor: true }, level, [-d.half, z, d.half, z+d.yardDepth], "yard"));
  }
  return { level, elevation: metre(level * d.storey), rooms, planBox: bounds(rooms.filter(r => !r.outdoor)) };
}
