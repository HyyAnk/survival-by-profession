  // ================================================================ H2-E042 ENGINE PASS B · 2. ARMORED PICKUP + BAY BRIDGE PLUNGE (stage, 2026-12-02)
  // Day 49–55 Mile 90 tollbooth & Cape Harrow Bay Bridge Mass Kill #2 (~600 dead + 2 armored pickups into deep sea) — guide/vehicles.md & guide/set-pieces.md.
  // Strictly opt-in (new opt-in keys on `pickup` + `plunge_off` + OBJ `guardrail_ramp` + crowd `pour_off`): zero change on any existing shot.
  //   · `pickup` opt-in keys: `armored?: true` (welded flank plates, bull-bar ram bumper, windscreen rebar, rollbar),
  //     `hatch?: 0..1 | [[t, v]]` (roof hatch ring + hinged lid + waist-up `seat: "hatch"` for Rafe's roof-hatch rifleman!),
  //     `flood?: [[t0, t1]]` (twin blinding roof floodlights for Day 49 Mile 90 tollbooth).
  //   · OBJ `guardrail_ramp`: `{ type: "guardrail_ramp", x, y, s?, face?, view?: "side"|"deck_fwd"|"deck_rev", tail?: [tx, ty],
  //     w_px?, tail_w?, len? (4.0), h? (0.55), w? (0.6), built?: 0..1 | [[t, 0..1]], z? }`
  //     — 4 m knee-high 60 cm wide flush twin-beam steel plank ramp bolted edge-to-edge (zero gap) over solid concrete wedge cribbing.
  //   · Vehicle `chasm_x: [x0, x1]` & `no_ground: [[t0, t1]]` — suppresses deck shadow & road headlight cone over open air while body lamps glow.
  //   · Vehicle `plunge_off`: `{ at, dur? (1.8), vx? (180), vy0? (55), g? (680), roll? (155), pitch? (-64), yaw? (46), wheel_trip?: true,
  //     reverse_shove?: true, water_y?: 980, splash?: true }` — 3-D vehicle trips one wheel on ramp / gets shoved, tumbles BELOW ground into sea + huge splash!
  //   · Crowd `pour_off`: `{ lip_x, dir? (1), water_y (960), vx? (140), g? (980), spread_x? (50), over_vehicle?: "<id>", splash?: true, frac? (1) }`
  //     — 600 sprinting dead pour over truck hoods & cascade off the broken concrete lip like a grey waterfall into deep ocean waves + splash crowns!
  {
    const f1 = (v) => (Number.isFinite(v) ? Math.round(v * 10) / 10 : 0).toString();
    const f2 = (v) => (Number.isFinite(v) ? Math.round(v * 100) / 100 : 0).toString();
    const f3 = (v) => (Number.isFinite(v) ? Math.round(v * 1000) / 1000 : 0).toString();
    const hidP = (o, k, v) => { try { Object.defineProperty(o, k, { value: v, writable: true, configurable: true, enumerable: false }); } catch (e) { /* frozen */ } return v; };
    const frP = (s) => { let h = 2166136261; s = String(s); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15; return (h >>> 0) / 4294967296; };
    const kvP = (k, t, d0) => (k == null ? d0 : typeof k === "number" ? k : Array.isArray(k) ? keyAt(k, t, d0) : d0);
    const onRngP = (r, t) => r === true || (typeof r === "number" ? t >= r : Array.isArray(r) && r.some((w) => Array.isArray(w) ? t >= w[0] && t <= (w[1] ?? 1e9) : t >= w));

    // ================================================================ 1. ARMORED PICKUP + ROOF HATCH SEAT (opt-in wrapper on V24.KIND.pickup)
    if (V24 && V24.kit && V24.KIND && V24.KIND.pickup && !V24.KIND.pickup._e42Arm) {
      const K3 = V24.kit, { TT2, Tl, Tpiv, RZl, box, cylY, shift, circD, lampQ } = K3;
      const KP = V24.KIND.pickup, build0 = KP.build;
      const W2 = KP.halfW || 55, RX = 14, RY = 112, RIM = 118;
      // add opt-in hatch seat + point + waist-up riderCut (zero impact on shots that don't use seat: "hatch")
      KP.seats = { ...KP.seats, hatch: [RX, 64, 0] };
      KP.seatPose = { ...(KP.seatPose || {}), hatch: "stand" };
      KP.front = [...(KP.front || []), "hatch"];
      KP.points = { ...(KP.points || {}), hatch: [RX, RIM, 0] };
      if (VEH.pickup) {
        VEH.pickup.seats = { ...(VEH.pickup.seats || {}), hatch: [RX, -64] };
        VEH.pickup.front = [...(VEH.pickup.front || []), ...(VEH.pickup.front && VEH.pickup.front.includes("hatch") ? [] : ["hatch"])];
        const prevCut = VEH.pickup.riderCut;
        VEH.pickup.riderCut = (o, sk, t) => (sk === "hatch" ? { y: -RIM } : prevCut ? prevCut(o, sk, t) : null);
        const curSeats = VEH.pickup.m24seats || Object.keys(KP.seats);
        if (!curSeats.includes("hatch")) Object.defineProperty(VEH.pickup, "m24seats", { value: [...curSeats, "hatch"], enumerable: false, configurable: true });
      }
      const hatchOpen = (o, t) => {
        if (o.hatch != null) return clamp(kvP(o.hatch, t, 1), 0, 1);
        const S = o._stage;
        return S && S.list && S.list.some((A) => A.ride === o.id && A.seat === "hatch") ? 1 : 0;
      };
      KP.build = function (o) {
        const res = build0.call(this, o);
        const wantHatch = o.hatch != null || (o._stage && o._stage.list && o._stage.list.some((A) => A.ride === o.id && A.seat === "hatch"));
        if (!o.armored && !wantHatch && !o.flood) return res;
        const { parts, lines } = res, dk = "#272a2f", plate = "#3c4148";
        if (o.armored) {
          // heavy steel bull-bar ram bumper up front
          parts.push({ M: box(154, 168, 22, 42, -W2 - 3, W2 + 3, 3, 0), mat: { fill: dk, lw: 1.7 } });
          lines.push({ pts: [[[166, 42, -40], [166, 66, -40], [166, 66, 40], [166, 42, 40]], [[166, 54, -40], [166, 54, 40]]], st: { col: dk, w: 2.4, inkW: 1.2 } });
          // bolted steel flank armour panels over cab doors & pickup bed
          for (const s of [-1, 1]) {
            const z0 = s > 0 ? W2 - 0.5 : -W2 - 4.5, z1 = s > 0 ? W2 + 4.5 : -W2 + 0.5;
            parts.push({ M: box(-146, 68, 28, 70, z0, z1, 2, 2), mat: { fill: plate, lw: 1.6 }, dec: [{ p: [[-140, 48, s * (W2 + 4.8)], [62, 48, s * (W2 + 4.8)]], n: [0, 0, s], open: true, stroke: dk, sw: 1.2 }] });
          }
          // welded steel windscreen bars + bed rollbar
          lines.push({ pts: [[[68, 76, -34], [46, 108, -34]], [[68, 76, 0], [46, 108, 0]], [[68, 76, 34], [46, 108, 34]], [[-16, 72, -W2 + 6], [-16, 114, -W2 + 12], [-16, 114, W2 - 12], [-16, 72, W2 - 6]]], st: { col: dk, w: 2.1, inkW: 1.0 } });
        }
        if (wantHatch) {
          // circular steel roof-hatch ring + hinged lid (for Rafe's roof-hatch rifleman)
          parts.push({
            M: shift(cylY(22, RY - 1, RIM, 14), [RX, 0, 0]),
            mat: { fill: plate, lw: 1.5 },
            dec: [{ p: Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * Math.PI * 2; return [RX + 18 * Math.cos(a), RIM + 0.4, 18 * Math.sin(a)]; }), n: [0, 1, 0], fill: "#101215", stroke: INK, sw: 0.5 }],
          });
          parts.push({
            when: (o2, t) => hatchOpen(o2, t) > 0.02,
            M: shift(cylY(18, -1.5, 1.5, 12), [18, 0, 0]),
            T: (o2, t) => TT2(Tl([RX - 18, RIM + 1.5, 0]), Tpiv(RZl(hatchOpen(o2, t) * 102 * D2R), [0, 0, 0])),
            mat: { fill: plate, lw: 1.4 },
          });
        }
        if (o.flood || o.armored) {
          // twin roof floodlight pods at front brow of cab roof
          parts.push({
            M: box(28, 38, RY, RY + 7, -32, 32, 2, 2),
            mat: { fill: dk, lw: 1.3 },
            dec: [lampQ(38.3, RY + 1, RY + 6, -28, -14, 1, "head", 14), lampQ(38.3, RY + 1, RY + 6, 14, 28, 1, "head", 14)],
          });
        }
        const ex0 = res.extra;
        res.extra = (E, o2, t, P, D) => {
          if (ex0) ex0(E, o2, t, P, D);
          if (onRngP(o2.flood, t)) {
            for (const z of [-21, 21]) {
              const p = P.spt([40, RY + 3.5, z]);
              D.fx.push({ d: circD(p, 24 * P.s), fill: "#fffbe0", op: 0.34, stroke: "none", sw: 0 });
              D.fx.push({ d: circD(p, 10 * P.s), fill: "#ffffff", op: 0.78, stroke: "none", sw: 0 });
            }
          }
        };
        return res;
      };
      KP._e42Arm = true;
      // allow face turns for roof-hatch rifleman
      HOOKS.onJoints("e042b_pickup_hatch", (A, st, t, depth, J) => {
        if (!A || !st || A.seat !== "hatch" || typeof A.ride !== "string") return J;
        const S = CUR; if (!S) return J;
        const ob = (S.objs || []).find((x) => x.o && x.o.type === "vehicle" && x.o.id === A.ride && x.o.kind === "pickup");
        if (!ob) return J;
        const fs = (A.do || []).filter((q) => q.face !== undefined && q.t <= t);
        if (fs.length) st.face = fs[fs.length - 1].face;
        return J;
      });
    }

    // ================================================================ 2. OBJ `guardrail_ramp` (Day 51/55 4 m × 60 cm wide flush twin-beam steel ramp)
    if (!OBJ.guardrail_ramp) {
      const qD = (pts) => `M${pts.map((p) => `${f1(p[0])},${f1(p[1])}`).join(" L")} Z`;
      const segD = (a, b) => `M${f1(a[0])},${f1(a[1])} L${f1(b[0])},${f1(b[1])} `;
      OBJ.guardrail_ramp = {
        make(g, o) {
          const root = el("g", {}, g);
          const S = o._stage; if (S) { const ob = S.objs.find((x) => x.o === o); if (ob) ob.sortable = true; }
          const cribBack = el("path", { d: "M0,0", fill: "#3e444b", stroke: INK, "stroke-width": 1.8, "stroke-linejoin": "round", opacity: 0 }, root);
          const cribFront = el("path", { d: "M0,0", fill: "#525860", stroke: INK, "stroke-width": 2.0, "stroke-linejoin": "round", opacity: 0 }, root);
          const cribJoints = el("path", { d: "M0,0", fill: "none", stroke: "#262b30", "stroke-width": 1.4, "stroke-linecap": "round", opacity: 0 }, root);
          const flange = el("path", { d: "M0,0", fill: "#5c646e", stroke: INK, "stroke-width": 1.8, "stroke-linejoin": "round", opacity: 0 }, root);
          const plankFar = el("path", { d: "M0,0", fill: "#89939e", stroke: INK, "stroke-width": 1.9, "stroke-linejoin": "round", opacity: 0 }, root);
          const plankNear = el("path", { d: "M0,0", fill: "#9ea7b2", stroke: INK, "stroke-width": 2.0, "stroke-linejoin": "round", opacity: 0 }, root);
          const apron = el("path", { d: "M0,0", fill: "#b0b9c4", stroke: INK, "stroke-width": 1.6, "stroke-linejoin": "round", opacity: 0 }, root);
          const lipFace = el("path", { d: "M0,0", fill: "#464d56", stroke: INK, "stroke-width": 1.9, "stroke-linejoin": "round", opacity: 0 }, root);
          const corrug = el("path", { d: "M0,0", fill: "none", stroke: "#505862", "stroke-width": 1.45, "stroke-linecap": "round", opacity: 0 }, root);
          const corrugHi = el("path", { d: "M0,0", fill: "none", stroke: "#bcc5d0", "stroke-width": 1.0, "stroke-linecap": "round", opacity: 0 }, root);
          const seam = el("path", { d: "M0,0", fill: "none", stroke: INK, "stroke-width": 1.6, "stroke-linecap": "round", opacity: 0 }, root);
          const straps = el("path", { d: "M0,0", fill: "#69727d", stroke: INK, "stroke-width": 1.2, "stroke-linejoin": "round", opacity: 0 }, root);
          const bolts = el("g", {}, root);
          const boltEls = Array.from({ length: 8 }, () => el("circle", { cx: 0, cy: 0, r: 2.4, fill: "#262a30", stroke: INK, "stroke-width": 0.85, opacity: 0 }, bolts));
          return { root, cribBack, cribFront, cribJoints, flange, plankFar, plankNear, apron, lipFace, corrug, corrugHi, seam, straps, boltEls };
        },
        draw(E, o, t, on, S) {
          E.root.setAttribute("opacity", on ? 1 : 0);
          if (!on) return;
          const x = o.x ?? 1160, y = o.y ?? 720, f = o.face ?? 1;
          const sc = o.s || (S ? scaleAt(S.plate, y, x) : 1);
          const ppm = 55.6 * sc;
          const Lpx = (o.len ?? 4.0) * ppm, Hpx = (o.h ?? 0.55) * ppm, Wpx = (o.w ?? 0.6) * ppm;
          const inTake = !!(S && S.shot && (S.shot.take || (S.shot.stage && S.shot.stage.take)));
          const tb = Array.isArray(o.built) && inTake && (o.at || 0) > 0 && o.built.length && Array.isArray(o.built[0]) && o.built[0][0] < o.at ? t - o.at : t;
          const built = clamp(kvP(o.built, tb, 1), 0, 1);
          const p1 = clamp(built / 0.28, 0, 1);
          const pw = built >= 0.25 ? clamp((built - 0.25) / 0.27, 0, 1) : 0;
          const p2 = built >= 0.50 ? clamp((built - 0.50) / 0.26, 0, 1) : 0;
          const pb = built >= 0.75 ? clamp((built - 0.75) / 0.25, 0, 1) : 0;
          const sl = (1 - smooth(p2)) * 0.22; // slides second wide plank flush edge-to-edge (0 gap at p2 = 1)
          const view = o.view || "side";

          if (view === "side") {
            const x0 = Array.isArray(o.tail) && o.tail.length >= 2 ? +o.tail[0] || 0 : x - f * Lpx;
            const y0 = Array.isArray(o.tail) && o.tail.length >= 2 ? +o.tail[1] || 0 : y;
            const x1 = x, y1 = y - Hpx;
            const deckW = Math.max(16, o.w_px || Wpx * 0.68);
            const dxW = -f * deckW * 0.34, dyW = -deckW * 0.80;
            const hx = dxW * 0.5, hy = dyW * 0.5;
            const slx = dxW * sl, sly = dyW * sl;
            const ov = (1 - clamp(sl * 5, 0, 1)) * 0.045, ox = -dxW * ov, oy = -dyW * ov;
            const flH = Math.max(6, 9.5 * sc);
            const P = (u, v, sx = 0, sy = 0) => [lerp(x0, x1, u) + dxW * v + sx, lerp(y0, y1, u) + dyW * v + sy];

            // Solid cracked concrete wedge blocks & steel cribbing right up to the lip (no floating empty triangle)
            if (pw > 0.01) {
              const uA = 0.28, bx0 = lerp(x0, x1, uA), by0 = y0, ty0 = Math.min(y0, lerp(y0, y1, uA) + flH * 0.88);
              const bx1 = x1, by1 = y0, ty1 = y1 + flH * 0.88;
              const fx0 = bx0 + dxW * 0.94, fy0 = by0 + dyW * 0.94;
              const fx1 = bx1 + dxW * 0.94, fy1b = by1 + dyW * 0.94, fy1t = y1 + dyW * 0.94 + flH * 0.52;
              E.cribBack.setAttribute("d", qD([[bx0, by0], [fx0, fy0], [fx1, fy1b], [fx1, fy1t], [bx1, ty1]]));
              E.cribFront.setAttribute("d", qD([[bx0, by0], [bx1, by1], [bx1, ty1], [bx0, ty0]]));
              const uM1 = 0.56, uM2 = 0.80, xm1 = lerp(x0, x1, uM1), xm2 = lerp(x0, x1, uM2);
              const ym1 = Math.min(y0, lerp(y0, y1, uM1) + flH * 0.9), ym2 = Math.min(y0, lerp(y0, y1, uM2) + flH * 0.9);
              const yh = lerp(y0, ty1, 0.46);
              let jd = segD([xm1, y0], [xm1, ym1]) + segD([xm2, y0], [xm2, ym2]) + segD([xm1, yh], [bx1, yh]) + segD([bx1, yh], [fx1, yh + dyW * 0.94]);
              jd += segD([xm2, ym2 + 2.2 * sc], [bx1, ty1 + 2.2 * sc]); // dark steel shim under lip
              jd += `M${f1(lerp(xm1, xm2, 0.45))},${f1(y0)} L${f1(lerp(xm1, xm2, 0.55))},${f1(lerp(y0, ym2, 0.55))} L${f1(lerp(xm1, xm2, 0.48))},${f1(ym1)} `;
              jd += `M${f1(lerp(xm2, bx1, 0.55))},${f1(yh)} L${f1(lerp(xm2, bx1, 0.42))},${f1(lerp(yh, y0, 0.65))} `;
              E.cribJoints.setAttribute("d", jd);
              E.cribBack.setAttribute("opacity", f2(pw));
              E.cribFront.setAttribute("opacity", f2(pw));
              E.cribJoints.setAttribute("opacity", f2(pw * 0.85));
            } else {
              E.cribBack.setAttribute("opacity", 0); E.cribFront.setAttribute("opacity", 0); E.cribJoints.setAttribute("opacity", 0);
            }

            // Thick rolled steel side flange + front lip face
            const uF1 = 0.12, uF2 = 0.28;
            E.flange.setAttribute("d", qD([
              [x0, y0], [x1, y1], [x1, y1 + flH],
              [lerp(x0, x1, uF2), Math.min(y0, lerp(y0, y1, uF2) + flH)],
              [lerp(x0, x1, uF1), Math.min(y0, lerp(y0, y1, uF1) + flH * 0.72)],
            ]));
            E.flange.setAttribute("opacity", f2(p1));

            // Far & near wide corrugated steel planks bolted flush edge-to-edge (zero gap!)
            E.plankFar.setAttribute("fill", "#89939e");
            E.plankNear.setAttribute("fill", "#9ea7b2");
            if (p2 > 0.01) {
              E.plankFar.setAttribute("d", qD([[x0 + hx + ox + slx, y0 + hy + oy + sly], [x1 + hx + ox + slx, y1 + hy + oy + sly], [x1 + dxW + slx, y1 + dyW + sly], [x0 + dxW + slx, y0 + dyW + sly]]));
              E.plankFar.setAttribute("opacity", f2(p2));
            } else E.plankFar.setAttribute("opacity", 0);

            E.plankNear.setAttribute("d", qD([[x0, y0], [x1, y1], [x1 + hx, y1 + hy], [x0 + hx, y0 + hy]]));
            E.plankNear.setAttribute("opacity", f2(p1));

            const topFar = p2 > 0.05 ? [x1 + dxW + slx, y1 + dyW + sly] : [x1 + hx, y1 + hy];
            E.lipFace.setAttribute("d", qD([[x1, y1], topFar, [topFar[0], topFar[1] + flH * 0.78], [x1, y1 + flH]]));
            E.lipFace.setAttribute("opacity", f2(p1));

            // Bevelled steel entry apron flush on road at tail
            const aw = p2 > 0.05 ? [dxW + slx, dyW + sly] : [hx, hy];
            const ax0 = x0 - f * 4.5 * sc, ay0 = y0, ax1 = lerp(x0, x1, 0.075), ay1 = lerp(y0, y1, 0.075);
            E.apron.setAttribute("d", qD([[ax0, ay0], [ax1, ay1], [ax1 + aw[0], ay1 + aw[1]], [ax0 + aw[0], ay0 + aw[1]]]));
            E.apron.setAttribute("opacity", f2(p1));

            // Longitudinal W-beam corrugation grooves + ridge highlights along both wide planks
            let cd = segD(P(0.07, 0.17), P(0.98, 0.17)) + segD(P(0.07, 0.34), P(0.98, 0.34));
            let hd = segD(P(0.08, 0.255), P(0.97, 0.255));
            if (p2 > 0.15) {
              cd += segD(P(0.07, 0.66, slx, sly), P(0.98, 0.66, slx, sly)) + segD(P(0.07, 0.83, slx, sly), P(0.98, 0.83, slx, sly));
              hd += segD(P(0.08, 0.745, slx, sly), P(0.97, 0.745, slx, sly));
            }
            E.corrug.setAttribute("d", cd); E.corrug.setAttribute("opacity", f2(p1 * 0.9));
            E.corrugHi.setAttribute("d", hd); E.corrugHi.setAttribute("opacity", f2(p1 * 0.65));

            // Tight flush center butt-seam
            E.seam.setAttribute("d", segD([x0 + hx, y0 + hy], [x1 + hx, y1 + hy]));
            E.seam.setAttribute("opacity", f2(p2));

            // 4 transverse steel splice straps & 8 anchor bolts
            const rows = [0.18, 0.41, 0.64, 0.87];
            if (pb > 0.01) {
              let sd = "";
              for (const u of rows) sd += qD([P(u - 0.013, 0.26), P(u + 0.013, 0.26), P(u + 0.013, 0.74), P(u - 0.013, 0.74)]) + " ";
              E.straps.setAttribute("d", sd);
              E.straps.setAttribute("opacity", f2(pb * 0.92));
            } else E.straps.setAttribute("opacity", 0);

            const br = clamp(2.2 * sc, 1.7, 3.5);
            E.boltEls.forEach((b, i) => {
              const u = rows[i >> 1], v = i & 1 ? 0.64 : 0.36;
              const bp = P(u, v, i & 1 ? slx : 0, i & 1 ? sly : 0);
              b.setAttribute("cx", f1(bp[0])); b.setAttribute("cy", f1(bp[1])); b.setAttribute("r", f1(br));
              b.setAttribute("opacity", f2(pb));
            });
          } else if (view === "deck_fwd") {
            const L1 = [x, y - Hpx];
            const L0 = Array.isArray(o.tail) && o.tail.length >= 2 ? [+o.tail[0] || 0, +o.tail[1] || 0] : [x - f * Lpx * 0.92, y + Hpx * 0.42];
            const w0 = o.tail_w ?? Math.max(54, Wpx * 1.45), w1 = o.w_px ?? Math.max(40, Wpx * 1.08);
            const dx = L1[0] - L0[0], dy = L1[1] - L0[1], len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len;
            let rx = -uy, ry = ux * 0.62;
            if (Math.abs(uy) > 0.55) { if (rx < 0) { rx = -rx; ry = -ry; } } else if (ry < 0) { rx = -rx; ry = -ry; }
            const rl = Math.hypot(rx, ry) || 1, tx = rx / rl, ty = ry / rl;
            const P = (u, s, ds = 0) => {
              const cx = lerp(L0[0], L1[0], u), cy = lerp(L0[1], L1[1], u), w = lerp(w0, w1, u);
              return [cx + tx * w * (s + ds), cy + ty * w * (s + ds)];
            };
            const flH = Math.max(5, 8.5 * sc), dsF = -sl * 0.6, ovS = (1 - clamp(sl * 5, 0, 1)) * 0.022;

            // Concrete wedge cribbing tucked solidly beneath raised [x, y - Hpx] lip down to [x, y]
            if (pw > 0.01) {
              const pA = P(0.42, 0.48), pB = P(1, 0.48), pC = P(1, -0.48);
              const roadB = [pB[0], pB[1] + Hpx], roadC = [pC[0], pC[1] + Hpx], roadA = [pA[0], Math.max(pA[1] + flH * 0.75, lerp(L0[1] + ty * w0 * 0.48, roadB[1], 0.42))];
              E.cribBack.setAttribute("d", qD([[pC[0], pC[1] + flH * 0.8], [pB[0], pB[1] + flH * 0.8], roadB, roadC]));
              E.cribFront.setAttribute("d", qD([[pA[0], pA[1] + flH * 0.72], [pB[0], pB[1] + flH * 0.85], roadB, roadA]));
              const mMidA = [lerp(pA[0], pB[0], 0.52), lerp(pA[1] + flH * 0.78, pB[1] + flH * 0.85, 0.52)];
              const mMidB = [mMidA[0], lerp(roadA[1], roadB[1], 0.52)];
              let jd = segD(mMidA, mMidB) + segD([lerp(pA[0], pB[0], 0.35), lerp(pA[1] + flH, roadB[1], 0.52)], [pB[0], lerp(pB[1] + flH, roadB[1], 0.52)]);
              jd += segD([pC[0], pC[1] + flH * 1.12], [pB[0], pB[1] + flH * 1.12]);
              E.cribJoints.setAttribute("d", jd);
              E.cribBack.setAttribute("opacity", f2(pw)); E.cribFront.setAttribute("opacity", f2(pw)); E.cribJoints.setAttribute("opacity", f2(pw * 0.85));
            } else {
              E.cribBack.setAttribute("opacity", 0); E.cribFront.setAttribute("opacity", 0); E.cribJoints.setAttribute("opacity", 0);
            }

            // Steel side-wall thickness along right/near outer edge + lip thickness
            const sN0 = P(0.06, 0.5), sN1 = P(1, 0.5), sN2 = P(0.20, 0.5);
            E.flange.setAttribute("d", qD([sN0, sN1, [sN1[0], sN1[1] + flH], [sN2[0], sN2[1] + flH * 0.65]]));
            E.flange.setAttribute("opacity", f2(p1));

            // Left/far wide plank (#8b95a0) & right/near wide plank (#9da6b0) meeting flush along center butt-seam
            E.plankFar.setAttribute("fill", "#8b95a0");
            E.plankNear.setAttribute("fill", "#9da6b0");
            if (p2 > 0.01) {
              E.plankFar.setAttribute("d", qD([P(0, -0.5, dsF), P(1, -0.5, dsF), P(1, ovS, dsF), P(0, ovS, dsF)]));
              E.plankFar.setAttribute("opacity", f2(p2));
            } else E.plankFar.setAttribute("opacity", 0);
            E.plankNear.setAttribute("d", qD([P(0, 0), P(1, 0), P(1, 0.5), P(0, 0.5)]));
            E.plankNear.setAttribute("opacity", f2(p1));

            const lL = p2 > 0.05 ? P(1, -0.5, dsF) : P(1, 0), lR = P(1, 0.5);
            E.lipFace.setAttribute("d", qD([lL, lR, [lR[0], lR[1] + flH * 0.85], [lL[0], lL[1] + flH * 0.85]]));
            E.lipFace.setAttribute("opacity", f2(p1));

            // Bevelled entry lip plate at tail
            const sMin = p2 > 0.05 ? -0.5 + dsF : 0;
            E.apron.setAttribute("d", qD([P(0, sMin), P(0.075, sMin), P(0.075, 0.5), P(0, 0.5)]));
            E.apron.setAttribute("opacity", f2(p1));

            // Longitudinal W-corrugation ribs on both planks
            let cd = segD(P(0.07, 0.16), P(0.98, 0.16)) + segD(P(0.07, 0.34), P(0.98, 0.34));
            let hd = segD(P(0.08, 0.25), P(0.97, 0.25));
            if (p2 > 0.15) {
              cd += segD(P(0.07, -0.16, dsF), P(0.98, -0.16, dsF)) + segD(P(0.07, -0.34, dsF), P(0.98, -0.34, dsF));
              hd += segD(P(0.08, -0.25, dsF), P(0.97, -0.25, dsF));
            }
            E.corrug.setAttribute("d", cd); E.corrug.setAttribute("opacity", f2(p1 * 0.9));
            E.corrugHi.setAttribute("d", hd); E.corrugHi.setAttribute("opacity", f2(p1 * 0.65));

            E.seam.setAttribute("d", segD(P(0, 0), P(1, 0)));
            E.seam.setAttribute("opacity", f2(p2));

            // 4 cross splice straps & 4 × 2 = 8 visible steel bolts
            const rows = [0.16, 0.39, 0.63, 0.86];
            if (pb > 0.01) {
              let sd = "";
              for (const u of rows) sd += qD([P(u - 0.014, -0.22), P(u + 0.014, -0.22), P(u + 0.014, 0.22), P(u - 0.014, 0.22)]) + " ";
              E.straps.setAttribute("d", sd);
              E.straps.setAttribute("opacity", f2(pb * 0.92));
            } else E.straps.setAttribute("opacity", 0);

            E.boltEls.forEach((b, i) => {
              const u = rows[i >> 1], s = i & 1 ? 0.15 : -0.15;
              const bp = P(u, s, i & 1 ? 0 : dsF);
              b.setAttribute("cx", f1(bp[0])); b.setAttribute("cy", f1(bp[1]));
              b.setAttribute("r", f1(clamp(lerp(2.9, 2.2, u) * sc, 1.8, 3.8)));
              b.setAttribute("opacity", f2(pb));
            });
          } else {
            // view === "deck_rev": reverse on-deck perspective looking back across chasm at oncoming ramp lip
            const L1 = [x, y - Hpx];
            const L0 = Array.isArray(o.tail) && o.tail.length >= 2 ? [+o.tail[0] || 0, +o.tail[1] || 0] : [x + (o.face != null ? o.face : 1) * 38 * sc, y - Hpx - 26 * sc];
            const w1 = o.w_px ?? Math.max(44, Wpx * 1.18), w0 = o.tail_w ?? Math.max(30, w1 * 0.72);
            const dxR = L0[0] - L1[0], dyR = L0[1] - L1[1];
            const ryR = clamp((-dxR / Math.max(40, Math.abs(dyR) + 36)) * 0.18, -0.28, 0.28), rlR = Math.hypot(1, ryR) || 1;
            const tx = 1 / rlR, ty = ryR / rlR;
            const P = (u, s, ds = 0) => {
              const cx = lerp(L0[0], L1[0], u), cy = lerp(L0[1], L1[1], u), w = lerp(w0, w1, u);
              return [cx + tx * w * (s + ds), cy + ty * w * (s + ds)];
            };
            const flH = Math.max(7, 10.5 * sc), dsF = -sl * 0.6, ovS = (1 - clamp(sl * 5, 0, 1)) * 0.022;
            const sdSide = dxR >= 0 ? 0.48 : -0.48;

            // Heavy concrete wedge cribbing under raised steel lip [x, y - Hpx] down to concrete edge [x, y]
            if (pw > 0.01) {
              const cbL = [x - tx * w1 * 0.48, y - ty * w1 * 0.48], cbR = [x + tx * w1 * 0.48, y + ty * w1 * 0.48];
              const ctL = [P(1, -0.48)[0], P(1, -0.48)[1] + flH * 0.88], ctR = [P(1, 0.48)[0], P(1, 0.48)[1] + flH * 0.88];
              const pFarT = [P(0.36, sdSide)[0], P(0.36, sdSide)[1] + flH * 0.65];
              const pFarB = [pFarT[0], pFarT[1] + Math.max(4, Hpx * 0.42)];
              const cNearB = dxR >= 0 ? cbR : cbL, cNearT = dxR >= 0 ? ctR : ctL;
              E.cribBack.setAttribute("d", qD([cNearB, pFarB, pFarT, cNearT]));
              E.cribFront.setAttribute("d", qD([cbL, cbR, ctR, ctL]));
              const mL = [lerp(cbL[0], ctL[0], 0.48), lerp(cbL[1], ctL[1], 0.48)], mR = [lerp(cbR[0], ctR[0], 0.48), lerp(cbR[1], ctR[1], 0.48)];
              let jd = segD(mL, mR) + segD([(cbL[0] + cbR[0]) * 0.5, (cbL[1] + cbR[1]) * 0.5], [(ctL[0] + ctR[0]) * 0.5, (ctL[1] + ctR[1]) * 0.5]);
              jd += segD([ctL[0], ctL[1] + 2 * sc], [ctR[0], ctR[1] + 2 * sc]);
              E.cribJoints.setAttribute("d", jd);
              E.cribBack.setAttribute("opacity", f2(pw)); E.cribFront.setAttribute("opacity", f2(pw)); E.cribJoints.setAttribute("opacity", f2(pw * 0.88));
            } else {
              E.cribBack.setAttribute("opacity", 0); E.cribFront.setAttribute("opacity", 0); E.cribJoints.setAttribute("opacity", 0);
            }

            // Receding steel side flange
            const sEdge = dxR >= 0 ? 0.5 : -0.5, f0 = P(0.08, sEdge), f1p = P(1, sEdge);
            E.flange.setAttribute("d", qD([f0, f1p, [f1p[0], f1p[1] + flH], [f0[0], f0[1] + flH * 0.55]]));
            E.flange.setAttribute("opacity", f2(p1));

            // Two wide flush-bolted corrugated steel planks receding up the approach lane
            E.plankFar.setAttribute("fill", "#8b95a0");
            E.plankNear.setAttribute("fill", "#9ea7b2");
            if (p2 > 0.01) {
              E.plankFar.setAttribute("d", qD([P(0, -0.5, dsF), P(1, -0.5, dsF), P(1, ovS, dsF), P(0, ovS, dsF)]));
              E.plankFar.setAttribute("opacity", f2(p2));
            } else E.plankFar.setAttribute("opacity", 0);
            E.plankNear.setAttribute("d", qD([P(0, 0), P(1, 0), P(1, 0.5), P(0, 0.5)]));
            E.plankNear.setAttribute("opacity", f2(p1));

            // Bevelled tail apron at far end L0
            const sMin = p2 > 0.05 ? -0.5 + dsF : 0;
            E.apron.setAttribute("d", qD([P(0, sMin), P(0.10, sMin), P(0.10, 0.5), P(0, 0.5)]));
            E.apron.setAttribute("opacity", f2(p1));

            // Longitudinal W-beam corrugation grooves + highlights
            let cd = segD(P(0.08, 0.16), P(0.98, 0.16)) + segD(P(0.08, 0.33), P(0.98, 0.33));
            let hd = segD(P(0.09, 0.245), P(0.97, 0.245));
            if (p2 > 0.15) {
              cd += segD(P(0.08, -0.16, dsF), P(0.98, -0.16, dsF)) + segD(P(0.08, -0.33, dsF), P(0.98, -0.33, dsF));
              hd += segD(P(0.09, -0.245, dsF), P(0.97, -0.245, dsF));
            }
            E.corrug.setAttribute("d", cd); E.corrug.setAttribute("opacity", f2(p1 * 0.92));
            E.corrugHi.setAttribute("d", hd); E.corrugHi.setAttribute("opacity", f2(p1 * 0.68));

            E.seam.setAttribute("d", segD(P(0, 0), P(1, 0)));
            E.seam.setAttribute("opacity", f2(p2));

            // Thick steel front lip face directly facing camera across the chasm
            const lL = p2 > 0.05 ? P(1, -0.5, dsF) : P(1, 0), lR = P(1, 0.5);
            E.lipFace.setAttribute("d", qD([lL, lR, [lR[0], lR[1] + flH], [lL[0], lL[1] + flH]]));
            E.lipFace.setAttribute("opacity", f2(p1));

            // 4 cross splice straps & 8 clearly readable steel bolts (zoom 1.0–1.4)
            const rows = [0.18, 0.42, 0.66, 0.88];
            if (pb > 0.01) {
              let sd = "";
              for (const u of rows) sd += qD([P(u - 0.018, -0.22), P(u + 0.018, -0.22), P(u + 0.018, 0.22), P(u - 0.018, 0.22)]) + " ";
              E.straps.setAttribute("d", sd);
              E.straps.setAttribute("opacity", f2(pb * 0.92));
            } else E.straps.setAttribute("opacity", 0);

            E.boltEls.forEach((b, i) => {
              const u = rows[i >> 1], s = i & 1 ? 0.16 : -0.16;
              const bp = P(u, s, i & 1 ? 0 : dsF);
              b.setAttribute("cx", f1(bp[0])); b.setAttribute("cy", f1(bp[1]));
              b.setAttribute("r", f1(clamp(lerp(2.0, 2.7, u) * sc, 1.9, 3.8)));
              b.setAttribute("opacity", f2(pb));
            });
          }
          hidP(o, "_z", o.z ?? (y + 2));
        },
      };
    }

    // ================================================================ 3. 3-D VEHICLE `plunge_off`, `chasm_x` / `no_ground` + OCEAN SPLASHES
    const applyNoGround42 = (o, t, P) => {
      if (!o || !P || P._noGround) return P;
      let ng = o.no_ground != null && onRngP(o.no_ground, t);
      if (!ng && Array.isArray(o.chasm_x) && o.chasm_x.length >= 2) {
        const xMin = Math.min(o.chasm_x[0], o.chasm_x[1]), xMax = Math.max(o.chasm_x[0], o.chasm_x[1]);
        const vx = P.ground && Number.isFinite(P.ground[0]) ? P.ground[0] : P.px ? P.px[0] : o.x;
        if (Number.isFinite(vx) && vx >= xMin && vx <= xMax) ng = true;
      }
      if (ng) { P._noGround = true; if (P.skid) P.skid = 0; }
      return P;
    };
    if (V24 && V24.pose && !V24._e42ChasmPose) {
      const pose0 = V24.pose;
      V24.pose = (o, t) => applyNoGround42(o, t, pose0(o, t));
      hidP(V24, "_e42ChasmPose", true);
    }
    if (OBJ.vehicle && !OBJ.vehicle._e42PlungeClip) {
      const mkV0 = OBJ.vehicle.make, drV0 = OBJ.vehicle.draw;
      OBJ.vehicle.make = (g, o, id) => {
        // auto-apply SVG waterline clipPath so a plunging vehicle sinks cleanly behind water_y
        if (o && o.plunge_off && o.plunge_off.water_y != null && o.water == null) hidP(o, "water", o.plunge_off.water_y);
        const E = mkV0(g, o, id);
        // keep convex headlamp lens + halo visible across x = 960 during side-profile chasm jumps
        if (E && E.m && E.m.parts && o && (o.chasm_x || o.no_ground != null)) {
          for (const pt of E.m.parts) if (Array.isArray(pt.dec)) for (const dc of pt.dec) if (dc && dc.role === "head" && (dc.vmin == null || dc.vmin > -0.45)) dc.vmin = -0.45;
        }
        return E;
      };
      OBJ.vehicle.draw = (E, o, t, on, S) => {
        if (E && E.v24 && on && o && (o.chasm_x || o.no_ground != null) && V24 && V24.pose) V24.pose(o, t);
        return drV0(E, o, t, on, S);
      };
      OBJ.vehicle._e42PlungeClip = true;
    }
    if (V24) {
      V24.plungeDyn = function (o, t, P, K) {
        const pl = o.plunge_off;
        if (!pl || t < (pl.at ?? 0)) return;
        const tau = t - (pl.at ?? 0), tripT = pl.wheel_trip ? (pl.trip_dur ?? 0.24) : 0;
        const dir = P.face || (o.face ?? 1), s = Math.max(0.05, P.s || 1);
        if (pl.wheel_trip && tau < tripT) {
          // one front wheel catches the 60 cm narrow ramp → twists sharply up & sideways before leaving the lip!
          const u = tau / tripT, e = u * u;
          P.c[1] += (pl.trip_lift ?? 26) * e * P.kS;
          P.roll += (pl.trip_roll ?? 36) * e;
          P.pitch += (pl.trip_pitch ?? 14) * e;
          P.psi += (pl.trip_yaw ?? 18) * e;
          return;
        }
        P._noGround = true; // airborne/plunging off the bridge lip: suppress deck shadow & road beam
        const ft = Math.max(0, tau - tripT);
        const vx = (pl.vx ?? (pl.reverse_shove ? 110 : 190)) * dir;
        const vy0 = pl.vy0 ?? (pl.wheel_trip ? 65 : 18);
        const g = pl.g ?? 640; // rig units / s^2 downward
        const dx = vx * ft, dy = (pl.wheel_trip ? (pl.trip_lift ?? 26) : 0) + vy0 * ft - 0.5 * g * ft * ft;
        P.c[0] += dx * P.kS;
        P.c[1] += dy * P.kS;
        const w = clamp(ft / (pl.dur ?? 1.4), 0, 1);
        const r0 = pl.wheel_trip ? (pl.trip_roll ?? 36) : 0;
        const p0 = pl.wheel_trip ? (pl.trip_pitch ?? 14) : 0;
        const y0 = pl.wheel_trip ? (pl.trip_yaw ?? 18) : 0;
        P.roll += r0 + ((pl.roll ?? (pl.reverse_shove ? -115 : 165)) - r0) * w;
        P.pitch += p0 + ((pl.pitch ?? -68) - p0) * w;
        P.psi += y0 + ((pl.yaw ?? 44) - y0) * w;
        // compute approximate splash time when screen y reaches water_y
        if (pl.water_y != null && pl._splashT == null) {
          const sp = V24.kit.PJ(P.C, P.c);
          if (sp[1] >= pl.water_y) { hidP(pl, "_splashT", t); hidP(pl, "_splashX", sp[0]); }
        }
        void K; void s;
      };
    }

    // ---- Shared ocean splash & foam overlay (used by both vehicle `plunge_off` and crowd `pour_off`)
    if (!OBJ.__plunge42_fx) {
      Object.defineProperty(OBJ, "__plunge42_fx", {
        enumerable: false,
        value: {
          make(g, o) {
            const S = o._stage; if (S && S.front && g.parentNode !== S.front) S.front.appendChild(g);
            const root = el("g", {}, g);
            const pool = Array.from({ length: 36 }, () => ({
              crown: el("path", { fill: "#edf6fa", stroke: "#8ab3c7", "stroke-width": 1.6, "stroke-linejoin": "round", opacity: 0 }, root),
              ring: el("ellipse", { fill: "none", stroke: "#eef8fc", "stroke-width": 2.4, opacity: 0 }, root),
              drops: el("path", { fill: "none", stroke: "#ffffff", "stroke-linecap": "round", opacity: 0 }, root),
            }));
            return { root, pool };
          },
          draw(E, o, t, on) {
            E.root.setAttribute("opacity", on ? 1 : 0);
            if (!on) return;
            const evs = o._splashes || [];
            let pi = 0;
            for (const sp of evs) {
              if (pi >= E.pool.length) break;
              const a = t - sp.t, dur = sp.big ? 1.45 : 0.72;
              if (a < 0 || a > dur) continue;
              const u = a / dur, sz = sp.sz ?? (sp.big ? 3.2 : 1.0), x = sp.x, y = sp.y;
              const elp = E.pool[pi++];
              // spiky multi-peak water splash crown rising & falling
              const h = (sp.big ? 115 : 46) * sz * Math.sin(Math.min(1, u * 1.45) * Math.PI);
              const w = (sp.big ? 68 : 26) * sz * (0.45 + 0.75 * u);
              if (h > 1.5) {
                elp.crown.setAttribute("d", `M${f1(x - w)},${f1(y)} Q${f1(x - w * 0.72)},${f1(y - h * 0.75)} ${f1(x - w * 0.55)},${f1(y - h * 0.88)} L${f1(x - w * 0.25)},${f1(y - h * 0.35)} L${f1(x)},${f1(y - h)} L${f1(x + w * 0.25)},${f1(y - h * 0.35)} L${f1(x + w * 0.55)},${f1(y - h * 0.88)} Q${f1(x + w * 0.72)},${f1(y - h * 0.75)} ${f1(x + w)},${f1(y)} Z`);
                elp.crown.setAttribute("opacity", f2(0.88 * (1 - u * 0.85)));
              } else elp.crown.setAttribute("opacity", 0);
              // expanding white sea-foam ripple ring
              const rx = (sp.big ? 38 + 150 * u : 14 + 58 * u) * sz, ry = rx * 0.24;
              elp.ring.setAttribute("cx", f1(x)); elp.ring.setAttribute("cy", f1(y + 4)); elp.ring.setAttribute("rx", f1(rx)); elp.ring.setAttribute("ry", f1(ry));
              elp.ring.setAttribute("stroke-width", f1(Math.max(1.2, (sp.big ? 4.2 : 2.2) * (1 - u))));
              elp.ring.setAttribute("opacity", f2(0.85 * (1 - u)));
              // spray droplets arcing outward
              let dd = "";
              for (let k = -2; k <= 2; k++) {
                const dx = k * w * 0.42 * (0.6 + u), dy = -h * (0.65 + 0.25 * Math.abs(k % 2)) + 30 * u * u * sz;
                dd += `M${f1(x + dx)},${f1(y + dy)} L${f1(x + dx + k * 4)},${f1(y + dy - 5)} `;
              }
              elp.drops.setAttribute("d", dd);
              elp.drops.setAttribute("stroke-width", f1(Math.max(1.4, 2.8 * sz * (1 - u * 0.5))));
              elp.drops.setAttribute("opacity", f2(0.8 * (1 - u)));
            }
            for (let i = pi; i < E.pool.length; i++) {
              E.pool[i].crown.setAttribute("opacity", 0);
              E.pool[i].ring.setAttribute("opacity", 0);
              E.pool[i].drops.setAttribute("opacity", 0);
            }
          },
        },
      });
    }

    // ================================================================ 4. CROWD `pour_off` (600-dead waterfall cascading off broken bridge lip!)
    const mapJP = (J, f) => { const o = { ...J }; for (const k of ["hip", "neck", "sh"]) if (J[k]) o[k] = f(J[k]); for (const k of ["knee", "foot", "toe", "elbow", "hand"]) if (J[k]) o[k] = J[k].map(f); if (J.head) o.head = { ...J.head, c: f(J.head.c) }; return o; };
    const rotJP = (J, deg, c) => { const a = deg * D2R, ca = Math.cos(a), sa = Math.sin(a); const o = mapJP(J, (p) => { const x = p[0] - c[0], y = p[1] - c[1]; return [c[0] + x * ca - y * sa, c[1] + x * sa + y * ca]; }); o.head = { ...J.head, ang: (J.head.ang || 0) + deg }; return o; };
    const airFlail = (v, u) => joints({
      lean: -26 - 24 * Math.sin(u * 9 + v * 6), ht: -18, air: true,
      legs: [{ a: -30 - 34 * Math.sin(u * 12 + v * 4), k: 34 }, { a: 28 + 30 * Math.cos(u * 11 + v * 5), k: 42 }],
      arms: [{ a: 146 + 22 * Math.sin(u * 14 + v * 3), e: 18 }, { a: 94 + 38 * Math.cos(u * 13 + v * 7), e: 26 }],
    });

    function postBridge(S) {
      const splashes = [], evOut = [];
      const dur = Math.max(0.5, S.shotDur || 8);
      // 1) Pre-compute vehicle plunge_off splash events + submerge fade
      for (const ob of S.objs || []) {
        const o = ob.o; if (!o || o.type !== "vehicle" || !o.plunge_off || !V24 || !V24.pose) continue;
        const pl = o.plunge_off, wy = pl.water_y ?? 980, t0 = pl.at ?? 0;
        let tHit = null, xHit = o.x ?? 960;
        for (let t = t0; t <= dur + 1.5; t += 1 / 30) {
          const P = V24.pose(o, t), sp = V24.kit.PJ(P.C, P.c);
          if (sp[1] >= wy) { tHit = t; xHit = sp[0]; break; }
        }
        if (pl.wheel_trip) evOut.push({ T: t0, g: "cp-scrape-metal", vol: 0.9, why: "pickup wheel catches narrow ramp", x: o.x ?? 960 });
        if (tHit != null) {
          hidP(pl, "_splashT", tHit); hidP(pl, "_splashX", xHit);
          if (pl.splash !== false) splashes.push({ t: tHit, x: xHit, y: wy, big: true, sz: pl.splash_size ?? 3.4 });
          evOut.push({ T: tHit, g: "splash-body", vol: 1.0, why: "armored pickup plunges into sea", x: xHit });
          // hide vehicle cleanly once sunk below water_y
          const d0 = ob.E && ob.E.v24 ? null : null; void d0;
          if (ob.g) {
            const origOn = o.until;
            if (origOn == null) o.until = +(tHit + 0.22).toFixed(3);
          }
        }
      }
      // 2) Crowd `pour_off` waterfall physics
      for (let ci = 0; ci < (S.crowds || []).length; ci++) {
        const cw = S.crowds[ci], C = cw.C, PO = C && C.pour_off;
        if (!PO || PO.lip_x == null) continue;
        const dir = PO.dir ?? 1, lipX = PO.lip_x, wy = PO.water_y ?? 980, g = PO.g ?? 980, frac = clamp(PO.frac ?? 1, 0, 1);
        const overOb = PO.over_vehicle ? (S.objs || []).find((x) => x.o && x.o.id === PO.over_vehicle) : null;
        const kills = (C._kills && C._kills.slice()) || new Array(cw.m.length).fill(null);
        const falls = new Array(cw.m.length).fill(null);
        cw.m.forEach((m, mi) => {
          const key = `po42_${C.seed ?? ci}_${mi}`;
          if (frP(key + "|fr") > frac) return;
          const jx = (frP(key + "|jx") - 0.5) * (PO.spread_x ?? 42);
          const myLip = lipX + jx;
          // scan crowd member path to find exact frame it reaches the broken bridge edge
          let tEdge = null, xEdge = myLip, yEdge = 700, msEdge = 1;
          for (let t = 0; t <= dur + 1e-6; t += 1 / 30) {
            const tz = crowdClock(C, t), q = crowdState(C, m, tz);
            if (!q || !Number.isFinite(q.x)) continue;
            if (dir * (q.x - myLip) >= 0) {
              tEdge = t; xEdge = q.x; yEdge = q.y;
              msEdge = scaleAt(S.plate, q.y, q.x, C.ground) * (C.scale || 1);
              break;
            }
          }
          if (tEdge == null) return;
          const vx = (PO.vx ?? 155) * (0.72 + 0.62 * frP(key + "|vx"));
          const vy0 = -(28 + 52 * frP(key + "|vy")) * msEdge;
          const dyTot = Math.max(40, wy - yEdge);
          // solve yEdge + vy0*tau + 0.5*g*tau^2 = wy
          const tFall = (-vy0 + Math.sqrt(Math.max(0, vy0 * vy0 + 2 * g * dyTot))) / g;
          const xSplash = xEdge + dir * vx * tFall;
          const spin = (frP(key + "|sp") < 0.5 ? 1 : -1) * (220 + 240 * frP(key + "|sr"));
          falls[mi] = { tEdge, tzEdge: crowdClock(C, tEdge), xEdge, yEdge, vx, vy0, g, tFall, xSplash, wy, dir, spin, v: frP(key + "|fv"), style: mi % 3 === 0 ? "thrown" : mi % 3 === 1 ? "fold" : "spin", msEdge };
          kills[mi] = { t: crowdClock(C, tEdge + tFall), style: falls[mi].style, fx: true, dur: tFall, _pour42: true };
          if (PO.splash !== false) splashes.push({ t: tEdge + tFall, x: xSplash, y: wy, big: false, sz: clamp(msEdge * 1.15, 0.55, 1.35) });
          evOut.push({ T: tEdge + tFall, g: "splash-small", vol: 0.65, why: "dead plunges into ocean", x: xSplash });
        });
        hidP(C, "_kills", kills); hidP(C, "_po42F", falls); // H2-E043 pass A: pour_off `door` reads each member's edge time
        const prevHook = C._e25;
        hidP(C, "_e25", (C2, m, mi, tz, plate, z) => {
          const fl = falls[mi];
          if (fl && tz >= fl.tzEdge) {
            const tau = tz - fl.tzEdge;
            if (tau > fl.tFall + 0.05) {
              m.cy = -9999;
              draw(m.F, { x: fl.xSplash, y: fl.wy + 200, s: fl.msEdge, face: fl.dir, joints: joints(POSE.lie_back()), expr: z ? "zombie" : "worried", exprOver: { eyes: "closed", mouth: "none", noBlink: true }, t: tau, noShadow: true, alpha: 0 });
              return true;
            }
            const x = fl.xEdge + fl.dir * fl.vx * tau;
            const y = fl.yEdge + fl.vy0 * tau + 0.5 * fl.g * tau * tau;
            const u = clamp(tau / fl.tFall, 0, 1);
            const J = rotJP(airFlail(fl.v, u), fl.spin * u, [0, -48]);
            m.cy = fl.yEdge + 40;
            draw(m.F, { x, y, s: fl.msEdge, face: fl.dir, joints: J, expr: z ? "zombie" : "worried", t: tau, noShadow: true, alpha: 1 });
            return true;
          }
          // optional hood-vault boost when surging over the reversing pickup before reaching lip_x
          if (overOb && overOb.o && V24 && V24.pose) {
            const q = crowdState(C2, m, tz);
            if (q && Number.isFinite(q.x)) {
              const vp = V24.pose(overOb.o, tz);
              if (vp) {
                const vc = V24.kit.PJ(vp.C, vp.c), halfL = 135 * vp.s;
                if (Math.abs(q.x - vc[0]) < halfL && Math.abs(q.y - vc[1]) < 46 * vp.s) {
                  const hump = Math.cos(((q.x - vc[0]) / halfL) * Math.PI * 0.5) * 68 * vp.s;
                  const ms = scaleAt(plate, q.y, q.x, C2.ground) * (C2.scale || 1);
                  m.cy = vc[1] + 10;
                  draw(m.F, { x: q.x, y: q.y - hump, s: ms, face: dir, joints: joints(CYCLE.run((tz * 3 + mi * 0.3) % 1)), expr: z ? "zombie" : "worried", t: tz, noShadow: true, alpha: 1 });
                  return true;
                }
              }
            }
          }
          return prevHook ? prevHook(C2, m, mi, tz, plate, z) : null;
        });
      }
      if (splashes.length) {
        splashes.sort((a, b) => a.t - b.t);
        const fxO = { type: "__plunge42_fx" }; hidP(fxO, "_splashes", splashes); fxO._stage = S;
        const g = el("g", {}, S.front);
        S.objs.push({ o: fxO, g, E: OBJ.__plunge42_fx.make(g, fxO), sortable: false });
      }
      hidP(S, "_e42BridgeEv", evOut);
    }

    HOOKS.onMount("e042b_bridge", { post: (S) => { try { postBridge(S); } catch (e) { /* keep shot safe */ } } });
    // hide any rider inside/on a plunging vehicle once it sinks beneath water_y
    HOOKS.onFrame("e042b_bridge_submerge", (S, t) => {
      if (!S || !S.list || !S.objs) return;
      for (const A of S.list) {
        if (!A || typeof A.ride !== "string" || !A.F || !A.F.g) continue;
        const ob = S.objs.find((x) => x.o && x.o.type === "vehicle" && x.o.id === A.ride && x.o.plunge_off);
        if (!ob) continue;
        const pl = ob.o.plunge_off;
        if (pl._splashT != null && t > pl._splashT + 0.08) A.F.g.setAttribute("opacity", "0");
      }
    });

    function events42B2(S) {
      const out = [];
      if (!S) return out;
      let lastPlunge = -9;
      for (const e of (S._e42BridgeEv || []).slice().sort((a, b) => a.T - b.T)) {
        if (e.g === "splash-small") {
          if (e.T - lastPlunge < 0.26) continue;
          lastPlunge = e.T;
        }
        out.push({ T: e.T, g: e.g, vol: e.vol, why: e.why, key: `br_${e.g}_${e.T.toFixed(2)}`, x: e.x });
      }
      return out;
    }
    window.H2Stage = window.H2Stage || {};
    window.H2Stage.E042B = window.H2Stage.E042B || { _ev: [] };
    window.H2Stage.E042B._ev.push(events42B2);
    window.H2Stage.E042B.events = (S) => (window.H2Stage.E042B._ev || []).flatMap((fn) => { try { return fn(S) || []; } catch (e) { return []; } });
  }
  // ---- H2-E042 engine pass B · 2. Bay Bridge Plunge END
