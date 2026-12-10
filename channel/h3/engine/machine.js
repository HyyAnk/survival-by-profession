// Machines that catch people (owner 2026-12-10, "bị máy cuốn", docs/h3-death-kinds.md): a press line — a steel housing with
// two big rollers at its mouth that take in whatever is fed between them, and a belt out of its far end. Scene data:
//   sceneSpec.machines: [{ id, type: "rollers", pos: [x, z], yaw, h?, len?, out?, speed?, color? }]
//     pos   the middle of the mouth on the ground; it faces -along: things go in at the mouth and travel along +yaw
//     h     the nip (between the rollers) and the belt's top above the ground (0.8)   len  the housing (2.2)
//     out   the out belt (1.8)   speed  belt / roller surface speed m/s (0.9)
// The bodies are motion-track.js `caught` contacts (clips/machine.js) → track.caught; this file draws the machine and
// reads those to jam it (a living person stalls it: the rollers and the belt stop, a puff of smoke, a red lamp).
// A pure function of t: roller angles and the belt's offset are its distance run, frozen at the jam.
import * as THREE from "../vendor/three.module.js";

/** machineFrame(m) -> the geometry a contact needs, in world coordinates (shared with motion-track.js). */
export function machineFrame(m) {
  const yaw = m.yaw ?? 0, a = [Math.sin(yaw), Math.cos(yaw)], side = [Math.cos(yaw), -Math.sin(yaw)];
  const pos = m.pos.length >= 3 ? [m.pos[0], m.pos[2]] : [m.pos[0], m.pos[1]];
  const H = m.h ?? 0.8, L = m.len ?? 2.2, OUT = m.out ?? 1.8, speed = m.speed ?? 0.9, W = m.width ?? 1.2;
  const at = (along, across = 0) => [pos[0] + a[0] * along + side[0] * across, pos[1] + a[1] * along + side[1] * across];
  return { id: m.id, yaw, a, side, pos, H, L, OUT, speed, W, at, mouth: at(0), centre: at(L / 2), exit: at(L), beltEnd: at(L + OUT) };
}

/** createMachines(scene, sceneSpec, tracks, toonGrad, excludeFromOutline) -> { apply(t) } | null */
export function createMachines(scene, sceneSpec, tracks, toonGrad, excludeFromOutline = []) {
  const specs = (sceneSpec.machines || []).filter((m) => m && (m.type ?? "rollers") === "rollers" && m.pos);
  if (!specs.length) return null;
  const toon = (color, o = {}) => new THREE.MeshToonMaterial({ color, gradientMap: toonGrad, ...o });
  const box = (g, sx, sy, sz, mat, x, y, z) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);
    return m;
  };
  // the belt's top: dark rubber with lighter cleats across it (a canvas texture, scrolled)
  const beltTex = (() => {
    const c = document.createElement("canvas");
    c.width = 64;
    c.height = 64;
    const x = c.getContext("2d");
    x.fillStyle = "#2b2e31";
    x.fillRect(0, 0, 64, 64);
    x.fillStyle = "#4a4f53";
    x.fillRect(0, 0, 64, 10);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  const out = [];
  for (const spec of specs) {
    const F = machineFrame(spec);
    const { H, L, OUT, W } = F;
    const g = new THREE.Group();
    g.position.set(F.pos[0], 0, F.pos[1]);
    g.rotation.y = F.yaw;
    scene.add(g);
    const paint = toon(spec.color ?? 0x56706b), steel = toon(0x9aa3a8), dark = toon(0x2a2e31), frame = toon(0x3d4448);
    const slot = new THREE.MeshBasicMaterial({ color: 0x0b0d0e });
    // the housing on its feet, the slots front and back (dark, 15 mm proud of the faces: never coplanar)
    const top = 1.65, foot = 0.14;
    box(g, W, top - foot, L, paint, 0, foot + (top - foot) / 2, L / 2);
    for (const [x, z] of [[-W / 2 + 0.08, 0.1], [W / 2 - 0.08, 0.1], [-W / 2 + 0.08, L - 0.1], [W / 2 - 0.08, L - 0.1]]) box(g, 0.12, foot, 0.12, frame, x, foot / 2, z);
    box(g, W * 0.82, 0.16, 0.012, slot, 0, H, -0.015);
    box(g, W * 0.82, 0.16, 0.012, slot, 0, H, L + 0.015);
    box(g, W + 0.04, 0.05, L + 0.04, frame, 0, top + 0.025, L / 2); // (a lip round the top)
    // the rollers at the mouth, in their cheeks: each a steel drum with dark grooves along it (they read turning)
    const R = 0.11, RL = W * 0.86, rollers = [];
    for (const sg of [1, -1]) {
      const pivot = new THREE.Group();
      pivot.position.set(0, H + sg * (R + 0.006), -R - 0.03);
      g.add(pivot);
      const drum = new THREE.Mesh(new THREE.CylinderGeometry(R, R, RL, 28).rotateZ(Math.PI / 2), steel);
      drum.castShadow = true;
      pivot.add(drum);
      for (let k = 0; k < 6; k++) {
        const th = (k / 6) * Math.PI * 2;
        const gr = new THREE.Mesh(new THREE.BoxGeometry(RL * 0.98, 0.018, 0.018), dark);
        gr.position.set(0, Math.sin(th) * (R - 0.004), Math.cos(th) * (R - 0.004));
        gr.rotation.x = -th;
        pivot.add(gr);
      }
      rollers.push({ pivot, sg });
    }
    for (const x of [-RL / 2 - 0.06, RL / 2 + 0.06]) box(g, 0.1, 0.62, 0.36, frame, x, H, -0.18);
    // the feed apron in front of the nip
    box(g, RL, 0.04, 0.32, frame, 0, H - R * 2 - 0.05, -0.42);
    // the out belt: a frame on legs, the belt's top scrolling, drums at its ends
    const bw = W * 0.8, bz0 = L + 0.04, bz1 = L + OUT;
    box(g, bw + 0.08, 0.12, bz1 - bz0, frame, 0, H - 0.08, (bz0 + bz1) / 2);
    for (const z of [bz0 + 0.12, bz1 - 0.12]) for (const x of [-bw / 2, bw / 2]) box(g, 0.07, H - 0.14, 0.07, frame, x, (H - 0.14) / 2, z);
    const tex = beltTex.clone();
    tex.needsUpdate = true;
    tex.repeat.set(1, (bz1 - bz0) / 0.32);
    const belt = new THREE.Mesh(new THREE.PlaneGeometry(bw, bz1 - bz0).rotateX(-Math.PI / 2), toon(0xffffff, { map: tex }));
    belt.position.set(0, H - 0.012, (bz0 + bz1) / 2);
    belt.receiveShadow = true;
    g.add(belt);
    for (const z of [bz0, bz1]) {
      const d = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, bw + 0.04, 16).rotateZ(Math.PI / 2), steel);
      d.position.set(0, H - 0.08, z);
      g.add(d);
    }
    // the lamp on top (dark until it jams) and the jam's smoke
    const lampOff = toon(0x5a2020), lampOn = new THREE.MeshBasicMaterial({ color: 0xff3b2a });
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.07, 14, 10), lampOff);
    lamp.position.set(W / 2 - 0.15, top + 0.1, 0.2);
    g.add(lamp);
    // the jam: a living person stalls it (track.caught[].jam)
    let jam = Infinity;
    for (const [, tr] of tracks) for (const c of tr.caught || []) if (c.machine === F.id && c.jam != null) jam = Math.min(jam, c.jam);
    const puffs = [];
    if (jam < Infinity) {
      const geo = new THREE.SphereGeometry(1, 10, 8);
      for (let i = 0; i < 9; i++) {
        const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0x6f7472, transparent: true, opacity: 0, depthWrite: false }));
        const h = (k) => { const s = Math.sin((i + 1) * 12.9898 + k * 78.233) * 43758.5453; return s - Math.floor(s); };
        m.userData = { x: (h(1) - 0.5) * W * 0.6, z: 0.15 + h(2) * 0.4, y: top + 0.04, vy: 0.5 + 0.4 * h(3), vx: (h(4) - 0.5) * 0.4, d: 0.15 * i, r: 0.05 + 0.05 * h(5) };
        m.visible = false;
        g.add(m);
        excludeFromOutline.push(m);
        puffs.push(m);
      }
    }
    out.push({ F, rollers, tex, lamp, lampOn, lampOff, puffs, jam, g });
  }
  return {
    apply(t) {
      for (const M of out) {
        const run = Math.max(0, Math.min(t, M.jam)) * M.F.speed; // metres run since 0
        for (const r of M.rollers) r.pivot.rotation.x = r.sg * (run / 0.11); // (the top one turns the material in and down)
        M.tex.offset.y = -(run / 0.32) % 1;
        const j = t - M.jam;
        M.lamp.material = j >= 0 && Math.floor(j * 2.5) % 2 === 0 ? M.lampOn : M.lampOff;
        // (a short shudder of the housing at the jam)
        const sh = j >= 0 && j < 0.35 ? 0.012 * Math.sin(j * 70) * (1 - j / 0.35) : 0;
        M.g.position.x = M.F.pos[0] + sh * M.F.side[0];
        M.g.position.z = M.F.pos[1] + sh * M.F.side[1];
        for (const p of M.puffs) {
          const u = (j - p.userData.d) / 1.6;
          p.visible = u >= 0 && u < 1;
          if (!p.visible) continue;
          const d = p.userData;
          p.position.set(d.x + d.vx * u, d.y + d.vy * u * 1.6, d.z - 0.15 * u);
          p.scale.setScalar(d.r * (0.6 + 2.6 * u));
          p.material.opacity = 0.32 * Math.min(1, u * 6) * (1 - u) * (1 - u);
        }
      }
    },
  };
}
