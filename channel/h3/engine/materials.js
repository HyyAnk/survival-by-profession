import * as THREE from "../vendor/three.module.js";

/**
 * Deterministic PRNG (mulberry32) — HyperFrames Contract #4 forbids Math.random().
 */
export function makeRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")];
}

function toTex(canvas, { repeatX = 1, repeatY = 1, srgb = true } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export function cloneTex(tex, rx = 1, ry = 1) {
  const c = tex.clone();
  c.repeat.set(rx, ry);
  c.needsUpdate = true;
  return c;
}

/**
 * Load a local image texture deterministically and await decode().
 */
export function loadImageTexture(url, { repeatX = 1, repeatY = 1, srgb = true } = {}) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = async () => {
      try {
        if (img.decode) await img.decode();
      } catch (_) {}
      const tex = new THREE.Texture(img);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(repeatX, repeatY);
      if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      tex.needsUpdate = true;
      resolve(tex);
    };
    img.onerror = () => reject(new Error(`Failed to load texture: ${url}`));
    img.src = url;
  });
}

/**
 * Preload all textures declared in world.json -> textures.
 */
export async function loadTextureMap(texSpecs = {}, baseUrl = "./assets/textures") {
  const entries = Object.entries(texSpecs);
  const loaded = await Promise.all(
    entries.map(async ([key, spec]) => {
      const file = typeof spec === "string" ? spec : spec.file;
      const repeatX = typeof spec === "object" && spec.repeatX ? spec.repeatX : 1;
      const repeatY = typeof spec === "object" && spec.repeatY ? spec.repeatY : 1;
      const tex = await loadImageTexture(`${baseUrl}/${file}`, { repeatX, repeatY });
      return [key, tex];
    })
  );
  return Object.fromEntries(loaded);
}

/**
 * 4-step illustrated toon gradient map (soft cel shading preserving painted detail).
 */
export function makeToonGradient() {
  const data = new Uint8Array([
    132, 144, 150, 255,
    178, 188, 192, 255,
    224, 230, 228, 255,
    255, 255, 255, 255,
  ]);
  const tex = new THREE.DataTexture(data, 4, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

export function makeShutterTexture(baseHex = "#78858a") {
  const [c, ctx] = makeCanvas(256, 512);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 512);
  for (let y = 0; y < 512; y += 22) {
    ctx.fillStyle = "rgba(255, 255, 255, 0.08)";
    ctx.fillRect(0, y, 256, 7);
    ctx.fillStyle = "rgba(15, 22, 26, 0.26)";
    ctx.fillRect(0, y + 14, 256, 8);
    ctx.strokeStyle = "#182124";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }
  return toTex(c);
}

export function makeCorkboardTexture() {
  const [c, ctx] = makeCanvas(256, 192);
  ctx.fillStyle = "#9c7d56";
  ctx.fillRect(0, 0, 256, 192);

  const notes = [
    { x: 24, y: 22, w: 68, h: 82, rot: -0.04, col: "#f2ebd9" },
    { x: 108, y: 18, w: 58, h: 64, rot: 0.03, col: "#ebe2cc" },
    { x: 178, y: 30, w: 54, h: 72, rot: -0.02, col: "#f5efe0" },
    { x: 96, y: 98, w: 72, h: 66, rot: 0.05, col: "#e4d29a" },
  ];
  for (const n of notes) {
    ctx.save();
    ctx.translate(n.x + n.w / 2, n.y + n.h / 2);
    ctx.rotate(n.rot);
    ctx.fillStyle = n.col;
    ctx.strokeStyle = "#1c2224";
    ctx.lineWidth = 2.5;
    ctx.fillRect(-n.w / 2, -n.h / 2, n.w, n.h);
    ctx.strokeRect(-n.w / 2, -n.h / 2, n.w, n.h);
    ctx.strokeStyle = "rgba(30, 36, 40, 0.4)";
    ctx.lineWidth = 2;
    for (let ly = -n.h / 2 + 14; ly < n.h / 2 - 10; ly += 10) {
      ctx.beginPath();
      ctx.moveTo(-n.w / 2 + 8, ly);
      ctx.lineTo(n.w / 2 - 10, ly);
      ctx.stroke();
    }
    ctx.fillStyle = "#b82828";
    ctx.beginPath();
    ctx.arc(0, -n.h / 2 + 6, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  return toTex(c);
}

export function makeWiredGlassTexture() {
  const [c, ctx] = makeCanvas(128, 128);
  ctx.clearRect(0, 0, 128, 128);
  ctx.fillStyle = "rgba(156, 202, 214, 0.26)";
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = "rgba(22, 30, 34, 0.62)";
  ctx.lineWidth = 2;
  for (let i = -128; i < 256; i += 24) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 128, 128);
    ctx.moveTo(i + 128, 0);
    ctx.lineTo(i, 128);
    ctx.stroke();
  }
  return toTex(c);
}

export function makeScorchShieldTexture() {
  const [c, ctx] = makeCanvas(256, 512);
  ctx.fillStyle = "rgba(176, 212, 228, 0.52)";
  ctx.fillRect(0, 0, 256, 512);
  ctx.fillStyle = "rgba(22, 26, 32, 0.78)";
  ctx.fillRect(14, 240, 228, 252);
  ctx.strokeStyle = "#111417";
  ctx.lineWidth = 8;
  ctx.strokeRect(20, 30, 216, 175);

  const g1 = ctx.createRadialGradient(185, 130, 10, 175, 140, 120);
  g1.addColorStop(0, "rgba(16, 14, 12, 0.86)");
  g1.addColorStop(0.42, "rgba(72, 42, 18, 0.55)");
  g1.addColorStop(0.75, "rgba(38, 32, 26, 0.25)");
  g1.addColorStop(1, "rgba(20, 20, 20, 0)");
  ctx.fillStyle = g1;
  ctx.fillRect(0, 0, 256, 340);

  ctx.strokeStyle = "#0e1214";
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, 246, 502);
  return toTex(c);
}

export function makeClockFaceTexture() {
  const [c, ctx] = makeCanvas(128, 128);
  ctx.fillStyle = "#f2eee4";
  ctx.beginPath();
  ctx.arc(64, 64, 60, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#182024";
  ctx.lineWidth = 6;
  ctx.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.lineWidth = i % 3 === 0 ? 4 : 2;
    ctx.beginPath();
    ctx.moveTo(64 + Math.cos(a) * 44, 64 + Math.sin(a) * 44);
    ctx.lineTo(64 + Math.cos(a) * 53, 64 + Math.sin(a) * 53);
    ctx.stroke();
  }
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(64, 64);
  ctx.lineTo(44, 42);
  ctx.moveTo(64, 64);
  ctx.lineTo(36, 92);
  ctx.stroke();
  return toTex(c);
}

export function makeWetPuddleTexture() {
  const [c, ctx] = makeCanvas(256, 256);
  const g = ctx.createRadialGradient(128, 128, 16, 128, 128, 118);
  g.addColorStop(0, "rgba(32, 52, 62, 0.56)");
  g.addColorStop(0.55, "rgba(44, 68, 78, 0.34)");
  g.addColorStop(0.85, "rgba(44, 68, 78, 0.10)");
  g.addColorStop(1, "rgba(44, 68, 78, 0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  return toTex(c);
}
