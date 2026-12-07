  // ================================================================ H2-E044 POLISH PASS:
  // Opt-in refinements from multi-expert review (stage, 2026-12-07, no motion level):
  //   1. `roof_fold`: `settled: true` (post-collapse resting heap + dust, no re-drop/shake/foley) & `cover.feather` (soft blurred mask seam)
  //   2. `vehicle`: `pitch: deg | [[t, deg]]` (slope tilt about ground contact) & `plow_crowd: true | { radius?, style?, dur?, from? }`
  //   3. `crowd_sea`: `shape: "ellipse"` (organic elliptical cluster instead of a rigid chessboard rectangle)
  // Strictly OPT-IN: untouched objects render byte-identically.
  {
    const r1p = (v) => (Number.isFinite(v) ? Math.round(v * 10) / 10 : 0).toString();
    const r2p = (v) => (Number.isFinite(v) ? Math.round(v * 100) / 100 : 0).toString();
    const r3p = (v) => (Number.isFinite(v) ? Math.round(v * 1000) / 1000 : 0).toString();
    const hidP = (o, k, v) => { try { Object.defineProperty(o, k, { value: v, writable: true, configurable: true, enumerable: false }); } catch (e) { /* frozen */ } return v; };
    const smP = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
    const kvP = (k, t, d0) => {
      if (k == null) return d0;
      if (typeof k === "number") return k;
      if (!Array.isArray(k) || !k.length) return d0;
      if (t <= k[0][0]) return k[0][1];
      for (let i = 0; i < k.length - 1; i++) {
        if (t < k[i + 1][0]) return lerp(k[i][1], k[i + 1][1], smP((t - k[i][0]) / Math.max(0.01, k[i + 1][0] - k[i][0])));
      }
      return k[k.length - 1][1];
    };

    // ---------------------------------------------------------------- 1. `OBJ.roof_fold`: `settled: true` & `cover.feather`
    if (OBJ.roof_fold && !OBJ.roof_fold._e44p) {
      const baseRF = OBJ.roof_fold;
      OBJ.roof_fold = {
        ...baseRF,
        times(o) {
          if (o && o.settled) return { creak: 1e9, roar: 1e9, lands: [], patter: 1e9 };
          return baseRF.times(o);
        },
        make(g, o, id) {
          if (!o || (!o.settled && !(o.cover && typeof o.cover === "object" && o.cover.feather))) {
            return baseRF.make(g, o, id);
          }
          let origAt, origShake, origSlabs, hadAt = false, hadShake = false, hadSlabs = false;
          if (o.settled) {
            hadAt = Object.prototype.hasOwnProperty.call(o, "at");
            hadShake = Object.prototype.hasOwnProperty.call(o, "shake");
            hadSlabs = Object.prototype.hasOwnProperty.call(o, "slabs");
            origAt = o.at; origShake = o.shake; origSlabs = o.slabs;
            // Temporarily set `at: -10` so `baseRF.make` computes `vfSpec` as already collapsed & skips auto shake injection.
            try { o.at = -10; o.shake = false; if (!o.v_fold && o.slabs) o.slabs = []; } catch (e) {}
          }
          const E = baseRF.make(g, o, id);
          if (o.settled) {
            try {
              if (hadAt) o.at = origAt; else delete o.at;
              if (hadShake) o.shake = origShake; else delete o.shake;
              if (hadSlabs) o.slabs = origSlabs; else delete o.slabs;
            } catch (e) {}
            hidP(E, "_settled44p", true);
          }
          // Soft feathered edge on `cover` plate twin so no hard rectangular patch seam appears
          if (E && E.cov44 && o.cover && typeof o.cover === "object" && o.cover.feather > 0 && Array.isArray(o.cover.poly) && o.cover.poly.length > 2) {
            const fPx = Math.max(4, Number(o.cover.feather) || 28);
            const uid = String(id || "rf").replace(/[^a-zA-Z0-9_-]/g, "") + "rf44p";
            const defs = el("defs", {}, E.cov44);
            const flt = el("filter", { id: uid + "bf", x: "-20%", y: "-20%", width: "140%", height: "140%" }, defs);
            el("feGaussianBlur", { stdDeviation: r1p(fPx) }, flt);
            const msk = el("mask", { id: uid + "mk", maskUnits: "userSpaceOnUse", x: "-200", y: "-200", width: "2400", height: "1500" }, defs);
            el("rect", { x: -200, y: -200, width: 2400, height: 1500, fill: "#000" }, msk);
            const ptsD = "M" + o.cover.poly.map((p) => `${r1p(p[0])},${r1p(p[1])}`).join(" L") + " Z";
            el("path", { d: ptsD, fill: "#fff", filter: `url(#${uid}bf)` }, msk);
            E.cov44.removeAttribute("clip-path");
            E.cov44.setAttribute("mask", `url(#${uid}mk)`);
          }
          return E;
        },
        draw(E, o, t, on, S) {
          if (E && E._settled44p) {
            // Render the post-collapse resting heap from `t = 0` without re-triggering drop or slab fall
            const tSettled = t + 10;
            baseRF.draw(E, o, tSettled, on, S);
            if (on && o.dust !== false && Array.isArray(E.snowSpray)) {
              const dur = typeof o.dust === "number" ? o.dust : 2.6;
              if (t >= 0 && t < dur) {
                const V = o.v_fold || {};
                const landY = V.land_y ?? (o.floor ? (o.floor[0] + o.floor[1]) / 2 : 800);
                const eaveL = V.left ? (V.left[0][0] + V.left[3][0]) / 2 : 120;
                const eaveR = V.right ? (V.right[1][0] + V.right[2][0]) / 2 : 1800;
                const landBox = V.land || [eaveL + 40, landY - 120, eaveR - 40, landY + 95];
                E.snowSpray.forEach((sp) => {
                  const u = clamp(t / Math.max(0.4, dur), 0, 1);
                  const x = lerp(landBox[0], landBox[2], sp.u) + sp.dx * (0.45 + 0.55 * u);
                  const y = landY + sp.dy * (0.55 - 0.18 * u);
                  sp.e.setAttribute("cx", r1p(x));
                  sp.e.setAttribute("cy", r1p(y));
                  sp.e.setAttribute("r", r1p(sp.r0 * (0.9 + 0.7 * u)));
                  sp.e.setAttribute("opacity", r3p(0.55 * (1 - smP(u))));
                });
              }
            }
            return;
          }
          baseRF.draw(E, o, t, on, S);
        },
        _e44p: true,
      };
    }

    // ---------------------------------------------------------------- 2. `OBJ.vehicle`: `pitch` & `plow_crowd`
    if (OBJ.vehicle && !OBJ.vehicle._e44pVeh) {
      const baseVeh = OBJ.vehicle;
      OBJ.vehicle = {
        ...baseVeh,
        draw(V, o, t, on, S) {
          baseVeh.draw(V, o, t, on, S);
          if (!on || !o || o.pitch == null || !V) return;
          // Do not double-rotate once `water_crash` takes over pitch on impact
          if (V._wc44 && o.water_crash && t >= (o.water_crash.at ?? 0)) return;
          const pDeg = kvP(o.pitch, t, 0);
          if (Math.abs(pDeg) < 0.05) return;
          const [vx, vy] = tractorAt(o, t);
          const f = o.face || 1;
          const ang = pDeg * f;
          if (V.v24) {
            for (const grp of [V.front, V.back]) {
              if (!grp || !grp.setAttribute) continue;
              const cur = grp.getAttribute("transform") || "";
              grp.setAttribute("transform", `rotate(${r2p(ang)},${r1p(vx)},${r1p(vy)}) ` + cur);
            }
          } else if (V.g && V.g.setAttribute) {
            const cur = V.g.getAttribute("transform") || "";
            V.g.setAttribute("transform", `rotate(${r2p(ang)},${r1p(vx)},${r1p(vy)}) ` + cur);
          }
        },
        _e44pVeh: true,
      };
    }

    function postVehPlowCrowd(S) {
      const vehs = (S.objs || []).map((q) => q.o).filter((o) => o && o.type === "vehicle" && o.plow_crowd);
      if (!vehs.length || !(S.crowds || []).length) return;
      const dur = Math.max(0.5, S.shotDur ?? S.dur ?? 6);
      const FALL = ["side", "back", "fwd", "spin"];
      for (const vo of vehs) {
        const cfg = vo.plow_crowd === true ? {} : vo.plow_crowd;
        const rad = cfg.radius ?? 95;
        const tFrom = cfg.from ?? 0;
        const style = cfg.style || null;
        const fallDur = cfg.dur ?? 0.45;
        // Sample vehicle center path
        const path = [];
        for (let ts = tFrom; ts <= dur; ts += 0.05) {
          const [vx, vy] = tractorAt(vo, ts);
          const sc = vo.s || (S.plate ? scaleAt(S.plate, vy, vx) : 1);
          path.push([ts, vx, vy, rad * Math.max(0.4, sc)]);
        }
        if (!path.length) continue;
        for (const cw of S.crowds || []) {
          const C = cw.C, members = cw.m;
          if (!C || !members || !members.length) continue;
          const out = (C._kills && C._kills.length === members.length) ? C._kills.slice() : new Array(members.length).fill(null);
          members.forEach((m, i) => {
            if (out[i] != null) return;
            for (const [ts, vx, vy, r] of path) {
              const p = crowdState(C, m, crowdClock(C, ts));
              if (Math.hypot(p.x - vx, (p.y - vy) * 1.9) <= r) {
                const sty = style || FALL[Math.floor(Math.abs((m.ph || i) * 7.13) % FALL.length)];
                out[i] = { t: crowdClock(C, ts), style: sty, fx: true, dur: fallDur };
                break;
              }
            }
          });
          hidP(C, "_kills", out);
        }
      }
    }

    HOOKS.onMount("e044p_veh", { post: (S) => { try { postVehPlowCrowd(S); } catch (e) { /* safe */ } } });

    // ---------------------------------------------------------------- 3. `OBJ.crowd_sea`: `shape: "ellipse"`
    if (OBJ.crowd_sea && !OBJ.crowd_sea._e44pShape) {
      const baseCS = OBJ.crowd_sea;
      OBJ.crowd_sea = {
        ...baseCS,
        make(g, o, id) {
          const E = baseCS.make(g, o, id);
          if (o && o.shape === "ellipse" && E && Array.isArray(o.quad) && o.quad.length === 4) {
            const [fL, fR, nR, nL] = o.quad;
            const keep = (P) => {
              const v = clamp(P.v ?? 0.5, 0, 1);
              const lx = lerp(fL[0], nL[0], v), rx = lerp(fR[0], nR[0], v);
              const u = ((P.x0 ?? P.x) - lx) / Math.max(1, rx - lx);
              const j = ((P.w ?? 0.5) - 0.5) * 0.16;
              return Math.hypot((u - 0.5) * 2, (v - 0.5) * 2) <= 0.94 + j;
            };
            if (Array.isArray(E.P)) E.P = E.P.filter(keep);
            if (Array.isArray(E.all)) E.all = E.all.filter(keep);
            if (Array.isArray(E.L)) {
              for (const Ly of E.L) {
                if (Array.isArray(Ly.rows)) Ly.rows = Ly.rows.map((row) => row.filter(keep));
              }
            }
          }
          return E;
        },
        _e44pShape: true,
      };
    }
  }
