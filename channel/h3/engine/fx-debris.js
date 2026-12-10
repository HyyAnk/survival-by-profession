import * as THREE from "../vendor/three.module.js";

/**
 * Shared debris (docs/h3-fx-roadmap.md F5): rubble, bricks, glass shards, wood splinters — one InstancedMesh per kind,
 * every piece closed-form in t (render workers seek out of order): a throw arc → one bounce → a short slide → rest.
 * Flat pieces (brick, glass, wood) turn to lie flat as they land; rubble keeps the turn it landed with.
 * Debris always lives on the scene root, never inside a prefab (a cutaway that hides a prefab must not hide what flew off).
 *
 *   const deb = createDebris({ scene, noInk });
 *   deb.add("brick", { t, p0: [x, y, z], v: [vx, vy, vz], ground: 0, scale: [sx, sy, sz], q0, spin, axis, color, yawRest });
 *   deb.build();  …  deb.apply(t) each frame
 */
const G = 9.81;
const KINDS = {
  rubble: { flat: false, geo: () => new THREE.DodecahedronGeometry(0.62, 0), mat: () => new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, flatShading: true }) },
  brick: { flat: true, geo: () => new THREE.BoxGeometry(1, 1, 1), mat: () => new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }) },
  wood: { flat: true, geo: () => new THREE.BoxGeometry(1, 1, 1), mat: () => new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 }) },
  glass: {
    flat: true,
    geo: () => {
      // a thin jagged triangle in the XZ plane (its thin axis = Y): scale x / z = its size, y = its thickness
      const t = [[0.62, 0.05], [-0.4, 0.52], [-0.28, -0.56]];
      const pos = [], idx = [];
      for (const y of [0.5, -0.5]) for (const [x, z] of t) pos.push(x, y, z);
      idx.push(0, 2, 1, 3, 4, 5); // top, bottom
      for (let i = 0; i < 3; i++) {
        const j = (i + 1) % 3;
        idx.push(i, j, 3 + j, i, 3 + j, 3 + i);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setIndex(idx);
      g.computeVertexNormals();
      return g;
    },
    mat: () => new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.12, metalness: 0.0, transparent: true, opacity: 0.38, side: THREE.DoubleSide, depthWrite: false }),
  },
};

export function createDebris({ scene, noInk }) {
  const sets = Object.fromEntries(Object.keys(KINDS).map((k) => [k, []]));
  const meshes = {};
  const _yAxis = new THREE.Vector3(0, 1, 0), _xAxis = new THREE.Vector3(1, 0, 0);

  /** one piece; returns its rest { pos: [x, y, z], t } (where and when it lies still — glints, scorch, foley read it) */
  const customs = []; // { p, mesh } — a piece with its own shape (a Voronoi glass cell, half a board)
  function add(kind, d) {
    const K = kind === "mesh" ? { flat: d.flat ?? true } : KINDS[kind];
    if (!K) throw new Error(`[H3 fx] unknown debris kind "${kind}"`);
    const [sx, sy, sz] = d.scale;
    const half = d.half ?? (K.flat ? sy * 0.5 : Math.max(sx, sy, sz) * 0.32);
    const gy = (d.ground ?? 0) + half;
    const y0 = Math.max(d.p0[1], gy + 0.001);
    const vh = Math.hypot(d.v[0], d.v[2]), dir = vh > 1e-6 ? [d.v[0] / vh, d.v[2] / vh] : [1, 0], vy = d.v[1];
    const t1 = (vy + Math.sqrt(vy * vy + 2 * G * (y0 - gy))) / G;
    const bounce = d.bounce ?? (kind === "glass" ? 0.12 : kind === "brick" ? 0.22 : 0.28);
    const vyb = bounce * (G * t1 - vy), vhb = vh * (kind === "glass" ? 0.35 : 0.45), t2 = (2 * vyb) / G;
    const v3 = vhb * 0.5, t3 = d.slide ?? (kind === "glass" ? 0.25 : 0.35);
    const q0 = d.q0 ? d.q0.clone() : new THREE.Quaternion();
    const axis = d.axis ? new THREE.Vector3(...d.axis).normalize() : new THREE.Vector3(Math.sin(t1 * 91.7), Math.cos(t1 * 37.3), Math.sin(t1 * 53.1 + 1)).normalize();
    const p = { t: d.t, p0: [d.p0[0], y0, d.p0[2]], dir, vh, vy, t1, vyb, vhb, t2, v3, t3, gy, q0, axis, spin: d.spin ?? 9, scale: d.scale, color: d.color || [0.08, 0.075, 0.07], flat: K.flat, qRest: null };
    if (K.flat) {
      const yaw = d.yawRest ?? t1 * 47.3;
      p.qRest = new THREE.Quaternion().setFromAxisAngle(_yAxis, yaw);
      if (d.flip) p.qRest.multiply(new THREE.Quaternion().setFromAxisAngle(_xAxis, Math.PI));
    }
    if (kind === "mesh") {
      d.mesh.matrixAutoUpdate = false;
      d.mesh.visible = false;
      d.mesh.frustumCulled = false;
      scene.add(d.mesh);
      customs.push({ p, mesh: d.mesh, hideAt: d.hideAt ?? null });
    } else sets[kind].push(p);
    const hRest = vh * t1 + vhb * t2 + v3 * t3 * 0.5;
    return { pos: [p.p0[0] + dir[0] * hRest, gy, p.p0[2] + dir[1] * hRest], t: d.t + t1 + t2 + t3 };
  }

  function build() {
    for (const [kind, list] of Object.entries(sets)) {
      if (!list.length) continue;
      const K = KINDS[kind];
      const m = new THREE.InstancedMesh(K.geo(), K.mat(), list.length);
      const c = new THREE.Color();
      list.forEach((p, i) => m.setColorAt(i, c.setRGB(p.color[0], p.color[1], p.color[2])));
      m.castShadow = kind !== "glass";
      m.receiveShadow = kind !== "glass";
      m.frustumCulled = false;
      m.renderOrder = kind === "glass" ? 18 : 0;
      if (kind === "glass") noInk?.push(m); // (no ink outline on glass: it read as black wire triangles)
      scene.add(m);
      meshes[kind] = m;
    }
  }

  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Qa = new THREE.Quaternion(), P = new THREE.Vector3(), SC = new THREE.Vector3();
  const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
  function pose(p, a) {
    let h, y;
    if (a <= p.t1) {
      h = p.vh * a;
      y = p.p0[1] + p.vy * a - 0.5 * G * a * a;
    } else if (a <= p.t1 + p.t2) {
      const u = a - p.t1;
      h = p.vh * p.t1 + p.vhb * u;
      y = p.gy + p.vyb * u - 0.5 * G * u * u;
    } else {
      const u = Math.min(a - p.t1 - p.t2, p.t3);
      h = p.vh * p.t1 + p.vhb * p.t2 + p.v3 * u - (0.5 * p.v3 * u * u) / p.t3;
      y = p.gy;
    }
    P.set(p.p0[0] + p.dir[0] * h, Math.max(p.gy, y), p.p0[2] + p.dir[1] * h);
    if (p.flat) {
      const af = Math.min(a, p.t1);
      Qa.setFromAxisAngle(p.axis, p.spin * af);
      Q.copy(Qa).multiply(p.q0);
      if (a > p.t1) {
        const k = Math.min(1, (a - p.t1) / 0.22);
        Q.slerp(p.qRest, k * k * (3 - 2 * k));
      }
    } else {
      Qa.setFromAxisAngle(p.axis, p.spin * Math.min(a, p.t1 + p.t2 + 0.2));
      Q.copy(Qa).multiply(p.q0);
    }
    SC.set(p.scale[0], p.scale[1], p.scale[2]);
    M.compose(P, Q, SC);
  }

  return {
    add,
    build,
    get count() {
      return Object.values(sets).reduce((n, l) => n + l.length, 0) + customs.length;
    },
    apply(t) {
      for (const [kind, m] of Object.entries(meshes)) {
        const list = sets[kind];
        for (let i = 0; i < list.length; i++) {
          const p = list[i], a = t - p.t;
          if (a < 0) {
            m.setMatrixAt(i, ZERO);
            continue;
          }
          pose(p, a);
          m.setMatrixAt(i, M);
        }
        m.instanceMatrix.needsUpdate = true;
      }
      for (const c of customs) {
        const a = t - c.p.t;
        c.mesh.visible = a >= 0 && (c.hideAt == null || t < c.hideAt);
        if (!c.mesh.visible) continue;
        pose(c.p, a);
        c.mesh.matrix.copy(M);
        c.mesh.matrixWorldNeedsUpdate = true;
      }
    },
  };
}
