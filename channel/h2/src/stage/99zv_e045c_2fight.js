  // ================================================================ H2-E045 ENGINE PASS C · 2 · hand-0 bar + low axe chops (stage, 2026-12-06)
  // Guide: pipeline/h2/guide/fight-matrix.md "Hand-0 bar + low axe chops (H2-E045 pass C)". The rig side (99zv_e045c_items.js) answers
  // pickBlow / candidates / strikePoint for a bar-family weapon in hand 0 and for a short axe at a head on the floor — only while
  // H2.MATRIX.E45C.on, which this mount pre hook sets per shot from S.m55 (shot / cast motion ≥ 55). A hand-0 auto bar blow also gets its
  // smear on hand 0 (resolveAutoBlows gives every non-knife smear to hand 1).
  {
    const MX = window.H2 && window.H2.MATRIX;
    if (MX && MX.E45C) {
      const propType = (p) => (!p ? null : typeof p === "string" ? p : p.type || null);
      const prop2At = (A, t) => { let p = A.prop2 ?? null; for (const s of A.do || []) { if (!s || (s.t ?? 0) > t) break; if (s.prop2 !== undefined) p = s.prop2; } return propType(p); };
      HOOKS.onMount("e045c_fight", { pre: (S) => {
        MX.E45C.on = !!S.m55;
        if (!S.m55) return;
        try {
          for (const A of S.list || []) for (const q of A.do || []) {
            const K = q && q.strike; if (!K || K.pose !== "auto" || K.hand !== 0 || K.smear !== undefined) continue;
            const ty = K.weapon || prop2At(A, q.t ?? 0), W = ty && MX.WEAPON[ty];
            if (W && (W.fam === "bar" || W.fam === "bat")) K.smear = { hand: 0, tip: W.len || 30 };
          }
        } catch (e) { /* keep safe */ }
      } });
    }
  }
