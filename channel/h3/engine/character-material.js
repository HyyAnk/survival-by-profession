import * as THREE from "../vendor/three.module.js";

// One Standard shader for all cinematic surfaces. The uniform varies per material, so a wardrobe
// change neither adds a render pass nor creates a new shader program. Preserve the actual albedo:
// turn.js identifies bare skin and limbs by their authored colours.
const surfaces = {
  //              roughness, gain in low light, rim, specular, directional sheen
  cloth:   [0.95, 1.44, 0.50, 0.39, 0.012],
  body:    [0.81, 1.10, 0.42, 0.58, 0],
  hair:    [0.71, 1.22, 0.56, 0.66, 0.055],
  skin:    [0.76, 1.52, 0.48, 0.55, 0],
  undead:  [0.82, 1.09, 0.36, 0.46, 0],
  leather: [0.65, 1.10, 0.48, 0.79, 0],
};

// The baked alpha suppresses rim light on free skirts. The inside of a cuff or hem stays dark.
const edge = /* glsl */ `
  float rimD = 1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0);
  float rimK = 1.0;
  #if defined(USE_COLOR) || defined(USE_COLOR_ALPHA)
    rimK = smoothstep(0.12, 0.28, vColor.b) * vColor.a;
  #endif
`;

const classic = /* glsl */ `
  outgoingLight += vec3(0.26, 0.34, 0.46) * pow(rimD, 2.8) * 0.5 * rimK;
`;

// Use the light already accumulated by Three, including its shadow tests. Removing the diffuse
// albedo recovers the incident colour even on a dark uniform. Bound near lights and dark channels.
// No screen-space samples or time dependence: a moving light follows the actor across camera cuts.
const cinematic = /* glsl */ `
  vec3 rigAlbedo = max(diffuseColor.rgb, vec3(0.005));
  vec3 rigKey = reflectedLight.directDiffuse / rigAlbedo;
  vec3 rigFill = reflectedLight.indirectDiffuse / rigAlbedo;
  float rigLevel = dot(rigKey + rigFill, vec3(0.2126, 0.7152, 0.0722));
  float rigGain = mix(uRigSurface.x, 1.0, smoothstep(0.12, 0.68, rigLevel));
  // A gentle two-plane transition keeps cheeks and sculpted folds readable as they turn.
  float rigLit = smoothstep(0.025, 0.36, max3(rigKey));
  outgoingLight += totalDiffuse * (rigGain * mix(0.92, 1.13, rigLit) - 1.0);
  outgoingLight -= totalSpecular * (1.0 - uRigSurface.z);
  // Lift dark locks and cloth crests only where a direct light reaches the sculpted normal.
  // Fade on pale materials and inside hems. A broad shoulder avoids a moving pinprick.
  float rigSheen = uRigSurface.w * rimK * (1.0 - smoothstep(0.04, 0.42, max3(rigAlbedo)));
  outgoingLight += rigSheen * rigLit * rigKey / (1.0 + rigKey);
  vec3 rimSource = rigKey + 0.38 * rigFill;
  outgoingLight += rimSource / (1.0 + rimSource) * uRigSurface.y * rimK * pow(rimD, 2.1);
`;

// A leg inside a free skirt is drawn slightly deeper above the hem, preventing poke-through.
function sinkLeg(shader, sink) {
  shader.uniforms.uSink = { value: new THREE.Vector3(...sink) };
  shader.vertexShader = shader.vertexShader
    .replace("#include <common>", "#include <common>\nuniform vec3 uSink;")
    .replace("#include <project_vertex>", `#include <project_vertex>
      vec4 sunk = projectionMatrix * (mvPosition + vec4(0.0, 0.0, -uSink.z * smoothstep(uSink.x, uSink.y, position.y), 0.0));
      gl_Position.z = sunk.z / sunk.w * gl_Position.w;`);
}

function material(hex, { sink, ...options }, surface) {
  const m = new THREE.MeshStandardMaterial({ color: hex, roughness: 0.85, metalness: 0, ...options });
  if (surface) m.roughness = surface[0];
  m.onBeforeCompile = (shader) => {
    if (sink) sinkLeg(shader, sink);
    if (surface) {
      shader.uniforms.uRigSurface = { value: new THREE.Vector4().fromArray(surface, 1) };
      shader.fragmentShader = shader.fragmentShader.replace("#include <common>", "#include <common>\nuniform vec4 uRigSurface;");
    }
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      edge + (surface ? cinematic : classic) + "\n#include <opaque_fragment>"
    );
  };
  m.customProgramCacheKey = () => (surface ? "rig3_cinematic" : "rig3_soft_rim") + (sink ? "_sink" : "");
  return m;
}

export function classicMaterial(hex, options = {}, kind = "cloth") {
  const m = material(hex, options, null);
  m.userData.rigSurface = kind;
  return m;
}

export function cinematicMaterial(hex, options = {}, kind = "cloth") {
  const m = material(hex, options, surfaces[kind]);
  m.userData.rigSurface = kind;
  return m;
}
