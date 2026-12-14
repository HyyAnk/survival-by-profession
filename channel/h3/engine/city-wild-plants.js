import * as THREE from "../vendor/three.module.js";
import { mulberry32 } from "../../atlas/kit/kit.mjs";
import { patchRootBeds } from "./city-surface-damage.js";
import { wildPlantSites } from "./city-reclamation.js";

// One bent meadow tuft and one branching shrub, with darker roots and tips
// catching the light. Reuse both meshes across all cells and shot times.
function plantGeometry(woody) {
  const rnd = mulberry32(woody ? 138 : 610), pos = [], colors = [], normals = [];
  function triangle(a,b,c,lo,hi) {
    pos.push(...a,...b,...c);
    for (const point of [a,b,c]) {
      const t = point === a ? lo : hi;
      colors.push(t,t,t*.9);
      normals.push(point[0]*.65,.94,point[2]*.65);
    }
  }
  for (let i=0;i<(woody ? 10 : 28);i++) {
    const a = i*2.4, c = Math.cos(a), s = Math.sin(a);
    const at = (x,y,z) => [x*c-z*s,y,z*c+x*s];
    const height = woody ? .5+.95*rnd() : .24+.56*rnd();
    const spread = woody ? .08+.32*rnd() : .09+.22*rnd();
    const w = woody ? .018 : .016+.024*rnd();
    const foot = at(spread*.28,-.035,-w);
    const knee = at(spread*.57,height*.6,w*.7), tip = at(spread,height,0);
    triangle(foot,at(spread*.28,-.035,w),knee,.18,.66);
    triangle(foot,knee,tip,.25,.83+rnd()*.34);
    if (!woody) continue;
    for (let j=0;j<8;j++) {
      const t = .23+j*.103, side = j%2 ? 1 : -1;
      const x = spread*(.28+.72*t), y = height*t;
      const length = .08+.13*rnd(), light = .43+.45*t+.31*rnd();
      const petiole = at(x,y,0), end = at(x+.085,y+.05+rnd()*.12,side*length);
      triangle(petiole,at(x-.05,y+.094,side*length*.5),end,light*.61,light);
      triangle(petiole,end,at(x+.12,y+.064,side*length*.5),light*.54,light*.84);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));
  geo.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));
  geo.setAttribute("normal",new THREE.Float32BufferAttribute(normals,3));
  return geo;
}

function foliageMaterial(toonGrad,time) {
  const mat = new THREE.MeshToonMaterial({gradientMap:toonGrad,side:THREE.DoubleSide,vertexColors:true});
  mat.userData.paintKind = "leaf";
  mat.onBeforeCompile = sh => {
    sh.uniforms.uWildTime = time;
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nuniform float uWildTime;")
      .replace("#include <begin_vertex>",`#include <begin_vertex>
        vec3 centre = instanceMatrix[3].xyz;
        float d = length((modelViewMatrix*vec4(centre,1.)).xyz);
        float gust = sin(1.7*uWildTime+centre.x*.35+centre.z*.22);
        transformed.xz += vec2(.047,.024)*gust*position.y*position.y;
        transformed *= 1.-smoothstep(96.,155.,d);`);
    sh.fragmentShader = sh.fragmentShader.replace("#include <normal_fragment_begin>",
      "#include <normal_fragment_begin>\nnormal=normalize(vNormal);");
  };
  mat.customProgramCacheKey = () => "city:wild:1";
  return mat;
}

export function createWildPlants(root,env,props,walkers) {
  const plants = wildPlantSites(env,props,walkers);
  const batches = new Map(), cells = [], stats = { wildClumps:plants.length, shrubs:0 };
  if (!plants.length) return {stats};
  patchRootBeds(env.ground,plants,env.clear,env.layout.size_m,env.recovery.growth);
  for (const p of plants) {
    const x = Math.floor(p.x/72), z = Math.floor(p.z/72);
    const key = [x,z,p.woody].join("/");
    if (!batches.has(key)) batches.set(key,[]);
    batches.get(key).push(p);
    if (p.woody) stats.shrubs++;
  }
  const material = foliageMaterial(env.toonGrad,env.fireTime);
  const shrub = plantGeometry(true), tuft = plantGeometry(false);
  const matrix = new THREE.Matrix4(), scale = new THREE.Vector3(), color = new THREE.Color();
  const olive = new THREE.Color("#88933e"), straw = new THREE.Color("#c3a85a");
  for (const plants of batches.values()) {
    const woody = plants[0].woody;
    const mesh = new THREE.InstancedMesh(woody ? shrub : tuft,material,plants.length);
    mesh.name = woody ? "city:shrub" : "city:meadow";
    mesh.visible = false;
    mesh.receiveShadow = true;
    const centres = new THREE.Box3();
    plants.forEach((p,i) => {
      centres.expandByPoint(p);
      mesh.setMatrixAt(i,matrix.makeRotationY(p.angle).scale(scale.setScalar(p.scale)).setPosition(p.x,p.y,p.z));
      color.set(woody ? "#395525" : "#50652a").lerp(woody ? olive : straw,p.tone**1.5);
      mesh.setColorAt(i,color);
    });
    // The override mask cannot reproduce wind or distance fade. Like lawn tufts,
    // omit these thin blades from the ink pass entirely.
    mesh.computeBoundingSphere();
    env.noInk.push(mesh);
    cells.push({mesh,centres});
    root.add(mesh);
  }
  function update(pos) {
    // Match the vertex fade at the instance origins, including steep slopes.
    for (const {mesh,centres} of cells) mesh.visible = centres.distanceToPoint(pos) < 155;
  }
  return {stats,update};
}
