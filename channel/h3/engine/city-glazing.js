// Project onto the major facade axis in layout space so adjacent tile meshes share a grid.
// Attenuate subpixel mullions before they can shimmer during a pan.
const panes = `
  vec2 bay = vCityPane.xy / vec2(1.85, 3.4);
  vec2 px = max(fwidth(bay), vec2(0.0001));
  vec2 f = fract(bay);
  float detail = 1.0 - smoothstep(0.22, 0.66, max(px.x, px.y));
  vec2 frame = smoothstep(vec2(0.0), px + 0.023, min(f, 1.0-f));
  float room = fract(dot(floor(bay), vec2(0.3431, 0.1731)) + floor(vCityPane.z * 0.3) * 0.2345);
  float blind = smoothstep(0.8 - room * 0.47, 0.84 - room * 0.47, f.y);
  float fresnel = pow(max(0.0, 1.0 - abs(dot(normalize(vViewPosition), normal))), 3.0);
  vec3 tint = mix(vec3(0.57,0.76,0.96), vec3(1.05,0.91,0.83), room);
  diffuseColor.rgb *= mix(vec3(0.85,0.94,1.04), tint * (0.56 + 0.51 * frame.x * frame.y + blind * 0.15), detail);
  diffuseColor.rgb += vec3(0.08,0.14,0.21) * (0.16 + fresnel) * (0.6 + 0.4 * frame.x * frame.y);
`;
const membrane = `
  vec2 m = vCityPane.xy / 3.2;
  vec2 px = max(fwidth(m), vec2(0.0001));
  vec2 panel = smoothstep(vec2(0.0), px + 0.02, min(fract(m), 1.0 - fract(m)));
  float seam = (1.0-panel.x*panel.y) * (1.0-smoothstep(0.12,0.45,max(px.x,px.y)));
  diffuseColor.rgb *= 1.04 - seam * 0.32;
`;

export function patchArchitecture(mat, roof) {
  const before = mat.onBeforeCompile, key = mat.customProgramCacheKey();
  mat.onBeforeCompile = (sh, renderer) => {
    before.call(mat, sh, renderer);
    const declare = "#include <common>\nvarying vec3 vCityPane;";
    const v = roof ? "position.xzy" : "abs(normal.x)>abs(normal.z) ? position.zyx : position.xyz";
    sh.vertexShader = sh.vertexShader.replace("#include <common>", declare)
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvCityPane = " + v + ";");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", declare)
      .replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\n{\n" + (roof ? membrane : panes) + "\n}");
  };
  mat.customProgramCacheKey = () => "city-skin-1:" + roof + ":" + key;
}
