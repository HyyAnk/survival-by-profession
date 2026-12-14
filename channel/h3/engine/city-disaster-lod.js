import { BufferAttribute, Color, Group, Sphere } from "../vendor/three.module.js";

const litter = new Set(["paper_scatter", "glass_spill", "luggage_spill", "trash_pile"]);

// Only automatic street dressing can leave the picture early. Keep barricades,
// rubble, skid marks, wrecks, authored props and structural damage in the kit LODs.
export function streetDetail(pl) {
  return pl.disaster && !pl.solid && !pl.eventId?.includes(":story:") &&
    (pl.m === "apocalypse_remains" || (pl.m === "apocalypse_debris" && litter.has(pl.p?.piece)));
}

// Store runs during cooperative construction instead of growing another JS
// array per vertex. Normalized linear RGB16 preserves even dark palette shades.
export function tileColors(length, runs) {
  const data = new Uint16Array(length);
  const color = new Color();
  let i = 0;
  for (const { end, hex } of runs) {
    color.set(hex);
    const r = Math.round(color.r*65535), g = Math.round(color.g*65535), b = Math.round(color.b*65535);
    while (i < end) {
      data[i++] = r;
      data[i++] = g;
      data[i++] = b;
    }
  }
  return new BufferAttribute(data, 3, true);
}

// Only one visibility decision per tile level, shared by all material passes.
// Layout-space geometry includes the ground elevation and the whole footprint.
export class StreetDetail extends Group {
  constructor() {
    super();
    this.name = "city:street-detail";
    this.bounds = new Sphere();
  }
  include(mesh) {
    this.bounds.union(mesh.geometry.boundingSphere);
    this.add(mesh);
  }
  update(position, scale) {
    this.visible = this.bounds.center.distanceToSquared(position) <= (this.bounds.radius + 200*scale)**2;
  }
}

// Conservative envelope of the full shuttle, including every sampled height.
// The existing crowd selector still handles the exact pose, frustum and shadows.
export const walkerRange = 270;
export function walkerBounds(m) {
  const lo = Math.min(...m.heights), hi = Math.max(...m.heights);
  const y = (lo + hi) / 2;
  const limit = (walkerRange + Math.hypot(m.reach, hi-y))**2;
  return pos => (m.x0-pos.x)**2 + (y-pos.y)**2 + (m.z0-pos.z)**2 <= limit;
}
