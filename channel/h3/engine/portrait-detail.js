import { Vector3 } from "../vendor/three.module.js";
import { performanceFace } from "./face-performance.js";

// Projected head size at the production reference height. Camera cuts, zoom and
// changes in actor count are evaluated from this frame alone (no hysteresis).
export function finishPortraits(figures, camera) {
  camera.updateMatrixWorld();
  const point = new Vector3();
  const candidates = [];
  for (const fig of figures.values()) {
    if (!fig.root.visible || !fig.portraitPending) continue;
    fig.head.getWorldPosition(point).applyMatrix4(camera.matrixWorldInverse);
    const z = -point.z;
    const px = 1080 * .215 * fig.root.scale.y * camera.projectionMatrix.elements[5] / Math.max(.01,z);
    point.applyMatrix4(camera.projectionMatrix);
    if (z <= 0 || Math.abs(point.x)>1+px/1920 || Math.abs(point.y)>1+px/1080) {
      fig.finishPortrait("hidden");
    } else candidates.push({fig,px});
  }
  candidates.sort((a,b)=>b.px-a.px);
  for (const [rank,{fig,px}] of candidates.entries()) {
    const detail = fig.speaking || (px>=100 && rank<8) ? "full"
      : px>=42 && rank<18 ? "medium" : "far";
    fig.finishPortrait(detail);
  }
}

// At most one mutable portrait per actor. Keying the *current* state avoids a
// texture cache proportional to episode length, and skips redundant GPU uploads.
export function createPortrait(staticFace, draw) {
  let current, lastKey;
  const render = (expr,level,layer,viseme,detail="full") => {
    if (detail==="far" || (!layer && !viseme)) return staticFace(expr,level);
    const controls = { ...layer, viseme };
    const step = detail==="full" ? 1 : 4;
    controls.gazeX = Math.round((controls.gazeX || 0)/step)*step;
    controls.gazeY = Math.round((controls.gazeY || 0)/step)*step;
    controls.blink = Math.round((controls.blink || 0)*8/step)*step/8;
    const key = JSON.stringify([expr,level,controls]);
    if (key===lastKey) return current;
    const paint = performanceFace(expr,level,controls);
    if (!paint) return staticFace(expr,level);
    current = draw(expr,level,{paint,map:current?.map});
    lastKey = key;
    return current;
  };
  render.invalidate = () => { lastKey=undefined; };
  return render;
}
