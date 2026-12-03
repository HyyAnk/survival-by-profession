  // ================================================================ H2-E042 ENGINE PASS B · 2. ARMORED PICKUP + BAY BRIDGE PLUNGE (stage, 2026-12-02)
  // Day 49–55 Mile 90 tollbooth & Cape Harrow Bay Bridge Mass Kill #2 (~600 dead + 2 armored pickups into deep sea) — guide/vehicles.md & guide/set-pieces.md.
  // Strictly opt-in (new opt-in keys on `pickup` + `plunge_off` + OBJ `guardrail_ramp` + crowd `pour_off`): zero change on any existing shot.
  //   · `pickup` opt-in keys: `armored?: true` (welded flank plates, bull-bar ram bumper, windscreen rebar, rollbar),
  //     `hatch?: 0..1 | [[t, v]]` (roof hatch ring + hinged lid + waist-up `seat: "hatch"` for Rafe's roof-hatch rifleman!),
  //     `flood?: [[t0, t1]]` (twin blinding roof floodlights for Day 49 Mile 90 tollbooth).
  //   · OBJ `guardrail_ramp`: `{ type: "guardrail_ramp", x, y, s?, face?, len? (4.0), h? (0.55), w? (0.6), built?: 0..1 | [[t, 0..1]] }`
  //     — 4 m knee-high 60 cm narrow launch ramp of two parallel highway guardrail beams bolted on iron wedges at the bridge lip.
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

    // ================================================================ 2. OBJ `guardrail_ramp` (Day 51/55 4 m × 60 cm twin-beam ramp)
    if (!OBJ.guardrail_ramp) {
      OBJ.guardrail_ramp = {
        make(g, o) {
          const root = el("g", {}, g);
          const S = o._stage; if (S) { const ob = S.objs.find((x) => x.o === o); if (ob) ob.sortable = true; }
          const wedges = el("path", { fill: "#3e444b", stroke: INK, "stroke-width": 1.8, "stroke-linejoin": "round" }, root);
          const beamFar = el("path", { fill: "#7d858e", stroke: INK, "stroke-width": 1.8, "stroke-linejoin": "round" }, root);
          const beamNear = el("path", { fill: "#9aa2ab", stroke: INK, "stroke-width": 2.0, "stroke-linejoin": "round" }, root);
          const corrug = el("path", { fill: "none", stroke: "#505760", "stroke-width": 1.4, "stroke-linecap": "round" }, root);
          const bolts = el("g", {}, root);
          const boltEls = Array.from({ length: 6 }, () => el("circle", { r: 2.4, fill: "#282c31", stroke: INK, "stroke-width": 0.8 }, bolts));
          return { root, wedges, beamFar, beamNear, corrug, boltEls };
        },
        draw(E, o, t, on, S) {
          E.root.setAttribute("opacity", on ? 1 : 0);
          if (!on) return;
          const x = o.x ?? 1160, y = o.y ?? 720, f = o.face ?? 1, sc = o.s || (S ? scaleAt(S.plate, y, x) : 1);
          const ppm = 55.6 * sc;
          const Lpx = (o.len ?? 4.0) * ppm, Hpx = (o.h ?? 0.55) * ppm, Wpx = (o.w ?? 0.6) * ppm;
          const built = clamp(kvP(o.built, t, 1), 0, 1);
          const x0 = x - f * Lpx, x1 = x, y0 = y, y1 = y - Hpx;
          const dxF = -f * Wpx * 0.25, dyF = -Wpx * 0.42; // 3-D foreshortened far beam offset
          // iron wedges under the launch lip (appear at built >= 0.25)
          if (built >= 0.25) {
            const xw0 = lerp(x0, x1, 0.55), yw0 = lerp(y0, y1, 0.55);
            E.wedges.setAttribute("d", `M${f1(xw0)},${f1(y0)} L${f1(x1)},${f1(y0)} L${f1(x1)},${f1(y1)} L${f1(xw0)},${f1(yw0)} Z M${f1(xw0 + dxF)},${f1(y0 + dyF)} L${f1(x1 + dxF)},${f1(y0 + dyF)} L${f1(x1 + dxF)},${f1(y1 + dyF)} Z`);
            E.wedges.setAttribute("opacity", f2(clamp((built - 0.2) / 0.25, 0, 1)));
          } else E.wedges.setAttribute("opacity", 0);
          // far guardrail beam (built >= 0.5)
          const th = Math.max(4, 7 * sc);
          if (built >= 0.5) {
            E.beamFar.setAttribute("d", `M${f1(x0 + dxF)},${f1(y0 + dyF)} L${f1(x1 + dxF)},${f1(y1 + dyF)} L${f1(x1 + dxF)},${f1(y1 + dyF + th)} L${f1(x0 + dxF)},${f1(y0 + dyF + th)} Z`);
            E.beamFar.setAttribute("opacity", f2(clamp((built - 0.48) / 0.22, 0, 1)));
          } else E.beamFar.setAttribute("opacity", 0);
          // near guardrail beam + W-beam corrugation crease (built > 0)
          E.beamNear.setAttribute("d", `M${f1(x0)},${f1(y0)} L${f1(x1)},${f1(y1)} L${f1(x1)},${f1(y1 + th * 1.15)} L${f1(x0)},${f1(y0 + th * 1.15)} Z`);
          E.beamNear.setAttribute("opacity", f2(clamp(built / 0.25, 0, 1)));
          E.corrug.setAttribute("d", `M${f1(x0)},${f1(y0 + th * 0.55)} L${f1(x1)},${f1(y1 + th * 0.55)}`);
          E.corrug.setAttribute("opacity", f2(clamp(built / 0.25, 0, 1)));
          // steel anchor bolts along the two beams (built >= 0.78)
          const bOp = clamp((built - 0.75) / 0.25, 0, 1);
          E.boltEls.forEach((b, i) => {
            const u = 0.2 + (i % 3) * 0.34, far = i >= 3;
            b.setAttribute("cx", f1(lerp(x0, x1, u) + (far ? dxF : 0)));
            b.setAttribute("cy", f1(lerp(y0, y1, u) + (far ? dyF : 0) + th * 0.4));
            b.setAttribute("opacity", f2(bOp));
          });
          hidP(o, "_z", o.z ?? (y + 2));
        },
      };
    }

    // ================================================================ 3. 3-D VEHICLE `plunge_off` + OCEAN SPLASHES
    if (OBJ.vehicle && !OBJ.vehicle._e42PlungeClip) {
      const mkV0 = OBJ.vehicle.make;
      OBJ.vehicle.make = (g, o, id) => {
        // auto-apply SVG waterline clipPath so a plunging vehicle sinks cleanly behind water_y
        if (o && o.plunge_off && o.plunge_off.water_y != null && o.water == null) hidP(o, "water", o.plunge_off.water_y);
        return mkV0(g, o, id);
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
