import * as THREE from "../vendor/three.module.js";
import { aerialComposite } from "./city-atmosphere.js";
import { crowdInstHide, crowdInstDraw } from "./crowd-registry.js";
import { createFilmLighting, filmFunctions, filmUniforms, updateFilmSky } from "./film-composite.js";

/**
 * Create the standard H3 1080p WebGLRenderer with soft PCF shadows.
 */
export function createH3Renderer(canvas) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    preserveDrawingBuffer: true,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(1);
  renderer.setSize(1920, 1080, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  return renderer;
}

/**
 * Two-pass graphic-novel Outline Composer (zero grain):
 *  1) Renders full-color lit scene into an MSAA HalfFloat render target.
 *  2) Renders view-space Normal + Depth buffer (excluding non-solid FX) for Sobel edge detection.
 *  3) Composites smooth antialiased charcoal ink outlines + soft vignette.
 */
export function createOutlineComposer(renderer, scene, camera, { excludeFromOutline = [], inkStrength = 1, film = null, doorOpening, aerial = false } = {}) {
  const width = 1920;
  const height = 1080;

  const colorRT = new THREE.WebGLRenderTarget(width, height, {
    type: THREE.HalfFloatType,
    samples: 4,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
  });

  const depthTex = new THREE.DepthTexture(width, height);
  depthTex.type = THREE.UnsignedIntType;
  depthTex.minFilter = THREE.NearestFilter;
  depthTex.magFilter = THREE.NearestFilter;

  const normalDepthRT = new THREE.WebGLRenderTarget(width, height, {
    minFilter: THREE.NearestFilter,
    magFilter: THREE.NearestFilter,
    depthBuffer: true,
    depthTexture: depthTex,
  });

  const normalMat = new THREE.MeshNormalMaterial();
  // ink masks (W6 2026-12-09): an excluded object with userData.inkMask still hides what lies behind it from the ink (it
  // writes its depth) but draws no normal-pass shading: inkMask = true (water) writes MASK_SEA, "land" (the horizon
  // rings) MASK_LAND. The composer then draws no line where only sky / water / far land meet, except far land against
  // the sky or against itself (mountain silhouettes and ridges) — no band along the sea horizon, no stepped far coast.
  // Real normals always have blue >= 0.5 (faces toward the camera), so these two codes never clash with a solid.
  const INK_MASK_LAYER = 31;
  const maskMat = new THREE.ShaderMaterial({
    uniforms: { uClear: { value: new THREE.Color(0, 0, 0) } },
    vertexShader: /* glsl */ "void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: "uniform vec3 uClear; void main() { gl_FragColor = vec4(uClear, 1.0); }",
  });
  const postScene = new THREE.Scene();
  const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const lighting = createFilmLighting(scene, camera, film, doorOpening);
  const compositeMat = new THREE.ShaderMaterial({
    uniforms: {
      tColor: { value: colorRT.texture },
      ...filmUniforms(film),
      ...lighting?.uniforms,
      tNormal: { value: normalDepthRT.texture },
      tDepth: { value: depthTex },
      uResolution: { value: new THREE.Vector2(width, height) },
      uNear: { value: camera.near },
      uFar: { value: camera.far },
      uInkColor: { value: new THREE.Color(0x11171a) },
      uInkStrength: { value: inkStrength },
      uFogNear: { value: 1e6 }, uFogFar: { value: 2e6 },   // sky.js: the ink fades into the fog like the colours do
      uClearN: { value: new THREE.Color(0, 0, 0) },          // the normal pass's clear colour (the sky)
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D tColor;
      uniform sampler2D tNormal;
      uniform sampler2D tDepth;
      uniform vec2 uResolution;
      uniform float uNear;
      uniform float uFar;
      uniform vec3 uInkColor;
      uniform float uInkStrength;
      uniform float uFogNear;
      uniform float uFogFar;
      uniform vec3 uClearN;
      varying vec2 vUv;

      float readDist(vec2 uv) {
        float z = texture2D(tDepth, uv).x;
        float clipZ = z * 2.0 - 1.0;
        return (2.0 * uNear * uFar) / max(0.0001, (uFar + uNear - clipZ * (uFar - uNear)));
      }

      ${film ? filmFunctions : ""}
      ${lighting?.glsl ?? ""}
      void main() {
        vec4 baseCol = texture2D(tColor, vUv);

        float centerDist = readDist(vUv);
        float radius = mix(1.35, 0.72, clamp((centerDist - 2.5) / 14.0, 0.0, 1.0));
        vec2 texel = radius / uResolution;

        float dTL = log(readDist(vUv + vec2(-texel.x,  texel.y)));
        float dTC = log(readDist(vUv + vec2( 0.0,      texel.y)));
        float dTR = log(readDist(vUv + vec2( texel.x,  texel.y)));
        float dML = log(readDist(vUv + vec2(-texel.x,  0.0)));
        float dMR = log(readDist(vUv + vec2( texel.x,  0.0)));
        float dBL = log(readDist(vUv + vec2(-texel.x, -texel.y)));
        float dBC = log(readDist(vUv + vec2( 0.0,     -texel.y)));
        float dBR = log(readDist(vUv + vec2( texel.x, -texel.y)));

        float gxD = -dTL - 2.0 * dML - dBL + dTR + 2.0 * dMR + dBR;
        float gyD = -dBL - 2.0 * dBC - dBR + dTL + 2.0 * dTC + dTR;
        float edgeDepth = sqrt(gxD * gxD + gyD * gyD);

        vec3 nTL = texture2D(tNormal, vUv + vec2(-texel.x,  texel.y)).rgb;
        vec3 nTC = texture2D(tNormal, vUv + vec2( 0.0,      texel.y)).rgb;
        vec3 nTR = texture2D(tNormal, vUv + vec2( texel.x,  texel.y)).rgb;
        vec3 nML = texture2D(tNormal, vUv + vec2(-texel.x,  0.0)).rgb;
        vec3 nMR = texture2D(tNormal, vUv + vec2( texel.x,  0.0)).rgb;
        vec3 nBL = texture2D(tNormal, vUv + vec2(-texel.x, -texel.y)).rgb;
        vec3 nBC = texture2D(tNormal, vUv + vec2( 0.0,     -texel.y)).rgb;
        vec3 nBR = texture2D(tNormal, vUv + vec2( texel.x, -texel.y)).rgb;

        vec3 gxN = -nTL - 2.0 * nML - nBL + nTR + 2.0 * nMR + nBR;
        vec3 gyN = -nBL - 2.0 * nBC - nBR + nTL + 2.0 * nTC + nTR;
        float edgeNormal = sqrt(dot(gxN, gxN) + dot(gyN, gyN));

        float depthInk = smoothstep(0.16, 0.42, edgeDepth);
        // where only sky / water / far land meet (no solid sample): the sea horizon drew a thick grey band, the far coast a
        // stepped line — only far land against the sky or itself keeps its line (mountains); a solid keeps every outline
        vec3 nC = texture2D(tNormal, vUv).rgb;
        vec3 S[9]; S[0] = nTL; S[1] = nTC; S[2] = nTR; S[3] = nML; S[4] = nC; S[5] = nMR; S[6] = nBL; S[7] = nBC; S[8] = nBR;
        float solid = 0.0, sky = 0.0, sea = 0.0, land = 0.0, veil = 0.0;
        for (int i = 0; i < 9; i++) {
          if (distance(S[i], uClearN) < 0.03) sky = 1.0;
          else if (distance(S[i], vec3(0.0, 0.08, 0.0)) < 0.03) sea = 1.0;
          else if (distance(S[i], vec3(0.08, 0.0, 0.0)) < 0.03) land = 1.0;
          else if (distance(S[i], vec3(0.0, 0.0, 0.08)) < 0.03) veil = 1.0;
          else solid = 1.0;
        }
        if (solid < 0.5) {   // only sky / water / far land here
          depthInk *= land * max(sky, 1.0 - sea);   // far land against the sky or itself: yes; water against anything: no
        }
        float normalInk = smoothstep(0.62, 1.35, edgeNormal) * 0.72;
        normalInk *= solid;   // the mask codes are flat colours, not normals
        float distFade = mix(1.0, 0.55, clamp((centerDist - 8.0) / 12.0, 0.0, 1.0));
        float ink = clamp(max(depthInk, normalInk) * distFade, 0.0, 0.90) * uInkStrength * (1.0 - veil);
        ink *= 1.0 - smoothstep(uFogNear, uFogFar, centerDist);

        ${aerial ? aerialComposite : ""}
        ${lighting ? "baseCol.rgb = lightSurfaces(baseCol.rgb, nC, centerDist);" : ""}
        ${film ? "baseCol.rgb = filmGrade(baseCol.rgb, centerDist, solid);" : ""}
        vec3 col = mix(baseCol.rgb, uInkColor, ink);

        // Clean graphic-novel edge vignette (zero grain)
        vec2 vigUv = vUv - 0.5;
        float vig = ${film ? "1.0" : "1.0 - dot(vigUv, vigUv) * 0.20"};
        col = max(col * vig, 0.0);

        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    depthTest: false,
    depthWrite: false,
  });

  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), compositeMat);
  postScene.add(quad);

  const _maskBuckets = { sea: [], land: [], veil: [] };
  const _maskRgb = { sea: [0, 0.08, 0], land: [0.08, 0, 0], veil: [0, 0, 0.08] };
  let _depthReady = false;
  let _hasWaterMask = false;

  function renderDepthPass() {
    const prevVis = [];
    _maskBuckets.sea.length = 0;
    _maskBuckets.land.length = 0;
    _maskBuckets.veil.length = 0;
    let hasMasks = false;
    for (let i = 0; i < excludeFromOutline.length; i++) {
      const obj = excludeFromOutline[i];
      prevVis[i] = obj.visible;
      if (obj.userData?.inkMask && obj.visible) {
        const mk = obj.userData.inkMask === "land" || obj.userData.inkMask === "veil" ? obj.userData.inkMask : "sea";
        _maskBuckets[mk].push(obj);
        hasMasks = true;
      }
      obj.visible = false;
    }
    _hasWaterMask = _maskBuckets.sea.length > 0;
    const prevBg = scene.background;
    const prevShadowAuto = renderer.shadowMap.autoUpdate;
    const prevAuto = renderer.autoClear;
    scene.background = null;
    renderer.shadowMap.autoUpdate = false;
    const crowdInst = crowdInstHide();   // instanced crowd figures: drawn below with a skinning copy of normalMat

    renderer.setRenderTarget(normalDepthRT);
    renderer.clear();
    if (hasMasks) {   // the masks first: their depth, the background's colour (only non-empty kinds)
      renderer.getClearColor(compositeMat.uniforms.uClearN.value);
      const prevLayers = camera.layers.mask;
      camera.layers.set(INK_MASK_LAYER);
      scene.overrideMaterial = maskMat;
      renderer.autoClear = false;
      for (const kind of ["sea", "land", "veil"]) {   // veil (painted tree crowns, 2026-12-10): no line on it nor round it
        const list = _maskBuckets[kind];
        if (!list.length) continue;
        const rgb = _maskRgb[kind];
        maskMat.uniforms.uClear.value.setRGB(rgb[0], rgb[1], rgb[2], THREE.LinearSRGBColorSpace);
        for (let i = 0; i < list.length; i++) { list[i].visible = true; list[i].layers.enable(INK_MASK_LAYER); }
        renderer.render(scene, camera);
        for (let i = 0; i < list.length; i++) list[i].visible = false;
      }
      camera.layers.mask = prevLayers;
    }
    scene.overrideMaterial = normalMat;
    renderer.autoClear = false;
    renderer.render(scene, camera);
    crowdInstDraw(renderer, camera, normalMat, crowdInst);

    renderer.autoClear = prevAuto;
    renderer.shadowMap.autoUpdate = prevShadowAuto;
    scene.overrideMaterial = null;
    scene.background = prevBg;
    for (let i = 0; i < excludeFromOutline.length; i++) {
      excludeFromOutline[i].visible = prevVis[i];
    }
    _depthReady = true;
  }

  function prepareDepth() {
    renderDepthPass();
  }

  function render() {
    compositeMat.uniforms.uNear.value = camera.near;
    compositeMat.uniforms.uFar.value = camera.far;

    if (!_depthReady) renderDepthPass();
    _depthReady = false;

    renderer.setRenderTarget(colorRT);
    renderer.clear();
    renderer.render(scene, camera);
    lighting?.update();

    const prevShadowAuto = renderer.shadowMap.autoUpdate;
    renderer.shadowMap.autoUpdate = false;
    renderer.setRenderTarget(null);
    renderer.render(postScene, postCam);
    renderer.shadowMap.autoUpdate = prevShadowAuto;
  }

  function dispose() {
    colorRT.dispose();
    normalDepthRT.dispose();
    depthTex.dispose();
    normalMat.dispose();
    maskMat.dispose();
    lighting?.dispose();
    compositeMat.dispose();
    quad.geometry.dispose();
  }

  /** sky.js: fade the ink with the scene fog (near / far in metres); never called = no fade */
  function setFog(near, far) { compositeMat.uniforms.uFogNear.value = near; compositeMat.uniforms.uFogFar.value = far; }

  const setSky = film?.outdoor || film?.probes ? state => {
    if (film.outdoor) updateFilmSky(compositeMat.uniforms, film, state);
    lighting?.setSky(state);
  } : null;
  return { render, prepareDepth, depthTexture: depthTex, hasWaterMask: () => _hasWaterMask, dispose, setFog, setSky };
}
