/**
 * Water look (W6, owner 2026-12-09: "the water is too flat, many things don't read"): a toon material for the sea,
 * rivers and lakes that keeps the channel's flat-colour style but tells the eye what the water is doing:
 *   - depth: shallow water near a shore is lighter and greener, deep water darker (per-vertex `aDepth`, metres)
 *   - shore foam: a broken white line where the water meets a natural shore or a river bank (`aFoam` = 1 where a
 *     shore may foam: quays get their own foam strip from city-ground, so the sea grid sets 0 there)
 *   - wave streaks: thin light dashes across the wind (sea, lakes) or along the flow (rivers, `aFlow` = direction)
 *   - a lighter sheen toward the horizon (grazing view: the sky in the water), so far water and the horizon read
 * Seekable: `uTime` (seconds) moves the streaks; the H3 director sets it from the timeline (city.setTime), never the
 * wall clock. Geometry must carry aDepth / aFoam / aFlow (waterAttrs fills defaults).
 */
import * as THREE from "../vendor/three.module.js";

const NOISE = /* glsl */ `
  float wHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float wNoise(vec2 p) {
    vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(wHash(i), wHash(i + vec2(1.0, 0.0)), u.x), mix(wHash(i + vec2(0.0, 1.0)), wHash(i + vec2(1.0, 1.0)), u.x), u.y);
  }`;

/**
 * @param {object} o
 * @param {string} o.color     the palette's water colour (the mid tone)
 * @param {THREE.Texture} [o.toonGrad]
 * @param {string} [o.sky]     the haze / sky colour the far water turns toward
 * @param {number} [o.deepAt]  metres of depth at which the water is fully "deep" (sea 7, river 4)
 * @param {number[]} [o.wind]  [x, z] wind direction for sea / lake streaks
 * @param {object} [o.reflect] a water-reflect.js reflector: this water mirrors the city / land / sky (near water only)
 */
export function waterMaterial({ color, toonGrad = null, sky = "#cddde4", deepAt = 7, wind = [0.8, 0.6], streaks = 1, reflect = null }) {
  const base = new THREE.Color(color);
  const deep = base.clone().multiplyScalar(0.72);
  const shallow = base.clone().lerp(new THREE.Color("#a9d4cf"), 0.5);
  const m = new THREE.MeshToonMaterial({ color: base, gradientMap: toonGrad });
  const U = {
    uDeep: { value: deep }, uShallow: { value: shallow }, uFoam: { value: new THREE.Color("#f3f6f4") }, uSky: { value: new THREE.Color(sky) },
    uDeepAt: { value: deepAt }, uTime: { value: 0 }, uWind: { value: new THREE.Vector2(...wind).normalize() }, uStreaks: { value: streaks },
  };
  if (reflect) Object.assign(U, reflect.uniforms);
  m.userData.uniforms = U;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    if (reflect) sh.defines = { ...(sh.defines || {}), SBP_REFLECT: 1 };
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", `#include <common>
        attribute float aDepth; attribute float aFoam; attribute vec2 aFlow;
        varying float vDepth; varying float vFoamK; varying vec2 vFlow; varying vec3 vWPos;`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>
        vDepth = aDepth; vFoamK = aFoam; vFlow = aFlow; vWPos = (modelMatrix * vec4(position, 1.0)).xyz;`);
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", `#include <common>
        uniform vec3 uDeep; uniform vec3 uShallow; uniform vec3 uFoam; uniform vec3 uSky;
        uniform float uDeepAt; uniform float uTime; uniform vec2 uWind; uniform float uStreaks;
        #ifdef SBP_REFLECT
          uniform sampler2D uRefl; uniform mat4 uReflMat; uniform float uReflOn; uniform vec2 uReflPx; uniform float uReflAmt; uniform float uReflY;
        #endif
        varying float vDepth; varying float vFoamK; varying vec2 vFlow; varying vec3 vWPos;
        ${NOISE}`)
      .replace("#include <color_fragment>", `#include <color_fragment>
        float dep = max(vDepth, 0.0);
        vec3 wc = mix(uShallow, uDeep, smoothstep(0.4, uDeepAt, dep));
        // wave streaks: across the wind, or along a river's flow (drifting downstream with uTime)
        bool flows = dot(vFlow, vFlow) > 0.0001;
        vec2 dir = flows ? normalize(vFlow) : uWind;
        vec2 q = vec2(dot(vWPos.xz, dir), dot(vWPos.xz, vec2(-dir.y, dir.x)));
        float drift = uTime * (flows ? 1.2 : 0.35);
        float n1 = wNoise(vec2((q.x - drift) * 0.018, q.y * 0.05));
        // short straight dashes, not wiggles: a gently bent band, cut into dashes along its length
        float band = flows ? sin(q.y * 0.45 + n1 * 2.2) : sin(q.x * 0.22 + n1 * 2.5 + uTime * 0.6);
        float dash = smoothstep(0.55, 0.7, wNoise(flows ? vec2((q.x - drift) * 0.09, q.y * 0.45) : vec2(q.x * 0.22, q.y * 0.08)));
        float patchy = smoothstep(0.4, 0.75, wNoise(vec2((q.x - drift) * 0.006, q.y * 0.02) + 11.0));
        float streak = smoothstep(0.965, 0.995, band) * dash * patchy * uStreaks;
        wc = mix(wc, uFoam, streak * 0.24);
        // shore foam: a broken white band where the water is very shallow and the shore may foam
        float jag = wNoise(vWPos.xz * 0.22 + vec2(uTime * 0.15, 0.0));
        float foam = smoothstep(0.45, 0.65, vFoamK) * (1.0 - smoothstep(0.18, 0.55, dep + 0.35 * (jag - 0.5)));
        wc = mix(wc, uFoam, foam * 0.92);
        diffuseColor.rgb = wc;`)
      .replace("#include <opaque_fragment>", `
        // the sky in the water at a grazing view: far water and the horizon lighten
        float fres = pow(1.0 - clamp(abs(dot(normal, normalize(vViewPosition))), 0.0, 1.0), 3.5);
        // in the land's shadow (terrain-shade.js: a valley lake at dusk) the sheen and the reflection dim with the sun
        float wLit = 1.0;
        #ifdef TS_SHADE
          wLit = mix(1.0, mix(0.45, 1.0, tsSun), uTsOn);
        #endif
        float sheen = 0.75;
        #ifdef SBP_REFLECT
          // the reflection (water-reflect.js): wobbled by the waves (less far off), smeared up and down — a lamp or a lit
          // window at night becomes a vertical streak — and mixed in softly, more at a grazing view, never over foam
          if (uReflOn > 0.5) {
            // water above / below the mirrored level (a river falls ~7 m across a city): its mirror world sits 2Δ higher
            vec4 rc = uReflMat * vec4(vWPos - vec3(0.0, 2.0 * (vWPos.y - uReflY), 0.0), 1.0);
            vec2 ruv = rc.xy / rc.w;
            float rD = length(vViewPosition), rNear = 1.0 - smoothstep(150.0, 2500.0, rD);
            ruv.x += (wNoise(vWPos.xz * 0.11 + vec2(uTime * 0.5, 0.0)) - 0.5) * 0.008 * rNear;
            ruv.y += (wNoise(vWPos.xz * 0.05 + vec2(0.0, uTime * 0.3) + 5.0) - 0.5) * 0.006 * rNear;
            vec3 rs = vec3(0.0); float rw = 0.0;
            for (int k = -4; k <= 4; k++) {
              float w = 1.0 - abs(float(k)) / 5.0;
              rs += texture2D(uRefl, clamp(ruv + vec2(0.0, float(k) * uReflPx.y * 2.2), uReflPx, 1.0 - uReflPx)).rgb * w; rw += w;
            }
            rs /= rw;
            float rk = (0.28 + 0.32 * fres) * (1.0 - foam) * (1.0 - 0.6 * streak) * uReflAmt * wLit;
            outgoingLight = mix(outgoingLight, rs, rk);
            sheen = 0.35;   // the sky is in the reflection now: only a little sheen on top
          }
        #endif
        outgoingLight = mix(outgoingLight, uSky, fres * sheen * (1.0 - foam) * wLit);
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `sbp-water-v2${reflect ? "r" : ""}`;
  return m;
}

/** Fill a water geometry's attributes: depth (m), foam (0 / 1), flow ([x, z] per vertex) — arrays, or constants. */
export function waterAttrs(geo, { depth = 20, foam = 0, flow = null } = {}) {
  const n = geo.attributes.position.count;
  const arr = (v, k) => (Array.isArray(v) || ArrayBuffer.isView(v) ? Float32Array.from(v) : new Float32Array(n * k).fill(v));
  geo.setAttribute("aDepth", new THREE.Float32BufferAttribute(arr(depth, 1), 1));
  geo.setAttribute("aFoam", new THREE.Float32BufferAttribute(arr(foam, 1), 1));
  geo.setAttribute("aFlow", new THREE.Float32BufferAttribute(flow ? arr(flow, 2) : new Float32Array(n * 2), 2));
  return geo;
}

/** Set every water material's clock (seconds of the timeline). */
export function setWaterTime(mats, t) { for (const m of mats) if (m.userData.uniforms) m.userData.uniforms.uTime.value = t; }
