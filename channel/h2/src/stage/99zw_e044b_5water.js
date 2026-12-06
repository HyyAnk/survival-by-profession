  // ================================================================ H2-E044 ENGINE PASS B · 5 · DAY 41 KELLGATE CAR PARK FLOODED LEVEL 4:
  // Vehicle `water_crash` (driverless `minibus` nose-first splash, waterline clip sink, underwater horn `gurgle` + bubbles stopping on cue)
  // & Crowd `enter_water` (28+ dead splash down submerged ramp and halt motionless in deep black water).
  // (stage, 2026-12-06, no motion level). Guide: pipeline/h2/guide/vehicles.md & water.md "H2-E044 pass B".
  // Strictly OPT-IN: untouched vehicles and crowds render byte-identically.
  {
    const E44 = (window.H2Stage && window.H2Stage.E044B) || {};
    if (window.H2Stage) window.H2Stage.E044B = E44;
    const w1 = (v) => (Number.isFinite(v) ? Math.round(v * 10) / 10 : 0).toString();
    const w2 = (v) => (Number.isFinite(v) ? Math.round(v * 100) / 100 : 0).toString();
    const w3 = (v) => (Number.isFinite(v) ? Math.round(v * 1000) / 1000 : 0).toString();
    const hidW = (o, k, v) => { try { Object.defineProperty(o, k, { value: v, writable: true, configurable: true, enumerable: false }); } catch (e) { /* frozen */ } return v; };
    const smW = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
    const hzW = (s) => (hash(String(s)) % 100003) / 100003;

    // ---------------------------------------------------------------- 1. Vehicle `water_crash`
    // `water_crash: { at, water_y, sinkTo?: 0.82 (fraction of ~160-unit body height submerged), dur?: 2.2, pitch?: 15 (deg nose-down),
    //   splash?: true, gurgle?: [t0, t1] | true (underwater muffled horn rings + rising air bubbles stopping cleanly at t1!) }`
    function wcState(o, t, S) {
      const WC = o && o.water_crash;
      if (!WC) return null;
      const at = WC.at ?? 0, wy = WC.water_y ?? 760, dur = Math.max(0.25, WC.dur ?? 2.2);
      const sinkTo = WC.sinkTo ?? 0.82, f = o.face || 1;
      if (t < at) return { hit: false, at, wy, sinkU: 0, dyPx: 0, pitch: 0, gurgleAmp: 0, f };
      const tau = t - at, u = clamp(tau / dur, 0, 1);
      // Fast nose plunge + buoyant bobbing settle into half-submerged rest
      const sinkU = sinkTo * (1 - Math.pow(1 - u, 2.3)) + 0.035 * Math.exp(-2.2 * tau) * Math.sin(7.5 * tau);
      const [vx, vy] = tractorAt(o, t);
      const sc = o.s || (S && S.plate ? scaleAt(S.plate, vy, vx) : 1);
      const bodyH = ((VEH[o.kind || "minibus"] && VEH[o.kind || "minibus"].L) ? 156 : 145) * sc;
      // Ensure wheels/belly drop cleanly below `wy` to `wy + sinkU * bodyH`
      const targetWheelY = wy + sinkU * bodyH;
      const dyPx = Math.max(0, targetWheelY - vy) * smW(tau / Math.min(0.55, dur * 0.4));
      // Nose-first pitch: peaks at ~0.35 s after entry, settles nose-heavy (~58% of peak pitch)
      const pMax = WC.pitch ?? 15;
      const pitch = f * pMax * (tau < 0.35 ? smW(tau / 0.35) : lerp(1, 0.58, smW((tau - 0.35) / Math.max(0.3, dur - 0.35))));

      // Underwater horn gurgle & grille bubble stream window `[g0, g1]` — stops 100% cleanly at `g1`!
      let g0 = at + 0.12, g1 = at + 3.6, hasG = !!WC.gurgle;
      if (Array.isArray(WC.gurgle)) { g0 = WC.gurgle[0]; g1 = WC.gurgle[1]; hasG = true; }
      let gurgleAmp = 0;
      if (hasG && t >= g0 && t < g1) {
        const sputter = g1 - t < 0.75 ? clamp((g1 - t) / 0.75, 0, 1) * (0.55 + 0.45 * Math.sin(t * 29)) : 1;
        gurgleAmp = smW((t - g0) / 0.18) * clamp(sputter, 0, 1);
      }
      return { hit: true, tau, at, wy, dur, sinkU, dyPx, pitch, sc, vx, vy: vy + dyPx, f, gurgleAmp, g0, g1 };
    }

    if (OBJ.vehicle && !OBJ.vehicle._e44bWC) {
      const baseVeh = OBJ.vehicle;
      OBJ.vehicle = {
        ...baseVeh,
        make(g, o, id) {
          if (!(o && o.water_crash)) return baseVeh.make(g, o, id);
          const S = o._stage, uid = String(id || o.id || "vwc").replace(/[^a-zA-Z0-9_-]/g, "") + "wc44";
          const defs = el("defs", {}, g);
          // Above-water clip group so submerged hull cuts crisply along the Level 4 black floodwater line!
          const cp = el("clipPath", { id: uid + "abv" }, defs);
          const clipP = el("path", { d: "M-20000,-20000 L40000,-20000 L40000,20000 L-20000,20000 Z" }, cp);
          const clipWrap = el("g", { "clip-path": `url(#${uid}abv)` }, g);
          const V = baseVeh.make(clipWrap, o, id);
          const r = rng(hash("wc44" + uid + (o.seed ?? 0)));
          const fxG = el("g", {}, (S && S.front) || g);
          const murkGlow = el("ellipse", { rx: 64, ry: 22, fill: "#7ad4d0", opacity: 0 }, g);
          const wakeLine = el("path", { fill: "none", stroke: "#dce8f0", "stroke-width": 2.4, "stroke-linecap": "round", opacity: 0 }, fxG);
          const crown = el("path", { fill: "#eef5fa", stroke: "#7a90a4", "stroke-width": 1.6, "stroke-linejoin": "round", opacity: 0 }, fxG);
          const drops = Array.from({ length: 18 }, () => ({
            vx: (r() - 0.35) * 320,
            vy: -180 - 290 * r(),
            r0: 3.5 + 6.5 * r(),
            dly: r() * 0.12,
            e: el("circle", { fill: "#edf4f8", stroke: "#6c8296", "stroke-width": 1.0, opacity: 0 }, fxG),
          }));
          const rings = Array.from({ length: 4 }, () => el("ellipse", { fill: "none", stroke: "#d4e4ee", "stroke-width": 2.0, opacity: 0 }, fxG));
          const gurgleRings = Array.from({ length: 3 }, () => el("ellipse", { fill: "none", stroke: "#eef6fa", "stroke-width": 2.2, "stroke-dasharray": "9 5", opacity: 0 }, fxG));
          const bubbles = Array.from({ length: 16 }, (_, i) => ({
            i,
            ph: r(),
            dx: (r() - 0.5) * 38,
            r0: 2.5 + 4.8 * r(),
            e: el("circle", { fill: "#e6f4fa", stroke: "#6c8fa4", "stroke-width": 1.1, opacity: 0 }, fxG),
          }));
          V._wc44 = { uid, clipWrap, clipP, fxG, murkGlow, wakeLine, crown, drops, rings, gurgleRings, bubbles };
          return V;
        },
        draw(V, o, t, on, S) {
          baseVeh.draw(V, o, t, on, S);
          const W = V && V._wc44;
          if (!W) return;
          W.fxG.setAttribute("opacity", on ? 1 : 0);
          if (!on) return;
          const St = wcState(o, t, S);
          if (!St || !St.hit) {
            W.clipP.setAttribute("d", "M-20000,-20000 L40000,-20000 L40000,20000 L-20000,20000 Z");
            W.clipWrap.removeAttribute("transform");
            W.murkGlow.setAttribute("opacity", 0);
            W.wakeLine.setAttribute("opacity", 0);
            W.crown.setAttribute("opacity", 0);
            W.drops.forEach((d) => d.e.setAttribute("opacity", 0));
            W.rings.forEach((rg) => rg.setAttribute("opacity", 0));
            W.gurgleRings.forEach((rg) => rg.setAttribute("opacity", 0));
            W.bubbles.forEach((b) => b.e.setAttribute("opacity", 0));
            return;
          }

          const { tau, wy, dyPx, pitch, sc, vx, f, gurgleAmp } = St;
          // Apply sink offset + nose-down pitch in stage space, while keeping `clipP` in stage coordinates at `water_y`!
          // Since `clipWrap` has `clip-path`, put transform on `V.g` (or `V.v24` group inside `clipWrap`) so `clipP` stays fixed at `wy`!
          const targetG = V.g || (W.clipWrap.firstChild);
          if (targetG) {
            const baseTr = targetG.getAttribute("transform") || "";
            targetG.setAttribute("transform", `translate(0,${w1(dyPx)}) rotate(${w2(pitch)},${w1(vx)},${w1(wy)}) ` + baseTr);
          }

          // Undulating stage-space waterline clip at `wy`
          let wd = `M${w1(vx - 900)},-6000 L${w1(vx + 900)},-6000 L${w1(vx + 900)},${w1(wy)} `;
          let foamD = "";
          const hullHalf = 210 * sc;
          for (let i = 16; i >= 0; i--) {
            const u = i / 16, px = lerp(vx - hullHalf * 1.4, vx + hullHalf * 1.4, u);
            const rip = Math.sin(u * 12 - t * 8) * 5.5 * Math.exp(-tau * 0.45) * sc;
            wd += `L${w1(px)},${w1(wy + rip)} `;
            if (u >= 0.12 && u <= 0.88) foamD += `${foamD ? "L" : "M"}${w1(px)},${w1(wy + rip)} `;
          }
          wd += `L${w1(vx - 900)},${w1(wy)} Z`;
          W.clipP.setAttribute("d", wd);
          W.wakeLine.setAttribute("d", foamD);
          W.wakeLine.setAttribute("opacity", w3(clamp(0.85 - tau * 0.12, 0.28, 0.85)));

          // Submerged headlights dim into a murky cyan-amber underwater glow ahead of the submerged nose, dying out smoothly
          const noseX = vx + f * 175 * sc;
          const lightAlive = o.lights && tau < 4.5 ? clamp(1 - tau / 4.2, 0, 1) : 0;
          if (V.glow) V.glow.setAttribute("opacity", 0); // suppress dry-air headlight cone once nose is underwater
          W.murkGlow.setAttribute("cx", w1(noseX + f * 24 * sc));
          W.murkGlow.setAttribute("cy", w1(wy + 16 * sc));
          W.murkGlow.setAttribute("rx", w1(68 * sc));
          W.murkGlow.setAttribute("ry", w1(20 * sc));
          W.murkGlow.setAttribute("opacity", w3(0.38 * lightAlive));

          // Big nose-first impact splash crown + flying water droplets + expanding surface wave rings (`o.water_crash.splash !== false`)
          if (o.water_crash.splash !== false && tau < 1.35) {
            const uS = clamp(tau / 0.85, 0, 1), hS = Math.sin(Math.PI * clamp(tau / 0.78, 0, 1)) * 135 * sc;
            const spX = vx + f * 120 * sc, spW = (75 + 115 * uS) * sc;
            if (hS > 2) {
              W.crown.setAttribute("d",
                `M${w1(spX - spW)},${w1(wy)} Q${w1(spX - spW * 0.7)},${w1(wy - hS * 0.95)} ${w1(spX - spW * 0.35)},${w1(wy - hS * 0.45)} ` +
                `Q${w1(spX)},${w1(wy - hS * 1.25)} ${w1(spX + spW * 0.38)},${w1(wy - hS * 0.5)} ` +
                `Q${w1(spX + spW * 0.75)},${w1(wy - hS * 1.05)} ${w1(spX + spW)},${w1(wy)} Z`
              );
              W.crown.setAttribute("opacity", w3(0.92 * (1 - smW((tau - 0.35) / 0.5))));
            } else W.crown.setAttribute("opacity", 0);

            W.drops.forEach((d) => {
              const dt = tau - d.dly;
              if (dt < 0 || dt > 1.1) { d.e.setAttribute("opacity", 0); return; }
              const dx = spX + (d.vx + f * 95) * dt * sc, dy = wy + d.vy * dt * sc + 0.5 * 920 * dt * dt * sc;
              if (dy > wy + 4) { d.e.setAttribute("opacity", 0); return; }
              d.e.setAttribute("cx", w1(dx));
              d.e.setAttribute("cy", w1(dy));
              d.e.setAttribute("r", w1(d.r0 * sc));
              d.e.setAttribute("opacity", w3(1 - dt / 1.1));
            });
          } else {
            W.crown.setAttribute("opacity", 0);
            W.drops.forEach((d) => d.e.setAttribute("opacity", 0));
          }

          W.rings.forEach((rg, i) => {
            const dt = tau - i * 0.24;
            if (dt < 0 || dt > 2.6) { rg.setAttribute("opacity", 0); return; }
            const uR = dt / 2.6;
            rg.setAttribute("cx", w1(vx + f * 60 * sc));
            rg.setAttribute("cy", w1(wy + 4));
            rg.setAttribute("rx", w1((95 + 290 * uR) * sc));
            rg.setAttribute("ry", w1((14 + 42 * uR) * sc));
            rg.setAttribute("opacity", w3(0.68 * (1 - uR)));
          });

          // Underwater muffled horn vibration rings + rising grille air bubbles (`gurgle: [t0, t1]`, stopping cleanly at `t1`!)
          const gx = vx + f * 148 * sc;
          W.gurgleRings.forEach((rg, i) => {
            if (gurgleAmp <= 0.01) { rg.setAttribute("opacity", 0); return; }
            const ph = ((t * 1.9) + i / 3) % 1;
            rg.setAttribute("cx", w1(gx));
            rg.setAttribute("cy", w1(wy + 3));
            rg.setAttribute("rx", w1((22 + 95 * ph) * sc * (0.5 + 0.5 * gurgleAmp)));
            rg.setAttribute("ry", w1((5 + 20 * ph) * sc * (0.5 + 0.5 * gurgleAmp)));
            rg.setAttribute("opacity", w3(0.75 * gurgleAmp * (1 - ph)));
          });
          W.bubbles.forEach((b) => {
            if (gurgleAmp <= 0.01) { b.e.setAttribute("opacity", 0); return; }
            const cyc = ((t * 2.3) + b.ph) % 1;
            const bx = gx + b.dx * sc + Math.sin(t * 9 + b.i) * 4 * sc;
            // Bubbles break the surface right along `wy` (`wy + 6` up to `wy - 8` foam pop)
            const by = wy + 6 * sc - cyc * 16 * sc;
            b.e.setAttribute("cx", w1(bx));
            b.e.setAttribute("cy", w1(by));
            b.e.setAttribute("r", w1(b.r0 * sc * (0.6 + 0.55 * cyc) * (0.5 + 0.5 * gurgleAmp)));
            b.e.setAttribute("opacity", w3(0.88 * gurgleAmp * Math.sin(Math.PI * cyc)));
          });
        },
        _e44bWC: true,
      };
    }

    // ---------------------------------------------------------------- 2. Crowd `enter_water` (28+ dead splash down ramp & halt motionless below!)
    // Works on top-level `C.enter_water` OR inside `C.phases[k].enter_water`:
    //   `enter_water: { water_y, maxSink?: 0.88 (or >= 1.02 to submerge completely below black surface!), splash?: true, stopInWater?: true }`
    function clipMemberAbove(S, F, key, wy) {
      if (wy == null) {
        if (F._cw44On) { F.g.removeAttribute("clip-path"); F._cw44On = false; }
        return;
      }
      const xy = F._xy;
      if (!xy) return;
      if (!F._cw44) {
        const cp = el("clipPath", { id: key }, S.sinkDefs || el("defs", {}, S.svg));
        F._cw44 = el("rect", { x: -400, y: -400, width: 800, height: 400 }, cp);
        F._cw44id = key;
      }
      const [, y, , s] = xy;
      const localWy = (wy - y) / Math.max(0.01, s);
      F._cw44.setAttribute("height", w1(Math.max(0, 400 + localWy)));
      if (!F._cw44On) { F.g.setAttribute("clip-path", `url(#${F._cw44id})`); F._cw44On = true; }
    }

    function postCrowdWater(S) {
      const sid = String((S && S.shot && S.shot.id) || "s").replace(/[^a-zA-Z0-9_-]/g, "");
      const splashPool = [];
      for (let ci = 0; ci < (S.crowds || []).length; ci++) {
        const cw = S.crowds[ci], C = cw.C;
        if (!C) continue;
        const hasEW = C.enter_water || (C.phases || []).some((p) => p && p.enter_water);
        if (!hasEW) continue;

        // Pre-scan entry times per member for surface splash crowns & foley!
        const entryInfo = new Array(cw.m.length).fill(null);
        const dur = Math.max(1, S.shotDur || 8);
        cw.m.forEach((m, mi) => {
          for (let ts = 0; ts <= dur; ts += 0.08) {
            const tz = crowdClock(C, ts), cs = crowdState(C, m, tz);
            const EW = (cs.P && cs.P.enter_water) || C.enter_water;
            if (EW && cs.y >= EW.water_y - 2) {
              const j = hzW(`ew44_${ci}_${mi}`);
              entryInfo[mi] = { tHit: ts, tzHit: tz, xHit: cs.x, wy: EW.water_y, j };
              if (EW.splash !== false) splashPool.push({ t: ts, x: cs.x, y: EW.water_y, j });
              break;
            }
          }
        });
        hidW(C, "_ew44", entryInfo);

        const prev = C._e25;
        hidW(C, "_e25", (C2, m, mi, tz, plate, zz) => {
          const cs = crowdState(C2, m, tz);
          const EW = (cs.P && cs.P.enter_water) || C2.enter_water;
          const info = entryInfo[mi];
          if (!EW || !info || tz < info.tzHit) {
            clipMemberAbove(S, m.F, `${sid}c${ci}m${mi}ew`, null);
            return prev ? prev(C2, m, mi, tz, plate, zz) : null;
          }
          const wy = EW.water_y, dt = tz - info.tzHit;
          const ms = scaleAt(plate, wy, cs.x, C2.ground) * (C2.scale || 1);
          const figH = 100 * ms;
          const maxSink = (EW.maxSink ?? 0.96) * (0.88 + 0.24 * info.j);
          // Decelerate smoothly in deep water over ~1.15 s (`stopInWater !== false`) and sink down the submerged ramp!
          const uStop = smW(dt / (1.0 + 0.55 * info.j));
          const x = EW.stopInWater === false ? cs.x : lerp(info.xHit, cs.x, 1 - 0.62 * uStop);
          const sinkFrac = maxSink * uStop;
          const yFoot = wy + sinkFrac * figH;
          const f0 = cs.dir || (cs.mv && cs.mv.tx < cs.mv.sx ? -1 : 1) || m.face || -1;

          // Fully submerged below black floodwater -> invisible & motionless below surface (zero resurfacing, zero kill count!)
          if (sinkFrac >= 1.02) {
            m.cy = -9999;
            draw(m.F, { x, y: yFoot, s: ms, face: f0, joints: joints(POSE.z_stand()), expr: zz ? "zombie" : "worried", t: tz, alpha: 0, noShadow: true });
            clipMemberAbove(S, m.F, `${sid}c${ci}m${mi}ew`, null);
            return true;
          }

          // Wading slows to a dead motionless stand in the black water (`uStop -> 1` freezes gait into still `z_stand`!)
          const J = uStop < 0.85
            ? joints(CYCLE.z_shamble ? CYCLE.z_shamble(dt * (2.6 * (1 - uStop * 0.85)) + m.ph) : POSE.z_stand())
            : joints(POSE.z_stand());
          m.cy = wy + 1;
          draw(m.F, { x, y: yFoot, s: ms, face: f0, joints: J, expr: zz ? "zombie" : "worried", t: tz, alpha: 1, noShadow: true });
          clipMemberAbove(S, m.F, `${sid}c${ci}m${mi}ew`, wy);
          return true;
        });
      }

      if (splashPool.length && S.front) {
        const sg = el("g", {}, S.front);
        const items = splashPool.slice(0, 40).map((sp) => ({
          ...sp,
          crown: el("path", { fill: "#edf4f8", stroke: "#6c8296", "stroke-width": 1.2, opacity: 0 }, sg),
          ring: el("ellipse", { fill: "none", stroke: "#d4e4ee", "stroke-width": 1.6, opacity: 0 }, sg),
        }));
        S.objs.push({
          o: { type: "__ew44Sp" },
          g: sg,
          E: { items },
          sortable: false,
        });
        OBJ.__ew44Sp = {
          make: () => ({ items: [] }),
          draw(E, o, t, on) {
            for (const it of E.items || []) {
              const dt = t - it.t;
              if (!on || dt < 0 || dt > 1.35) {
                it.crown.setAttribute("opacity", 0);
                it.ring.setAttribute("opacity", 0);
                continue;
              }
              if (dt < 0.45) {
                const h = Math.sin(Math.PI * (dt / 0.45)) * (22 + 16 * it.j), w = 14 + 22 * (dt / 0.45);
                it.crown.setAttribute("d", `M${w1(it.x - w)},${w1(it.y)} Q${w1(it.x - w * 0.4)},${w1(it.y - h)} ${w1(it.x)},${w1(it.y - h * 0.55)} Q${w1(it.x + w * 0.4)},${w1(it.y - h * 1.1)} ${w1(it.x + w)},${w1(it.y)} Z`);
                it.crown.setAttribute("opacity", w3(0.88 * (1 - dt / 0.45)));
              } else it.crown.setAttribute("opacity", 0);
              const uR = dt / 1.35;
              it.ring.setAttribute("cx", w1(it.x));
              it.ring.setAttribute("cy", w1(it.y + 2));
              it.ring.setAttribute("rx", w1(14 + 54 * uR));
              it.ring.setAttribute("ry", w1(3 + 11 * uR));
              it.ring.setAttribute("opacity", w3(0.65 * (1 - uR)));
            }
          },
        };
      }
    }

    HOOKS.onMount("e044b_water", { post: (S) => { try { postCrowdWater(S); } catch (e) { /* safe */ } } });
    E44.water = { wcState };
  }
