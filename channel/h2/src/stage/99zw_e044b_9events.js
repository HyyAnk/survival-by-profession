  // ================================================================ H2-E044 ENGINE PASS B · 9 · FOLEY EVENTS (stage, 2026-12-06, no motion level)
  // Guide: pipeline/h2/guide/foley.md "H2-E044 pass B". Chained into H2Stage.E039B.events (read by pipeline/h2/foley.mjs):
  // emits ZERO cues unless a shot uses Pass B objects/keys, using only verified existing kit groups.
  {
    const E44 = (window.H2Stage && window.H2Stage.E044B) || {};
    if (window.H2Stage) window.H2Stage.E044B = E44;
    const fin = (v) => Number.isFinite(v);

    function eventsE044B(S) {
      const ev = [];
      if (!S) return ev;
      const dur = (S.shotDur || 30) + 0.5;

      for (const ob of S.objs || []) {
        const o = ob.o;
        if (!o) continue;
        const id = o.id || o.type || "o";
        try {
          // 1. Blueprint roll unrolling
          if (o.type === "blueprint_roll" && Array.isArray(o.unroll) && o.unroll.length) {
            let tUn = fin(o.unroll[0]) ? o.unroll[0] : null;
            if (tUn == null) {
              for (let i = 1; i < o.unroll.length; i++) {
                if (Array.isArray(o.unroll[i]) && Array.isArray(o.unroll[i - 1]) && o.unroll[i][1] > o.unroll[i - 1][1]) { tUn = o.unroll[i - 1][0]; break; }
              }
            }
            if (fin(tUn) && tUn >= 0 && tUn < dur) ev.push({ T: tUn, g: "paper-flip", why: "blueprint unrolls", key: "e44bp" + id, x: o.x ?? 960, vol: 0.72 });
          }

          // 2. Ice rink control booth `horn_panel` switch
          if (o.type === "horn_panel" && fin(o.switchAt)) {
            ev.push({ T: o.switchAt, g: "switch-throw-clunk", why: "goal horn switch thrown", key: "e44hp" + id, x: o.x ?? 960, vol: 0.85 });
            if (o.battery !== false) ev.push({ T: o.switchAt + 0.03, g: "arc-zap", why: "battery clamp spark", key: "e44hps" + id, x: o.x ?? 960, vol: 0.45 });
          }

          // 3. Kellside Ice Rink `roof_fold` (`sag` / `v_fold` / `horn`)
          if (o.type === "roof_fold" && (o.v_fold || o.horn || o.sag != null) && E44.rink) {
            const G = E44.rink.vfSpec(o), x = G.hx;
            if (G.hasV && G.at < dur) {
              if (G.at > 0.6) ev.push({ T: Math.max(0, G.at - 0.65), g: "stack-groan", why: "snow-loaded steel roof trusses groan", key: "e44rfg" + id, x, vol: 0.85 });
              ev.push({ T: G.at, g: "chain-snap-taut", why: "rink mid-span roof chord buckles", key: "e44rfs" + id, x, vol: 0.95 });
              ev.push({ T: G.at + 0.1, g: "stack-groan", why: "wide-span roof folds inward in a V", key: "e44rfv" + id, x, vol: 1.0 });
              ev.push({ T: G.tLand - 0.04, g: "stack-crash", why: "V-folded steel roof and snow slam onto the ice", key: "e44rfc" + id, x, vol: 1.15 });
              ev.push({ T: G.tLand + 0.12, g: "dust-rumble", why: "50-day wet snow avalanche buries the rink", key: "e44rfd" + id, x, vol: 1.0 });
            } else if (o.sag != null && !G.hasV) {
              ev.push({ T: 0.35, g: "stack-groan", why: "sagging roof trusses creak under wet snow", key: "e44rfsag" + id, x, vol: 0.55 });
            }
            if (o.horn) {
              const hp0 = E44.rink.hornPosAt(o, 0), bury = hp0 ? hp0.buryAt : 1e9;
              const win = Array.isArray(o.horn.on) ? o.horn.on : o.horn.on === false ? [] : [[0, dur]];
              for (const [a, b] of win) {
                const endH = Math.min(b ?? dur, bury, dur);
                for (let t = Math.max(0.05, a); t < endH - 0.2; t += 2.6) {
                  ev.push({ T: t, g: "boat-horn", why: "rink goal horn blares over centre ice", key: "e44hn" + id + t.toFixed(1), x, vol: 0.88 });
                }
              }
              if (fin(bury) && bury < dur) {
                ev.push({ T: bury + 0.08, g: "bale-thud", why: "buried goal horn muffles out under snow", key: "e44hnb" + id, x, vol: 0.78 });
              }
            }
          }

          // 4. Escalator shaft `trench_fire`
          if (o.type === "trench_fire" && E44.trenchFire) {
            const G = E44.trenchFire.tfGeo(o), x = G.nMid[0];
            if (o.flare !== false && G.at >= 0 && G.at < dur) {
              ev.push({ T: G.at + 0.05, g: "e40-flare-hiss", why: "road flare hisses under the lowest wooden step", key: "e44tff" + id, x, vol: 0.72 });
            }
            if (G.tRun < dur) {
              ev.push({ T: Math.max(0, G.tRun), g: "ignite", why: "grease and wooden treads catch into a trench sheet", key: "e44tfi" + id, x, vol: 0.95 });
              ev.push({ T: Math.max(0, G.tRun + 0.22), g: "fire-roar", why: "trench fire accelerates up the 30-degree escalator shaft", key: "e44tfr" + id, x, vol: 1.05 });
              for (let t = Math.max(0.2, G.tRun + 1.8); t < dur; t += 2.7) {
                ev.push({ T: t, g: "fire-bed", why: "escalator chimney fire roars", key: "e44tfb" + id + t.toFixed(1), x, vol: 0.85 });
              }
            }
            if (o.topBlast !== false && G.tTop < dur) {
              ev.push({ T: Math.max(0, G.tTop - 0.08), g: "fire-catch", why: "chimney fire erupts into the ticket hall arch", key: "e44tft" + id, x: G.fMid[0], vol: 1.1 });
            }
          }

          // 5. Chained `bunk_gate` & `hand_wheel.jamBar`
          if (o.type === "bunk_gate" && E44.gate) {
            const Q = o.quad || [[900, 300], [960, 300], [960, 850], [900, 850]], x = (Q[0][0] + Q[1][0]) / 2;
            if (o.lean != null) {
              const tL = Array.isArray(o.lean) && o.lean.length ? o.lean[0][0] : 0.3;
              if (tL < dur) {
                ev.push({ T: Math.max(0.05, tL), g: "fence-strain", why: "chained bunk-frame gate strains under dead weight", key: "e44bgl" + id, x, vol: 0.8 });
                ev.push({ T: Math.max(0.15, tL + 0.25), g: "chain-rattle", why: "corridor gate chains pull taut", key: "e44bgc" + id, x, vol: 0.78 });
              }
            }
            if (o.tear && fin(o.tear.at) && o.tear.at < dur) {
              ev.push({ T: o.tear.at, g: "chain-snap-taut", why: "south-wall gate bolts rip out of the tiles", key: "e44bgt" + id, x, vol: 1.0 });
              ev.push({ T: o.tear.at + 0.08, g: "fence-collapse", why: "bunk-frame gate swings inward like a door", key: "e44bgs" + id, x, vol: 1.05 });
              if (o.tear.spall !== false) ev.push({ T: o.tear.at + 0.14, g: "debris-fall", why: "torn corridor tile spall clatters", key: "e44bgd" + id, x, vol: 0.72 });
            }
          }
          if (o.type === "hand_wheel" && o.jamBar) {
            const tj = o.jamBar.at ?? 0, x = o.x ?? 960;
            if (o.jamBar.creep && tj > 0.4) {
              ev.push({ T: 0.15, g: "e40-gate-groan", why: "blast-door wheel creeps under pressure", key: "e44hwc" + id, x, vol: 0.7 });
            }
            if (tj >= 0 && tj < dur) {
              ev.push({ T: tj, g: "lk-bar", why: "crowbar wedged hard through blast-door wheel spokes", key: "e44hwj" + id, x, vol: 0.95 });
              ev.push({ T: tj + 0.05, g: "grate-clang", why: "wheel spokes lock against steel crowbar", key: "e44hwk" + id, x, vol: 0.82 });
            }
          }

          // 6. Vehicle `water_crash` (`minibus` into flooded Level 4 + underwater horn `gurgle`)
          if (o.type === "vehicle" && o.water_crash && E44.water) {
            const WC = o.water_crash, at = WC.at ?? 0;
            const [vx] = tractorAt(o, Math.max(0, at));
            if (at >= 0 && at < dur && WC.splash !== false) {
              ev.push({ T: at, g: "splash-body", why: "minibus crashes nose-first into flooded Level 4", key: "e44wcs" + id, x: vx, vol: 1.15 });
            }
            if (WC.gurgle) {
              const g0 = Array.isArray(WC.gurgle) ? WC.gurgle[0] : at + 0.15;
              const g1 = Array.isArray(WC.gurgle) ? WC.gurgle[1] : at + 3.6;
              for (let t = Math.max(0.05, g0); t < Math.min(dur, g1 - 0.18); t += 1.35) {
                const fade = g1 - t < 0.8 ? 0.55 : 0.85;
                ev.push({ T: t, g: "boat-gurgle", why: "jammed minibus horn gurgles underwater with air bubbles", key: "e44wcg" + id + t.toFixed(1), x: vx, vol: fade });
              }
            }
          }

          // 7. `brick_breach` (1956 single-brick infill)
          if (o.type === "brick_breach") {
            const Q = o.quad || [[600, 400], [800, 400], [800, 800], [600, 800]], x = (Q[0][0] + Q[1][0]) / 2;
            (o.hits || []).forEach((th, idx) => {
              if (fin(th) && th >= 0 && th < dur) ev.push({ T: th, g: "knock-heavy", why: "pickaxe strikes brick infill", key: "e44bbh" + id + idx, x, vol: 0.82 });
            });
            if (fin(o.firstBrick) && o.firstBrick >= 0 && o.firstBrick < dur) {
              ev.push({ T: o.firstBrick, g: "sl-clatter-stone", why: "first loose brick drops into the dark store", key: "e44bbf" + id, x, vol: 0.78 });
            }
            if (fin(o.openAt) && o.openAt >= 0 && o.openAt < dur) {
              ev.push({ T: o.openAt, g: "debris-fall", why: "dozen bricks tumble inward opening the infill hole", key: "e44bbo" + id, x, vol: 0.95 });
            }
          }
        } catch (e) { /* safe */ }
      }

      // 8. Crowd `enter_water` splashes (throttled so overlapping entries sound natural, never machine-gun stacked)
      for (let ci = 0; ci < (S.crowds || []).length; ci++) {
        const C = S.crowds[ci] && S.crowds[ci].C;
        if (!C || !C._ew44) continue;
        const times = C._ew44.filter((e) => e && fin(e.tHit) && e.tHit >= 0 && e.tHit < dur).sort((a, b) => a.tHit - b.tHit);
        let lastT = -9;
        for (const info of times) {
          if (info.tHit - lastT < 0.24) continue;
          lastT = info.tHit;
          ev.push({ T: info.tHit, g: "splash-small", why: "chasing dead splash into Level 4 black floodwater", key: `e44ew${ci}_${info.tHit.toFixed(2)}`, x: info.xHit, vol: 0.72 });
        }
      }
      return ev;
    }

    E44.events = eventsE044B;
    if (window.H2Stage && window.H2Stage.E039B && !window.H2Stage.E039B._e44b) {
      const ev0 = window.H2Stage.E039B.events;
      window.H2Stage.E039B = {
        ...window.H2Stage.E039B,
        events: (S) => (ev0 ? ev0(S) : []).concat(eventsE044B(S)),
        _e44b: true,
      };
    }
  }
