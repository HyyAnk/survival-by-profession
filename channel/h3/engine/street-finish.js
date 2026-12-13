import * as THREE from '../vendor/three.module.js';

const masonry = new Set([
  'pier',
  'stall riser',
  'podium core',
  'podium fin',
  'mezzanine',
  'stone portal',
  'portal jamb',
  'capital',
]);
const panes = new Set(['shop glass', 'sidelight', 'overlight', 'portal glass', 'mezzanine glass']);
const colors = {
  brick: '#b87356',
  slate: '#88a3a4',
  granite: '#b4a99e',
  limestone: '#e4d9c4',
  plinth: '#918577',
  pane: '#6394ac',
  clear: '#97c4d6',
  back: '#274055',
  door: '#426b7c',
};

// Retag the generated parts before batching. A trace owns its complete original slot.
export function finishFrontage(model, placement, traces) {
  for (const part of model.parts) {
    if (traces?.has(part.mat)) continue;
    const n = part.name;
    let kind;
    if (masonry.has(n) || (n === 'lintel' && placement.finish === 'limestone')) kind = placement.finish;
    else if (n === 'plinth') kind = 'plinth';
    else if (panes.has(n)) kind = part.mat === 'glass_clear' ? 'clear' : 'pane';
    else if (n === 'display back' || n === 'vestibule') kind = 'back';
    else if (n === 'entrance glass') kind = 'door';
    if (kind) part.mat = colors[kind] + '~street:' + kind;
  }
}

// Dimensions in metres. Fade joints below pixel scale before the next LOD takes over.
function courses(brick) {
  return `
vec2 unit = vec2(${brick ? '0.26, 0.092' : '1.16, 0.46'});
vec2 grid = vStreet.xy / unit;
vec2 aa = max(fwidth(grid),vec2(0.0001));
grid.x += 0.5 * mod(floor(grid.y),2.0);
vec2 seam = abs(fract(grid)-0.5);
vec2 mortar = smoothstep(0.5 - vec2(0.006)/unit - aa*0.5, 0.5 - vec2(0.006)/unit + aa*0.5, seam);
float grain = fract(52.982 * fract(dot(floor(grid), vec2(0.06711,0.00584))));
float nearWall=1.0-smoothstep(0.24,0.88,max(aa.x,aa.y));
diffuseColor.rgb *= mix(1.0, ${brick ? '0.78 + 0.44' : '0.94 + 0.12'} * grain,nearWall);
diffuseColor.rgb = mix(diffuseColor.rgb,${brick ? 'vec3(0.68,0.48,0.33)' : 'diffuseColor.rgb*0.54'},max(mortar.x,mortar.y)*nearWall*0.7);
diffuseColor.rgb *= 0.68 + 0.32*smoothstep(0.0,0.64,vStreet.y);
`;
}

function glazing(kind) {
  const back = kind === 'back',
    door = kind === 'door',
    clear = kind === 'clear';
  return `
float h = vStreet.y;
float rim = pow(1.0 - clamp(abs(dot(normalize(vViewPosition),normal)),0.0,1.0),3.0);
float skyBand = smoothstep(0.48,3.7,h);
outgoingLight *= 0.55+skyBand*0.55;
${back ? '' : `outgoingLight += vec3(0.08,0.18,0.24)*(0.32+skyBand)*rim*(1.0-0.92*uStreetNight);`}
${
  clear
    ? 'diffuseColor.a = 0.27 + 0.32*rim;'
    : `
float lamp = 0.18 + 0.82*smoothstep(0.15,2.55,h);
float bay = 0.85 + 0.15*cos(vStreet.x*2.48);
lamp *= bay * (1.0 - 0.24*smoothstep(2.6,3.15,h));
outgoingLight += vec3(1.0,0.52,0.20) * uStreetPower * lamp * ${door ? '0.86' : back ? '0.66' : '0.32'} * (1.0-0.53*rim);`
}
`;
}

export function streetMaterial(kind, color, gradientMap, lighting) {
  const clear = kind === 'clear',
    stone = ['brick', 'limestone', 'slate', 'granite', 'plinth'].includes(kind);
  const mat = new THREE.MeshToonMaterial({ color, gradientMap, transparent: clear, depthWrite: !clear });
  mat.customProgramCacheKey = () => 'street:' + kind;
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, lighting);
    sh.vertexShader =
      'attribute float facadeHeight; varying vec2 vStreet;\n' +
      sh.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
 vStreet=vec2(dot(position.xz,vec2(normal.z,-normal.x)),facadeHeight);`,
      );
    const hook = stone ? '#include <color_fragment>' : '#include <opaque_fragment>';
    const code = stone ? courses(kind === 'brick') : glazing(kind);
    sh.fragmentShader =
      'varying vec2 vStreet; uniform float uStreetNight, uStreetPower;\n' +
      sh.fragmentShader.replace(hook, stone ? hook + '\n' + code : code + '\n' + hook);
  };
  return mat;
}
