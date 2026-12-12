import { BufferAttribute } from "../vendor/three.module.js";
import { traceTile } from "./city-trace-material.js";

// The kit draws its front along local +Z. Only use upright rectangular panes,
// never a door, a transparent fragment, a display or a dark opening left by D2.
const front = p => p.prim === "box" && !p.rotY && !p.rotX && !p.rotZ && p.at[2] > 0;
const pane = p => (p.mat === "glass_shop" || p.mat === "glass") && front(p)
  && p.size[0] > 0.6 && p.size[1] > 0.6 && p.size[2] < 0.3 && p.at[1] < 3.4;
const wall = p => /^wall_[abc]$/.test(p.mat) && p.prim === "box"
  && !p.rotY && !p.rotX && !p.rotZ && p.size[0] > 1.2 && p.size[1] > 0.7
  && p.at[2] + p.size[2] / 2 > 0;

function storefront(parts, id) {
  const panes = parts.filter(pane).sort((a, b) => a.at[0] - b.at[0]);
  return { panes, hit: panes.length ? panes[id % panes.length] : null };
}

function stamp(kind, variant, x, y, width, height, alpha = 1) {
  return { tile: traceTile(kind, variant), x, y, width, height, alpha };
}

// Preserve the order used by meshBySlotN. Include zero weights for every unmarked
// part of the same material, including the thin sides of a window box.
function write(target, mark, p) {
  const frontZ = p.at?.[2] + p.size?.[2] / 2;
  for (let i = 0; i < p.tris.length; i += 3) {
    const face = mark && Math.abs(p.tris[i][2] - frontZ) < 0.003
      && Math.abs(p.tris[i+1][2] - frontZ) < 0.003 && Math.abs(p.tris[i+2][2] - frontZ) < 0.003;
    for (let j = i; j < i + 3; j++) {
      if (!face) { target.push(0, 0, 0, 0); continue; }
      const [x, y] = p.tris[j];
      target.push(0.5 + (x - mark.x) / mark.width, 0.5 - (y - mark.y) / mark.height, mark.tile, mark.alpha);
    }
  }
}

export function facadeTraces(parts, state) {
  if (!state) return null;
  const { id, glass, marks, scorch, grime, decay, strength } = state;
  const { panes, hit } = storefront(parts, id);
  const opposite = panes.find(p => p !== hit && p.at[1] < 1.24 && p.at[1] + p.size[1] > 1.8);
  const onGlass = opposite && (id & 4) === 0;
  const side = hit?.at[0] > 0 ? -1 : 1;
  const door = parts.find(p => p.mat === "door" && front(p) && p.at[1] < 0.5);
  const beside = door ? door.at[0] + side * (door.size[0] / 2 + 0.36) : side * 1.22;
  const plan = new Map();
  for (const p of panes) {
    const kind = p === hit && glass !== "intact" ? glass : "dust";
    const [x, y] = p.at, [w, h] = p.size;
    const a = stamp(kind, id, x, y + h / 2, w, h, kind === "dust" ? decay * 0.85 : 1);
    const b = marks && onGlass && p === opposite
      ? stamp("hand", id + 1, x - Math.min(w / 4, 0.87), 1.5, 1, 1, strength) : null;
    if (a.alpha || b) plan.set(p, [a.alpha ? a : null, b].filter(Boolean));
  }
  const burnX = hit?.at[0] ?? 0;
  for (const p of parts) {
    if (!wall(p)) continue;
    const base = p.at[1], top = base + p.size[1];
    const a = grime && base < 2 ? stamp("grime", id, -beside, 1.02, 1.9, 1.9, strength) : null;
    const b = marks && !onGlass && base < 1.8 && top > 1.1
      ? stamp("hand", id, beside, 1.43, 1.02, 1.02, strength) : null;
    const c = scorch && base < 7.2 && top > 1.4 ? stamp("scorch", id, burnX, 4.25, 3.9, 5.7) : null;
    const layers = [a, b, c].filter(Boolean);
    if (layers.length) plan.set(p, layers);
  }
  if (!plan.size) return null;
  const slots = new Map();
  for (const [p, layers] of plan) {
    if (!slots.has(p.mat)) slots.set(p.mat, []);
    const slot = slots.get(p.mat);
    while (slot.length < layers.length) slot.push([]);
  }
  for (const p of parts) {
    const slot = slots.get(p.mat);
    if (!slot) continue;
    const layers = plan.get(p);
    slot.forEach((data, i) => write(data, layers?.[i], p));
  }
  return slots;
}

export function attachTraces(geo, blocks) {
  if (!blocks) return;
  for (const key of blocks[0].keys()) {
    const array = new Float32Array(geo.getAttribute("position").count * 4);
    let offset = 0;
    for (const block of blocks) { array.set(block[key], offset); offset += block[key].length; }
    geo.setAttribute("trace" + key, new BufferAttribute(array, 4));
  }
}

// A small, fixed set of hero storefronts. The ground shader samples only on the
// existing pavement, so fragments follow slopes and never alter the walking surface.
export function shardSites(places, policy, origin, clear, omitted, damage, model) {
  const sites = [];
  for (const [idx, pl] of places.entries()) {
    if (pl.m !== "shopfront_walkup" || omitted(pl, idx)) continue;
    const distance = Math.hypot(pl.at[0] - origin[0], pl.at[1] - origin[1]);
    if (distance > 95 || damage.has(idx)) continue; // D2/D4 already dress their own spills
    const state = policy(pl, pl.p?.damage?.level ?? 0);
    if (state?.glass !== "partial" && state?.glass !== "shattered") continue;
    const { hit } = storefront(model(pl)?.parts ?? [], state.id);
    if (!hit) continue;
    const a = pl.rot * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
    const u = hit.at[0], v = hit.at[2] + 0.92;
    const x = pl.at[0] + c * u + s * v, z = pl.at[1] - s * u + c * v;
    if (!clear.some(([cx, cz, r]) => Math.hypot(cx-x, cz-z) < r + 1.35)) {
      sites.push({ distance, point: [x, z, traceTile("shards", state.id)] });
    }
  }
  return sites.sort((a, b) => a.distance - b.distance).slice(0, 6).map(site => site.point);
}
