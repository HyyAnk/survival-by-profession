// The edge digit leaves the grouped pad only for a link. Keep one mesh per
// participating hand and resample the same rest curve on every seek.
import { Mesh, MathUtils } from "../vendor/three.module.js";
import { digit } from "./human-hand.js";

const rest=[[-3,-51,-23],[-4,-76,-31],[-9,-99,-32],[-16,-119,-32],[-22,-132,-31]];
const controllers=new WeakMap();
const hooks={
  L:[[-3,-51,-23],[-3,-77,-32],[2,-101,-40],[0,-118,-57],[-17,-118,-65]],
  R:[[-3,-51,-23],[-6,-77,-32],[-15,-99,-42],[-31,-111,-57],[-49,-106,-64]],
};

export function fingerSkin(node,side) {
  if(!node?.getObjectByName("pad")) throw Error("Link requires a grouped human hand");
  if(controllers.has(node)) return controllers.get(node);
  const mesh=new Mesh(digit(rest,10.9),node.getObjectByName("pad").material);
  mesh.name="little";
  node.add(mesh);
  let last=0;
  const pose=amount=>{
    if(!Number.isFinite(amount)) throw Error("Finger curl requires a finite amount");
    amount=MathUtils.clamp(amount,0,1);
    if(amount===last) return;
    last=amount;
    const path=rest.map((p,i)=>p.map((v,j)=>MathUtils.lerp(v,hooks[side][i][j],amount)));
    const next=digit(path,10.9);
    for(const key of ["position","normal"]) {
      const attr=mesh.geometry.attributes[key];
      attr.array.set(next.attributes[key].array);
      attr.needsUpdate=true;
    }
    mesh.geometry.computeBoundingSphere();
    next.dispose();
  };
  controllers.set(node,pose);
  return pose;
}
