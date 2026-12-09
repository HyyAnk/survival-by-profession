// Base meshes for the garments that Blender sculpts on top of the engine's one-piece skins (build_assets.py
// runs this itself): the engine's own distance-field garment for one rig variant, in the A-pose it is bound in,
// meshed finer than the engine does at run time. Rig coordinates (x = the figure's left, y = up, z = front).
//
//   node pipeline/h3/blender/export_skin_base.mjs <out dir> [variant = d] [garment …  (default: all)]
//
// Writes <out dir>/<garment>_<variant>.json  { positions: [x, y, z, …], indices: [a, b, c, …], meta }:
//   hoodie    without its hood lump (the sculpted hood is fused on in Blender)
//   tee, shirtlong, coat, jacket, robe, coverall, trousers    the `sculpt` bases (skinmesh.js): hollow sleeve
//                          mouths / hem / cuffs; coat, jacket and robe with the skirt around both legs and a
//                          stand collar; the coverall as one piece from collar to ankle
// meta = the measures of the variant that the fold functions need (leg length, ankle and cuff heights).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const out = path.resolve(process.argv[2] || path.join(repo, "pipeline/h3/blender/base"));
const vk = process.argv[3] || "d";
const only = process.argv.slice(4);
const imp = (p) => import(pathToFileURL(path.join(repo, p)).href);
const { skinGeometry, APOSE } = await imp("channel/h3/engine/skinmesh.js");
const { RIG3_VARIANTS } = await imp("channel/h3/engine/rig3.js");
const V = RIG3_VARIANTS[vk];
if (!V || !V.sdf) throw new Error(`variant "${vk}" has no one-piece skins`);

const legLen = 0.44 * V.legK;
const ankleY = 0.88 - 2 * legLen * Math.cos(APOSE.hipZ);
const meta = { legLen, ankleY, cuffY: ankleY + 0.085, hipZ: APOSE.hipZ, shZ: APOSE.shZ, arm: V.arm, leg: V.leg };
const BASES = {
  hoodie: ["hoodie", { hood: false, h: 0.005 }],
  tee: ["tee", { sculpt: true, h: 0.004 }],
  coat: ["coat", { sculpt: true, h: 0.004 }],
  trousers: ["trousers", { sculpt: true, h: 0.004 }],
  jacket: ["jacket", { sculpt: true, h: 0.004 }],
  suit: ["suit", { sculpt: true, h: 0.004 }],
  robe: ["robe", { sculpt: true, h: 0.004 }],
  dress: ["dress", { sculpt: true, h: 0.004 }],
  shirtlong: ["shirtlong", { sculpt: true, h: 0.004 }],
  coverall: ["coverall", { sculpt: true, h: 0.004 }],
};

fs.mkdirSync(out, { recursive: true });
const round = (a) => Array.from(a, (v) => Math.round(v * 1e5) / 1e5);
for (const name of only.length ? only : Object.keys(BASES)) {
  if (!BASES[name]) throw new Error(`no base "${name}" (${Object.keys(BASES).join(", ")})`);
  const [kind, opts] = BASES[name];
  const geo = skinGeometry(vk, V, kind, false, null, opts);
  const file = path.join(out, `${name}_${vk}.json`);
  fs.writeFileSync(file, JSON.stringify({ positions: round(geo.attributes.position.array), indices: Array.from(geo.index.array), meta }));
  console.log(`[BASE] ${path.basename(file)}  ${geo.attributes.position.count} verts`);
}
