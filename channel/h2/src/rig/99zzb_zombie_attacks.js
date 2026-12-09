  // ================================================================ MOTION 57 · ZOMBIE ATTACK FAMILY (rig, 2026-12-08)
  // Guide: pipeline/h2/guide/fight-matrix.md "Zombie attack family (motion 57)".
  // Strictly 100% OPT-IN: `M.pickBlow` routes `type === "__zombie_claw"` (set by stage hook only at motion ≥ 57 or `stage.zombieAttacks`);
  // new pose names (`z_lunge_wind`, `z_claw_high`, `z_claw_swipe`, `z_lunge_low`, `z_claw_wind`, `z_pounce_floor`) are additive.
  // NOTE: Do NOT add `"__zombie_claw"` to `H2_MATRIX.WEAPON` (`weapon-check.mjs` checks every property on `WEAPON`).
  {
    const Z57_POSES = {
      z_lunge_wind: () => ({ lean: 14, bob: 8, ht: 4, legs: [{ a: 22, k: 24 }, { a: -20, k: 10 }], arms: [{ a: 26, e: 54 }, { a: 16, e: 64 }] }),
      z_claw_high: () => ({ lean: 24, bob: 2, ht: 6, legs: [{ a: 34, k: 26 }, { a: -28, k: 4 }], arms: [{ a: 124, e: -10 }, { a: 112, e: -6 }] }),
      z_claw_swipe: () => ({ lean: 28, bob: 6, ht: 10, legs: [{ a: 36, k: 32 }, { a: -30, k: 4 }], arms: [{ a: 96, e: 12 }, { a: 102, e: -10 }] }),
      z_lunge_low: () => ({ lean: 40, bob: 18, ht: 14, legs: [{ ik: [24, 0] }, { ik: [-22, 0] }], arms: [{ a: 68, e: 6 }, { a: 78, e: -4 }] }),
      z_claw_wind: () => ({ lean: 24, bob: 14, ht: 8, legs: [{ a: 24, k: 28 }, { a: -22, k: 12 }], arms: [{ a: 44, e: 32 }, { a: 36, e: 40 }] }),
      z_pounce_floor: () => ({ lean: 52, bob: 28, ht: 22, legs: [{ ik: [20, 0] }, { ik: [-20, 0] }], arms: [{ ik: [26, -12], elbow: "down" }, { ik: [32, -8], elbow: "down" }], ground: true }),
    };
    for (const k in Z57_POSES) {
      if (POSE[k]) throw new Error("H2 rig: zombie-attack pose name taken: " + k);
      POSE[k] = Z57_POSES[k];
    }
    const M = H2_MATRIX;
    if (M && M.BLOWS && !M.BLOWS.zombie) {
      M.BLOWS.zombie = [
        ["z_claw_high", "z_lunge_wind"],
        ["z_claw_swipe", "z_lunge_wind"],
        ["lunge", "z_lunge_wind"],
        ["z_lunge_low", "z_claw_wind"],
        ["z_pounce_floor", "z_claw_wind", 1],
      ];
      M.VARIANTS.zombie = [
        ["z_claw_high", "z_lunge_wind", "up"],
        ["z_claw_swipe", "z_lunge_wind", "side"],
        ["lunge", "z_lunge_wind", "thrust"],
        ["z_lunge_low", "z_claw_wind", "down"],
      ];
      M.FLEN.zombie = 0;
      for (const [pz] of M.VARIANTS.zombie) if (!M.FAMILY_OF[pz]) M.FAMILY_OF[pz] = "zombie";
      const pick0 = M.pickBlow;
      M.pickBlow = function pickBlowZ57(type, headY, o = {}) {
        if (type === "__zombie_claw" || (o && o.zombie)) {
          const pool = M.BLOWS.zombie.filter((b) => !!b[2] === !!o.lying);
          let best = null;
          for (const [pose, wind] of pool) {
            const sp = M.strikePoint(pose, "zombie", 0);
            const d = Math.abs(sp[1] - headY);
            if (!best || d < best.d) best = { pose, wind, sp, d };
          }
          return best && { pose: best.pose, wind: best.wind, sp: best.sp, tool: null, fam: "zombie", ground: !!o.lying, off: best.d };
        }
        return pick0(type, headY, o);
      };
    }
  }
