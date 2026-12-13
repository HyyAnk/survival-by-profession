/**
 * H3 set dressing (2026-12-11, docs/h3-hero-sets.md): the near detail of a place — skirting, switches, sockets, vents,
 * notices, grime, scuffs, stains, papers — drawn from DATA written by the compiler (pipeline/h3/compile/dressing.mjs).
 *
 *   prefab  { "type": "dressing", "id": "dress_<wall id>", "on": "<wall id>", "cut": "mount",
 *             "parts": [ { "k": "box",   "p": [x, y, z], "s": [w, h, d], "c": "#rrggbb", "r": rotY },
 *                        { "k": "decal", "p": [x, y, z], "s": [w, h], "n": "y" | "+x" | "-x" | "+z" | "-z",
 *                          "t": "scuff" | "stain" | "grime" | "drip" | "smudge" | "crack" | "cork" | "wanted" | "map" | "roster" | "tally" | "exit" | "paper" | "poster" | "notice" | "tape" | "mat",
 *                          "v": variant 0..3, "c": tint, "o": opacity, "r": spin in its plane } ] }
 *
 * One prefab per wall (it hangs `on` that wall, so the cutaway hides it with the wall) and one per floor zone. Every
 * part is in world metres. Decals lie ≥ 10 mm off their surface (owner 2026-12-08, no Z-fighting) and draw with a
 * polygon offset, no depth write, no ink outline. Textures are procedural canvases, cached per kind × variant.
 */
import * as THREE from "../vendor/three.module.js";
import { INTERIOR_PRINTS } from "./interior-prints.js";

const TEX = new Map();

function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function canvas(w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")];
}

function blob(g, R, cx, cy, r, rgba, n = 7) {
  for (let i = 0; i < n; i++) {
    const a = R() * Math.PI * 2, d = R() * r * 0.55;
    const x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d, rr = r * (0.35 + R() * 0.5);
    const gr = g.createRadialGradient(x, y, 0, x, y, rr);
    gr.addColorStop(0, rgba(1));
    gr.addColorStop(0.6, rgba(0.45));
    gr.addColorStop(1, rgba(0));
    g.fillStyle = gr;
    g.beginPath();
    g.arc(x, y, rr, 0, Math.PI * 2);
    g.fill();
  }
}

const PAINT = {
  // floor: rubber heel marks and drag lines
  scuff(g, R, W, H) {
    g.lineCap = "round";
    for (let i = 0; i < 9; i++) {
      g.strokeStyle = `rgba(20, 22, 24, ${0.18 + R() * 0.3})`;
      g.lineWidth = 2 + R() * 6;
      const x = R() * W, y = R() * H, a = R() * Math.PI, l = 20 + R() * 90;
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + (R() - 0.5) * 20, y + Math.sin(a) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l);
      g.stroke();
    }
  },
  // floor: a dried spill
  stain(g, R, W, H) {
    blob(g, R, W / 2, H / 2, W * 0.42, (k) => `rgba(54, 44, 30, ${0.32 * k})`, 9);
    blob(g, R, W / 2, H / 2, W * 0.22, (k) => `rgba(40, 32, 22, ${0.25 * k})`, 4);
  },
  // wall foot / corner grime: dark at the bottom, fading up, uneven top edge
  grime(g, R, W, H) {
    const gr = g.createLinearGradient(0, H, 0, 0);
    gr.addColorStop(0, "rgba(28, 30, 26, 0.55)");
    gr.addColorStop(0.35, "rgba(28, 30, 26, 0.22)");
    gr.addColorStop(1, "rgba(28, 30, 26, 0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, W, H);
    for (let i = 0; i < 14; i++) blob(g, R, R() * W, H * (0.55 + R() * 0.45), W * 0.08, (k) => `rgba(30, 32, 28, ${0.18 * k})`, 2);
    // fade the left / right ends so a strip never shows a hard edge
    g.globalCompositeOperation = "destination-in";
    const e = g.createLinearGradient(0, 0, W, 0);
    e.addColorStop(0, "rgba(0,0,0,0)");
    e.addColorStop(0.12, "rgba(0,0,0,1)");
    e.addColorStop(0.88, "rgba(0,0,0,1)");
    e.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = e;
    g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = "source-over";
  },
  // wall: water streaks from the ceiling
  drip(g, R, W, H) {
    for (let i = 0; i < 6; i++) {
      const x = W * (0.15 + R() * 0.7), l = H * (0.35 + R() * 0.6), w = 3 + R() * 9;
      const gr = g.createLinearGradient(0, 0, 0, l);
      gr.addColorStop(0, "rgba(60, 54, 40, 0.42)");
      gr.addColorStop(1, "rgba(60, 54, 40, 0)");
      g.fillStyle = gr;
      g.fillRect(x - w / 2, 0, w, l);
    }
    blob(g, R, W / 2, H * 0.06, W * 0.45, (k) => `rgba(66, 58, 42, ${0.3 * k})`, 5);
  },
  // wall: hand smudges / rub marks (soft, uneven)
  smudge(g, R, W, H) {
    for (let i = 0; i < 5; i++) blob(g, R, W * (0.2 + R() * 0.6), H * (0.2 + R() * 0.6), W * 0.28, (k) => `rgba(46, 44, 38, ${0.2 * k})`, 3);
  },
  // wall: a plaster crack, thin dark branching lines
  crack(g, R, W, H) {
    g.strokeStyle = "rgba(30, 30, 28, 0.75)";
    g.lineCap = "round";
    const branch = (x, y, a, l, w, d) => {
      let cx = x, cy = y;
      g.lineWidth = w;
      g.beginPath();
      g.moveTo(cx, cy);
      const n = 6;
      for (let i = 0; i < n; i++) {
        a += (R() - 0.5) * 0.9;
        cx += Math.cos(a) * (l / n);
        cy += Math.sin(a) * (l / n);
        g.lineTo(cx, cy);
        if (d > 0 && R() < 0.3) { g.stroke(); branch(cx, cy, a + (R() < 0.5 ? -1 : 1) * (0.5 + R() * 0.6), l * 0.45, w * 0.6, d - 1); g.lineWidth = w; g.beginPath(); g.moveTo(cx, cy); }
      }
      g.stroke();
    };
    branch(W * 0.5, 4, Math.PI / 2 + (R() - 0.5) * 0.6, H * 0.85, 3.2, 2);
  },
  // police kit (2026-12-11): cork, a wanted sheet, a city map, a duty roster, cell tally marks, an exit pictogram
  cork(g, R, W, H) {
    g.fillStyle = "#b98a56";
    g.fillRect(0, 0, W, H);
    for (let i = 0; i < 900; i++) {
      g.fillStyle = R() < 0.5 ? "rgba(120, 82, 44, 0.35)" : "rgba(220, 178, 120, 0.35)";
      g.fillRect(R() * W, R() * H, 1 + R() * 3, 1 + R() * 3);
    }
  },
  wanted(g, R, W, H) {
    g.fillStyle = "#ece6d6";
    g.fillRect(0, 0, W, H);
    g.fillStyle = "rgba(60, 60, 64, 0.85)";
    g.fillRect(W * 0.12, H * 0.06, W * 0.76, H * 0.08); // a heavy header bar (no letters)
    g.fillStyle = "#c9c4b6";
    g.fillRect(W * 0.2, H * 0.2, W * 0.6, H * 0.46);
    g.fillStyle = "#4a4d52"; // a head-and-shoulders silhouette
    g.beginPath();
    g.arc(W * 0.5, H * 0.36, W * 0.12, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.ellipse(W * 0.5, H * 0.66, W * 0.24, H * 0.13, 0, Math.PI, 0);
    g.fill();
    g.fillStyle = "rgba(90, 90, 96, 0.6)";
    for (let i = 0; i < 4; i++) g.fillRect(W * 0.15, H * (0.73 + i * 0.055), W * (0.5 + R() * 0.2), H * 0.022);
    g.strokeStyle = "rgba(110, 104, 90, 0.7)";
    g.lineWidth = 2;
    g.strokeRect(1, 1, W - 2, H - 2);
  },
  map(g, R, W, H) {
    g.fillStyle = "#e7e1cf";
    g.fillRect(0, 0, W, H);
    g.fillStyle = "#b9d3a8"; // parks
    for (let i = 0; i < 4; i++) g.fillRect(R() * W * 0.8, R() * H * 0.8, W * (0.06 + R() * 0.1), H * (0.06 + R() * 0.12));
    g.strokeStyle = "#8fb6cc"; // a river
    g.lineWidth = H * 0.05;
    g.beginPath();
    g.moveTo(0, H * (0.3 + R() * 0.4));
    g.bezierCurveTo(W * 0.3, H * R(), W * 0.6, H * R(), W, H * (0.3 + R() * 0.4));
    g.stroke();
    g.strokeStyle = "#ffffff"; // streets
    for (let i = 0; i < 9; i++) {
      g.lineWidth = i % 3 ? 3 : 7;
      const x = (W * (i + 0.5)) / 9 + (R() - 0.5) * 20;
      g.beginPath(); g.moveTo(x, 0); g.lineTo(x + (R() - 0.5) * 60, H); g.stroke();
      const y = (H * (i + 0.5)) / 9 + (R() - 0.5) * 14;
      g.beginPath(); g.moveTo(0, y); g.lineTo(W, y + (R() - 0.5) * 40); g.stroke();
    }
    for (let i = 0; i < 7; i++) { // pins
      g.fillStyle = ["#d23b2f", "#2e66c4", "#e0a81c"][i % 3];
      g.beginPath();
      g.arc(W * (0.1 + R() * 0.8), H * (0.1 + R() * 0.8), W * 0.012, 0, Math.PI * 2);
      g.fill();
    }
    g.strokeStyle = "#6b6252";
    g.lineWidth = 4;
    g.strokeRect(2, 2, W - 4, H - 4);
  },
  roster(g, R, W, H) {
    g.fillStyle = "#f4f6f6";
    g.fillRect(0, 0, W, H);
    g.strokeStyle = "rgba(60, 70, 80, 0.55)";
    g.lineWidth = 2;
    const cols = 7, rows = 6;
    for (let c = 0; c <= cols; c++) { g.beginPath(); g.moveTo(W * 0.06 + (c * W * 0.88) / cols, H * 0.12); g.lineTo(W * 0.06 + (c * W * 0.88) / cols, H * 0.92); g.stroke(); }
    for (let r = 0; r <= rows; r++) { g.beginPath(); g.moveTo(W * 0.06, H * 0.12 + (r * H * 0.8) / rows); g.lineTo(W * 0.94, H * 0.12 + (r * H * 0.8) / rows); g.stroke(); }
    for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) {
      const roll = R();
      const x = W * 0.06 + ((c + 0.5) * W * 0.88) / cols, y = H * 0.12 + ((r + 0.5) * H * 0.8) / rows;
      if (roll < 0.35) { g.fillStyle = ["#d23b2f", "#2e66c4", "#2f9a4f", "#e0a81c"][Math.floor(R() * 4)]; g.beginPath(); g.arc(x, y, W * 0.012, 0, Math.PI * 2); g.fill(); }
      else if (roll < 0.7) { g.strokeStyle = ["#1f4fa0", "#1b1b1b", "#b0302a"][Math.floor(R() * 3)]; g.lineWidth = 3; g.beginPath(); g.moveTo(x - W * 0.04, y); g.quadraticCurveTo(x, y - H * 0.03, x + W * 0.04, y + H * 0.01); g.stroke(); }
    }
    g.fillStyle = "rgba(40, 60, 120, 0.7)";
    g.fillRect(W * 0.06, H * 0.04, W * 0.3, H * 0.045);
  },
  tally(g, R, W, H) {
    g.strokeStyle = "rgba(40, 40, 38, 0.7)";
    g.lineWidth = 2.5;
    let x = 8, y = 10;
    const groups = 3 + Math.floor(R() * 6);
    for (let i = 0; i < groups; i++) {
      for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(x + k * 7, y); g.lineTo(x + k * 7 + (R() - 0.5) * 3, y + 34); g.stroke(); }
      g.beginPath(); g.moveTo(x - 3, y + 28); g.lineTo(x + 26, y + 6); g.stroke();
      x += 44;
      if (x > W - 40) { x = 8; y += 50; }
    }
  },
  exit(g, R, W, H) {
    g.fillStyle = "#1f8a4c";
    g.fillRect(0, 0, W, H);
    g.fillStyle = "#ffffff"; // a running figure and an arrow, no letters
    g.beginPath(); g.arc(W * 0.3, H * 0.28, H * 0.11, 0, Math.PI * 2); g.fill();
    g.strokeStyle = "#ffffff"; g.lineWidth = H * 0.09; g.lineCap = "round";
    g.beginPath(); g.moveTo(W * 0.29, H * 0.42); g.lineTo(W * 0.25, H * 0.65); g.lineTo(W * 0.17, H * 0.85); g.moveTo(W * 0.25, H * 0.65); g.lineTo(W * 0.35, H * 0.85); g.moveTo(W * 0.2, H * 0.5); g.lineTo(W * 0.38, H * 0.48); g.stroke();
    g.beginPath(); g.moveTo(W * 0.5, H * 0.5); g.lineTo(W * 0.85, H * 0.5); g.moveTo(W * 0.74, H * 0.32); g.lineTo(W * 0.86, H * 0.5); g.lineTo(W * 0.74, H * 0.68); g.stroke();
  },
  // a sheet of paper: off-white, soft shadow edge, a few grey "typed" bars (no readable text)
  paper(g, R, W, H) {
    g.fillStyle = "#e9e6dc";
    g.fillRect(2, 2, W - 4, H - 4);
    g.fillStyle = "rgba(90, 90, 96, 0.55)";
    const rows = 7 + Math.floor(R() * 6);
    for (let i = 0; i < rows; i++) {
      const y = H * 0.14 + i * (H * 0.72) / rows;
      g.fillRect(W * 0.12, y, W * (0.45 + R() * 0.4), Math.max(2, H * 0.018));
    }
    g.strokeStyle = "rgba(120, 116, 100, 0.6)";
    g.lineWidth = 2;
    g.strokeRect(2, 2, W - 4, H - 4);
  },
  // a poster: flat colour blocks (a pictogram feel, no text)
  poster(g, R, W, H, tint) {
    const cols = ["#c8553d", "#2f6f8f", "#d9a441", "#3e7c4f", "#6d5a8c"];
    g.fillStyle = tint || cols[Math.floor(R() * cols.length)];
    g.fillRect(0, 0, W, H);
    g.fillStyle = "rgba(255, 255, 255, 0.85)";
    g.beginPath();
    g.arc(W / 2, H * 0.4, W * 0.22, 0, Math.PI * 2);
    g.fill();
    g.fillRect(W * 0.18, H * 0.72, W * 0.64, H * 0.06);
    g.fillRect(W * 0.28, H * 0.82, W * 0.44, H * 0.04);
    g.strokeStyle = "rgba(0, 0, 0, 0.35)";
    g.lineWidth = 4;
    g.strokeRect(2, 2, W - 4, H - 4);
  },
  // a notice: paper with a coloured header band and a pin
  notice(g, R, W, H, tint) {
    PAINT.paper(g, R, W, H);
    g.fillStyle = tint || ["#b8433a", "#2e5f86", "#3c7a4a"][Math.floor(R() * 3)];
    g.fillRect(2, 2, W - 4, H * 0.14);
    g.fillStyle = "#c22";
    g.beginPath();
    g.arc(W / 2, H * 0.06, W * 0.03, 0, Math.PI * 2);
    g.fill();
  },
  // floor tape: a worn yellow / white line
  tape(g, R, W, H, tint) {
    g.fillStyle = tint || "#d8b23a";
    g.fillRect(0, 0, W, H);
    for (let i = 0; i < 30; i++) {
      g.fillStyle = `rgba(40, 40, 40, ${0.15 + R() * 0.3})`;
      g.fillRect(R() * W, R() * H, 4 + R() * 30, 2 + R() * 6);
    }
  },
  // a door mat: dark rubber with a ribbed border
  mat(g, R, W, H) {
    g.fillStyle = "#2a2c2e";
    g.fillRect(0, 0, W, H);
    g.fillStyle = "#3a3d40";
    for (let x = 14; x < W - 14; x += 10) g.fillRect(x, 14, 4, H - 28);
    g.strokeStyle = "#1a1b1c";
    g.lineWidth = 10;
    g.strokeRect(5, 5, W - 10, H - 10);
  },
};

const SIZE = { cork: [256, 192], wanted: [180, 256], map: [512, 360], roster: [512, 288], tally: [256, 128], exit: [256, 128], smudge: [256, 256], crack: [128, 256], scuff: [256, 256], stain: [256, 256], grime: [512, 128], drip: [256, 512], paper: [180, 256], poster: [180, 256], notice: [180, 256], tape: [256, 32], mat: [256, 160] };

function decalTex(kind, v = 0, tint = null) {
  const key = `${kind}:${v}:${tint || ""}`;
  if (TEX.has(key)) return TEX.get(key);
  const print = INTERIOR_PRINTS[kind];
  const [W, H] = print?.size || SIZE[kind] || [256, 256];
  const [c, g] = canvas(W, H);
  const R = rng(0x9e3779b1 ^ (v * 7919 + kind.length * 104729));
  (print?.paint || PAINT[kind] || PAINT.stain)(g, R, W, H, tint, v);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  t.needsUpdate = true;
  TEX.set(key, t);
  return t;
}

const OPAQUE = new Set(["paper", "poster", "notice", "tape", "mat", "cork", "wanted", "map", "roster", "exit"]);

function hex(c, d) {
  if (c == null) return d;
  return typeof c === "string" ? parseInt(c.replace("#", ""), 16) : c;
}

export const DRESSING_PREFABS = {
  dressing(ctx, sp) {
    const group = new THREE.Group();
    group.name = sp.id || "dressing";
    const boxMats = new Map();
    const boxMat = (c) => {
      const k = hex(c, 0x8a8f8c);
      if (!boxMats.has(k)) boxMats.set(k, ctx.toonMat({ color: k }));
      return boxMats.get(k);
    };
    for (const p of sp.parts || []) {
      if (p.k === "box") {
        const m = new THREE.Mesh(new THREE.BoxGeometry(p.s[0], p.s[1], p.s[2]), boxMat(p.c));
        m.position.set(p.p[0], p.p[1], p.p[2]);
        if (p.r) m.rotation.y = p.r;
        m.castShadow = false;
        m.receiveShadow = true;
        if (p.ink === false) m.userData.excludeFromOutline = true;
        group.add(m);
      } else if (p.k === "decal") {
        const opaque = OPAQUE.has(p.t) || Object.hasOwn(INTERIOR_PRINTS, p.t);
        const mat = new THREE.MeshToonMaterial({
          gradientMap: ctx.toonGrad,
          map: decalTex(p.t, p.v || 0, p.tc || null),
          color: hex(p.c, 0xffffff),
          transparent: true,
          opacity: p.o ?? 1,
          depthWrite: false,
          alphaTest: opaque ? 0.02 : 0,
          polygonOffset: true,
          polygonOffsetFactor: -2,
          polygonOffsetUnits: -2,
        });
        const m = new THREE.Mesh(new THREE.PlaneGeometry(p.s[0], p.s[1]), mat);
        m.position.set(p.p[0], p.p[1], p.p[2]);
        const n = p.n || "y";
        if (n === "y") { m.rotation.x = -Math.PI / 2; m.rotation.z = p.r || 0; }
        else {
          m.rotation.y = { "+z": 0, "-z": Math.PI, "+x": Math.PI / 2, "-x": -Math.PI / 2 }[n] ?? 0;
          if (p.r) m.rotation.z = p.r;
        }
        m.renderOrder = 2;
        m.receiveShadow = true;
        m.userData.excludeFromOutline = true;
        ctx.excludeFromOutline?.push?.(m);
        group.add(m);
      }
    }
    // solid parts people must not walk through (a shelf unit): `colliders: [{ p, s }]`
    (sp.colliders || []).forEach((c, i) => ctx.colliders?.setBox?.(`${sp.id}:c${i}`, c.p, c.s, "solid"));
    ctx.scene.add(group);
    return { group };
  },
};
