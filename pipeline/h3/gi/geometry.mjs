// Static, room-local inputs only. Match the wall axes and cutouts used by Film.
import { apertures } from "../../../channel/h3/engine/venue-portals.js";
import { resolveBoardUpLayout } from "../../../channel/h3/engine/board-up.js";
import { isDoor } from "../../../channel/h3/engine/venue-route.js";

const EPS = .001;
const along = (axis, box) => [box[0][axis], box[1][axis]];
const clip = ([a, b], [c, d]) => [Math.max(a, c), Math.min(b, d)];
const span = ([a, b]) => b - a;
const extent = (p, w) => [p - w / 2, p + w / 2];
const byId = (a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
const byRect = (a, b) => a.rect[0] - b.rect[0] || a.rect[2] - b.rect[2] || a.rect[1] - b.rect[1] || a.rect[3] - b.rect[3];

function finish(p, texture) {
  // A late-day compiler tint is a runtime multiplier, not an authored repaint.
  const color = p.color === p.ageTint ? null : p.color ?? null;
  return { color, tex: p.tex, texture: p.tex && texture(p.tex), tile: p.tile, repeat: p.repeat, unlit: !!p.unlit };
}

function wallFace(p, box, openings, texture) {
  const axis = p.size[0] >= p.size[2] ? 2 : 0, u = 2 - axis;
  const [lo, hi] = along(axis, box), plane = p.pos[axis], half = p.size[axis] / 2;
  if (plane + half < lo - EPS || plane - half > hi + EPS) return;
  const horizontal = clip(extent(p.pos[u], p.size[u]), along(u, box));
  const vertical = clip(extent(p.pos[1], p.size[1]), along(1, box));
  if (span(horizontal) <= EPS || span(vertical) <= EPS) return;
  const holes = [];
  for (const { portal: h, object } of openings) {
    const x = clip([h.u0, h.u1], horizontal), y = clip([h.v0, h.v1], vertical);
    if (span(x) <= EPS || span(y) <= EPS) continue;
    holes.push({ rect: [...x, ...y], frame: object && frame(object) });
  }
  return { id: p.id, axis, plane, half, rect: [...horizontal, ...vertical], holes: holes.sort(byRect), finish: finish(p, texture) };
}

function frame(p) {
  return { id: p.id, type: p.type, pos: p.pos, size: p.size, width: p.width, height: p.height,
    depth: p.depth, yaw: p.rotY, clear: p.clear, glass: p.glass, mullions: p.mullions, color: p.color,
    broken: p.state === "broken" };
}

function slab(p, box, texture) {
  // The plan-wide backing is hidden below the actual room surfaces.
  if (p.id === "plan_slab_floor" || p.id === "plan_slab_ceil") return;
  const y = p.pos[1], sign = p.type === "floor_plane" ? 1 : -1;
  if (y < box[0][1] - .05 || y > box[1][1] + .05) return;
  const x = clip(extent(p.pos[0], p.size[0]), along(0, box));
  const z = clip(extent(p.pos[2], p.size[1]), along(2, box));
  if (span(x) <= EPS || span(z) <= EPS) return;
  return { id: p.id, axis: 1, plane: y, sign, rect: [...x, ...z], finish: finish(p, texture) };
}

function near(box, pos, pad) {
  return pos?.every((v, k) => v >= box[0][k] - pad && v <= box[1][k] + pad);
}

function blockers(world, id, box) {
  const result = [];
  for (const c of world.components ?? []) {
    if (c.room !== id || !c.size || c.size[1] < 1.2 || Math.max(c.size[0], c.size[2]) < .6) continue;
    result.push({ id: c.id, kind: c.kind, at: c.at, size: c.size, yaw: c.rotY });
  }
  for (const p of world.prefabs) {
    if (p.id === "structure_" + id) {
      result.push({ id: p.id, parts: p.parts });
      continue;
    }
    if (p.type === "board_up" && !p.size && !p.parts) {
      const layout = resolveBoardUpLayout(p);
      const parts = layout.boards.filter(b => b.atT <= 0 && b.breakAt == null && near(box, b.center, .35))
        .map(b => ({ k: "box", p: b.center, s: [b.len, b.bh, b.bt], ry: layout.yaw, rz: b.tilt }));
      if (parts.length) result.push({ id: p.id, parts });
      continue;
    }
    if (!p.blocksSun && p.type !== "board_up") continue;
    if (near(box, p.pos, .35) || p.parts?.some(part => near(box, part.p, .35)))
      result.push({ id: p.id, type: p.type, pos: p.pos, size: p.size, yaw: p.rotY, parts: p.parts });
  }
  return result.sort(byId);
}

export function roomInputs(world, texture) {
  const holes = Map.groupBy(apertures(world), h => h.portal.i);
  const rooms = [];
  for (const [id, room] of Object.entries(world.rooms ?? {})) {
    if (room.outdoor || !room.box) continue;
    const { box, level, studioFront } = room;
    const faces = [], fixtures = [];
    world.prefabs.forEach((p, i) => {
      if (!p.pos) return;
      if (p.type === "wall_box") {
        const face = wallFace(p, box, holes.get(i) ?? [], texture);
        if (face) faces.push(face);
      } else if (p.type === "floor_plane" || p.type === "ceiling_plane") {
        const face = slab(p, box, texture);
        if (face) faces.push(face);
      } else if (near(box, p.pos, .15) && (isDoor(p) || p.type === "window_frame" ||
          p.type === "fluorescent_strip" || p.type === "corridor_lamp")) fixtures.push(frame(p));
    });
    if (!faces.length) continue;
    rooms.push({ id, box, level, studioFront, kind: world.surfaceState?.kinds?.[id],
      voids: world.storey?.voids?.filter(v => v.room === id) ?? [],
      faces: faces.sort(byId), fixtures: fixtures.sort(byId), blockers: blockers(world, id, box) });
  }
  return rooms.sort(byId);
}

// A continuous partition seals the two rooms. Any opening, partial wall or
// missing run conservatively couples them, independently of animated door poses.
export function connected(a, b) {
  const y = clip(along(1, a.box), along(1, b.box));
  if (span(y) <= EPS) return false;
  for (const n of [0, 2]) {
    const u = 2 - n, [start, end] = clip(along(u, a.box), along(u, b.box));
    if (end - start <= EPS) continue;
    const [left, right] = a.box[0][n] < b.box[0][n] ? [a, b] : [b, a];
    const edge = left.box[1][n];
    if (Math.abs(edge - right.box[0][n]) > .25) continue;
    const full = left.faces.filter(f => f.axis === n && Math.abs(f.plane - edge) <= f.half + EPS &&
      f.rect[2] <= y[0] + .03 && f.rect[3] >= y[1] - .03 &&
      !f.holes.some(h => h.rect[0] < end && h.rect[1] > start));
    let covered = start;
    for (const { rect } of full.sort((x, z) => x.rect[0] - z.rect[0])) {
      if (rect[0] > covered + EPS) break;
      covered = Math.max(covered, rect[1]);
    }
    return covered < end - EPS;
  }
  return false;
}

// Subtract rectangular openings once. Cached patches can be sampled by area
// without shooting rays at the solid bounding box of a door or window.
function subtract([a, b, c, d], [x, X, y, Y]) {
  if (x >= b || X <= a || y >= d || Y <= c) return [[a, b, c, d]];
  const lo = Math.max(a, x), hi = Math.min(b, X);
  return [[a, lo, c, d], [hi, b, c, d], [lo, hi, c, y], [lo, hi, Y, d]]
    .filter(([l, r, s, t]) => r > l && t > s);
}

export function prepareGeometry(room) {
  const faces = room.faces.map(f => {
    let patches = [f.rect];
    for (const h of f.holes ?? []) patches = patches.flatMap(rect => subtract(rect, h.rect));
    const area = patches.reduce((sum, [a, b, c, d]) => sum + (b - a) * (d - c), 0);
    return { ...f, patches, area };
  });
  return { ...room, faces };
}
