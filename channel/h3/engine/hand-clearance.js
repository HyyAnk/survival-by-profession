// Contact in metres. Rig D's thigh, half-knee and skirt follow different
// bones. Keep the bind-pose indices, never the deformed vertex positions.
import { Matrix4, MathUtils, Vector3 } from "../vendor/three.module.js";

const V=(...p)=>new Vector3(...p);
const world=node=>node.getWorldPosition(V());
const columns=new WeakMap(), profiles=new WeakMap();
const bin=(y,z,step)=>Math.floor(y/step)*1000+Math.floor(z/step);

// The cloth facing forward in the bind pose becomes the lap on sitting.
// Keep the outer sample in each 8 mm cell. Re-skin only those points in the
// solve. The independent diagnostic below includes the full triangles.
function lapIndices(mesh,hip) {
  const index=mesh.skeleton.bones.indexOf(hip);
  if(index<0) return [];
  const g=mesh.geometry;
  if(!columns.has(g)) columns.set(g,new Map());
  const cache=columns.get(g);
  if(cache.has(index)) return cache.get(index);
  const local=mesh.skeleton.boneInverses[index].clone().multiply(mesh.bindMatrix);
  const pos=g.attributes.position, p=V(), grid=new Map();
  for(let i=0;i<pos.count;i++) {
    p.fromBufferAttribute(pos,i).applyMatrix4(local);
    if(Math.abs(p.x)>.11 || p.y>-.055 || p.y<-.48 || p.z<.012) continue;
    const key=bin(p.x,p.y,.008);
    if((grid.get(key)?.height??0)<p.z) grid.set(key,{height:p.z,i});
  }
  const list=Array.from(grid.values(),v=>v.i);
  cache.set(index,list);
  return list;
}

function triangles(g,points,visit) {
  const ix=g.index?.array;
  for(let j=0;j<(ix?.length??points.length);j+=3) {
    const a=points[ix?ix[j]:j], b=points[ix?ix[j+1]:j+1], c=points[ix?ix[j+2]:j+2];
    if(a && b && c) visit(a,b,c);
  }
}

// In the left-hand model X points out of the back of the hand. Project
// both the pad and the thumb into a shared 1 mm underside depth map.
function underside(hand) {
  const key=hand.getObjectByName("pad").geometry;
  if(profiles.has(key)) return profiles.get(key);
  const map=new Map();
  function raster(a,b,c) {
    const by=b.y-a.y,bz=b.z-a.z,cy=c.y-a.y,cz=c.z-a.z;
    const det=by*cz-cy*bz;
    if(Math.abs(det)<1e-13) return;
    const y1=Math.max(a.y,b.y,c.y)*1000,z1=Math.max(a.z,b.z,c.z)*1000;
    for(let y=Math.ceil(Math.min(a.y,b.y,c.y)*1000);y<=y1;y++)
      for(let z=Math.ceil(Math.min(a.z,b.z,c.z)*1000);z<=z1;z++) {
        const dy=y*.001-a.y,dz=z*.001-a.z;
        const u=(dy*cz-dz*cy)/det, v=(dz*by-dy*bz)/det;
        if(u<0 || v<0 || u+v>1) continue;
        const x=a.x+(b.x-a.x)*u+(c.x-a.x)*v;
        const cell=y*1000+z;
        if(x<(map.get(cell)??Infinity)) map.set(cell,x);
      }
  }
  for(const part of ["pad","thumb"]) {
    const g=hand.getObjectByName(part).geometry, pos=g.attributes.position;
    triangles(g,Array.from({length:pos.count},(_,i)=>V().fromBufferAttribute(pos,i)),raster);
  }
  profiles.set(key,map);
  return map;
}

// Signed distance in unscaled hand space. Use the candidate transform when
// fitting, or the displayed hand when checking for a later displacement.
function lapGap(fig,side,hand,transform) {
  const map=underside(hand), inverse=transform.clone().invert();
  const hip=fig["hip"+side], v=V();
  let lift=-Infinity;
  fig.root.traverseVisible(mesh=>{
    if(!mesh.isSkinnedMesh) return;
    const local=inverse.clone().multiply(mesh.matrixWorld);
    for(const i of lapIndices(mesh,hip)) {
      mesh.getVertexPosition(i,v).applyMatrix4(local);
      const bottom=map.get(Math.round(v.y*1000)*1000+Math.round(v.z*1000));
      if(bottom!==undefined) lift=Math.max(lift,v.x-bottom);
    }
  });
  return Number.isFinite(lift)?-lift:null;
}

export function lapClearance(fig,side) {
  const hand=fig.handShape(side,"rest");
  const gap=lapGap(fig,side,hand,hand.matrixWorld);
  return gap===null?null:gap*V().setFromMatrixScale(hand.matrixWorld).x;
}

export function fitLap(fig,side,wrist,q,scale) {
  // First seek after a pose change can precede the renderer's matrix pass.
  // Update the skirt helpers and the garment fold weights along with the leg.
  fig.root.updateMatrixWorld(true);
  const hand=fig.handShape(side,"rest");
  const transform=new Matrix4().compose(wrist,q,hand.scale.clone().multiplyScalar(scale));
  const gap=lapGap(fig,side,hand,transform);
  if(gap!==null) {
    const normal=V(hand.scale.x,0,0).applyQuaternion(q);
    // Allow for sub-cell curvature at the knee and sparse fallback clothing.
    const margin=fig.mountMeta.coat ? .00125 : .00075;
    wrist.addScaledVector(normal,scale*MathUtils.clamp(margin-gap,-.045,.08));
  }
}

// Diagnostic for a settled, visible lap pose. Cast every displayed hand
// vertex onto live triangles along the thigh normal, independently of
// fitLap's bind-pose samples and depth map. Keep it off the render path.
export function measureLapGap(fig,side) {
  if(fig.getHands()[side]!=="rest") return null;
  const shape=fig.handShape(side,"rest");
  if(!shape?.visible || !shape.parent.visible) return null;
  const hip=fig["hip"+side], knee=fig["knee"+side];
  const origin=world(hip), forward=world(knee).sub(origin).normalize();
  const normal=V(0,1,0).projectOnPlane(forward).normalize();
  if(!normal.lengthSq()) return null;
  const frame=new Matrix4().makeBasis(V().crossVectors(normal,forward),normal,forward).setPosition(origin);
  const local=frame.clone().invert(), scale=hip.getWorldScale(V()).x;
  const step=.01*scale, grid=new Map();
  for(const part of ["pad","thumb"]) {
    const mesh=shape.getObjectByName(part), p=mesh.geometry.attributes.position;
    const toLap=local.clone().multiply(mesh.matrixWorld);
    for(let i=0;i<p.count;i++) {
      const v=mesh.getVertexPosition(i,V()).applyMatrix4(toLap);
      const key=bin(v.x,v.z,step);
      if(!grid.has(key)) grid.set(key,[]);
      grid.get(key).push({v,part});
    }
  }
  let hit=null;
  const measure=(v,part,y)=>{
    if(hit && hit.gap<=v.y-y) return;
    hit={gap:v.y-y,part,point:v.clone().applyMatrix4(frame).toArray()};
  };
  fig.root.traverseVisible(mesh=>{
    if(!mesh.isSkinnedMesh) return;
    const index=mesh.skeleton.bones.indexOf(hip);
    if(index<0) return;
    const g=mesh.geometry,p=g.attributes.position, points=new Array(p.count);
    const bind=mesh.skeleton.boneInverses[index].clone().multiply(mesh.bindMatrix);
    const toLap=local.clone().multiply(mesh.matrixWorld), v=V();
    for(let i=0;i<p.count;i++) {
      v.fromBufferAttribute(p,i).applyMatrix4(bind);
      if(Math.abs(v.x)>.17 || v.y>.035 || v.y<-.55) continue;
      mesh.getVertexPosition(i,v).applyMatrix4(toLap);
      if(Math.abs(v.x)>.14*scale || v.y<0 || v.z<.035*scale) continue;
      points[i]=v.clone();
    }
    triangles(g,points,(a,b,c)=>sampleFace(a,b,c,step,grid,measure));
  });
  return hit;
}

function sampleFace(a,b,c,step,grid,measure) {
  const bx=b.x-a.x,bz=b.z-a.z,cx=c.x-a.x,cz=c.z-a.z;
  const det=bx*cz-cx*bz;
  if(Math.abs(det)<1e-13) return;
  const x1=Math.floor(Math.max(a.x,b.x,c.x)/step), z1=Math.floor(Math.max(a.z,b.z,c.z)/step);
  for(let x=Math.floor(Math.min(a.x,b.x,c.x)/step);x<=x1;x++)
    for(let z=Math.floor(Math.min(a.z,b.z,c.z)/step);z<=z1;z++) {
      const cell=grid.get(x*1000+z);
      if(!cell) continue;
      for(const {v,part} of cell) {
        const dx=v.x-a.x,dz=v.z-a.z;
        const u=(dx*cz-dz*cx)/det, w=(dz*bx-dx*bz)/det;
        if(u>=0 && w>=0 && u+w<=1) measure(v,part,a.y+(b.y-a.y)*u+(c.y-a.y)*w);
      }
    }
}
