import * as THREE from "../vendor/three.module.js";
import { populationPlan, walkerAt } from "./city-population.js";
import { createWildPlants } from "./city-wild-plants.js";
import { walkerBounds, walkerRange } from "./city-disaster-lod.js";
import { createShelters } from "./city-shelters.js";

async function buildWalkers(scene, members, { toonGrad, inkMat, scorchShieldTex }) {
  const { createCrowdRenderer } = await import("./crowd.js");
  const { CS_IDLE, CS_SHAMBLE } = await import("./crowd-sim.js");
  const events = members.map(() => ({ alive:true, visible:true, charAmt:0, emberAmt:0 }));
  const inRange = members.map(walkerBounds);
  const eye = new THREE.Vector3();
  const crowdSim = {
    members, count:members.length,
    specs:[{ kind:"zombie", maxNear:0, midDist:32, lodDist:[6,walkerRange] }],
    evalMember(i,t) {
      const ev = events[i];
      ev.visible = inRange[i](eye);
      if (!ev.visible) return ev;
      walkerAt(members[i],t,ev);
      ev.state = ev.walking ? CS_SHAMBLE : CS_IDLE;
      ev.prevState = ev.walking ? CS_IDLE : CS_SHAMBLE;
      return ev;
    },
  };
  const renderer = await createCrowdRenderer({ scene, crowdSim, toonGrad, inkMat, scorchShieldTex, cinematic:true });
  return (t, camera, pixels) => {
    eye.copy(camera.position);
    renderer.apply(t, eye, camera, pixels);
  };
}

// Ambient figures stay in layout space, even when the Film stage is translated
// and rotated. They never consume actor slots in the director's scripted crowd.
export async function createCityPopulation(env) {
  const root = new THREE.Group();
  root.name = "city:population";
  const places = [...env.tiles.values()].flatMap(t => t.items);
  const props = places.filter(p => p.prop);
  const members = populationPlan({ ...env, props });
  const updateWalkers = members.length ? await buildWalkers(root,members,env) : null;
  const shelters = createShelters(root,places,env);
  const plants = createWildPlants(root,env,props,members);
  const bySite = {};
  for (const m of members) bySite[m.kind] = (bySite[m.kind] ?? 0)+1;
  const local = new THREE.PerspectiveCamera();
  local.matrixAutoUpdate = false;
  function update(t,camera,inverse,preview) {
    if (!updateWalkers && !plants.update) return;
    camera.updateMatrixWorld();
    local.matrix.multiplyMatrices(inverse,camera.matrixWorld);
    local.matrixWorldNeedsUpdate = true; // The LOD selector updates this camera from our explicit matrix.
    local.projectionMatrix.copy(camera.projectionMatrix);
    local.near = camera.near;
    local.position.setFromMatrixPosition(local.matrix);
    plants.update?.(local.position);
    updateWalkers?.(t,local,preview ? 720 : 1080);
  }
  if (root.children.length) env.group.add(root);
  return { update, stats:{ zombies:members.length, zombiesBySite:bySite, ...shelters, ...(env.recovery && plants.stats) } };
}
