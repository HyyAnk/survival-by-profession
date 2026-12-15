import { HEADWEAR } from "./wardrobe-accessories.js";

// Each outfit is a set of ordinary rig D fields shared by the compiler, asset planner and renderer.
export const OUTFITS = {
  doctor: { coat:"#e7e9de", trousers:"#42596a", shoes:"#39393b", lanyard:"#285674", trim:"coat" },
  nurse: { shirt:"#428b91", trousers:"#36777e", shoes:"#dedcd1", trim:"scrubs" },
  medic: { shirt:"#587cb1", trousers:"#486996", shoes:"#c8d2df", trim:"scrubs" },
  patient: { dress:"#b1cfd1", shoes:"#758a90", trim:"gown" },
  fireCrew: { jacket:"#a37339", trousers:"#896437", hardhat:"#ac3624", shoes:"#252931", trim:"turnout" },
  fireCoat: { jacket:"#3e4650", trousers:"#393e47", shoes:"#27252a", trim:"turnout" },
  duty: { shirt:"#2b4363", trousers:"#28364c", shoes:"#302d30", trim:"duty" },
  officer: { shirt:"#ced8e2", trousers:"#29394f", tie:"#263954", trim:"duty", shoes:"#292831" },
  office: { shirt:"#9bb3ca", sleeves:"long", trousers:"#303848", tie:"#763d41", shoes:"#413131", trim:"shirt" },
  blouse: { dress:"#dbcec1", shoes:"#463b40", trim:"skirt" },
  executive: { suit:"#3a4154", shirt:"#f1eee4", tie:"#853f45", trousers:"#33394a", shoes:"#32262c" },
  formal: { dress:"#765062", shoes:"#3b303b", trim:"belt" },
  polo: { shirt:"#758575", trousers:"#65544b", shoes:"#543e33", trim:"shirt" },
  pajamas: { shirt:"#8493ac", sleeves:"long", trousers:"#73829a", shoes:"#554856", trim:"pajamas" },
  housecoat: { robe:"#99635e", shoes:"#62443f", trim:"belt" },
  sleepwear: { shirt:"#bba08c", trousers:"#666876", shoes:"#594d51" },
  everyday: { shirt:"#996052", trousers:"#394557", shoes:"#3e3131" },
  casual: { hoodie:"#697758", trousers:"#3e414a", shoes:"#484137" },
  commuter: { jacket:"#575479", trousers:"#363546", shoes:"#302f33" },
  maintenance: { overalls:"#52656e", sleeves:"long", shoes:"#312a27" },
  security: { shirt:"#48617d", trousers:"#232e40", peakedCap:"#23344c", tie:"#242633", shoes:"#292629" },
  cleaner: { shirt:"#577f79", apron:"#bdc5b4", trousers:"#47595e", shoes:"#343b3d" },
};

export const TOPS = ["overalls","hoodie","jacket","suit","coat","robe","dress","shirt"];

// Compare the actual garment mesh. Dye, hair, trim and the role name do not count.
export function garmentCut(look) {
  const top = TOPS.find(key => look[key]) ?? "shirt";
  return top === "shirt" && look.sleeves === "long" ? "shirtlong" : top;
}

export function withGarmentCut(look, cut) {
  if (!cut || garmentCut(look) === cut) return look;
  if (cut !== "shirtlong" && !TOPS.includes(cut)) throw new RangeError("Unknown garment cut: " + cut);
  const result = { ...look };
  const colour = look[TOPS.find(key => look[key])] ?? "#485564";
  for (const key of TOPS) delete result[key];
  result[cut === "shirtlong" ? "shirt" : cut] = colour;
  if (cut === "shirtlong" || cut === "shirt") result.sleeves = cut === "shirtlong" ? "long" : "short";
  else delete result.sleeves;
  if (!result.trousers && !["dress", "robe", "overalls"].includes(cut)) result.trousers = "#394557";
  // Resolved fields already hold the uniform's colours, insignia and accessories.
  if (result.outfit && !OUTFITS[result.outfit][cut === "shirtlong" ? "shirt" : cut]) delete result.outfit;
  return result;
}

export function outfitLook(cfg) {
  if (cfg.outfit == null) return cfg;
  if (!Object.hasOwn(OUTFITS, cfg.outfit)) throw new RangeError("Unknown outfit: " + cfg.outfit);
  const defaults = { ...OUTFITS[cfg.outfit] };
  const custom = TOPS.find(key => cfg[key] && key !== "shirt");
  if (custom && !defaults[custom]) {
    for (const key of TOPS) delete defaults[key];
    for (const key of ["sleeves","tie","apron","trim"]) delete defaults[key];
    if (custom === "overalls" || custom === "dress") delete defaults.trousers;
  }
  if (HEADWEAR.some(key => cfg[key])) for (const key of HEADWEAR) delete defaults[key];
  return { clothingDamage:0, ...defaults, ...cfg };
}
