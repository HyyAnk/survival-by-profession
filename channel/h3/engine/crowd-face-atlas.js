import * as THREE from "../vendor/three.module.js";

// One column per cut, one row for open eyes and one for closed. One draw for all heads.
export function makeZombieCrowdFaceTexture(looks) {
  const columns=Math.min(16,looks.length);
  const rows=Math.ceil(looks.length/columns);
  const mk = (fill) => {
    const c = document.createElement("canvas");
    c.width = 256 * columns;
    c.height = 512 * rows;
    const x = c.getContext("2d");
    x.fillStyle = fill;
    x.fillRect(0, 0, c.width, c.height);
    return [c, x];
  };
  const [c, ctx] = mk("#ffffff");
  const [g, gtx] = mk("#000000");
  for (let row = 0; row < 2; row++) {
    looks.forEach((look, i) => {
      for (const target of [ctx, gtx]) {
        target.save();
        target.translate(256 * (i%columns), 256 * (row+2*(rows-1-Math.floor(i/columns))));
      }
      drawHead(ctx, gtx, look, row === 1);
      ctx.restore();
      gtx.restore();
    });
  }
  const tex = (cv) => {
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true;
    return t;
  };
  return { map: tex(c), glow: tex(g) };
}


function drawHead(ctx, gtx, look, closed) {
  // a seeded jitter, so the texture is the same every run
  let sd = 7;
  const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);

  // stains + a crack (dark blotches the skin tint darkens further)
  for (let k = 0; k < 9; k++) {
    const sx = 40 + rnd() * 176, sy = 70 + rnd() * 150, sr = 8 + rnd() * 16;
    if (Math.abs(sx - 128) < 40 && sy > 100 && sy < 170) continue; // keep the eyes and mouth clean
    const st = ctx.createRadialGradient(sx, sy, 1, sx, sy, sr);
    st.addColorStop(0, "rgba(60, 52, 40, 0.38)");
    st.addColorStop(1, "rgba(60, 52, 40, 0)");
    ctx.fillStyle = st;
    ctx.fillRect(sx - sr, sy - sr, sr * 2, sr * 2);
  }
  ctx.strokeStyle = "rgba(40, 34, 28, 0.7)";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(168, 74); ctx.lineTo(174, 88); ctx.lineTo(169, 97); ctx.lineTo(176, 108);
  ctx.stroke();

  // Match the dominant silhouette without extra meshes in the far tier.
  const hair = look.hair;
  ctx.fillStyle = look.hardhat || look.peakedCap || look.hairColor;
  ctx.beginPath();
  ctx.moveTo(0,0);
  ctx.lineTo(256,0);
  for (let x = 256; x >= 0; x -= 4) {
    const side = Math.min(1, Math.max(0, (Math.abs(x - 128) - 20) / 42));
    const dip = hair === "swept_crop" ? 22 * Math.exp(-(((x - 146) / 15) ** 2)) : 0;
    const base = hair === "receding" ? 0 : hair === "buzz" ? 66 : 74;
    const depth = hair === "bob" ? 174 : hair === "ponytail" ? 127 : 105;
    const fringe = hair === "messy_zombie" ? (rnd() - 0.3) * 16 : 0;
    ctx.lineTo(x,base + side * (depth - base) + dip + fringe);
  }
  ctx.closePath();
  ctx.fill();

  if (look.hardhat || look.peakedCap) ctx.fillRect(0,70,256,17);

  // sunken sockets, heavy-lidded glowing eyes (rig3 D: cream eye, a dark lid over the top third; glow #fff1b4 + halo)
  for (const [cx, cy, rx, ry] of [[107, 118, 9, 7.5], [149, 121, 7.8, 6.5]]) {
    const sock = ctx.createRadialGradient(cx, cy, 2, cx, cy, 18);
    sock.addColorStop(0, "rgba(22, 19, 17, 0.62)");
    sock.addColorStop(1, "rgba(22, 19, 17, 0)");
    ctx.fillStyle = sock;
    ctx.fillRect(cx - 18, cy - 18, 36, 36);

    if (closed) {
      ctx.strokeStyle = "#211e1c";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx - rx, cy);
      ctx.quadraticCurveTo(cx, cy + 5, cx + rx, cy);
      ctx.stroke();
      continue;
    }
    ctx.fillStyle = "#f6efc6";
    ctx.strokeStyle = "#1b1816";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const halo = gtx.createRadialGradient(cx, cy, 1, cx, cy, 16);
    halo.addColorStop(0, "#8a7634");
    halo.addColorStop(1, "#000000");
    gtx.fillStyle = halo;
    gtx.fillRect(cx - 16, cy - 16, 32, 32);
    gtx.fillStyle = "#fff1b4";
    gtx.beginPath();
    gtx.ellipse(cx, cy, rx - 1, ry - 1, 0, 0, Math.PI * 2);
    gtx.fill();

    // the lid: the top third of the eye shut, on both maps
    for (const [x, col] of [[ctx, "#1b1816"], [gtx, "#000000"]]) {
      x.fillStyle = col;
      x.fillRect(cx - rx - 2, cy - ry - 3, rx * 2 + 4, ry * 0.75 + 3);
    }
  }

  // heavy brow ridges
  ctx.strokeStyle = "#2a2623";
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(96, 106);
  ctx.lineTo(117, 111);
  ctx.moveTo(160, 108);
  ctx.lineTo(139, 113);
  ctx.stroke();

  // snarl mouth + jagged teeth
  ctx.fillStyle = "#1e0f0e";
  ctx.beginPath();
  const jaw=look.zMouth;
  const w=[16,26,21,21,20,23,22,16][jaw]??21;
  const h=closed?7:([9,12,12,12,16,11,6,17][jaw]??12);
  ctx.ellipse(128, 154, w, h, jaw===2?-0.24:jaw===3?0.24:0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#e9e3cf";
  for (let i = 0; i < 6; i++) {
    if (jaw===5 && (i===1||i===4)) continue;
    const tx = 128 + (i-2.5)*w/3.6;
    ctx.beginPath();
    ctx.moveTo(tx - 2.8, 155-h);
    ctx.lineTo(tx + 2.8, 155-h);
    ctx.lineTo(tx, 154-h*0.37);
    ctx.closePath();
    ctx.fill();
  }
}

export function patchHeadAtlas(shader, count) {
  shader.vertexShader = shader.vertexShader
    .replace("#include <common>", "#include <common>\nattribute vec2 aHeadTile; attribute float aGlow; varying float vEyeGlow;")
    .replace("#include <uv_vertex>", `#include <uv_vertex>
      vec2 tileUV = (clamp(uv, vec2(0.018), vec2(0.982)) + aHeadTile) / vec2(${Math.min(16,count)}.0, ${2*Math.ceil(count/16)}.0);
      vMapUv = tileUV;
      vEmissiveMapUv = tileUV;
      vEyeGlow = aGlow;`);
  shader.fragmentShader = shader.fragmentShader
    .replace("#include <common>", "#include <common>\nvarying float vEyeGlow;")
    .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n totalEmissiveRadiance *= vEyeGlow;");
}
