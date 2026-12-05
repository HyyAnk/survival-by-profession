  // ================================================================ H2-E045 ENGINE PASS A · 9. the export (2026-12-05): H2Stage.E045A.events(S) for pipeline/h2/foley.mjs
  // (bell strokes, bites, oil stock, wheelchair roll / jam, strap lace / creak / snap, barrier heave / drop, dropped candles) + warn(S) for validate.
  {
    const E45 = (window.H2Stage.__E45A = window.H2Stage.__E45A || { fns: [] });
    window.H2Stage.E045A = {
      events: (S) => { const out = []; for (const fn of E45.fns) { try { out.push(...(fn(S) || [])); } catch (e) { /* one collector failing keeps the rest */ } } return out.filter((e) => e && Number.isFinite(e.T)).sort((a, b) => a.T - b.T); },
      warn: (S) => (S && S._e45warn ? S._e45warn.slice() : []),
    };
  }
