import { MeshPhongMaterial, Vector4 } from "../vendor/three.module.js";
import { surfaceClock, surfaceProfiles } from "./surface-profile.js";
import { surfaceGrain } from "./surface-grain.js";
import { layerInputs, layerColor, layerNormal } from "./surface-shader.js";

const finishes = { woodPanel: "WOOD", woodFloor: "WOOD", linoleum: "LINO", brickWall: "BRICK" };
const pack = rows => Array.from({ length: 4 }, (_, i) => new Vector4(...(rows?.[i] ?? [0, 0, 0, 0])));
const vertexInputs = "varying vec3 vFinishPos, vFinishNormal; varying vec2 vFinishUV;";

function applyLayers(material, spec, common) {
  const finish = finishes[spec.finish];
  const tile = !finish && (spec.face?.[0] || spec.back?.[0]);
  const key = [spec.kind.toUpperCase(), finish, spec.local && "LOCAL", tile && "TILE", spec.rain?.length && "INGRESS"].filter(Boolean);
  material.userData.indoorLayers = true;
  const uniforms = {
    ...common,
    uFace: { value: new Vector4(...(spec.face ?? [])) },
    uBack: { value: new Vector4(...(spec.back ?? [])) },
    uLimits: { value: new Vector4(...(spec.limits ?? [])) },
    uMarks: { value: pack(spec.marks) }, uWater: { value: pack(spec.water) },
    ...(spec.rain?.length ? { uWindows: { value: pack(spec.rain) } } : {}),
  };
  const previous = material.onBeforeCompile;
  const program = material.customProgramCacheKey();
  material.customProgramCacheKey = () => `h3-layers:${key.join("-")}:${program}`;
  material.onBeforeCompile = function (shader, renderer) {
    previous.call(this, shader, renderer);
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = vertexInputs + "\n" + shader.vertexShader.replace("#include <project_vertex>", `
      vFinishPos = (modelMatrix * vec4(transformed,1.)).xyz;
      vFinishNormal = mat3(modelMatrix) * objectNormal;
      vFinishUV = ${spec.local ? `abs(objectNormal.y) > .5 ? position.xz :
        (abs(objectNormal.x) > .5 ? position.zy : position.xy)` : "uv"};
      #include <project_vertex>`);
    shader.fragmentShader = key.map(k => "#define H3_" + k + "\n").join("") + layerInputs +
      shader.fragmentShader
        .replace("#include <color_fragment>", "#include <color_fragment>\n" + layerColor)
        .replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\n" + layerNormal)
        .replace("#include <lights_fragment_end>", `#include <lights_fragment_end>
          float sheenF = 1. - max(0., dot(normal, normalize(vViewPosition)));
          reflectedLight.indirectDiffuse *= 1. + wetF * sheenF * sheenF * 1.8;`)
        .replace("#include <lights_phong_fragment>", `#include <lights_phong_fragment>
          material.specularStrength *= gloss;
          material.specularShininess *= shine;`);
  };
  material.needsUpdate = true;
}

function finishShell(mesh, spec, common) {
  const converted = new Map();
  function coat(mat) {
    if (mat.isMeshBasicMaterial) return mat; // ink caps and unlit panels
    if (converted.has(mat)) return converted.get(mat);
    const m = mat.isMeshPhongMaterial ? mat : new MeshPhongMaterial({
      map: mat.map, color: mat.color, side: mat.side,
      specular: spec.kind === "wall" ? 0x1f2523 : 0x252c30, shininess: 16,
    });
    converted.set(mat, m);
    applyLayers(m, spec, common);
    return m;
  }
  mesh.material = Array.isArray(mesh.material) ? mesh.material.map(coat) : coat(mesh.material);
}

// Kit slots can share the same palette colour. Select by mesh slot and leave
// unrelated parts untouched even when they share the original material.
function fixtureFinishes(world, common) {
  const porcelain = new Set((world.components ?? [])
    .filter(c => c.kind === "basin" || c.kind === "toilet").flatMap(c => c.prefabIds ?? []));
  const cache = new Map();
  return (p, inst) => {
    const ceramic = porcelain.has(p.id) && p.type === "dressing";
    if (!ceramic && !(p.type === "kit_item" && p.item === "furniture")) return;
    const ceramicColor = inst.objects[0]?.children[0]?.material?.color;
    for (const root of inst.objects) root.traverse(o => {
      if (!o.isMesh || !o.material.isMeshToonMaterial || o.material.transparent) return;
      const slot = o.userData.finishSlot;
      const kind = ceramic && ceramicColor && o.material.color.equals(ceramicColor) ? "porcelain"
        : /^(wood|wood_stock|wood_light|door)$/.test(slot) ? "wood"
        : /^(metal|metal_dark|chrome)$/.test(slot) ? "steel" : null;
      if (!kind) return;
      const key = kind + ":" + o.material.uuid;
      if (!cache.has(key)) {
        const coated = new MeshPhongMaterial({ color: o.material.color, side: o.material.side,
          specular: kind === "wood" ? 0x342d24 : 0x576264, shininess: kind === "wood" ? 16 : 32 });
        applyLayers(coated, { kind, local: !ceramic }, common);
        cache.set(key, coated);
      }
      o.material = cache.get(key);
    });
  };
}

// A mounted set owns one packed texture. Use world metres for static surfaces
// and the original mesh UVs on hinged leaves, glass and moving hardware.
export function installSurfaceLayers(world, instances) {
  if (world.outdoor || world.look?.surfaceLayers === false || !world.prefabs?.length) return null;
  const { wear, damp, phase } = surfaceClock(world);
  const describe = surfaceProfiles(world);
  const grain = surfaceGrain();
  const ingress = { value: 0 };
  const common = { uGrain: { value: grain }, uAge: { value: new Vector4(wear, damp, ...phase) }, uIngress: ingress };
  const coatFixture = fixtureFinishes(world, common);
  const seen = new Set();
  function coatProp(o) {
    const mat = o.material;
    const kind = mat?.userData?.h3Surface;
    if (!kind || kind === "floor" || seen.has(mat)) return;
    seen.add(mat);
    applyLayers(mat, { kind }, common);
  }
  world.prefabs.forEach((p, i) => {
    const inst = instances[i];
    if (!inst) return;
    const spec = describe(p);
    if (spec && inst.mesh) finishShell(inst.mesh, spec, common);
    else if (p.type === "kit_item" || p.type === "dressing") coatFixture(p, inst);
    else if (p.type !== "floor_plane") {
      for (const root of inst.objects) root.traverse(coatProp);
    }
  });
  const fallback = ["rain", "storm"].includes(world.sky?.weather ?? world.lighting?.weather) ? 1 : 0;
  function update(state) {
    ingress.value = Math.min(1, Math.max(0, state?.rain ?? fallback));
  }
  update();
  return { update, dispose: () => grain.dispose() };
}
