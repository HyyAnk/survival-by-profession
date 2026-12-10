// What an explosion does to bodies, by its kind (owner 2026-12-10: "nên được thay đổi tùy theo tính chất vụ nổ" — the
// blown-apart core and the other zones depend on what blew up; docs/h3-death-kinds.md "Blast kinds").
//
// An explosion `{ kind: "explosion", type, size, zones }`: `type` picks the row, `size` scales its radii (metres × size),
// `zones` overrides any field for one blast. fx-expand.js sets the type of what it makes: a grenade → "grenade", a car
// blast → "fuel", a collapse charge → "charge". No type = "generic" (the values every blast had before 2026-12-10).
//
//   core   blown apart (head, arms, legs all off), the dead only           r   near: thrown, killed, limbs off
//   r2     mid: knocked down, gets up                                       r3  far: a jolt / flinch
//   limbs  [n, n close]: limbs a near body loses (close = inside 55 % of r)  pool  which limbs, weighted by repeats
//   throw  × how far a near body is thrown                                  burn  near bodies catch fire (false: they do not)
//   crowd  × the radii for crowd bodies (crowd-sim.js, sqrt-of-size scaling)
export const BLAST_TYPES = {
  // what any blast did before the kinds: a medium blast with fire
  generic: { core: 1.1, r: 2.6, r2: 5.5, r3: 9, limbs: [1, 2], throw: 1, burn: true },
  // a frag grenade: small fireball, but shrapnel takes limbs far out; little fire
  grenade: { core: 0.9, r: 3.0, r2: 6.0, r3: 10, limbs: [1, 3], throw: 0.85, burn: false },
  // a gas cylinder / propane tank: a big fireball that pushes and burns more than it cuts
  gas: { core: 1.6, r: 3.4, r2: 6.5, r3: 11, limbs: [0, 1], throw: 1.15, burn: true, burnDur: 18 },
  // a car / fuel drum: fire first
  fuel: { core: 1.3, r: 3.2, r2: 6.0, r3: 10, limbs: [1, 1], throw: 1.05, burn: true, burnDur: 18 },
  // dynamite / C4 / a demolition charge: the hardest push, the widest core, a flash of heat but little fire
  charge: { core: 2.0, r: 3.6, r2: 7.0, r3: 12, limbs: [2, 2], throw: 1.3, burn: false },
  // a land mine: under the feet — the legs go first, a small reach
  mine: { core: 1.0, r: 2.2, r2: 4.5, r3: 8, limbs: [1, 2], pool: ["legL", "legR", "legL", "legR", "armL", "armR"], throw: 1, burn: false },
  // a rocket / shell: a wide hard blast with fire
  rocket: { core: 1.5, r: 3.2, r2: 6.5, r3: 11, limbs: [2, 2], throw: 1.2, burn: true },
};
const POOL = ["armL", "armR", "legL", "legR"];

/** The zones of one explosion (radii in metres, already × size): { core, r, r2, r3, limbs, pool, throw, burn, burnDur, sever, type } */
export function blastZones(e) {
  const type = BLAST_TYPES[e.type] ? e.type : "generic";
  if (e.type && !BLAST_TYPES[e.type]) console.warn(`[H3 blast] explosion type "${e.type}" unknown — generic (${Object.keys(BLAST_TYPES).join(", ")})`);
  const T = BLAST_TYPES[type], z = e.zones || {}, size = e.size ?? 1;
  const pick = (k) => (z[k] ?? T[k]);
  return {
    type, size,
    core: (z.core ?? T.core) * size, r: pick("r") * size, r2: pick("r2") * size, r3: pick("r3") * size,
    limbs: z.limbs ?? T.limbs, pool: z.pool ?? T.pool ?? POOL, throw: z.throw ?? T.throw ?? 1,
    // (`zones.burn: false` / `burn: true` win over the kind)
    burn: z.burn ?? T.burn, burnDur: z.burnDur ?? T.burnDur ?? 14, sever: z.sever,
  };
}
