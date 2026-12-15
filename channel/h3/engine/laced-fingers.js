// A closed pair needs alternating fingers. Keep this geometry local to the
// two cup shapes that were explicitly asked to interlace.
import { Group, Mesh, MathUtils } from "../vendor/three.module.js";
import { digit } from "./human-hand.js";

const installed=new WeakMap();
const names=["index","middle","ring","little"];
let parts;

function palm(geo) {
  const g=geo.clone();
  g.morphAttributes={};
  const p=g.attributes.position;
  // Preserve the whole cuff and heel. Round the knuckles into four roots.
  for(let i=0;i<p.count;i++) {
    const y=p.getY(i);
    if(y>=-.052) continue;
    const t=MathUtils.clamp((-y-.052)/.091,0,1);
    p.setXYZ(i,p.getX(i)*(1-t),-.052-.017*Math.sin(t*Math.PI/2),p.getZ(i));
  }
  g.computeVertexNormals();
  return g;
}

function curled(open,closed,radius) {
  const g=digit(open,radius),b=digit(closed,radius);
  for(const k of ["position","normal"]) g.morphAttributes[k]=[b.attributes[k]];
  return g;
}

function fingers(pad) {
  const shapes={palm:palm(pad.geometry)};
  for(const [i,name] of names.entries()) {
    const z=(1.5-i)*21, lane=(1.5-i)*30;
    const end=[129,137,134,120][i], reach=[65,73,71,59][i];
    shapes[name]=curled([[0,-52,z],[-3,-78,lane],[-7,-107,lane],[-14,-end,lane]],
      [[0,-52,z],[-5,-79,lane],[-31,-92,lane],[-55,-89,lane],[-reach,-77,lane]],i===3?6.3:6.65);
  }
  shapes.thumb=curled([[-4,-30,22],[-12,-43,41],[-15,-54,51],[-16,-65,57]],
    [[-4,-30,22],[-11,-40,43],[-14,-49,52],[-16,-61,60]],12);
  return shapes;
}

export function laceSkin(fig,side) {
  const shape=fig.handShape(side,"cup");
  if(installed.has(shape)) return installed.get(shape);
  const pad=shape.getObjectByName("pad"),thumb=shape.getObjectByName("thumb");
  const digits=new Group();
  digits.name="interlace";
  digits.visible=false;
  parts??=fingers(pad);
  for(const [name,geo] of Object.entries(parts)) {
    const mesh=new Mesh(geo,pad.material);
    mesh.name=name;
    digits.add(mesh);
  }
  shape.add(digits);
  const display=(amount,scale=1)=>{
    digits.visible=amount!==null;
    pad.visible=thumb.visible=!digits.visible;
    if(!digits.visible) return;
    digits.scale.setScalar(scale);
    for(const mesh of digits.children)
      if(mesh.morphTargetInfluences?.length) mesh.morphTargetInfluences[0]=amount;
  };
  installed.set(shape,display);
  return display;
}
