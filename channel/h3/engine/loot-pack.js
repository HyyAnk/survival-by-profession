import * as T from "../vendor/three.module.js";
import { evalKeys } from "./items.js";

// The origin is the middle of the opening. The pocket and soft gusset swell with fill.
export function makePack(params, toonGrad) {
  const group = new T.Group();
  const mat = color => toonGrad ? new T.MeshToonMaterial({color,gradientMap:toonGrad}) :
    new T.MeshStandardMaterial({color,roughness:.83});
  const canvas = mat(params.color ?? "#87704a"), dark = mat("#312f29"), trim = mat("#493d30");
  const steel = mat("#bdaf89"), lining = mat("#181918");
  const width = .298, depth = .154 + .067*(params.fill ?? 0);
  function box(w,h,d,x,y,z,m) {
    const obj = new T.Mesh(new T.BoxGeometry(w,h,d),m);
    obj.position.set(x,y,z);
    obj.castShadow = true;
    group.add(obj);
    return obj;
  }
  function panel(w,h,d,y,z,m) {
    const s = new T.Shape(), r = Math.min(.034,h/3);
    const a = w/2, b = h/2;
    s.moveTo(-a+r,-b); s.lineTo(a-r,-b); s.quadraticCurveTo(a,-b,a,-b+r);
    s.lineTo(a,b-r); s.quadraticCurveTo(a,b,a-r,b); s.lineTo(-a+r,b);
    s.quadraticCurveTo(-a,b,-a,b-r); s.lineTo(-a,-b+r); s.quadraticCurveTo(-a,-b,-a+r,-b);
    const obj = new T.Mesh(new T.ExtrudeGeometry(s,{depth:d,bevelSegments:3,bevelSize:.009,bevelThickness:.01}),m);
    obj.position.set(0,y,z-d/2);
    obj.castShadow = true;
    group.add(obj);
  }
  panel(width,.362,depth,-.196,0,canvas);
  panel(.247,.15,.048,-.261,-depth/2-.026,trim);
  box(.233,.009,.01,0,-.222,-depth/2-.061,dark);
  box(.018,.024,.007,.088,-.235,-depth/2-.069,steel);
  box(.254,.012,.108,0,-.012,0,lining);
  const lips = [], straps = [];
  for (const s of [-1,1]) {
    lips.push(box(.264,.018,.061,0,0,s*.032,trim));
    box(.027,.277,.012,s*.102,-.19,-depth/2-.011,dark);
    box(.044,.027,.025,s*.102,-.165,-depth/2-.023,steel);
    straps.push(Array.from({length:4},()=>box(.032,1,.012,0,0,0,trim)));
  }
  const slider = box(.021,.023,.038,-.125,.012,0,steel);
  const anchors = {mouth:{pos:[0,0,0]},grip_r:{pos:[0,.012,0]}};
  return {group, params, meta:{id:"bag"}, anchor:k=>anchors[k], result:{bbox:{min:[-.16,-.386,-.17],max:[.16,.025,.17]}},
    fitStraps(fig, worn) {
      const vertical = new T.Vector3(0,1,0);
      for (const [index, links] of straps.entries()) {
        const sign = index ? 1 : -1;
        const local = (x,y,z)=>new T.Vector3(x*sign,y,z);
        const chest = (x,y,z)=>group.worldToLocal(fig.upperChest.localToWorld(local(x,y,z)));
        const points = [
          local(.106,-.055,depth/2),
          local(.108,-.053,.151).lerp(chest(.124,.274,-.042),worn),
          local(.114,-.158,.167).lerp(chest(.127,.24,.092),worn),
          local(.109,-.285,.144).lerp(chest(.136,.012,.126),worn),
          local(.112,-.316,depth/2),
        ];
        for (const [i,link] of links.entries()) {
          const dir = points[i+1].clone().sub(points[i]);
          link.position.lerpVectors(points[i],points[i+1],.5);
          link.scale.y=dir.length()+.006;
          link.quaternion.setFromUnitVectors(vertical,dir.normalize());
        }
      }
    },
    open(v) {
      slider.position.x = -.125 + .25*v;
      lips.forEach((lip,i)=>{lip.position.z = (i?1:-1)*(.032+.035*v); lip.rotation.x = (i?1:-1)*.72*v;});
    }};
}

const packPoints = {
  side:[.365,1.125,.014], front:[.018,1.023,.349],
};
export function packPose(spec, fig, t) {
  const keys = spec.packPath;
  const i = keys.findIndex(k=>k.t>t);
  const a = keys[i<0 ? keys.length-1 : Math.max(0,i-1)], b = keys[i] ?? a;
  const u = a===b ? 0 : Math.max(0,Math.min(1,(t-a.t)/(b.t-a.t)));
  const k = u*u*(3-2*u);
  const posOf = key => key.world ? new T.Vector3(...key.world) :
    key.point === "back" ? fig.upperChest.localToWorld(new T.Vector3(0,.22,-.212)) :
    fig.root.localToWorld(new T.Vector3(...packPoints[key.point]).divideScalar(1.0379));
  const orientation = key => key.point === "back" ? fig.upperChest.getWorldQuaternion(new T.Quaternion())
    : fig.root.getWorldQuaternion(new T.Quaternion()).multiply(new T.Quaternion()
        .setFromAxisAngle(new T.Vector3(0,1,0),key.point === "side" ? -Math.PI/2 : -Math.PI));
  const quat = orientation(a).slerp(orientation(b),k);
  const worn = key => key.world ? 0 : key.point === "side" ? .37 : 1;
  return {pos:posOf(a).lerp(posOf(b),k),quat,mode:"stow",actor:spec.packOwner,mount:"pack",
    worn:worn(a)*(1-k)+worn(b)*k};
}
export function updatePack(entry,t) {
  entry.item.open(evalKeys(entry.spec.zipKeys,t,0));
}
