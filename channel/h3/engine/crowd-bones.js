import { Matrix4 } from "../vendor/three.module.js";

const weighted = new WeakMap();
function influencedBones(geometry) {
  if (weighted.has(geometry)) return weighted.get(geometry);
  const indices = geometry.attributes.skinIndex.array;
  const weights = geometry.attributes.skinWeight.array;
  const used = new Set();
  for (let i = 0; i < indices.length; i++) if (weights[i]) used.add(indices[i]);
  weighted.set(geometry, used);
  return used;
}

// A hidden driver has a fixed root and attached skins. Precompute inverse-bind × bind
// once and evaluate only ancestors used by skin, rigid attachments and contact shadows.
// Joint updateMatrix hooks (cloth helpers) still run parent first.
export function compileCrowdBones(fig, parts, skels, rigid) {
  const inv = fig.root.matrixWorld.clone().invert();
  const chain = new Set(), writes = [];
  function include(node) {
    if (!node || node === fig.root || chain.has(node)) return;
    include(node.parent);
    chain.add(node);
  }
  for (const node of [fig.handL, fig.handR, fig.ankleL, fig.ankleR, fig.head]) include(node);
  for (const [skel, { base, mesh }] of skels) {
    const active = new Set();
    for (const p of parts) if (p.mesh.skeleton === skel) {
      for (const b of influencedBones(p.mesh.geometry)) active.add(b);
    }
    for (const b of active) {
      const node = skel.bones[b];
      include(node);
      const bind = skel.boneInverses[b].clone().multiply(mesh.bindMatrix);
      writes.push({ node, bind, offset: (base + b) * 16 });
    }
  }
  for (const [node, b] of rigid) {
    include(node);
    writes.push({ node, offset: b * 16 });
  }
  const matrix = new Matrix4(), nodes = [...chain];
  return (data, row) => {
    for (const node of nodes) {
      if (node.matrixAutoUpdate) node.updateMatrix();
      node.matrixWorld.multiplyMatrices(node.parent.matrixWorld, node.matrix);
    }
    for (const {node, bind, offset} of writes) {
      matrix.multiplyMatrices(inv, node.matrixWorld);
      if (bind) matrix.multiply(bind);
      matrix.toArray(data, row + offset);
    }
  };
}
