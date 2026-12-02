  // ================================================================ H2-E042 ENGINE PASS C v2 · RIG ADDITIONS (2026-12-02)
  // Opt-in outlaw smirk/grin expressions + standing wall-pin kill pose & lowered crossbow stance — guide/cast-items.md & guide/set-pieces.md.
  {
    if (!EXPR.smirk) EXPR.smirk = { eyes: "squint", mouth: "smirk", gaze: [0.4, 0] };
    if (!EXPR.grin) EXPR.grin = { eyes: "happy", mouth: "smirk", gaze: [0.2, -0.1] };
    // Unconscious / eliminated zombie face pinned upright against a wall (closed eyes + slack open zombie mouth, no blink)
    if (!EXPR.wall_pin_dead) EXPR.wall_pin_dead = { eyes: "closed", mouth: "zombie", noBlink: true };

    // Standing wall-pinned kill pose: pinned upright against a concrete wall by a crossbow bolt through the upper forehead,
    // knees buckled/slack, arms dangling lifeless straight down, head slightly tilted back so the unconscious face reads clearly.
    if (!POSE.wall_pin) {
      POSE.wall_pin = (v = 0) => ({
        lean: -6, bob: 8, ht: -9 + 2 * v,
        legs: [{ a: 14, k: 28 }, { a: -4, k: 38 }],
        arms: [{ a: -10, e: 12 }, { a: 8, e: 16 }],
      });
    }

    // Cool lowered crossbow stance (hero lowering crossbow to his hip after a clean kill)
    if (!POSE.crossbow_lower) {
      POSE.crossbow_lower = () => ({
        lean: -4, bob: 1, ht: 2,
        legs: [{ a: -10, k: 6 }, { a: 12, k: 8 }],
        arms: [{ a: -14, e: 16 }, { a: 28, e: 26 }],
      });
    }
  }
  // ---- H2-E042 engine pass C v2 (rig) END
