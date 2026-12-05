  // ================================================================ H2-E045 ENGINE PASS B · 9 · FOLEY EVENTS (stage, 2026-12-05, no motion level)
  // Guide: pipeline/h2/guide/foley.md "H2-E045 pass B". Chained into H2Stage.E039B.events (read by pipeline/h2/foley.mjs, unchanged): nothing
  // unless a shot uses the pass's names. Existing kit groups only (no new sounds):
  //   suspension_bridge loaded (load ≥ 0.4) → rs-rope-creak every ≈ 2.8 s until the first snap · each cable snap (and the implied one at
  //   `fall`) → chain-snap-taut + stack-groan (the deck rolling) · `fall` → dust-rumble (the span going into the gorge).
  {
    const E45 = (window.H2Stage && window.H2Stage.E045B) || {};
    if (window.H2Stage) window.H2Stage.E045B = E45;
    const fin = (v) => Number.isFinite(v);
    function eventsE045B(S) {
      const ev = []; if (!S || !S.objs) return ev;
      const BR = E45.bridge;
      for (const ob of S.objs) {
        const o = ob.o; if (!o || o.type !== "suspension_bridge" || !BR) continue; const id = o.id || "bridge";
        try {
          const sn = BR.snaps(o), tf = BR.fallAt(o), first = sn.length ? sn[0].at : tf, end = Math.min(fin(first) ? first : 1e9, (S.shotDur || 30) + 1);
          const G = BR.geo(o, S), x = (G.nL[0] + G.fL[0]) / 2;
          for (let t = 0.4; t < end; t += 2.8) { const St = BR.state(o, t, S); if (St.load >= 0.4) ev.push({ T: t, g: "rs-rope-creak", why: "the loaded bridge creaks on its cables", key: "e45k" + id + t.toFixed(2), x, vol: 0.6 + 0.4 * St.load }); }
          const snapsAll = sn.slice(); if (fin(tf) && sn.length < 2) snapsAll.push({ at: tf, side: "?" });
          for (const q of snapsAll) { ev.push({ T: q.at, g: "chain-snap-taut", why: "a bridge cable snaps", key: "e45s" + id + q.at, x: G.nL[0], vol: 1 }); ev.push({ T: q.at + 0.12, g: "stack-groan", why: "the deck rolls over on the broken side", key: "e45g" + id + q.at, x, vol: 0.85 }); }
          if (fin(tf)) ev.push({ T: tf + 0.5, g: "dust-rumble", why: "the span falls into the gorge", key: "e45f" + id, x, vol: 1 });
        } catch (e) { /* a broken object must not stop the foley */ }
      }
      return ev;
    }
    E45.events = eventsE045B;
    if (window.H2Stage && window.H2Stage.E039B && !window.H2Stage.E039B._e45b) { const ev0 = window.H2Stage.E039B.events; window.H2Stage.E039B = { ...window.H2Stage.E039B, events: (S) => (ev0 ? ev0(S) : []).concat(eventsE045B(S)), _e45b: true }; }
  }
