import * as THREE from "../vendor/three.module.js";
import { makeToonGradient, makeScorchShieldTexture } from "../engine/materials.js";
import { makeReviewScene } from "./prop-scene.js";

const views = {
  all: [
    [0, "Chính diện"],
    [-Math.PI / 2, "Góc bên"],
    [0.76, "Góc ¾"],
  ],
  compare: [
    [0.76, "Tư thế gốc", true],
    [0.76, "Hiện tại"],
  ],
  front: [[0, "Chính diện"]],
  side: [[-Math.PI / 2, "Góc bên"]],
  quarter: [[0.76, "Góc ¾"]],
};

export function reviewRenderer(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
  const shared = {
    toonGrad: makeToonGradient(),
    inkMat: new THREE.MeshBasicMaterial({ color: 0x152331 }),
    scorchShieldTex: makeScorchShieldTexture(),
  };
  const scene = new THREE.Scene(),
    camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.01, 20);
  scene.background = new THREE.Color("#c6d3d6");
  scene.add(new THREE.HemisphereLight(0xfffafa, 0xb9c3d0, 1.88));
  for (const [x, y, z, power] of [
    [4, 5, 3, 2.2],
    [-3, 3, -4, 2],
  ]) {
    const light = new THREE.DirectionalLight(0xfff8ec, power);
    light.position.set(x, y, z);
    scene.add(light);
  }
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(50, 50), new THREE.MeshBasicMaterial({ color: 0xb3c4c7 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.01;
  scene.add(floor);
  const markers = [0, 1, 2, 3].map((i) => {
    const marker = new THREE.Mesh(
      new THREE.SphereGeometry(i % 2 ? 0.009 : 0.016, 12, 8),
      new THREE.MeshBasicMaterial({ color: i % 2 ? 0xffad31 : 0x00ad94, depthTest: false }),
    );
    marker.renderOrder = 100 + i;
    scene.add(marker);
    return marker;
  });
  let active, shown, seated, shield;
  function change(config, kit) {
    const next = makeReviewScene(config, shared, kit);
    if (active) {
      scene.remove(active.stage);
      active.stage.traverse((o) => {
        if (o.isSkinnedMesh) o.skeleton.dispose();
        if (o.isMesh) {
          o.geometry.dispose();
          for (const m of [o.material].flat()) m.dispose();
        }
      });
    }
    active = next;
    seated = config.base === "sit_chair";
    shield = config.item === "riot_shield";
    scene.add(next.stage);
  }
  function draw(time, view, close, points) {
    const list = views[view];
    if (shown !== view) {
      document.getElementById("labels").replaceChildren(
        ...list.map(([, label]) => {
          const element = document.createElement("div");
          element.textContent = label;
          return element;
        }),
      );
      shown = view;
    }
    const scale = Math.min(devicePixelRatio, 1.5);
    const width = Math.max(1, Math.round(canvas.clientWidth * scale)),
      h = Math.max(1, Math.round(canvas.clientHeight * scale));
    if (canvas.width !== width || canvas.height !== h) renderer.setSize(width, h, false);
    renderer.setScissorTest(true);
    let info;
    for (const [i, [angle, , before]] of list.entries()) {
      if (!info || view === "compare") info = active.sample(time, before);
      for (const [k, marker] of markers.entries()) {
        const contact = info.points[Math.floor(k / 2)];
        const pos = k % 2 ? contact?.anchor : contact?.palm;
        marker.visible = !!(points && pos);
        if (marker.visible) marker.position.copy(pos);
      }
      const x = Math.round((i * width) / list.length),
        w = Math.round(((i + 1) * width) / list.length) - x;
      const target = close
        ? (info.points[0]?.palm ?? info.center).clone()
        : new THREE.Vector3(shield ? 0.1 : 0, seated ? 0.82 : 1, seated ? -0.15 : 0.13);
      const other = close && shield && info.points[1]?.palm;
      const span = other ? target.distanceTo(other) + 0.32 : 0.84;
      if (other) target.lerp(other, 0.5);
      const vertical = Math.max(
        close ? Math.max(0.85, span) : seated ? 1.94 : 2.27,
        ((close ? span : shield ? 1.88 : 1.58) * h) / w,
      );
      camera.left = (-vertical * w) / h / 2;
      camera.right = -camera.left;
      camera.top = vertical / 2;
      camera.bottom = -camera.top;
      camera.position.copy(target).add(new THREE.Vector3(Math.sin(angle) * 4, 0.48, Math.cos(angle) * 4));
      camera.lookAt(target);
      camera.updateProjectionMatrix();
      renderer.setScissor(x, 0, w, h);
      renderer.setViewport(x, 0, w, h);
      renderer.render(scene, camera);
    }
    return info.flags;
  }
  return { change, draw };
}
