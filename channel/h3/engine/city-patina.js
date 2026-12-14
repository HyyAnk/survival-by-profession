import { hash32 } from "../../atlas/kit/kit.mjs";

// These finish slots carry the painted body on kit vehicles. Keep lenses,
// glazing, tyres, exposed seats and the road markings out of the metal pass.
const metal = new Set(["metal","metal_dark","chrome","rust","steel_green","gun_black","gun_metal"]);
export function exposedMetal(pl,slot) {
  if (pl.disaster && !pl.prop) return metal.has(slot) || slot.startsWith("car_") || slot === "plastic_white" || slot === "soot";
  if (pl.m === "apocalypse_infra" || pl.m === "street_kit") return metal.has(slot);
  return false;
}

const common = /* glsl */ `
  uniform vec3 uPatina;
  varying vec3 vPatina;
  float patinaNoise(vec2 p) {
    vec2 cell = mod(floor(p),289.);
    vec2 f = fract(p);
    f = f*f*(3.-2.*f);
    vec4 x = cell.x + vec4(0.,1.,0.,1.);
    vec4 y = cell.y + vec4(0.,0.,1.,1.);
    vec4 h = mod((34.*x+1.)*x,289.)+y;
    h = fract(mod((34.*h+1.)*h,289.)/41.);
    vec2 row = mix(h.xz,h.yw,f.x);
    return mix(row.x,row.y,f.y);
  }
`;

const oxidation = /* glsl */ `{
  vec2 q = vPatina.xy+uPatina.xy;
  float y = max(0.,vPatina.z), age = uPatina.z;
  vec2 face = vec2(q.x+q.y*.83,y+.17*(q.x-q.y));
  float patchiness = patinaNoise(q*.65+vec2(0.,y*.82));
  float vertical = patinaNoise(face*vec2(12.,2.)+patchiness);
  float detail = 1.-smoothstep(.012,.11,max(fwidth(face.x),fwidth(face.y)));
  float speck = mix(.5,patinaNoise(face*32.),detail);
  float splash = 1.-smoothstep(.24,1.37,y);
  float wear = .53*patchiness+.27*vertical+.2*speck+.17*splash;
  float edge = .91-.32*age;
  float oxide = smoothstep(edge-.055,edge+.075,wear);
  vec3 iron = mix(vec3(.062,.027,.012),vec3(.37,.121,.047),vertical*.55+speck*.45);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.28,.235,.175),age*(.13+.25*patchiness));
  diffuseColor.rgb = mix(diffuseColor.rgb,iron,oxide*min(1.,age*2.4)*.85);
}`;

// Root position follows layout XZ even on steep ground. The growth front
// climbs in metres above each individual building's foot, never sea level.
const ivy = /* glsl */ `{
  vec2 q = vPatina.xy+uPatina.xy;
  float y = max(0.,vPatina.z), age = uPatina.z;
  float pixel = max(fwidth(y),length(fwidth(q)));
  float block = patinaNoise(q*.081);
  // Mineral runoff and wet pockets remain visible from the air after fires go out.
  if (vPatina.z >= 0.) {
    float wash = patinaNoise(q*.69+vec2(0.,.078*y));
    float damp = smoothstep(.31,.82,mix(wash,block,.4));
    diffuseColor.rgb *= 1.-age*(.06+.32*damp)*vec3(.91,.97,1.12);
  }
  if (vPatina.z >= 0. && y < 14.*age+.5) {
    float stems = patinaNoise(q*.42+vec2(.13,-.09)*y);
    vec2 face = vec2(q.x+q.y*.89,y);
    float lobes = patinaNoise(face*vec2(1.47,1.18)+stems*1.6);
    float fine = 1.-smoothstep(.035,.21,pixel);
    float leaf = mix(.48,patinaNoise(face*vec2(9.,12.)+lobes),fine);
    float strength = .46*block+.54*stems+.19*(lobes-.5)+.16*(leaf-.5);
    float edge = .76-.32*age+y/(24.*age+.3);
    float cover = smoothstep(edge-.042,edge+.042,strength);
    vec3 green = mix(vec3(.021,.045,.015),vec3(.18,.27,.047),smoothstep(.18,.84,.35*lobes+.65*leaf));
    diffuseColor.rgb = mix(diffuseColor.rgb,green,cover*min(1.,age*5.));
  }
}`;

export function patchPatina(mat,layer,amount,d,city) {
  if (!amount) return;
  const key = mat.customProgramCacheKey(), prev = mat.onBeforeCompile;
  const seed = hash32((layer === "rust" ? "rust" : "ivy")+":"+city+":"+d.seed);
  mat.onBeforeCompile = (sh,renderer) => {
    prev.call(mat,sh,renderer);
    sh.uniforms.uPatina = { value:[(seed&65535)/256,(seed>>>16)/256,amount] };
    const attr = layer === "ivy" ? "weatherHeight" : "patinaHeight";
    const declare = attr === "weatherHeight" ? "" : "attribute float patinaHeight;";
    sh.vertexShader = sh.vertexShader.replace("#include <common>",
      "#include <common>\n"+declare+" varying vec3 vPatina;")
      .replace("#include <begin_vertex>","#include <begin_vertex>\nvPatina=vec3(position.xz,"+attr+");");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>","#include <common>\n"+common)
      .replace("#include <alphamap_fragment>",(layer === "rust" ? oxidation : ivy)+"\n#include <alphamap_fragment>");
  };
  mat.customProgramCacheKey = () => "patina:"+layer+":"+key;
}
