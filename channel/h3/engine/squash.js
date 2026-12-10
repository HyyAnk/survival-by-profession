// Bodies pressed flat (owner 2026-12-10: a zombie crushed by a vehicle, a collapsing structure or a heavy thing is
// "ép dẹt" — pressed flat like a cartoon, head always squashed; random arms / legs / the head come loose, sever.js with
// `squash: true`; one smashed on hard ground by a fall from a height is squashed too, docs/h3-death-kinds.md). Cartoon,
// never gory: no blood, the body is a flat doll on the ground.
//
// How: track.flats = [{ t, dur, k, spread, ring }] (motion-track.js `flatten`). From t the figure's root is scaled down
// along the world up axis (the root turns about Y only, so its local Y is the world's) toward its own ground, over `dur`,
// to `k` of its height, and a little wider (`spread`). (`ring` = a ring of dust where it lands: drawn by fx-scene.js.)
// A pure function of t: the scale is set from the figure's own height every frame, never accumulated.
import { clamp } from "./motion.js";

/** createSquash(figures, tracks) -> { apply(t) } | null (no track is pressed flat: nothing is built) */
export function createSquash(figures, tracks) {
  const list = [];
  for (const [id, track] of tracks) {
    const fig = figures.get(id);
    if (!fig || !track.flats || !track.flats.length) continue;
    const f = [...track.flats].sort((a, b) => a.t - b.t)[0];
    list.push({ fig, f, base: fig.root.scale.clone() });
  }
  if (!list.length) return null;
  return {
    apply(t) {
      for (const s of list) {
        const { fig, f, base } = s;
        const u = clamp((t - f.t) / Math.max(0.01, f.dur ?? 0.14), 0, 1);
        // (a fast press — a cartoon "splat")
        const e = u <= 0 ? 0 : u < 1 ? 1 - Math.pow(1 - u, 3) * (1 + 1.6 * u) : 1;
        const k = f.k ?? 0.14, w = 1 + (f.spread ?? 0.22) * e;
        fig.root.scale.set(base.x * w, base.y * (1 - (1 - k) * e), base.z * w);
      }
    },
  };
}
