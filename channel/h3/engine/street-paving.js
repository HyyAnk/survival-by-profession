// Apply the inlays to the existing pavement surface. No coplanar decals, new
// draw calls or changes to the ramp mesh. Only sectioned walks opt in.
import { widthAt, walkProfile } from './street-section.js';

const num = (n) => n.toFixed(6);
const vec = (v) => 'vec2(' + v.map(num).join(',') + ')';

// A narrow, flush tree pit for strips that cannot fit the kit's 1.64 m rim.
export function treeGrates(place, quad, frames, slots, height) {
  for (const tree of place || []) {
    if (!tree.treeGrate) continue;
    const angle = (tree.rot * Math.PI) / 180;
    const axis = [Math.cos(angle), -Math.sin(angle)];
    quad(frames, tree.at, axis, 0.76, 0.56, (x, z) => height(x, z) + 0.014);
    for (let j = -5; j <= 5; j++) {
      const center = tree.at.map((x, i) => x + j * 0.128 * axis[i]);
      quad(slots, center, axis, 0.038, 0.48, (x, z) => height(x, z) + 0.024);
    }
  }
}

// Stagger stone joints on the planting strip only. The walking band stays
// smooth and contrast fades at distances where a joint is smaller than a pixel.
function pavingJoints(surface) {
  const module = {
    alpine: [0.55, 0.32],
    terracotta: [0.3, 0.15],
    coastal: [0.6, 0.3],
    forest: [0.42, 0.21],
  }[surface];
  if (!module) return '';
  return `
      vec2 stone=vec2(s,d)/${vec(module)};
      stone.x+=0.5*mod(floor(stone.y),2.0);
      vec2 joint=min(fract(stone),1.0-fract(stone))*${vec(module)};
      float footprint=max(aa,fwidth(s));
      float gap=1.0-smoothstep(0.004,0.012+footprint,min(joint.x,joint.y));
      if(d<band.x)tone*=1.0-0.32*gap*(1.0-smoothstep(0.02,0.08,footprint));`;
}
function pavingSection(road, crossing) {
  const q = road.section;
  const profile = (side) => {
    const { furniture, clear } = walkProfile(q.walk, side);
    return vec([furniture, furniture + clear]);
  };
  const h = widthAt(road, 0).half;
  const inlay =
    {
      alpine: 'vec3(0.55,0.59,0.65)',
      terracotta: 'vec3(0.84,0.48,0.32)',
      coastal: 'vec3(0.43,0.71,0.69)',
      forest: 'vec3(0.49,0.61,0.44)',
      works: 'vec3(0.82,0.60,0.31)',
      quay: 'vec3(0.46,0.70,0.71)',
      station: 'vec3(0.76,0.53,0.41)',
    }[q.surface] ?? 'vec3(0.68,0.72,0.75)';
  return `{
    vec2 delta = vStreetXZ - ${vec(q.origin)};
    vec2 axis = ${vec(q.axis)};
    float s = dot(delta,axis);
    float u = dot(delta,vec2(-axis.y,axis.x));
    float d = abs(u)-${num(h)};
    float aa = max(0.001,fwidth(d));
    float endAt = s < 0.0 ? ${num(q.plateau[0])} : ${num(q.plateau[1])};
    if (abs(s) > ${num(crossing)} && abs(s) < endAt && d >= 0.0 && d < (u < 0.0 ? ${num(widthAt(road, 0, -1).walk)} : ${num(widthAt(road, 0, 1).walk)})) {
      vec2 band = u < 0.0 ? ${profile(-1)} : ${profile(1)};
      float border = min(abs(d-band.x),abs(d-band.y));
      vec3 tone = d < band.x ? ${inlay} : (d > band.y ? vec3(1.02,0.88,0.75) : vec3(1.03));
      ${pavingJoints(q.surface)}
      tone *= mix(0.45,1.0,smoothstep(0.035-aa,0.05+aa,border));
      float fade = smoothstep(0.0,2.0,abs(s) - (${num(crossing)})) * smoothstep(0.0,6.0,endAt-abs(s));
      diffuseColor.rgb *= mix(vec3(1.0),tone,fade);
    }
  }`;
}

// Small warm-set pavers around the street furniture on the local block.
function localPaving(q) {
  return `{
    vec2 delta = vStreetXZ - ${vec(q.origin)};
    vec2 axis = ${vec(q.axis)};
    float s = dot(delta, axis);
    float d = abs(dot(delta,vec2(-axis.y,axis.x))) - ${num(q.half)};
    if (abs(s)>12.0 && abs(s)<${num(q.extent)} && d>=0.0 && d<${num(q.walk)}) {
      float fade = smoothstep(12.0,16.0,abs(s)) * smoothstep(0.0,5.0,${num(q.extent)}-abs(s));
      vec2 uv = vec2(s*2.5,d*5.0);
      uv.x += mod(floor(uv.y),2.0)*0.5;
      vec2 edge = min(fract(uv),1.0-fract(uv));
      float joint = smoothstep(0.0,0.05,min(edge.x,edge.y));
      vec3 brick = vec3(0.89,0.61,0.48)*mix(0.72,1.0,joint);
      vec3 tone = d < ${num(q.furniture)} ? brick : vec3(1.04,0.97,0.88);
      diffuseColor.rgb *= mix(vec3(1.0),tone,fade);
    }
  }`;
}

export function decorateWalks(mat, roads, ramps, local) {
  const sections = roads.filter((r) => r.section && walkProfile(r.section.walk, 1));
  if (!sections.length) return;
  const bands = [],
    warnings = [];
  for (const r of sections) {
    const q = r.section;
    const cross = sections.find((o) => o !== r && o.section.origin.every((x, i) => x === q.origin[i]));
    bands.push(pavingSection(r, cross ? widthAt(cross, 0).maxEdge : (q.crossEdge ?? -2)));
  }
  if (local) bands.push(localPaving(local));
  // Match the actual dropped kerbs, including the slight skew of the junction.
  for (const ramp of ramps) {
    warnings.push(`{
        vec2 delta = vStreetXZ - ${vec(ramp.c)};
        vec2 local = vec2(dot(delta,${vec(ramp.t)}),dot(delta,${vec(ramp.n)}));
        if(abs(local.x)<${num(ramp.hw - 0.1)} && local.y>0.34 && local.y<0.94) {
          float stud = 1.0-smoothstep(0.16,0.27,length(fract(local*10.0)-0.5));
          diffuseColor.rgb = mix(diffuseColor.rgb,vec3(0.84,0.48,0.095)*(0.86+0.22*stud),0.84);
        }
      }`);
  }
  if (!bands.length) return;
  const code = [...bands, ...warnings].join('\n');
  const previous = mat.onBeforeCompile,
    key = mat.customProgramCacheKey();
  mat.onBeforeCompile = function (shader, renderer) {
    previous.call(this, shader, renderer);
    shader.vertexShader =
      'varying vec2 vStreetXZ;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvStreetXZ = position.xz;');
    shader.fragmentShader =
      'varying vec2 vStreetXZ;\n' +
      shader.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + code);
  };
  mat.customProgramCacheKey = () => key + code;
}
