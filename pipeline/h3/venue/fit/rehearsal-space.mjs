// Shared metre coordinates. A standing actor is 1.83 m tall with a 54 cm footprint.
export const eye = ([x,y,z]) => [x,y+1.63,z];
export const distance = (a,b) => Math.hypot(...a.map((v,i)=>v-b[i]));
export const mix = (a,b,t) => a.map((v,i)=>v+(b[i]-v)*t);
export const point = p => Array.isArray(p) && p.length===3 && p.every(Number.isFinite);
const radius=.27;

export function bounds(boxes) {
  if (!Array.isArray(boxes) || !boxes.length) throw new TypeError("Missing blockout boxes");
  const seen=new Set();
  return boxes.map(b=>{
    if (!b.id || seen.has(b.id) || !point(b.p) || !point(b.s) || b.s.some(v=>v<=0))
      throw new TypeError("Invalid blockout box "+b.id);
    seen.add(b.id);
    return {...b,min:b.p.map((x,i)=>x-b.s[i]/2),max:b.p.map((x,i)=>x+b.s[i]/2)};
  });
}

// Slab intersection on a finite segment, including thin frames between samples.
export function intersect({min,max},a,b,pad=0) {
  let lo=0,hi=1;
  for (let i=0;i<3;i++) {
    const d=b[i]-a[i], left=min[i]-pad-a[i], right=max[i]+pad-a[i];
    if (Math.abs(d)<1e-10) {
      if (left>0 || right<0) return false;
    } else {
      lo=Math.max(lo,Math.min(left/d,right/d));
      hi=Math.min(hi,Math.max(left/d,right/d));
      if (lo>hi) return false;
    }
  }
  return true;
}

export function blocked(boxes,a,b,ignore) {
  return boxes.find(box=>box.id!==ignore && !(box.transparent===true && box.kind==="glass") && intersect(box,a,b));
}

export function standing(boxes,[x,y,z],outside=false,width=radius*2) {
  let support=outside;
  for (const {id,min,max,kind,walkable} of boxes) {
    const dx=Math.max(min[0]-x,x-max[0]), dz=Math.max(min[2]-z,z-max[2]);
    if (dx>width/2 || dz>width/2) continue;
    if (walkable && dx<=.001 && dz<=.001 && Math.abs(max[1]-y)<=.185) support=true;
    if (max[1]>y+(kind==="tread"?.38:.06) && min[1]<y+1.86) return "obstruction "+id;
  }
  return support ? null : "missing support";
}

export function inspectWalk(boxes,points,entrance,width) {
  if (!Array.isArray(points) || points.length<2 || !points.every(point)) return "missing route";
  for (let j=1;j<points.length;j++) {
    const a=points[j-1],b=points[j],len=distance(a,b);
    if (len>500 || Math.abs(a[1]-b[1])>.2) return "invalid step "+j;
    const n=Math.max(1,Math.ceil(len/.1));
    for (let i=0;i<=n;i++) {
      const p=mix(a,b,i/n);
      const street=entrance && p[2]<entrance.point[2] && distance(p,entrance.point)<=1.1;
      const hit=standing(boxes,p,street,width);
      if (hit) return hit+" at "+p.map(x=>x.toFixed(2)).join(",");
    }
  }
  return null;
}

export function crowdPositions(boxes,room,count,paths) {
  const [[x,y,z],[X,,Z]]=room.box;
  const points=[];
  // Fill usable space near the centre before the perimeter. Keep the rail bed clear.
  const edge=boxes.find(b=>b.kind==="platform_edge" && Math.abs(b.min[1]-y)<.01);
  const axis=(a,b)=>{
    const grid=[];
    for (let i=a+.65;i<b-.65;i+=.85) grid.push(i);
    return grid.sort((i,j)=>Math.abs(i-(a+b)/2)-Math.abs(j-(a+b)/2));
  };
  const columns=axis(x,edge?.min[0]??X),rows=axis(z,Z);
  for (let k=0;k<columns.length+rows.length-1;k++) for (let i=Math.max(0,k-rows.length+1);i<=Math.min(k,columns.length-1);i++) {
    const u=columns[i],v=rows[k-i];
    const p=[u,y,v];
    if (standing(boxes,p)) continue;
    const body={min:[u-.6,y-1.85,v-.6],max:[u+.6,y+1.85,v+.6]};
    if (paths.some(({points})=>points.some((b,i)=>i && intersect(body,points[i-1],b)))) continue;
    points.push(p);
    if (points.length===count) return points;
  }
  return points;
}
