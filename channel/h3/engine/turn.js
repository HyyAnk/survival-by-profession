// Turning on screen (2026-12-10): a LIVING figure becomes one of the dead in front of the camera — the same figure, never
// a swap to a second actor. The motion is the clip (clips/turn.js: turn_slow / turn_fast / turn_wake); this module is the
// LOOK, timed by the clip's own events:
//   turn_pale -> turn_dead   the skin (face, hands) drains to the dead's grey-green with darker blotches; the bare body
//                            ink goes to the dead's grey (shader mix, the figure's own materials cloned — nothing shared
//                            with another figure is touched)
//   turn_dead                the drawn face becomes the dead face (dead_snarl, or the dead expression the track asks for:
//                            bite_open / bite_snap / bite), the hands become claws, the neck sinks forward to the dead
//                            posture (0.38 rad) over half a second
// The clothes stay as they were: it is a fresh turn (no rips, no stains). Opt-in: built only for a track that plays a
// clip with a `turn_pale` event — every other scene builds nothing (createTurns returns null).
// The actor stays a LIVING one in the cast (rank, fight gates, foley): after the turn give it zombie clips (z_idle,
// z_shamble …) — the clips end in the dead stance and go on into z_idle by themselves.
import * as THREE from "../vendor/three.module.js";
import { trackEvents } from "./motion-track.js";
import { RIG3_VARIANTS } from "./rig3.js";
import { rigAssetMeshes } from "./assets.js";

const V = RIG3_VARIANTS.d;
const DEAD_FLESH = new THREE.Color(0x9cab8e); // (the dead's head colour under its blotch texture)
const DEAD_INK = new THREE.Color(V.zInk);
const DEAD_EXPR = new Set(["dead_idle", "dead_chase", "dead_alert", "dead_blind", "dead_snarl", "bite_open", "bite", "bite_snap", "dead_closed"]);
const NECK_DEAD = 0.38;
const smooth = (x) => {
  const k = Math.max(0, Math.min(1, x));
  return k * k * (3 - 2 * k);
};

/** createTurns(scene, figures, tracks) -> { apply(t) } | null */
export function createTurns(scene, figures, tracks) {
  const list = [];
  for (const [id, track] of tracks) {
    const fig = figures.get(id);
    if (!fig || fig.isZombie) continue;
    const ev = trackEvents(track);
    const pale = ev.find((e) => e.name === "turn_pale");
    if (!pale) continue;
    const dead = ev.find((e) => e.name === "turn_dead" && e.t >= pale.t) || { t: pale.t + 1 };
    const U = { uTurnK: { value: 0 } };
    const hook = (mat) => {
      if (!mat || !mat.color || mat.userData?.turn) return mat;
      const hex = mat.color.getHex();
      const to = hex === V.skin ? DEAD_FLESH : hex === V.ink ? DEAD_INK : null;
      if (!to) return mat;
      const skin = to === DEAD_FLESH;
      const m = mat.clone();
      m.userData = { ...(mat.userData || {}), turn: true };
      const prev = mat.onBeforeCompile;
      const toV = to.clone();
      m.onBeforeCompile = (sh, r) => {
        prev?.call(mat, sh, r);
        sh.uniforms.uTurnK = U.uTurnK;
        sh.uniforms.uTurnTo = { value: toV };
        sh.vertexShader = sh.vertexShader
          .replace("#include <common>", "#include <common>\nvarying vec3 vTurnP;")
          .replace("#include <begin_vertex>", "#include <begin_vertex>\nvTurnP = position;");
        sh.fragmentShader = sh.fragmentShader
          .replace("#include <common>", "#include <common>\nvarying vec3 vTurnP;\nuniform float uTurnK;\nuniform vec3 uTurnTo;")
          .replace(
            "#include <color_fragment>",
            `#include <color_fragment>
vec3 turnTo = uTurnTo;
${skin ? `// (soft blotches, as on the dead's own heads: darker and greener patches)
float tb = sin(vTurnP.x * 31.0 + vTurnP.y * 17.0) * sin(vTurnP.y * 23.0 - vTurnP.z * 29.0) + 0.5 * sin(vTurnP.z * 41.0 + vTurnP.x * 13.0);
turnTo *= mix(1.0, 0.78, smoothstep(0.35, 0.9, tb) * uTurnK);` : ""}
diffuseColor.rgb = mix(diffuseColor.rgb, turnTo, uTurnK);`
          );
      };
      m.customProgramCacheKey = () => (mat.customProgramCacheKey?.() ?? "") + "|turn" + (skin ? "s" : "i");
      return m;
    };
    fig.root.traverse((o) => {
      if (!o.isMesh || o === fig.shadow) return;
      o.material = Array.isArray(o.material) ? o.material.map(hook) : hook(o.material);
    });
    // claws on both hands (shown from turn_dead; the living hand shapes hidden then) — the claw takes the hand's own
    // (turning) skin material
    const claws = [];
    for (const [side, joint] of [["L", fig.handL], ["R", fig.handR]]) {
      const living = joint && joint.children[0];
      if (!living) continue;
      let skinM = null;
      living.traverse((o) => (o.isMesh && !skinM ? (skinM = o.material) : null));
      const g = rigAssetMeshes("claw", () => skinM);
      if (!g) continue;
      if (side === "R") g.scale.x = -1;
      g.visible = false;
      joint.add(g);
      claws.push({ living, claw: g });
    }
    list.push({ fig, pale: pale.t, dead: dead.t, U, claws, neckBase: fig.neck && fig.neck.parent, neck0: fig.neck?.parent?.rotation.x ?? 0, emissive0: fig.faceMat ? fig.faceMat.emissive.getHex() : 0 });
  }
  if (!list.length) return null;
  return {
    apply(t) {
      for (const T of list) {
        // the colour drains from turn_pale to turn_dead (most of it in the last part: the change takes hold)
        // (a quick pallor first, then the rest)
        const k = smooth((t - T.pale) / Math.max(0.2, T.dead - T.pale));
        T.U.uTurnK.value = Math.max(0.25 * smooth((t - T.pale) / 0.6), k);
        const gone = t >= T.dead;
        for (const c of T.claws) {
          c.living.visible = !gone;
          c.claw.visible = gone;
        }
        if (T.neckBase) T.neckBase.rotation.x = T.neck0 + (NECK_DEAD - T.neck0) * smooth((t - T.dead) / 0.5);
        const fm = T.fig.faceMat;
        if (!fm) continue;
        if (gone) {
          const want = DEAD_EXPR.has(T.fig.exprNow) ? T.fig.exprNow : "dead_snarl";
          const f = T.fig.turnFace(want);
          if (fm.map !== f.map) {
            fm.map = f.map;
            if (f.glow) fm.emissiveMap = f.glow;
            fm.needsUpdate = true;
          }
          fm.emissive.setHex(0xffffff);
        } else {
          const f = T.fig.turnFace(null, k > 0.16);
          fm.map = f.map;
          if (fm.emissiveMap) {
            fm.emissiveMap = null;
            fm.needsUpdate = true;
          }
          fm.emissive.setHex(T.emissive0);
        }
      }
    },
  };
}
