import * as THREE from "../vendor/three.module.js";
import { EffectComposer } from "../vendor/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "../vendor/addons/postprocessing/RenderPass.js";
import { ShaderPass } from "../vendor/addons/postprocessing/ShaderPass.js";
import { GTAOPass } from "../vendor/addons/postprocessing/GTAOPass.js";
import { BokehPass } from "../vendor/addons/postprocessing/BokehPass.js";
import { UnrealBloomPass } from "../vendor/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "../vendor/addons/postprocessing/OutputPass.js";
import { RoomEnvironment } from "../vendor/addons/environments/RoomEnvironment.js";

/**
 * Cinematic composer (opt-in: world.json `"look": { "mode": "cine", … }`). The default H3 look
 * (toon + ink outline, renderer.js createOutlineComposer) is untouched.
 *
 *   look.tone      "aces" (default) | "agx" | "neutral"      filmic tone curve
 *   look.exposure  1.0
 *   look.env       0.3     soft studio environment on glossy (standard) materials; 0 = off
 *   look.ao        { radius: 0.35, intensity: 0.9, scale: 1.1 } | false   contact shade in the creases
 *   look.bloom     { strength: 0.45, radius: 0.6, threshold: 1.0 } | false  glow on lamps / the dead's eyes
 *   look.dof       { aperture: 0.0015, maxblur: 0.012 }   depth of field, focus = the camera's look point
 *   look.vignette  0.35
 *
 * Deterministic: no time input; the AO noise is generated from a fixed seed.
 */
export function createCineComposer(renderer, scene, camera, look = {}) {
  const W = 1920;
  const H = 1080;

  const TONE = { aces: THREE.ACESFilmicToneMapping, agx: THREE.AgXToneMapping, neutral: THREE.NeutralToneMapping };
  renderer.toneMapping = TONE[look.tone] ?? THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = look.exposure ?? 1.0;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const envK = look.env ?? 0.3;
  let envTex = null;
  if (envK > 0) {
    const pmrem = new THREE.PMREMGenerator(renderer);
    envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();
    scene.environment = envTex;
    scene.environmentIntensity = envK;
  }

  const target = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: look.msaa ?? 4 });
  const composer = new EffectComposer(renderer, target);
  composer.setPixelRatio(1);
  composer.setSize(W, H);
  composer.addPass(new RenderPass(scene, camera));

  if (look.ao !== false) {
    const ao = look.ao || {};
    // GTAOPass seeds its noise from Math.random: pin it, so every capture worker draws the same frame
    let s = 1337;
    const rnd = () => {
      s = (s + 0x6d2b79f5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const realRandom = Math.random;
    Math.random = rnd;
    let gtao;
    try {
      gtao = new GTAOPass(scene, camera, W, H);
    } finally {
      Math.random = realRandom;
    }
    gtao.updateGtaoMaterial({ radius: ao.radius ?? 0.35, distanceExponent: 1.4, thickness: 1.2, scale: ao.scale ?? 1.1, samples: 16 });
    gtao.blendIntensity = ao.intensity ?? 0.9;
    // Do not compute solid-surface ambient occlusion on transparent depthWrite=false effects (boat wakes, splashes, beams)
    const origOverrideVis = gtao._overrideVisibility.bind(gtao);
    gtao._overrideVisibility = function () {
      origOverrideVis();
      scene.traverse((obj) => {
        if (obj.visible && (obj.userData?.excludeFromAO || (obj.isMesh && obj.material && !Array.isArray(obj.material) && obj.material.transparent && obj.material.depthWrite === false))) {
          obj.visible = false;
          gtao._visibilityCache.push(obj);
        }
      });
    };
    composer.addPass(gtao);
  }

  let bokeh = null;
  if (look.dof) {
    bokeh = new BokehPass(scene, camera, { focus: 4, aperture: look.dof.aperture ?? 0.0015, maxblur: look.dof.maxblur ?? 0.012 });
    composer.addPass(bokeh);
  }

  if (look.bloom !== false) {
    const b = look.bloom || {};
    composer.addPass(new UnrealBloomPass(new THREE.Vector2(W, H), b.strength ?? 0.45, b.radius ?? 0.6, b.threshold ?? 1.0));
  }

  const vig = look.vignette ?? 0.35;
  if (vig > 0) {
    composer.addPass(
      new ShaderPass({
        uniforms: { tDiffuse: { value: null }, amount: { value: vig } },
        vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }",
        fragmentShader:
          "uniform sampler2D tDiffuse; uniform float amount; varying vec2 vUv; void main() { vec4 c = texture2D( tDiffuse, vUv ); vec2 d = vUv - 0.5; gl_FragColor = vec4( c.rgb * ( 1.0 - dot( d, d ) * amount * 2.0 ), c.a ); }",
      })
    );
  }

  composer.addPass(new OutputPass());

  return {
    render() {
      composer.render();
    },
    /** FX particles (fx-scene.js overlayPass): drawn after the AO, before bloom — AO / ink never darken smoke or fire */
    addFxPass(pass) {
      const i = composer.passes.findIndex((p) => p instanceof GTAOPass);
      composer.insertPass(pass, i >= 0 ? i + 1 : 1);
    },
    /** the director calls this with the camera's look point every frame */
    setFocusPoint(point) {
      if (bokeh) bokeh.uniforms.focus.value = camera.position.distanceTo(point) + (look.dof.offset ?? 0);
    },
    dispose() {
      composer.dispose();
      target.dispose();
      if (envTex) envTex.dispose();
    },
  };
}
