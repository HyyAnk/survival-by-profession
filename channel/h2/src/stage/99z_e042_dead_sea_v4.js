  // ================================================================ H2-E042 ENGINE PASS D · DISTANT W01 STICK-FIGURE HORDE (`dead_sea` look "v4", 2026-12-05)
  // Guide: pipeline/h2/guide/set-pieces.md "Distant zombie hordes (`dead_sea` look v4)".
  // Upgrades `OBJ.dead_sea` so distant figures (h = 10..48 px) read unmistakably as miniature style-v4.1 W01 stick-figure zombies
  // rather than legless pinhead sticks:
  //   · Round grey-green W01 head (`#8c9b87` / `#7d8d79` / `#95a38e` per seed, ~0.24 * h diameter) with crisp `#0d0f12` outline
  //     (proportional per-depth-band stroke width `max(1.1, h * 0.065)`) + dark dot eyes facing travel/target when `h >= 14`.
  //   · Hunched pure-black stick spine leaning 12°–24° forward in the shambling direction.
  //   · Two animated shambling/dragging bent stick legs (asymmetric zombie limp so one leg drags behind the other, never fused).
  //   · Two uneven outstretched / clawing / dangling zombie arms swaying with the shambling phase.
  //   · Soft elliptical ground contact shadow under the feet on dry asphalt/ground (`water: true` adds water rings when flooded).
  //   · Optional `avoid: [[[x,y], …], …]` polygon exclusions alongside `holes: [[x, y, r] | [x, y, rx, ry]]`.
  // Gate: `(o.look === "v4" || (motion >= 53 && o.look !== "dots" && o.look !== "legacy"))` — all motion <= 52 episodes,
  // regression sets, and visual-smoke fixtures remain 100 % byte-identical.
  {
    const DS0 = OBJ.dead_sea;
    if (DS0 && !DS0._e42v4) {
      const INK4 = "#0d0f12";
      const HEADS4 = ["#8f9f8a", "#82927d", "#9aa994"];
      const f1 = (v) => (Number.isFinite(v) ? Math.round(v * 10) / 10 : 0).toString();
      const f2 = (v) => (Number.isFinite(v) ? Math.round(v * 100) / 100 : 0).toString();
      const sm4 = (u) => { const x = clamp(u, 0, 1); return x * x * (3 - 2 * x); };
      const circ4 = (x, y, r) => `M${f1(x - r)},${f1(y)}a${f1(r)},${f1(r)} 0 1,0 ${f1(2 * r)},0a${f1(r)},${f1(r)} 0 1,0 ${f1(-2 * r)},0`;
      const ell4 = (x, y, rx, ry) => `M${f1(x - rx)},${f1(y)}a${f1(rx)},${f1(ry)} 0 1,0 ${f1(2 * rx)},0a${f1(rx)},${f1(ry)} 0 1,0 ${f1(-2 * rx)},0`;
      const rng4 = (seed) => {
        let h = 2166136261;
        const s = String(seed);
        for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
        return () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return (h >>> 0) / 4294967296; };
      };
      const isV4 = (o, S) => {
        if (!o || o.look === "dots" || o.look === "legacy") return false;
        if (o.look === "v4") return true;
        const st = S || o._stage;
        if (st && (st.m53 || (st.motion != null && st.motion >= 53) || (st.shot && st.shot.stage && st.shot.stage.motion >= 53))) return true;
        const c = typeof window !== "undefined" && window.H2_DATA && window.H2_DATA.cast;
        return !!(c && c.motion >= 53);
      };
      const surgeOf4 = (S, id) => {
        if (!S || !id) return null;
        const q = (S.objs || []).find((x) => x.o && x.o.type === "water_surge" && x.o.id === id);
        return q ? q.o : null;
      };
      const surgeT4 = (so, p) => {
        if (!so || !so.from) return null;
        const area = so.area || [[-4000, -4000], [6000, -4000], [6000, 6000], [-4000, 6000]];
        if (!inPoly(area, p[0], p[1])) return null;
        return (so.at ?? 0) + Math.hypot(p[0] - so.from[0], (p[1] - so.from[1]) / (so.flatten ?? 0.45)) / (so.speed ?? 1100);
      };
      const lookState4 = (o, t, y01) => {
        let up = 0, cam = o.faces ? 1 : 0;
        for (const L of o.look || []) {
          const st = (L.at ?? 0) + (L.spread ?? 1.2) * (1 - y01);
          const u = sm4((t - st) / (L.dur ?? 0.5));
          if (u <= 0) continue;
          if (L.to === "up") { up = Math.max(up, u); cam = Math.max(cam, u); }
          else { cam = Math.max(cam, u); up *= 1 - u; }
        }
        return { up, cam };
      };
      const inHole4 = (holes, av, x, y) => {
        if (holes) {
          for (const H of holes) {
            if (!H || H.length < 3) continue;
            if (H.length >= 4) {
              const rx = Math.max(1, H[2]), ry = Math.max(1, H[3]);
              if (Math.hypot((x - H[0]) / rx, (y - H[1]) / ry) < 1) return true;
            } else if (Math.hypot(x - H[0], (y - H[1]) * 2) < H[2]) return true;
          }
        }
        if (av) {
          for (const poly of av) if (Array.isArray(poly) && poly.length >= 3 && inPoly(poly, x, y)) return true;
        }
        return false;
      };

      const wrapped = {
        ...DS0,
        make(g, o, id) {
          const S = o._stage;
          if (!isV4(o, S)) return DS0.make(g, o, id);
          const E = { _v4: true, G: el("g", {}, g), P: [], B: [] };
          if (!Array.isArray(o.quad) || o.quad.length < 4) return E;
          const [fL, fR, nR, nL] = o.quad;
          const rows = Math.max(1, o.rows ?? 14), per = Math.max(1, o.per ?? 40);
          const r = rng4("dsv4:" + (o.seed ?? id));
          const plate = S && S.plate;
          const sz0 = o.size ? o.size[0] : 100 * scaleAt(plate, (fL[1] + fR[1]) / 2, (fL[0] + fR[0]) / 2, o.ground);
          const sz1 = o.size ? o.size[1] : 100 * scaleAt(plate, (nL[1] + nR[1]) / 2, (nL[0] + nR[0]) / 2, o.ground);
          const nearSpan = Math.max(1, Math.hypot(nR[0] - nL[0], nR[1] - nL[1]));
          for (let q = 0; q < rows; q++) {
            const v = rows > 1 ? q / (rows - 1) : 1, vv = Math.pow(v, 1.35);
            const L = [lerp(fL[0], nL[0], vv), lerp(fL[1], nL[1], vv)];
            const R = [lerp(fR[0], nR[0], vv), lerp(fR[1], nR[1], vv)];
            const szBase = Math.max(8, lerp(sz0, sz1, vv));
            const rowSpan = Math.hypot(R[0] - L[0], R[1] - L[1]);
            const n = Math.max(2, Math.round(per * (rowSpan / nearSpan) * (sz1 / Math.max(1, szBase)) * 0.9));
            for (let i = 0; i < n; i++) {
              const u = clamp((i + 0.5 + (r() - 0.5) * 0.82) / n, 0.02, 0.98);
              const x = lerp(L[0], R[0], u);
              const y = lerp(L[1], R[1], u) + (r() - 0.5) * szBase * 0.16;
              if (inHole4(o.holes, o.avoid, x, y)) continue;
              const sz = szBase * (0.93 + 0.14 * r());
              E.P.push({
                x, y, sz,
                ph: r() * 6.283185,
                w: r(),
                hc: Math.floor(r() * 3),
                hunch: r(),
                limp: r(),
                arm: Math.floor(r() * 3),
                fdir: r() < 0.5 ? -1 : 1,
                k: E.P.length,
              });
            }
          }
          E.P.sort((a, b) => a.y - b.y);
          E.y0 = E.P.length ? E.P[0].y : 0;
          E.y1 = E.P.length ? E.P[E.P.length - 1].y : 1;
          E.maxSz = E.P.reduce((m, p) => Math.max(m, p.sz), sz1 || 20);
          const nb = Math.min(Math.max(1, E.P.length), Math.min(rows, 10));
          const wet = o.water === true;
          for (let bi = 0; bi < nb; bi++) {
            const i0 = Math.floor((bi * E.P.length) / nb);
            const i1 = Math.floor(((bi + 1) * E.P.length) / nb);
            const slice = E.P.slice(i0, i1);
            if (!slice.length) continue;
            const avgSz = slice.reduce((acc, p) => acc + p.sz, 0) / slice.length;
            const sw = clamp(avgSz * 0.06, 1.15, 2.35);
            const hsw = clamp(avgSz * 0.054, 1.05, 2.05);
            const BG = el("g", {}, E.G);
            const sh = el("path", { fill: "#0d1115", opacity: 0.25 }, BG);
            const rg = wet ? el("path", { fill: "none", stroke: "#cfe4ea", "stroke-width": f2(Math.max(0.75, avgSz * 0.032)), opacity: 0.52 }, BG) : null;
            const body = el("path", { fill: "none", stroke: INK4, "stroke-width": f2(sw), "stroke-linecap": "round", "stroke-linejoin": "round" }, BG);
            const heads = HEADS4.map((col) => el("path", { fill: col, stroke: INK4, "stroke-width": f2(hsw), "stroke-linejoin": "round" }, BG));
            const eyes = el("path", { fill: INK4, stroke: "none" }, BG);
            const fx = el("path", { fill: "none", stroke: "#dff6ff", "stroke-width": f2(Math.max(1.0, sw * 0.85)), "stroke-linecap": "round", opacity: 0 }, BG);
            E.B.push({ list: slice, sh, rg, body, heads, eyes, fx });
          }
          return E;
        },

        draw(E, o, t, on, S) {
          if (!E || !E._v4) return DS0.draw(E, o, t, on, S);
          E.G.setAttribute("opacity", on ? 1 : 0);
          if (!on || !E.B.length) return;
          const so = o.shock ? surgeOf4(S, o.shock) : null;
          const stiff = o.style === "shock_stiff";
          const tw = o.toward, sp = o.speed ?? 14, tt = Math.max(0, t - (o.at ?? 0));
          const refSz = (o.size && o.size[1]) || E.maxSz || 20;
          const hasLook = !!(o.faces || (o.look && o.look.length));

          for (const B of E.B) {
            let shD = "", rgD = "", bodyD = "", eyeD = "", fxD = "";
            const headD = ["", "", ""];
            for (const P of B.list) {
              const h = P.sz;
              let x = P.x, y = P.y;
              let dx = o.face === -1 ? -1 : o.face === 1 ? 1 : P.fdir, dy = 0;
              if (tw) {
                dx = tw[0] - P.x; dy = tw[1] - P.y;
                const L = Math.hypot(dx, dy) || 1;
                const d = Math.min(L * 0.9, sp * (h / Math.max(1, refSz)) * tt * (0.72 + 0.56 * P.w));
                x = P.x + (dx / L) * d;
                y = P.y + (dy / L) * d * 0.5;
              }
              let tk = null;
              if (so) {
                if (P._tk4 === undefined) P._tk4 = surgeT4(so, [P.x, P.y]);
                tk = P._tk4 != null ? P._tk4 + P.w * 0.05 : null;
                if (tk != null && tw && t >= tk) {
                  const L = Math.hypot(dx, dy) || 1;
                  const d = Math.min(L * 0.9, sp * (h / Math.max(1, refSz)) * Math.max(0, tk - (o.at ?? 0)) * (0.72 + 0.56 * P.w));
                  x = P.x + (dx / L) * d;
                  y = P.y + (dy / L) * d * 0.5;
                }
              }
              const Ldir = Math.hypot(dx, dy) || 1;
              const dirx = Math.abs(dx) > 0.22 * Math.abs(dy) ? (dx >= 0 ? 1 : -1) : P.fdir;
              const sideK = clamp(Math.abs(dx) / Ldir, 0.74, 1.0);
              const dead = tk != null && t >= tk;
              const rigid = dead && stiff && t < tk + 0.5;
              const fu = dead ? sm4(stiff ? (t - tk - 0.5) / 0.45 : (t - tk - 0.12) / 0.68) : 0;

              if (B.rg) rgD += ell4(x, y, h * 0.16, h * 0.042);

              // Fully collapsed dead body on ground
              if (fu >= 1) {
                shD += ell4(x + dirx * h * 0.06, y + h * 0.01, h * 0.24, h * 0.048);
                const hxC = x + dirx * h * 0.20, hyC = y - h * 0.075, hrC = h * 0.11;
                bodyD += `M${f1(x - dirx * h * 0.22)},${f1(y)}L${f1(x - dirx * h * 0.05)},${f1(y - h * 0.05)}L${f1(hxC - dirx * hrC * 0.7)},${f1(hyC + hrC * 0.3)}`;
                bodyD += `M${f1(x - dirx * h * 0.16)},${f1(y + h * 0.02)}L${f1(x - dirx * h * 0.04)},${f1(y - h * 0.03)}`;
                bodyD += `M${f1(x + dirx * h * 0.08)},${f1(y - h * 0.04)}L${f1(x + dirx * h * 0.24)},${f1(y + h * 0.015)}`;
                headD[P.hc] += circ4(hxC, hyC, hrC);
                continue;
              }

              // Shambling / asymmetric dragging-leg kinematics
              const rate = (2.15 + 0.85 * P.w) * (sp > 0 ? clamp(sp / 9.5, 0.6, 1.65) : 0.45);
              const th = (dead ? tk : t) * rate + P.ph;
              const s1 = dead ? 0 : Math.sin(th), c1 = dead ? 0 : Math.cos(th);
              const jit = rigid ? Math.sin(t * 88 + P.ph * 7) * h * 0.016 : 0;

              // Lead stepping foot & dragging zombie foot
              const stride = 0.078 + 0.022 * P.limp;
              const fx1 = x + jit + dirx * sideK * (0.075 + stride * s1) * h * (1 - 0.5 * fu);
              const fy1 = y - Math.max(0, c1) * 0.038 * h * (1 - fu);
              const fx2 = x + jit + dirx * sideK * (-0.088 - stride * 0.78 * s1) * h * (1 - 0.4 * fu);
              const fy2 = y - Math.max(0, -c1) * 0.015 * h * (1 - fu);

              // Ground contact shadow anchored under feet midpoint
              shD += ell4((fx1 + fx2) * 0.5, y + h * 0.014, h * (0.17 + 0.05 * fu), h * 0.045);

              // Hip, hunched spine (12°–24° forward lean), shoulder & head
              const bob = dead ? 0 : (0.018 * Math.max(0, s1) + 0.008 * Math.abs(c1)) * h;
              const lurch = dead ? 0 : dirx * sideK * 0.018 * s1 * h;
              const hipX = x + jit - dirx * sideK * 0.022 * h + lurch + dirx * fu * 0.06 * h;
              const hipY = y - h * (0.43 * (1 - 0.65 * fu)) + bob;

              // Crooked zombie knees
              const kx1 = lerp(hipX, fx1, 0.52) + dirx * sideK * (0.038 + 0.018 * Math.max(0, c1)) * h * (1 - fu);
              const ky1 = lerp(hipY, fy1, 0.50);
              const kx2 = lerp(hipX, fx2, 0.55) + dirx * sideK * 0.016 * h * (1 - fu);
              const ky2 = lerp(hipY, fy2, 0.54);

              const hunchDeg = 12 + 12 * P.hunch + (dead ? 0 : 2.8 * Math.sin(th - 0.4));
              const ang = (hunchDeg * Math.PI) / 180 + fu * 1.15;
              const torso = 0.32 * h * (1 - 0.25 * fu);
              const shX = hipX + dirx * sideK * Math.sin(ang) * torso;
              const shY = hipY - Math.cos(ang) * torso;
              const spMidX = (hipX + shX) * 0.5 - dirx * sideK * 0.018 * h * (1 - fu);
              const spMidY = (hipY + shY) * 0.5 - 0.014 * h * (1 - fu);

              const hr = 0.12 * h;
              const headX = shX + dirx * sideK * (0.052 + 0.03 * fu) * h;
              const headY = shY - hr * (0.94 - 0.45 * fu);

              // Legs + curved hunched spine + neck
              bodyD += `M${f1(fx2)},${f1(fy2)}L${f1(kx2)},${f1(ky2)}L${f1(hipX)},${f1(hipY)}L${f1(kx1)},${f1(ky1)}L${f1(fx1)},${f1(fy1)}`;
              bodyD += `M${f1(hipX)},${f1(hipY)}Q${f1(spMidX)},${f1(spMidY)} ${f1(shX)},${f1(shY)}L${f1(headX - dirx * sideK * hr * 0.25)},${f1(headY + hr * 0.72)}`;

              // Outstretched / uneven zombie clawing & dangling arms
              const ay0 = shY + 0.025 * h;
              if (rigid) {
                bodyD += `M${f1(shX - h * 0.22)},${f1(ay0 - h * 0.02)}L${f1(shX + h * 0.22)},${f1(ay0 - h * 0.02)}`;
              } else {
                const sw1 = dead ? 0 : Math.sin(th + 0.85) * 0.028 * h;
                const sw2 = dead ? 0 : Math.sin(th + 2.35) * 0.025 * h;
                let e1x, e1y, h1x, h1y, e2x, e2y, h2x, h2y;
                if (P.arm === 1) {
                  // One high clawing arm + one bent dangling lower arm
                  e1x = shX + dirx * sideK * 0.12 * h; e1y = ay0 + 0.012 * h + sw1 * 0.5;
                  h1x = shX + dirx * sideK * 0.24 * h; h1y = ay0 - 0.016 * h + sw1 + fu * 0.08 * h;
                  e2x = shX + dirx * sideK * 0.055 * h; e2y = ay0 + 0.105 * h + sw2 * 0.5;
                  h2x = shX + dirx * sideK * 0.125 * h; h2y = ay0 + 0.185 * h + sw2;
                } else if (P.arm === 2) {
                  // Crooked-elbow reaching shambler
                  e1x = shX + dirx * sideK * 0.115 * h; e1y = ay0 + 0.048 * h + sw1 * 0.5;
                  h1x = shX + dirx * sideK * 0.225 * h; h1y = ay0 + 0.012 * h + sw1 + fu * 0.08 * h;
                  e2x = shX + dirx * sideK * 0.088 * h; e2y = ay0 + 0.088 * h + sw2 * 0.5;
                  h2x = shX + dirx * sideK * 0.185 * h; h2y = ay0 + 0.068 * h + sw2 + fu * 0.06 * h;
                } else {
                  // Classic W01 twin uneven outstretched zombie arms
                  e1x = shX + dirx * sideK * 0.12 * h; e1y = ay0 + 0.032 * h + sw1 * 0.5;
                  h1x = shX + dirx * sideK * 0.238 * h; h1y = ay0 + 0.022 * h + sw1 + fu * 0.08 * h;
                  e2x = shX + dirx * sideK * 0.098 * h; e2y = ay0 + 0.078 * h + sw2 * 0.5;
                  h2x = shX + dirx * sideK * 0.198 * h; h2y = ay0 + 0.096 * h + sw2 + fu * 0.06 * h;
                }
                bodyD += `M${f1(shX)},${f1(ay0)}L${f1(e1x)},${f1(e1y)}L${f1(h1x)},${f1(h1y)}`;
                bodyD += `M${f1(shX)},${f1(ay0 + 0.015 * h)}L${f1(e2x)},${f1(e2y)}L${f1(h2x)},${f1(h2y)}`;
              }

              // Round grey-green zombie head
              headD[P.hc] += circ4(headX, headY, hr);

              // Tiny dark dot eyes facing travel/target direction when h >= 14
              if (!dead && h >= 14) {
                const er = clamp(h * 0.023, 0.55, 1.3);
                if (hasLook) {
                  const L = lookState4(o, t, E.y1 > E.y0 ? (P.y - E.y0) / (E.y1 - E.y0) : 1);
                  const camU = L.cam;
                  const e1x = lerp(headX + dirx * hr * 0.22, headX - hr * 0.30, camU);
                  const e2x = lerp(headX + dirx * hr * 0.56, headX + hr * 0.30, camU);
                  const ey = headY - hr * (0.06 + 0.34 * L.up);
                  eyeD += circ4(e1x, ey, er);
                  if (h >= 17 || camU > 0.25) eyeD += circ4(e2x, ey, er * 0.92);
                } else {
                  eyeD += circ4(headX + dirx * hr * 0.22, headY - hr * 0.06, er);
                  if (h >= 17) eyeD += circ4(headX + dirx * hr * 0.56, headY - hr * 0.04, er * 0.9);
                }
              }

              // Shock flash / electrical crackle support
              if (dead && !stiff && t < tk + 0.14) {
                fxD += circ4(headX, headY, hr * 1.3);
              } else if (rigid) {
                const rj = rng4("shkv4:" + P.k + ":" + Math.floor(t * 24));
                let cx = x + (rj() - 0.5) * h * 0.2, cy = y - h * (0.2 + rj() * 0.4);
                fxD += `M${f1(cx)},${f1(cy)}`;
                for (let j = 0; j < 3; j++) { cx += (rj() - 0.5) * h * 0.25; cy += (rj() - 0.5) * h * 0.2; fxD += `L${f1(cx)},${f1(cy)}`; }
              }
            }

            B.sh.setAttribute("d", shD || "M0,0");
            if (B.rg) B.rg.setAttribute("d", rgD || "M0,0");
            B.body.setAttribute("d", bodyD || "M0,0");
            for (let c = 0; c < 3; c++) B.heads[c].setAttribute("d", headD[c] || "M0,0");
            B.eyes.setAttribute("d", eyeD || "M0,0");
            B.fx.setAttribute("d", fxD || "M0,0");
            B.fx.setAttribute("opacity", fxD ? 0.9 : 0);
          }
        },
      };
      Object.defineProperty(wrapped, "_e42v4", { value: true, enumerable: false });
      OBJ.dead_sea = wrapped;
    }
  }
  // ---- H2-E042 engine pass D · dead_sea look v4 END
