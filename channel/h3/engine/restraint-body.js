// Secondary displays use separate item ids. Releasing the wrists leaves the
// other attachments untouched. Build the meshes once and read the final rig on seek.
import { CatmullRomCurve3, Group, Mesh, Quaternion, SphereGeometry, TubeGeometry, Vector3 } from "../vendor/three.module.js";

function faceStrip(group, material) {
  const geo = new SphereGeometry(0.223, 26, 6, Math.PI / 2 - 0.54, 1.08, 1.80, 0.31);
  const cloth = material.clone();
  cloth.color.multiplyScalar(0.24);
  const strip = new Mesh(geo, cloth);
  group.add(strip);
  return strip;
}

function torsoLoops(group, material, post) {
  // Narrow around the post, wide enough at the back to clear both chair uprights.
  const rear = post ? [[0.082, -0.26], [0.062, -0.29]] : [[0.214, -0.19], [0.185, -0.227]];
  const side = [[0.108, 0.107], [0.157, 0.045], [0.162, -0.04], ...rear];
  const mirror = side.map(([x, z]) => [-x, z]).reverse();
  const path = [[0, 0.133], ...side, ...mirror].map(([x, z]) => new Vector3(x, 0, z));
  const geo = new TubeGeometry(new CatmullRomCurve3(path, true), 64, 0.008, 8, true);
  for (let i = -1; i <= 1; i++) {
    const mesh = new Mesh(geo, material);
    mesh.rotation.x = i * 0.009;
    mesh.position.y = 0.045 + i * 0.018;
    mesh.castShadow = true;
    group.add(mesh);
  }
}

export function bodyAttachment(site, material) {
  const group = new Group(), pos = new Vector3(), quat = new Quaternion();
  const strip = site === "mouth" ? faceStrip(group, material) : null;
  if (!strip) torsoLoops(group, material, site === "post");
  return {
    group,
    pose(fig, state) {
      const node = site === "mouth" ? fig.head : fig.upperChest;
      if (!node) return null;
      if (strip && fig.alignFace) strip.onBeforeRender = fig.alignFace;
      group.scale.setScalar(fig.root.matrixWorld.getMaxScaleOnAxis());
      node.getWorldPosition(pos);
      node.getWorldQuaternion(quat);
      return { pos, quat, actor: state.actor, mode: state.mode };
    },
  };
}
