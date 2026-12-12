import { HUMAN_POSES } from "./face-performance.js";
import { eyeTrack } from "./eye-cues.js";

const stressed = new Set(["panic","worried","shout","furious","pain","uneasy"]);
const weary = new Set(["sad","exhausted","grieving","despair","disappointed"]);
const ease = u => u < 0 ? 0 : u > 1 ? 1 : u*u*(3-2*u);

function seedOf(id) {
  let n = 17;
  for (const c of id) n = (31*n+c.charCodeAt(0)) >>> 0;
  return (n%997)/997;
}

export function lifeAt(t, seed, expr, locked = false) {
  if (!HUMAN_POSES.includes(expr)) return null;
  const alert = stressed.has(expr), low = weary.has(expr);
  const period = (alert ? 2.2 : low ? 3.7 : 3.1) + seed*1.27;
  const phase = (t + seed*3.4 + .71) % period;
  const blink = ease((phase-.04)/.064) * (1-ease((phase-.13)/(low ? .16 : .097)));
  const shift = (t+seed*5)/(alert ? .71 : 1.42);
  const beat = Math.floor(shift);
  const glance = i => Math.sin(i*4.7+seed*19);
  const gaze = glance(beat-1) + (glance(beat)-glance(beat-1))*ease((shift-beat)/.092);
  const pulse = Math.sin((t/(alert ? 1.74 : low ? 3.78 : 3.12)+seed)*Math.PI*2);
  return {
    blink,
    gazeX: locked ? 0 : gaze*(alert ? 9 : 5),
    gazeY: locked ? 0 : low ? 6 : 1.5*glance(beat),
    lift: (alert ? .006 : low ? .004 : .003)*pulse,
    roll: locked ? 0 : gaze*(low ? .024 : .012),
  };
}

// The static neck pivot and shoulder origins belong to the rig, not animation
// clips. Restore offsets before the next timeline evaluation, including reverse seeks.
export function createLife(fig, id, eyes) {
  const directEyes = eyeTrack(eyes, id);
  const seed = seedOf(id);
  const pivot = fig.neck.parent;
  const origin = [pivot.position.y, fig.shoulderL.position.y, fig.shoulderR.position.y, pivot.rotation.z, pivot.rotation.x];
  function reset() {
    [pivot.position.y, fig.shoulderL.position.y, fig.shoulderR.position.y, pivot.rotation.z, pivot.rotation.x] = origin;
  }
  return {
    reset,
    apply(t, locked, frozen, acting = null) {
      reset();
      const state = !frozen && lifeAt(t,seed,fig.exprNow,locked);
      if (!state) return;
      state.acting = acting;
      if (acting) {
        state.lift += acting.lift;
        if (!locked) pivot.rotation.x += acting.pitch;
        state.gazeX *= .25;
      }
      directEyes(state,t);
      pivot.position.y += state.lift;
      pivot.rotation.z += state.roll;
      fig.shoulderL.position.y += state.lift*.78;
      fig.shoulderR.position.y += state.lift*.78;
      fig.setLife(state);
    },
  };
}
