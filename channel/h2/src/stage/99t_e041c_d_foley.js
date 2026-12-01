  // ================================================================ H2-E041 ENGINE PASS C · FOLEY EVENTS (stage, 2026-12-01, no motion level)
  // Guide: pipeline/h2/guide/foley.md "H2-E041 pass C". Chained into H2Stage.E039B.events (read by pipeline/h2/foley.mjs, which stays
  // unchanged): nothing unless a shot uses pass C's names. Existing kit groups only (no new sounds):
  //   plate_piece lights coming on → lights-blaze-hum · its tip: the wheels over the lip → stack-groan, it goes → stack-groan + dust-rumble ·
  //   its breakup (the far impact) → container-crash + dust-rumble · gpu_cart `run` from t > 0 → engine-catch · its cable tearing out →
  //   cable-whip-snap + poke-sparks · tug `barSnap` → chain-snap-taut · ditching touching the water → splash-small (+ a later one).
  //   H2Stage.E041C = the pass's helpers (boarded, tearAt, snapAt, tipTimes, ditchTimes, msGeo, events).
  {
    const fin = (v) => Number.isFinite(v);
    function eventsE041C(S) {
      const ev = [], H = E041C;
      for (const ob of (S && S.objs) || []) {
        const o = ob.o; if (!o) continue; const id = o.id || "";
        try {
          if (o.type === "plate_piece" && (o.lights || o.tip || o.breakup)) {
            const L = o.lights;
            if (L && L.on != null) { const t1 = typeof L.on === "number" ? L.on : Array.isArray(L.on) ? (L.on.find((k) => k[1] > 0) || [])[0] : null; if (fin(t1) && t1 > 0) ev.push({ T: t1, g: "lights-blaze-hum", why: "the cabin lights come on, a long row of windows", key: "e41l" + id, vol: 0.6 }); }
            const T = o.tip && H.tipTimes ? H.tipTimes(S, id) : null;
            if (T && fin(T.t0)) {
              ev.push({ T: T.t0, g: "stack-groan", why: "the main wheels go over the lip: the hull sags and groans", key: "e41g" + id, vol: 1 });
              ev.push({ T: T.tGo, g: "stack-groan", why: "the jet tips back over the edge", key: "e41h" + id, vol: 0.9 });
              ev.push({ T: T.tGo + T.go * 0.6, g: "dust-rumble", why: "torn turf and dust at the lip as it slides away", key: "e41d" + id, vol: 0.8 });
            }
            const B = o.breakup;
            if (B && fin(B.at)) { ev.push({ T: B.at, g: "container-crash", why: "far below the jet hits the hillside and breaks apart", key: "e41c" + id, vol: 0.85 }); ev.push({ T: B.at + 0.35, g: "dust-rumble", why: "dry dust rolling down the hillside", key: "e41r" + id, vol: 0.75 }); }
          }
          if (o.type === "gpu_cart") {
            const R = Array.isArray(o.run) ? o.run : null; if (R) for (const r of R) if (fin(r[0]) && r[0] > 0) ev.push({ T: r[0], g: "engine-catch", why: "the ground power unit's diesel catches", key: "e41e" + id + r[0], x: o.x, vol: 0.7 });
            const tt = H.tearAt ? H.tearAt(S, id) : null;
            if (fin(tt)) { ev.push({ T: tt, g: "cable-whip-snap", why: "the power cable pulls taut and tears out of its socket", key: "e41t" + id, x: o.x, vol: 0.95 }); ev.push({ T: tt + 0.04, g: "poke-sparks", why: "a spark at the torn socket", key: "e41s" + id, x: o.x, vol: 0.6 }); }
          }
          if (o.type === "vehicle" && o.kind === "tug" && o.barSnap != null && H.snapAt) {
            const ts = H.snapAt(S, o); if (fin(ts)) ev.push({ T: ts, g: "chain-snap-taut", why: "the tow bar snaps", key: "e41b" + id, x: o.x, vol: 1 });
          }
          if (o.type === "ditching" && H.ditchTimes) {
            const D = H.ditchTimes(o); ev.push({ T: D.touch, g: "splash-small", why: "the far jet touches the sea: a long low splash", key: "e41w" + id, vol: 0.55 }); ev.push({ T: D.touch + 1.1, g: "splash-small", why: "the plume runs out behind it", key: "e41v" + id, vol: 0.4 });
          }
        } catch (e) { /* an event never breaks foley */ }
      }
      return ev.filter((e) => fin(e.T));
    }
    E041C.events = eventsE041C;
    if (typeof H2Stage !== "undefined" && H2Stage) {
      H2Stage.E041C = E041C;
      if (H2Stage.E039B && !H2Stage.E039B._e41c) { const ev0 = H2Stage.E039B.events; H2Stage.E039B = { ...H2Stage.E039B, events: (S) => (ev0 ? ev0(S) : []).concat(eventsE041C(S)), _e41c: true }; }
    }
  }
