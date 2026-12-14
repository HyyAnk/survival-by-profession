import * as THREE from '../../vendor/three.module.js';
import { decks } from './decks.js';
import { network } from './network.js';
import { traffic } from './traffic.js';
import { operation, flood } from './state.js';
const palette = {
  water: '#427980',
  warning: '#d96b31',
  concrete: '#a3a198',
  edge: '#d0cbbd',
  girder: '#69787b',
  steel: '#46565b',
  asphalt: '#545a60',
  amber: '#ebb75f',
  paint: '#eee8d5',
  lamp: '#ffe6aa',
};
export function renderJunction({ junction, roads }, ground, toon, kit, colors, disaster) {
  const exclusions = roads.map((r) => ({ width: r.w, line: r.line.map(([x, z]) => [x, 0, z]) }));
  if (junction.tunnel) exclusions.push({ ...junction.tunnel, width: 21 });
  const out = decks(junction.decks, ground.heightAt, exclusions);
  const state = operation(junction, disaster);
  if (state.mode === 'flood' && junction.tunnel) flood(out, junction.tunnel);
  let tris = 0;
  for (const [slot, data] of Object.entries(out.meshes)) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(data, 3));
    g.computeVertexNormals();
    const mesh = new THREE.Mesh(
      g,
      toon(slot === 'lamp' ? (state.blackout ? '#43484a' : (colors.lamp_glow ?? palette.lamp)) : palette[slot]),
    );
    mesh.name = 'junction:' + slot;
    mesh.castShadow = slot !== 'lamp';
    mesh.receiveShadow = true;
    ground.group.add(mesh);
    tris += data.length / 9;
  }
  const net = network(junction, state.closed);
  const cars = traffic(
    ground.group,
    state.mode === 'abandoned' ? network(junction) : net,
    kit,
    colors,
    toon,
    state.mode,
  );
  if (cars?.parked) out.colliders.push(...cars.parked);
  ground.stats.junction = {
    tris,
    piers: out.colliders.filter((c) => c.model === 'pier').length,
    cars: cars?.count ?? 0,
  };
  ground.stats.tris += tris;
  return { state, colliders: out.colliders, ...net, setTime: cars?.setTime };
}
