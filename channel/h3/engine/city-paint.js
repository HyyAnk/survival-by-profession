// H3 city "painted" look (owner approved 2026-12-10 — docs/world-ground.md "Painted look"; the default in H3 episodes and the viewer): moves the city ground
// and trees toward the hand-painted anime landscapes the owner showed (bright yellow-green meadows with brush-stroke grass,
// soft colour patches, lighter toward the horizon, painted tree crowns). createCity({ look: "painted" }) turns it on;
// without it nothing here runs and the city keeps its flat MeshToonMaterial colours.
//   - grass: world-space colour patches (yellow-green ↔ deep green), brush-stroke grain, a lighter tone far off
//   - soil: clods + furrows (beds and allotments), along the bed's own axis
//   - paving: slab joints + per-slab tone + stone grain (kit paving along the model's axes, pavements along the street,
//     paved lots on a 3 m concrete grid)
//   - tree crowns: a soft top-light gradient, a rim highlight, leaf-cluster shading, and lumpy edges (the crown's
//     vertices pushed by a 3-D noise field at build time, so the ink pass sees the same broken outline)
//   - tufts: instanced grass blades on lawns near a low camera, swaying in the wind, fading out by 30 m; where they
//     stand comes from a top-down mask of the city (grass on top = blades) rendered when the camera moves on
// Every pattern is in world (or model) metres: no tile repeat shows. Toon light bands and the ink pass stay as they are.
import * as THREE from "../vendor/three.module.js";
import { makeRng as rng } from "./materials.js";
import { WEED_COLOR, WEED_GROWTH } from "./city-overgrowth.js";

/** City Kit palette slot → paint kind (null = keep the flat colour). */
export function paintKindOf(slot) {
  if (slot === "grass") return "grass";
  if (slot === "soil") return "soil";
  if (slot === "sidewalk" || slot === "concrete" || slot === "stone") return "pave";
  if (/^leaf_|^blossom/.test(slot)) return /_dk$/.test(slot) ? "leafdk" : "leaf";
  return null;
}

// ---------- GLSL ----------
const NOISE = /* glsl */ `
float pHash(vec2 i) { i = mod(i, 1024.0); return fract(sin(dot(i, vec2(127.1, 311.7))) * 43758.5453); }
float pNoise(vec2 p) { vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
  return mix(mix(pHash(i), pHash(i + vec2(1.0, 0.0)), u.x), mix(pHash(i + vec2(0.0, 1.0)), pHash(i + vec2(1.0, 1.0)), u.x), u.y); }
float pFbm(vec2 p) { float s = 0.0, a = 0.5; for (int k = 0; k < 4; k++) { s += a * pNoise(p); p = p * 2.03 + vec2(17.1, 9.2); a *= 0.5; } return s / 0.9375; }
float pHash3(vec3 i) { i = mod(i, 512.0); return fract(sin(dot(i, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float pNoise3(vec3 p) { vec3 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
  float a = mix(mix(pHash3(i), pHash3(i + vec3(1, 0, 0)), u.x), mix(pHash3(i + vec3(0, 1, 0)), pHash3(i + vec3(1, 1, 0)), u.x), u.y);
  float b = mix(mix(pHash3(i + vec3(0, 0, 1)), pHash3(i + vec3(1, 0, 1)), u.x), mix(pHash3(i + vec3(0, 1, 1)), pHash3(i + vec3(1, 1, 1)), u.x), u.y);
  return mix(a, b, u.z); }
// F1 distance to the nearest cell point + that cell's hash
vec2 pVor(vec2 p) { vec2 i = floor(p), f = fract(p); float d = 8.0, h = 0.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(float(x), float(y)), o = vec2(pHash(i + g), pHash(i + g + 31.7));
    float e = length(g + o - f); if (e < d) { d = e; h = pHash(i + g + 7.3); } }
  return vec2(d, h); }
// a joint grid in metres: x = how much of a joint line this pixel is (anti-aliased, fades out when too fine to draw),
// yz = the slab id. size = slab size, bond = row offset (0.5 = running bond), w = joint width (m)
vec3 pJoints(vec2 m, vec2 size, float bond, float w) {
  float row = floor(m.y / size.y);
  vec2 u = vec2(m.x / size.x + bond * mod(row, 2.0), m.y / size.y);
  vec2 f = abs(fract(u) - 0.5) * size;                 // metres from the slab's middle
  float dj = min(size.x * 0.5 - f.x, size.y * 0.5 - f.y);
  float pw = max(fwidth(m.x), fwidth(m.y));            // metres per pixel
  float line = 1.0 - smoothstep(w * 0.5, w * 0.5 + pw, dj);
  return vec3(line * (1.0 - smoothstep(0.035, 0.11, pw)), floor(u)); }
`;

// grass: the colour at a world point (shared by the lawn and the tufts, so a blade's root is the lawn under it)
const GRASS_FN = /* glsl */ `
vec3 pGrass(vec2 p, float dist, vec3 lo, vec3 mid, vec3 hi, float decay) {
  float pat = pFbm(p * 0.021) * 0.72 + pNoise(p * 0.11 + 3.1) * 0.28;
  float t = smoothstep(0.30, 0.70, pat);
  vec3 c = t < 0.5 ? mix(lo, mid, t * 2.0) : mix(mid, hi, t * 2.0 - 1.0);
  // brush strokes: noise stretched along two fixed directions, blended by a slow mask (no rotation about the origin:
  // that would swirl far from it)
  vec2 qa = mat2(0.94, 0.34, -0.34, 0.94) * p, qb = mat2(0.42, -0.91, 0.91, 0.42) * p;
  float w = smoothstep(0.35, 0.65, pNoise(p * 0.045 + 23.0));
  float s1 = mix(pNoise(vec2(qa.x * 0.55, qa.y * 2.6)), pNoise(vec2(qb.x * 0.55, qb.y * 2.6) + 5.0), w);
  float s2 = mix(pNoise(vec2(qa.x * 1.6, qa.y * 9.0) + 9.0), pNoise(vec2(qb.x * 1.6, qb.y * 9.0) + 13.0), w);
  float near = 1.0 - smoothstep(14.0, 90.0, dist), mid2 = 1.0 - smoothstep(50.0, 380.0, dist);
  c *= 1.0 + (s1 - 0.5) * (0.12 + 0.24 * mid2) + (s2 - 0.5) * 0.16 * near;
  // little light flecks (sunlit blade tips) close up
  c += hi * smoothstep(0.78, 0.95, mix(pNoise(qa * vec2(2.5, 12.0) + 41.0), pNoise(qb * vec2(2.5, 12.0) + 43.0), w)) * 0.12 * near;
  if (decay > 0.001) {
    float dp = smoothstep(0.22, 0.78, pFbm(p * 0.045 + 13.7));
    vec3 dry = mix(vec3(0.34, 0.31, 0.17), vec3(0.46, 0.41, 0.22), dp);
    c = mix(c, dry * (0.85 + 0.3 * s1), decay * (0.48 + 0.38 * dp));
  }
  if (uRegrowth > 0.) {
    float meadow = smoothstep(.34,.63,.4*pat+.6*pNoise(p*.21+14.)+.16*(s1-.5));
    vec3 wild = mix(vec3(.32,.25,.087),vec3(.063,.132,.035),meadow);
    c = mix(c,wild*(.72+.49*s1+.1*s2),uRegrowth*.86);
  }
  // the painting is lighter and softer toward the horizon
  c = mix(c, hi * 1.06 + vec3(0.015, 0.02, 0.0), smoothstep(110.0, 950.0, dist) * 0.55 * (1.0 - decay * 0.45));
  return c;
}
`;

const FRAG = {
  grass: /* glsl */ `{
    float dist = length(vPntW - cameraPosition);
    vec3 c = pGrass(vPntW.xz, dist, uPLo, uPMid, uPHi, uPDecay);
    diffuseColor.rgb = mix(c * 0.82, c, smoothstep(0.35, 0.8, vPntN.y));   // the lawn's kerb side a little darker
  }`,
  soil: /* glsl */ `{
    vec2 l = pLoc();
    float dist = length(vPntW - cameraPosition), near = 1.0 - smoothstep(20.0, 140.0, dist);
    vec2 v = pVor(l * 3.2);
    float clod = 1.0 - smoothstep(0.05, 0.55, v.x);                         // lumps: light tops, dark gaps
    float fr = abs(fract(l.y / 0.34) - 0.5) * 2.0;                          // furrows along the bed's long side
    float ridge = 1.0 - smoothstep(0.15, 0.95, fr);
    float top = smoothstep(0.5, 0.85, vPntN.y);
    float tone = 0.80 + 0.10 * pFbm(vPntW.xz * 0.6) + (v.y - 0.5) * 0.08;
    tone += top * near * (0.16 * clod + 0.14 * ridge - 0.06);
    diffuseColor.rgb = uPMid * tone;
  }`,
  pave: /* glsl */ `{
    vec2 l = pLoc();
    float dist = length(vPntW - cameraPosition), near = 1.0 - smoothstep(25.0, 160.0, dist);
    float top = smoothstep(0.55, 0.85, vPntN.y);
    vec3 j = PAVE_JOINTS;
    float slab = pHash(j.yz + 5.0) - 0.5;
    float grain = pNoise(l * 9.0) * 0.6 + pNoise(l * 31.0) * 0.4;
    float stain = smoothstep(0.55, 0.85, pFbm(vPntW.xz * 0.18 + 7.0));
    float grime = uPDecay * smoothstep(0.35, 0.82, pFbm(vPntW.xz * 0.34 + 19.3));
    float crack = 0.0;
    if (uPDecay > 0.15 && near > 0.01) {
      vec2 cv = pVor(vPntW.xz * 0.9 + vec2(pNoise(vPntW.xz * 1.7) * 0.35));
      crack = (1.0 - smoothstep(0.0, 0.032, cv.x)) * step(0.62 - uPDecay * 0.25, cv.y) * near * top * uPDecay;
    }
    float tone = 1.0 + top * (slab * PAVE_SLAB - j.x * (PAVE_JOINT + uPDecay * 0.14)) + (grain - 0.5) * (0.12 + 0.08 * uPDecay) * near - stain * 0.05 - grime * 0.24 - crack * 0.35;
    vec3 baseCol = mix(PAVE_BASE, vec3(0.28, 0.27, 0.23), grime * 0.35);
    diffuseColor.rgb = baseCol * max(0.35, tone);
  }`,
  card: /* glsl */ `{
    // a leaf card (tree reference 2026-12-10): the crown's radial normal sets one smooth ramp over the whole tree —
    // blue-violet underside, the leaf green, a yellow-green sunlit top; the card texture (grey = shade) breaks it into leaves
    vec3 n = normalize(vPntN);
    float t = n.y * 0.5 + 0.5, sh = diffuseColor.r;
    vec3 c = t < 0.5 ? mix(uPLo, uPMid, smoothstep(0.08, 0.5, t)) : mix(uPMid, uPHi, smoothstep(0.58, 0.96, t));
    c *= mix(0.74, 1.12, sh) * (0.93 + 0.14 * pNoise3(vPntW * 0.8));
    if (uPDecay > 0.001) c = mix(c, vec3(dot(c, vec3(0.35, 0.45, 0.2))) * vec3(0.95, 0.86, 0.62), uPDecay * 0.24);
    diffuseColor.rgb = c;
  }`,
  leaf: /* glsl */ `{
    vec3 n = normalize(vPntN), V = normalize(cameraPosition - vPntW);
    float top = smoothstep(-0.45, 0.95, n.y);
    float cl = pNoise3(vPntW * 1.7), cl2 = pNoise3(vPntW * 4.3 + 11.0);
    float clump = smoothstep(0.38, 0.72, cl * 0.75 + cl2 * 0.25);            // leaf clusters: lit lumps, darker gaps
    vec3 c = mix(uPLo, uPMid, top * LEAF_TOP + (1.0 - LEAF_TOP) * 0.5);
    c = mix(c, uPHi, top * clump * 0.55 * LEAF_TOP);
    c *= 0.88 + 0.16 * clump;
    float fres = pow(1.0 - clamp(dot(n, V), 0.0, 1.0), 2.6);
    c += uPHi * fres * (0.18 + 0.30 * top) * LEAF_TOP;                       // rim light round the crown
    if (uPDecay > 0.001) c = mix(c, vec3(dot(c, vec3(0.35, 0.45, 0.2))) * vec3(0.95, 0.86, 0.62), uPDecay * 0.24);
    diffuseColor.rgb = c;
  }`,
};

function shadeSet(hex, kind) {   // lo / mid / hi tones of the slot colour (linear), per kind
  const base = new THREE.Color(hex), hsl = {}; base.getHSL(hsl);
  const at = (dh, ks, kl) => new THREE.Color().setHSL((hsl.h + dh + 1) % 1, Math.min(1, hsl.s * ks), Math.min(0.95, hsl.l * kl));
  if (kind === "grass") return { lo: at(0.045, 1.08, 0.60), mid: at(-0.01, 1.25, 1.02), hi: at(-0.055, 1.4, 1.3) };
  if (kind === "card" || kind === "core") {   // the tree reference: violet-blue shade, saturated leaf, yellow-green light
    const k = kind === "core" ? 0.72 : 1, lo = at(0.02, 0.9, 0.5 * k).lerp(new THREE.Color().setHSL(0.68, 0.38, hsl.l * 0.55 * k), 0.55);
    return { lo, mid: at(-0.01, 1.22, 1.0 * k), hi: at(-0.075, 1.3, Math.min(1.6, 0.84 / Math.max(0.05, hsl.l)) * k) };   // blossom: never white
  }
  if (kind === "leaf" || kind === "leafdk") return { lo: at(0.035, 1.05, 0.62), mid: at(-0.01, 1.18, 1.02), hi: at(-0.06, 1.35, 1.42) };
  return { lo: base.clone(), mid: base.clone(), hi: base.clone() };
}

/**
 * createPaint({ toonGrad }) → { kindOf, material(key, vc), decoratePave(mat, tileM), crownDisplace(pos), tufts…, update }
 * Materials are made per (colour, kind): key = "<hex>~p:<kind>[:w]" (":w" = no model axes on the mesh: world axes).
 */
export function createPaint({ toonGrad, decay = 0, growth = 0 }) {
  const shared = { uPTime: { value: 0 }, uPDecay: { value: decay }, uRegrowth: { value: growth } };
  const stats = { materials: 0, crownVerts: 0 };

  function hook(m, kind, { world = true, defines = {}, hex = null } = {}) {
    const S = shadeSet(hex || "#" + m.color.getHexString(), kind);
    const U = { uPLo: { value: S.lo }, uPMid: { value: S.mid }, uPHi: { value: S.hi } };
    const fragKind = kind === "leafdk" || kind === "core" ? "leaf" : kind;
    const def = { LEAF_TOP: kind === "leafdk" ? "0.35" : kind === "core" ? "0.5" : "1.0", ...defines };
    if (kind === "pave" && !def.PAVE_BASE) def.PAVE_BASE = "uPMid";
    if (kind === "pave") Object.assign(def, defines.PAVE_JOINTS ? {} : { PAVE_JOINTS: world ? "pJoints(l, vec2(3.0, 3.0), 0.0, 0.018)" : "pJoints(l, vec2(0.75, 0.5), 0.5, 0.012)", PAVE_SLAB: world ? "0.07" : "0.10", PAVE_JOINT: world ? "0.30" : "0.32" });
    m.userData.paintKind = kind;
    const prev = m.onBeforeCompile, prevKey = m.customProgramCacheKey?.bind(m);
    m.onBeforeCompile = (sh, r) => {
      prev?.call(m, sh, r);
      Object.assign(sh.uniforms, shared, U);
      const defs = Object.entries(def).map(([k, v]) => `#define ${k} ${v}`).join("\n");
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", `#include <common>\nvarying vec3 vPntW; varying vec3 vPntN;${world ? "" : "\nattribute vec2 paintLoc; varying vec2 vPntL;"}`)
        .replace("#include <project_vertex>", `#include <project_vertex>
          vPntW = (modelMatrix * vec4(transformed, 1.0)).xyz; vPntN = normalize(mat3(modelMatrix) * objectNormal);${world ? "" : " vPntL = paintLoc;"}`);
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", `#include <common>
          ${defs}
          varying vec3 vPntW; varying vec3 vPntN;${world ? "" : " varying vec2 vPntL;"}
          uniform vec3 uPLo, uPMid, uPHi; uniform float uPTime, uPDecay, uRegrowth;
          ${NOISE}${kind === "grass" ? GRASS_FN : ""}
          vec2 pLoc() { return ${world ? "vPntW.xz" : "vPntL"}; }`)
        .replace("#include <map_fragment>", `#include <map_fragment>\n${FRAG[fragKind]}`);
      if (kind === "card") sh.fragmentShader = sh.fragmentShader.replace("#include <normal_fragment_begin>", "#include <normal_fragment_begin>\n normal = normalize(vNormal);");   // both faces lit by the crown normal
    };
    m.customProgramCacheKey = () => `paint:${kind}:${world ? "w" : "l"}:${JSON.stringify(defines)}:${prevKey ? prevKey() : ""}`;
    m.needsUpdate = true; stats.materials++;
    return m;
  }

  /** A city material for a paint key "<hex>~p:<kind>[:w]". */
  function material(key, vc = false) {
    const [hex, rest] = key.split("~p:"), [kind, w] = rest.split(":");
    if (kind === "card") {   // leaf cards: the atlas as an alpha cut-out, white base (the ramp sets the colour)
      const m = new THREE.MeshToonMaterial({ color: "#ffffff", map: leafAtlas(), alphaTest: 0.5, side: THREE.DoubleSide, gradientMap: toonGrad });
      return hook(m, "card", { world: true, hex });
    }
    const m = new THREE.MeshToonMaterial({ color: hex, gradientMap: toonGrad, vertexColors: vc });
    return hook(m, kind, { world: w === "w" || vc, hex });
  }
  /** The street pavements (city-streets.js PAVE): joints along the street from the surface's own UV (tile metres). */
  function decoratePave(mat, tileM) {
    // the drawn texture (slabs 0.9 × 0.6 m, running bond, stains) stays under it; the shader deepens its joints and slab
    // tones on the same grid (canvas rows count from the top: + one row keeps the bond in phase) and adds stone grain
    hook(mat, "pave", { world: true, defines: { PAVE_JOINTS: `pJoints(vMapUv * ${tileM.toFixed(3)} + vec2(0.0, 0.6), vec2(0.9, 0.6), 0.5, 0.016)`, PAVE_SLAB: "0.12", PAVE_JOINT: "0.38", PAVE_BASE: "diffuseColor.rgb" } });
    return mat;
  }

  // ---------- crowns: lumpy edges (CPU, at build: the ink pass sees the same shape) ----------
  const h3 = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
  const n3 = (x, y, z) => {
    const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z), fx = x - ix, fy = y - iy, fz = z - iz;
    const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), w = fz * fz * (3 - 2 * fz), L = (a, b, t) => a + (b - a) * t;
    const c = (dx, dy, dz) => h3(ix + dx, iy + dy, iz + dz);
    return L(L(L(c(0, 0, 0), c(1, 0, 0), u), L(c(0, 1, 0), c(1, 1, 0), u), v), L(L(c(0, 0, 1), c(1, 0, 1), u), L(c(0, 1, 1), c(1, 1, 1), u), v), w);
  };
  /** Push crown vertices (world metres, in place) by a smooth 3-D noise field: a function of the position only (no cracks). */
  function crownDisplace(pos, amp = 0.2) {
    for (let i = 0; i < pos.length; i += 3) {
      const x = pos[i] * 1.6, y = pos[i + 1] * 1.6, z = pos[i + 2] * 1.6;
      pos[i] += (n3(x, y, z) - 0.5) * 2 * amp; pos[i + 1] += (n3(x + 19.1, y, z) - 0.5) * 1.4 * amp; pos[i + 2] += (n3(x, y, z + 31.7) - 0.5) * 2 * amp;
    }
    stats.crownVerts += pos.length / 3;
  }

  // ---------- leaf cards (crowns like the owner's tree reference, LOD 0 / 1) ----------
  let atlas = null, depthMat = null;
  function leafAtlas() {   // 2 × 2 leaf sprays, grey = shade (lighter tips), alpha = the leaves' jagged outline
    if (atlas) return atlas;
    const S = 512, c = document.createElement("canvas"); c.width = c.height = S; const g = c.getContext("2d"), rnd = rng(77);
    for (let v = 0; v < 4; v++) {
      const ox = (v % 2) * 256, oy = Math.floor(v / 2) * 256, n = 10 + Math.floor(rnd() * 5);
      for (let i = 0; i < n; i++) {
        const a = -Math.PI / 2 + (rnd() - 0.5) * 5.2, L = 52 + rnd() * 56, W = 15 + rnd() * 13;
        const bx = ox + 128 + (rnd() - 0.5) * 50, by = oy + 138 + (rnd() - 0.5) * 50, tx = bx + Math.cos(a) * L, ty = by + Math.sin(a) * L;
        const nx = -Math.sin(a), ny = Math.cos(a), mx = (bx + tx) / 2, my = (by + ty) / 2;
        const gr = g.createLinearGradient(bx, by, tx, ty), lo = 150 + rnd() * 50; gr.addColorStop(0, `rgb(${lo},${lo},${lo})`); gr.addColorStop(1, "rgb(255,255,255)");
        g.fillStyle = gr; g.beginPath(); g.moveTo(bx, by);
        g.quadraticCurveTo(mx + nx * W, my + ny * W, tx, ty); g.quadraticCurveTo(mx - nx * W, my - ny * W, bx, by); g.fill();
        g.strokeStyle = "rgba(90,90,90,0.55)"; g.lineWidth = 1.2; g.beginPath(); g.moveTo(bx, by); g.lineTo(mx * 0.4 + tx * 0.6, my * 0.4 + ty * 0.6); g.stroke();   // the midrib
      }
    }
    atlas = new THREE.CanvasTexture(c); atlas.anisotropy = 4; atlas.needsUpdate = true;
    return atlas;
  }
  /** The shadow pass for card meshes: the same cut-out (no square shadows). */
  function cardDepth() { return (depthMat ||= new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: leafAtlas(), alphaTest: 0.5 })); }
  /**
   * A model's leaf balls → { skip: Set(slots), items: [{ key, pos, nrm, uv }] } in model space, or null (no leaves).
   * Each roughly round leaf part keeps a smaller dark core and gets cards on its surface (none buried in another ball);
   * every card's normal is the radial one of the whole crown (an ellipsoid round all leaf parts) — one smooth ramp.
   * Long leaf parts (hedges) stay as they are.
   */
  function crownCards(r, lod, seed, col) {
    const P = [];
    for (const p of r.parts) {
      const k = paintKindOf(p.mat); if (!k || !k.startsWith("leaf") || !col[p.mat] || !p.tris.length) continue;
      const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
      for (const v of p.tris) for (let j = 0; j < 3; j++) { lo[j] = Math.min(lo[j], v[j]); hi[j] = Math.max(hi[j], v[j]); }
      const e = [0, 1, 2].map((j) => (hi[j] - lo[j]) / 2), cen = [0, 1, 2].map((j) => (hi[j] + lo[j]) / 2);
      if (Math.max(...e) / Math.max(0.05, Math.min(...e)) > 2.6 || Math.max(...e) > 6) continue;   // a hedge or a wall of leaves
      P.push({ p, e, c: cen, r: Math.cbrt(e[0] * e[1] * e[2]), hex: col[p.mat] });
    }
    if (!P.length) return null;
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    for (const q of P) for (let j = 0; j < 3; j++) { lo[j] = Math.min(lo[j], q.c[j] - q.e[j]); hi[j] = Math.max(hi[j], q.c[j] + q.e[j]); }
    const C = [0, 1, 2].map((j) => (hi[j] + lo[j]) / 2), E = [0, 1, 2].map((j) => Math.max(0.3, (hi[j] - lo[j]) / 2));
    const out = new Map(), bucket = (key, uv) => { if (!out.has(key)) out.set(key, { key, pos: [], nrm: [], uv: uv ? [] : null }); return out.get(key); };
    const R = rng(seed * 7919 + lod), skip = new Set(), norm3 = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };
    const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    for (const q of P) {
      skip.add(q.p.mat);
      const core = bucket(`${q.hex}~p:core`, false), sc = 0.7;
      if (q.r > 0.55 || lod) q.p.tris.forEach((v, i) => { core.pos.push(q.c[0] + (v[0] - q.c[0]) * sc, q.c[1] + (v[1] - q.c[1]) * sc, q.c[2] + (v[2] - q.c[2]) * sc); const n = q.p.nrm[i] || norm3([v[0] - q.c[0], v[1] - q.c[1], v[2] - q.c[2]]); core.nrm.push(n[0], n[1], n[2]); });
      const area = 4 * Math.PI * q.r * q.r, n = Math.max(5, Math.min(lod ? 18 : 90, Math.round(area * (lod ? 0.38 : 2.1))));
      const size = lod ? q.r * 1.2 + 0.55 : q.r * 0.8 + 0.48;
      const cards = bucket(`${q.hex}~p:card`, true);
      for (let k = 0; k < n; k++) {
        const z = R() * 2 - 1, ph = R() * Math.PI * 2, rr = Math.sqrt(1 - z * z), d = [rr * Math.cos(ph), z * 0.9 + 0.1, rr * Math.sin(ph)];   // a little more on top
        const out1 = 0.84 + R() * 0.3, at = [0, 1, 2].map((j) => q.c[j] + d[j] * q.e[j] * out1);
        if (P.some((o) => o !== q && Math.hypot((at[0] - o.c[0]) / o.e[0], (at[1] - o.c[1]) / o.e[1], (at[2] - o.c[2]) / o.e[2]) < 0.72)) continue;   // buried in another ball
        const N = norm3([(at[0] - C[0]) / (E[0] * E[0]), (at[1] - C[1]) / (E[1] * E[1]), (at[2] - C[2]) / (E[2] * E[2])]);
        const pn = norm3([N[0] + (R() - 0.5) * 0.9, N[1] + (R() - 0.5) * 0.9, N[2] + (R() - 0.5) * 0.9]);
        const ref = Math.abs(pn[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], t1 = norm3(cross(pn, ref)), t2 = cross(pn, t1);
        const roll = R() * Math.PI * 2, cr = Math.cos(roll), sr = Math.sin(roll), s2 = (size * (0.8 + R() * 0.45)) / 2;
        const u = t1.map((x, j) => (x * cr + t2[j] * sr) * s2), w = t1.map((x, j) => (-x * sr + t2[j] * cr) * s2);
        const v = Math.floor(R() * 4), u0 = (v % 2) * 0.5, v0 = Math.floor(v / 2) * 0.5;
        const Q = [[-1, -1, u0, v0], [1, -1, u0 + 0.5, v0], [1, 1, u0 + 0.5, v0 + 0.5], [-1, 1, u0, v0 + 0.5]];
        for (const i of [0, 1, 2, 0, 2, 3]) { const [a, b, uu, vv] = Q[i]; cards.pos.push(at[0] + u[0] * a + w[0] * b, at[1] + u[1] * a + w[1] * b, at[2] + u[2] * a + w[2] * b); cards.nrm.push(...N); cards.uv.push(uu, vv); }
        stats.cards = (stats.cards || 0) + 1;
      }
    }
    return { skip, items: [...out.values()].map((b) => ({ key: b.key, pos: new Float32Array(b.pos), nrm: new Float32Array(b.nrm), uv: b.uv ? new Float32Array(b.uv) : null })) };
  }

  return { kindOf: paintKindOf, material, decoratePave, crownDisplace, crownCards, cardDepth, shared, stats, NOISE, GRASS_FN, shadeSet };
}

/**
 * Grass tufts near the camera: an instanced field of blade clumps on a world-locked grid around the camera; each clump
 * looks its ground up in a top-down mask of the city (R = grass on top, G = its height). Hidden above `maxHeight` m.
 * @returns {{ mesh, update(camera, t, renderer, scene) }}
 */
export function createTufts({ root, paint, grassHex, radius = 26, spacing = 0.34, maskSize = 112, maskRes = 512, maxHeight = 22, noInk = [], toonGrad, weeds = 0, field = null, clear = [], paving = [] }) {
  const N = Math.ceil((radius * 2) / spacing), count = N * N;
  // one clump: 7 blades (one tapered triangle each — a sharp painted blade), base at y = 0, up to 1 m (scaled per clump)
  const pos = [], tip = [], side = [];
  for (let b = 0; b < 7; b++) {
    const a = (b / 7) * Math.PI * 2 + b * 0.9, r = 0.02 + (b % 3) * 0.03, cx = Math.cos(a) * r, cz = Math.sin(a) * r;
    const fa = a + 1.3 + (b % 2) * 0.8, wx = Math.cos(fa) * 0.045, wz = Math.sin(fa) * 0.045, h = 0.62 + ((b * 5) % 7) * 0.07;
    const lean = [Math.cos(a) * 0.28 * h, Math.sin(a) * 0.28 * h];
    for (const v of [[cx - wx, 0, cz - wz, 0], [cx + wx, 0, cz + wz, 0], [cx + lean[0], h, cz + lean[1], 1]]) { pos.push(v[0], v[1], v[2]); tip.push(v[3]); side.push(b / 7); }
  }
  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("aTip", new THREE.Float32BufferAttribute(tip, 1));
  geo.setAttribute("aBlade", new THREE.Float32BufferAttribute(side, 1));
  const cell = new Float32Array(count * 2);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { cell[(j * N + i) * 2] = i - N / 2; cell[(j * N + i) * 2 + 1] = j - N / 2; }
  geo.setAttribute("aCell", new THREE.InstancedBufferAttribute(cell, 2));
  geo.instanceCount = count;
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e7);

  // the mask: a float target, rendered from above (top surface wins)
  const ext = { float: true };
  const rt = new THREE.WebGLRenderTarget(maskRes, maskRes, { type: THREE.FloatType, format: THREE.RGBAFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true, generateMipmaps: false });
  const ortho = new THREE.OrthographicCamera(-maskSize / 2, maskSize / 2, maskSize / 2, -maskSize / 2, 1, 1200);
  ortho.up.set(0, 0, -1);
  const maskMat = (r, b = "0.0") => new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    vertexShader: "varying float vY; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vY = w.y; gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader: `varying float vY; void main() { gl_FragColor = vec4(${r}, vY, ${b}, 1.0); }`,
  });
  const MG = maskMat("1.0", "0.0"), MP = maskMat("0.0", "1.0"), MR = maskMat("0.0", "0.5"), MO = maskMat("0.0", "0.0");
  const S = paint.shadeSet(grassHex, "grass");
  const U = {
    uMask: { value: rt.texture }, uMaskO: { value: new THREE.Vector2() }, uMaskS: { value: maskSize }, uSnap: { value: new THREE.Vector2() },
    uCam: { value: new THREE.Vector3() }, uSp: { value: spacing }, uR: { value: radius }, uTime: paint.shared.uPTime,
    uPDecay: paint.shared.uPDecay, uRegrowth: paint.shared.uRegrowth, uWeeds: { value: weeds },
    ...(field ? { uWeedField: { value: field } } : {}),
    uPLo: { value: S.lo }, uPMid: { value: S.mid }, uPHi: { value: S.hi },
    uDownwashCount: { value: 0 },
    uDownwash: { value: [new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4()] },
  };
  const mat = new THREE.MeshToonMaterial({ color: "#ffffff", gradientMap: toonGrad, side: THREE.DoubleSide });
  mat.userData.paintKind = "tufts";
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", `#include <common>
        attribute float aTip, aBlade; attribute vec2 aCell;
        uniform sampler2D uMask; uniform vec2 uMaskO, uSnap; uniform float uMaskS, uSp, uR, uTime, uWeeds, uRegrowth; uniform vec3 uCam;
        ${field ? "uniform vec3 uWeedField;" : ""}
        uniform int uDownwashCount; uniform vec4 uDownwash[4];
        varying vec3 vPntW; varying float vPTip; varying float vPWeed;
        float tH(vec2 p) { p = mod(p, 1024.0); return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        vec4 tMask(vec2 xz) { vec2 uv = vec2((xz.x - uMaskO.x) / uMaskS, (uMaskO.y + uMaskS - xz.y) / uMaskS);
          if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) return vec4(0.0); return texture2D(uMask, uv); }`)
      .replace("#include <beginnormal_vertex>", "vec3 objectNormal = vec3(0.0, 1.0, 0.0);")
      .replace("#include <begin_vertex>", `
        vec2 gc = (floor(uSnap / uSp) + aCell) * uSp;                       // world-locked grid cell
        float h1 = tH(gc), h2 = tH(gc + 17.3), h3 = tH(gc + 41.9);
        vec2 xz = gc + (vec2(h1, h2) - 0.5) * uSp * 0.95;
        vec4 m = tMask(xz);
        float ok = m.r * tMask(xz + vec2(0.22, 0.0)).r * tMask(xz - vec2(0.22, 0.0)).r * tMask(xz + vec2(0.0, 0.22)).r * tMask(xz - vec2(0.0, 0.22)).r;
        float weedK = 0.0;
        if (uWeeds > 0.001 && ok < 0.5) {
          if (m.b > 0.75) {
            float minB = min(min(tMask(xz + vec2(0.42, 0.0)).b, tMask(xz - vec2(0.42, 0.0)).b), min(tMask(xz + vec2(0.0, 0.42)).b, tMask(xz - vec2(0.0, 0.42)).b));
            if (minB < 0.75) weedK = step(0.62 - 0.40 * uWeeds, h1) * (0.48 + 0.48 * h2);
          } else if (m.b > 0.25 && uWeeds > 0.25) {
            float minB = min(min(tMask(xz + vec2(0.36, 0.0)).b, tMask(xz - vec2(0.36, 0.0)).b), min(tMask(xz + vec2(0.0, 0.36)).b, tMask(xz - vec2(0.0, 0.36)).b));
            float edge = step(0.75, max(max(tMask(xz + vec2(0.46, 0.0)).b, tMask(xz - vec2(0.46, 0.0)).b), max(tMask(xz + vec2(0.0, 0.46)).b, tMask(xz - vec2(0.0, 0.46)).b)));
            float crackBand = smoothstep(0.72, 0.88, tH(floor(xz / 4.5) + 9.0)) * step(0.84 - 0.16 * uWeeds, tH(floor(xz / 0.9) + 3.0));
            if (minB > 0.25 && (edge > 0.5 || crackBand > 0.5)) weedK = step(0.55 - 0.35 * uWeeds, h2) * (edge > 0.5 ? 0.75 : 0.48);
          }
        }
        ${field ? WEED_GROWTH : "vPWeed = 0.0;"}
        float d = distance(vec3(xz.x, m.g, xz.y), uCam);
        float fade = 1.0 - smoothstep(uR * 0.55, uR, d);
        float patchy = smoothstep(0.25, 0.6, tH(floor(xz / 3.0) + 5.0) * 0.6 + h3 * 0.4);   // thicker and thinner patches
        float sc = max(ok * mix(0.6, 1.0, patchy), weedK) * fade * (0.20 + 0.16 * h3);
        sc *= 1. + uRegrowth*(ok*.95*patchy + min(1.,weedK)*.48);
        float a = h1 * 6.2832; mat2 R = mat2(cos(a), -sin(a), sin(a), cos(a));
        vec3 transformed = position; transformed.xz = R * transformed.xz;
        transformed *= sc;
        float gust = sin(uTime * 1.7 + xz.x * 0.35 + xz.y * 0.22) * 0.6 + sin(uTime * 3.1 + xz.x * 1.3 - xz.y * 0.7) * 0.25;
        transformed.xz += vec2(0.8, 0.45) * gust * 0.06 * aTip * aTip * (sc / 0.3);
        for (int dw_i = 0; dw_i < 4; dw_i++) {
          if (dw_i >= uDownwashCount) break;
          vec4 dw = uDownwash[dw_i];
          vec2 dvec = xz - dw.xy;
          float dlen = length(dvec);
          float fall = 1.0 - smoothstep(0.5, dw.z, dlen);
          if (fall > 0.001) {
            vec2 rdir = dlen > 0.05 ? (dvec / dlen) : vec2(cos(a), sin(a));
            float flutter = sin(uTime * 19.0 + dlen * 2.4 + a * 3.0) * 0.35 + sin(uTime * 31.0 - dlen * 4.1) * 0.2;
            float blow = dw.w * fall * (0.68 + 0.38 * flutter);
            transformed.xz += rdir * blow * (0.28 + 0.12 * sc) * aTip * aTip;
            transformed.y *= mix(1.0, 0.48, clamp(dw.w * fall, 0.0, 1.0) * aTip);
          }
        }
        transformed += vec3(xz.x, m.g + 0.005, xz.y);
        if (sc < 0.004) transformed = vec3(xz.x, -1000.0, xz.y);
        vPTip = aTip;`)
      .replace("#include <project_vertex>", "#include <project_vertex>\n vPntW = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", `#include <common>
        varying vec3 vPntW; varying float vPTip; varying float vPWeed; uniform vec3 uPLo, uPMid, uPHi; uniform float uPTime, uPDecay, uRegrowth;
        ${paint.NOISE}${paint.GRASS_FN}`)
      .replace("#include <normal_fragment_begin>", "#include <normal_fragment_begin>\n normal = normalize(vNormal);")   // both faces lit as the lawn (no flipped back face)
      .replace("#include <map_fragment>", `#include <map_fragment>
        { float dist = length(vPntW - cameraPosition);
          vec3 c = pGrass(vPntW.xz, dist, uPLo, uPMid, uPHi, uPDecay);
          ${field ? WEED_COLOR : ""}
          diffuseColor.rgb = c * mix(0.85, 1.04, smoothstep(0.0, 0.7, vPTip)) + uPHi * 0.18 * smoothstep(0.6, 1.0, vPTip); }`);
  };
  mat.customProgramCacheKey = () => field ? "paint:tufts:overgrowth" : "paint:tufts";
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "ground:tufts"; mesh.frustumCulled = false; mesh.castShadow = false; mesh.receiveShadow = true; mesh.renderOrder = 1;
  noInk.push(mesh);
  root.add(mesh);

  const clearMeshes = [];
  function maskPatch(geometry, x, z, width, depth, yaw = 0) {
    const cm = new THREE.Mesh(geometry, MO);
    cm.position.set(x, 0, z);
    cm.scale.set(width, 1, depth);
    cm.rotation.y = yaw;
    cm.visible = false;
    cm.userData.tuftClear = true;
    noInk.push(cm);
    root.add(cm);
    clearMeshes.push(cm);
  }
  if (Array.isArray(clear) && clear.length) {
    const cgGeo = new THREE.CircleGeometry(1, 20);
    cgGeo.rotateX(-Math.PI / 2);
    for (const [cx0, cz0, cr0] of clear) {
      if (!(cr0 > 0)) continue;
      maskPatch(cgGeo,cx0,cz0,cr0,cr0);
    }
  }
  if (paving.length) {
    const slab = new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2);
    for (const {center:[x,z], width, depth, yaw} of paving) maskPatch(slab,x,z,width,depth,yaw);
  }

  const st = { center: null, gy: null, version: -1, lastT: -1e9, renders: 0, ms: 0 };
  const tmp = new THREE.Vector3(), inv = new THREE.Matrix4();
  function renderMask(renderer, cx, cz, cy) {
    const t0 = performance.now();
    const x0 = cx - maskSize / 2, z0 = cz - maskSize / 2;
    U.uMaskO.value.set(x0, z0);
    ortho.position.set(cx, cy + 300, cz); ortho.lookAt(cx, cy, cz); ortho.near = 1; ortho.far = 900; ortho.updateProjectionMatrix();
    // the mask renders the root in its own space; swap materials: grass → 1, leaves and the tufts hidden, clear patches → 0
    const saved = [];
    root.traverse((o) => {
      if (!o.isMesh && !o.isInstancedMesh) return;
      if (o.userData?.tuftClear) {
        saved.push([o, o.material, o.visible]);
        o.visible = true;
        o.position.y = cy + 50;
        o.material = MO;
        return;
      }
      const k = o.material?.userData?.paintKind;
      saved.push([o, o.material, o.visible]);
      if (o === mesh || k === "leaf" || k === "leafdk" || k === "card" || k === "core") { o.visible = false; return; }
      o.material = k === "grass" ? MG : weeds > 0.001 ? ((k === "pave" || o.name === "ground:kerb") ? MP : (o.name === "ground:streets" ? MR : MO)) : MO;
    });
    // render in the root's local space (detach parent cityPivot so yaw/offset doesn't shift root into world space)
    const prevParent = root.parent;
    const P = root.position.clone(), Q = root.quaternion.clone(), Sc = root.scale.clone();
    root.parent = null;
    root.position.set(0, 0, 0); root.quaternion.identity(); root.scale.set(1, 1, 1); root.updateMatrixWorld(true);
    const prevRT = renderer.getRenderTarget(), prevAuto = renderer.autoClear, pc = new THREE.Color(); renderer.getClearColor(pc); const pa = renderer.getClearAlpha();
    const prevSh = renderer.shadowMap.autoUpdate, prevNeed = renderer.shadowMap.needsUpdate; renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = false;
    renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 0); renderer.autoClear = true; renderer.clear(true, true, true);
    renderer.render(root, ortho);
    renderer.setRenderTarget(prevRT); renderer.setClearColor(pc, pa); renderer.autoClear = prevAuto; renderer.shadowMap.autoUpdate = prevSh; renderer.shadowMap.needsUpdate = prevNeed;
    for (const [o, m, v] of saved) { o.material = m; o.visible = v; }
    root.parent = prevParent;
    root.position.copy(P); root.quaternion.copy(Q); root.scale.copy(Sc); root.updateMatrixWorld(true);
    st.renders++; st.ms = +(performance.now() - t0).toFixed(1);
  }
  /** Call once per frame, before the scene render (it may render the mask with the renderer). */
  function update(camera, t, renderer, groundY, { everyFrame = false, version = null } = {}) {   // everyFrame: a render (any frame on its own, seekable)
    paint.shared.uPTime.value = t;
    root.updateMatrixWorld();
    inv.copy(root.matrixWorld).invert();
    tmp.copy(camera.position).applyMatrix4(inv);
    const gy = groundY ? groundY(tmp.x, tmp.z) : 0;
    const low = tmp.y - gy < maxHeight;
    mesh.visible = low;
    if (!low) return;
    U.uCam.value.copy(tmp); U.uSnap.value.set(tmp.x, tmp.z);
    const cx = Math.round(tmp.x / 8) * 8, cz = Math.round(tmp.z / 8) * 8;
    const c = st.center, far = !c || Math.max(Math.abs(tmp.x - c[0]), Math.abs(tmp.z - c[1])) > maskSize / 2 - radius - 4;
    // When `version` is tracked (city tile visibility/LOD), the ortho mask is identical for equal (cx, cz, gy, version),
    // so seeking across frames does not need to re-render the entire city root every frame.
    const moved = !c || c[0] !== cx || c[1] !== cz || st.gy == null || Math.abs(gy - st.gy) > 0.02 || st.version !== version;
    const need = version != null ? moved : (far || everyFrame || Math.abs(t - st.lastT) > 4);
    if (need) {
      renderMask(renderer, cx, cz, gy);
      st.center = [cx, cz]; st.gy = gy; st.lastT = t; st.version = version;
    }
  }
  function setDownwash(list = []) {
    const n = Math.min(4, list?.length || 0);
    U.uDownwashCount.value = n;
    for (let i = 0; i < 4; i++) {
      const d = list?.[i];
      if (d && i < n) U.uDownwash.value[i].set(d.x, d.z, Math.max(1, d.radius || 10), d.strength || 0);
      else U.uDownwash.value[i].set(0, 0, 1, 0);
    }
  }
  return { mesh, update, setDownwash, stats: st, count, dispose: () => {
    for (const geometry of new Set(clearMeshes.map(cm=>cm.geometry))) geometry.dispose();
    rt.dispose(); geo.dispose(); mat.dispose(); MG.dispose(); MP.dispose(); MR.dispose(); MO.dispose();
  }, ext };
}
