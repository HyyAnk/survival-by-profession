// Frozen (owner 2026-12-10, "đông cứng", docs/h3-death-kinds.md): frost creeps up the body from the feet, the motion slows
// and locks (a statue), it stands a beat, topples over stiff, and — the dead — shatters into ice on the ground. Cartoon,
// never gory: clear ice shards, frost powder and a frost patch, nothing of the body inside. `thaw`: the frost melts off from
// the head down, a puddle spreads at its feet and it moves on.
//   track.freeze = { t0, D, thaw, stand, fall, by, shatter, dir: [x, z] | null }   (motion-track.js `freeze` contacts)
//   The actor's own clock (motion-track.js freezeFwd / freezeInv): it runs on until t0, slows to a stop over D and holds —
//   evalTrack / rootAt / trackEvents read a frozen track on it (pose, face, hands held; the gates and the foley see a statue).
// Here: the frost (every material of the figure gets an icy tint below a moving world height — a shader hook), the topple
// (the root turned about its feet), the shatter (the figure hidden, shards thrown low along the ground), the thaw. Pure in t.
import * as THREE from "../vendor/three.module.js";
import { evalTrack, worldJoints, rootAt, freezeFwd, freezeInv, freezeTimes, THAW_R } from "./motion-track.js";
import { hash01 } from "./motion.js";

export { freezeTimes };
/** The actor's own clock when frozen (motion-track.js freezeFwd). */
export const frozenT = freezeFwd;
export { freezeInv };

const G = 9.81;
const ICE = new THREE.Color(0x8ec9ea); // (a clear ice blue: a white head or shirt must read frozen too)
const MELT = 1.3; // s: the frost melts off from the head down after a thaw

// soft round textures (edges fade to nothing): a frost blotch on the ground (ragged rim, crystals) and a powder puff
let _soft = null;
function softTextures() {
  if (_soft || typeof document === "undefined") return _soft;
  const mk = (draw) => {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    draw(c.getContext("2d"));
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  const puff = mk((g) => {
    const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, "rgba(255,255,255,1)");
    r.addColorStop(0.5, "rgba(255,255,255,0.45)");
    r.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = r;
    g.fillRect(0, 0, 128, 128);
  });
  const frost = mk((g) => {
    for (let i = 0; i < 26; i++) {
      // overlapping soft blots: a ragged rim, never a clean ellipse
      const a = (i / 26) * 6.283, d = i % 3 === 0 ? 0 : 18 + ((i * 37) % 19);
      const x = 64 + Math.cos(a) * d, y = 64 + Math.sin(a) * d, R = 26 + ((i * 53) % 17);
      const r = g.createRadialGradient(x, y, 0, x, y, R);
      r.addColorStop(0, "rgba(235,246,252,0.22)");
      r.addColorStop(1, "rgba(235,246,252,0)");
      g.fillStyle = r;
      g.fillRect(0, 0, 128, 128);
    }
    g.fillStyle = "rgba(255,255,255,0.9)";
    for (let i = 0; i < 90; i++) {
      const a = i * 2.39996, d = 44 * Math.sqrt(((i * 97) % 89) / 89);
      g.fillRect(64 + Math.cos(a) * d, 64 + Math.sin(a) * d, 1 + (i % 2), 1);
    }
  });
  _soft = { puff, frost };
  return _soft;
}

/** createFreezes(scene, figures, tracks, toonGrad, excludeFromOutline) -> { apply(t) } | null */
export function createFreezes(scene, figures, tracks, toonGrad, excludeFromOutline = []) {
  const list = [];
  for (const [id, track] of tracks) {
    const fz = track.freeze, fig = figures.get(id);
    if (!fz || !fig) continue;
    const seed = [...String(id)].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) % 9973, 7) + fz.t0 * 11.3;
    const h = (k) => hash01(seed + k * 4.31);
    const T = freezeTimes(fz);
    const sc = track.dims?.scale ?? 1, height = 1.8 * sc;
    // --- the frost: an icy tint below a world height that rises from the feet to over the head (and, thawing, goes back down)
    const U = { uFrostY: { value: -10 }, uFrostK: { value: 0 }, uIce: { value: ICE.clone() } };
    const hook = (mat) => {
      if (!mat || mat.userData?.frost) return mat;
      const m = mat.clone();
      m.userData = { ...(mat.userData || {}), frost: true };
      const prev = mat.onBeforeCompile;
      m.onBeforeCompile = (sh, r) => {
        prev?.call(mat, sh, r);
        Object.assign(sh.uniforms, U);
        sh.vertexShader = sh.vertexShader
          .replace("#include <common>", "#include <common>\nvarying vec3 vFrostW;")
          .replace("#include <project_vertex>", "#include <project_vertex>\nvFrostW = (modelMatrix * vec4(transformed, 1.0)).xyz;");
        sh.fragmentShader = sh.fragmentShader
          .replace("#include <common>", "#include <common>\nvarying vec3 vFrostW;\nuniform float uFrostY;\nuniform float uFrostK;\nuniform vec3 uIce;")
          .replace(
            "#include <color_fragment>",
            `#include <color_fragment>
float frostEdge = uFrostY + 0.05 * sin(vFrostW.x * 29.0 + vFrostW.z * 23.0) + 0.03 * sin(vFrostW.x * 61.0 - vFrostW.z * 47.0);
float frostA = uFrostK * smoothstep(frostEdge + 0.05, frostEdge - 0.05, vFrostW.y);
float frostSpeck = step(0.93, fract(sin(dot(floor(vFrostW * 90.0), vec3(12.9898, 78.233, 37.719))) * 43758.5453));
diffuseColor.rgb = mix(diffuseColor.rgb, uIce * (0.75 + 0.25 * diffuseColor.rgb), frostA * 0.68);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.95, 0.99, 1.0), frostA * frostSpeck * 0.6);`
          );
      };
      m.customProgramCacheKey = () => (mat.customProgramCacheKey?.() ?? "") + "|frost";
      return m;
    };
    fig.root.traverse((o) => {
      if (!o.isMesh || o === fig.shadow) return;
      o.material = Array.isArray(o.material) ? o.material.map(hook) : hook(o.material);
    });
    // --- the topple: about the feet, away from what froze / struck it, else the way it faced — on the lock pose
    const J = worldJoints(track, evalTrack(track, T.lock, { noReach: true, noBite: true }));
    const feet = J.anLP.clone().add(J.anRP).multiplyScalar(0.5);
    let dx, dz;
    if (fz.dir) [dx, dz] = fz.dir;
    else {
      const yaw = rootAt(track, T.lock).yaw;
      dx = Math.sin(yaw);
      dz = Math.cos(yaw);
    }
    const jit = (h(1) - 0.5) * 0.4, dl = Math.hypot(dx, dz) || 1;
    const dir = new THREE.Vector3((dx * Math.cos(jit) + dz * Math.sin(jit)) / dl, 0, (-dx * Math.sin(jit) + dz * Math.cos(jit)) / dl);
    const pivot = new THREE.Vector3(feet.x + dir.x * 0.08 * sc, 0, feet.z + dir.z * 0.08 * sc);
    const axis = new THREE.Vector3(0, 1, 0).cross(dir).normalize();
    const thMax = Math.PI / 2 - 0.06;
    // (knocked over — a kick, a shove —: it starts tipping at once, a little faster; on its own: from rest)
    const kicked = typeof fz.fall === "number";
    const Rend = new THREE.Quaternion().setFromAxisAngle(axis, thMax);
    const down = (v) => {
      const p = v.clone().sub(pivot).applyQuaternion(Rend).add(pivot);
      p.y = Math.max(0.05, p.y + 0.1 * sc);
      return p;
    };
    // --- the shatter: shards along the body as it lies, thrown low along the ground; frost powder; a frost patch
    const chunks = [], puffs = [];
    let patch = null, puddle = null;
    if (fz.shatter && T.hit < Infinity) {
      const bones = [
        [J.pelvisP, J.chestP, 9, 0.075], [J.chestP, J.neckP, 4, 0.07], [J.headP, J.headP, 8, 0.08],
        [J.shLP, J.haLP, 5, 0.045], [J.shRP, J.haRP, 5, 0.045], [J.hipLP, J.anLP, 6, 0.05], [J.hipRP, J.anRP, 6, 0.05],
      ];
      const centre = down(J.chestP);
      // (shards: flat, sharp-edged slivers of clear ice — never round pebbles)
      const geos = [new THREE.TetrahedronGeometry(1, 0), new THREE.OctahedronGeometry(1, 0)];
      const mats = [0xeaf8fd, 0xc4e6f5, 0x9fd0ea].map(
        (c) => new THREE.MeshToonMaterial({ color: c, gradientMap: toonGrad, emissive: 0x2a5a70, emissiveIntensity: 0.55, transparent: true, opacity: 0.86 })
      );
      let k = 0;
      for (const [a, b, n, r] of bones) {
        for (let i = 0; i < n; i++, k++) {
          const s = n === 1 ? 0.5 : i / (n - 1);
          const at = down(a.clone().lerp(b, s)).add(new THREE.Vector3((h(10 + k) - 0.5) * 0.14, (h(20 + k) - 0.5) * 0.05, (h(30 + k) - 0.5) * 0.14).multiplyScalar(sc));
          const size = r * sc * (0.6 + 0.8 * h(40 + k));
          const m = new THREE.Mesh(geos[k % 2], mats[k % 3]);
          m.castShadow = true;
          m.visible = false;
          scene.add(m);
          // out from the body's middle, low along the ground; one bounce, a slide, then still
          let ox = at.x - centre.x + (h(50 + k) - 0.5) * 0.35, oz = at.z - centre.z + (h(60 + k) - 0.5) * 0.35;
          const ol = Math.hypot(ox, oz) || 1;
          ox /= ol;
          oz /= ol;
          const sx = size * (0.9 + 0.7 * h(94 + k)), sy = size * (0.28 + 0.22 * h(95 + k)), sz = size * (0.5 + 0.5 * h(96 + k));
          const vh = 0.7 + 1.7 * h(70 + k), vy = 0.7 + 1.3 * h(80 + k), rest = sy * 0.6;
          const t1 = (vy + Math.sqrt(vy * vy + 2 * G * Math.max(0, at.y - rest))) / G;
          const vyb = -(vy - G * t1) * 0.25, t2 = (2 * vyb) / G, slide = 0.3;
          const spinAxis = new THREE.Vector3(h(90 + k) - 0.5, h(91 + k) - 0.5, h(92 + k) - 0.5).normalize();
          // (it comes to rest lying flat: the last spin is about the up axis)
          const qRest = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), h(97 + k) * 6.28);
          m.userData = { at, ox, oz, vh, vy, rest, t1, vyb, t2, slide, spinAxis, spin: 7 + 9 * h(93 + k), sx, sy, sz, qRest };
          chunks.push(m);
        }
      }
      const tex = softTextures();
      for (let i = 0; tex && i < 8; i++) {
        const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex.puff, color: 0xf4fafd, transparent: true, opacity: 0, depthWrite: false }));
        const s = i / 7, base = down(J.anLP.clone().lerp(J.headP, s));
        m.userData = { base, vx: (h(200 + i) - 0.5) * 0.8, vz: (h(210 + i) - 0.5) * 0.8, vy: 0.2 + 0.3 * h(220 + i), r: (0.04 + 0.04 * h(230 + i)) * sc };
        m.visible = false;
        scene.add(m);
        excludeFromOutline.push(m);
        puffs.push(m);
      }
      // the frost patch where it broke (12 mm over the ground: never coplanar with the floor)
      const a = down(J.anLP.clone().lerp(J.anRP, 0.5)), b = down(J.headP);
      patch = new THREE.Mesh(
        new THREE.PlaneGeometry(2, 2),
        new THREE.MeshBasicMaterial({ map: tex?.frost ?? null, color: 0xc9dfeb, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })
      );
      patch.rotation.set(-Math.PI / 2, 0, -Math.atan2(b.z - a.z, b.x - a.x));
      patch.position.set((a.x + b.x) / 2, 0.012, (a.z + b.z) / 2);
      patch.userData = { len: a.distanceTo(b) * 0.6 + 0.3 * sc, wid: 0.5 * sc };
      patch.visible = false;
      patch.receiveShadow = true;
      scene.add(patch);
      excludeFromOutline.push(patch);
    }
    // the thaw: a puddle spreads at its feet (12 mm over the ground)
    if (T.thaw < Infinity) {
      puddle = new THREE.Mesh(
        new THREE.PlaneGeometry(2, 2),
        new THREE.MeshBasicMaterial({ map: softTextures()?.puff ?? null, color: 0x3f6074, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })
      );
      puddle.rotation.x = -Math.PI / 2;
      puddle.position.set(feet.x, 0.012, feet.z);
      puddle.visible = false;
      scene.add(puddle);
      excludeFromOutline.push(puddle);
    }
    list.push({ fig, fz, T, U, height, pivot, axis, thMax, kicked, chunks, puffs, patch, puddle, sc });
  }
  if (!list.length) return null;
  const q = new THREE.Quaternion(), qs = new THREE.Quaternion(), p = new THREE.Vector3();
  return {
    apply(t) {
      for (const s of list) {
        const { fig, fz, T } = s;
        // (director.js sets only rotation.y: the tilt of the last frame would stay in x / z — start from the yaw alone)
        fig.root.rotation.set(0, fig.root.rotation.y, 0);
        // the frost: from the feet (a little under the ground) to over the head, over D; it stays — or melts off from the
        // head down after a thaw
        const u = (t - fz.t0) / fz.D;
        s.U.uFrostK.value = u <= 0 ? 0 : 1;
        if (u <= 0) s.U.uFrostY.value = -10;
        else if (t >= T.thaw) {
          const m = Math.min(1, (t - T.thaw) / MELT);
          s.U.uFrostY.value = m >= 1 ? -10 : s.height + 0.3 - (s.height + 0.45) * (m * m * (3 - 2 * m));
        } else s.U.uFrostY.value = u >= 1.05 ? 1e3 : -0.1 + (s.height + 0.3) * (1 - Math.pow(1 - Math.min(1, u), 1.6));
        if (s.puddle) {
          const m = (t - T.thaw) / (MELT + THAW_R);
          s.puddle.visible = m > 0;
          if (m > 0) {
            const g = Math.min(1, m);
            s.puddle.scale.set(0.42 * s.sc * (0.3 + 0.7 * g), 0.3 * s.sc * (0.3 + 0.7 * g), 1);
            s.puddle.material.opacity = 0.75 * Math.min(1, m * 2);
          }
        }
        // the topple (stiff, faster and faster; a small rock back when it lands, living or not)
        if (t >= T.fall) {
          const k = Math.min(1, (t - T.fall) / (T.hit - T.fall));
          let th = s.thMax * (s.kicked ? 0.4 * k + 0.6 * k * k : k * k);
          if (t > T.hit && !fz.shatter) {
            const v = t - T.hit;
            th = s.thMax - 0.07 * Math.exp(-v * 9) * Math.abs(Math.sin(v * 16));
          }
          q.setFromAxisAngle(s.axis, th);
          p.copy(fig.root.position).sub(s.pivot).applyQuaternion(q).add(s.pivot);
          p.y += 0.1 * s.sc * Math.sin(th); // (a body lies on its front / back, not on its spine's line)
          fig.root.position.copy(p);
          fig.root.quaternion.premultiply(q);
        }
        // the shatter: the figure gone, the shards thrown low, the frost powder, the frost patch
        const shattered = fz.shatter && t >= T.hit;
        if (shattered) fig.root.visible = false;
        for (const m of s.chunks) {
          const d = m.userData, v = t - T.hit;
          m.visible = shattered;
          if (!m.visible) continue;
          let dist, y;
          if (v <= d.t1) {
            dist = d.vh * v;
            y = d.at.y + d.vy * v - 0.5 * G * v * v;
          } else if (v <= d.t1 + d.t2) {
            const w = v - d.t1;
            dist = d.vh * d.t1 + d.vh * 0.45 * w;
            y = d.rest + d.vyb * w - 0.5 * G * w * w;
          } else {
            const w = Math.min(v - d.t1 - d.t2, d.slide);
            dist = d.vh * d.t1 + d.vh * 0.45 * d.t2 + d.vh * 0.3 * (w - (w * w) / (2 * d.slide));
            y = d.rest;
          }
          m.position.set(d.at.x + d.ox * dist, Math.max(d.rest, y), d.at.z + d.oz * dist);
          // tumbling in the air, settling flat by the end of its slide
          const life = d.t1 + d.t2 + d.slide, f = Math.min(1, v / life);
          qs.setFromAxisAngle(d.spinAxis, d.spin * (1 - f) * (1 - f) * life * 0.5);
          m.quaternion.copy(d.qRest).multiply(qs);
          m.scale.set(d.sx, d.sy, d.sz);
        }
        for (const m of s.puffs) {
          const d = m.userData, k = (t - T.hit) / 0.9;
          m.visible = shattered && k < 1;
          if (!m.visible) continue;
          m.position.set(d.base.x + d.vx * k, d.base.y + d.vy * k, d.base.z + d.vz * k);
          m.scale.setScalar(2 * d.r * (1 + 3.2 * k));
          m.material.opacity = 0.35 * (1 - k) * (1 - k);
        }
        if (s.patch) {
          const k = (t - T.hit) / 0.35;
          s.patch.visible = shattered;
          if (shattered) {
            const g = Math.min(1, k);
            s.patch.scale.set(s.patch.userData.len * (0.5 + 0.5 * g), s.patch.userData.wid * (0.5 + 0.5 * g), 1);
            s.patch.material.opacity = 0.55 * g;
          }
        }
      }
    },
  };
}
