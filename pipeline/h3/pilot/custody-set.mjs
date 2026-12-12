// Existing E902 authored set. Its coordinates must stay paired with custody-performance.mjs.
const PI = Math.PI;
const r3 = (v) => Math.round(v * 1000) / 1000;
let seed = 46011;
const R = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
const pick = (a) => a[Math.floor(R() * a.length)];

const P = [];                                   // prefabs, in order
const add = (o) => (P.push(o), o);
const WALL = "#e2dccf", STEEL = "#3b484c", SKIRT = "#33383a";

// ---------------------------------------------------------------- dressing helpers
// a wall FACE: axis ("x" | "z"), the face's coordinate, the side the room is on (+1 / -1)
const FACES = {
  dock_back: ["z", -3.5, 1, "wall_dock_back"], dock_west: ["x", -4.0, 1, "wall_dock_left"], dock_east: ["x", 3.89, -1, "part_dock_booking"], dock_front: ["z", 3.5, -1, "cw_dock_front"],
  bk_west: ["x", 4.11, 1, "part_dock_booking"], bk_back: ["z", -4.0, 1, "wall_booking_back"], bk_east_b: ["x", 14.09, -1, "cw_booking_r_b"], bk_east_f: ["x", 14.09, -1, "cw_booking_r_f"],
  bk_east_m: ["x", 14.09, -1, "part_booking_cells"], bk_front: ["z", 4.0, -1, "cw_booking_front"],
  ce_back: ["z", -1.7, 1, "wall_cells_back"], ce_front: ["z", 1.7, -1, "cw_cells_front"], ce_west: ["x", 14.31, 1, "part_booking_cells"], ce_east: ["x", 26.2, -1, "wall_cells_right"],
};
const DR = new Map();
function dressing(id, on = null) {
  if (!DR.has(id)) {
    const o = { id, type: "dressing", ...(on ? { on, cut: "mount" } : { cut: "keep" }), pos: [0, 0, 0], size: [0.05, 0.05, 0.05], parts: [] };
    DR.set(id, o);
  }
  return DR.get(id);
}
const wallDress = (f) => dressing(`dress_${FACES[f][3]}_${f}`, FACES[f][3]);
const box = (d, p, s, c, o = {}) => d.parts.push({ k: "box", p: p.map(r3), s: s.map(r3), c, ...o });
const decal = (d, t, v, n, p, s, o = {}) => d.parts.push({ k: "decal", t, v, n, p: p.map(r3), s: s.map(r3), ...o });
// a box ON a wall face: u = along the wall (world x or z), y = its centre height, w × h on the wall, `deep` out of it (sunk 4 mm)
function wbox(f, u, y, w, h, deep, c, lift = 0, o = {}) {
  const [ax, at, sg] = FACES[f];
  const off = at + sg * (lift + deep / 2 - 0.004);
  box(wallDress(f), ax === "z" ? [u, y, off] : [off, y, u], ax === "z" ? [w, h, deep] : [deep, h, w], c, o);
  return lift + deep - 0.004;                   // how far its front stands off the wall
}
// a decal on a wall face, `lift` off it (default 12 mm)
function wdecal(f, t, v, u, y, w, h, lift = 0.012, o = {}) {
  const [ax, at, sg] = FACES[f];
  const off = at + sg * lift;
  decal(wallDress(f), t, v, (sg > 0 ? "+" : "-") + ax, ax === "z" ? [u, y, off] : [off, y, u], [w, h], o);
}
// skirting + foot grime along a face from u0 to u1, with gaps [[a, b]]
function skirting(f, u0, u1, gaps = []) {
  let a = u0;
  for (const [g0, g1] of [...gaps].sort((p, q) => p[0] - q[0]).concat([[u1, u1]])) {
    if (g0 - a > 0.08) {
      wbox(f, (a + g0) / 2, 0.05, g0 - a, 0.1, 0.022, SKIRT);
      for (let u = a + 0.9; u < g0 - 0.5; u += 2.1 + R()) wdecal(f, "grime", Math.floor(R() * 4), u, 0.4, 1.5 + R(), 0.6, 0.03, { o: 0.5 + R() * 0.3 });
    }
    a = Math.max(a, g1);
  }
}
const FLOOR = dressing("dress_floor");
const fdecal = (t, v, x, z, w, h, o = {}) => decal(FLOOR, t, v, "y", [x, o.y ?? 0.012, z], [w, h], o);
// wet footprints along a path (owner: wet prints from the dock)
function prints(pts, o0 = 0.75, o1 = 0.2, side = 0.1) {
  let len = 0;
  const segs = pts.slice(1).map((b, i) => { const a = pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); len += l; return { a, b, l }; });
  let d = 0.2, k = 0;
  for (const s of segs) {
    const ux = (s.b[0] - s.a[0]) / s.l, uz = (s.b[1] - s.a[1]) / s.l;
    for (let t = 0.15; t < s.l; t += 0.62) {
      const sgn = k++ % 2 ? 1 : -1, f = (d + t) / len;
      fdecal("smudge", k % 4, s.a[0] + ux * t - uz * side * sgn, s.a[1] + uz * t + ux * side * sgn, 0.12, 0.29,
        { r: r3(Math.atan2(-ux, -uz) + (R() - 0.5) * 0.3), o: r3(o0 + (o1 - o0) * f), c: "#0e1215" });
    }
    d += s.l;
  }
}
const kit = (id, item, variant, pos, o = {}) => add({ id, type: "kit_item", item, params: { variant, ...(o.params || {}) }, pos: pos.map(r3), ...(o.rotY ? { rotY: r3(o.rotY) } : {}), ...(o.scale ? { scale: o.scale } : {}), cut: o.cut || "keep", ...(o.on ? { on: o.on } : {}), ...(o.collider !== undefined ? { collider: o.collider } : {}), ...(o.joints ? { joints: o.joints } : {}) });
// a sealed property bag (clear plastic look, a red seal, a label) on a surface at y
function propBag(d, x, y, z, r = 0, big = 1) {
  box(d, [x, y + 0.05 * big, z], [0.28 * big, 0.1 * big, 0.2 * big], pick(["#c3d0d8", "#b8c8d2", "#cdd6da"]), { r });
  box(d, [x, y + 0.1 * big + 0.008, z], [0.29 * big, 0.016, 0.035], "#b8322c", { r });
  decal(d, "paper", Math.floor(R() * 4), "y", [x + 0.02, y + 0.1 * big + 0.03, z], [0.09, 0.12], { r: r + 1.571 });
}

// ================================================================ STRUCTURE (ids kept from the compiled set)
// --- dock: x -4…4, z -3.5…3.5
add({ id: "floor_dock", type: "floor_plane", pos: [0, 0, 0], size: [8, 7], tex: "concreteFloor", color: "#c9cdca" });
add({ id: "ceil_dock", type: "ceiling_plane", pos: [0, 3.23, 0], size: [8, 7], tex: "plaster" });
add({ id: "wall_dock_back", type: "wall_box", pos: [0, 1.615, -3.61], size: [8, 3.2, 0.22], tex: "concreteWall", color: WALL });
// the vehicle opening: z -3.2…1.2 (4.4 wide), 2.9 high — the van bay AND the way the hero walks in (z ≈ 0…0.8)
add({ id: "wall_dock_left", type: "wall_box", pos: [-4.11, 1.615, 0], size: [0.22, 3.2, 7], tex: "concreteWall", openings: [{ x: 1.0, y: 0, w: 4.4, h: 2.9 }] });
add({ id: "cw_dock_front", type: "wall_box", pos: [0, 1.615, 3.61], size: [8, 3.2, 0.22], tex: "concreteWall", color: WALL });
// dock | booking: the arch, 1.5 wide at z 0
add({ id: "part_dock_booking", type: "wall_box", pos: [4, 1.615, 0], size: [0.22, 3.2, 7], tex: "plaster", openings: [{ x: 0, y: 0, w: 1.5, h: 2.34 }] });
// --- booking: x 4…14.2, z -4…4
add({ id: "floor_booking", type: "floor_plane", pos: [9.1, 0, 0], size: [10.2, 8], tex: "concreteFloor" });
add({ id: "ceil_booking", type: "ceiling_plane", pos: [9.1, 3.23, 0], size: [10.2, 8], tex: "plaster" });
add({ id: "wall_booking_back", type: "wall_box", pos: [9.1, 1.615, -4.11], size: [10.2, 3.2, 0.22], tex: "plaster", color: WALL, openings: [{ x: 0, y: 0, w: 1.37, h: 2.34 }] });
add({ id: "cw_booking_front", type: "wall_box", pos: [9.1, 1.615, 4.11], size: [10.2, 3.2, 0.22], tex: "plaster", color: WALL });
add({ id: "cw_booking_r_f", type: "wall_box", pos: [14.2, 1.615, 2.96], size: [0.22, 3.2, 2.08], tex: "plaster", color: WALL });
add({ id: "cw_booking_r_b", type: "wall_box", pos: [14.2, 1.615, -2.96], size: [0.22, 3.2, 2.08], tex: "plaster", color: WALL });
// booking | cells: the corridor mouth, 1.5 wide at z 0
add({ id: "part_booking_cells", type: "wall_box", pos: [14.2, 1.615, 0], size: [0.22, 3.2, 3.4], tex: "plaster", openings: [{ x: 0, y: 0, w: 1.5, h: 2.35 }] });
// --- cell corridor: x 14.2…26.2, z -1.7…1.7; five cell doors in the -z wall, a door at the far end (the gym is beyond it)
const CELLS = [15.8, 18, 20.2, 22.4, 24.6];    // door centres; 18 = `cell_hatches`, 20.2 = `cell_4`
add({ id: "floor_cells", type: "floor_plane", pos: [20.2, 0, 0], size: [12, 3.4], tex: "linoleum" });
add({ id: "ceil_cells", type: "ceiling_plane", pos: [20.2, 3.23, 0], size: [12, 3.4], tex: "plaster" });
add({ id: "wall_cells_back", type: "wall_box", pos: [20.145, 1.615, -1.81], size: [12.11, 3.2, 0.22], tex: "plaster", color: WALL, openings: CELLS.map((x) => ({ x: r3(x - 20.145), y: 0, w: 1.26, h: 2.34 })) });
add({ id: "cw_cells_front", type: "wall_box", pos: [20.145, 1.615, 1.81], size: [12.11, 3.2, 0.22], tex: "plaster", color: WALL });
add({ id: "wall_cells_right", type: "wall_box", pos: [26.31, 1.615, 0], size: [0.22, 3.2, 3.4], tex: "plaster", openings: [{ x: 0, y: 0, w: 1.37, h: 2.34 }] });
// --- the two cells that open (behind doors 18 and 20.2) are real rooms: x 16.98…19.02 and 19.18…21.22, z -4…-1.92
add({ id: "floor_cellblock", type: "floor_plane", pos: [19.1, 0, -3.01], size: [4.4, 2.18], tex: "linoleum", color: "#8f9896" });
add({ id: "ceil_cellblock", type: "ceiling_plane", pos: [19.1, 3.23, -3.01], size: [4.4, 2.18], tex: "plaster" });
add({ id: "cell_back", type: "wall_box", pos: [19.1, 1.615, -4.11], size: [4.56, 3.2, 0.22], tex: "plaster", color: "#c9c7bd" });
for (const [i, x] of [16.9, 19.1, 21.3].entries()) add({ id: `cell_side_${i}`, type: "wall_box", pos: [x, 1.615, -2.96], size: [0.16, 3.2, 2.08], tex: "plaster", color: "#c9c7bd" });
// --- the yard outside the shutter (rain, night)
add({ id: "floor_yard", type: "floor_plane", pos: [-10, 0.03, 0], size: [12, 18], tex: "concreteFloor", color: "#5b6367" });

// ================================================================ DOORS
// the roller shutter, rolled UP (2.63 m clear under its bottom bar). The engine's `roller_shutter` draws its guide rails
// as two full slabs across an opening in an x-wall (nobody can pass), so the raised shutter is built from parts.
{
  const d = dressing("dock_shutter", "wall_dock_left");
  box(d, [-3.852, 3.06, -1.0], [0.304, 0.26, 4.6], "#4d595e");                 // roll housing over the opening
  box(d, [-4.11, 2.78, -1.0], [0.05, 0.24, 4.38], "#78858a");                 // the last slats of the curtain
  for (let y = 2.7; y < 2.86; y += 0.06) box(d, [-4.11, y, -1.0], [0.074, 0.012, 4.35], "#5e6a6f");
  box(d, [-4.11, 2.645, -1.0], [0.07, 0.05, 4.33], "#2f393d");               // bottom bar
  for (const z of [-3.16, 1.16]) box(d, [-4.11, 1.44, z], [0.1, 2.88, 0.08], STEEL);   // guide rails
}
add({ id: "custody_door", type: "hinged_door", pos: [9.1, 0, -4.11], rotY: 0, wall: "back", width: 1.15, height: 2.24, tex: "steelDoor", glass: false, clearGlass: true, state: "closed", hinge: "left", swing: "in", interiorBacking: true });
// the far end of the corridor: the door the boom comes through (74.7 s). Closed, a wired window.
add({ id: "corridor_end_door", type: "hinged_door", pos: [26.31, 0, 0], wall: "right", width: 1.15, height: 2.24, tex: "steelDoor", glass: true, glassWidth: 0.3, glassHeight: 0.6, state: "locked", hinge: "left", swing: "in", interiorBacking: true });
// cell doors: all hinged on their +x edge and opening INTO the corridor (+z).
//  - `cell_hatches` (x 18): the hatch (0.46 × 0.26, centre 1.32 m) is a REAL hole in the leaf — arms pass through it.
//    Bursts open at 60.22 s (from the behaviour pass). A `hinged_door` cannot rattle.
//  - `cell_4` (x 20.2): rattles 44.8–51.47 s, swings out at 51.47 s (from the behaviour pass).
//  - the other three stay shut (dark cells behind).
add({ id: "cell_hatches", type: "hinged_door", pos: [18, 0, -1.81], rotY: 0, wall: "back", width: 1.04, height: 2.24, tex: "steelDoor", glass: true, clearGlass: true, glassWidth: 0.46, glassHeight: 0.26, glassY: 0.2, state: "closed", hinge: "right", swing: "in", openInterior: true, openAnim: { openStart: 60.22, openDur: 0.32, openAngle: 1.5 } });
add({ id: "cell_4", type: "cell_door", pos: [20.2, 0, -1.87], wall: "back", rotY: 0, dir: 1, hinged: true, state: "closed", swingDir: "in", openInterior: true, openAnim: { openStart: 51.47, openDur: 0.45, openAngle: 1.38 }, swing: { rattle: [44.8, 51.47] } });
for (const [i, x] of [[1, 15.8], [5, 22.4], [6, 24.6]]) add({ id: `cell_${i}`, type: "cell_door", pos: [x, 0, -1.87], wall: "back", rotY: 0, dir: 1, hinged: true, state: "closed", swingDir: "in" });
{
  const d = wallDress("ce_back");
  for (const x of CELLS) {
    if (x !== 18) {                                                           // the frame a `cell_door` does not bring
      for (const s of [-1, 1]) box(d, [x + s * 0.585, 1.12, -1.81], [0.11, 2.24, 0.18], STEEL);
      box(d, [x, 2.3, -1.81], [1.28, 0.12, 0.18], STEEL);
    }
    box(d, [x, 0.004, -1.81], [1.24, 0.024, 0.26], "#565f62");                // steel sill in the wall's thickness
    wbox("ce_back", x - 0.86, 1.5, 0.2, 0.26, 0.02, "#e9ecea");               // occupant card holder
    wdecal("ce_back", "paper", Math.floor(R() * 4), x - 0.86, 1.5, 0.15, 0.2, 0.03);
    add({ id: `cell_lamp_${CELLS.indexOf(x)}`, type: "glow_orb", pos: [x, 2.52, -1.665], r: 0.035, color: x === 15.8 ? "#3ad06a" : "#ff3b2e", power: 1.3, cut: "mount", on: "wall_cells_back" });
    wbox("ce_back", x, 2.52, 0.12, 0.09, 0.03, "#2b3236");
  }
  box(d, [9.1, 0.004, -4.11], [1.14, 0.024, 0.26], "#565f62");               // sill of the custody door (other wall, same steel)
}

// ================================================================ THE DOCK — a van bay on a wet night
// the riot van the prisoners came in: reversed in, nose to the shutter, both rear doors left open (scale 0.88: it has to
// pass under a 2.63 m shutter in a 3.2 m room). x -3.56…2.16, z -3.16…-1.14, 2.46 high.
kit("dock_van", "emergency", "riot_van", [-0.7, 0, -2.15], { rotY: -PI / 2, scale: 0.88, params: { state: "dirty", lights_on: false, seed: 9 }, collider: "solid", joints: { back_doors: 112, back_door_r: 96 } });
{
  const d = dressing("dress_dock_floor");
  // bay markings: a worn yellow line along the bay, a stop line, hatching by the walk lane
  fdecal("tape", 0, -0.45, -0.92, 6.9, 0.09);
  fdecal("tape", 1, 3.05, -2.2, 2.5, 0.09, { r: PI / 2 });
  for (let x = -3.4; x < 3; x += 0.8) fdecal("tape", 2, x, -0.62, 0.5, 0.07, { r: 0.79, o: 0.8 });
  // threshold drain + what the rain and the tyres brought in
  box(d, [-3.93, 0.004, -1.0], [0.14, 0.022, 4.3], "#2a3033");
  fdecal("stain", 0, -0.9, -2.1, 2.6, 1.5, { o: 0.75 });                      // oil under the van
  for (const z of [-2.95, -1.35]) { fdecal("smudge", 1, -3.3, z, 0.34, 1.4, { r: PI / 2, c: "#1c2226", o: 0.6 }); fdecal("smudge", 2, -1.9, z, 0.34, 1.6, { r: PI / 2, c: "#1c2226", o: 0.4 }); }
  add({ id: "puddle_dock_0", type: "wet_puddle", pos: [-3.2, 0.014, 0.5], size: [1.7, 1.3] });
  add({ id: "puddle_dock_1", type: "wet_puddle", pos: [-2.3, 0.016, -0.5], size: [1.1, 0.8] });
  add({ id: "puddle_dock_2", type: "wet_puddle", pos: [2.9, 0.014, -2.2], size: [1.2, 0.9] });   // under the open van doors
  for (const [x, z, s] of [[1.2, 1.9, 0.9], [-1.6, 2.6, 0.7], [2.6, 0.6, 0.6]]) fdecal("scuff", Math.floor(R() * 4), x, z, s, s, { r: R() * 6, o: 0.6 });
  // steel shelf unit of kit boxes on the booking wall, +z of the arch (solid)
  for (const z of [1.45, 2.65]) for (const x of [3.5, 3.84]) box(d, [x, 0.95, z], [0.03, 1.9, 0.03], "#7c858a");
  for (const y of [0.28, 0.8, 1.32, 1.84]) box(d, [3.67, y, 2.05], [0.4, 0.03, 1.26], "#8b9498");
  for (const [y, zs] of [[0.295, [1.7, 2.3]], [0.815, [1.62, 2.08, 2.46]], [1.335, [1.75, 2.38]]]) for (const z of zs) box(d, [3.67, y + 0.13, z], [0.32, 0.26, 0.34], pick(["#a98b62", "#3f4a57", "#9c7f57", "#55606a"]));
  d.colliders = [{ p: [3.67, 0.95, 2.05], s: [0.42, 1.9, 1.26] }];
  // bollards guarding the shutter rails (inside), yellow with a dark band
  for (const z of [-3.3, 1.38]) { box(d, [-3.7, 0.45, z], [0.14, 0.9, 0.14], "#d6b03a"); box(d, [-3.7, 0.72, z], [0.164, 0.12, 0.164], "#23282b"); }
}
kit("dock_cone_0", "barrier", "cone", [3.45, 0, 3.1]);
kit("dock_cone_1", "barrier", "cone", [2.95, 0, 3.15]);
kit("dock_cone_2", "barrier", "cone", [2.55, 0, -0.55]);                       // marks the open van doors
kit("dock_bucket", "container", "bucket", [-3.55, 0, 3.05], { collider: false });
kit("dock_crate", "crate", "plastic_crate", [-3.4, 0, 2.3], { rotY: 0.2, params: { state: "open" } });
kit("dock_crate_2", "crate", "plastic_crate", [-3.42, 0.3, 2.32], { rotY: -0.15, params: { state: "closed" }, collider: false });
kit("dock_shield", "riot_shield", "clear", [3.0, 0, -3.42], { collider: false, params: { state: "new" } });
kit("dock_cctv", "utility_panel", "cctv", [3.4, 2.7, -3.285], { cut: "mount", on: "wall_dock_back", collider: false, params: { state: "on" } });
kit("dock_breaker", "utility_panel", "breaker_box", [-3.86, 1.35, 2.75], { rotY: PI / 2, cut: "mount", on: "wall_dock_left", collider: false, params: { state: "on" } });
add({ id: "dock_clock", type: "wall_clock", pos: [3.2, 2.2, -3.44], cut: "mount", on: "wall_dock_back" });
add({ id: "dock_pipe_0", type: "conduit_pipe", pos: [0, 2.96, -3.46], size: [7.9, 0.05, 0.05], cut: "mount", on: "wall_dock_back" });
add({ id: "dock_pipe_1", type: "conduit_pipe", pos: [0, 2.84, -3.45], size: [7.9, 0.07, 0.07], cut: "mount", on: "wall_dock_back" });
{
  // back wall (most of it is behind the van): height band, a fire point at the booking end
  wdecal("dock_back", "tape", 3, 0, 2.62, 7.8, 0.1);
  wbox("dock_back", 3.62, 1.05, 0.16, 0.5, 0.15, "#c22c24");                  // extinguisher
  wbox("dock_back", 3.62, 1.36, 0.06, 0.1, 0.06, "#23282b");
  wbox("dock_back", 3.62, 1.75, 0.2, 0.2, 0.03, "#c22c24");                   // its sign plate
  wdecal("dock_back", "drip", 1, 2.75, 2.35, 0.7, 1.6, 0.012, { o: 0.7 });
  wdecal("dock_back", "grime", 2, 3.1, 0.35, 1.6, 0.7, 0.012, { o: 0.7 });
  // shutter wall, the pier +z of the opening: shutter control, hazard band over the opening, exit pictogram
  wbox("dock_west", 1.62, 1.35, 0.16, 0.24, 0.06, "#d6b03a");
  wbox("dock_west", 1.62, 1.41, 0.05, 0.05, 0.03, "#2f9a4f", 0.056);
  wbox("dock_west", 1.62, 1.3, 0.05, 0.05, 0.03, "#c22c24", 0.056);
  wbox("dock_west", 1.62, 2.2, 0.03, 1.46, 0.03, "#526166");
  wdecal("dock_west", "notice", 1, 2.1, 1.5, 0.24, 0.34);
  wdecal("dock_west", "poster", 2, 3.1, 1.6, 0.42, 0.6);
  wdecal("dock_west", "drip", 0, 2.6, 2.3, 0.6, 1.7, 0.012, { o: 0.6 });
  wdecal("dock_west", "grime", 0, 2.4, 0.35, 2, 0.7, 0.012, { o: 0.7 });
  // booking wall, dock side: exit pictogram over the arch, "custody" colour band, notice, grime
  wbox("dock_east", 0, 2.6, 0.38, 0.17, 0.05, "#e9ecea");
  wdecal("dock_east", "exit", 0, 0, 2.6, 0.34, 0.14, 0.058, { ink: false });
  wdecal("dock_east", "tape", 1, -2.15, 1.2, 2.6, 0.12);
  wdecal("dock_east", "notice", 0, -1.3, 1.62, 0.24, 0.34);
  wdecal("dock_east", "notice", 2, -1.62, 1.6, 0.24, 0.34, 0.012, { r: 0.03 });
  wdecal("dock_east", "grime", 1, -2.1, 0.35, 2.4, 0.7, 0.012, { o: 0.7 });
  wdecal("dock_east", "smudge", 0, 0.95, 1.15, 0.5, 0.5, 0.012, { o: 0.8 });
  // the camera-side wall: mounts only (they go with the wall in a shot from outside)
  wdecal("dock_front", "poster", 0, -1.5, 1.6, 0.42, 0.6);
  wdecal("dock_front", "notice", 3, 0.4, 1.55, 0.24, 0.34);
  wdecal("dock_front", "drip", 2, 2.2, 2.3, 0.7, 1.7, 0.012, { o: 0.6 });
  wbox("dock_front", -3.0, 1.2, 0.9, 0.5, 0.08, "#cfd3d1");                   // a radiator
}
add({ id: "lamp_dock_0", type: "fluorescent_strip", pos: [-1.6, 3.18, 0.6] });
add({ id: "lamp_dock_1", type: "fluorescent_strip", pos: [2, 3.18, 0.6] });
// the yard: bollards outside, puddles, a patrol car left with its door-side to the dock
{
  const d = dressing("dress_yard");
  for (const z of [-3.5, 1.5]) { box(d, [-4.75, 0.5, z], [0.16, 1.0, 0.16], "#d6b03a"); box(d, [-4.75, 0.8, z], [0.184, 0.14, 0.184], "#23282b"); }
  box(d, [-10, 0.07, 8.2], [12, 0.14, 0.3], "#7a8286");                       // kerbs round the yard
  box(d, [-10, 0.07, -8.2], [12, 0.14, 0.3], "#7a8286");
  for (const x of [-6, -8.5, -11]) decal(d, "tape", 1, "y", [x, 0.012, 5.6], [0.1, 4.6], { c: "#e8ecec", o: 0.7 });   // parking bays
}
add({ id: "puddle_yard_0", type: "wet_puddle", pos: [-5.6, 0.014, -0.4], size: [2.6, 1.9] });
add({ id: "puddle_yard_1", type: "wet_puddle", pos: [-7.9, 0.014, 2.6], size: [2.2, 1.5] });
add({ id: "puddle_yard_2", type: "wet_puddle", pos: [-8.6, 0.014, -3.4], size: [3, 2] });
kit("yard_car", "car", "police", [-9.8, 0.03, -1.9], { rotY: 1.15, params: { state: "dirty", lights_on: false, seed: 4 }, collider: "solid" });

// ================================================================ THE BOOKING ROOM
// the booking desk: 4.6 long, front (public side) faces +z. x 5.13…9.87, z -2.08…-1.12, top 1.07.
add({ id: "booking_desk_desk", type: "booking_desk", pos: [7.5, 0, -1.6], screens: [
  { mode: "terminal", title: "CUSTODY RECORD", lines: ["CELLS 40 / 40", "OVERFLOW: GYM", "MEDIC: NO REPLY"] },
  { mode: "terminal", title: "DETAINEES", lines: ["IN: 103", "CHARGED: 0", "UNRESPONSIVE: 61"] }] });
// the holding bench: against the back wall, sitters face +z (a `chair` 2.05 wide: its backrest is on -z and its seat is
// a `surface` collider at 0.42 — the height the sit clips are made for). x 10.875…12.925, z -3.85…-3.35.
add({ id: "bench_bench", type: "chair", pos: [11.9, 0, -3.6], width: 2.05, depth: 0.5, seatH: 0.42, yaw: 0, color: "#8a6a4a" });
{
  const d = dressing("dress_bench");                                          // steel frame + cuff rail (no collider)
  for (const s of [-1, 1]) { box(d, [11.9 + s * 1.06, 0.42, -3.62], [0.07, 0.84, 0.56], STEEL); box(d, [11.9 + s * 0.34, 0.19, -3.6], [0.05, 0.38, 0.4], STEEL); }
  box(d, [11.9, 0.9, -3.9], [2.19, 0.06, 0.05], STEEL);                       // top rail behind the backrest
  box(d, [11.9, 0.27, -3.33], [2.06, 0.03, 0.03], "#9aa3a6");                 // cuff rail under the seat's front edge
  wbox("bk_back", 11.9, 0.75, 2.3, 1.1, 0.03, "#56636a");                     // kick panel on the wall behind the bench
}
kit("desk_chair_0", "furniture", "office_chair", [6.3, 0, -2.85], { rotY: 0.25 });
kit("desk_chair_1", "furniture", "office_chair", [8.2, 0, -2.75], { rotY: 2.3 });   // shoved back, turned away
kit("bk_locker_0", "locker_safe", "metal_locker", [4.42, 0, -3.72], { params: { state: "closed", seed: 3 }, collider: "solid" });
kit("bk_locker_1", "locker_safe", "metal_locker", [4.89, 0, -3.72], { params: { state: "closed", seed: 5 }, collider: "solid" });
kit("bk_locker_2", "locker_safe", "metal_locker", [5.36, 0, -3.72], { params: { state: "locked", seed: 8 }, collider: "solid" });
kit("bk_cabinet", "furniture", "filing_cabinet", [7.75, 0, -3.66], { params: { state: "worn", seed: 2 }, collider: "solid" });
kit("bk_crate", "crate", "plastic_crate", [9.45, 0, -2.6], { rotY: 0.12, params: { state: "open" } });     // property crate behind the desk's east end
add({ id: "bk_bin", type: "trash_bin", pos: [5.5, 0, -2.5] });
// on the desk (its own prefab brings two monitors at x 5.95 / 6.55, folders, a ledger, loose sheets, a mug)
kit("desk_firstaid", "first_aid", "box", [8.75, 1.072, -1.82], { rotY: -0.3, params: { state: "open" }, collider: false });
kit("desk_bandage_0", "first_aid", "bandage", [8.42, 1.072, -1.74], { rotY: 0.6, collider: false });
kit("desk_bandage_1", "first_aid", "bandage", [8.5, 1.072, -1.93], { rotY: 2.1, collider: false });
kit("desk_radio", "radio", "walkie", [9.6, 1.072, -1.85], { rotY: 0.3, collider: false });
kit("desk_keys", "keys", "key_ring", [7.72, 1.072, -1.95], { collider: false });
kit("desk_clip", "paperwork", "clipboard", [5.45, 1.072, -1.38], { rotY: 0.35, collider: false });
kit("desk_cuffs", "cutters_lock", "cuffs", [9.2, 1.072, -1.42], { rotY: 0.5, collider: false });
kit("bk_baton", "baton", "police", [10.6, 0.02, -0.4], { rotY: 0.9, collider: false });          // dropped on the floor
kit("bk_clip_floor", "paperwork", "clipboard", [12.9, 0.012, -1.9], { rotY: 2.2, collider: false });
kit("bk_radio_floor", "radio", "walkie", [9.3, 0.012, 0.75], { rotY: 1.1, collider: false });
kit("bk_bottle", "bottle", "water", [13.6, 0, -1.2], { collider: false });
{
  const d = dressing("dress_booking_props");
  propBag(d, 9.5, 1.07, -1.55, 0.2); propBag(d, 9.78, 1.07, -1.9, -0.4, 0.85);                    // property bags on the desk end
  propBag(d, 9.38, 0.3, -2.57, 0.1); propBag(d, 9.5, 0.3, -2.69, 1.2, 0.8);                    // … in the crate
  propBag(d, 8.85, 0, -2.35, 0.5); propBag(d, 9.95, 0, -2.75, -0.2); // … waiting on the staff floor
  // the fingerprint / photo corner (east wall, back): a cabinet with a live-scan plate; the height chart is on the back wall
  box(d, [13.81, 0.475, -2.65], [0.55, 0.95, 0.7], "#c9ced0");
  box(d, [13.8, 0.97, -2.65], [0.6, 0.04, 0.76], "#2b3236");
  box(d, [13.78, 1.03, -2.55], [0.3, 0.08, 0.3], "#23282b");
  box(d, [13.78, 1.078, -2.55], [0.2, 0.016, 0.2], "#49d38a", { ink: false });
  box(d, [13.86, 1.14, -2.9], [0.26, 0.3, 0.05], "#23282b", { r: 0.5 });
  d.colliders = [{ p: [13.81, 0.5, -2.65], s: [0.57, 1.0, 0.72] }];
  // staff side: a small table with a printer by the lockers' end
  box(d, [6.35, 0.36, -3.7], [0.7, 0.72, 0.5], "#6f7a80");
  box(d, [6.35, 0.83, -3.7], [0.44, 0.2, 0.38], "#d9dcd9");
  box(d, [6.35, 0.945, -3.66], [0.3, 0.012, 0.2], "#f4f2ea");
  d.colliders.push({ p: [6.35, 0.47, -3.7], s: [0.72, 0.94, 0.52] });
}
kit("bk_camera", "binoculars", "camera", [13.72, 0.99, -2.85], { rotY: -1.2, collider: false });
{
  // ---- back wall (the show wall), west → east
  const kb = wbox("bk_back", 6.95, 1.6, 0.9, 0.66, 0.05, "#3d454a");                               // the key board
  wbox("bk_back", 6.95, 1.95, 0.94, 0.04, 0.07, "#2b3236");
  for (let row = 0; row < 3; row++) for (let i = 0; i < 9; i++) {
    if (R() < 0.3) continue;                                                                       // keys that are out tonight
    const u = 6.59 + i * 0.09, y = 1.8 - row * 0.2;
    wbox("bk_back", u, y, 0.03, 0.1, 0.016, pick(["#b89a4a", "#b89a4a", "#c9cdd0"]), kb);
    wbox("bk_back", u, y - 0.085, 0.04, 0.05, 0.016, pick(["#c22c24", "#2e66c4", "#2f9a4f", "#e0a81c", "#e9ecea"]), kb);
  }
  const cb = wbox("bk_back", 7.93, 2.0, 0.9, 0.8, 0.03, "#5a4630");                                // notice board over the cabinet
  wdecal("bk_back", "cork", 1, 7.93, 2.0, 0.84, 0.74, cb + 0.012);
  for (const [t, v, u, y, r] of [["wanted", 0, 7.66, 2.14, 0.03], ["wanted", 2, 7.9, 2.12, -0.02], ["notice", 1, 8.15, 2.15, 0.04], ["paper", 2, 8.2, 1.83, -0.05], ["notice", 3, 7.95, 1.81, 0.02], ["paper", 0, 7.68, 1.8, -0.03]])
    wdecal("bk_back", t, v, u, y, 0.2, 0.28, cb + 0.016 + R() * 0.004, { r });
  wbox("bk_back", 9.1, 2.56, 0.38, 0.17, 0.05, "#e9ecea");                                         // exit sign over the custody door
  wdecal("bk_back", "exit", 0, 9.1, 2.56, 0.34, 0.14, 0.058, { ink: false });
  wdecal("bk_back", "notice", 2, 10.25, 1.62, 0.24, 0.34);
  wdecal("bk_back", "smudge", 3, 10.3, 0.75, 0.7, 0.7, 0.012, { o: 0.8 });                          // where people lean
  wdecal("bk_back", "notice", 0, 11.45, 1.86, 0.24, 0.34, 0.012, { r: -0.02 });                     // rules over the bench
  wdecal("bk_back", "notice", 1, 11.78, 1.85, 0.24, 0.34);
  wdecal("bk_back", "tally", 1, 12.4, 1.32, 0.5, 0.25, 0.04, { o: 0.9 });                           // scratched into the kick panel
  wdecal("bk_back", "smudge", 1, 11.5, 1.3, 0.8, 0.5, 0.04, { o: 0.7 });
  const hc = wbox("bk_back", 13.5, 1.15, 0.5, 2.1, 0.02, "#f1f0ea");                               // the height chart
  for (let i = 0; i <= 12; i++) wbox("bk_back", i % 2 ? 13.39 : 13.44, 0.9 + i * 0.1, i % 2 ? 0.2 : 0.3, 0.014, 0.016, "#23282b", hc);
  wbox("bk_back", 13.72, 1.5, 0.06, 1.3, 0.016, "#b8322c", hc);
  skirting("bk_back", 4.14, 14.06, [[4.15, 5.62], [5.98, 6.72], [7.5, 8.0], [8.4, 9.8], [10.8, 13.0]]);
  wdecal("bk_back", "drip", 3, 12.9, 2.4, 0.6, 1.4, 0.012, { o: 0.5 });
  wdecal("bk_back", "crack", 1, 5.75, 2.5, 0.35, 0.9, 0.012, { o: 0.8 });
  // ---- west wall (to the dock): the city map behind the desk end, exit sign, a row of waiting chairs +z of the arch
  const mp = wbox("bk_west", -2.45, 1.75, 1.56, 1.06, 0.03, "#2b2f33");
  wdecal("bk_west", "map", 1, -2.45, 1.75, 1.5, 1.0, mp + 0.012);
  wbox("bk_west", 0, 2.6, 0.38, 0.17, 0.05, "#e9ecea");
  wdecal("bk_west", "exit", 0, 0, 2.6, 0.34, 0.14, 0.058, { ink: false });
  wdecal("bk_west", "poster", 1, 1.5, 1.7, 0.42, 0.6);
  wdecal("bk_west", "poster", 3, 2.05, 1.72, 0.42, 0.6, 0.012, { r: -0.02 });
  wdecal("bk_west", "notice", 2, 2.75, 1.6, 0.24, 0.34);
  wdecal("bk_west", "smudge", 2, 2.2, 0.95, 1.6, 0.5, 0.012, { o: 0.7 });                           // heads / shoulders over the chairs
  skirting("bk_west", -3.97, 3.97, [[-0.8, 0.8]]);
  // ---- east wall: the first-aid cabinet the kit came out of (open, empty), extinguisher, keypad by the corridor mouth
  wbox("bk_east_b", -2.2, 1.6, 0.4, 0.46, 0.12, "#2f8f5a");
  wbox("bk_east_b", -2.2, 1.6, 0.34, 0.4, 0.016, "#16382a", 0.116);                                 // its open inside
  wbox("bk_east_b", -1.985, 1.6, 0.03, 0.46, 0.34, "#2f8f5a", 0.12);                                  // the door swung out
  wdecal("bk_east_b", "notice", 3, -3.55, 1.7, 0.24, 0.34);
  skirting("bk_east_b", -3.97, -1.72, [[-3.02, -2.28]]);
  wbox("bk_east_m", 1.15, 1.3, 0.1, 0.16, 0.04, "#23282b");
  wbox("bk_east_m", 1.15, 1.34, 0.06, 0.04, 0.016, "#49d38a", 0.036, { ink: false });
  wbox("bk_east_m", 0, 2.6, 0.38, 0.17, 0.05, "#e9ecea");
  wdecal("bk_east_m", "exit", 0, 0, 2.6, 0.34, 0.14, 0.058, { ink: false });
  wdecal("bk_east_m", "tape", 0, -1.22, 1.5, 0.9, 0.1);
  wdecal("bk_east_m", "tape", 0, 1.22, 1.5, 0.9, 0.1);
  wbox("bk_east_f", 2.4, 1.0, 0.16, 0.5, 0.15, "#c22c24");
  wbox("bk_east_f", 2.4, 1.7, 0.2, 0.2, 0.03, "#c22c24");
  wdecal("bk_east_f", "poster", 0, 3.2, 1.7, 0.42, 0.6);
  skirting("bk_east_f", 1.72, 3.97, []);
  // ---- the camera-side wall: mounts only — the cell board (who is in which cell), clock, radiators, notices
  const wb = wbox("bk_front", 9.2, 1.75, 1.9, 1.1, 0.03, "#c9cdd0");
  wdecal("bk_front", "roster", 2, 9.2, 1.75, 1.8, 1.0, wb + 0.012);
  wbox("bk_front", 9.2, 1.16, 1.2, 0.04, 0.08, "#8b9498");
  wbox("bk_front", 6.0, 0.55, 1.1, 0.6, 0.09, "#cfd3d1");
  wbox("bk_front", 12.4, 0.55, 1.1, 0.6, 0.09, "#cfd3d1");
  wdecal("bk_front", "poster", 2, 6.6, 1.75, 0.42, 0.6);
  wdecal("bk_front", "wanted", 1, 11.4, 1.7, 0.26, 0.37);
  wdecal("bk_front", "wanted", 3, 11.75, 1.71, 0.26, 0.37);
  wdecal("bk_front", "wanted", 2, 12.1, 1.69, 0.26, 0.37);
  wdecal("bk_front", "drip", 1, 4.9, 2.4, 0.6, 1.4, 0.012, { o: 0.5 });
  skirting("bk_front", 4.14, 14.06, []);
  // ---- desk front: notices taped on, kick marks
  const df = dressing("dress_desk");
  decal(df, "notice", 0, "+z", [5.75, 0.62, -1.178], [0.24, 0.34], {});
  decal(df, "notice", 1, "+z", [9.35, 0.6, -1.178], [0.24, 0.34], { r: 0.04 });
  decal(df, "paper", 3, "+z", [9.05, 0.62, -1.178], [0.2, 0.28], { r: -0.05 });
  for (const x of [6.3, 7.1, 7.9, 8.6]) decal(df, "smudge", Math.floor(R() * 4), "+z", [x, 0.28, -1.178], [0.6, 0.4], { o: 0.75, c: "#2a2a28" });
}
add({ id: "bk_clock", type: "wall_clock", pos: [10.3, 2.5, -3.94], cut: "mount", on: "wall_booking_back" });
kit("bk_cctv", "utility_panel", "cctv", [11.9, 2.7, -3.785], { cut: "mount", on: "wall_booking_back", collider: false, params: { state: "on" } });
add({ id: "bk_cctv_dome", type: "cctv_dome", pos: [8.2, 3.1, 0.9], cut: "mount" });
kit("bk_breaker", "utility_panel", "breaker_box", [4.3, 1.35, 3.4], { rotY: PI / 2, cut: "mount", on: "part_dock_booking", collider: false, params: { state: "on" } });
for (const [i, z] of [1.75, 2.3, 2.85].entries()) kit(`bk_wait_chair_${i}`, "furniture", "chair", [4.46, 0, z], { rotY: PI / 2, params: { seed: 29171 } });
add({ id: "lamp_booking_0", type: "fluorescent_strip", pos: [6.4, 3.18, 0] });
add({ id: "lamp_booking_1", type: "fluorescent_strip", pos: [9.6, 3.18, 0] });
add({ id: "lamp_booking_2", type: "fluorescent_strip", pos: [12.6, 3.18, -1.6], off: true });   // a dead tube over the bench
add({ id: "lamp_booking_3", type: "fluorescent_strip", pos: [8, 3.18, -3] });
{
  // floor: the line you wait behind, a mat at the arch, wet prints in from the dock, what the night dropped
  fdecal("tape", 0, 7.5, -0.5, 4.5, 0.08);
  fdecal("mat", 0, 4.75, 0, 0.9, 1.3, { r: PI / 2 });
  prints([[-3.7, 0.5], [-1, 0.35], [3.6, 0.05], [5.4, 0.1], [7.2, -0.25]], 1, 0.45);            // dock → arch → desk front
  prints([[-3.8, 0.9], [0.5, 0.75], [3.7, -0.15], [6, 0.6], [9.5, 0.2], [11.3, -2.4]], 0.95, 0.3);   // … → the bench
  prints([[2.3, -1.1], [3.4, -0.3], [4.6, 0.25], [8.6, 0.9], [13.9, 0.2], [17.6, -0.6]], 0.9, 0.2);    // from the van's doors → the cells
  for (const [t, v, x, z, w, h, r] of [["paper", 0, 8.9, -0.75, 0.21, 0.3, 0.5], ["paper", 2, 9.4, -0.2, 0.21, 0.3, 2.1], ["paper", 1, 8.3, 0.35, 0.21, 0.3, 1.2], ["paper", 3, 10.1, -0.9, 0.21, 0.3, 4.0], ["notice", 1, 6.1, 0.3, 0.21, 0.3, 0.2], ["paper", 1, 12.2, -2.2, 0.21, 0.3, 2.8]])
    fdecal(t, v, x, z, w, h, { r, y: 0.013 });
  fdecal("stain", 1, 8.6, -0.55, 0.9, 0.7, { o: 0.7 });                                            // a dropped coffee
  fdecal("stain", 2, 12.2, -2.9, 0.7, 0.6, { o: 0.6 });
  for (let i = 0; i < 11; i++) fdecal("scuff", Math.floor(R() * 4), 5 + R() * 8.6, -0.9 + R() * 4.2, 0.6 + R() * 0.4, 0.6 + R() * 0.4, { r: r3(R() * 6.28), o: r3(0.45 + R() * 0.35) });
  for (let i = 0; i < 4; i++) fdecal("scuff", Math.floor(R() * 4), 10.6 + R() * 2.8, -3.1 + R() * 1.4, 0.7, 0.7, { r: r3(R() * 6.28), o: 0.7 });   // heels in front of the bench
}

// ================================================================ THE CELL CORRIDOR
{
  const gaps = CELLS.map((x) => [x - 0.66, x + 0.66]);
  skirting("ce_back", 14.34, 26.17, gaps);
  skirting("ce_front", 14.34, 26.17, []);
  wdecal("ce_back", "tape", 2, 20.2, 2.72, 11.8, 0.07, 0.012, { c: "#6f8fa8" });                    // a cold blue band over the doors
  for (const [u, t, v] of [[16.9, "notice", 0], [19.1, "tally", 2], [21.3, "smudge", 1], [23.32, "notice", 2], [25.6, "smudge", 3]]) wdecal("ce_back", t, v, u, t === "tally" ? 1.3 : 1.45, t === "notice" ? 0.24 : 0.5, t === "notice" ? 0.34 : t === "tally" ? 0.25 : 0.6, 0.012, { o: 0.85 });
  for (const u of [17.1, 21.5, 23.3]) wdecal("ce_back", "smudge", Math.floor(R() * 4), u, 1.0, 0.5, 0.4, 0.012, { o: 0.7 });   // hands on the wall by the doors
  wbox("ce_back", 16.9, 2.2, 0.1, 0.16, 0.05, "#c22c24");                                           // cell-call alarm sounder
  wbox("ce_back", 23.74, 1.05, 0.16, 0.5, 0.15, "#c22c24");                                         // extinguisher by the end door
  // end wall: exit sign over the door
  wbox("ce_east", 0, 2.58, 0.38, 0.17, 0.05, "#e9ecea");
  wdecal("ce_east", "exit", 0, 0, 2.58, 0.34, 0.14, 0.058, { ink: false });
  wdecal("ce_east", "notice", 1, 1.2, 1.55, 0.24, 0.34);
  // corridor mouth, cells side
  wdecal("ce_west", "notice", 3, -1.25, 1.55, 0.24, 0.34);
  wdecal("ce_west", "tape", 0, 1.22, 1.5, 0.9, 0.1);
  // camera-side wall: mounts only — handrail, radiators, notices, water marks
  wbox("ce_front", 20.2, 0.95, 11.6, 0.05, 0.07, "#8b9498", 0.03);
  for (const u of [15.2, 17.7, 20.2, 22.7, 25.2]) wbox("ce_front", u, 0.95, 0.05, 0.05, 0.034, STEEL);
  for (const u of [16.4, 21.4]) wdecal("ce_front", "notice", Math.floor(R() * 4), u, 1.6, 0.24, 0.34);
  for (const u of [18.8, 24.1]) wdecal("ce_front", "drip", Math.floor(R() * 4), u, 2.4, 0.6, 1.5, 0.012, { o: 0.55 });
  wdecal("ce_front", "crack", 2, 23.0, 2.3, 0.35, 0.9, 0.012, { o: 0.8 });
  // floor: stand-clear line along the doors, scuffs, what was pushed through hatches
  fdecal("tape", 1, 20.2, -0.95, 11.6, 0.07, { o: 0.85 });
  for (let i = 0; i < 9; i++) fdecal("scuff", Math.floor(R() * 4), 14.8 + R() * 10.8, -1.2 + R() * 2.3, 0.6 + R() * 0.3, 0.6 + R() * 0.3, { r: r3(R() * 6.28), o: r3(0.45 + R() * 0.3) });
  fdecal("stain", 3, 18.1, -1.25, 0.8, 0.6, { o: 0.7 });                                            // under the open hatch
  fdecal("stain", 0, 22.5, -1.3, 0.6, 0.5, { o: 0.5 });
  // inside the two real cells: a concrete bunk with a blue mattress each, tallies, grime
  const c = dressing("dress_cells_inside");
  for (const x of [18, 20.2]) {
    box(c, [x, 0.21, -3.63], [2.02, 0.42, 0.72], "#8d9391");
    box(c, [x + 0.02, 0.46, -3.63], [1.9, 0.08, 0.6], "#3f5d7a");
    decal(c, "tally", x === 18 ? 0 : 3, "+z", [x - 0.3, 1.25, -3.988], [0.6, 0.3], { o: 0.9 });
    decal(c, "grime", 1, "+z", [x, 0.35, -3.988], [1.9, 0.7], { o: 0.8 });
    decal(c, "smudge", 2, "+z", [x + 0.4, 1.0, -3.988], [0.7, 0.6], { o: 0.8 });
    decal(c, "stain", 1, "y", [x - 0.2, 0.012, -2.7], [0.9, 0.7], { o: 0.7 });
  }
  c.colliders = [18, 20.2].map((x) => ({ p: [x, 0.25, -3.63], s: [2.02, 0.5, 0.72] }));
}
kit("ce_blanket_0", "blanket", "blanket", [21.3, 0, -1.38], { params: { state: "folded" }, collider: false });
kit("ce_blanket_1", "blanket", "blanket", [21.32, 0.14, -1.4], { rotY: 0.2, params: { state: "folded" }, collider: false });
kit("ce_blanket_2", "blanket", "blanket", [22.9, 0, -1.3], { rotY: 0.4, params: { state: "open" }, collider: false });   // pushed out under a door
kit("ce_trolley", "stretcher", "kitchen_trolley", [25.68, 0, -1.15], { collider: "solid" });       // the meal trolley, abandoned
kit("ce_tray", "food_can", "can_tray", [16.6, 0, -1.4], { rotY: 0.3, collider: false });
kit("ce_bottle", "bottle", "water", [19.3, 0, -1.45], { collider: false });
kit("ce_bottle_2", "bottle", "water", [23.62, 0, -1.45], { rotY: 1, params: { state: "empty" }, collider: false });
kit("ce_cctv", "utility_panel", "cctv", [16.9, 2.7, -1.485], { cut: "mount", on: "wall_cells_back", collider: false, params: { state: "on" } });
kit("ce_cctv_2", "utility_panel", "cctv", [23.5, 2.7, -1.485], { cut: "mount", on: "wall_cells_back", collider: false, params: { state: "on" } });
add({ id: "lamp_cells_0", type: "corridor_lamp", pos: [16.6, 3.18, 0] });
add({ id: "lamp_cells_1", type: "corridor_lamp", pos: [20.2, 3.18, 0] });
add({ id: "lamp_cells_2", type: "corridor_lamp", pos: [23.8, 3.18, 0], off: true });               // the far lamp is dead
add({ id: "ce_pipe", type: "conduit_pipe", pos: [20.2, 3.0, 1.64], size: [11.8, 0.06, 0.06], cut: "mount", on: "cw_cells_front" });

for (const d of DR.values()) if (d.parts.length) P.push(d);

// ================================================================ WORLD
const world = {
  name: "the custody suite · 22:40",
  category: "police_station",
  outdoor: false,
  background: "#0c131c",
  textures: {
    concreteFloor: { file: "common/floor_concrete.jpg", repeatX: 4, repeatY: 3 },
    woodFloor: { file: "common/wood_panel.jpg", repeatX: 4, repeatY: 3 },
    linoleum: { file: "common/floor_concrete.jpg", repeatX: 5, repeatY: 3 },
    plaster: { file: "common/wall_custody.jpg", repeatX: 2, repeatY: 1 },
    concreteWall: { file: "common/wall_corridor.jpg", repeatX: 2, repeatY: 1 },
    brickWall: { file: "common/brick_wall.jpg", repeatX: 2, repeatY: 1 },
    woodPanel: { file: "common/wood_panel.jpg", repeatX: 1, repeatY: 1 },
    steelDoor: { file: "common/steel_door.jpg", repeatX: 1, repeatY: 1 },
  },
  levels: [{ id: 0, y: [-0.2, 3.8] }],
  rooms: { dock: { level: 0, box: [[-4, 0, -3.5], [4, 3.2, 3.5]] }, booking: { level: 0, box: [[4, 0, -4], [14.2, 3.2, 4]] }, cells: { level: 0, box: [[14.2, 0, -1.7], [26.2, 3.2, 1.7]] } },
  lighting: { preset: "interiorNight", hour: 22.667, exposure: 0.85, bg: "#0b0e12", ambient: 0.34 },
  sky: { time: 22.667, weather: "rain", lights: false, shelter: [[-4.22, -3.72, 4, 3.72], [4, -4.22, 14.2, 4.22], [14.2, -1.92, 26.42, 1.92], [16.82, -4.22, 21.38, -1.92]] },
  lights: [
    { type: "hemisphere", sky: "#b8d6d4", ground: "#49585c", intensity: 0.92 },
    { id: "keyDir", type: "directional", color: "#f4faf8", intensity: 0.95, pos: [7.6, 7.5, 4.5], target: [11.1, 0, 0], castShadow: true, shadowSize: 2048, bounds: [-21, 21, 8, -8], far: 28 },
    { type: "point", color: "#e2f5f2", intensity: 1.35, distance: 12, decay: 1.5, pos: [0, 3.05, 0.6] },
    { type: "point", color: "#e2f5f2", intensity: 1.35, distance: 14, decay: 1.5, pos: [9.1, 3.05, 0] },
    { type: "point", color: "#b6f2eb", intensity: 1.35, distance: 17, decay: 1.5, pos: [19.2, 3.05, 0] },
    { type: "point", color: "#9fc0ff", intensity: 1.1, distance: 13, decay: 1.6, pos: [-7.5, 4.2, 0.5] },   // the yard lamp: cold light on the rain
  ],
  prefabs: P,
  city: { layout: "BEL_police", origin: [-124.495, 44.635], ground: false, yaw: 3.078, omit: { mass: [654] }, fog: { near: 330, far: 1450 },
    clear: [[-2, 0, 5.55], [2, 0, 5.55], [6.55, 0, 6.257], [11.65, 0, 6.257], [15.4, 0, 3.004], [17.8, 0, 3.004], [20.2, 0, 3.004], [22.6, 0, 3.004], [25, 0, 3.004], [-8, 0, 7], [-12, 0, 7], [19.1, -3, 3]] },
};


export function custodySet(compiled) {
  const built = structuredClone(world);
  return { ...compiled, ...built, lighting: { ...built.lighting, ...compiled.lighting },
    sky: { ...compiled.sky, ...built.sky }, city: { ...compiled.city, ...built.city } };
}
