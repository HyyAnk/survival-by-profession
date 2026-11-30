  // ================================================================ H2-E037 ENGINE PASS D2 · COLD-OPEN FLASH EXIT (2026-11-30, no motion level)
  // Guide: pipeline/h2/guide/set-pieces.md "Cold open" → "H2-E037 pass D2: the flash exit". Opt-in: only a `look: "cold_open"` shot
  // with `stage.cold.flash` (cold-open.mjs writes it; `stage.cold.out.flash` is read as the same thing) changes; every other shot draws as before.
  //   stage.cold.flash = { t (SHOT seconds, real time: the moment the arc goes; default shot length − 0.9), at?: [x, y] (stage / plate
  //     point the light comes from — the window, the switchyard; default the frame centre), screen?: true (`at` in screen px instead),
  //     dur? (0.25: from the first bloom to a FULL WHITE frame), pre? (true: two blue-white arc stutters 0.24 / 0.11 s before), streak?
  //     (true: an anamorphic horizontal streak through the point), tint? ("#cfe4ff": the bloom's blue-white edge) }
  // No freeze, no rewind (cold.out is dropped): the picture blows out from the point to white in `dur` and STAYS white to the cut; the
  // white covers the letterbox too, so the "N DAYS EARLIER" card (build.mjs: white card, dark ink) starts on the same white.
  // The flash runs on the shot's real clock even when the stage clock is warped (stage.time from cold-open.mjs): H2R.warp is inverted.
  // The boom + ringing are build.mjs cues (no foley event). H2Stage.FLASH37D = { of, realT } for tools.
  {
    const flashOf = (st) => {
      const c = st && st.cold; if (!c || typeof c !== "object" || st.look !== "cold_open") return null;
      const f = c.flash != null ? c.flash : (c.out && typeof c.out === "object" ? c.out.flash : null);
      if (!f) return null;
      return f === true ? {} : f;
    };
    // the shot's real time from the stage clock ts (stage.time warps it; no freeze / rewind on a flash shot)
    const realT = (S, st, ts) => {
      const T = st.time; if (!T) return ts;
      const W = (u) => H2R.warp(T, u), D = (S && S.shotDur) || 4;
      if (ts <= W(0)) return 0;
      if (ts >= W(D)) return D;
      let lo = 0, hi = D;
      for (let i = 0; i < 36; i++) { const m = (lo + hi) / 2; if (W(m) < ts) lo = m; else hi = m; }
      return hi;
    };
    // mount: `cold.out.flash` → `cold.flash`, and no freeze / rewind (before H2R reads the cold config at the first frame)
    HOOKS.onMount("e037d_flash", { pre(S) {
      const st = S.shot && S.shot.stage; if (!st || st.look !== "cold_open" || !st.cold || typeof st.cold !== "object") return;
      const c = st.cold;
      if (c.out && typeof c.out === "object" && c.out.flash) { st.cold = { ...c, flash: c.flash || c.out.flash }; delete st.cold.out; }
      else if (c.flash && c.out) { st.cold = { ...c }; delete st.cold.out; }
    } });
    const mk = (parent, css) => { const d = document.createElement("div"); d.setAttribute("style", "position:absolute;pointer-events:none;" + css); parent.appendChild(d); return d; };
    function mountF(S) {
      const host = S.cam && S.cam.parentNode; if (!host) return null;
      const box = mk(host, "left:0;top:0;width:1920px;height:1080px;overflow:hidden;z-index:40;");
      box.className = "h2flash37d";
      const burn = mk(box, "left:0;top:0;width:1920px;height:1080px;background:#e9f3ff;mix-blend-mode:screen;opacity:0;"); // over-exposure
      const core = mk(box, "left:0;top:0;width:1920px;height:1080px;opacity:0;"); // the bloom from the point
      const streak = mk(box, "left:0;top:0;width:1920px;height:1080px;opacity:0;"); // anamorphic streak
      const wash = mk(box, "left:0;top:0;width:1920px;height:1080px;background:#ffffff;opacity:0;"); // the full white
      return { box, burn, core, streak, wash };
    }
    HOOKS.onFrame("e037d_flash", (S, ts) => {
      const st = S.shot && S.shot.stage, F = flashOf(st); if (!F) return;
      if (S._fl37d === undefined) { try { S._fl37d = mountF(S); } catch (e) { S._fl37d = null; } }
      const D = S._fl37d; if (!D) return;
      const tr = realT(S, st, ts), sd = S.shotDur || 4;
      const t0 = F.t != null ? +F.t : Math.max(0.3, sd - 0.9), dur = Math.max(0.05, +F.dur || 0.25), tint = F.tint || "#cfe4ff";
      // the point on screen
      let px = 960, py = 540;
      if (Array.isArray(F.at)) {
        if (F.screen) { px = +F.at[0]; py = +F.at[1]; }
        else { const c = S._camNow || { x: 960, y: 540, z: 1 }; px = 960 + (+F.at[0] - c.x) * c.z; py = 540 + (+F.at[1] - c.y) * c.z; }
      }
      // two arc stutters before the blow-out (a 1-frame pop each, a small hard core)
      let pre = 0;
      if (F.pre !== false) for (const [a, v] of [[0.24, 0.7], [0.11, 0.95]]) { const u = tr - (t0 - a); if (u >= 0 && u < 2 / 30 + 1e-6) pre = Math.max(pre, v); else if (u >= 2 / 30 && u < 3 / 30) pre = Math.max(pre, v * 0.35); }
      const k = clamp((tr - t0) / dur, 0, 1); // 0 → 1 over the blow-out
      const on = tr >= t0;
      if (!on && !pre) { D.box.style.opacity = "0"; return; }
      D.box.style.opacity = "1";
      if (!on) { // a stutter: a small blue-white star at the point, the picture lifted a touch
        const r = 140 + 260 * pre;
        D.core.style.background = `radial-gradient(circle at ${px.toFixed(1)}px ${py.toFixed(1)}px, rgba(255,255,255,1) 0px, ${tint} ${(r * 0.22).toFixed(1)}px, rgba(150,200,255,0.55) ${(r * 0.55).toFixed(1)}px, rgba(120,180,255,0) ${r.toFixed(1)}px)`;
        D.core.style.opacity = pre.toFixed(3);
        D.burn.style.opacity = (0.28 * pre).toFixed(3);
        D.streak.style.opacity = "0"; D.wash.style.opacity = "0";
        return;
      }
      const e = smooth(k);
      const R = 120 + 2500 * Math.pow(k, 0.8); // the bloom grows past the far corner by k = 1
      D.core.style.background = `radial-gradient(circle at ${px.toFixed(1)}px ${py.toFixed(1)}px, rgba(255,255,255,1) 0px, rgba(255,255,255,1) ${(R * 0.32).toFixed(1)}px, ${tint} ${(R * 0.55).toFixed(1)}px, rgba(150,200,255,0.5) ${(R * 0.8).toFixed(1)}px, rgba(120,180,255,0) ${R.toFixed(1)}px)`;
      D.core.style.opacity = "1";
      D.burn.style.opacity = Math.min(1, 0.45 + 0.55 * e).toFixed(3);
      if (F.streak !== false) {
        const h = 26 + 220 * e;
        D.streak.style.background = `radial-gradient(ellipse 1500px ${h.toFixed(1)}px at ${px.toFixed(1)}px ${py.toFixed(1)}px, rgba(255,255,255,0.95) 0%, rgba(200,225,255,0.7) 35%, rgba(170,205,255,0) 100%)`;
        D.streak.style.opacity = (1 - 0.3 * e).toFixed(3);
      } else D.streak.style.opacity = "0";
      D.wash.style.opacity = (k >= 1 ? 1 : Math.pow(k, 1.6)).toFixed(3); // a FULL white frame from t0 + dur to the cut
    }, 90);
    HOOKS.onUnmount("e037d_flash", (S) => { if (S._fl37d && S._fl37d.box && S._fl37d.box.parentNode) S._fl37d.box.parentNode.removeChild(S._fl37d.box); S._fl37d = undefined; });
    window.H2Stage = window.H2Stage || {};
    window.H2Stage.FLASH37D = { of: flashOf, realT };
  }
  // ================================================================ H2-E037 ENGINE PASS D2 END
