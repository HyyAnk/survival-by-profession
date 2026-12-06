  // ================================================================ H2-E045 ENGINE PASS F · stage (2026-12-06, no new motion level)
  // Guides: cast-items.md "H2-E045 pass F — packs on the lying, leather holster", set-pieces.md "H2-E045 pass F — look3 systemic fixes".
  // Marks every figure of a shot at motion ≥ 55 (`S.m55`: shot / cast motion) with `F.m55`, so the rig's pass-F body-item fixes (a backpack
  // slides under a body lying on its back; a loadout pistol holster in tan leather) draw only there. The other pass-F fixes live in their
  // objects' own modules (suspension_bridge towers, church_bell `rope.fade`, candle_field sooted votives, fuel_sheet glow) and read S.m55.
  {
    HOOKS.onMount("e045f_m55", { post: (S) => {
      if (!S.m55) return;
      for (const A of S.list || []) if (A && A.F) A.F.m55 = true;
      for (const c of S.crowds || []) for (const m of c.m || []) if (m && m.F) m.F.m55 = true;
    } });
  }
