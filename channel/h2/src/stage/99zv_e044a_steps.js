  // ================================================================ H2-E044 ENGINE PASS A · stage steps, objects & foley hooks
  // (2026-12-06, 100% opt-in, no motion level: untouched shots render byte-identical)
  // Guides: guide/fights-combat.md, guide/set-pieces.md, guide/everyday-acting.md, guide/cast-items.md ("H2-E044 pass A").
  //   · `ranging_pole` strike / reach scaling (`hookPose` -> `<pose>~h105` or `<pose>~h68` for `short: true`).
  //   · GAIT `balance_walk` (from rig `CYCLE.balance_walk`, foot-travel stride, zero skate on I-beams).
  //   · `z_seat_claw` auto cab-belt (`BODY.cab_belt`) + seated kill-slump (`sit_slump` on lethal strike instead of floor fall).
  //   · step `plant_brace { target, butt?: [dx, dy] | [wx, wy], worldButt?: bool, catchAt?: t, hold?: number (1.1),
  //       finish?: "heave" | "ally" | false, dropPole?: bool, dropTo?: [x, y] }` — planted ranging-pole catch & upward heave / ally finish.
  //   · step `pass_hole { hole: [x0, y0, x1, y1] | string, to: [x, y], dir?: "in" | "out" ("in"), dur?: number (1.1), hideEnd?: bool }`
  //       — living actor ducking/stepping cleanly through a breached brick wall opening (stage-space clip behind the wall).
  //   · step `unwind_bandage { hand?: "l" | "r" | 0 | 1 ("l"), dur?: number (1.4), mark?: bool (true) }`
  //       — unwinding a hand `mitt` wrap to reveal a dark 2-day-old cartoon bite crescent (Penhale Day 11, sh_s2_049).
  //   · step `stair_slide { from?: [x, y], to: [x, y], dur?: number (0.95), pose?: "back" | "feet" ("back"), stayDown?: bool (true) }`
  //       — rapid back/heel slide down steep wooden escalator steps (Day 25, sh_s4_023–027).
  //   · `tumble` opt-in `{ endOverEnd: true, to?: [x, y], across?: "<actor>", dur?: number (1.15), spins?: number (2), bounce?: number (14) }`
  //       — splayed end-over-end ragdoll shaft tumble, optionally landing across a survivor's legs.
  //   · OBJ `mattress_roll { id?, x, y, s?, color?, stripe?, strap?, hits?: [t…] }` — strapped shelter mattress drill target (sh_s3_032).
  //   · OBJ `well_drop { id?, prop, from: [x, y], to: [x, y], at, dur?: number (1.6), s0?, s1?: number (0.18), spin?: number (420),
  //       railHit?: number | bool, puff?: "ash" | "smoke" | false, vanish?: bool }` — perspective-shrinking stairwell / ash drop.
  //   · OBJ `stretcher_floor { id?, x, y, s?, face?: 1 | -1, angle?: number (0), rider?: "<actor>", blanket?: color | false,
  //       pillow?: color | false, color?, pole? }` — static floor stretcher with lying wounded rider & blanket cover (sh_s3_088).
  //   · OBJ `plaque { id?, x?, y?, w?, h?, quad?: [tl, tr, br, bl], lines, color?, rim?, textColor?, rivets?: bool }`
  //       — bevelled green-patinated 1942 cast-bronze shelter plaque (sh_s10_024–025).
  {
    const hid44 = (o, k, v) => { try { Object.defineProperty(o, k, { value: v, writable: true, configurable: true, enumerable: false }); } catch (e) { /* frozen */ } return v; };
    const f44 = (v) => (Number.isFinite(v) ? Math.round(v * 10) / 10 : 0).toString();
    const f44_3 = (v) => (Number.isFinite(v) ? Math.round(v * 1000) / 1000 : 0).toString();
    const P44 = (p) => `${f44(p[0])},${f44(p[1])}`;
    const byT44 = (a, b) => (a.t ?? 0) - (b.t ?? 0);
    const sm44 = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
    const L2_44 = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
    const hsOf44 = (A, st) => (st.rideS || st.sNow || 1) * ((A.spec && A.spec.height) || 1);
    const ev44 = (S) => S._e44ev || hid44(S, "_e44ev", []);
    const warn44 = (S) => S._e44warn || hid44(S, "_e44warn", []);
    let uid44 = 0;

    const ik2_44 = (A, T, l1, l2, upPref) => {
      const dx = T[0] - A[0], dy = T[1] - A[1], dist = Math.hypot(dx, dy) || 0.001, d = Math.max(Math.abs(l1 - l2) + 0.01, Math.min(l1 + l2 - 0.01, dist));
      const base = Math.atan2(dy, dx), al = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1));
      const c1 = [A[0] + l1 * Math.cos(base + al), A[1] + l1 * Math.sin(base + al)], c2 = [A[0] + l1 * Math.cos(base - al), A[1] + l1 * Math.sin(base - al)];
      const mid = upPref ? (c1[1] < c2[1] ? c1 : c2) : (c1[1] > c2[1] ? c1 : c2);
      const end = dist > l1 + l2 ? [A[0] + (dx / dist) * (l1 + l2 - 0.01), A[1] + (dy / dist) * (l1 + l2 - 0.01)] : T;
      return [mid, end];
    };
    const armTo44 = (J, O, i, T, w, upPref) => {
      if (!(w > 0)) return;
      const l1 = Math.hypot(J.elbow[i][0] - J.sh[0], J.elbow[i][1] - J.sh[1]) || 15;
      const l2 = Math.hypot(J.hand[i][0] - J.elbow[i][0], J.hand[i][1] - J.elbow[i][1]) || 14;
      const [e, h] = ik2_44(J.sh, L2_44(J.hand[i], T, w), l1, l2, upPref);
      O.elbow[i] = e; O.hand[i] = h;
    };

    // ================================================================ 1. `ranging_pole` strike / reach scaling (like E043 pass E4 `boat_hook`)
    {
      const tyOf = (p) => (p ? (typeof p === "string" ? p : p.type) : null);
      const propAt = (A, t) => { let p = A.prop ?? null; for (const q of A.do || []) { if (!q || q.t > t + 1e-6) break; if (q.prop !== undefined) p = q.prop; } return p; };
      function hookPole44(S) {
        const M = H.MATRIX; if (!M || !M.hookPose || !M.hookLen) return;
        for (const A of S.list || []) {
          if (!A || !A.do || !A.do.length) continue;
          const usesRP = tyOf(A.prop) === "ranging_pole" || A.do.some((q) => q && q.prop && tyOf(q.prop) === "ranging_pole");
          if (!usesRP) continue;
          let prevPz = null;
          for (let i = 0; i < A.do.length; i++) {
            const q = A.do[i], K = q && q.strike;
            if (!K || typeof K !== "object" || K.hand === 0) continue;
            const p = propAt(A, q.t); if (tyOf(p) !== "ranging_pole") continue;
            const L = M.hookLen(p); if (!L) continue;
            const full0 = 150, wFull = (M.WEAPON.ranging_pole && M.WEAPON.ranging_pole.len) || 105;
            const out = { ...K }; let ch = false;
            if ((K._auto || (K._varied && (K.pt || "head") === "head")) && !K.ground && typeof K.pose === "string" && M.BLOWS.pole && M.VARIANTS.pole) {
              const raw = K.pose.split("~")[0];
              const tipY = (pz, l) => { try { return M.strikePoint(l === full0 ? pz : M.hookPose(pz, l), "pole", l)[1]; } catch (e) { return null; } };
              const want = K._sp ? K._sp[1] : tipY(raw, full0), cur = tipY(raw, L);
              if (want != null && cur != null && Math.abs(cur - want) > 6) {
                const kind = M.blowKind ? M.blowKind(raw) : null;
                const pool = [...M.VARIANTS.pole.map((v) => [v[0], v[1], v[2]]), ...M.BLOWS.pole.filter((b) => !b[2] && !M.VARIANTS.pole.some((v) => v[0] === b[0])).map((b) => [b[0], b[1], null])];
                let best = null;
                for (const [pz, w, k] of pool) {
                  if (!POSE[pz]) continue;
                  const y = tipY(pz, L); if (y == null) continue;
                  const d = Math.abs(y - want) + (K._varied && k !== kind ? 8 : 0) + (pz === prevPz ? 5 : 0);
                  if (!best || d < best.d - 1e-6) best = { pz, w, d };
                }
                if (best && best.pz !== raw) { out.pose = best.pz; out.wind = best.w; ch = true; }
              }
            }
            if (typeof out.pose === "string") {
              const v = M.hookPose(out.pose, L);
              if (v !== out.pose) {
                out.pose = v; ch = true;
                if (K._sp) { const base = v.split("~")[0]; try { out._sp = M.strikePoint(v, M.famKind(M.FAMILY_OF[base] || "pole"), L); } catch (e) { /* keep */ } }
              }
            }
            if (K.tool === full0 || K.tool === wFull) { out.tool = L; ch = true; }
            if (K._len === full0 || K._len === wFull) { out._len = L; ch = true; }
            if (ch) A.do[i] = { ...q, strike: out };
            if (typeof out.pose === "string") prevPz = out.pose.split("~")[0];
          }
        }
      }
      if (H2_E029CQB && H2_E029CQB.pre) {
        const pre0 = H2_E029CQB.pre;
        H2_E029CQB.pre = function (S) { const r = pre0.call(this, S); hookPole44(S); return r; };
      }
    }

    // ================================================================ 2. GAIT `balance_walk`
    if (CYCLE.balance_walk && !GAIT.balance_walk) {
      let travel = 0, prev = null;
      for (let k = 0; k <= 240; k++) {
        const J = H.joints(CYCLE.balance_walk(k / 240));
        if (prev) for (const i of [0, 1]) travel += Math.max(0, prev[i] - J.foot[i][0]);
        prev = [J.foot[0][0], J.foot[1][0]];
      }
      GAIT.balance_walk = { stride: (travel > 5 ? travel : 44) * REF_S, cyc: "balance_walk" };
      SPEED.balance_walk = 36;
      if (typeof RAMP_GAITS !== "undefined") RAMP_GAITS.balance_walk = 0.4;
    }

    // ================================================================ 3. Internal FX overlay (`__e44a_fx`: dust puffs, unwinding ribbon + bite crescent, pole drop)
    OBJ.__e44a_fx = {
      make(g) {
        return {
          G: el("g", {}, g),
          puffs: Array.from({ length: 16 }, () => el("circle", { fill: "#d8d4ca", stroke: INK, "stroke-width": 0.6, opacity: 0 }, g)),
          ribI: el("path", { fill: "none", stroke: INK, "stroke-linecap": "round", opacity: 0 }, g),
          ribW: el("path", { fill: "none", stroke: "#f2efe6", "stroke-linecap": "round", opacity: 0 }, g),
          mitt: el("circle", { fill: "#f2efe6", stroke: INK, opacity: 0 }, g),
          mark: el("path", { fill: "none", stroke: "#24272c", "stroke-linecap": "round", opacity: 0 }, g),
        };
      },
      draw(E, o, t, on, S) {
        S = S || o._stage;
        if (!on || !S) {
          E.puffs.forEach((p) => p.setAttribute("opacity", 0));
          E.ribI.setAttribute("opacity", 0); E.ribW.setAttribute("opacity", 0);
          E.mitt.setAttribute("opacity", 0); E.mark.setAttribute("opacity", 0);
          return;
        }
        if (!E._ad) { E._ad = true; const ob = S.objs.find((x) => x.E === E); if (ob) ob.sortable = true; }
        o._z = 9999;
        // (a) dust bursts (plant_brace catch, stair_slide / endOverEnd bounces)
        let pi = 0;
        for (const B of o.bursts || []) {
          const dt = t - B.t;
          if (dt < 0 || dt > (B.dur || 0.55)) continue;
          const u = dt / (B.dur || 0.55), n = Math.min(4, E.puffs.length - pi);
          for (let k = 0; k < n; k++) {
            const p = E.puffs[pi++], ang = (B.ang0 || 0) + (k - 1.5) * 0.62, dist = (B.r0 || 4) + (B.spread || 22) * Math.sqrt(u) * (0.75 + 0.2 * k);
            p.setAttribute("cx", f44(B.x + Math.cos(ang) * dist));
            p.setAttribute("cy", f44(B.y + Math.sin(ang) * dist * 0.65 - 6 * u));
            p.setAttribute("r", f44((B.sz || 4.5) * (0.6 + 0.9 * u)));
            p.setAttribute("fill", B.col || "#d8d4ca");
            p.setAttribute("opacity", f44_3((1 - u) * (B.op ?? 0.62)));
          }
        }
        while (pi < E.puffs.length) E.puffs[pi++].setAttribute("opacity", 0);

        // (b) unwind_bandage visual overlay (mitt -> unwinding white cloth ribbon -> dark cartoon bite crescent)
        const U = o.unwind;
        if (!U || !S.actors[U.actor] || t < U.t0) {
          E.ribI.setAttribute("opacity", 0); E.ribW.setAttribute("opacity", 0);
          E.mitt.setAttribute("opacity", 0); E.mark.setAttribute("opacity", 0);
          return;
        }
        const A = S.actors[U.actor], ta = aClock(A, t), st = actorState(A, ta, S.plate, 1), J = actorJoints(A, st, ta, 1);
        if (!J || !J.hand || !Number.isFinite(st.x)) return;
        const hs = hsOf44(A, st), fc = st.face === -1 ? -1 : 1;
        const wp = (p) => [st.x + fc * p[0] * hs, st.y + p[1] * hs];
        const hi = U.idx, oi = 1 - hi, hW = wp(J.hand[hi]), eW = wp(J.elbow[hi]), hO = wp(J.hand[oi]);
        const u = clamp((t - U.t0) / U.dur, 0, 1), splitU = 0.62;
        o._z = st.y + 1.5;
        if (u < splitU) {
          // shrinking white mitt on the hurt hand while the other hand circles & pulls the white bandage tail
          const k = 1 - 0.45 * (u / splitU);
          E.mitt.setAttribute("cx", f44(hW[0])); E.mitt.setAttribute("cy", f44(hW[1]));
          E.mitt.setAttribute("r", f44(2.7 * k * hs)); E.mitt.setAttribute("stroke-width", f44(0.9 * hs));
          E.mitt.setAttribute("opacity", 1);
          const sag = 8 * hs * (u / splitU), mid = [(hW[0] + hO[0]) / 2, (hW[1] + hO[1]) / 2 + sag], tail = [hO[0] + fc * 1.5 * hs, hO[1] + (6 + 10 * (u / splitU)) * hs];
          const d = `M${P44(hW)} Q${P44(mid)} ${P44(hO)} L${P44(tail)}`;
          E.ribI.setAttribute("d", d); E.ribI.setAttribute("stroke-width", f44(2.5 * hs)); E.ribI.setAttribute("opacity", 1);
          E.ribW.setAttribute("d", d); E.ribW.setAttribute("stroke-width", f44(1.4 * hs)); E.ribW.setAttribute("opacity", 1);
          E.mark.setAttribute("opacity", 0);
        } else {
          // mitt off: loose unwound white strip hangs from the other hand; dark cartoon bite crescent shows on bare wrist/back of hand
          E.mitt.setAttribute("opacity", 0);
          const fadeTail = t > U.t0 + U.dur + 1.6 ? Math.max(0, 1 - (t - (U.t0 + U.dur + 1.6)) / 0.5) : 1;
          const sw = Math.sin(t * 5.2) * 2.2 * hs;
          const d = `M${P44(hO)} Q${P44([hO[0] + sw * 0.5, hO[1] + 9 * hs])} ${P44([hO[0] + sw, hO[1] + 17 * hs])}`;
          E.ribI.setAttribute("d", d); E.ribI.setAttribute("stroke-width", f44(2.4 * hs)); E.ribI.setAttribute("opacity", f44_3(fadeTail));
          E.ribW.setAttribute("d", d); E.ribW.setAttribute("stroke-width", f44(1.35 * hs)); E.ribW.setAttribute("opacity", f44_3(fadeTail));
          if (U.mark !== false) {
            const dx = hW[0] - eW[0], dy = hW[1] - eW[1], L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, nx = -uy, ny = ux;
            const mc = [hW[0] - ux * 1.1 * hs, hW[1] - uy * 1.1 * hs], r = 1.65 * hs;
            const p0 = [mc[0] - nx * r, mc[1] - ny * r], p1 = [mc[0] + nx * r, mc[1] + ny * r], pm = [mc[0] + ux * r * 0.95, mc[1] + uy * r * 0.95];
            E.mark.setAttribute("d", `M${P44(p0)} Q${P44(pm)} ${P44(p1)}`);
            E.mark.setAttribute("stroke-width", f44(Math.max(1.1, 0.95 * hs)));
            E.mark.setAttribute("opacity", 0.92);
          } else E.mark.setAttribute("opacity", 0);
        }
      },
    };
    { const v = OBJ.__e44a_fx; delete OBJ.__e44a_fx; Object.defineProperty(OBJ, "__e44a_fx", { value: v, enumerable: false, configurable: true, writable: true }); }

    // ================================================================ 4. OBJ `mattress_roll` (strapped shelter mattress drill target, sh_s3_032)
    OBJ.mattress_roll = {
      make(g, o) {
        const col = o.color || "#6d767e", stp = o.stripe || "#4a525a", str = o.strap || "#3a3228";
        const E = { G: el("g", {}, g) };
        E.sh = el("ellipse", { fill: "#000", opacity: 0.22 }, E.G);
        E.B = el("g", {}, E.G);
        E.body = el("path", { fill: col, stroke: INK, "stroke-linejoin": "round" }, E.B);
        E.stripes = el("path", { fill: "none", stroke: stp, "stroke-linecap": "round", opacity: 0.65 }, E.B);
        E.top = el("ellipse", { fill: H.shadeOf ? H.shadeOf(col, 1.14) : "#808991", stroke: INK }, E.B);
        E.spiral = el("path", { fill: "none", stroke: INK, "stroke-linecap": "round", opacity: 0.75 }, E.B);
        E.straps = el("path", { fill: "none", stroke: str, "stroke-linecap": "butt" }, E.B);
        E.strapInk = el("path", { fill: "none", stroke: INK, "stroke-linecap": "butt", opacity: 0.7 }, E.B);
        E.chalk = el("path", { fill: "none", stroke: "#ece9de", "stroke-linecap": "round", opacity: 0.85 }, E.B);
        E.puffs = Array.from({ length: 6 }, () => el("circle", { fill: "#dfdacf", stroke: INK, "stroke-width": 0.5, opacity: 0 }, E.G));
        return E;
      },
      draw(E, o, t, on, S) {
        S = S || o._stage;
        E.G.setAttribute("opacity", on ? 1 : 0);
        if (!on || !S) return;
        if (!E._ad) { E._ad = true; const ob = S.objs.find((x) => x.E === E); if (ob) ob.sortable = true; }
        const s = o.s || scaleAt(S.plate, o.y, o.x) * (o.scale || 1), f = o.face === -1 ? -1 : 1;
        const hw = (o.w ?? 12.5) * s, hh = (o.h ?? 72) * s, ry = hw * 0.34;
        const hits = o._allHits44 || o.hits || [];
        let rock = o.tilt || 0, dent = 0, activeDt = -1;
        for (const ht of hits) {
          const dt = t - ht;
          if (dt >= 0 && dt < 0.45) {
            const env = Math.exp(-7.5 * dt);
            rock += f * 9.5 * env * Math.sin(dt * 24);
            dent = Math.max(dent, 3.6 * s * env * Math.max(0, Math.sin(dt * 22)));
            if (activeDt < 0 || dt < activeDt) activeDt = dt;
          }
        }
        o._z = o.z ?? o.y + 0.5;
        E.sh.setAttribute("cx", f44(o.x)); E.sh.setAttribute("cy", f44(o.y + 1.2 * s));
        E.sh.setAttribute("rx", f44(hw * 1.18)); E.sh.setAttribute("ry", f44(ry * 1.15));
        E.B.setAttribute("transform", `translate(${P44([o.x, o.y])}) rotate(${f44(rock)})`);
        // cylinder body with slight jab indent on near side (`-f * hw`)
        const dx = -f * dent, ym = -hh * 0.58;
        const L0 = f > 0 ? [-hw + dent, -hh] : [-hw, -hh], R0 = f > 0 ? [hw, -hh] : [hw - dent, -hh];
        const dBody = f > 0
          ? `M${f44(-hw)},${f44(-hh)} L${f44(-hw)},${f44(ym - 8 * s)} Q${f44(-hw - dx)},${f44(ym)} ${f44(-hw)},${f44(ym + 8 * s)} L${f44(-hw)},0 C${f44(-hw)},${f44(ry)} ${f44(hw)},${f44(ry)} ${f44(hw)},0 L${f44(hw)},${f44(-hh)} Z`
          : `M${f44(-hw)},${f44(-hh)} L${f44(-hw)},0 C${f44(-hw)},${f44(ry)} ${f44(hw)},${f44(ry)} ${f44(hw)},0 L${f44(hw)},${f44(ym + 8 * s)} Q${f44(hw - dx)},${f44(ym)} ${f44(hw)},${f44(ym - 8 * s)} L${f44(hw)},${f44(-hh)} Z`;
        E.body.setAttribute("d", dBody); E.body.setAttribute("stroke-width", f44(Math.max(1.1, 1.15 * s)));
        let stD = "";
        for (const k of [-0.62, -0.22, 0.22, 0.62]) {
          const sx = hw * k;
          stD += `M${f44(sx)},${f44(-hh + ry * 0.7)} L${f44(sx)},${f44(-ry * 0.4)} `;
        }
        E.stripes.setAttribute("d", stD); E.stripes.setAttribute("stroke-width", f44(Math.max(0.6, 0.65 * s)));
        E.top.setAttribute("cx", "0"); E.top.setAttribute("cy", f44(-hh));
        E.top.setAttribute("rx", f44(hw)); E.top.setAttribute("ry", f44(ry));
        E.top.setAttribute("stroke-width", f44(Math.max(1.0, 1.05 * s)));
        // spiral mattress roll line on top
        E.spiral.setAttribute("d", `M0,${f44(-hh)} C${f44(hw * 0.35)},${f44(-hh - ry * 0.35)} ${f44(hw * 0.55)},${f44(-hh + ry * 0.35)} 0,${f44(-hh + ry * 0.5)} C${f44(-hw * 0.6)},${f44(-hh + ry * 0.45)} ${f44(-hw * 0.65)},${f44(-hh - ry * 0.55)} ${f44(hw * 0.4)},${f44(-hh - ry * 0.55)}`);
        E.spiral.setAttribute("stroke-width", f44(Math.max(0.6, 0.65 * s)));
        // two cinch straps at 0.28 and 0.74 height
        let spD = "";
        for (const yf of [0.26, 0.74]) {
          const sy = -hh * yf;
          spD += `M${f44(-hw * 1.02)},${f44(sy)} C${f44(-hw * 0.5)},${f44(sy + ry * 0.7)} ${f44(hw * 0.5)},${f44(sy + ry * 0.7)} ${f44(hw * 1.02)},${f44(sy)} `;
        }
        E.strapInk.setAttribute("d", spD); E.strapInk.setAttribute("stroke-width", f44(Math.max(2.2, 2.8 * s)));
        E.straps.setAttribute("d", spD); E.straps.setAttribute("stroke-width", f44(Math.max(1.3, 1.7 * s)));
        // chalk target X at chest height
        const cx = -f * hw * 0.35, cy = -hh * 0.58, cr = 3.8 * s;
        E.chalk.setAttribute("d", `M${f44(cx - cr)},${f44(cy - cr)} L${f44(cx + cr)},${f44(cy + cr)} M${f44(cx + cr)},${f44(cy - cr)} L${f44(cx - cr)},${f44(cy + cr)}`);
        E.chalk.setAttribute("stroke-width", f44(Math.max(1.0, 1.15 * s)));
        // dust puffs on impact
        if (activeDt >= 0 && activeDt < 0.38) {
          const u = activeDt / 0.38, px0 = o.x - f * hw, py0 = o.y - hh * 0.58;
          E.puffs.forEach((p, k) => {
            const ang = (f > 0 ? Math.PI : 0) + (k - 2.5) * 0.45, r = (3 + 18 * Math.sqrt(u)) * s;
            p.setAttribute("cx", f44(px0 + Math.cos(ang) * r));
            p.setAttribute("cy", f44(py0 + Math.sin(ang) * r * 0.7 - 4 * u * s));
            p.setAttribute("r", f44((2.2 + 3.4 * u) * s));
            p.setAttribute("opacity", f44_3(0.68 * (1 - u)));
          });
        } else E.puffs.forEach((p) => p.setAttribute("opacity", 0));
      },
    };

    // ================================================================ 5. OBJ `well_drop` (depth-shrinking fall: Day 30 stairwell pole & Day 55 warehouse ash tube)
    OBJ.well_drop = {
      make(g, o) {
        const it = typeof o.prop === "string" ? { type: o.prop } : { ...(o.prop || { type: "ranging_pole" }) };
        delete it.lying;
        const E = { G: el("g", {}, g), P: el("g", { opacity: 0 }, g), FX: el("g", {}, g), it };
        (H.PROPS[it.type] || H.PROPS.ranging_pole)(E.P, it);
        E.sparks = Array.from({ length: 4 }, () => el("path", { fill: "none", stroke: "#ffd87a", "stroke-width": 1.6, "stroke-linecap": "round", opacity: 0 }, E.FX));
        E.cloud = Array.from({ length: 8 }, () => el("circle", { opacity: 0 }, E.FX));
        return E;
      },
      draw(E, o, t, on, S) {
        S = S || o._stage;
        E.G.setAttribute("opacity", on ? 1 : 0);
        if (!on || !S || t < (o.at ?? 0)) {
          E.P.setAttribute("opacity", 0);
          E.sparks.forEach((p) => p.setAttribute("opacity", 0));
          E.cloud.forEach((p) => p.setAttribute("opacity", 0));
          return;
        }
        const from = o.from || [960, 260], to = o.to || [960, 860], dur = Math.max(0.2, o.dur ?? 1.6);
        const s0 = o.s0 ?? scaleAt(S.plate, from[1], from[0]), s1 = o.s1 ?? 0.18;
        const tau = t - (o.at ?? 0), u = clamp(tau / dur, 0, 1);
        const uGrav = u * u, uDepth = 1 - Math.pow(1 - u, 1.85);
        const rh = o.railHit === true ? 0.28 : (typeof o.railHit === "number" ? o.railHit : null);
        // optional rail ricochet kink in x & spin when catching on the spiral stair rail
        let x = lerp(from[0], to[0], u), y = lerp(from[1], to[1], uGrav);
        if (rh != null && u > rh) {
          const w = Math.sin(Math.PI * clamp((u - rh) / Math.max(0.1, 1 - rh), 0, 1));
          x += 16 * s0 * w;
        }
        const sNow = lerp(s0, s1, uDepth);
        const spinTot = o.spin ?? 420, ang = (o.angle0 || -24) + spinTot * (rh != null && u > rh ? rh + (u - rh) * 1.35 : u);
        const puffKind = o.puff === undefined ? "ash" : o.puff;
        const vanish = o.vanish !== undefined ? !!o.vanish : (puffKind === "smoke" || s1 < 0.2);
        const after = tau - dur;

        if (u < 1) {
          E.P.setAttribute("opacity", vanish && u > 0.82 ? f44_3((1 - u) / 0.18) : 1);
          E.P.setAttribute("transform", `translate(${P44([x, y])}) rotate(${f44(ang)}) scale(${f44_3(sNow)})`);
        } else if (!vanish) {
          const lieAng = 88 + ((Math.round(spinTot / 180) % 2) * 180);
          E.P.setAttribute("opacity", 1);
          E.P.setAttribute("transform", `translate(${P44([to[0], to[1]])}) rotate(${f44(lieAng)}) scale(${f44_3(s1)})`);
        } else {
          E.P.setAttribute("opacity", 0);
        }

        // rail-clang sparks around `rh * dur`
        if (rh != null) {
          const dtR = tau - rh * dur;
          if (dtR >= 0 && dtR < 0.26) {
            const q = dtR / 0.26, rx = lerp(from[0], to[0], rh), ry = lerp(from[1], to[1], rh * rh);
            E.sparks.forEach((sp, k) => {
              const a = (-0.9 + k * 0.65), r0 = (4 + 22 * q) * s0, r1 = r0 + 6 * s0;
              sp.setAttribute("d", `M${f44(rx + Math.cos(a) * r0)},${f44(ry + Math.sin(a) * r0)} L${f44(rx + Math.cos(a) * r1)},${f44(ry + Math.sin(a) * r1)}`);
              sp.setAttribute("opacity", f44_3(1 - q));
            });
          } else E.sparks.forEach((sp) => sp.setAttribute("opacity", 0));
        } else E.sparks.forEach((sp) => sp.setAttribute("opacity", 0));

        // landing puff ("ash" dark soot plume | "smoke" pale grey swirl)
        if (puffKind && after >= 0 && after < 1.1) {
          const q = after / 1.1, isAsh = puffKind === "ash";
          const col = isAsh ? "#23252a" : "#8b9098", strokeCol = isAsh ? "#111215" : "none";
          E.cloud.forEach((c, k) => {
            const side = (k % 2 ? 1 : -1) * (0.35 + (k >> 1) * 0.36);
            const cx = to[0] + side * 44 * Math.max(0.25, s1 * 2.2) * Math.sqrt(q);
            const cy = to[1] - (6 + (k % 3) * 8) * Math.max(0.25, s1 * 2.2) * q;
            const r = (5 + k * 1.8 + 16 * q) * Math.max(0.28, s1 * 2.1);
            c.setAttribute("cx", f44(cx)); c.setAttribute("cy", f44(cy)); c.setAttribute("r", f44(r));
            c.setAttribute("fill", col); c.setAttribute("stroke", strokeCol); c.setAttribute("stroke-width", isAsh ? "0.7" : "0");
            c.setAttribute("opacity", f44_3((isAsh ? 0.78 : 0.45) * (1 - q)));
          });
        } else E.cloud.forEach((c) => c.setAttribute("opacity", 0));
      },
    };

    // ================================================================ 6. OBJ `stretcher_floor` (static floor stretcher + lying wounded rider, sh_s3_088)
    const strScale44 = (o, S) => o.s || scaleAt(S.plate, o.y, o.x) * (o.scale || 1);
    OBJ.stretcher_floor = {
      make(g, o) {
        const col = o.color || "#5e6b54", poleCol = o.pole || "#8a9198";
        const E = { G: el("g", {}, g), F: el("g", {}, null), col, poleCol };
        E.sh = el("ellipse", { fill: "#000", opacity: 0.24 }, E.G);
        E.legsB = el("path", { fill: "none", stroke: INK, "stroke-linecap": "round", "stroke-linejoin": "round" }, E.G);
        E.poleB_i = el("path", { fill: "none", stroke: INK, "stroke-linecap": "round" }, E.G);
        E.poleB_c = el("path", { fill: "none", stroke: poleCol, "stroke-linecap": "round" }, E.G);
        E.bed = el("path", { fill: col, stroke: INK, "stroke-linejoin": "round" }, E.G);
        E.pillow = el("path", { fill: o.pillow || "#d8d4c8", stroke: INK, "stroke-linejoin": "round" }, E.G);
        // front layer (drawn over the lying rider: blanket + near stretcher pole + near stirrup feet)
        E.blank = el("path", { stroke: INK, "stroke-linejoin": "round" }, E.F);
        E.fold = el("path", { stroke: INK, "stroke-linejoin": "round" }, E.F);
        E.legsF = el("path", { fill: "none", stroke: INK, "stroke-linecap": "round", "stroke-linejoin": "round" }, E.F);
        E.poleF_i = el("path", { fill: "none", stroke: INK, "stroke-linecap": "round" }, E.F);
        E.poleF_c = el("path", { fill: "none", stroke: poleCol, "stroke-linecap": "round" }, E.F);
        return E;
      },
      seat(o, sk, t, S) {
        S = S || o._stage;
        const s = strScale44(o, S), f = o.face === -1 ? -1 : 1, ang = o.angle || 0;
        // `lie_back` places feet at root [0,0] and head at ~[-89, +2]: shift root to foot end (+38) & lift (-12.5) + 4 deg pillow incline!
        const ca = Math.cos(ang * D2R), sa = Math.sin(ang * D2R);
        const rx = o.x + f * 38 * s * ca, ry = o.y + f * 38 * s * sa - 12.2 * s;
        return { x: rx, y: ry, face: f, s: s * 0.90, z: o.z ?? o.y, rot: ang + f * 4.5, pose: "lie_back" };
      },
      seatCur(o, A, cur, t, S, p) {
        cur.rideS = p.s / ((A.spec && A.spec.height) || 1);
        if (!A.do || !A.do.some((s2) => s2.pose && s2.t <= t)) cur.pose = p.pose;
        if (!cur.expr && (!A.do || !A.do.some((s2) => s2.expr && s2.t <= t))) cur.expr = { eyes: "tired", mouth: "flat" };
      },
      draw(E, o, t, on, S) {
        S = S || o._stage;
        E.G.setAttribute("opacity", on ? 1 : 0);
        E.F.setAttribute("opacity", on ? 1 : 0);
        if (!on || !S) return;
        if (S.front && E.F.parentNode !== S.front) { try { S.front.appendChild(E.F); } catch (e) { /* headless */ } }
        if (!E._ad) { E._ad = true; const ob = S.objs.find((x) => x.E === E); if (ob) ob.sortable = true; }
        const s = strScale44(o, S), f = o.face === -1 ? -1 : 1, ang = o.angle || 0;
        o._z = (o.z ?? o.y) - 0.5; // canvas sorts right under its rider; E.F sorts in S.front over the rider
        const tr = `translate(${P44([o.x, o.y])}) rotate(${f44(ang)}) scale(${f44_3(f * s)},${f44_3(s)})`;
        E.G.setAttribute("transform", tr);
        E.F.setAttribute("transform", tr);
        // local stretcher coords (units, origin = floor centre under stretcher, head on -x [-52], feet on +x [+50] matching lie_back face=1)
        E.sh.setAttribute("cx", "0"); E.sh.setAttribute("cy", "1.2");
        E.sh.setAttribute("rx", "62"); E.sh.setAttribute("ry", "6.5");
        // far pole at y = -9.5, near pole at y = -3.8
        E.legsB.setAttribute("d", "M-45,-9.5 L-43,-3.2 L-38,-3.2 L-36,-9.5 M36,-9.5 L38,-3.2 L43,-3.2 L45,-9.5");
        E.legsB.setAttribute("stroke-width", "1.8");
        E.poleB_i.setAttribute("d", "M-63,-9.5 L61,-9.5"); E.poleB_i.setAttribute("stroke-width", "3.2");
        E.poleB_c.setAttribute("d", "M-63,-9.5 L61,-9.5"); E.poleB_c.setAttribute("stroke-width", "1.8");
        E.bed.setAttribute("d", "M-52,-9.5 L50,-9.5 L52,-3.8 Q0,-1.8 -50,-3.8 Z");
        E.bed.setAttribute("stroke-width", "1.1");
        if (o.pillow !== false) {
          E.pillow.setAttribute("d", "M-49,-9.2 Q-40,-14.2 -30,-9.0 Q-39,-4.8 -48,-5.2 Z");
          E.pillow.setAttribute("stroke-width", "0.95");
        } else E.pillow.setAttribute("d", "");

        if (o.blanket !== false) {
          const bCol = typeof o.blanket === "string" ? o.blanket : "#4b535d";
          const fCol = H.shadeOf ? H.shadeOf(bCol, 1.24) : "#656f7b";
          // covers torso to shins (-24 .. +44), leaving head & shoulders visible on the pillow
          E.blank.setAttribute("d", "M-24,-15.6 C-8,-16.8 18,-14.8 44,-11.0 L46,-2.2 L-23,-2.2 Z");
          E.blank.setAttribute("fill", bCol); E.blank.setAttribute("stroke-width", "1.1");
          E.fold.setAttribute("d", "M-24,-15.6 L-20,-15.7 L-19,-2.2 L-23,-2.2 Z");
          E.fold.setAttribute("fill", fCol); E.fold.setAttribute("stroke-width", "0.85");
        } else {
          E.blank.setAttribute("d", ""); E.fold.setAttribute("d", "");
        }
        E.legsF.setAttribute("d", "M-44,-3.8 L-42,0.4 L-37,0.4 L-35,-3.8 M35,-3.8 L37,0.4 L42,0.4 L44,-3.8");
        E.legsF.setAttribute("stroke-width", "2.1");
        E.poleF_i.setAttribute("d", "M-64,-3.8 L62,-3.8"); E.poleF_i.setAttribute("stroke-width", "3.5");
        E.poleF_c.setAttribute("d", "M-64,-3.8 L62,-3.8"); E.poleF_c.setAttribute("stroke-width", "2.0");
      },
    };

    // ================================================================ 7. OBJ `plaque` (green-aged 1942 bronze shelter plaque, sh_s10_024–025)
    OBJ.plaque = {
      make(g, o) {
        const col = o.color || "#364b3f", rim = o.rim || "#587363", tc = o.textColor || "#c3d4c7";
        const rows = Array.isArray(o.lines) ? o.lines : String(o.lines || "PUBLIC SHELTER NO. 2\n1942").split(/\n/);
        const E = { G: el("g", {}, g), rows };
        E.outer = el("path", { fill: rim, stroke: INK, "stroke-width": 2.4, "stroke-linejoin": "round" }, E.G);
        E.inner = el("path", { fill: col, stroke: INK, "stroke-width": 1.5, "stroke-linejoin": "round" }, E.G);
        E.patina = el("path", { fill: "none", stroke: "#6c8c79", "stroke-width": 1.6, "stroke-linecap": "round", opacity: 0.42 }, E.G);
        E.rivets = [0, 1, 2, 3].map(() => el("circle", { fill: "#7d9686", stroke: INK, "stroke-width": 1.1 }, E.G));
        E.TG = el("g", { "data-layout-allow-overlap": "" }, E.G); // a plaque on a carried / fused cut cross-dissolves over its own twin on purpose (hyperframes check: content_overlap, H2-E044 12:38)
        E.texts = rows.map((r) => {
          const tx = el("text", {
            "text-anchor": "middle", "font-family": "IBM Plex Mono, Georgia, serif",
            "font-weight": 700, fill: tc, "letter-spacing": "1.2"
          }, E.TG);
          tx.textContent = r;
          return tx;
        });
        return E;
      },
      draw(E, o, t, on) {
        E.G.setAttribute("opacity", on ? 1 : 0);
        if (!on) return;
        let q = o.quad;
        if (!Array.isArray(q) || q.length !== 4) {
          const cx = o.x ?? 960, cy = o.y ?? 540, hw = (o.w ?? 360) / 2, hh = (o.h ?? 150) / 2;
          q = [[cx - hw, cy - hh], [cx + hw, cy - hh], [cx + hw, cy + hh], [cx - hw, cy + hh]];
        }
        const bilerp = (u, v) => {
          const top = L2_44(q[0], q[1], u), bot = L2_44(q[3], q[2], u);
          return L2_44(top, bot, v);
        };
        const poly = (pts) => pts.map((p, i) => (i ? "L" : "M") + P44(p)).join(" ") + " Z";
        E.outer.setAttribute("d", poly(q));
        const iq = [bilerp(0.045, 0.09), bilerp(0.955, 0.09), bilerp(0.955, 0.91), bilerp(0.045, 0.91)];
        E.inner.setAttribute("d", poly(iq));
        if (o.verdigris !== false) {
          E.patina.setAttribute("d", `M${P44(bilerp(0.12, 0.12))} L${P44(bilerp(0.12, 0.36))} M${P44(bilerp(0.86, 0.12))} L${P44(bilerp(0.86, 0.30))}`);
        } else E.patina.setAttribute("d", "");
        const rPos = [[0.085, 0.17], [0.915, 0.17], [0.915, 0.83], [0.085, 0.83]];
        const wPx = Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]) || 300;
        const hPx = Math.hypot(q[3][0] - q[0][0], q[3][1] - q[0][1]) || 120;
        const rr = o.rivets === false ? 0 : Math.max(2.2, Math.min(6.5, hPx * 0.038));
        E.rivets.forEach((rv, i) => {
          const c = bilerp(rPos[i][0], rPos[i][1]);
          rv.setAttribute("cx", f44(c[0])); rv.setAttribute("cy", f44(c[1])); rv.setAttribute("r", f44(rr));
        });
        const mid = bilerp(0.5, 0.5), topM = bilerp(0.5, 0), rightM = bilerp(1, 0.5);
        const ux = (rightM[0] - mid[0]) * 2, uy = (rightM[1] - mid[1]) * 2;
        const vx = (mid[0] - topM[0]) * 2, vy = (mid[1] - topM[1]) * 2;
        E.TG.setAttribute("transform", `matrix(${f44_3(ux / wPx)},${f44_3(uy / wPx)},${f44_3(vx / hPx)},${f44_3(vy / hPx)},${f44(mid[0])},${f44(mid[1])})`);
        const n = E.texts.length, maxLen = Math.max(6, ...E.rows.map((r) => r.length));
        const sz = o.size ?? Math.min((hPx * 0.54) / Math.max(1, n), (wPx * 1.28) / maxLen);
        E.texts.forEach((tx, i) => {
          tx.setAttribute("x", "0");
          // row pitch 1.40 × size (H2-E044 build: IBM Plex Mono's text box is ≈ 1.37 × size — at 1.28 two rows overlapped, hyperframes check content_overlap)
          tx.setAttribute("y", f44(sz * 0.35 + (i - (n - 1) / 2) * sz * 1.4));
          tx.setAttribute("font-size", f44(sz));
        });
      },
    };

    // ================================================================ 8. Mount Pre / Post, actorState wrapper, onJoints & onFrame hooks
    const holeBoxOf44 = (S, h) => {
      if (Array.isArray(h) && h.length === 4 && typeof h[0] === "number") return h;
      const pm = plateMeta(S.plate) || {};
      const q = (Array.isArray(h) && Array.isArray(h[0])) ? h
        : (pm.doors && pm.doors[h] && pm.doors[h].quad) || (pm.obstacles && pm.obstacles[h] && pm.obstacles[h].quad);
      if (Array.isArray(q) && q.length >= 3) {
        const xs = q.map((p) => p[0]), ys = q.map((p) => p[1]);
        return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
      }
      return [860, 420, 1060, 760];
    };

    function ensureFx44(S) {
      if (S._fx44) return S._fx44;
      const o = { type: "__e44a_fx", id: `__e44a_fx_${++uid44}`, bursts: [] };
      hid44(o, "_stage", S);
      const g = el("g", {});
      if (S.actorsG) S.actorsG.appendChild(g);
      const E = OBJ.__e44a_fx.make(g, o);
      S.objs.push({ o, g, E, sortable: true });
      return hid44(S, "_fx44", o);
    }

    function pre44(S) {
      // (a) stretcher_floor auto-rider wiring + well_drop / mattress_roll foley & auto-hits
      for (const ob of S.objs || []) {
        const o = ob.o; if (!o) continue;
        if (o.type === "stretcher_floor") {
          if (!o.id) o.id = `str44_${++uid44}`;
          if (o.rider && S.actors[o.rider] && !S.actors[o.rider].ride) {
            const R = S.actors[o.rider];
            R.ride = o.id; R.seat = R.seat || "lie";
          }
        } else if (o.type === "well_drop") {
          const at = o.at ?? 0, dur = Math.max(0.2, o.dur ?? 1.6);
          const rh = o.railHit === true ? 0.28 : (typeof o.railHit === "number" ? o.railHit : null);
          if (rh != null) ev44(S).push({ T: at + rh * dur, g: "grate-clang", vol: 0.6, x: (o.from || [960])[0], why: "falling prop clangs on stair rail" });
          if (o.puff !== false) ev44(S).push({ T: at + dur, g: o.puff === "smoke" ? "fall-soft" : "bale-thud", vol: 0.42, x: (o.to || [960])[0], why: "dropped prop lands below" });
        } else if (o.type === "mattress_roll") {
          const auto = [];
          if (o.autoHits !== false) {
            for (const A of S.list || []) for (const q of A.do || []) {
              if (q && q.strike && !q.strike.target && Math.abs(posBefore(A, q.t)[0] - o.x) < 280) auto.push(q.t);
            }
          }
          const all = [...(o.hits || []), ...auto].sort((a, b) => a - b);
          hid44(o, "_allHits44", all);
          for (const ht of all) ev44(S).push({ T: ht, g: "bale-thud", vol: 0.55, x: o.x, why: "pole jab hits strapped mattress" });
        }
      }

      // (b) z_seat_claw: auto cab_belt + seated kill slump (`sit_slump`) on lethal blows
      const seatZ = new Set();
      for (const A of S.list || []) {
        if (!A) continue;
        const hasSeatClaw = A.pose === "z_seat_claw" || A.cycle === "z_seat_claw" || (A.do || []).some((q) => q && (q.pose === "z_seat_claw" || q.cycle === "z_seat_claw"));
        if (!hasSeatClaw) continue;
        seatZ.add(A.key);
        hid44(A, "_cabBelt44", true);
        // ensure figure has a `cab_belt` body visual if not already declared in cast
        if (A.F && !A.F._cb44 && H.BODY && H.BODY.cab_belt) {
          const gB = el("g", {}, A.F.body || A.F.g);
          const mk = H.BODY.cab_belt.make(A.F, { always: true }, gB);
          (A.F.hooks ||= []).push((view, J, st) => H.BODY.cab_belt.draw(mk, J, { always: true }, st));
          hid44(A.F, "_cb44", true);
        }
      }
      if (seatZ.size) {
        for (const A of S.list || []) for (const q of A.do || []) {
          if (q && q.strike && seatZ.has(q.strike.target) && q.strike.weight === "kill") {
            const Z = S.actors[q.strike.target];
            q.strike = { ...q.strike, down: false, hit: { ...(q.strike.hit || {}), push: 0, pose: "sit_slump" } };
            if (Z) {
              Z.do = [...(Z.do || []), {
                t: +(q.t + 0.06).toFixed(3), pose: "sit_slump", cycle: null, blend: 0.2,
                expr: { eyes: "closed", mouth: "none", noBlink: true }
              }].sort(byT44);
            }
          }
        }
      }

      // (c) Actor steps: `plant_brace`, `pass_hole`, `unwind_bandage`, `stair_slide`, `tumble { endOverEnd }`
      for (const A of S.list || []) {
        if (!A || !Array.isArray(A.do)) continue;
        const hasStep = A.do.some((q) => q && (q.plant_brace || q.pass_hole || q.unwind_bandage || q.stair_slide || (q.tumble && q.tumble.endOverEnd)));
        if (!hasStep) continue;
        const add = [];
        A.do = A.do.map((q) => {
          if (!q) return q;
          const t = q.t ?? 0;

          // ---- 1) `plant_brace`
          if (q.plant_brace) {
            const C = typeof q.plant_brace === "string" ? { target: q.plant_brace } : q.plant_brace;
            const { plant_brace, ...rest } = q;
            const B = S.actors[C.target];
            if (!B || B === A) { warn44(S).push(`${A.key}: plant_brace missing target "${C.target}"`); return rest; }
            const [ax, ay] = posBefore(A, t), [bx0, by0] = posBefore(B, t);
            const hs = scaleAt(S.plate, ay, ax) * (A.scale || 1) * ((A.spec && A.spec.height) || 1);
            const dir = Math.sign(bx0 - ax) || faceBefore(A, t) || 1;
            const catchT = C.catchAt ?? +(t + 0.36).toFixed(3);
            const allyKill = S.list.flatMap((X) => (X !== A ? (X.do || []).filter((r) => r && r.strike && r.strike.target === B.key && r.t > catchT && r.strike.weight === "kill") : [])).sort(byT44)[0];
            const finish = C.finish !== undefined ? C.finish : (allyKill ? "ally" : "heave");
            const hold = C.hold ?? 1.05;
            const endT = finish === "ally" && allyKill ? allyKill.t : +(catchT + hold).toFixed(3);
            const backPose = poseBefore(A, t) || "pole_ready";

            // world butt spot (planted firmly on bench leg / bunk post — never slides!)
            let buttW;
            if (Array.isArray(C.butt) && (C.worldButt || Math.abs(C.butt[0]) > 140)) buttW = [C.butt[0], C.butt[1]];
            else {
              const bd = Array.isArray(C.butt) ? C.butt : [-18, -2];
              buttW = [ax + dir * bd[0] * hs, ay + bd[1] * hs];
            }
            const catchX = ax + dir * 68 * hs, catchY = ay;
            if (rest.face === undefined) rest.face = dir;
            if (rest.pose === undefined) { rest.pose = "plant_brace44"; rest.blend = 0.18; }
            ev44(S).push({ T: t + 0.06, g: "grate-clang", vol: 0.48, x: buttW[0], why: "ranging pole butt planted against steel leg/post" });

            // ensure runner charges onto the angled point at catchT if not already moving there
            const bAtCatch = posBefore(B, catchT);
            if (Math.abs(bAtCatch[0] - catchX) > 14 * hs) {
              const runDur = Math.max(0.18, catchT - t);
              B.do = [...(B.do || []), { t, go: { to: [Math.round(catchX), Math.round(catchY)], dur: +runDur.toFixed(3), gait: "run", face: -dir } }].sort(byT44);
            }
            B.do = [...(B.do || []),
              { t: catchT, pose: "z_plant_caught44", face: -dir, blend: 0.08, jolt: { lean: -8, dur: 0.2 } }
            ].sort(byT44);
            const fx = ensureFx44(S);
            fx.bursts.push({ t: catchT, x: ax + dir * 56 * hs, y: ay - 54 * hs, r0: 3, spread: 20 * hs, sz: 4.2 * hs });
            ev44(S).push({ T: catchT, g: "pole-shove", vol: 0.72, x: catchX, why: "charging dead caught on planted ranging pole" });
            add.push({ t: catchT, jolt: { lean: -5, dur: 0.22 } });

            if (finish === "heave") {
              add.push({ t: endT, pose: "plant_heave44", blend: 0.14 });
              add.push({
                t: +(endT + 0.12).toFixed(3),
                strike: { target: B.key, pose: "pole_rise", wind: "plant_brace44", weight: "kill", step: false, vary: false, reach: "fit" }
              });
              if (C.dropPole) {
                const pCur = (() => { let p = A.prop; for (const r of A.do || []) if (r && r.t <= endT && r.prop !== undefined) p = r.prop; return typeof p === "string" ? { type: p } : { ...(p || { type: "ranging_pole" }) }; })();
                const dropT = +(endT + 0.28).toFixed(3);
                add.push({ t: dropT, prop: null, pose: "stand", blend: 0.35 });
                const dropObj = {
                  type: "v13_drop", id: `${A.key}_pbdrop_${++uid44}`, actor: A.key, hand: 1,
                  item: pCur, at: dropT, ahead: 34, to: C.dropTo || [Math.round(ax + dir * 36 * hs), Math.round(ay + 2)], dur: 0.38
                };
                hid44(dropObj, "_stage", S);
                if (OBJ.v13_drop) {
                  const dg = el("g", {});
                  if (S.actorsG) S.actorsG.appendChild(dg);
                  S.objs.push({ o: dropObj, g: dg, E: OBJ.v13_drop.make(dg, dropObj), sortable: true });
                }
                ev44(S).push({ T: dropT + 0.36, g: "cp-clang", vol: 0.55, x: ax + dir * 36 * hs, why: "ranging pole clatters down" });
              } else {
                add.push({ t: +(endT + 0.42).toFixed(3), pose: backPose, blend: 0.35 });
              }
            } else if (finish === "ally") {
              add.push({ t: +(endT + 0.18).toFixed(3), pose: backPose, blend: 0.35 });
            } else {
              B.do = [...(B.do || []), { t: endT, pose: "z_stand", blend: 0.25 }].sort(byT44);
              add.push({ t: +(endT + 0.15).toFixed(3), pose: backPose, blend: 0.35 });
            }

            hid44(A, "_pb44", [...(A._pb44 || []), { t0: t, catchT, endT, finish, buttW, dir, B }]);
            hid44(B, "_pbc44", [...(B._pbc44 || []), { catchT, endT, A, dir }]);
            return rest;
          }

          // ---- 2) `pass_hole` (stepping & ducking cleanly through breached brick opening)
          if (q.pass_hole) {
            const C = q.pass_hole, { pass_hole, ...rest } = q;
            const box = holeBoxOf44(S, C.hole), to = Array.isArray(C.to) ? C.to : posBefore(A, t);
            const dur = Math.max(0.45, C.dur ?? 1.1), dirMode = C.dir === "out" ? "out" : "in";
            const [ax, ay] = posBefore(A, t);
            const face = Math.sign(to[0] - ax) || faceBefore(A, t) || 1;
            const midX = (box[0] + box[2]) / 2, sillY = Math.max(box[3], Math.min(ay, to[1]));
            const backPose = poseBefore(A, t) || "stand";

            if (rest.face === undefined) rest.face = face;
            A.offWalk = true;
            add.push(
              { t: +(t + 0.08 * dur).toFixed(3), pose: "pass_duck44", blend: 0.22 * dur },
              { t, go: { to: [Math.round(midX), Math.round(sillY)], dur: +(0.48 * dur).toFixed(3), gait: "walk", pose: "pass_duck44", face } },
              { t: +(t + 0.48 * dur).toFixed(3), go: { to: [Math.round(to[0]), Math.round(to[1])], dur: +(0.52 * dur).toFixed(3), gait: "walk", pose: "pass_duck44", face } },
              { t: +(t + 0.86 * dur).toFixed(3), pose: C.endPose || backPose, blend: 0.28 }
            );
            if (dirMode === "in" && C.hideEnd) add.push({ t: +(t + dur).toFixed(3), hide: true });
            hid44(A, "_ph44", [...(A._ph44 || []), { t0: t, dur, box, dir: dirMode, hideEnd: !!C.hideEnd }]);
            ev44(S).push({ T: t + 0.42 * dur, g: "step-stone-walk", vol: 0.45, x: midX, why: "boots step over brick sill through wall hole" });
            return rest;
          }

          // ---- 3) `unwind_bandage` (Penhale Day 11, sh_s2_049)
          if (q.unwind_bandage) {
            const C = q.unwind_bandage === true ? {} : q.unwind_bandage;
            const { unwind_bandage, ...rest } = q;
            const idx = C.hand === "r" || C.hand === 1 ? 1 : 0, dur = Math.max(0.6, C.dur ?? 1.4);
            const backPose = poseBefore(A, t) || "stand";
            if (rest.pose === undefined) { rest.pose = "treat47_stand"; rest.blend = 0.28; }
            add.push({ t: +(t + dur + 1.2).toFixed(3), pose: backPose, blend: 0.4 });
            const fx = ensureFx44(S);
            fx.unwind = { actor: A.key, idx, t0: t, dur, mark: C.mark !== false };
            hid44(A, "_ub44", { idx, t0: t, dur, splitT: t + 0.62 * dur });
            ev44(S).push({ T: t + 0.18, g: "cp-cloth", vol: 0.42, x: posBefore(A, t)[0], why: "hand bandage unwound" });
            return rest;
          }

          // ---- 4) `stair_slide` (Hana & Sully sliding down wooden steps on their backs, sh_s4_023–027)
          if (q.stair_slide) {
            const C = q.stair_slide, { stair_slide, ...rest } = q;
            const from = Array.isArray(C.from) ? C.from : posBefore(A, t);
            const to = Array.isArray(C.to) ? C.to : [from[0] + 180, from[1] + 220];
            const dur = Math.max(0.3, C.dur ?? 0.95), face = Math.sign(to[0] - from[0]) || faceBefore(A, t) || 1;
            const slidePose = C.pose === "feet" ? "stair_slide_feet44" : "stair_slide_back44";
            A.offWalk = true;
            if (Array.isArray(C.from)) { rest.x = from[0]; rest.y = from[1]; }
            rest.face = face;
            add.push(
              { t, go: { to: [Math.round(to[0]), Math.round(to[1])], dur, pose: slidePose, ease: "in", face } },
              { t: +(t + dur).toFixed(3), pose: C.stayDown === false ? "crouch" : "sit_legs_out", blend: 0.22 }
            );
            const fx = ensureFx44(S);
            for (const f of [0.25, 0.55, 0.85]) {
              fx.bursts.push({ t: t + f * dur, x: lerp(from[0], to[0], f), y: lerp(from[1], to[1], f), r0: 2, spread: 16, sz: 3.5, op: 0.45 });
            }
            const slopeDeg = clamp((Math.atan2(to[1] - from[1], Math.abs(to[0] - from[0]) || 1) / D2R) * 0.45, 0, 26);
            hid44(A, "_e44move", [...(A._e44move || []), { kind: "slide", t0: t, dur, slopeDeg, face }]);
            ev44(S).push({ T: t + 0.05, g: "bd-slide-down", vol: 0.65, x: from[0], why: "sliding fast down wooden escalator steps" });
            return rest;
          }

          // ---- 5) `tumble { endOverEnd: true }` (6 dead tumbling end-over-end down the shaft, one across Sully's legs)
          if (q.tumble && q.tumble.endOverEnd) {
            const C = q.tumble, { tumble, ...rest } = q;
            const from = posBefore(A, t), dur = Math.max(0.4, C.dur ?? 1.15);
            let to = Array.isArray(C.to) ? C.to.slice() : null;
            if (!to && C.across && S.actors[C.across]) {
              const V = S.actors[C.across], vp = posBefore(V, t + dur), vf = faceBefore(V, t + dur) || 1;
              const vhs = scaleAt(S.plate, vp[1], vp[0]) * (V.scale || 1) * ((V.spec && V.spec.height) || 1);
              to = [Math.round(vp[0] + vf * 24 * vhs), Math.round(vp[1] + 3)];
            }
            if (!to) to = [from[0] + 180, from[1] + 240];
            const face = Math.sign(to[0] - from[0]) || faceBefore(A, t) || 1;
            const spins = Math.max(1, Math.round(C.spins ?? 2)), bounce = C.bounce ?? 14;
            A.offWalk = true;
            rest.face = face;
            add.push(
              { t, go: { to: [Math.round(to[0]), Math.round(to[1])], dur, pose: "tumble_flail44", ease: "in", face } },
              { t: +(t + dur).toFixed(3), down: { style: C.style || "back", dur: 0.14, alive: C.dead === false } }
            );
            const fx = ensureFx44(S);
            for (let b = 1; b <= spins * 2; b++) {
              const uf = b / (spins * 2 + 0.4);
              fx.bursts.push({ t: t + uf * dur, x: lerp(from[0], to[0], uf), y: lerp(from[1], to[1], uf), r0: 3, spread: 18, sz: 4, op: 0.5 });
            }
            hid44(A, "_e44move", [...(A._e44move || []), { kind: "eoe", t0: t, dur, spins, bounce, dead: C.dead !== false }]);
            ev44(S).push({ T: t + 0.22 * dur, g: "fall-wood", vol: 0.62, x: lerp(from[0], to[0], 0.3), why: "body tumbles end-over-end down wooden steps" });
            ev44(S).push({ T: t + dur, g: "fall-wood", vol: 0.72, x: to[0], why: "tumbling body crashes at foot of shaft" });
            return rest;
          }

          return q;
        });
        if (add.length) A.do = A.do.concat(add).sort(byT44);
      }
    }

    function post44(S) {
      // Suppress any `inj47` mitt on the unwound hand after `splitT` so the bare hand + dark bite crescent show cleanly
      for (const A of S.list || []) {
        if (!A || !A._ub44 || !A.F || !Array.isArray(A.F.bodyItems)) continue;
        const U = A._ub44;
        for (const bi of A.F.bodyItems) {
          if (bi && bi.a && bi.a.type === "inj47" && bi.a.kind === "mitt" && (bi.a.idx || 0) === U.idx && Array.isArray(bi.a.on)) {
            bi.a.on = bi.a.on.map(([w0, w1]) => [w0, Math.min(w1, U.splitT)]).filter(([w0, w1]) => w1 > w0);
          }
        }
      }
    }

    HOOKS.onMount("e044a_steps", {
      pre: (S) => { try { pre44(S); } catch (e) { warn44(S).push("e044a pre: " + e.message); } },
      post: (S) => { try { post44(S); } catch (e) { /* safe */ } },
    });

    // Wrap `actorState` (zero-cost pass-through unless `A._e44move` or `A._cabBelt44` is set)
    const asPrev44 = actorState;
    actorState = function (A, t, plate, depth) {
      const st = asPrev44(A, t, plate, depth);
      if (!A || (!A._e44move && !A._cabBelt44)) return st;
      if (A._cabBelt44) st._cabBelt44 = true;
      if (A._e44move) {
        for (const M of A._e44move) {
          const tau = t - M.t0;
          if (tau < 0 || tau > M.dur) continue;
          const u = clamp(tau / M.dur, 0, 1), hs = hsOf44(A, st);
          if (M.kind === "slide") {
            const bump = Math.sin(u * Math.PI * 14) * 1.35 * hs * (1 - 0.35 * u);
            st.y += bump;
            st.tipPivot = [0, -24];
            st.tipNow = M.slopeDeg;
          } else if (M.kind === "eoe") {
            // full end-over-end head-over-heels rotation + irregular stair-bounce arcs
            const hops = M.spins * 2;
            const arc = Math.abs(Math.sin(u * Math.PI * hops)) * M.bounce * hs * (1 - 0.35 * u);
            st.y -= arc;
            st.tipPivot = [0, -46];
            st.tipNow = 360 * M.spins * sm44(u);
            if (M.dead && u > 0.25) st.exprDown = { eyes: "closed", mouth: "none", noBlink: true };
          }
        }
      }
      return st;
    };

    // `onJoints` hook for `plant_brace` (planted butt + shaft grip + snapping caught runner) & `unwind_bandage` (circling hand)
    HOOKS.onJoints("e044a_joints", (A, st, t, depth, J) => {
      if (!A || !J || (!A._pb44 && !A._pbc44 && !A._ub44)) return J;
      try {
        const hs = hsOf44(A, st), fc = st.face === -1 ? -1 : 1;
        const toLocal = (wp) => [(wp[0] - st.x) / (fc * hs), (wp[1] - st.y) / hs];

        // (1) Bearer in `plant_brace`
        if (A._pb44) {
          for (const P of A._pb44) {
            const endHold = P.finish === "heave" ? P.endT + 0.14 : P.endT;
            if (t < P.t0 || t > endHold) continue;
            const O = { ...J, elbow: J.elbow.slice(), hand: J.hand.slice() };
            const buttL = toLocal(P.buttW);
            let tipL;
            if (t < P.catchT) {
              const u = sm44((t - P.t0) / Math.max(0.08, P.catchT - P.t0));
              tipL = [lerp(56, 68, u), lerp(-64, -56, u)];
            } else if (t <= P.endT) {
              const strain = Math.sin((t - P.catchT) * 28) * 1.1;
              tipL = [66 + strain, -56 - Math.abs(strain) * 0.5];
            } else {
              // upward heave into the jaw/head
              const u = sm44((t - P.endT) / 0.14);
              tipL = [lerp(66, 62, u), lerp(-56, -84, u)];
            }
            O._plant44 = { butt: buttL, tip: tipL };
            armTo44(J, O, 0, L2_44(buttL, tipL, 0.30), 1);
            armTo44(J, O, 1, L2_44(buttL, tipL, 0.52), 1);
            return O;
          }
        }

        // (2) Caught runner in `plant_brace` (snapping & clawing forward a metre from bearer's face)
        if (A._pbc44) {
          for (const C of A._pbc44) {
            if (t < C.catchT || t > C.endT) continue;
            const ph = (t - C.catchT) * 15, s = Math.sin(ph), c = Math.cos(ph * 1.3);
            const O = { ...J, elbow: J.elbow.slice(), hand: J.hand.slice() };
            if (O.head) O.head = { ...O.head, ang: (O.head.ang || 0) + 7 * s };
            armTo44(J, O, 0, [26 + 5 * s, -62 + 4 * c], 0.85);
            armTo44(J, O, 1, [28 - 5 * s, -56 - 4 * c], 0.85);
            return O;
          }
        }

        // (3) `unwind_bandage` circling opposite hand
        if (A._ub44) {
          const U = A._ub44;
          if (t >= U.t0 && t <= U.t0 + U.dur) {
            const u = (t - U.t0) / U.dur, O = { ...J, elbow: J.elbow.slice(), hand: J.hand.slice() };
            const hi = U.idx, oi = 1 - hi, base = J.hand[hi];
            if (u < 0.62) {
              const ang = (u / 0.62) * Math.PI * 5; // 2.5 unwinding turns around the wrapped wrist
              armTo44(J, O, oi, [base[0] + Math.cos(ang) * 4.2, base[1] + Math.sin(ang) * 3.8], 0.92);
            } else {
              const v = sm44((u - 0.62) / 0.38);
              armTo44(J, O, hi, [19, -58], v); // hold bare marked hand forward clearly
              armTo44(J, O, oi, [8, -48], v);  // pull loose bandage strip aside
            }
            return O;
          }
        }
      } catch (e) { /* keep frame safe */ }
      return J;
    });

    // `onFrame` hook for `pass_hole`: clip actor's stage node `A.g` to the brick hole when on the far side of the wall
    HOOKS.onFrame("e044a_pass_hole", (S, t) => {
      if (!S || !S.list) return;
      for (const A of S.list) {
        if (!A || !A._ph44 || !A.g) continue;
        let clipBox = null;
        for (const P of A._ph44) {
          if (t < P.t0 - 0.02 || t > P.t0 + P.dur + 0.02) {
            if (P.dir === "in" && t > P.t0 + P.dur && !P.hideEnd) clipBox = P.box;
            continue;
          }
          const u = clamp((t - P.t0) / P.dur, 0, 1);
          if ((P.dir === "in" && u >= 0.48) || (P.dir === "out" && u <= 0.52)) clipBox = P.box;
        }
        if (clipBox) {
          if (!A._phClip44 && S.svg) {
            const cid = `ph44_${++uid44}`, defs = S.defs || el("defs", {}, S.svg);
            const cp = el("clipPath", { id: cid }, defs), rect = el("rect", {}, cp);
            hid44(A, "_phClip44", { cid, rect });
          }
          if (A._phClip44) {
            const [x0, y0, x1, y1] = clipBox;
            A._phClip44.rect.setAttribute("x", f44(x0)); A._phClip44.rect.setAttribute("y", f44(y0));
            A._phClip44.rect.setAttribute("width", f44(Math.max(1, x1 - x0)));
            A._phClip44.rect.setAttribute("height", f44(Math.max(1, y1 - y0)));
            A.g.setAttribute("clip-path", `url(#${A._phClip44.cid})`);
          }
        } else if (A._phClip44) {
          A.g.removeAttribute("clip-path");
        }
      }
    }, 18);

    // Export `H2Stage.E044A` for foley.mjs & validate diagnostics
    if (window.H2Stage) {
      window.H2Stage.E044A = {
        events: (S) => (S && S._e44ev ? S._e44ev.filter((e) => e && Number.isFinite(e.T)).sort((a, b) => a.T - b.T) : []),
        warn: (S) => (S && S._e44warn ? S._e44warn.slice() : []),
      };
    }
  }
