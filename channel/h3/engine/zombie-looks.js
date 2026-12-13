// First six are the street lineup. The others extend the same wardrobe for featured roles.
// Hair, large shapes and subdued colours are readable even without face detail.
export const STREET_CUTS = 6;
export const ZOMBIE_STYLES = [
  ["swept_crop", "shirt",     "#392823"],
  ["bob",        "shirtlong", "#302425"],
  ["buzz",       "hoodie",    "#302a26"],
  ["messy_zombie","shirt",    "#392b23"],
  ["ponytail",   "jacket",    "#37262a"],
  ["receding",   "shirtlong", "#928c81"],
  ["curly_top",  "coat",      "#281f1c"],
  ["side_part",  "suit",      "#594638"],
  ["pixie",      "dress",     "#412a21"],
  ["slick_back", "jacket",    "#211f21"],
  ["top_bun",    "robe",      "#46302a"],
  ["crop",       "hoodie",    "#6a625b"],
];
export const ZOMBIE_SHIRTS = [
  "#405b77", "#8b473e", "#657052", "#65493b", "#625b74", "#988867", "#515a5e", "#424859",
  "#675457", "#44605e", "#746451", "#566453", "#805e47", "#514e5b", "#596675", "#696057",
];
export const ZOMBIE_SKINS = ["#9cab8e", "#91a38d", "#a7aa90", "#8f9c85"];
const HEIGHTS = [0.94, 0.97, 1, 1.03, 1.06];

export function zombieLook(index, color = ZOMBIE_SHIRTS[index]) {
  const [hair, cut, hairColor] = ZOMBIE_STYLES[index];
  const garment = cut === "shirtlong" ? { shirt: color, sleeves: "long" } : { [cut]: color };
  return { ...garment, hair, hairColor, zTone: index % 4, zCrack: index % 6, zTear: index % 6 };
}

function choose(id, axis, n) {
  let h = 2166136261;
  for (const c of axis + "/" + id) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b);
  return ((h ^ (h >>> 16)) >>> 0) % n;
}

// Only fill missing fields. An authored coat, bald head or height must win over a generated style.
export function completeZombieLook(id, authored, female = false) {
  const pick = (axis, n) => choose(id, axis, n);
  const index = female ? [1, 4, 8, 10][pick("hair", 4)] : [0, 2, 3, 5, 6, 7, 9, 11][pick("hair", 8)];
  const { hair, hairColor, ...garment } = zombieLook(index, ZOMBIE_SHIRTS[pick("color", 16)]);
  const hasTop = ["shirt","hoodie","jacket","coat","overalls","suit","robe","dress"].some(k => authored[k]);
  const hasHead = ["hair","helmet","hardhat","peakedCap","beanie","cap"].some(k => k in authored);
  return {
    ...(!authored.overalls && { trousers: ["#2d3548", "#302e32", "#3a3530"][pick("legs", 3)] }),
    shoes: "#3d3129",
    ...(!hasTop && garment),
    ...(!hasHead && { hair }),
    ...((!hasHead || authored.hair) && { hairColor }),
    zTone: pick("tone", 4), zTear: pick("tear", 6), zCrack: pick("crack", 6),
    height: HEIGHTS[pick("height", HEIGHTS.length)],
    ...authored,
  };
}
