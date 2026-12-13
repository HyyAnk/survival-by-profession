import { readFileSync } from "node:fs";
import { hash32, resolvePalette } from "../../../channel/atlas/kit/kit.mjs";

const palette = JSON.parse(readFileSync(new URL("../../../channel/atlas/kit/palette.json", import.meta.url)));
const item = (variant, model = "furniture") => ({ variant, model });
const models = {
  table:item("table"), chair:item("chair"), sofa:item("sofa"), bed:item("bed"),
  cabinet:item("wardrobe"), shelf:item("bookcase"), file_cabinet:item("filing_cabinet"),
  stocked_rack:item("shop_shelf"), computer:item("desktop_pc","workstation"),
  carton:item("cardboard","crate"), bottle:item("water","bottle"),
};

// Actual metres. Depth of an upright wall attachment extends along local +Z.
const sizes = {
  table:[1.4,0.75,0.8], chair:[0.46,0.9,0.48], sofa:[2,0.85,0.9], bed:[1.43,0.61,2.01],
  cabinet:[1.02,2,0.612], shelf:[0.92,1.9,0.37], file_cabinet:[0.47,1.3,0.65],
  stocked_rack:[1.25,1.8,0.9], computer:[0.61,0.455,0.44], carton:[0.5,0.34,0.4], bottle:[0.074,0.24,0.074],
  wall:[3,3,0.16], door:[1,2.12,0.08], window:[1.5,1.2,0.18], ceiling:[4,0.02,4],
  stairs:[1.25,2.8,4.2], rail:[2,1.1,0.08], toilet:[0.44,0.83,0.72], basin:[0.66,0.94,0.52],
  ac:[1,0.32,0.26], socket:[0.13,0.1,0.03], checkout:[1.8,1.3,0.75], fridge:[0.81,1.86,0.73],
  vending:[1.08,1.92,0.88], printer:[0.5,0.32,0.43], notice_board:[1.4,0.9,0.052],
  paper:[0.21,0.01,0.297], dust:[0.86,0.01,0.57], crack:[0.56,0.68,0.01],
};
export const componentKinds = Object.freeze(Object.keys(sizes));
const defaultMaterial = { wall:"wall_a", ceiling:"wall_b", door:"door", toilet:"plastic_white", basin:"plastic_white",
  ac:"plastic_white", socket:"plastic_white", checkout:"wood", notice_board:"wood_light", printer:"plastic_black" };

function dimensions(spec) {
  const { kind, scale = 1 } = spec;
  const base = sizes[kind];
  const result = spec.size === undefined ? base.map(n => n * scale) : spec.size;
  const architectural = ["wall","ceiling","rail","stairs"].includes(kind);
  if (!Number.isFinite(scale) || (spec.scale !== undefined && spec.size !== undefined) ||
      !Array.isArray(result) || result.length !== 3 || result.some((n,i) =>
        !Number.isFinite(n) || n < base[i] * (architectural ? 0.25 : 0.5) || n > base[i] * (architectural ? 8 : 2)))
    throw new Error("Invalid component dimensions " + spec.id);
  if (kind === "door" && (result[0] < 0.85 || result[1] < 2)) throw new Error("Door is too small " + spec.id);
  return result;
}

export function resolveComponent(spec, world, seed) {
  const { room, kind, turn = 0, condition = "new", material, at } = spec;
  const record = world.rooms?.[room];
  if (!record || typeof room !== "string" || typeof spec.id !== "string" || typeof kind !== "string" || !Object.hasOwn(sizes,kind) || !/^[a-zA-Z0-9_-]+$/.test(spec.id || "") ||
      !/^[a-zA-Z0-9_-]+$/.test(room) || room.includes("__") || !Number.isInteger(turn) || turn < 0 || turn > 3)
    throw new Error("Invalid room, kind, turn or id for component " + spec.id);
  const model = models[kind];
  if (!["new","worn","broken","toppled"].includes(condition) ||
      (condition === "toppled" && !model) || (material !== undefined && (typeof material !== "string" || !Object.hasOwn(palette.slots,material))))
    throw new Error("Invalid component condition or palette slot " + spec.id);
  if (!Array.isArray(at) || at.length !== 3 || !at.every(Number.isFinite))
    throw new Error("Invalid XYZ position " + spec.id);
  const [lo, hi] = record.box;
  const id = room + "__" + spec.id;
  const xyz = at.map((v,i) => v + lo[i]);
  const [w,h,d] = dimensions(spec);
  const size = condition === "toppled" ? [w,d,h] : [w,h,d];
  const extent = turn % 2 ? [size[2],size[1],size[0]] : size;
  if (xyz.some((n,i) => n - (i === 1 ? 0 : extent[i]/2) < lo[i]-1e-4 ||
    n + (i === 1 ? extent[i] : extent[i]/2) > hi[i]+1e-4)) throw new Error("Component outside room " + id);
  const roll = hash32(seed + ":" + id);
  const slots = resolvePalette(palette, spec.city ?? world.city?.layout?.split("_")[0], roll);
  const primary = material ?? defaultMaterial[kind] ?? "metal";
  return { id, room, kind, at:xyz, turn, rotY:turn*Math.PI/2, condition, material, size,
    roll, model, slots, color:slots[primary], extent };
}
