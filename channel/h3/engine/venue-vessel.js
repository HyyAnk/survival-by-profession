// The actors, cameras and collision solve share the vessel's local coordinates.
// Apply the inverse transport frame to exterior geometry, including the horizon.
import * as THREE from "../vendor/three.module.js";
import { vehicleFrame, IS_AIRCRAFT, IS_WATERCRAFT } from "./motion-vehicle.js";

export function vesselSpec(spec) {
  const { kind, vehicle, offset = [0, kind === "aircraft" ? 2 : 4, 0] } = spec;
  if (!["aircraft","ship","platform"].includes(kind) || !Array.isArray(offset) ||
      offset.length !== 3 || !offset.every(Number.isFinite)) throw new Error("Invalid vessel or local offset");
  if (kind === "platform") {
    if (vehicle) throw new Error("An offshore platform is fixed");
    return { ...spec, offset };
  }
  if (!vehicle || !(kind === "ship" ? IS_WATERCRAFT(vehicle) : IS_AIRCRAFT(vehicle)))
    throw new Error("Transport type does not match vessel");
  if (!Array.isArray(vehicle.path) || !vehicle.path.length || vehicle.path.some((k,i) =>
    !Number.isFinite(k.t) || (i && k.t <= vehicle.path[i-1].t) || !Array.isArray(k.pos) ||
    ![2,3].includes(k.pos.length) || !k.pos.every(Number.isFinite))) throw new Error("Invalid transport keyframes");
  return { ...spec, offset };
}

export function exteriorFrame(spec, t) {
  const { pos, quat } = spec.vehicle ? vehicleFrame(spec.vehicle, t)
    : { pos:new THREE.Vector3(), quat:new THREE.Quaternion() };
  const inverse = quat.clone().invert();
  const position = pos.clone().negate().applyQuaternion(inverse).sub(new THREE.Vector3(...spec.offset));
  position.y -= spec.elevation ?? 0;
  return { position, quaternion:inverse, origin:pos };
}

function horizonMarks(air) {
  const geometry = air ? new THREE.IcosahedronGeometry(1,1) : new THREE.BoxGeometry(1,1,1);
  const material = new THREE.MeshBasicMaterial({ color:air ? 0xe7edef : 0x91b8bb });
  const marks = new THREE.InstancedMesh(geometry,material,air ? 96 : 640);
  const temp = new THREE.Object3D();
  const delta = air ? 660 : 180;
  const hash = i => ((Math.sin(i*193.31)*58381.34)%1+1)%1;
  for (let i=0;i<marks.count;i++) {
    temp.position.set((hash(i+1)-0.5)*delta,air ? -56+hash(i+12)*83 : 0.02,(hash(i+2)-0.5)*delta);
    if (air) temp.scale.set(11+hash(i+5)*24,2+hash(i+8)*6,8+hash(i+2)*12);
    else temp.scale.set(0.5+hash(i+5)*3,0.022,0.06+hash(i+4)*0.14);
    temp.updateMatrix();
    marks.setMatrixAt(i,temp.matrix);
  }
  return { marks, delta };
}

export function movingExterior(scene, spec) {
  const air = spec.kind === "aircraft";
  const group = new THREE.Group();
  group.name = "venue-exterior";
  const { marks, delta } = horizonMarks(air);
  const tiles = new THREE.Group();
  for (let i=-1;i<=1;i++) for (let j=-1;j<=1;j++) {
    const tile = marks.clone();
    tile.position.set(i*delta,0,j*delta);
    tiles.add(tile);
  }
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(12000,12000),
    new THREE.MeshBasicMaterial({ color:air ? 0x788e7c : 0x3c788e, side:THREE.DoubleSide }));
  ground.rotation.x = -Math.PI/2;
  group.add(ground,tiles);
  scene.add(group);
  const cloudY = air ? Math.max(90,exteriorFrame(spec,0).origin.y) : 0;
  const level = air ? 0 : spec.vehicle?.waterLevel ?? 0;
  return t => {
    const frame = exteriorFrame(spec,t);
    group.quaternion.copy(frame.quaternion);
    group.position.copy(frame.position);
    const { x,z } = frame.origin;
    ground.position.set(x,level,z);
    const tile = v => Math.round(v/delta)*delta;
    tiles.position.set(tile(x),air ? cloudY : level,tile(z));
    group.updateMatrixWorld();
  };
}
