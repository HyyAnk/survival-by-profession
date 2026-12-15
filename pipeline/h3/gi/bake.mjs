import { Color } from "../../../channel/h3/vendor/three.module.js";
import { MAX_GRID, PROBE_BYTES } from "../../../channel/h3/engine/probe-format.js";
import { lineOfSight } from "./visibility.mjs";

// Quadrature over cut surfaces. Patch density falls on very large sets to
// bound the work per room. A window is an area source, never a reflector.
function tiles(face, rect, spacing, sign, offset, visit) {
  const [x, X, y, Y] = rect, nx = Math.ceil((X-x)/spacing), ny = Math.ceil((Y-y)/spacing);
  const area = (X-x)*(Y-y)/(nx*ny);
  for (let i=0; i<nx; i++) for (let j=0; j<ny; j++) {
    const u = x+(i+.5)*(X-x)/nx, v = y+(j+.5)*(Y-y)/ny;
    const p = face.plane + sign*offset;
    const pos = face.axis === 1 ? [u,p,v] : face.axis === 0 ? [p,v,u] : [u,v,p];
    visit({ pos, axis: face.axis, sign, area });
  }
}

function inward(face, [lo, hi]) {
  const { axis, plane, half, sign } = face;
  if (axis === 1) return [sign];
  if (plane <= lo[axis]+half) return [1];
  if (plane >= hi[axis]-half) return [-1];
  return [-1, 1]; // both sides of a divider within one room
}

function emitters(room, excluded) {
  const lights = [];
  for (const f of room.faces) {
    const sides = inward(f, room.box);
    if (sides.length !== 1) continue;
    for (const { frame, rect } of f.holes ?? []) {
      if (frame?.type !== "window_frame" || frame.clear === false || excluded.has(frame.id)) continue;
      const gain = frame.glass === false ? 1 : .83;
      tiles(f, rect, .37, sides[0], -.25, p => lights.push({ ...p, field: 0,
        rgb: [6.1*gain, 6.8*gain, 7.6*gain] }));
    }
  }
  for (const lamp of room.fixtures) {
    if (!["fluorescent_strip", "corridor_lamp"].includes(lamp.type) || excluded.has(lamp.id)) continue;
    const rgb = new Color(lamp.color ?? (lamp.type === "corridor_lamp" ? 0x9cf4ec : 0xeaf6f4)).multiplyScalar(5).toArray();
    lights.push({ pos: [lamp.pos[0],lamp.pos[1]-.1,lamp.pos[2]], axis: 1, sign: -1, area: .8, field: 3, rgb });
  }
  return lights;
}

// First diffuse bounce: actual distance, projected solid angles at both ends,
// visibility and the linear albedo of the surface that returns the light.
function illuminate(tile, lights, visible, albedo) {
  const values = [0,0,0,0,0,0];
  for (const light of lights) {
    const delta = light.pos.map((n,i) => n-tile.pos[i]);
    const facing = delta[tile.axis]*tile.sign, emitted = -delta[light.axis]*light.sign;
    if (facing <= 0 || emitted <= 0 || !visible(light.pos, tile.pos)) continue;
    const r2 = delta[0]**2+delta[1]**2+delta[2]**2;
    const weight = facing*emitted/r2 * light.area/(Math.PI*r2+light.area);
    for (let i=0; i<3; i++) values[light.field+i] += weight*light.rgb[i]*albedo[i];
  }
  return values;
}

function reflectors(room, lights, visible, textureColor) {
  const patches = [];
  const spacing = Math.max(.55, Math.sqrt(room.faces.reduce((s,f) => s+f.area, 0)/1100));
  for (const f of room.faces) {
    if (f.finish.unlit) continue;
    const tint = new Color(f.finish.color ?? 0xffffff).toArray();
    const base = f.finish.texture?.file ? textureColor(f.finish.texture) : [.72,.72,.72];
    const albedo = base.map((n,i) => Math.min(.88, n*tint[i]));
    for (const sign of inward(f, room.box)) for (const rect of f.patches) {
      tiles(f, rect, spacing, sign, (f.half ?? 0)+.008, tile => {
        const rgb = illuminate(tile, lights, visible, albedo);
        if (rgb.some(n => n > .00001)) patches.push({ ...tile, rgb });
      });
    }
  }
  return patches;
}

function sample(pos, patches, visible, sums) {
  sums.fill(0);
  const d = [0,0,0];
  for (const tile of patches) {
    const facing = (pos[tile.axis]-tile.pos[tile.axis])*tile.sign;
    if (facing <= 0) continue;
    for (let k=0; k<3; k++) d[k] = tile.pos[k]-pos[k];
    const r2 = d[0]*d[0]+d[1]*d[1]+d[2]*d[2];
    const factor = facing*tile.area/(r2*(Math.PI*r2+tile.area));
    if (!visible(pos, tile.pos)) continue;
    for (let k=0; k<3; k++) {
      const idx = k*6+(d[k] < 0 ? 3 : 0), w = Math.abs(d[k])*factor;
      for (let c=0; c<3; c++) {
        sums[idx+c] += tile.rgb[c]*w;
        sums[18+idx+c] += tile.rgb[3+c]*w;
      }
    }
  }
}

export function bakeVolume(room, excluded, textureColor) {
  return roomBake(room, excluded, textureColor).volume();
}

// Delay all texture decoding until a cache miss. Reuse the same lit patches
// for local probes and every outgoing door, never another door's output.
export function roomBake(room, excluded, textureColor) {
  let source;
  function prepare() {
    if (!source) {
      const lights = emitters(room, excluded), visible = lineOfSight(room);
      const patches = lights.length ? reflectors(room, lights, visible, textureColor) : [];
      source = { lights, visible, patches };
    }
    return source;
  }
  return {
    volume() {
      const { patches, visible } = prepare();
      return patches.length ? integrate(room, patches, visible) : null;
    },
    throughDoor(face, rect, sign, receiver) {
      const { lights, visible, patches } = prepare();
      return lights.length ? transmit(face, rect, sign, receiver, lights, visible, patches) : null;
    },
  };
}

function transmit(face, rect, sign, receiver, lights, visible, patches) {
  const sums = new Float64Array(PROBE_BYTES);
  const emit = [];
  const dir = face.axis*6 + (sign > 0 ? 3 : 0);
  tiles(face, rect, .35, -sign, 0, tile => {
    const rgb = illuminate(tile, lights, visible, [1, 1, 1]);
    sample(tile.pos, patches, visible, sums);
    for (let c = 0; c < 6; c++) {
      const index = dir + c%3 + (c >= 3 ? 18 : 0);
      // Diffuse transmission through the frame. Direct sources are spread
      // across the opening, so attenuate their contribution to avoid glare.
      rgb[c] = Math.min(.55, .55*rgb[c] + sums[index]);
    }
    if (rgb.some(x => x > .00001)) emit.push({ ...tile, sign, rgb });
  });
  if (!emit.length) return null;
  const result = integrate(receiver, emit, lineOfSight(receiver));
  return /[^A]/.test(result.data) ? result : null;
}

function integrate(room, patches, visible) {
  const [lo,hi] = room.box;
  const grid = lo.map((n,k) => Math.min(MAX_GRID[k], Math.max(2, Math.ceil((hi[k]-n)/.85))));
  const [nx,ny,nz] = grid, data = Buffer.alloc(nx*ny*nz*PROBE_BYTES);
  const sums = new Float64Array(PROBE_BYTES);
  let at = 0;
  for (let z=0; z<nz; z++) for (let y=0; y<ny; y++) for (let x=0; x<nx; x++) {
    const pos = [x,y,z].map((v,k) => lo[k]+(v+.5)*(hi[k]-lo[k])/grid[k]);
    sample(pos, patches, visible, sums);
    for (const n of sums) data[at++] = Math.round(255*Math.sqrt(Math.min(n, 1)));
  }
  return { id: room.id, box: room.box, grid, data: data.toString("base64") };
}
