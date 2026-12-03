  // ================================================================ H2-E043 ENGINE PASS B · 9 · FOLEY EVENTS (stage, 2026-12-04, no motion level)
  // Guide: pipeline/h2/guide/foley.md "H2-E043 pass B". Chained into H2Stage.E039B.events (read by pipeline/h2/foley.mjs, unchanged): nothing
  // unless a shot uses the pass's names. Existing kit groups only (no new sounds):
  //   plate_piece path start (with water / wash) → stack-groan · water entry → splash-body + dust-rumble · wash over the quay → splash-small ·
  //   topple → cp-crash-wood · crowd sweep → dust-rumble (first one under the hull) · drag_chain rip → chain-snap-taut + container-crash ·
  //   windlass run → boat-anchor-drop (every ≈ 3 s while it runs) · its stop → e40-brake-clunk · brake_release / brake_set → e40-brake-clunk ·
  //   wood fall_through → cp-creak (the crack) + cp-crash-wood (the break) + fall-wood (the landing).
  //   H2Stage.E043B = the pass's helpers (waterTimes, sweepTimes, ripTimes, windlass, bearingAt, events).
  {
    const E43 = (window.H2Stage && window.H2Stage.E043B) || {};
    if (window.H2Stage) window.H2Stage.E043B = E43;
    const fin = (v) => Number.isFinite(v);
    function eventsE043B(S) {
      const ev = []; if (!S || !S.objs) return ev;
      for (const ob of S.objs) {
        const o = ob.o; if (!o) continue; const id = o.id || o.type;
        try {
          if (o.type === "plate_piece" && (o.water != null || o.wash || o.topple != null)) {
            const p0 = Array.isArray(o.path) && o.path.length ? o.path[0].at : null; if (fin(p0) && (o.water != null || o.wash)) ev.push({ T: p0, g: "stack-groan", why: "the hull starts to move: a long groan of timber and steel", key: "e43g" + id, vol: 0.9 });
            const tw = E43.waterTimes ? E43.waterTimes(S, o.id) : null;
            if (tw && fin(tw.tIn)) { ev.push({ T: tw.tIn, g: "splash-body", why: "the hull goes into the water: a huge splash", key: "e43w" + id, x: tw.xIn, vol: 1 }); ev.push({ T: tw.tIn + 0.2, g: "dust-rumble", why: "the water heaving as she goes in", key: "e43r" + id, vol: 0.8 }); }
            const W = o.wash; if (W && W.over && W.over.length && fin(W.from && W.from[0])) { const at = W.at ?? (tw && fin(tw.tIn) ? tw.tIn + 0.15 : 0), xe = (W.dir ?? 1) < 0 ? Math.max(...W.over.map((p) => p[0])) : Math.min(...W.over.map((p) => p[0])); ev.push({ T: at + Math.abs(xe - W.from[0]) / (W.speed ?? 300), g: "splash-small", why: "the wave slops over the quay edge", key: "e43q" + id, x: xe, vol: 0.85 }); }
            const T = o.topple == null ? null : typeof o.topple === "number" ? { at: o.topple } : o.topple; if (T && fin(T.at)) ev.push({ T: T.at + (T.dur ?? 0.55), g: "cp-crash-wood", why: "the timber shore clatters down flat", key: "e43t" + id, vol: 0.85 });
          }
          if (o.type === "drag_chain" && E43.ripTimes) { const R = E43.ripTimes(S); if (fin(R[id])) { ev.push({ T: R[id], g: "chain-snap-taut", why: "the drag chain goes taut and tears its pile off the ground", key: "e43c" + id, x: o.pile && o.pile[0], vol: 1 }); ev.push({ T: R[id] + 0.05, g: "container-crash", why: "the heap of chain thrown and dragged", key: "e43d" + id, x: o.pile && o.pile[0], vol: 0.8 }); } }
          if (o.type === "windlass_run" && E43.windlass) {
            const W = E43.windlass(S, o.id); if (!W) continue; const x = o.brake ? o.brake.x : o.path && o.path[0] ? o.path[0][0] : undefined;
            for (const b of W.brakes) ev.push({ T: b.t, g: "e40-brake-clunk", why: b.kind === "release" ? "the brake wheel spun loose" : "the brake slammed on", key: "e43b" + id + b.t, x, vol: 0.9 });
            for (const r of W.runs) { const end = Math.min(r[1], (S.shotDur || 30) + 1); for (let t = r[0]; t < end; t += 3) ev.push({ T: t, g: "boat-anchor-drop", why: "the anchor chain roars out over the gypsy", key: "e43a" + id + t.toFixed(2), x, vol: 1 }); if (r[1] < 1e8) ev.push({ T: r[1], g: "e40-brake-clunk", why: "the chain stops with a shudder", key: "e43s" + id, x, vol: 0.8 }); }
          }
        } catch (e) { /* a broken object must not stop the foley */ }
      }
      for (const cw of S.crowds || []) { const K = cw.C._kills; if (!K) continue; let first = null; K.forEach((k) => { if (k && k._sw43 && (first == null || k.t < first)) first = k.t; }); if (fin(first)) ev.push({ T: first, g: "dust-rumble", why: "the dead under the hull go down as it slides over them", key: "e43k" + (cw.C.id || ""), vol: 0.9 }); }
      for (const w of S._e43wood || []) { ev.push({ T: w.t - 0.25, g: "cp-creak", why: "the rotten tread cracks under her", key: "e43x" + w.actor + w.t, x: w.x, actor: w.actor, vol: 0.7 }); ev.push({ T: w.t, g: "cp-crash-wood", why: "the tread breaks through", key: "e43y" + w.actor + w.t, x: w.x, actor: w.actor, vol: 0.9 }); ev.push({ T: w.tl, g: "fall-wood", why: "she lands on the landing below", key: "e43z" + w.actor + w.t, x: w.x, actor: w.actor, vol: 0.9 }); }
      return ev;
    }
    E43.events = eventsE043B;
    if (window.H2Stage && window.H2Stage.E039B && !window.H2Stage.E039B._e43b) { const ev0 = window.H2Stage.E039B.events; window.H2Stage.E039B = { ...window.H2Stage.E039B, events: (S) => (ev0 ? ev0(S) : []).concat(eventsE043B(S)), _e43b: true }; }
  }
