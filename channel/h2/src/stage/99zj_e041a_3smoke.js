  // ================================================================ H2-E041 ENGINE PASS A · 4. SMOKE CRAWL steps (2026-12-01, no motion level)
  // Guide: pipeline/h2/guide/aircraft.md "H2-E041 items — the cabin (engine pass A)". The smoke itself is the motion-45 `room_smoke`
  // (a layer from the ceiling down, drawn over the figures); the crawl is gait `low_crawl` (a prop stays in hand 1). New steps only:
  //   { t, crawl_sweep: { target (the dead one standing within reach of the crawler's hands), finish? (t of the axe coming down; t + 1.1;
  //     false = only the legs), puff? (true) } } — from the crawl: both hands take its ankles (pose crawl_grab), it goes down on its back
  //     at t, he comes up on his knees and shuffles up beside its head (head? = 84 units from its feet) (crawl_axe_wind) and the axe comes down on the head (crawl_axe) at `finish`: a dry dust
  //     puff, the body jolts and lies still. Gates: write the finisher as your own `strike` instead (finish: false) when a fight gate needs it.
  //   { t, pull_down: { who (a standing person), after? ("smoke_crouch"), crawl?: [x, y] (then both crawl there, dur from distance) } } —
  //     on the crouching helper: one arm up takes `who` by the belt (pull_down_reach), hauls down at t (pull_down); `who` staggers and
  //     drops under the smoke into `after`.
  //  H2Stage.E041A.events → crawl-grab, body-drop-floor, axe-chop-floor, pull-down.
  //  Fix 2026-12-02 (E041 fight agents: "the dead one never falls"): the added steps were tagged `_e41s` — the marker pass B's slide hook
  //  (`e041b_slide`, runs after this one) strips from every actor on a re-mount — so they were all removed. Own marker `_e41sm` now.
  {
    const X = E37A, hidS = X.hid;
    const E41 = (window.H2Stage.__E41A = window.H2Stage.__E41A || { fns: [] });
    const evS = (S) => (S._e41sm || hidS(S, "_e41sm", []));
    const cloneDoS = (A) => { A.do = (A.do || []).map((q) => (q && typeof q === "object" ? Object.defineProperties({}, Object.getOwnPropertyDescriptors(q)) : q)); };
    const addDoS = (A, add) => { for (const q of add) hidS(q, "_e41sm", true); A.do = (A.do || []).concat(add).sort((a, b) => (a.t ?? 0) - (b.t ?? 0)); };
    HOOKS.onMount("e041a_smoke", {
      pre(S) {
        const L = (S.list || []).filter((A) => (A.do || []).some((q) => q && (q.crawl_sweep || q.pull_down)));
        if (!L.length || S._e41sDone) return; hidS(S, "_e41sDone", true);
        const ev = evS(S);
        for (const A of L) {
          cloneDoS(A); const add = [];
          for (const q of A.do) {
            if (!q || q._e41s2) continue;
            if (q.crawl_sweep) {
              hidS(q, "_e41s2", true); const C = typeof q.crawl_sweep === "string" ? { target: q.crawl_sweep } : q.crawl_sweep, V = S.actors[C.target], T = q.t ?? 0;
              if (!V) continue;
              const [vx, vy] = posBefore(V, T), [ax, ay] = posBefore(A, T), dir = Math.sign(vx - ax) || A.face || 1, fin = C.finish === false ? null : C.finish ?? T + 1.1, sv = scaleAt(S.plate, vy, vx), headX = vx + dir * (C.head ?? 84) * sv;
              add.push({ t: Math.max(0, T - 0.32), face: dir }, { t: Math.max(0, T - 0.3), pose: "crawl_grab", blend: 0.16 });
              cloneDoS(V); addDoS(V, [{ t: T, jolt: { lean: -10 } }, { t: T + 0.02, down: { style: "back", dur: 0.55 } }]);
              ev.push({ T: T - 0.05, g: "crawl-grab", x: vx, vol: 0.55, why: "ankles grabbed from the floor", key: A.key }, { T: T + 0.55, g: "body-drop-floor", x: vx, vol: 0.8, why: "the dead taken off its feet", key: C.target });
              if (fin != null) {
                // he comes up on his knees beside the body (half a body length short of its head side), the axe up, then down
                add.push({ t: T + 0.22, pose: "crawl_axe_wind", blend: 0.2 }, { t: T + 0.3, go: { to: [Math.round(headX - dir * 30 * sv), vy], dur: +Math.max(0.2, fin - 0.5 - (T + 0.3)).toFixed(3), pose: "crawl_axe_wind" } }, { t: fin - 0.04, pose: "crawl_axe", blend: 0.04 }, { t: fin + 0.6, pose: C.after || "crawl_axe_wind", blend: 0.35 });
                addDoS(V, [{ t: fin, jolt: { lean: 6 } }]);
                if (C.puff !== false) { hidS(q, "_puff41", [headX, vy - 6 * sv]); }
                ev.push({ T: fin, g: "axe-chop-floor", x: vx, vol: 0.85, why: "the axe finishes it on the floor", key: A.key });
              }
            }
            if (q.pull_down) {
              hidS(q, "_e41s2", true); const P = typeof q.pull_down === "string" ? { who: q.pull_down } : q.pull_down, V = S.actors[P.who], T = q.t ?? 0;
              if (!V) continue;
              const [vx, vy] = posBefore(V, T), [ax] = posBefore(A, T), dir = Math.sign(vx - ax) || A.face || 1;
              add.push({ t: Math.max(0, T - 0.34), face: dir }, { t: Math.max(0, T - 0.32), pose: "pull_down_reach", blend: 0.18 }, { t: T, pose: "pull_down", blend: 0.1 }, { t: T + 0.5, pose: P.mine || "smoke_crouch", blend: 0.3 });
              cloneDoS(V); addDoS(V, [{ t: T + 0.02, pose: "stagger", blend: 0.08, expr: "scared" }, { t: T + 0.24, pose: P.after || "smoke_crouch", blend: 0.2 }]);
              ev.push({ T, g: "pull-down", x: vx, vol: 0.6, why: "pulled down under the smoke", key: P.who });
              if (Array.isArray(P.crawl)) {
                const s = scaleAt(S.plate, vy, vx), d = Math.hypot(P.crawl[0] - vx, P.crawl[1] - vy), dur = +(Math.max(0.8, d / (60 * s))).toFixed(2);
                add.push({ t: T + 0.7, go: { to: [P.crawl[0] - dir * 30 * s, P.crawl[1]], dur, gait: "low_crawl" } });
                addDoS(V, [{ t: T + 0.75, go: { to: [P.crawl[0], P.crawl[1]], dur, gait: "low_crawl" } }]);
              }
            }
          }
          addDoS(A, add);
        }
      },
      post(S) {
        // the dust puff on the finisher (an `impact` object, the engine's own dry puff)
        if (!OBJ.impact || S._e41sPuff) return; hidS(S, "_e41sPuff", true);
        for (const A of S.list || []) for (const q of A.do || []) {
          if (!q || !q._puff41 || !q.crawl_sweep) continue;
          const C = typeof q.crawl_sweep === "string" ? { target: q.crawl_sweep } : q.crawl_sweep, fin = C.finish ?? (q.t ?? 0) + 1.1;
          try { const o = { type: "impact", x: q._puff41[0], y: q._puff41[1], at: fin, _stage: S }; const g = el("g", {}, S.front); S.objs.push({ o, g, E: OBJ.impact.make(g, o, `${S.shot.id}e41p${S.objs.length}`), sortable: false }); } catch (e) { /* no puff */ }
        }
      },
    });
    E41.fns.push((S) => (S._e41sm || []).slice());
  }
  // ---- H2-E041 pass A · smoke crawl END
