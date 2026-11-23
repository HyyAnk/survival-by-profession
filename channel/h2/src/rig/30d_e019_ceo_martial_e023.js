  // ================================================================ H2-E019 (CEO, Lumen Towers, 2026-10-30)
  // Hair: swept_crop (women's set v2 — Mara: a short cropped cut, a long side-swept fringe falling across one brow, a short
  // tapered nape), spiky (men's short hair standing up in sharp tufts — Jun), wispy (an old man's thinning hair: bald crown,
  // thin wispy tufts round the sides / back, three strands floating on top — Otto). Facewear: brows (thick bushy eyebrows,
  // `color` default white; they ride up / down with the expression and the gaze), earring (a small gold hoop on the visible
  // ear — both ears in front / back view; `color`), freckles (a few small dots on the cheeks; `color`). Headwear: bellhop_cap
  // (a small round flat-topped pillbox worn tilted, a darker band `band`, a thin chin strap). Body: secateurs_cord (red-handled
  // garden secateurs on a thin cord round the neck, resting on the chest; `color` = the handles, `cord`), hood_down (a hoodie's
  // hood bunched at the back of the neck; `color` — list it AFTER the `jacket` that makes the hoodie). Props: fountain_pen
  // (`glint`), award_block (`cracked`), cake (`slices`, `left`), pitchfork, sports_bag (`back`, `open`). Species: rat (a small
  // dark quadruped with a long thin tail, ≈ 1/6 of a figure long), rook (a black crow: heavy grey beak, pale bare face at its base).
  {
    // every "x,y" pair of an absolute path (M L C Q only) through f — rotated / mirrored copies of a drawn shape
    const mapD = (d, f) => d.replace(/(-?\d*\.?\d+),(-?\d*\.?\d+)/g, (m, x, y) => { const q = f(+x, +y); return n2(q[0]) + "," + n2(q[1]); });
    const ring = (cx, cy, R, r) => `M${n2(cx - R)},${n2(cy)} a${n2(R)},${n2(R)} 0 1,0 ${n2(2 * R)},0 a${n2(R)},${n2(R)} 0 1,0 ${n2(-2 * R)},0 Z M${n2(cx - r)},${n2(cy)} a${n2(r)},${n2(r)} 0 1,1 ${n2(2 * r)},0 a${n2(r)},${n2(r)} 0 1,1 ${n2(-2 * r)},0 Z`;

    // ---- hair
    // swept_crop: one closed outline; side view = the fringe swoops forward off the crown and falls past the forehead to the
    // brow (tip in front of the face), the sides / back clipped close, the nape tapering to a point on the head circle; front
    // view = the fringe sweeps from a parting on the figure's left across the forehead and over the RIGHT brow (screen-left),
    // the other side cropped close; back view = a close cap tapering to a V at the nape.
    HAIR.swept_crop = {
      side: "M-9.6,2.8 C-11.4,-4 -8.8,-11 -2.4,-12.8 C3.4,-14.4 9.6,-12.6 12,-8.2 C13.2,-5.8 12.8,-3.2 11.2,-1.4 C10.8,-3 9.8,-4.1 8.4,-4.5 C6.2,-5.1 3.8,-4.8 2,-4.4 C0.4,-4 -0.8,-3 -1.4,-1.2 C-1.8,0.4 -2.2,1.6 -3.2,2.6 C-4.6,4 -6,5.4 -7.6,6.4 A10,10 0 0,1 -9.6,2.8 Z",
      front: "M9.7,1.6 C11.2,-6 7.8,-12.8 1,-13.2 C-5.2,-13.6 -10.8,-9.6 -11.6,-4 C-12.2,-0.6 -11.4,2 -10.2,3.4 C-9.6,0.6 -8.2,-1.6 -6.6,-2.8 C-4.6,-3.8 -1.8,-4.8 1,-6.6 C2.6,-7.6 3.8,-8.8 4.4,-9.6 C5.8,-8.2 7.6,-6.6 8.6,-4.4 C9.2,-2.8 9.5,-0.6 9.7,1.6 Z",
      back: "M-10.2,0.4 C-11.2,-7.8 -6,-12.8 0,-12.8 C6,-12.8 11.2,-7.8 10.2,0.4 C9.2,3 6.6,4.4 4.2,5.6 C2.6,6.4 1.2,7.6 0,8.8 C-1.2,7.6 -2.6,6.4 -4.2,5.6 C-6.6,4.4 -9.2,3 -10.2,0.4 Z",
      lines: {
        side: "M-5,-11.2 C0,-11.6 6,-10 10.4,-4.4 M-1.4,-8.4 C2.6,-8.8 6.6,-7.6 9.4,-4.8 M-7.6,-6.4 C-8.6,-3 -8.4,0.6 -7.4,4.4 M-4.6,-5.4 C-5,-2.4 -4.8,0.4 -4.2,2.6",
        front: "M3.6,-12.4 C-1.6,-11.8 -7,-8.2 -10.4,-2.4 M4.4,-9.6 C0.4,-9.4 -5.4,-6.6 -9.2,-1 M6.4,-11 C7.8,-8.6 8.8,-5.6 9.2,-2",
        back: "M0,-12.6 C-0.4,-6 -0.4,1 0,7.8 M-5.4,-11.4 C-7,-6 -6.8,-0.6 -4.4,4.6 M5.4,-11.4 C7,-6 6.8,-0.6 4.4,4.6",
      },
    };
    // spiky (men): a short cap whose top stands up in sharp tufts; a short jagged edge at the forehead
    const SPK = "L-12.6,-3.4 L-10.6,-5.6 L-13.4,-9.4 L-9,-9.8 L-10.4,-14.8 L-5.8,-12.6 L-5.4,-18.2 L-1.6,-13.8 L0.8,-19.4 L3,-13.8 L6.6,-18.4 L6.8,-12.8 L11.2,-15.4 L9.8,-10.2 L13.8,-9.8 L10.8,-6.2";
    HAIR.spiky = {
      side: "M-7.6,6.4 A10,10 0 0,1 -10.2,1.2 " + SPK + " C9.6,-6.6 8.2,-6.2 7.4,-5.2 C5.2,-6.2 2.4,-6 0.4,-5 C-1.4,-4 -2.4,-2 -2.6,0.4 C-3.6,2 -5.4,4.2 -7.6,6.4 Z",
      front: "M-9.6,2.4 L-12.4,-1.6 L-10.6,-4 L-13.6,-7.8 L-9.4,-9 L-11.2,-14 L-6,-12.6 L-5.4,-18.4 L-2,-13.8 L0,-19.6 L2,-13.8 L5.4,-18.4 L6,-12.6 L11.2,-14 L9.4,-9 L13.6,-7.8 L10.6,-4 L12.4,-1.6 L9.6,2.4 C9,-2 7.6,-5 5.2,-6.4 L3.4,-4.6 L2.4,-6.8 L0,-5 L-2.4,-6.8 L-3.4,-4.6 L-5.2,-6.4 C-7.6,-5 -9,-2 -9.6,2.4 Z",
      back: "M-10.6,2 L-12.8,-2 L-10.8,-4.2 L-13.6,-8 L-9.4,-9 L-11.2,-14 L-6,-12.6 L-5.4,-18.4 L-2,-13.8 L0,-19.6 L2,-13.8 L5.4,-18.4 L6,-12.6 L11.2,-14 L9.4,-9 L13.6,-8 L10.8,-4.2 L12.8,-2 L10.6,2 C9.6,5.8 5.6,8.4 0,8.8 C-5.6,8.4 -9.6,5.8 -10.6,2 Z",
      lines: {
        side: "M-3.4,-10.6 L-4.8,-15.2 M1,-11 L0.8,-16.4 M5,-10.4 L5.8,-15.2 M8.4,-8.6 L10.6,-12.4 M-7.4,-8.4 L-10,-11.6",
        front: "M-4,-11 L-5,-15.6 M0,-11.6 L0,-16.8 M4,-11 L5,-15.6 M-8,-8.6 L-9.6,-12 M8,-8.6 L9.6,-12",
        back: "M-4,-11 L-5,-15.6 M0,-11.6 L0,-16.8 M4,-11 L5,-15.6 M-8,-8.6 L-9.6,-12 M8,-8.6 L9.6,-12 M0,-6 L0,6",
      },
    };
    // wispy (old man): a bald crown; thin flyaway tufts in a horseshoe round the back / sides; three thin strands floating
    // off the top (narrow filled slivers so they read as hair in the hair colour, outlined like every style)
    // (white hair on the white head reads by its outline: the patches have ragged flyaway outer edges and wisps pointing in,
    // never a straight band; the floating strands are wide enough slivers that their fill shows inside the outline)
    const WS_TOP = " M-0.6,-9.8 C-1.6,-11.8 -0.8,-13.6 1.4,-14.2 C0.6,-12.8 0.4,-11.4 0.8,-9.8 Z";
    const WS_L = "M-8.2,-5.8 L-10.4,-8.4 L-10.6,-5.8 L-13.4,-6 L-11.4,-3.4 L-13.6,-1.6 L-11,-0.4 L-12.6,2.2 L-10,2 L-10.6,4.6 L-8.6,3.2 L-8.2,4.4 L-7.4,1.6 L-6.4,2.2 L-7,-0.6 L-6,-1 L-7.2,-3.2 Z";
    // tamed after the first cast book (owner look: thinning, not a mane): flyaway points pulled halfway in to the head circle
    const wsTame = (d) => mapD(d, (x, y) => { const r = Math.hypot(x, y); if (r <= 10) return [x, y]; const k = (10 + (r - 10) * 0.45) / r; return [x * k, y * k]; });
    HAIR.wispy = {
      side: wsTame("M-5.8,-8.2 L-8.6,-9.8 L-8.4,-6.8 L-11.6,-7.2 L-10.2,-4.4 L-13,-3.4 L-10.6,-1.4 L-12.8,0.8 L-10.2,1.6 L-11.4,4.2 L-8.8,3.8 L-8.4,6.2 L-6.6,5.2 L-5,6 L-4.4,3.6 L-2.2,3.8 L-3.4,1.6 L-1.4,0.6 L-3,-0.8 L-1.4,-2.4 L-3.4,-3 L-2.6,-5 L-4.2,-5.2 Z" + WS_TOP),
      front: wsTame(WS_L + " " + mapD(WS_L, (x, y) => [-x, y]) + WS_TOP),
      back: wsTame("M-9.4,-3.4 L-12.2,-4.6 L-11,-2.2 L-13.4,-0.8 L-10.8,0.6 L-12.2,3 L-9.4,3.2 L-9.8,5.8 L-7.4,5 L-6.4,7.6 L-4.4,6.4 L-2.6,8.6 L0,7.4 L2.6,8.6 L4.4,6.4 L6.4,7.6 L7.4,5 L9.8,5.8 L9.4,3.2 L12.2,3 L10.8,0.6 L13.4,-0.8 L11,-2.2 L12.2,-4.6 L9.4,-3.4 L7,-1.6 L7.6,0.6 L5,0.8 L5.2,3 L2.4,2.6 L1.2,4.4 L0,3 L-1.2,4.4 L-2.4,2.6 L-5.2,3 L-5,0.8 L-7.6,0.6 L-7,-1.6 Z" + WS_TOP),
      lines: { side: "M-9.6,-5.4 C-8.2,-3.6 -7,-1.4 -6.4,1.6 M-6.8,-6.4 C-5.6,-4.6 -4.8,-2.6 -4.6,-0.6", front: "M-11.4,-4 C-10,-2.4 -9.2,-0.6 -9,1.6 M11.4,-4 C10,-2.4 9.2,-0.6 9,1.6", back: "M-9.6,-1.4 C-8.6,0.6 -8.2,2.6 -8.2,4.6 M9.6,-1.4 C8.6,0.6 8.2,2.6 8.2,4.6 M-3.6,3.6 L-3.4,6.4 M3.6,3.6 L3.4,6.4" },
    };

    // ---- facewear
    // facewear hooks (generic, used here first): `strokeW` (outline width, 0 = none), `init(path, entry, F)` once after the
    // path is made, `frame(path, entry, F, view, ex, gz)` every frame after the eyes (ex = the expression, gz = the gaze)
    const BROW_L = "M-6.6,-3.2 C-7,-4.6 -6.2,-5.8 -4.8,-6 L-4.4,-6.8 L-3.4,-6.1 L-2.6,-6.9 L-2,-5.9 C-0.8,-5.6 -0.3,-4.6 -0.6,-3.6 C-1.8,-4.1 -3.2,-4.2 -4.4,-3.9 C-5.2,-3.7 -6,-3.5 -6.6,-3.2 Z";
    FACEWEAR.brows = {
      side: mapD(BROW_L, (x, y) => [x + 9.8, y]) + " " + mapD(BROW_L, (x, y) => [(x + 3.6) * 0.78 + 1.1, y + 0.1]),
      front: BROW_L + " " + mapD(BROW_L, (x, y) => [-x, y]),
      back: "",
      fill: "#f2f0ea", strokeW: 0.7,
      // the brows ride with the eyes: up for wide / surprised, down for a squint, a little with the gaze
      frame: (p, w, F, view, ex, gz) => {
        const e = ex.eyes || "dot", dy = { wide: -1.3, blank: -0.8, happy: -0.5, squint: 0.65, tired: 0.4, closed: 0.3 }[e] || 0;
        p.setAttribute("transform", `translate(${n2(gz[0] * 0.5)},${n2(dy + gz[1] * 0.3)})`);
      },
    };
    // earring: side view one hoop hanging from the lobe just behind the jaw line (behind a beard's sideburn), front / back two
    FACEWEAR.earring = { side: ring(-6.3, 5.6, 1.75, 1.05), front: ring(-9.5, 5.4, 1.65, 1) + " " + ring(9.5, 5.4, 1.65, 1), back: ring(-9.5, 5.4, 1.65, 1) + " " + ring(9.5, 5.4, 1.65, 1), fill: "#d4a017", strokeW: 0.5 };
    {
      const dots = (pts) => pts.map(([x, y, r]) => ell(x, y, r || 0.42, r || 0.42)).join(" ");
      FACEWEAR.freckles = {
        side: dots([[4.4, 2.5], [5.6, 3.3, 0.36], [6.8, 2.4], [7.8, 3.3, 0.36], [8.8, 2.4, 0.34], [5.9, 1.8, 0.32]]),
        front: dots([[-6.4, 2.2], [-5.2, 3, 0.36], [-4, 2.2], [-5.6, 1.4, 0.32], [6.4, 2.2], [5.2, 3, 0.36], [4, 2.2], [5.6, 1.4, 0.32], [-0.9, 1.2, 0.3], [0.9, 1.2, 0.3]]),
        back: "", fill: "#b8794a", strokeW: 0,
      };
    }

    // ---- headwear: the bellhop's pillbox — a short drum whose base is a chord of the head circle (both corners on the skull,
    // so it sits ON the head at any tilt), tipped forward in side view and to one side in front / back view
    {
      const W = 6, Hc = 5.4, CR = `M-${W},0 C-${W},0.6 ${W},0.6 ${W},0 L5.75,-4.7 C5.6,-${Hc + 0.2} -5.6,-${Hc + 0.2} -5.75,-4.7 Z`;
      const BAND = `M-${W},0 C-${W},0.6 ${W},0.6 ${W},0 L5.92,-1.6 C5,-1.05 -5,-1.05 -5.92,-1.6 Z`;
      const HI = "M-4.2,-3.6 C-3.4,-4.2 -1.6,-4.4 -0.2,-4.4";
      const put = (tilt) => { const a = tilt * D2R, c = [8 * Math.sin(a), -8 * Math.cos(a)]; return (d) => mapD(d, (x, y) => add(c, rotP([x, y], [0, 0], a))); };
      const S = put(11), Fr = put(-12), B = put(12);
      HEADWEAR.bellhop_cap = {
        side: S(CR), front: Fr(CR), back: B(CR), fill: "#d4a52a",
        band: { side: S(BAND), front: Fr(BAND), back: B(BAND) }, bandFill: "#8a6a12", bandW: 1,
        peakHi: { side: S(HI), front: Fr(HI), back: B(HI) }, hiColor: "#f7e39a", hiW: 0.7,
        // the thin elastic chin strap: from the cap's sides down the cheek(s) and round under the chin
        lines: { side: "M-0.4,-8 C-1.6,-3.4 -0.2,4.2 5.4,8.8", front: "M-7.4,-6 C-9.8,-1 -8.4,7.2 0,10.1 C8.4,7.2 9.6,-0.6 8.6,-3.6 C7.8,-5.6 6.2,-7.4 4.6,-8.6", back: "M-9.8,-1 C-10.2,1.4 -10,3.4 -9.4,4.8 M9.6,-3.2 C10.2,0 10,2.6 9.4,4.8" },
        lineColor: "#5a4410", lineW: 0.6, lineOpacity: 0.9,
      };
    }

    // ---- body
    Object.assign(BODY, {
      // red-handled garden secateurs on a thin cord round the neck, hanging blade-down on the chest (hidden in back view)
      secateurs_cord: {
        make: (F, a, g) => {
          const s = el("g", {}, g), c = a.color || "#c62828";
          el("circle", { cx: 0, cy: 0, r: 0.75, fill: "none", stroke: a.cord || "#2b2b2b", "stroke-width": 0.5 }, s);
          el("path", { d: "M-0.5,0.8 C-2.4,2.2 -2.6,4.6 -1.4,6.6 L0,6.8 C-1,4.8 -0.8,2.6 0.4,1.2 Z", fill: c, stroke: INK, "stroke-width": 0.5, "stroke-linejoin": "round" }, s);
          el("path", { d: "M0.5,0.8 C2.2,2.2 2.4,4.6 1.4,6.6 L0,6.8 C1,4.8 0.9,2.6 -0.2,1.2 Z", fill: shadeOf(c, 0.82), stroke: INK, "stroke-width": 0.5, "stroke-linejoin": "round" }, s);
          el("path", { d: "M-1,6.6 C-1.5,8.2 -0.9,9.7 0.4,10.8 C1.3,9.5 1.5,8 1.1,6.6 Z", fill: "#c9cfd4", stroke: INK, "stroke-width": 0.5, "stroke-linejoin": "round" }, s);
          el("path", { d: "M0.1,7.4 L0.4,10.2", stroke: "#8e959b", "stroke-width": 0.3, "stroke-linecap": "round" }, s);
          el("circle", { cx: 0, cy: 6.7, r: 0.5, fill: "#e2e6e8", stroke: INK, "stroke-width": 0.3 }, s);
          return { cord: el("path", { fill: "none", stroke: a.cord || "#2b2b2b", "stroke-width": 0.8, "stroke-linecap": "round", "stroke-linejoin": "round" }, g), s };
        },
        draw: (o, J) => {
          const n = J.neck, u = J.up, perp = [-u[1], u[0]], side = J.view === "side";
          if (J.view === "back") { o.cord.setAttribute("d", `M${P(add(n, [-4, 0.4]))} Q${P(add(n, [0, -1.6]))} ${P(add(n, [4, 0.4]))}`); o.s.setAttribute("opacity", 0); return; }
          const tip = add(lerpP(J.sh, J.hip, 0.2), mul(perp, side ? 2.8 : -0.6));
          o.cord.setAttribute("d", side ? `M${P(add(n, mul(perp, -1.6)))} L${P(tip)}` : `M${P(add(n, [-3.8, 0.6]))} L${P(tip)} L${P(add(n, [3.8, 0.6]))}`);
          o.s.setAttribute("opacity", 1);
          o.s.setAttribute("transform", `translate(${P(tip)}) rotate(${n2(Math.atan2(u[0], -u[1]) / D2R)}) scale(0.95)`);
        },
        over: true,
      },
      // a hoodie's hood bunched at the back of the neck: side view a soft lump behind the neck, front view two folds peeking
      // either side of the neck, back view the hood lying on the upper back (its opening a dark fold)
      hood_down: {
        make: (F, a, g) => { const c = a.color || "#f2f0ea"; return { h: el("path", { fill: c, stroke: INK, "stroke-width": 1.2, "stroke-linejoin": "round" }, g), f: el("path", { fill: "none", stroke: shadeOf(c, 0.72), "stroke-width": 0.9, "stroke-linecap": "round" }, g) }; },
        draw: (o, J) => {
          const u = J.up, perp = [-u[1], u[0]], T = (x, y) => P(add(add(J.neck, mul(perp, x)), mul(u, -y)));
          if (J.view === "side") {
            o.h.setAttribute("d", `M${T(0.6, 0.4)} C${T(-1.6, -2.4)} ${T(-6.8, -2)} ${T(-8.6, 2.2)} C${T(-9.8, 6.2)} ${T(-7.6, 9.8)} ${T(-3.4, 9.6)} C${T(-1.6, 7.4)} ${T(-0.6, 4.4)} ${T(0.6, 0.4)} Z`);
            o.f.setAttribute("d", `M${T(-6.6, 1.6)} C${T(-7, 4.8)} ${T(-5.2, 7.4)} ${T(-3, 8)}`);
          } else if (J.view === "front") {
            o.h.setAttribute("d", `M${T(-2.2, 1)} C${T(-4.6, -1.8)} ${T(-8.8, -1)} ${T(-9.2, 2.4)} C${T(-7.8, 3.8)} ${T(-5, 3.4)} ${T(-2.4, 2.8)} Z M${T(2.2, 1)} C${T(4.6, -1.8)} ${T(8.8, -1)} ${T(9.2, 2.4)} C${T(7.8, 3.8)} ${T(5, 3.4)} ${T(2.4, 2.8)} Z`);
            o.f.setAttribute("d", `M${T(-4, 0.4)} C${T(-5.6, 0.6)} ${T(-7, 1.2)} ${T(-7.8, 2.2)} M${T(4, 0.4)} C${T(5.6, 0.6)} ${T(7, 1.2)} ${T(7.8, 2.2)}`);
          } else {
            o.h.setAttribute("d", `M${T(-6.6, -0.8)} C${T(-8, 4)} ${T(-6.6, 11.2)} ${T(0, 13.2)} C${T(6.6, 11.2)} ${T(8, 4)} ${T(6.6, -0.8)} C${T(3, 0.6)} ${T(-3, 0.6)} ${T(-6.6, -0.8)} Z`);
            o.f.setAttribute("d", `M${T(-4.4, 1.4)} C${T(-4.6, 6)} ${T(-2.4, 9.4)} ${T(0, 10)} C${T(2.4, 9.4)} ${T(4.6, 6)} ${T(4.4, 1.4)}`);
          }
        },
      },
    });

    // ---- props
    // fountain pen: slim silver body across the fist (+x), dark nib forward, a darker band and the cap clip. `glint: true` =
    // a sun flash on the barrel whenever the pen's on-screen angle sweeps through the sun angle `sun` (deg in the figure's
    // frame, default −40 = nib up and forward; turn it with a `propTo` step or let the arm swing it) — so it flashes every time
    // it turns; `glint: [t, …]` = a 0.45 s flash at those shot times. A big flash for a wide shot: the stage `glint` object
    // with `follow: "<actor>"` (H2-E019: it now rides an actor's hand).
    PROPS.fountain_pen = (g, o) => {
      el("path", { d: "M-4.4,-1 L5.4,-1 L6.7,-0.62 L6.7,0.62 L5.4,1 L-4.4,1 C-5.1,1 -5.1,-1 -4.4,-1 Z", fill: "#c9cfd4", stroke: INK, "stroke-width": 0.6, "stroke-linejoin": "round" }, g);
      el("path", { d: "M0.7,-1 L1.5,-1 L1.5,1 L0.7,1 Z", fill: "#7d858c" }, g);
      el("path", { d: "M-3.8,-1.05 L-3.8,-1.8 L0.1,-1.8 L0.1,-1.2", fill: "none", stroke: "#8e959b", "stroke-width": 0.45, "stroke-linejoin": "round" }, g);
      el("path", { d: "M-3.9,-0.42 L5.2,-0.42", stroke: "#ffffff", "stroke-width": 0.35, "stroke-linecap": "round", opacity: 0.85 }, g);
      el("path", { d: "M6.6,-0.6 L9.8,0 L6.6,0.6 Z", fill: "#2b2f33", stroke: INK, "stroke-width": 0.4, "stroke-linejoin": "round" }, g);
      el("path", { d: "M7.2,0 L9.4,0", stroke: "#c9cfd4", "stroke-width": 0.2 }, g);
      const G = el("g", { opacity: 0 }, g);
      el("circle", { r: 4.2, fill: "#fffbe6", opacity: 0.45 }, G); el("circle", { r: 1.6, fill: "#ffffff", opacity: 0.8 }, G);
      el("path", { d: "M-6.4,0 L6.4,0 M0,-6.4 L0,6.4 M-2.3,-2.3 L2.3,2.3 M-2.3,2.3 L2.3,-2.3", stroke: "#ffffff", "stroke-width": 0.7, "stroke-linecap": "round" }, G);
      g.__place = (J, st) => {
        const cur = (st && st.prop && typeof st.prop === "object" && st.prop) || o || {}, gl = cur.glint;
        let k = 0;
        if (Array.isArray(gl)) { const t = (st && st.t) || 0; for (const t0 of gl) { const u = (t - t0) / 0.45; if (u >= 0 && u <= 1) k = Math.max(k, Math.sin(u * Math.PI)); } }
        else if (gl) {
          const i = cur.hand ?? 1, h = J.hand[i], e = J.elbow[i], a = (cur.upright ? 0 : Math.atan2(h[1] - e[1], h[0] - e[0]) / D2R - 90) + (cur.rot || 0);
          const d = ((((a - (cur.sun ?? -40)) % 360) + 540) % 360) - 180, v = Math.max(0, 1 - Math.abs(d) / 14); k = v * v * (3 - 2 * v);
        }
        G.setAttribute("opacity", n2(k)); G.setAttribute("transform", `translate(1.6,-0.4) scale(${n2(0.45 + 0.75 * k)})`);
        return false; // placed by the hand as usual
      };
    };
    // a clear glass award block (Developer of the Year) gripped by one end and swung like a club: pale blue-white glass, a bevel,
    // glassy highlights, a plain frosted plate inside (no letters). cracked: true = a crack straight through it.
    PROPS.award_block = (g, o) => {
      el("path", { d: "M-2.4,-3.5 L13.8,-3.5 L13.8,3.5 L-2.4,3.5 Z", fill: "#dcecf6", "fill-opacity": 0.85, stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, g);
      el("path", { d: "M-1,-2.1 L12.4,-2.1 L12.4,2.1 L-1,2.1 Z", fill: "none", stroke: "#9cc0d8", "stroke-width": 0.5 }, g);
      el("rect", { x: 6.2, y: -1.3, width: 5, height: 2.6, fill: "#b9d5e8", opacity: 0.8 }, g);
      el("path", { d: "M1.4,-2.8 L4.6,2.8 M5.2,-2.8 L6.8,-0.2 M12.6,-3 L13.2,-1.8", stroke: "#ffffff", "stroke-width": 0.75, "stroke-linecap": "round", opacity: 0.95 }, g);
      if (o && o.cracked) el("path", { d: "M8.4,-3.5 L7.3,-1.6 L8.9,-0.5 L7.4,0.9 L8.7,2.1 L7.9,3.5 M7.3,-1.6 L5.4,-2.5 M8.9,-0.5 L10.8,-1.5 M7.4,0.9 L5.6,1.8 M8.7,2.1 L10.4,2.9", fill: "none", stroke: INK, "stroke-width": 0.55, "stroke-linejoin": "round", "stroke-linecap": "round" }, g);
    };
    // a celebration cake on a silver board, seen a little from above (origin = the board's front centre; upright — set on a
    // table as a stage `prop` object, scale ≈ the figures' s). White icing, piped border, a plain square logo plate on top (NO
    // letters). slices: n = cut into n pieces (n ≥ 8: two rows), left: k = pieces still there (default n − n/3: some taken;
    // taken ones go from the right end, front row first — the board shows, the cut faces are sponge + cream).
    PROPS.cake = (g, o) => {
      const n = Math.max(1, Math.round((o && o.slices) || 1)), rows = n >= 8 ? 2 : 1, cols = Math.ceil(n / rows);
      const left = Math.max(0, Math.min(n, (o && o.left) ?? (n > 1 ? n - Math.max(1, Math.round(n / 3)) : n)));
      const Wd = 22, Hh = 6, DX = 2.6, DY = 3.6, ICE = "#fbf8f1", SIDE = "#ebe5d8", SPONGE = "#e6be74", CREAM = "#fbf1dc";
      const pt = (u, v, up) => [-Wd / 2 + Wd * u + DX * v, -DY * v - (up ? Hh : 0)];
      const poly = (pts) => "M" + pts.map(P).join(" L") + " Z";
      el("path", { d: poly([[-12.8, 1], [12.8, 1], [12.8 + DX * 1.3, 1 - DY * 1.3], [-12.8 + DX * 1.3, 1 - DY * 1.3]]), fill: "#cfd5da", stroke: INK, "stroke-width": 0.7, "stroke-linejoin": "round" }, g);
      el("path", { d: "M-12.8,1 L12.8,1 L12.8,1.8 L-12.8,1.8 Z", fill: "#aab2b8", stroke: INK, "stroke-width": 0.5 }, g);
      const have = new Set();
      const order = []; for (let c = cols - 1; c >= 0; c--) for (let r = 0; r < rows; r++) order.push([c, r]); // taken first: right end, front row first
      order.slice(n - left).forEach(([c, r]) => { if (c * rows + r < n) have.add(c + ":" + r); });
      const cut = (d, front) => { el("path", { d, fill: SPONGE, stroke: INK, "stroke-width": 0.45, "stroke-linejoin": "round" }, g); el("path", { d: front, fill: "none", stroke: CREAM, "stroke-width": 0.8 }, g); };
      for (let r = rows - 1; r >= 0; r--) for (let c = 0; c < cols; c++) { // back row first, left → right (painter's order)
        if (!have.has(c + ":" + r)) continue;
        const u0 = c / cols, u1 = (c + 1) / cols, v0 = r / rows, v1 = (r + 1) / rows;
        // front face (icing on the cake's front, a cut face behind a taken piece)
        const fr = poly([pt(u0, v0), pt(u1, v0), pt(u1, v0, 1), pt(u0, v0, 1)]), mid = (u, v) => [pt(u, v)[0], pt(u, v)[1] - Hh * 0.5];
        if (r === 0) el("path", { d: fr, fill: ICE, stroke: INK, "stroke-width": 0.6, "stroke-linejoin": "round" }, g);
        else cut(fr, `M${P(mid(u0, v0))} L${P(mid(u1, v0))}`);
        // right face (icing at the cake's right end, else a cut face — painted over by the next piece when it is there)
        const rf = poly([pt(u1, v0), pt(u1, v1), pt(u1, v1, 1), pt(u1, v0, 1)]);
        if (c === cols - 1) el("path", { d: rf, fill: SIDE, stroke: INK, "stroke-width": 0.6, "stroke-linejoin": "round" }, g);
        else cut(rf, `M${P(mid(u1, v0))} L${P(mid(u1, v1))}`);
        el("path", { d: poly([pt(u0, v0, 1), pt(u1, v0, 1), pt(u1, v1, 1), pt(u0, v1, 1)]), fill: "#ffffff", stroke: INK, "stroke-width": n > 1 ? 0.45 : 0.6, "stroke-linejoin": "round" }, g);
        if (r === 0) { let d = ""; for (let x = pt(u0, 0)[0] + 0.9; x < pt(u1, 0)[0] - 0.4; x += 1.8) d += ell(x, -0.5, 0.62, 0.55) + ell(x, -Hh - 0.1, 0.55, 0.45); el("path", { d, fill: "#f3ead8", stroke: INK, "stroke-width": 0.25 }, g); }
      }
      if (left === n) { // the logo plate: a plain square, no letters
        const q = (u, v) => pt(u, v, 1);
        el("path", { d: poly([q(0.4, 0.22), q(0.6, 0.22), q(0.6, 0.78), q(0.4, 0.78)]), fill: "#d6e3ee", stroke: "#5b7f9e", "stroke-width": 0.5, "stroke-linejoin": "round" }, g);
        el("path", { d: poly([q(0.43, 0.32), q(0.57, 0.32), q(0.57, 0.68), q(0.43, 0.68)]), fill: "none", stroke: "#8fb0c9", "stroke-width": 0.35 }, g);
      }
    };
    // pitchfork: carried upright like the crook / oar (foot on the floor): wooden pole, steel socket, three steel tines
    PROPS.pitchfork = (g) => {
      pole(g, "M0,45 L0,-31", "#9a6a3a", 3.1, 1.7);
      el("path", { d: "M-1.3,-30.6 L1.3,-30.6 L1.1,-34 L-1.1,-34 Z", fill: "#8e959b", stroke: INK, "stroke-width": 0.7, "stroke-linejoin": "round" }, g);
      pole(g, "M-6.2,-52 L-6.2,-39.4 C-6.2,-36 -3.6,-34 0,-34 C3.6,-34 6.2,-36 6.2,-39.4 L6.2,-52 M0,-34 L0,-53", "#b8bfc5", 3, 1.6);
    };
    // navy sports holdall (no print): hangs below the hand by its two handles; open: true = burst open — the mouth gaping
    // dark, gold watches spilling out of it (pair it with the stage `spill` object); back: true = carried on the back by its
    // straps (side view behind the back, back view over it lying across, front view only the straps; the hands stay free)
    PROPS.sports_bag = (g, o) => {
      const c = (o && o.color) || "#23345c", dk = shadeOf(c, 0.7), lt = shadeOf(c, 1.45);
      const bag = (gg, x0, y0, sx, sy, rot) => {
        const G = el("g", { transform: `translate(${x0},${y0}) rotate(${rot || 0}) scale(${sx || 1},${sy || 1})` }, gg);
        el("path", { d: "M-14.4,8 C-14.8,5.2 -12.2,4.6 -9,4.6 L9,4.6 C12.2,4.6 14.8,5.2 14.4,8 L14.8,16 C14.8,19 12.2,19.6 9,19.6 L-9,19.6 C-12.2,19.6 -14.8,19 -14.8,16 Z", fill: c, stroke: INK, "stroke-width": 1, "stroke-linejoin": "round" }, G);
        el("path", { d: "M-12,5.4 C-14.6,8.6 -14.6,15.4 -12,18.8 M12,5.4 C14.6,8.6 14.6,15.4 12,18.8", fill: "none", stroke: dk, "stroke-width": 1.2 }, G);
        el("path", { d: "M-9.6,7.6 L9.6,7.6 M-14.6,13 L14.6,13", fill: "none", stroke: lt, "stroke-width": 0.6, opacity: 0.7 }, G);
        if (o && o.open) {
          el("path", { d: "M-9.4,6.6 C-4.4,2.4 4.4,2.4 9.4,6.6 C4.4,10.4 -4.4,10.4 -9.4,6.6 Z", fill: "#0f1626", stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, G);
          for (const [x, y] of [[-4.6, 5.8], [-1, 4.8], [2.8, 5.6], [6, 6.6]]) { el("path", { d: `M${x - 1.6},${y + 0.6} L${x + 1.6},${y - 0.4}`, stroke: "#b8902a", "stroke-width": 0.9, "stroke-linecap": "round" }, G); el("circle", { cx: x, cy: y, r: 1.15, fill: "#e0b13a", stroke: INK, "stroke-width": 0.4 }, G); el("circle", { cx: x, cy: y, r: 0.55, fill: "#f6f0d8" }, G); }
        }
        return G;
      };
      if (!(o && o.back)) { pole(g, "M-5.4,5 C-5,3 -4,1.4 -1.8,0.6 M5.4,5 C5,3 4,1.4 1.8,0.6", c, 2.2, 1.1); bag(g, 0, 0); return; }
      const sideG = el("g", {}, g), backG = el("g", {}, g), frontG = el("g", {}, g);
      // drawn in the torso frame: origin = the shoulder point, y down the spine, x forward
      el("path", { d: "M1.6,-0.4 C-2,-1.6 -6,0 -8,4 M1.6,-0.4 C1,6 -2,12 -6,16", fill: "none", stroke: dk, "stroke-width": 1.4, "stroke-linecap": "round" }, sideG);
      bag(sideG, 1.4, 13.4, 0.82, 0.82, 90);
      el("path", { d: "M-4,0 L-4.4,10 M4,0 L4.4,10", fill: "none", stroke: dk, "stroke-width": 1.5, "stroke-linecap": "round" }, frontG);
      bag(backG, 0, -0.6, 0.8, 0.85);
      el("path", { d: "M-4,0 L-4.4,4.6 M4,0 L4.4,4.6", fill: "none", stroke: dk, "stroke-width": 1.5, "stroke-linecap": "round" }, backG);
      g.__place = (J, st) => {
        const cur = (st && st.prop && typeof st.prop === "object" && st.prop) || o || {};
        sideG.setAttribute("opacity", J.view === "side" ? 1 : 0); frontG.setAttribute("opacity", J.view === "front" ? 1 : 0); backG.setAttribute("opacity", J.view === "back" ? 1 : 0);
        g.setAttribute("transform", `translate(${P(J.sh)}) rotate(${n2(Math.atan2(J.up[0], -J.up[1]) / D2R)}) scale(${n2(cur.scale || 1)})`);
        return true;
      };
    };
    ["cake", "pitchfork", "sports_bag"].forEach((k) => PROP_UPRIGHT.add(k));

    // ---- species
    // rat: a small dark quadruped (≈ 16 units nose to rump: a figure is 6–7 rats long), pointed snout, round pink-grey ear,
    // bead eye, whiskers, a long thin tail trailing in an S along the ground. Every quadruped pose / gait (graze = sniffing the
    // floor; run = the fast scurry). Animal crowds: `kind: "animal", who: "<cast id of a rat>"` (cast entry { kind: "animal",
    // species: "rat" }); give a scurrying pack a short go.dur — they cross a room in ≈ 1 s.
    SPECIES.rat = { legU: 2.6, legL: 2.8, bl: 11, bh: 5.8, lw: 1.2, body: "#3b3638", head: "#3b3638", neckLen: 2.4, neckW: 4.6, stride: 9, waist: -0.4, lieStretch: true, rat: true,
      head2: (F, h, col, eye) => {
        F.ears.push(el("path", { d: "M-1.8,-1.6 C-3.4,-3.8 -1.4,-5.4 0.2,-3.8 C0.6,-3 0.2,-2 -0.6,-1.4 Z", fill: "#8f7577", stroke: INK, "stroke-width": 0.7, "stroke-linejoin": "round" }, h));
        el("path", { d: "M-2.6,-1.6 C-1.2,-2.8 1.2,-2.6 2.8,-1.4 L5.6,0.2 C6.1,0.6 5.9,1.3 5.2,1.4 L1.8,1.9 C-0.4,2.3 -2.4,1.9 -2.9,0.5 C-3.1,-0.4 -3,-1.1 -2.6,-1.6 Z", fill: col, stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, h);
        el("circle", { cx: 5.5, cy: 0.75, r: 0.55, fill: "#d98a92", stroke: INK, "stroke-width": 0.25 }, h);
        el("path", { d: "M4.6,0.8 L7.2,-0.2 M4.6,1 L7.4,1.2 M4.4,1.2 L6.8,2.4", fill: "none", stroke: "#c9c4bc", "stroke-width": 0.22, "stroke-linecap": "round" }, h);
        F.eye = eye(); F.eye.e.setAttribute("transform", "translate(1.8,-0.5) scale(0.5)");
      },
      // the tail: from the rump, dipping to the ground and trailing behind in a slow S (swishes with the time)
      tail2: (F, tb, tsw, t, gy) => {
        const L = 15, dn = Math.max(0, gy - tb[1] - 0.6), w = 1.6 * Math.sin(t * 3.1 + hash(F.id) % 7) + tsw * 3;
        const a = add(tb, [-3.4, dn * 0.7]), b = add(tb, [-L * 0.62, dn + w * 0.4]), e = add(tb, [-L, dn - 0.4 - w]);
        F.tail.setAttribute("d", `M${P(tb)} C${P(a)} ${P(add(a, [-2.2, 1]))} ${P(lerpP(a, b, 0.5))} S${P(add(b, [1.6, 1.2]))} ${P(e)}`); F.tailTip.setAttribute("d", "");
      } };
    // rook: a black crow like the pigeon but bigger and heavier: a long thick grey-black beak with the rook's pale bare face at
    // its base, a dark eye with a grey ring. Bird poses / cycles (stand peck perch flap call fly); a flock bursting off the
    // trees = a bird crowd with phases (perch → move with go.gait "fly", go.to high above, a short stagger).
    SPECIES.rook = { bird: true, legU: 3, legL: 4.4, bl: 15.5, bh: 9, lw: 1.2, body: "#1c1c21", headFill: "#1c1c21", train: "#131317", wing: "#26262d", wingFar: "#131317", neckLen: 4.6, neckW: 4.6, trainLen: 11, trainW: 0.62, stride: 7.5, crest: false, spots: false, facePatch: false,
      beak2: (F, h) => {
        F.beakLo.setAttribute("d", "M2.4,0.7 L7.6,1.3 L2.4,2.1 Z"); F.beakLo.setAttribute("fill", "#3a3a40");
        F.beakUp.setAttribute("d", "M2.3,-1.5 C4.6,-1.5 7,-0.4 8.4,0.7 L2.5,1.1 Z"); F.beakUp.setAttribute("fill", "#4a4a52");
        el("path", { d: "M1.7,-1.6 C3,-1.9 3.6,-0.6 3.4,0.6 C3.2,1.8 2.4,2.3 1.7,2 Z", fill: "#bdb8ad", stroke: INK, "stroke-width": 0.35 }, h);
        el("circle", { cx: 1, cy: -0.55, r: 1, fill: "#5a5a62" }, h); h.appendChild(F.eye.p); // a grey ring round the dark eye
      } };
  }

  // ---------------------------------------------------------------- MARTIAL ARTS (2026-10-31)
  // Key poses read off CMU motion capture (pipeline/h2/mocap_pose.py: karate 135_04/07/09/11, boxing 144_20 + 14_01, knee
  // 86_06) and tidied for a clear profile. Facing right; limb 0 = the LEAD side (front foot, front hand), limb 1 = the REAR
  // (power) side. A blow = `strike` with `wind` = the *_load pose and `pose` = the blow (stage.js); `hit.pose` = the
  // victim's reaction (hit_head / hit_gut). Guard / shuffle are the rest between blows.
  const HIKITE = { a: -38, e: 104 }; // the karate pull-back hand: fist at the hip
  const GUARD_ARMS = [{ a: 42, e: 104 }, { a: 28, e: 142 }]; // lead fist out at chin height, rear fist by the jaw
  const STANCE = [{ a: 32, k: 34 }, { a: -28, k: 4 }]; // boxer's stance: front knee soft, rear leg long
  const FRONT_STANCE = [{ a: 44, k: 48 }, { a: -36, k: 0 }]; // karate zenkutsu: deep front knee, rear leg locked
  Object.assign(POSE, {
    guard: () => ({ lean: 8, bob: 4, ht: 6, legs: STANCE, arms: GUARD_ARMS }),
    jab: () => ({ lean: 12, bob: 4, ht: 4, legs: [{ a: 34, k: 32 }, { a: -30, k: 2 }], arms: [{ a: 94, e: 4 }, { a: 28, e: 142 }] }), // fist at head height (reach-check 2026-10-31)
    cross: () => ({ lean: 18, bob: 5, ht: 4, legs: [{ a: 38, k: 30 }, { a: -30, k: 0 }], arms: [{ a: 34, e: 120 }, { a: 97, e: 4 }] }), // fist at head height (reach-check 2026-10-31)
    hook: () => ({ lean: 20, bob: 6, ht: 6, legs: [{ a: 40, k: 46 }, { a: -16, k: 40 }], arms: [{ a: -12, e: 126 }, { a: 94, e: 40 }] }),
    uppercut_load: () => ({ lean: 30, bob: 13, ht: 10, legs: [{ a: 52, k: 74 }, { a: -8, k: 44 }], arms: [{ a: 36, e: 118 }, { a: -6, e: 84 }] }),
    uppercut: () => ({ lean: 2, bob: 3, ht: -6, legs: [{ a: 30, k: 26 }, { a: -24, k: 2 }], arms: [{ a: 34, e: 120 }, { a: 52, e: 118 }] }),
    // oi-zuki: the step-through lunge punch, deep front stance, the other fist pulled to the hip
    lunge_punch: () => ({ lean: 4, bob: 9, ht: 2, legs: FRONT_STANCE, arms: [HIKITE, { a: 88, e: 2 }] }),
    elbow_strike: () => ({ lean: 20, bob: 5, ht: 4, legs: [{ a: 38, k: 30 }, { a: -30, k: 0 }], arms: [{ a: 20, e: 120 }, { a: 102, e: 168 }] }),
    palm_strike: () => ({ lean: 14, bob: 6, ht: 0, legs: [{ a: 38, k: 36 }, { a: -32, k: 0 }], arms: [{ a: 30, e: 110 }, { a: 72, e: 38 }] }),
    // kicks: *_load = the chamber (knee up, foot tucked) held a beat, then the snap
    front_kick_load: () => ({ lean: 6, bob: 2, ht: 4, legs: [{ a: 10, k: 16 }, { a: 104, k: 122 }], arms: GUARD_ARMS }),
    front_kick: () => ({ lean: -8, bob: 2, ht: 6, legs: [{ a: 6, k: 12 }, { a: 98, k: 6 }], arms: [{ a: 46, e: 96 }, { a: 22, e: 134 }] }),
    roundhouse_load: () => ({ lean: -4, bob: 2, ht: 4, legs: [{ a: 8, k: 12 }, { a: 92, k: 124 }], arms: [{ a: 60, e: 60 }, { a: 24, e: 136 }] }),
    roundhouse: () => ({ lean: -26, bob: 0, ht: 14, legs: [{ a: 4, k: 4 }, { a: 128, k: 2 }], arms: [{ a: 50, e: 70 }, { a: -12, e: 92 }] }), // the foot at head height (owner 2026-10-31: it struck the neck)
    side_kick_load: () => ({ lean: -20, bob: 2, ht: 12, legs: [{ a: 96, k: 126 }, { a: 10, k: 16 }], arms: [{ a: 62, e: 58 }, { a: 0, e: 112 }] }),
    side_kick: () => ({ lean: -40, bob: 0, ht: 22, legs: [{ a: 100, k: 0 }, { a: 6, k: 4 }], arms: [{ a: 72, e: 30 }, { a: 30, e: 100 }] }),
    // back kick: the target is BEHIND (face away from it): knee tucked, then the heel driven straight back, body tipped forward
    back_kick_load: () => ({ lean: 24, bob: 4, ht: 8, legs: [{ a: 8, k: 14 }, { a: 70, k: 130 }], arms: [{ a: 50, e: 90 }, { a: 30, e: 130 }] }),
    back_kick: () => ({ lean: 44, bob: 6, ht: -18, legs: [{ a: 12, k: 18 }, { a: -98, k: -4 }], arms: [{ a: 60, e: 70 }, { a: 20, e: 120 }] }),
    // knee: both hands clinch the head and pull it down onto the rising knee (use grip: { actor, at: "head", hand: "both" })
    knee_strike: () => ({ lean: -8, bob: 2, ht: 10, legs: [{ a: 2, k: 4 }, { a: 102, k: 138 }], arms: [{ a: 80, e: 22 }, { a: 76, e: 28 }] }),
    // low sweep: dropped on the rear leg, the lead leg scything along the floor (target falls "back")
    sweep_kick: () => ({ lean: 30, bob: 24, ht: 10, legs: [{ ik: [40, -1], bend: "up" }, { ik: [-4, 0], bend: "fwd" }], arms: [{ ik: [10, -2], elbow: "back" }, { a: 40, e: 90 }] }),
    // blocks (lead arm): age-uke rising block over the brow, soto-uke forearm across the chest, gedan-barai sweep over the knee
    block_high: () => ({ lean: 2, bob: 8, ht: -4, legs: FRONT_STANCE, arms: [{ a: 150, e: 78 }, HIKITE] }),
    block_mid: () => ({ lean: 6, bob: 8, ht: 2, legs: FRONT_STANCE, arms: [{ a: 58, e: 118 }, HIKITE] }),
    block_low: () => ({ lean: 8, bob: 9, ht: 8, legs: FRONT_STANCE, arms: [{ a: 30, e: 4 }, HIKITE] }),
    // a parry: the lead hand slaps an incoming arm aside, the rear fist cocked
    parry: () => ({ lean: 4, bob: 4, ht: 2, legs: STANCE, arms: [{ a: 70, e: 70 }, { a: 22, e: 138 }] }),
    // training / ceremony: horse stance seen front-on (fists at the hips), the fist-in-palm salute and the bow
    horse_stance: () => ({ view: "front", bob: 16, legs: [{ a: 42, k: 62 }, { a: 42, k: 62 }], arms: [{ a: 26, e: 118 }, { a: 26, e: 118 }] }),
    salute: () => ({ lean: 2, ht: 2, legs: [{ a: 2, k: 0 }, { a: -2, k: 0 }], arms: [{ ik: [11, -66], elbow: "down" }, { ik: [12, -64], elbow: "down" }] }),
    bow_salute: () => ({ lean: 38, ht: 20, legs: [{ a: 2, k: 0 }, { a: -2, k: 0 }], arms: [{ ik: [17, -60], elbow: "down" }, { ik: [18, -58], elbow: "down" }] }),
    // reactions for `hit.pose`: the head snapped back (arms flung), and the body folded over a blow to the middle
    hit_head: () => ({ lean: -22, bob: 4, ht: -24, legs: [{ a: 14, k: 20 }, { a: -16, k: 6 }], arms: [{ a: 60, e: 50 }, { a: 30, e: 70 }] }),
    hit_gut: () => ({ lean: 48, bob: 12, ht: 20, legs: [{ a: 30, k: 40 }, { a: -10, k: 30 }], arms: [{ a: 40, e: 60 }, { a: 30, e: 70 }] }),
  });
  // crowbar in the rear hand (prop { type: "pry_bar" }, hand 1; the bar runs on along the forearm, tip ≈ 33 units past the
  // fist): ready, the overhead chop and the flat swing (both land at head height), the low swing at the knees, the thrust
  Object.assign(POSE, {
    bar_ready: () => ({ lean: 8, bob: 4, ht: 6, legs: STANCE, arms: [{ a: 40, e: 100 }, { a: 30, e: 90 }] }),
    bar_chop_wind: () => ({ lean: -6, bob: 2, ht: -4, legs: [{ a: 26, k: 20 }, { a: -26, k: 6 }], arms: [{ a: 50, e: 80 }, { a: 168, e: 34 }] }),
    bar_chop: () => ({ lean: 24, bob: 8, ht: 10, legs: [{ a: 42, k: 44 }, { a: -34, k: 0 }], arms: [{ a: 30, e: 90 }, { a: 104, e: -6 }] }),
    bar_swing_wind: () => ({ lean: -10, bob: 4, ht: 0, legs: [{ a: 30, k: 30 }, { a: -24, k: 6 }], arms: [{ a: 60, e: 60 }, { a: -78, e: -30 }] }),
    bar_swing: () => ({ lean: 18, bob: 6, ht: 6, legs: [{ a: 40, k: 40 }, { a: -30, k: 2 }], arms: [{ a: 20, e: 60 }, { a: 98, e: 4 }] }),
    bar_low_wind: () => ({ lean: 4, bob: 4, ht: 4, legs: STANCE, arms: [{ a: 50, e: 80 }, { a: 150, e: 40 }] }),
    bar_low: () => ({ lean: 36, bob: 14, ht: 14, legs: [{ a: 50, k: 60 }, { a: -30, k: 6 }], arms: [{ a: 40, e: 60 }, { a: 60, e: -10 }] }),
    bar_thrust: () => ({ lean: 20, bob: 7, ht: 6, legs: FRONT_STANCE, arms: [{ a: 50, e: 60 }, { a: 82, e: -2 }] }),
  });
  // the boxer's shuffle: guard held, light steps (move with go: { gait: "walk", cycle: "shuffle" }); bounce = the same on the spot
  CYCLE.shuffle = (ph) => {
    const th = ph * 2 * Math.PI;
    return { lean: 8, bob: 4 + 1.6 * Math.abs(Math.sin(th)), ht: 6, legs: [{ a: 32 + 6 * Math.sin(th), k: 34 + 10 * Math.max(0, Math.sin(th)) }, { a: -28 + 6 * Math.sin(th), k: 4 + 12 * Math.max(0, -Math.sin(th)) }], arms: GUARD_ARMS };
  };
  CYCLE.bounce = (ph) => {
    const th = ph * 2 * Math.PI, b = Math.abs(Math.sin(th));
    return { lean: 8, bob: 5 - 2.2 * b, ht: 6, legs: [{ a: 32, k: 36 - 6 * b }, { a: -28, k: 6 - 3 * b }], arms: [{ a: 42 + 3 * Math.sin(th), e: 104 }, { a: 28, e: 142 - 4 * Math.sin(th) }] };
  };

  // ================================================================ H2-E023 (karate sensei, Okabe Dojo, 2026-10-31)
  // Body: gi (karate jacket: crossed lapels, wide sleeves to mid-forearm, hem at the upper thigh; `torn`), karate_belt (square
  // knot at the front + two tails, drawn over the garment and under the near sleeve; `edge` = worn tips), forearm_guards,
  // shin_guards (foam pads), splint (taped ruler on one hand, `hand` 0 default), tabard (cleaner's tabard, open sides), pill_tin
  // (small tin on a cord), wrist_tape (white tape wound round one wrist, `hand` 1 default). Props: staff (wooden bo, ≈ 1.8 m;
  // `broken` = the snapped hoe pole), wine_bottle (held by the neck), car_battery (two-handed), bike_lamp (red rear lamp, glows).
  // Hair: curly_bun (women's set v2 — Ines), soft_crop (women's set v2 — Agnes). EXPR kiai. Poses: sanchin_*, referee_*,
  // arm_lock, breakfall_1..3, lie_back_load / lie_back_kick, staff_*, hand_on_shoulder_walk; cycles sanchin, breakfall,
  // hand_on_shoulder_walk.
  {
    const strip = (a, b, w) => { const v = sub(b, a), l = Math.hypot(v[0], v[1]) || 1, nn = mul([-v[1] / l, v[0] / l], w / 2); return `M${P(add(a, nn))} L${P(add(b, nn))} L${P(sub(b, nn))} L${P(sub(a, nn))} Z`; };
    const GARMENTS = ["gi", "jacket"];
    Object.assign(BODY, {
      // karate gi jacket. a = { type: "gi", color? (#f3f1ea), torn?: true (near sleeve ripped off below the elbow, ragged hem) }
      gi: {
        make: (F, a, g) => {
          const fill = a.color || "#f3f1ea";
          const sl = () => ({ ink: el("path", { fill: "none", stroke: INK, "stroke-width": 8.2, "stroke-linecap": "round", "stroke-linejoin": "round" }, g), col: el("path", { fill: "none", stroke: fill, "stroke-width": 6, "stroke-linecap": "round", "stroke-linejoin": "round" }, g) });
          const back = sl();
          const torso = el("path", { fill, stroke: INK, "stroke-width": 1.3, "stroke-linejoin": "round" }, g);
          const lap = el("path", { fill, stroke: INK, "stroke-width": 0.85, "stroke-linejoin": "round" }, g);
          const front = sl();
          const rag = el("path", { fill, stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g);
          return { sleeves: [back, front], torso, lap, rag };
        },
        draw: (o, J, a) => {
          const u = J.up, perp = [-u[1], u[0]], side = J.view === "side", back = J.view === "back", torn = !!a.torn;
          const w1 = side ? 4.6 : 6.8, w2 = side ? 5.8 : 7.8;
          const top = add(J.sh, mul(u, 1.6)), bot = add(J.hip, mul(u, -7.5));
          const tl = add(top, mul(perp, -w1)), tr = add(top, mul(perp, w1)), br = add(bot, mul(perp, w2)), bl = add(bot, mul(perp, -w2));
          const hem = torn ? ` L${P(add(add(bot, mul(perp, w2 * 0.45)), mul(u, 2.2)))} L${P(add(add(bot, mul(perp, w2 * 0.1)), mul(u, -0.6)))} L${P(add(add(bot, mul(perp, -w2 * 0.3)), mul(u, 2.8)))} L${P(add(add(bot, mul(perp, -w2 * 0.62)), mul(u, 0.4)))} L${P(add(bl, mul(u, 1.8)))}` : ` L${P(bl)}`;
          o.torso.setAttribute("d", `M${P(tl)} Q${P(add(top, mul(u, 1.4)))} ${P(tr)} L${P(br)}${hem} Z`);
          // lapels: the collar band crossing into a V (front), one diagonal over the chest (side), a band round the nape (back)
          const at = (k, s) => add(lerpP(top, bot, k), mul(perp, s * lerp(w1, w2, k)));
          if (back) o.lap.setAttribute("d", strip(add(top, mul(perp, -2.8)), add(top, mul(perp, 2.8)), 2));
          else if (side) o.lap.setAttribute("d", strip(add(add(J.neck, mul(u, -1.2)), mul(perp, 1.4)), at(0.55, 0.98), 2.5));
          else o.lap.setAttribute("d", `${strip(add(top, mul(perp, 3.2)), at(0.38, -0.2), 2.4)} ${strip(add(top, mul(perp, -3.2)), at(0.6, 0.86), 2.5)}`);
          [0, 1].forEach((i) => {
            const s0 = side ? J.sh : add(J.sh, mul(perp, (i === 0 ? -1 : 1) * w1 * 0.75));
            const short = torn && i === 1, end = lerpP(J.elbow[i], J.hand[i], short ? 0.12 : 0.5);
            const d = `M${P(s0)} L${P(J.elbow[i])} L${P(end)}`;
            o.sleeves[i].ink.setAttribute("d", d); o.sleeves[i].col.setAttribute("d", d);
          });
          if (torn) { // the ripped sleeve end: a ragged flap hanging off it
            const e = J.elbow[1], E = lerpP(e, J.hand[1], 0.12), v = sub(E, e), l = Math.hypot(v[0], v[1]) || 1, dv = mul(v, 1 / l), nv = [-dv[1], dv[0]];
            const q = (x, y) => add(add(E, mul(dv, x)), mul(nv, y));
            o.rag.setAttribute("d", `M${P(q(-1, 3))} L${P(q(2.6, 2.2))} L${P(q(1.2, 0.8))} L${P(q(3.6, -0.4))} L${P(q(1, -1.4))} L${P(q(2.2, -2.8))} L${P(q(-1, -3))} Z`);
          } else o.rag.setAttribute("d", "");
        },
      },
      // karate belt round the waist: a = { type: "karate_belt", color? (#1b1b1d), edge?: "<colour>" (worn tips + edges) }.
      // Drawn over the gi / jacket / tunic torso but under the near sleeve (the arm passes in front of it).
      karate_belt: {
        make: (F, a, g) => {
          const c = a.color || "#1b1b1d";
          return { g, band: el("path", { fill: c, stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, g), tails: el("path", { fill: c, stroke: INK, "stroke-width": 0.85, "stroke-linejoin": "round" }, g), tips: el("path", { fill: a.edge || "none", stroke: a.edge ? INK : "none", "stroke-width": 0.6, "stroke-linejoin": "round" }, g), knot: el("path", { fill: c, stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, g), wear: el("path", { fill: "none", stroke: a.edge || "none", "stroke-width": 0.55, "stroke-linecap": "round", opacity: 0.9 }, g) };
        },
        draw: (o, J, a, st, F) => {
          if (!o.placed && F) { // tuck under the near sleeve of the garment it is tied over
            o.placed = true;
            const G = F.acc.find((x) => GARMENTS.includes(x.a.type) && x.o.sleeves);
            if (G) G.g.insertBefore(o.g, G.o.sleeves[1].ink);
          }
          const u = J.up, perp = [-u[1], u[0]], side = J.view === "side", back = J.view === "back";
          const c = add(J.hip, mul(u, 3.6)), hw = side ? 6 : 8.1, hh = 1.55;
          o.band.setAttribute("d", quadAt(u, perp, c, hw, hh));
          const ex = (q, x, y) => add(add(q, mul(perp, x)), mul(u, y));
          if (o.wear) o.wear.setAttribute("d", a.edge ? `M${P(ex(c, -hw + 0.5, -hh + 0.3))} L${P(ex(c, -hw * 0.55, -hh + 0.3))} M${P(ex(c, hw * 0.35, hh - 0.3))} L${P(ex(c, hw - 0.5, hh - 0.3))}` : ""); // a little fraying, not a stripe
          if (back) { o.knot.setAttribute("d", ""); o.tails.setAttribute("d", ""); o.tips.setAttribute("d", ""); return; }
          const k = side ? ex(c, hw - 0.9, 0) : ex(c, 0.4, 0);
          const t1 = side ? [ex(k, 0.4, -1), ex(k, 2.8, -9.2)] : [ex(k, -0.9, -1), ex(k, -3.2, -9.4)];
          const t2 = side ? [ex(k, -0.6, -1), ex(k, 0.4, -8)] : [ex(k, 0.9, -1), ex(k, 3.4, -8.4)];
          o.tails.setAttribute("d", `${strip(t1[0], t1[1], 2.5)} ${strip(t2[0], t2[1], 2.5)}`);
          o.tips.setAttribute("d", a.edge ? `${strip(lerpP(t1[0], t1[1], 0.68), t1[1], 2.5)} ${strip(lerpP(t2[0], t2[1], 0.66), t2[1], 2.5)}` : "");
          o.knot.setAttribute("d", quadAt(u, perp, k, 1.45, 1.75));
        },
      },
      // foam sparring pads on both forearms: a = { type: "forearm_guards", color? }
      forearm_guards: {
        make: (F, a, g) => ({ p: [thick(g, a.color || "#232326", 5.4, 3.6), thick(g, a.color || "#232326", 5.4, 3.6)] }),
        draw: (o, J) => [0, 1].forEach((i) => setD(o.p[i], `M${P(lerpP(J.elbow[i], J.hand[i], 0.4))} L${P(lerpP(J.elbow[i], J.hand[i], 0.84))}`)),
        over: true,
      },
      // foam shin + instep pads on both legs: a = { type: "shin_guards", color? }
      shin_guards: {
        make: (F, a, g) => ({ p: [thick(g, a.color || "#232326", 5.6, 3.8), thick(g, a.color || "#232326", 5.6, 3.8)] }),
        draw: (o, J) => [0, 1].forEach((i) => setD(o.p[i], `M${P(lerpP(J.knee[i], J.foot[i], 0.14))} L${P(lerpP(J.knee[i], J.foot[i], 0.9))} L${P(lerpP(J.foot[i], J.toe[i], 0.62))}`)),
        over: true,
      },
      // a wooden ruler taped along the forearm into the hand: a = { type: "splint", hand?: 0 (default: the hand that does NOT hold props) }
      splint: {
        make: (F, a, g) => ({ r: el("path", { fill: "#e3c48c", stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g), t: el("path", { fill: "#f6f5f0", stroke: INK, "stroke-width": 0.6, "stroke-linejoin": "round" }, g) }),
        draw: (o, J, a) => {
          const i = a.hand ?? 0, e = J.elbow[i], h = J.hand[i], v = sub(h, e), l = Math.hypot(v[0], v[1]) || 1, d = mul(v, 1 / l);
          const A = lerpP(e, h, 0.28), B = add(h, mul(d, 3.4));
          o.r.setAttribute("d", strip(A, B, 2.3));
          o.t.setAttribute("d", [0.12, 0.5, 0.86].map((k) => { const c = lerpP(A, B, k); return strip(add(c, mul(d, -0.9)), add(c, mul(d, 0.9)), 3.7); }).join(" "));
        },
        over: true,
      },
      // cleaner's tabard: a front and a back panel joined over the shoulders, open at the sides: a = { type: "tabard", color? }
      tabard: {
        make: (F, a, g) => ({ p: el("path", { fill: a.color || "#b9a3d6", stroke: INK, "stroke-width": 1.2, "stroke-linejoin": "round" }, g) }),
        draw: (o, J) => {
          const u = J.up, perp = [-u[1], u[0]], side = J.view === "side";
          const top = add(J.sh, mul(u, 1.4)), bot = add(J.hip, mul(u, -6));
          const q = (b, x, y) => add(add(b, mul(perp, x)), mul(u, y));
          if (side) { // front panel ahead of the body line, back panel behind it, the gap = the open side
            o.p.setAttribute("d", `M${P(q(top, 0.6, 0))} L${P(q(top, 4.4, -0.6))} L${P(q(bot, 5.4, 0))} L${P(q(bot, 0.9, 0))} Z M${P(q(top, -0.6, 0))} L${P(q(top, -4.4, -0.6))} L${P(q(bot, -5.2, 0))} L${P(q(bot, -0.9, 0))} Z M${P(q(top, -4.2, -0.3))} Q${P(q(top, 0, 1.6))} ${P(q(top, 4.2, -0.3))} L${P(q(top, 3.6, -1.6))} Q${P(q(top, 0, 0.2))} ${P(q(top, -3.6, -1.6))} Z`);
            return;
          }
          const w = 6.2, nk = J.view === "back" ? "" : ` L${P(q(top, -2.8, 0))} Q${P(q(top, 0, -4))} ${P(q(top, 2.8, 0))}`;
          o.p.setAttribute("d", `M${P(q(top, -w, 0))}${nk} L${P(q(top, w, 0))} L${P(q(bot, w + 0.6, 0))} L${P(q(bot, -w - 0.6, 0))} Z`);
        },
      },
      // a small round-cornered tin on a cord round the neck: a = { type: "pill_tin", color? (#c9cfd4), cord? }
      pill_tin: {
        make: (F, a, g) => ({ cord: el("path", { fill: "none", stroke: a.cord || "#3a3f44", "stroke-width": 0.8, "stroke-linecap": "round" }, g), tin: el("rect", { width: 3.8, height: 2.8, rx: 0.9, fill: a.color || "#c9cfd4", stroke: INK, "stroke-width": 0.8 }, g), lid: el("path", { fill: "none", stroke: "#8e959b", "stroke-width": 0.5 }, g) }),
        draw: (o, J) => {
          const n = J.neck, tip = add(J.sh, [J.view === "side" ? 2.6 : 0, 8.6]);
          if (J.view === "back") { o.cord.setAttribute("d", `M${P(add(n, [-4, 0.4]))} Q${P(add(n, [0, -1.6]))} ${P(add(n, [4, 0.4]))}`); o.tin.setAttribute("opacity", 0); o.lid.setAttribute("d", ""); return; }
          o.cord.setAttribute("d", `M${P(add(n, [-3.4, 0.6]))} L${P(tip)} L${P(add(n, [3.4, 0.6]))}`);
          o.tin.setAttribute("opacity", 1); o.tin.setAttribute("x", n2(tip[0] - 1.9)); o.tin.setAttribute("y", n2(tip[1] - 0.2));
          o.lid.setAttribute("d", `M${n2(tip[0] - 1.5)},${n2(tip[1] + 0.8)} L${n2(tip[0] + 1.5)},${n2(tip[1] + 0.8)}`);
        },
      },
      // white tape wound round one wrist (Kai's bite, hidden under it): a = { type: "wrist_tape", hand?: 1, color? }
      wrist_tape: {
        make: (F, a, g) => ({ t: el("path", { fill: a.color || "#fbfaf6", stroke: INK, "stroke-width": 0.85, "stroke-linejoin": "round" }, g), w: el("path", { fill: "none", stroke: "#9a9890", "stroke-width": 0.45, "stroke-linecap": "round" }, g) }),
        draw: (o, J, a) => {
          const i = a.hand ?? 1, e = J.elbow[i], h = J.hand[i], v = sub(h, e), l = Math.hypot(v[0], v[1]) || 1, d = mul(v, 1 / l), nv = [-d[1], d[0]];
          const A = lerpP(e, h, 0.46), B = lerpP(e, h, 0.86);
          o.t.setAttribute("d", strip(A, B, 4.6));
          o.w.setAttribute("d", [0.3, 0.62].map((k) => { const c = lerpP(A, B, k); return `M${P(add(add(c, mul(nv, 2.2)), mul(d, -0.6)))} L${P(add(add(c, mul(nv, -2.2)), mul(d, 0.6)))}`; }).join(" "));
        },
        over: true,
      },
      // one jacket sleeve soaked dark (the bitten man at the gate; never red): list it after the jacket.
      // a = { type: "sleeve_stain", hand?: 1 (the near arm), color? (#4a2f2a) }
      sleeve_stain: {
        make: (F, a, g) => ({ s: thick(g, a.color || "#4a2f2a", 6.2, 4) }),
        draw: (o, J, a) => {
          const i = a.hand ?? 1, perp = [-J.up[1], J.up[0]], s0 = J.view === "side" ? J.sh : add(J.sh, mul(perp, (i === 0 ? -1 : 1) * 4.8));
          setD(o.s, `M${P(s0)} L${P(J.elbow[i])} L${P(lerpP(J.elbow[i], J.hand[i], 0.78))}`);
        },
      },
    });

    // ---- props
    // wooden bo staff ≈ 1.8 m (100 units), hand 1. Held in the staff poses (staff_*: pose `aim` = the rear forearm, so the staff runs
    // on along it; the other hand lands ON the staff by `grip2`) it reaches 68 units past the fist and 32 behind it; in any other
    // pose it stands upright beside the body, foot on the floor (carried like a pole). o = { color? (#a8743e), broken?: true (the
    // snapped hoe pole, Day 39: weathered, 80 units, a splintered end) }
    // o.plate = "#hex" | true (H2-E018, 2026-11-06): a steel signpost — a flat plain sign plate (solid colour, thin white rim, no
    // text) on the business end; carried (non-staff poses) it stands plate UP, the bare foot of the post on the floor.
    PROPS.staff = (g, o) => {
      const br = o && o.broken, col = (o && o.color) || (br ? "#8f7350" : "#a8743e"), T = br ? 50 : 68, B = o && o.plate ? 46 : 32;
      const plt = o && o.plate ? (typeof o.plate === "string" ? o.plate : "#2f8a4c") : null;
      const S = el("g", {}, g);
      pole(S, `M0,${-B} L0,${T}`, col, 3.6, 2.2);
      el("path", { d: `M0.5,${-B + 3} L0.5,${T - 3}`, stroke: shadeOf(col, 1.25), "stroke-width": 0.5, "stroke-linecap": "round", opacity: 0.8 }, S);
      if (br) el("path", { d: `M-1.6,${T - 1} L-0.8,${T + 3.6} L0,${T + 0.6} L0.7,${T + 4.4} L1.6,${T - 0.6} Z`, fill: "#e8d2a6", stroke: INK, "stroke-width": 0.6, "stroke-linejoin": "round" }, S);
      if (plt) {
        el("rect", { x: -12, y: T - 21, width: 24, height: 22, rx: 1.2, fill: plt, stroke: INK, "stroke-width": 1.3, "stroke-linejoin": "round" }, S);
        el("rect", { x: -9.6, y: T - 18.6, width: 19.2, height: 17.2, rx: 0.8, fill: "none", stroke: "#f1f1e8", "stroke-width": 1.1 }, S);
      }
      g.__place = (J, st) => {
        const pr = (st && st.prop && typeof st.prop === "object" && st.prop.type === "staff" ? st.prop : o) || {}, i = pr.hand ?? 1, h = J.hand[i], e = J.elbow[i], sc = pr.scale || 1;
        if (J.aim != null && i === 1) { // a staff technique: along the forearm
          const ang = Math.atan2(h[1] - e[1], h[0] - e[0]) / D2R - 90 + (pr.rot || 0);
          g.setAttribute("transform", `translate(${P(h)}) rotate(${n2(ang)}) scale(${n2(sc)})`); S.setAttribute("transform", "");
        } else { // carried: standing beside the body, the top leaning forward clear of the face (`tilt`, deg), the foot ≈ on the floor
          const tl = pr.tilt ?? 16, foot = -h[1] / Math.cos(tl * D2R) / sc;
          g.setAttribute("transform", `translate(${P(h)}) rotate(${n2(tl + (pr.rot || 0))}) scale(${n2(sc)})`);
          S.setAttribute("transform", plt ? `rotate(180) translate(0,${n2(Math.max(21 - T, Math.min(B, B - foot)))})` : `translate(0,${n2(Math.min(0, foot - T))})`);
        }
        return true;
      };
    };
    // dark green wine bottle held by the neck (forearm frame: the body hangs on past the fist — swing it like a club)
    PROPS.wine_bottle = (g, o) => {
      const c = (o && o.color) || "#1f4a2a";
      el("path", { d: "M-0.9,-3.6 L0.9,-3.6 L1,6 C3.4,7.6 3.6,9 3.6,10.6 L3.6,24 C3.6,25.2 -3.6,25.2 -3.6,24 L-3.6,10.6 C-3.6,9 -3.4,7.6 -1,6 Z", fill: c, stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g);
      el("path", { d: "M-1.05,-3.6 L1.05,-3.6 L1.05,-1 L-1.05,-1 Z", fill: "#5a1f24", stroke: INK, "stroke-width": 0.5 }, g);
      el("path", { d: "M2.2,11.6 L2.2,22", stroke: "#6f9a74", "stroke-width": 0.7, "stroke-linecap": "round", opacity: 0.8 }, g);
    };
    // car battery: a black box, two terminals (red + / grey −) and a strap handle, carried in both hands (screen-up, CARRY both)
    PROPS.car_battery = (g) => {
      el("path", { d: "M-9.6,-0.6 C-6,-5.6 6,-5.6 9.6,-0.6", fill: "none", stroke: INK, "stroke-width": 1.4, "stroke-linecap": "round" }, g);
      el("path", { d: "M-10.4,0 L10.4,0 L10.4,12.6 L-10.4,12.6 Z", fill: "#202224", stroke: INK, "stroke-width": 1, "stroke-linejoin": "round" }, g);
      el("path", { d: "M-10.4,0 L10.4,0 L10.4,2 L-10.4,2 Z", fill: "#3a3d40", stroke: INK, "stroke-width": 0.6 }, g);
      el("path", { d: "M-7.4,0 L-7.4,-1.8 L-4.6,-1.8 L-4.6,0 Z", fill: "#c8102e", stroke: INK, "stroke-width": 0.6 }, g);
      el("path", { d: "M4.6,0 L4.6,-1.8 L7.4,-1.8 L7.4,0 Z", fill: "#8e959b", stroke: INK, "stroke-width": 0.6 }, g);
    };
    // a small red bike rear lamp held up, glowing (o.off = dark)
    PROPS.bike_lamp = (g, o) => {
      const on = !(o && o.off);
      if (on) { el("circle", { cx: 0, cy: -3.6, r: 9, fill: "#ff3b2f", opacity: 0.14 }, g); el("circle", { cx: 0, cy: -3.6, r: 5, fill: "#ff3b2f", opacity: 0.28 }, g); }
      el("path", { d: "M-1.8,-0.4 L1.8,-0.4 L1.8,-6.8 C1.8,-8 -1.8,-8 -1.8,-6.8 Z", fill: "#1c1d1f", stroke: INK, "stroke-width": 0.7, "stroke-linejoin": "round" }, g);
      el("path", { d: "M-1.1,-1.4 L1.1,-1.4 L1.1,-6.4 C1.1,-7.1 -1.1,-7.1 -1.1,-6.4 Z", fill: on ? "#ff4a3a" : "#7a2a26", stroke: "none" }, g);
      if (on) el("path", { d: "M-0.4,-5.8 L-0.4,-2.4", stroke: "#ffd0c8", "stroke-width": 0.6, "stroke-linecap": "round" }, g);
    };
    PROP_UPRIGHT.add("car_battery"); PROP_UPRIGHT.add("bike_lamp"); // screen-up wherever they are held

    // ---- hair (women's set v2: ONE outline each)
    const scal = (cx, cy, rx, ry, a0, a1, n, k) => { let d = ""; for (let i = 1; i <= n; i++) { const a = (a0 + (a1 - a0) * (i / n)) * D2R, p = [cx + rx * Math.cos(a), cy + ry * Math.sin(a)], ch = (Math.abs(a1 - a0) * D2R / n) * (rx + ry) / 2; d += ` A${n2(ch * (k || 0.6))},${n2(ch * (k || 0.6))} 0 0,1 ${P(p)}`; } return d; };
    const ept = (E, a) => [E[0] + E[2] * Math.cos(a * D2R), E[1] + E[3] * Math.sin(a * D2R)];
    const curl = (pts) => pts.map(([x, y]) => `M${n2(x)},${n2(y)} c0.8,-1.2 2.1,-1 2.5,0.2`).join(" ");
    {
      // curly_bun (Ines): dark curly hair, scalloped all round the hairline, pulled up into a round curly bun high on the crown
      // (side: a little behind the top; front / back: centred), a loose curl at the temple
      // the bun joins the cap where the two outlines cross (found by sampling), so the outline stays ONE seamless shape
      const inE = (E, p) => ((p[0] - E[0]) / E[2]) ** 2 + ((p[1] - E[1]) / E[3]) ** 2 < 1;
      const join = (cap, bun) => {
        let a1 = 270, a2 = 270, b1 = 180, b2 = 360;
        for (let a = 180; a <= 270; a += 0.5) if (inE(bun, ept(cap, a))) { a1 = a; break; }
        for (let a = 360; a >= 270; a -= 0.5) if (inE(bun, ept(cap, a))) { a2 = a; break; }
        for (let b = 90; b <= 270; b += 0.5) if (!inE(cap, ept(bun, b))) { b1 = b; break; }
        for (let b = 450; b >= 270; b -= 0.5) if (!inE(cap, ept(bun, b))) { b2 = b; break; }
        return [a1, b1, b2, a2];
      };
      const sCap = [0, -0.4, 11.2, 11], sBun = [-2.6, -14.4, 6, 5.6], fCap = [0, -0.6, 11.3, 11.1], fBun = [0, -15.4, 6, 5.4];
      const [sa1, sb1, sb2, sa2] = join(sCap, sBun), [fa1, fb1, fb2, fa2] = join(fCap, fBun);
      const top = (cap, bun, a0, A1, B1, B2, A2, a3) => ` L${P(ept(cap, a0))}` + scal(...cap, a0, A1, Math.max(2, Math.round((A1 - a0) / 13))) + ` L${P(ept(bun, B1))}` + scal(...bun, B1, B2, 10) + ` L${P(ept(cap, A2))}` + scal(...cap, A2, a3, Math.max(2, Math.round((a3 - A2) / 13)));
      const sideD = "M-9.6,2.8" + top(sCap, sBun, 166, sa1, sb1, sb2, sa2, 344) +
        " C12.4,-1.6 11.6,1 10,0.2 C8.6,-4.4 5.2,-6.8 1.4,-6.6 C-1.8,-6.4 -3.8,-4.6 -4.6,-1.8 C-5.2,0.2 -6.6,2 -8.2,5.6 A10,10 0 0,1 -9.6,2.8 Z";
      const frontD = "M-9.8,3.4" + top(fCap, fBun, 166, fa1, fb1, fb2, fa2, 374) + " L9.8,3.4 C9,-1.6 6.4,-6.2 0,-6.6 C-6.4,-6.2 -9,-1.6 -9.8,3.4 Z";
      const backD = "M-10.4,1.6" + top(fCap, fBun, 166, fa1, fb1, fb2, fa2, 374) + " L10.4,1.6 C9.4,7.4 4.6,10.4 0,10.4 C-4.6,10.4 -9.4,7.4 -10.4,1.6 Z";
      HAIR.curly_bun = {
        side: sideD, front: frontD, back: backD,
        lines: {
          side: curl([[-6.2, -16], [-2.8, -18.4], [-4.6, -12.8], [-0.8, -13.6], [-7.6, -4.6], [-6.4, -9], [-1.6, -9.6], [3.4, -9.4]]) + ` M${P(ept(sBun, 140))} Q-3.2,-9.4 ${P(ept(sBun, 40))}`,
          front: curl([[-3.8, -17.4], [0.4, -18.8], [-1.8, -14], [-7.8, -3.6], [5.6, -4.4], [-5, -8.8], [2.4, -9.4]]) + ` M${P(ept(fBun, 140))} Q0,-10.8 ${P(ept(fBun, 40))}`,
          back: curl([[-3.8, -17.4], [0.4, -18.8], [-1.8, -14], [-7, -2], [4.4, -2.6], [-5.4, -7.4], [2, -8], [-1.6, 1.6]]) + ` M${P(ept(fBun, 140))} Q0,-10.8 ${P(ept(fBun, 40))}`,
        },
      };
    }
    {
      // soft_crop (Agnes): very short silver hair close to the head, soft rounded waves over the top, the front lifted and swept
      // back off the brow (no fringe), the ear and a tapered nape showing
      const sC = [0, -0.6, 10.9, 10.8], fC = [0, -0.6, 11, 10.9];
      HAIR.soft_crop = {
        side: `M-8.8,4.8 L${P(ept(sC, 160))}` + scal(...sC, 160, 318, 6, 0.8) + " C10.6,-6.8 9.4,-5.6 8.4,-6.2 C6,-7.2 3.4,-6.8 1.8,-5.4 C0.4,-4.2 -1.4,-3.4 -3,-3.6 C-4.6,-2 -5.8,1.4 -6.6,5.6 A10,10 0 0,1 -8.8,4.8 Z",
        front: `M-9.4,1.6 L${P(ept(fC, 168))}` + scal(...fC, 168, 372, 8, 0.8) + " L9.4,1.6 C8.6,-3 6.6,-6 3,-6.6 C0.4,-7.6 -4.2,-7.6 -6.6,-5.8 C-8.4,-4.2 -9,-1.6 -9.4,1.6 Z",
        back: `M-10.4,0.8 L${P(ept(fC, 168))}` + scal(...fC, 168, 372, 8, 0.8) + " L10.4,0.8 C9.6,6.8 4.8,10.3 0,10.3 C-4.8,10.3 -9.6,6.8 -10.4,0.8 Z",
        lines: {
          side: "M7.2,-8.4 C4.4,-10.8 0,-11 -3.4,-9.2 M5.2,-6.6 C2.6,-8.4 -0.6,-8.6 -3.6,-7 M-5.6,-6.4 C-6.8,-3.6 -7.2,-0.6 -7,2.2",
          front: "M3,-6.6 C2,-9.4 -1,-10.6 -4.4,-10 M3,-6.6 C5.4,-8.6 7.8,-8.2 8.6,-6 M-6.4,-6 C-7.4,-3.6 -8,-1.4 -8.2,0.8",
          back: "M-6,-8 C-2,-10.4 2,-10.4 6,-8 M-7.2,-3 C-2.4,-5.2 2.4,-5.2 7.2,-3 M-5.4,1.8 C-1.8,0.8 1.8,0.8 5.4,1.8",
        },
      };
    }

    // ---- face: the kiai shout (eyes screwed up, mouth wide open)
    EXPR.kiai = { eyes: "squint", mouth: "open", mouthK: 1.55, noBlink: true };

    // ---- poses (side view, facing right; limb 0 = lead, limb 1 = rear)
    const SAN_LEGS = [{ a: 14, k: 24 }, { a: -11, k: 16 }]; // sanchin dachi: short stance, knees bent and drawn in
    const SAN_MID = [{ a: 12, k: 24 }, { a: 4, k: 22 }]; // mid-step: the feet pass close, knees in
    const KAMAE = [{ a: 34, e: 104 }, { a: 22, e: 118 }]; // both forearms up, fists at shoulder height, elbows a fist from the ribs
    const HK = { a: -38, e: 104 }; // hikite: fist pulled back to the hip
    const STAFF_T = 68, STAFF_B = -32; // bo reach past / behind the rear fist (PROPS.staff)
    // a staff pose: the bo runs along the rear (prop) forearm — `aim` = that forearm, the other hand ON the staff at `along`
    // units (+ ahead of the rear fist, − behind it toward the back end); reachTip = the striking end (stage step-in, reach-check)
    const staffPose = (p, along, tip) => { const r = p.arms[1]; return Object.assign(p, { aim: 90 - (r.a + (r.e || 0)), grip2: [along, 0], elbow2: p.elbow2 || "down", reachTip: tip ?? STAFF_T }); };
    const mixP = (A, B, u) => {
      const L1 = (a, b) => a + (b - a) * u, num = (k) => L1(A[k] || 0, B[k] || 0);
      return { lean: num("lean"), bob: num("bob"), ht: num("ht"), rot: num("rot"), lift: num("lift"), pivot: A.pivot || B.pivot ? lerpP(A.pivot || [0, 0], B.pivot || [0, 0], u) : undefined,
        legs: [0, 1].map((i) => ({ a: L1(A.legs[i].a, B.legs[i].a), k: L1(A.legs[i].k || 0, B.legs[i].k || 0) })),
        arms: [0, 1].map((i) => ({ a: L1(A.arms[i].a, B.arms[i].a), e: L1(A.arms[i].e || 0, B.arms[i].e || 0) })) };
    };
    // keyframed loop through poses: keys = [[ph, pose], …] (ph 0..1, the last key at 1 = the first again for a loop)
    const keyed = (keys, ph) => {
      ph = ((ph % 1) + 1) % 1;
      for (let i = 1; i < keys.length; i++) if (ph <= keys[i][0]) { const [a, A] = keys[i - 1], [b, B] = keys[i]; return mixP(A, B, smooth((ph - a) / (b - a || 1))); }
      return mixP(keys[keys.length - 1][1], keys[keys.length - 1][1], 0);
    };
    Object.assign(POSE, {
      // Sanchin, the master's kata (the mystery's signature): ready in kamae, the short inward-knee step with both fists
      // chambered, the slow straight punch (other fist at the hip), the turn (seen front-on, arms in kamae)
      sanchin_ready: () => ({ lean: 0, bob: 5, ht: 2, legs: SAN_LEGS, arms: KAMAE }),
      sanchin_step: () => ({ lean: 0, bob: 6, ht: 2, legs: SAN_MID, arms: [HK, HK] }),
      sanchin_strike: () => ({ lean: 2, bob: 5, ht: 2, legs: SAN_LEGS, arms: [HK, { a: 84, e: 2 }] }),
      sanchin_turn: () => ({ view: "front", bob: 5, legs: [{ a: 3, k: -12 }, { a: 3, k: -12 }], arms: [{ a: 30, e: 136 }, { a: 30, e: 136 }] }),
      // the referee's "Matte!": the lead arm raised (ready), then chopped down flat between the fighters (stop)
      referee_ready: () => ({ lean: -2, legs: [{ a: 10, k: 4 }, { a: -10, k: 2 }], arms: [{ a: 150, e: 6 }, { a: -8, e: 12 }] }),
      referee_stop: () => ({ lean: 6, ht: 4, legs: [{ a: 14, k: 8 }, { a: -12, k: 2 }], arms: [{ a: 84, e: -6 }, { a: -10, e: 14 }] }),
      // arm lock: the lead forearm hooks over the other's arm, the rear hand clamps the wrist to the chest (+ grip on the arm)
      arm_lock: () => ({ lean: 14, bob: 4, ht: 6, legs: [{ a: 24, k: 22 }, { a: -24, k: 4 }], arms: [{ a: 70, e: 98 }, { a: 52, e: 74 }] }),
      // breakfall (zenpo kaiten ukemi): dive onto the lead arm, roll over the shoulder, come up slapping the floor
      breakfall_1: () => ({ lean: 62, bob: 24, ht: 26, legs: [{ a: 54, k: 122 }, { a: -50, k: 22 }], arms: [{ a: 22, e: 30 }, { a: 10, e: 44 }] }),
      breakfall_2: () => ({ lean: 128, bob: 12, ht: 30, legs: [{ a: 165, k: 140 }, { a: 150, k: 130 }], arms: [{ a: 30, e: 60 }, { a: 10, e: 80 }] }),
      breakfall_3: () => ({ lean: 10, bob: 23, ht: 2, legs: [{ a: 88, k: 88 }, { a: 0, k: 90 }], arms: [{ a: -42, e: 0 }, { a: 40, e: 50 }] }),
      // on his back, feet up between him and the attacker: knees pulled in (load), then a heel driven out low into the knees /
      // hips of one bending over him (kick; pt "knee"). Like lie_back the actor's x is the FEET end (the head lies ≈ 75 units
      // behind it): put the attacker's x ≈ 0–8 units past it, the kick reaches about the actor's own x.
      lie_back_load: () => ({ lean: 0, rot: -90, pivot: [0, 0], lift: -2, ht: 10, legs: [{ a: 100, k: 66 }, { a: 86, k: 56 }], arms: [{ a: 84, e: 40 }, { a: 100, e: 30 }] }),
      lie_back_kick: () => ({ lean: 0, rot: -90, pivot: [0, 0], lift: -2, ht: 10, legs: [{ a: 28, k: 0 }, { a: 92, k: 64 }], arms: [{ a: 84, e: 40 }, { a: 100, e: 30 }] }),
      // bo staff (prop staff in hand 1): ready (chudan, tip at chest height), the low sweep at the knees (wind: cocked back low),
      // the butt (back) end jabbed up into a face, the straight thrust, the overhead chop onto a head (wind: raised behind the head)
      staff_ready: () => staffPose({ lean: 8, bob: 6, ht: 4, legs: [{ a: 32, k: 32 }, { a: -28, k: 4 }], arms: [{ a: 30, e: 60 }, { a: -14, e: 112 }] }, 13),
      staff_sweep_wind: () => staffPose({ lean: -8, bob: 6, ht: -2, legs: [{ a: 26, k: 24 }, { a: -26, k: 10 }], arms: [{ a: 0, e: 0 }, { a: -40, e: -30 }] }, -12),
      staff_sweep: () => staffPose({ lean: 30, bob: 18, ht: 12, legs: [{ a: 50, k: 62 }, { a: -30, k: 6 }], arms: [{ a: 0, e: 0 }, { a: 36, e: 40 }] }, -12),
      staff_butt: () => staffPose({ lean: 14, bob: 5, ht: 4, legs: [{ a: 36, k: 30 }, { a: -30, k: 2 }], arms: [{ a: 0, e: 0 }, { a: 80, e: -120 }] }, 12, STAFF_B),
      staff_thrust: () => staffPose({ lean: 22, bob: 8, ht: 8, legs: FRONT_STANCE, arms: [{ a: 0, e: 0 }, { a: -6, e: 98 }] }, 13),
      staff_chop_wind: () => staffPose({ lean: -6, bob: 3, ht: 2, legs: [{ a: 26, k: 20 }, { a: -26, k: 6 }], arms: [{ a: 0, e: 0 }, { a: 230, e: -30 }] }, -12),
      staff_chop: () => staffPose({ lean: 10, bob: 6, ht: 6, legs: [{ a: 40, k: 40 }, { a: -32, k: 0 }], arms: [{ a: 0, e: 0 }, { a: 150, e: -60 }] }, -12),
      // single file in the dark: one hand on the shoulder of the person in front (keep them ≈ 28 units ahead)
      hand_on_shoulder_walk: () => ({ lean: 5, legs: [{ a: 5, k: 2 }, { a: -4, k: 1 }], arms: [{ a: 80, e: 2 }, { a: -6, e: 12 }] }),
    });
    // the kata at dawn, on the spot (rate ≈ 0.18–0.25: slow): step (fists to the hips) → slow punch → kamae, then the other side
    CYCLE.sanchin = (ph) => {
      const R = POSE.sanchin_ready(), S = POSE.sanchin_step(), sw = (p) => ({ ...p, legs: [p.legs[1], p.legs[0]], arms: [p.arms[1], p.arms[0]] });
      const K = POSE.sanchin_strike(), R2 = { ...R, legs: [R.legs[1], R.legs[0]] }, K2 = { ...sw(K), legs: [K.legs[1], K.legs[0]] };
      return keyed([[0, R], [0.1, S], [0.2, R], [0.36, K], [0.44, K], [0.5, R], [0.6, S], [0.7, R2], [0.86, K2], [0.92, K2], [0.96, S], [1, R]], ph);
    };
    // the breakfall as one move (rate ≈ 0.8 → one roll in 1.25 s; with go it travels forward): stand → dive → roll → slap → up
    CYCLE.breakfall = (ph) => keyed([[0, POSE.stand()], [0.2, POSE.breakfall_1()], [0.45, POSE.breakfall_2()], [0.7, POSE.breakfall_3()], [1, POSE.stand()]], Math.min(ph, 0.999));
    // walking in single file with the hand on the shoulder ahead (go: { gait: "walk", cycle: "hand_on_shoulder_walk" })
    CYCLE.hand_on_shoulder_walk = (ph, o) => { const w = CYCLE.walk(ph, o); w.arms = [{ a: 80, e: 2 }, w.arms[1]]; return w; };
  }
