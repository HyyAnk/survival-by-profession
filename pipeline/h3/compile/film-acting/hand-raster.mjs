// CPU orthographic inspection of the visible Rig D hand triangles. No film materials,
// lighting, scenery or props. Retain mirrored transforms and animated vertex positions.
import { Matrix3, Matrix4, Vector3 } from "../../../../channel/h3/vendor/three.module.js";

const V = (...v) => new Vector3(...v);
const view = direction => new Matrix4().lookAt(direction, V(), V(0,1,0)).invert();
export const views = [view(V(.18,.26,1)), view(V(1,.36,-.14))];
const light = V(-.35,.65,.68).normalize();
const buffers = new WeakMap();

function projected(mesh, camera) {
  const g=mesh.geometry, n=g.attributes.position.count;
  if (!buffers.has(mesh)) buffers.set(mesh,new Float32Array(n*4));
  const coords=buffers.get(mesh);
  const world=camera.clone().multiply(mesh.matrixWorld);
  const normal=new Matrix3().getNormalMatrix(world);
  const vertex=V(), dir=V();
  for(let i=0;i<n;i++) {
    mesh.getVertexPosition(i,vertex).applyMatrix4(world);
    const index=i*4;
    coords[index]=vertex.x;
    coords[index+1]=-vertex.y;
    coords[index+2]=vertex.z;
    dir.fromBufferAttribute(g.attributes.normal,i).applyNormalMatrix(normal);
    coords[index+3]=.36+.61*Math.max(0,dir.dot(light))+.12*(1-Math.abs(dir.z));
  }
  return {coords,ix:g.index?.array,n};
}

function triangle(frame, p, a, b, c) {
  const {size,depth,shade}=frame;
  const x=p[a], y=p[a+1], dx=p[b]-x, dy=p[b+1]-y, ex=p[c]-x, ey=p[c+1]-y;
  const det=dx*ey-dy*ex;
  if(Math.abs(det)<1e-9) return;
  const x0=Math.max(0,Math.ceil(Math.min(x,p[b],p[c])));
  const x1=Math.min(size-1,Math.floor(Math.max(x,p[b],p[c])));
  const y0=Math.max(0,Math.ceil(Math.min(y,p[b+1],p[c+1])));
  const y1=Math.min(size-1,Math.floor(Math.max(y,p[b+1],p[c+1])));
  for(let j=y0;j<=y1;j++) for(let i=x0;i<=x1;i++) {
    const u=((i-x)*ey-(j-y)*ex)/det;
    const v=((j-y)*dx-(i-x)*dy)/det;
    if(u<0 || v<0 || u+v>1) continue;
    const z=(1-u-v)*p[a+2]+u*p[b+2]+v*p[c+2], k=j*size+i;
    if(z<=depth[k]) continue;
    depth[k]=z;
    shade[k]=Math.min(255,255*((1-u-v)*p[a+3]+u*p[b+3]+v*p[c+3]));
  }
}

export function handRaster(shape,joint,elbow,camera,size=156) {
  const parts=[];
  let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;
  shape.traverseVisible(mesh=>{
    if(!mesh.isMesh) return;
    const part=projected(mesh,camera), p=part.coords;
    parts.push(part);
    for(let i=0;i<p.length;i+=4) {
      x0=Math.min(x0,p[i]); x1=Math.max(x1,p[i]);
      y0=Math.min(y0,p[i+1]); y1=Math.max(y1,p[i+1]);
    }
  });
  if(!parts.length || !Number.isFinite(x0+x1+y0+y1)) throw Error("Missing or invalid visible hand geometry");
  // Fixed reference scale in metres where possible. Fit unusually long claws in-frame.
  const scale=(size-12)/Math.max(.208,x1-x0,y1-y0);
  const ox=(size-1-(x1+x0)*scale)/2, oy=(size-1-(y1+y0)*scale)/2;
  const depth=new Float32Array(size*size).fill(-Infinity), shade=Buffer.alloc(size*size);
  const frame={size,depth,shade};
  for(const {coords:p,ix,n} of parts) {
    for(let i=0;i<p.length;i+=4) {
      p[i]=ox+p[i]*scale;
      p[i+1]=oy+p[i+1]*scale;
    }
    for(let i=0;i<(ix?.length??n);i+=3)
      triangle(frame,p,4*(ix?ix[i]:i),4*(ix?ix[i+1]:i+1),4*(ix?ix[i+2]:i+2));
  }
  let pixels=0;
  for(let i=0;i<depth.length;i++) if(depth[i]!==-Infinity) {
    pixels++;
    if(depth[i]-Math.min(depth[i-1],depth[i+1],depth[i-size],depth[i+size])>.012)
      shade[i]*=.62;
  }
  if(!pixels) throw Error("Empty hand projection");
  const point=node=>{
    const v=node.getWorldPosition(V()).applyMatrix4(camera);
    return [Math.round(ox+v.x*scale),Math.round(oy-v.y*scale)];
  };
  return {shade,pixels,axis:[...point(joint),...point(elbow)]};
}
