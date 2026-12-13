import * as T from "../vendor/three.module.js";

// All attachment offsets are in the local frame of the moving garment bone.
const fit = {
  front:["pelvis",[-.122,.001,.095],.093,.081],
  rear:["pelvis",[-.109,.005,-.104],.107,.091],
  cargo:["hipR",[-.088,-.112,.02],.119,.131],
  jacket:["lowerSpine",[-.115,.044,.132],.126,.107],
  chest:["upperChest",[-.073,.161,.119],.106,.092],
  sling:["pelvis",[-.183,.108,.122],.194,.186],
};
export function pocketPoint(fig, slot) {
  const [bone,offset] = fit[slot];
  return fig[bone].localToWorld(new T.Vector3(...offset));
}
function attach(fig,slot,toonGrad) {
  const [bone,offset,w,h] = fit[slot];
  const group = new T.Group();
  group.name = "loot_pocket_"+slot;
  group.position.set(...offset);
  if (slot==="cargo") group.rotation.y=-Math.PI/2;
  if (slot==="rear") group.rotation.y=Math.PI;
  if (slot==="sling") group.rotation.y=-.5;
  const material = color => toonGrad ? new T.MeshToonMaterial({color,gradientMap:toonGrad}) : new T.MeshStandardMaterial({color});
  const cloth = material(["jacket","chest","sling"].includes(slot) ? "#644f3c" : "#334657");
  const trim = material("#202b33");
  const block = (width,height,depth,y,z,mat) => {
    const m = new T.Mesh(new T.BoxGeometry(width,height,depth),mat);
    m.position.set(0,y,z);
    m.castShadow=true;
    group.add(m);
  };
  const d = slot==="sling" ? .086 : slot==="cargo" ? .05 : .03;
  block(w,h,d,-h/2,-.012,cloth);
  block(w+.002,h*.21,d+.007,-h*.12,-.011,trim);
  block(.018,.027,.007,-h*.19,d/2-.004,cloth);
  fig[bone].add(group);
}

export function mountPockets(figures, entries, toonGrad) {
  const seen = new Set();
  for (const entry of entries) for (const st of entry.states) {
    if (st.mode!=="in_pocket") continue;
    const fig = figures.get(st.actor);
    if (!fig || !Object.hasOwn(fit,st.pocket)) throw new Error("[LOOT] Invalid pocket on "+entry.id);
    const key = st.actor+"/"+st.pocket;
    if (!seen.has(key)) attach(fig,st.pocket,toonGrad);
    seen.add(key);
  }
}
