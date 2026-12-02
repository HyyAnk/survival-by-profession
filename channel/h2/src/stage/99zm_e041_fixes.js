  // ================================================================ H2-E041 FIX PASS (stage, 2026-12-02, no new motion level)
  // Three bugs the E041 fight agents reported:
  //  1. the smoke-crawl steps vanished (pass A's `crawl_sweep` / `pull_down` steps were stripped by pass B's slide hook) — fixed in
  //     99zj_e041a_3smoke.js (its own step marker `_e41sm`); guide/aircraft.md "H2-E041 items — the cabin (engine pass A)".
  //  2. the spade is a weapon (rig 99zm_e041_fixes.js: WEAPON spade = bat family 46 at motion ≥ 52). Mount pre hook `e041fix_spade`
  //     (registered last → runs FIRST): `H2_MATRIX._shot52` = this shot's motion-52 flag (a shot of its own at stage.motion ≥ 52 in an
  //     older episode); at motion ≥ 52 the spade of a figure that FIGHTS in the shot (a strike / combo / fend / pin / trip / takedown /
  //     clinch step, or the prop's own `fight: true`) gets `fight52: true` = drawn on the bat-v2 forearm frame. A figure that only
  //     digs / carries keeps the old across-the-fist spade. guide/fight-matrix.md "The spade (H2-E041 fix pass)".
  //  3. loadout slots for crash_axe / knife_pole / pike_pole / fire_axe — rig 90_motion_21_30.js + 92_motion_19_23.js (freeFor / the
  //     default home); guide/cast-items.md "Loadout slots for the E041 tools".
  {
    const FIGHTS52 = (A) => (A.do || []).some((q) => q && (q.strike || q.combo || q.fend || q.pin || q.trip || q.takedown || q.clinch));
    const isSpade = (p) => !!p && (p === "spade" || (typeof p === "object" && p.type === "spade"));
    const flag = (p) => ({ ...(typeof p === "string" ? { type: p, hand: 1 } : p), fight52: true });
    HOOKS.onMount("e041fix_spade", {
      pre(S) {
        if (H.MATRIX) H.MATRIX._shot52 = !!S.m52;
        if (!S.m52) return;
        for (const A of S.list || []) {
          const own = [A.prop, ...(A.do || []).map((q) => q && q.prop)].some((p) => isSpade(p) && typeof p === "object" && p.fight === true);
          if (!own && !FIGHTS52(A)) continue;
          if (!(isSpade(A.prop) || (A.do || []).some((q) => q && isSpade(q.prop)))) continue;
          if (isSpade(A.prop) && !A.prop.fight52) A.prop = flag(A.prop);
          // a step that hands him a spade: a copy of the step (the shot's own data stays as written; hidden fields kept)
          A.do = (A.do || []).map((q) => {
            if (!q || !isSpade(q.prop) || q.prop.fight52) return q;
            const c = Object.defineProperties({}, Object.getOwnPropertyDescriptors(q)); c.prop = flag(q.prop); return c;
          });
        }
      },
    });
  }
  // ---- H2-E041 fix pass (stage) END
