import * as THREE from "../vendor/three.module.js";
import { crowdInstHide, crowdInstDraw } from "./crowd-registry.js";

/**
 * Hero highlight (opt-in: world.json `"hero": { "actor": "you", … }`): makes one figure read first among
 * the extras and the dead, the H3 answer to the H2 rig's `halo` stroke. Screen-space, drawn over the
 * finished frame of either composer (toon + ink or cine), so no rig or material is touched.
 *
 *   hero.actor   "you"                                    the cast id to lift
 *   hero.line    { color: "#fff1d0", width: 3, strength: 0.95 }  light outline round the VISIBLE silhouette
 *   hero.glow    { width: 13, strength: 0.28 }            soft falloff outside the line (same colour)
 *                `"hero": { "actor": "you" }` alone = line + glow at these values (the owner's pick, 2026-12-09);
 *                `line: false` / `glow: false` switch one off; rim, pool and focus stay off unless given
 *   hero.rim     { color: "#ffe2b0", width: 5, strength: 0.6, dir: [0.6, 0.8] }
 *                                                         back-light edge INSIDE the silhouette, on the side
 *                                                         that faces `dir` (screen x right, y up)
 *   hero.pool    { radius: 0.28, strength: 0.35 }         the frame falls off in brightness away from the hero
 *                                                         (radius = fraction of the frame height)
 *   hero.focus   true                                     cine look: depth of field focuses on the hero's head
 *   hero.auto    true (default)                           line / glow / rim fade as the hero fills the frame
 *                                                         (full ≤ 35 % of the frame height, 30 % at ≥ 75 %)
 *
 *   hero.cover   0.3                                      metres: the line and the glow sit at the hero's own depth —
 *                                                         anything more than this nearer the camera covers them
 *                                                         (a person walking in front is never outlined)
 *
 * Deterministic: a pure function of the frame (one occlusion-tested mask of the hero + the frame's depth, one overlay quad).
 */
const HERO_LAYER = 7;

const displayColor = (hex) => new THREE.Color().setStyle(hex).convertLinearToSRGB();

export function createHeroHighlight(renderer, scene, camera, fig, spec = {}, exclude = []) {
  const W = 1920;
  const H = 1080;
  // owner 2026-12-09: the default highlight = colour (cast data) + line + glow; `line: false` / `glow: false` switch one off
  const line = spec.line === false ? null : { color: "#fff1d0", width: 3, strength: 0.95, ...(spec.line || {}) };
  const glow = spec.glow === false ? null : { width: 13, strength: 0.28, ...(spec.glow || {}) };
  const rim = spec.rim || null;
  const pool = spec.pool || null;

  const maskRT = new THREE.WebGLRenderTarget(W, H, { samples: 4, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: true });
  // the frame's depth: where the hero is visible it is the hero's own depth, everywhere else what stands there
  maskRT.depthTexture = new THREE.DepthTexture(W, H);
  maskRT.depthTexture.minFilter = maskRT.depthTexture.magFilter = THREE.NearestFilter;
  const black = new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.DoubleSide, fog: false });
  const white = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, fog: false });

  const rimDir = new THREE.Vector2(...(rim?.dir || [0.6, 0.8])).normalize();
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      tMask: { value: maskRT.texture },
      tDepth: { value: maskRT.depthTexture },
      uNear: { value: camera.near },
      uFar: { value: camera.far },
      uCover: { value: spec.cover ?? 0.3 },
      uRes: { value: new THREE.Vector2(W, H) },
      uLineColor: { value: displayColor(line?.color || glow?.color || "#fff1d0") },
      uLineW: { value: line?.width ?? 3 },
      uLineK: { value: 0 },
      uGlowW: { value: glow?.width ?? 14 },
      uGlowK: { value: 0 },
      uRimColor: { value: displayColor(rim?.color || "#ffe2b0") },
      uRimW: { value: rim?.width ?? 5 },
      uRimK: { value: 0 },
      uRimDir: { value: rimDir },
      uPoolC: { value: new THREE.Vector2(0.5, 0.5) },
      uPoolR: { value: pool?.radius ?? 0.28 },
      uPoolK: { value: pool ? pool.strength ?? 0.35 : 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D tMask;
      uniform sampler2D tDepth;
      uniform float uNear;
      uniform float uFar;
      uniform float uCover;
      uniform vec2 uRes;
      uniform vec3 uLineColor;
      uniform float uLineW;
      uniform float uLineK;
      uniform float uGlowW;
      uniform float uGlowK;
      uniform vec3 uRimColor;
      uniform float uRimW;
      uniform float uRimK;
      uniform vec2 uRimDir;
      uniform vec2 uPoolC;
      uniform float uPoolR;
      uniform float uPoolK;
      varying vec2 vUv;

      float m(vec2 uv) { return texture2D(tMask, uv).r; }
      // distance from the camera in metres
      float lin(vec2 uv) { return uNear * uFar / (uFar - texture2D(tDepth, uv).x * (uFar - uNear)); }
      // An edge pixel holds part hero, part neighbour, and its one depth value belongs to either of them. So the hero side
      // reads the FARTHEST depth around a pixel (the hero behind somebody, never that somebody) and the receiving side the
      // NEAREST (whoever stands in front there): without this a thin grey ghost of the line runs along everyone who covers the hero.
      float linFar(vec2 uv) {
        vec2 px = 1.0 / uRes;
        return max(lin(uv), max(max(lin(uv + vec2(px.x, 0.0)), lin(uv - vec2(px.x, 0.0))), max(lin(uv + vec2(0.0, px.y)), lin(uv - vec2(0.0, px.y)))));
      }
      float linNear(vec2 uv) {
        vec2 px = 1.0 / uRes;
        return min(lin(uv), min(min(lin(uv + vec2(px.x, 0.0)), lin(uv - vec2(px.x, 0.0))), min(lin(uv + vec2(0.0, px.y)), lin(uv - vec2(0.0, px.y)))));
      }
      // a hero pixel seen from a place whose own depth is zp: it counts only when that place is not in front of the hero
      float seen(vec2 uv, float zp) {
        float a = m(uv);
        if (a < 0.004) return 0.0;
        return a * step(linFar(uv) - uCover, zp);
      }

      void main() {
        float own = m(vUv);
        float zp = linNear(vUv);
        float mx = 0.0;
        float acc = 0.0;
        for (int i = 0; i < 16; i++) {
          float a = float(i) * 0.3926991;
          vec2 d = vec2(cos(a), sin(a)) / uRes;
          mx = max(mx, max(seen(vUv + d * uLineW, zp), seen(vUv + d * uLineW * 0.5, zp)));
          acc += seen(vUv + d * uGlowW, zp) + seen(vUv + d * uGlowW * 0.55, zp);
        }
        float lineA = clamp(mx - own, 0.0, 1.0) * uLineK;
        float glowA = clamp(acc / 32.0 * 1.6, 0.0, 1.0) * (1.0 - own) * uGlowK;
        float over = clamp(max(lineA, glowA), 0.0, 1.0);

        // back-light: hero pixels from which a short step towards the light leaves the silhouette
        vec2 rd = uRimDir / uRes;
        float out1 = 1.0 - m(vUv + rd * uRimW);
        float out2 = 1.0 - m(vUv + rd * uRimW * 0.5);
        float rimA = own * (out1 * 0.6 + out2 * 0.4) * uRimK;

        // pool of light: the frame falls off away from the hero, the hero itself never dims
        float dist = length((vUv - uPoolC) * vec2(uRes.x / uRes.y, 1.0));
        float dim = 1.0 - uPoolK * smoothstep(uPoolR, uPoolR * 2.6, dist);
        dim = mix(dim, 1.0, own);

        // blended as  frame * a + rgb
        gl_FragColor = vec4(uLineColor * over + uRimColor * rimA, (1.0 - over) * dim);
      }
    `,
    depthTest: false,
    depthWrite: false,
    transparent: true,
    blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.SrcAlphaFactor,
    blendSrcAlpha: THREE.ZeroFactor,
    blendDstAlpha: THREE.OneFactor,
  });

  const postScene = new THREE.Scene();
  const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
  quad.frustumCulled = false;
  postScene.add(quad);

  const _p = new THREE.Vector3();
  const _h = new THREE.Vector3();
  const _s = new THREE.Vector3();
  const centre = fig.pelvis || fig.root;

  function tagHero() {
    fig.root.traverse((o) => {
      if (o.isMesh) o.layers.enable(HERO_LAYER);
    });
    // the blob shadow on the floor is not the hero
    fig.shadow?.traverse?.((o) => o.layers.disable(HERO_LAYER));
  }

  /** hero height as a fraction of the frame height (from distance, so a lying hero still counts) */
  function frameFraction() {
    centre.getWorldPosition(_p);
    fig.root.getWorldScale(_s);
    const worldH = 1.834 * _s.y;
    const dist = Math.max(0.1, camera.position.distanceTo(_p));
    return worldH / (2 * dist * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2));
  }

  function render() {
    tagHero();

    const prevVis = exclude.map((o) => o.visible);
    exclude.forEach((o) => (o.visible = false));
    const prevBg = scene.background;
    const prevOverride = scene.overrideMaterial;
    const prevShadowAuto = renderer.shadowMap.autoUpdate;
    const prevAutoClear = renderer.autoClear;
    const prevMask = camera.layers.mask;

    scene.background = null;
    renderer.shadowMap.autoUpdate = false;
    renderer.setRenderTarget(maskRT);
    renderer.autoClear = true;
    scene.overrideMaterial = black; // everything: black + depth
    const crowdInst = crowdInstHide();
    renderer.render(scene, camera);
    crowdInstDraw(renderer, camera, black, crowdInst);   // instanced crowd figures skinned, not in their rest pose
    renderer.autoClear = false;
    camera.layers.set(HERO_LAYER); // the hero alone, white where it wins the depth test
    scene.overrideMaterial = white;
    renderer.render(scene, camera);

    camera.layers.mask = prevMask;
    scene.overrideMaterial = prevOverride;
    scene.background = prevBg;
    renderer.shadowMap.autoUpdate = prevShadowAuto;
    exclude.forEach((o, i) => (o.visible = prevVis[i]));

    mat.uniforms.uNear.value = camera.near;
    mat.uniforms.uFar.value = camera.far;
    const frac = frameFraction();
    const t = THREE.MathUtils.smoothstep(frac, 0.35, 0.75);
    const k = spec.auto === false ? 1 : THREE.MathUtils.lerp(1, 0.3, t);
    mat.uniforms.uLineK.value = (line ? line.strength : 0) * k;
    mat.uniforms.uGlowK.value = (glow ? glow.strength : 0) * k;
    mat.uniforms.uRimK.value = (rim?.strength ?? (rim ? 0.6 : 0)) * (spec.auto === false ? 1 : THREE.MathUtils.lerp(1, 0.6, t));
    _p.project(camera);
    mat.uniforms.uPoolC.value.set(_p.x * 0.5 + 0.5, _p.y * 0.5 + 0.5);

    renderer.setRenderTarget(null);
    renderer.render(postScene, postCam);
    renderer.autoClear = prevAutoClear;
  }

  return {
    render,
    /** world point the cine depth of field focuses on (hero.focus) */
    focusPoint() {
      return (fig.head || centre).getWorldPosition(_h);
    },
    dispose() {
      maskRT.dispose();
      black.dispose();
      white.dispose();
      mat.dispose();
      quad.geometry.dispose();
    },
  };
}
