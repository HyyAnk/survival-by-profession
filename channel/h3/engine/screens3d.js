/**
 * H3 3D Animated Screen Surfaces (`THREE.CanvasTexture` driven by `show-draw.js`).
 *
 * Pure function of `t` (quantized at 30 fps for fast seek-deterministic redraws).
 * Used by `prefabs.js` (`screen_wall`, `display_screen`, `booking_desk`) and `items.js`
 * (`workstation`, `phone`, `paperwork` `screen`/`page` anchors).
 */
import * as THREE from "../vendor/three.module.js";
import { drawShowPanel } from "./show-draw.js";
import { drawStopwatch } from "./stopwatch.js";

/**
 * Create a live deterministic CanvasTexture + Material for a 3D screen mesh.
 * @param {object} spec   Show/screen spec (`{ mode, title, ... }`)
 * @param {object} [opts] `{ w: 512, h: 320, frameChrome: false, boost: 1.0 }`
 */
export function createScreenSurface(spec = {}, { w = 512, h = 320, frameChrome = false, boost = 1.0 } = {}) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = false;

  const material = new THREE.MeshBasicMaterial({
    map: texture,
    color: boost !== 1 ? new THREE.Color(boost, boost, boost) : 0xffffff,
    toneMapped: false,
  });

  let lastQ = -1;
  const update = (t = 0) => {
    const q = Math.round(Math.max(0, t) * 30) / 30;
    if (q === lastQ) return;
    lastQ = q;
    if (spec.offAt != null && q >= spec.offAt) {
      ctx.fillStyle = "#161b1f";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#4d5961";
      ctx.font = '700 22px "IBM Plex Mono", Consolas, monospace';
      ctx.textAlign = "center";
      ctx.fillText("NO SIGNAL", w * 0.5, h * 0.52);
    } else if (spec.mode === "stopwatch") {
      drawStopwatch(ctx, w, h, spec, q);
    } else {
      drawShowPanel(ctx, w, h, spec, q, { frameChrome });
    }
    texture.needsUpdate = true;
  };

  update(0);
  return { canvas, texture, material, update };
}
