import * as THREE from "../vendor/three.module.js";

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
export function createOutlineComposer(renderer, scene, camera, { excludeFromOutline = [], inkStrength = 1 } = {}) {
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
  const postScene = new THREE.Scene();
  const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const compositeMat = new THREE.ShaderMaterial({
    uniforms: {
      tColor: { value: colorRT.texture },
      tNormal: { value: normalDepthRT.texture },
      tDepth: { value: depthTex },
      uResolution: { value: new THREE.Vector2(width, height) },
      uNear: { value: camera.near },
      uFar: { value: camera.far },
      uInkColor: { value: new THREE.Color(0x11171a) },
      uInkStrength: { value: inkStrength },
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
      varying vec2 vUv;

      float readDist(vec2 uv) {
        float z = texture2D(tDepth, uv).x;
        float clipZ = z * 2.0 - 1.0;
        return (2.0 * uNear * uFar) / max(0.0001, (uFar + uNear - clipZ * (uFar - uNear)));
      }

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
        float normalInk = smoothstep(0.62, 1.35, edgeNormal) * 0.72;
        float distFade = mix(1.0, 0.55, clamp((centerDist - 8.0) / 12.0, 0.0, 1.0));
        float ink = clamp(max(depthInk, normalInk) * distFade, 0.0, 0.90) * uInkStrength;

        vec3 col = mix(baseCol.rgb, uInkColor, ink);

        // Clean graphic-novel edge vignette (zero grain)
        vec2 vigUv = vUv - 0.5;
        float vig = 1.0 - dot(vigUv, vigUv) * 0.20;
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

  function render() {
    compositeMat.uniforms.uNear.value = camera.near;
    compositeMat.uniforms.uFar.value = camera.far;

    renderer.setRenderTarget(colorRT);
    renderer.clear();
    renderer.render(scene, camera);

    const prevVis = [];
    for (let i = 0; i < excludeFromOutline.length; i++) {
      const obj = excludeFromOutline[i];
      prevVis[i] = obj.visible;
      obj.visible = false;
    }
    const prevBg = scene.background;
    scene.background = null;
    scene.overrideMaterial = normalMat;

    renderer.setRenderTarget(normalDepthRT);
    renderer.clear();
    renderer.render(scene, camera);

    scene.overrideMaterial = null;
    scene.background = prevBg;
    for (let i = 0; i < excludeFromOutline.length; i++) {
      excludeFromOutline[i].visible = prevVis[i];
    }

    renderer.setRenderTarget(null);
    renderer.render(postScene, postCam);
  }

  function dispose() {
    colorRT.dispose();
    normalDepthRT.dispose();
    depthTex.dispose();
    normalMat.dispose();
    compositeMat.dispose();
    quad.geometry.dispose();
  }

  return { render, dispose };
}
