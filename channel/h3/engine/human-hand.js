// Rig D, left hand in millimetres. Mirror only the visual group for the right.
// A rounded palm continues into a single bending pad. Grooves never open into
// slots. Only digits with independent motion or a distinct silhouette split off.
import {BufferGeometry, Float32BufferAttribute, Group, Mesh, Vector3, CatmullRomCurve3, MathUtils} from "../vendor/three.module.js";

const V=(...v)=>new Vector3(...v);
const ease=MathUtils.smoothstep;
const cache=new Map();
const round=(v,k)=>Math.sign(v)*Math.abs(v)**k;

function loft(rings) {
  const points=[], indices=[], n=rings[0].length;
  for(const [i,ring] of rings.entries()) for(let j=0;j<n;j++) {
    points.push(...ring[j].multiplyScalar(.001).toArray());
    if(!i) continue;
    const a=(i-1)*n+j, b=(i-1)*n+(j+1)%n;
    indices.push(a,b,a+n,b,b+n,a+n);
  }
  const end=(rings.length-1)*n;
  for(let j=1;j<n-1;j++) indices.push(0,j+1,j);
  // Bridge opposite sides across the thickness, preserving the scalloped tips.
  for(let j=0;j<n/2;j++) {
    const a=end+(3*n/4+j)%n, b=end+(3*n/4+j+1)%n;
    const c=end+3*n/4-j, d=c-1;
    if(a!==c) indices.push(a,b,c);
    if(b!==d) indices.push(b,d,c);
  }
  const g=new BufferGeometry();
  g.setAttribute("position",new Float32BufferAttribute(points,3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

// A transported frame avoids axial flips through a tight bend.
export function digit(path,radius) {
  const curve=new CatmullRomCurve3(path.map(p=>V(...p)));
  // A raised thumb is nearly parallel to Z. Start with a perpendicular frame.
  let axis=Math.abs(curve.getTangent(0).z)>.98?V(1,0,0):V(0,0,1);
  const rings=[];
  function ring(t,advance,r) {
    const d=curve.getTangent(t), p=curve.getPoint(t).addScaledVector(d,advance);
    axis.addScaledVector(d,-axis.dot(d)).normalize();
    const b=V().crossVectors(d,axis);
    rings.push(Array.from({length:20},(_,j)=>{
      const a=Math.PI*j/10;
      return p.clone().addScaledVector(axis,r*Math.cos(a)).addScaledVector(b,r*Math.sin(a));
    }));
  }
  for(let i=0;i<=18;i++) ring(i/18,0,radius*(1.23-.23*i/18));
  for(let i=1;i<=6;i++) ring(1,radius*Math.sin(i*.26),radius*Math.cos(i*.26));
  return loft(rings);
}

const poses={
  open:[.36,[-23,-81,57]], flat:[.04,[-14,-91,47]], spread:[.02,[-19,-67,72]],
  cup:[1.14,[-37,-76,54]], grab:[1.85,[-49,-74,44]],
  grip:[2.57,[-65,-40,20]], fist:[3.52,[-51,-80,5]],
  point:[3.26,[-49,-73,14]], pinch:[1.32,[-71,-92,21]],
  thumb:[3.52,[-2,-45,84]], two:[3.26,[-54,-76,-5]],
  link:[.55,[-25,-80,54]], press:[1.06,[-34,-71,52]], rest:[.21,[-19,-85,49]],
  // A hanging wrist carries the fingers partway closed, with a loose thumb.
  limp:[.73,[-29,-81,46]],
};

function pad(bend,split,handle) {
  const rings=[];
  function slice(x,y,angle,depth,width,k,tip=0) {
    const shift=split*10*ease(k,-.23,.28);
    const w=width-Math.abs(shift);
    const ring=[];
    for(let j=0;j<80;j++) {
      const a=j*Math.PI/40, z=round(Math.sin(a),.8)*w+shift;
      const lane=(z+21)/21;
      const crease=Math.exp(-((lane-Math.round(lane))**2)*62)*ease(k,.07,.42)*(Math.abs(z)<28?1:0);
      const v=depth*round(Math.cos(a),.66)*(1-.18*crease);
      const length=tip*(-8*(z/44)**2-2.1*Math.cos(Math.PI*2*z/21)-.65*crease);
      ring.push(V(x+v*Math.cos(angle)-length*Math.sin(angle),y-v*Math.sin(angle)-length*Math.cos(angle),z));
    }
    rings.push(ring);
  }
  for(const [y,d,w] of [[25,14,15],[21,23,24],[11,27,28],[0,27,29],[-13,24,31],[-27,23,36],[-41,22,41],[-52,20,43]])
    slice(0,y,0,d,w,(Math.abs(Math.min(0,y))-65)/80);
  let x=0,y=-52;
  const length=handle?94:86;
  const angle=t=>bend*(handle?t:.45*t+.55*ease(t,.09,.94));
  for(let i=1;i<=28;i++) {
    const t=i/28, a=angle(t-.5/28);
    x-=Math.sin(a)*length/28;
    y-=Math.cos(a)*length/28;
    slice(x,y,angle(t),20-7*ease(t,0,.8),43-2*t,t-.16,ease(t,.62,1));
  }
  for(let i=1;i<=7;i++) {
    const a=i*.22, l=13*Math.sin(a);
    slice(x-l*Math.sin(bend),y-l*Math.cos(bend),bend,13*Math.cos(a),41-7*(1-Math.cos(a)),1,1);
  }
  return loft(rings);
}

function geometry(name) {
  if(cache.has(name)) return cache.get(name);
  const [angle,tip]=poses[name], closed=angle>1.5;
  const thumb=name==="pinch"?[[-7,-38,27],[-35,-52,43],[-61,-70,37],tip]:
    name==="thumb"?[[-4,-35,24],[-4,-42,46],[-3,-45,65],tip]:
    name==="grip"?[[-6,-26,24],[-28,-18,38],[-53,-22,34],tip]:
    closed?[[-5,-29,24],[-25,-43,40],[-45,-55,40],tip]:
    [[-4,-30,22],[-12,-45,41],[(tip[0]-12)/2,(tip[1]-45)/2,(tip[2]+44)/2],tip];
  const split=name==="link"?1:name==="two"?-2:["point","press"].includes(name)?-1:0;
  const parts={pad:name==="thumb"?geometry("fist").pad:pad(angle,split,name==="grip"),thumb:digit(thumb,13.5)};
  if(name==="two") {
    parts.index=digit([[-2,-49,26],[-4,-79,32],[-5,-111,41],[-7,-140,50]],11);
    parts.middle=digit([[-2,-49,8],[-3,-81,9],[-5,-116,3],[-8,-146,-5]],11.5);
  }
  if(name==="press") {
    parts.index=digit([[-2,-51,26],[-12,-84,32],[-31,-113,34],[-49,-134,34]],11);
    // Oppose the index while carrying a thin case, then open before pressing.
    const opposed=digit([[-6,-30,24],[-34,-45,47],[-63,-62,43],[-77,-89,34]],13.5);
    for(const key of ["position","normal"]) parts.thumb.morphAttributes[key]=[opposed.attributes[key]];
  }
  if(name==="point") parts.index=digit([[-2,-51,27],[-4,-82,31],[-5,-115,33],[-8,-143,32]],11.5);
  if(["pinch","cup","grip"].includes(name)) {
    const open=geometry("open");
    for(const [part,geo] of Object.entries(parts)) for(const key of ["position","normal"])
      geo.morphAttributes[key]=[open[part].attributes[key]];
  }
  cache.set(name,parts);
  return parts;
}

export function humanHands(side,material) {
  const shapes={};
  for(const name of Object.keys(poses)) {
    const node=new Group();
    node.name="human:"+name;
    node.visible=false;
    if(side==="R") node.scale.x=-1;
    for(const [part,geo] of Object.entries(geometry(name))) {
      const m=new Mesh(geo,material);
      m.name=part;
      node.add(m);
    }
    shapes[name]=node;
  }
  return shapes;
}

export function closeHand(fig,side,shape,amount) {
  if(!Number.isFinite(amount)) throw Error("Hand closure requires a finite amount");
  const weight=1-MathUtils.clamp(amount,0,1);
  fig.setHandSide(side,shape);
  for(const mesh of fig.handShape(side,shape).children)
    if(mesh.morphTargetInfluences?.length) mesh.morphTargetInfluences[0]=weight;
}
