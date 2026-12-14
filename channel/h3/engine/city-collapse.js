import { createKit, mulberry32 } from "../../atlas/kit/kit.mjs";

// Only cut through a broad, upright volume present in the coarse model as well.
// Spires, roof equipment and narrow trim are unreliable height references.
function volumes(parts) {
  return parts.filter(p => p.prim === "box" && !p.rotX && !p.rotY && !p.rotZ &&
    p.lod === 2 && p.size[0] >= 5 && p.size[2] >= 5 && p.size[1] >= 5 &&
    /^(wall_[abc]|trim|concrete|glass|glass_dark|brick|stone)$/.test(p.mat));
}

function cutPart(part, height) {
  const src = part.tris;
  if (src.every(p => p[1] <= height)) return part;
  if (src.every(p => p[1] >= height)) return null;
  const tris = [];
  for (let i = 0; i < src.length; i += 3) {
    const poly = [];
    for (let j = 0; j < 3; j++) {
      const a = src[i+j], b = src[i+(j+1)%3];
      if (a[1] <= height) poly.push(a);
      if ((a[1]-height)*(b[1]-height) < 0) {
        const t = (height-a[1])/(b[1]-a[1]);
        poly.push([a[0]+(b[0]-a[0])*t, height, a[2]+(b[2]-a[2])*t]);
      }
    }
    for (let j = 2; j < poly.length; j++) tris.push(poly[0],poly[j-1],poly[j]);
  }
  return tris.length ? { ...part, tris, nrm: [] } : null;
}

function brokenFloors(kit, shell, y, rnd) {
  const [x,,z] = shell.at, [w,,d] = shell.size;
  const side = rnd() < .5 ? -1 : 1;
  const span = w * (.39 + rnd()*.26);
  const cx = x + side*(w-span)*.5;
  // Kit rotation is about model Y=0. Tilt at the origin before lifting each
  // fragment, otherwise its lateral displacement grows with tower height.
  const block = ([px,py,pz], size, mat, lod = 2, rotZ = 0, rotY = 0) => {
    const part = kit.box([px,0,pz], size, mat, { solid: false, lod, rotZ, rotY, name: "broken storey" });
    part.at[1] = py;
    part.tris = part.tris.map(([a,b,c]) => [a,b+py,c]);
  };
  block([x,y-.08,z], [w+.06,.32,d+.06], "soot");
  // A charred core, broken floor plates and the remains of a partial shear wall.
  block([cx,y+.24,z-.08*d], [span*.59,2.95,d*.57], "soot");
  block([cx,y+3.19,z-.08*d], [span,.29,d*.69], "concrete");
  block([cx+side*.27*span,y+3.48,z-.22*d], [span*.27,1.7,.42], "wall_c");
  block([cx+side*.39*span,y+3.48,z-.075*d], [.35,1.17,d*.32], "wall_b");
  const broken = x - side*span*.5;
  const length = w-span;
  for (let strip = 0; strip < 3; strip++) {
    const drop = 1.15 + rnd()*1.45;
    const width = length * (.69 + rnd()*.31);
    const pivot = broken + side*(length-width)/2;
    block([pivot,y+3.09-drop/2,z+(strip-1)*d*.277], [Math.hypot(width,drop),.35,d*.267],
      strip === 1 ? "wall_c" : "concrete", 2, side*Math.atan(drop/width)*180/Math.PI);
  }
  for (const edge of [-1,1]) for (let i = 0; i < 5; i++) {
    const dx = (w-.6)*(i/4-.5);
    const intact = Math.abs(x+dx-cx) < span/2;
    const h = intact ? 2.95 : .6 + rnd()*2.2;
    const dz = edge < 0 ? -.414*d : .251*d;
    block([x+dx,y+.24,z+dz], [.36,h,.36], "metal_dark", 1);
    if (intact && i%2 === 0) block([x+dx,y+3.48,z+dz], [.26,1.34,.26], "metal_dark", 1, 10*side);
  }
  // Fragments rest on the exposed lip and on the surviving deck, never in the road.
  for (let i = 0; i < 15; i++) {
    const upper = i < 7, width = upper ? span : w;
    const size = Math.min(2.8,width*.31,d*.18) * (.48+rnd()*.52);
    const px = (upper ? cx : x) + (rnd()-.5)*(width-size);
    const pz = z + (upper ? (rnd()-.5)*d*.44 : d*.39);
    block([px,y+(upper ? 3.47 : .23),pz], [size,.28+rnd()*.65,size*.64],
      i%3 ? "concrete" : "metal_dark", 1, rnd()*24-12, rnd()*90);
  }
}

// The result belongs to this tile build. Preserve ground anchors, walks and the plan footprint.
export function collapseStoreys(result, seed) {
  const shells = volumes(result.parts);
  const top = shells.sort((a,b) => (b.at[1]+b.size[1])-(a.at[1]+a.size[1]))[0];
  if (!top || top.at[1]+top.size[1] < 13 || top.size[1] < 8) return false;
  const rnd = mulberry32(seed);
  const lost = Math.min(top.size[1]-2, 7.1 + rnd()*Math.min(18,top.size[1]*.38));
  const height = top.at[1]+top.size[1]-lost;
  if (height < 6) return false;
  const kit = createKit({ lod: result.lod, seed });
  kit.ground(-1);
  for (const shell of shells) {
    if (shell.at[1] < height && shell.at[1]+shell.size[1] > height) brokenFloors(kit,shell,height,rnd);
  }
  const crown = kit.result();
  result.parts = result.parts.map(part => cutPart(part,height)).filter(Boolean).concat(crown.parts);
  result.tris = result.parts.reduce((n,p) => n + p.tris.length/3, 0);
  result.bbox.max[1] = crown.bbox.max[1];
  result.signs = result.signs.filter(s => !s.at || s.at[1] < height);
  return true;
}
