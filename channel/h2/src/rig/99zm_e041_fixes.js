  // ================================================================ H2-E041 FIX PASS (rig, 2026-12-02, no new motion level) — the spade as a weapon
  // Guide: pipeline/h2/guide/fight-matrix.md "The spade (H2-E041 fix pass)"; the loadout slots of the cabin tools: guide/cast-items.md
  // "Loadout slots for the E041 tools" (that part edits 90_motion_21_30.js: TOOL_UP21 / TOOL_LEN21 / LONG_TOOL21 / accepts21).
  //  · WEAPON spade = the BAT family, len 46 (the blade's middle past the fist, like the golf iron / hedge slasher): strike `pose: "auto"`,
  //    fight-gen `hit` and the motion-8 variety give the two-hand bat swings (bat_swing_level / bat_chop_high / bat_swing_high / _mid /
  //    _low, floor bat_chop) AND the jabs with the blade (bar_jab / bar_thrust — a spade jabs, unlike the axe / slasher). Before, a spade
  //    was not in the matrix and every automatic blow with one became a kick. Read only at cast motion ≥ 52 (or a shot's own stage.motion
  //    ≥ 52: `H2_MATRIX._shot52`, set by the stage hook `e041fix_spade`), so older episodes (a spade = kicks) draw exactly as before.
  //  · PROPS.spade with `fight52: true` (set by that stage hook on the spade of a figure that fights in the shot) = the same art drawn on
  //    the bat-v2 forearm frame (handle on along the forearm, the T-grip 9 behind the fist for the second hand, the blade's edge at ≈ 50)
  //    — the old drawing lay ACROSS the fist (a digging tool), at 90° to every bat swing. Without the flag (digging, carrying, a lower
  //    motion) the old drawing.
  {
    const M52s = () => { const c = typeof window !== "undefined" && window.H2_DATA && window.H2_DATA.cast; return !!((c && c.motion >= 52) || (H2_MATRIX && H2_MATRIX._shot52)); };
    const SPADE52 = Object.freeze({ fam: "bat", len: 46 });
    if (H2_MATRIX && H2_MATRIX.WEAPON && !Object.getOwnPropertyDescriptor(H2_MATRIX.WEAPON, "spade")) Object.defineProperty(H2_MATRIX.WEAPON, "spade", { get: () => (M52s() ? SPADE52 : undefined), enumerable: false, configurable: true });
    const spade0 = PROPS.spade;
    if (spade0) {
      PROPS.spade = (g, o) => {
        if (!(o && o.fight52) || o.lying) return spade0(g, o);
        PROPS.bat(g, { ...o, v2: true }); // the bat-v2 placement (g.__place: on along the forearm at the pose's own angle) — its art replaced
        while (g.firstChild) g.removeChild(g.firstChild);
        spade0(el("g", { transform: "matrix(0,1,1,0,0,0)" }, g), o); // the old art mirrored across the handle (x ↔ y): handle on +y, blade 37–50
      };
    }
  }
  // ---- H2-E041 fix pass (rig) END
