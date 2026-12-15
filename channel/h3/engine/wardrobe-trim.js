// Rest-space tailoring follows skinning and folds without another render pass.
// Only palettes defined here inject shader source, never user-supplied text.
const collars = `
  if (p.z > 0.0 && y > 1.275 && x < (y-1.275)*0.50) diffuseColor.rgb *= 0.45;
  if (p.z > 0.0 && y > 1.28 && abs(x-(y-1.28)*0.50)<0.009) diffuseColor.rgb *= 0.55;
`;
const badge = `
  if (p.z > 0.035 && abs(p.x+0.073)<0.035 && abs(y-1.265)<0.026)
    diffuseColor.rgb = y>1.279 ? vec3(0.035,0.10,0.15) : vec3(0.76,0.82,0.80);
`;
const belt = `if (abs(y-1.025)<0.027) diffuseColor.rgb *= 0.32;`;
const seam = `if (p.z>0.03 && x<0.005) diffuseColor.rgb *= 0.56;`;
const trims = {
  scrubs: collars + badge,
  duty: collars + badge + seam,
  shirt: collars + seam,
  belt,
  pajamas: collars + seam + `
    if (y<0.92 || (x>0.34 && abs(along-0.435)<0.012)) diffuseColor.rgb *= 0.66;`,
  skirt: collars + belt + `
    if (y < 1.005) diffuseColor.rgb = vec3(0.044,0.057,0.088);`,
  coat: seam + `
    if (p.z>0.02 && y>1.09 && x < (y-1.09)*0.32) diffuseColor.rgb =
      x < (y-1.09)*0.22 ? vec3(0.06,0.23,0.24) : vec3(0.61,0.67,0.68);
    if (p.z>0.02 && abs(x-0.09)<0.043 && abs(y-0.96)<0.006) diffuseColor.rgb *= 0.56;`,
  gown: `
    if (abs(y-1.28-x*0.85)<0.009 && y>1.28 && p.z>0.02) diffuseColor.rgb *= 0.48;
    if (p.z<0.0 && x<0.008) diffuseColor.rgb *= 0.52;`,
  turnout: `
    float band = x > 0.25 ? abs(along-0.38) : min(abs(y-1.205),abs(y-0.958));
    if (band<0.039) diffuseColor.rgb = band<0.016 ? vec3(0.69,0.76,0.73) : vec3(0.86,0.72,0.052);
    if (p.z>0.03 && x<0.018) diffuseColor.rgb *= 0.31;`,
  boots: `
    if (y<0.34) diffuseColor.rgb=vec3(0.024,0.026,0.031);
    if (abs(y-0.385)<0.035) diffuseColor.rgb = abs(y-0.385)<0.015 ? vec3(0.74,0.78,0.73) : vec3(0.84,0.73,0.06);`,
};

function wear(hem, seed) {
  return `
    float d=uClothingDamage;
    float phase=${seed.toFixed(2)};
    float wave=sin(39.0*p.x+14.0*p.y+phase)+0.45*sin(63.0*p.y-22.0*p.z);
    float fold=smoothstep(0.72,1.3,wave);
    float soil=sin(13.0*p.x+phase+6.0*p.y)*cos(14.0*p.z-18.0*p.y)+0.32*wave;
    if(d>0.5) diffuseColor.rgb *= 1.0-0.20*fold;
    if(d>1.5) diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.088,0.058,0.039),
      smoothstep(0.72-0.15*(d-2.0),1.28,soil)*0.72);
    if(d>1.5){
      float angle=atan(p.z,p.x+0.00001);
      float tooth=abs(fract(angle*3.82+phase)-0.5)*2.0;
      float edge=(0.012+0.031*tooth+0.013*sin(11.0*angle+phase))*(d-1.8);
      if (y < ${hem.toFixed(3)} + edge && x < 0.24 && y>${(hem-0.05).toFixed(3)}) discard;
      float slash=abs(y-1.141-p.x*0.61-0.006*wave);
      if(d>2.5 && slash<0.007*(d-2.0) && x<0.115 && p.z>0.04)
        diffuseColor.rgb*=0.12;
    }`;
}

export function tailor(material, cfg, part, clothes, hem) {
  const style = part === "trousers" ? (cfg.trim === "turnout" ? "boots" : null) : cfg.trim;
  const stripe = cfg.yellowStripe === true && part !== "trousers" && style !== "turnout";
  const detail = (Object.hasOwn(trims,style) ? trims[style] : "") +
    (stripe ? "if (x < 0.25 && abs(y-1.195)<0.016) diffuseColor.rgb=vec3(0.86,0.72,0.052);" : "");
  if (!detail && !clothes.enabled) return material;
  const code=clothes.enabled ? wear(hem ?? 0.18, Number.isInteger(cfg.zTear) ? Math.abs(cfg.zTear % 6) : 0) : "";
  const key = material.customProgramCacheKey();
  const previous = material.onBeforeCompile;
  material.customProgramCacheKey = () => key + "|trim:" + style + (stripe ? "|yellowStripe" : "") + (code ? "|wear:" + part + ":" + (cfg.zTear ?? 0) : "");
  material.onBeforeCompile = function(shader, renderer) {
    previous.call(this, shader, renderer);
    if (code) shader.uniforms.uClothingDamage = clothes.damage;
    const varying = "#include <common>\nvarying vec3 vGarmentPoint;";
    shader.vertexShader = shader.vertexShader.replace("#include <common>",varying)
      .replace("#include <begin_vertex>","#include <begin_vertex>\nvGarmentPoint=position;");
    shader.fragmentShader = shader.fragmentShader.replace("#include <common>",varying + (code ? "\nuniform float uClothingDamage;" : ""))
      .replace("#include <color_fragment>", `#include <color_fragment>
      {
        vec3 p=vGarmentPoint;
        float y=p.y, x=abs(p.x), along=(x-0.15)*0.71736+(1.36-y)*0.69671;
        ${detail}
        ${code}
      }`);
  };
  return material;
}
