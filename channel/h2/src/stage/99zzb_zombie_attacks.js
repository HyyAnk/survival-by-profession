  // ================================================================ MOTION 57 · ZOMBIE ATTACK FAMILY (stage, 2026-12-08)
  // Guide: pipeline/h2/guide/fight-matrix.md "Zombie attack family (motion 57)".
  // Strictly 100% OPT-IN: active only when `S.m57` (`cast.motion >= 57` or `stage.motion >= 57`) or `stage.zombieAttacks`.
  // Routes `strike: { pose: "auto" }` on a zombie actor (or an actor already `turned: true` by that step) to `"__zombie_claw"`,
  // so `resolveAutoBlows` / `H2_E033F` pick from `H2.MATRIX.BLOWS.zombie` (lunge/claw/pounce) instead of `"boot"` kicks.
  {
    HOOKS.onMount("zombie_attacks57", {
      pre(S) {
        if (!S || !(S.m57 || (S.shot && S.shot.stage && S.shot.stage.zombieAttacks))) return;
        for (const A of S.list || []) {
          const baseZombie = !!(A.spec && A.spec.kind === "zombie") || A.turned === true;
          for (const q of A.do || []) {
            if (!q || !q.strike || typeof q.strike !== "object") continue;
            const K = q.strike;
            if (K.pose !== "auto" || K.weapon !== undefined) continue;
            const qt = q.t ?? 0;
            const isZ = baseZombie || (A.do || []).some((r) => r && r.turned === true && (r.t ?? 0) <= qt);
            if (isZ) q.strike = { ...K, weapon: "__zombie_claw" };
          }
        }
      },
    });
  }
