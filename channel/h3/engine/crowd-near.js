import { createFigure3 } from "./rig3.js";

// One private set of material uniforms per full rig. Geometry and textures stay shared.
export function makeNearFigure(scene, instShared, look, isZombie, authored) {
  const shirtHex = 0x5e676d, trouserHex = 0x2d3548;
  const cfg = { ...look, zombie: isZombie, rig: "d" };
  const fig = createFigure3(cfg, authored ? { ...instShared, actorId: authored } : instShared);
  const baseScale = (fig.root.scale.x || 1) / (cfg.height || 1);
  fig.root.visible = false;
  scene.add(fig.root);

  const charMats = [];
  const cloneMap = new Map();
  fig.root.traverse((m) => {
    if (!m.isMesh || !m.material) return;
    const list = Array.isArray(m.material) ? m.material : [m.material];
    const out = list.map((mat) => {
      let c = cloneMap.get(mat);
      if (!c) {
        // The face is already private to this figure. Keep the material setExpr writes to
        // on the mesh, including its glow map when a pooled zombie closes its eyes.
        c = mat === fig.faceMat ? mat : mat.clone();
        const orig = mat.onBeforeCompile, key = mat.customProgramCacheKey?.bind(mat);
        c.userData.uChar = { value: 0 };
        c.userData.uEmb = { value: 0 };
        const hex = c.color ? c.color.getHex() : -1;
        c.userData.role = authored ? null : hex === shirtHex ? "shirt" : hex === trouserHex ? "trousers" : null;
        const charU = c.userData.uChar, embU = c.userData.uEmb;
        const lit = !!c.emissive;
        c.onBeforeCompile = (sh, r) => {
          orig?.call(mat, sh, r);
          sh.uniforms.uChar = charU;
          sh.uniforms.uEmb = embU;
          sh.vertexShader = sh.vertexShader
            .replace("#include <common>", "#include <common>\nvarying vec3 vCharP;")
            .replace("#include <skinning_vertex>", "#include <skinning_vertex>\n\tvCharP = position;");
          const CH = `
            float cq = 0.55 * cvn(vCharP * 7.0) + 0.3 * cvn(vCharP * 15.0 + 3.1) + 0.15 * cvn(vCharP * 31.0 + 7.7);
            float cm = smoothstep(0.5, 0.56, cq + uChar * 0.95 - 0.5);
            float soot = uChar * 0.55;
            diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 0.35, soot);
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.045, 0.036, 0.03), cm * 0.95);
            float cedge = smoothstep(0.42, 0.5, cq + uChar * 0.95 - 0.5) * (1.0 - cm);
          `;
          const NOISE3 = `
            varying vec3 vCharP; uniform float uChar; uniform float uEmb;
            float ch31(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
            float cvn(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
              return mix(mix(mix(ch31(i), ch31(i + vec3(1,0,0)), f.x), mix(ch31(i + vec3(0,1,0)), ch31(i + vec3(1,1,0)), f.x), f.y),
                         mix(mix(ch31(i + vec3(0,0,1)), ch31(i + vec3(1,0,1)), f.x), mix(ch31(i + vec3(0,1,1)), ch31(i + vec3(1,1,1)), f.x), f.y), f.z); }
          `;
          sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\n" + NOISE3);
          if (lit && sh.fragmentShader.includes("#include <emissivemap_fragment>")) {
            sh.fragmentShader = sh.fragmentShader.replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n" + CH + "\ttotalEmissiveRadiance += vec3(1.0, 0.32, 0.06) * uEmb * cedge * 1.4;");
          } else if (sh.fragmentShader.includes("#include <color_fragment>")) {
            sh.fragmentShader = sh.fragmentShader.replace("#include <color_fragment>", "#include <color_fragment>\n" + CH);
          }
        };
        c.customProgramCacheKey = () => (key ? key() : "") + "|crowd_lod0";
        c.needsUpdate = true;
        cloneMap.set(mat, c);
        charMats.push(c);
      }
      return c;
    });
    m.material = Array.isArray(m.material) ? out : out[0];
  });
  return { fig, charMats, baseScale };
}
