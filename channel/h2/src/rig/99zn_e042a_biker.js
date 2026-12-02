  // ================================================================ H2-E042 ENGINE PASS A (rig, 2026-12-02, no motion level)
  // Outlaw Biker weapon, attire & workshop kit — guide/cast-items.md "H2-E042 items (pass A)", guide/fight-matrix.md "The bike chain".
  // Strictly additive (new names & opt-in options only — zero change on any shot that does not name them):
  //   · PROP bike_chain { color? (#24272b blackened steel), grip? (#141517), len? (36), wrap?: true (knuckle-wrapped fist), lying?: true }
  //     — forearm frame (+y along forearm, tip at 36 past fist), interlocking heavy steel links + grip-taped fist handle.
  //     WEAPON.bike_chain = { fam: "bar", len: 36 } (non-enumerable) → works with pose:"auto", fight-gen, motion-8 variety & motion-52 saddle.
  //   · PROP shotgun { look: "sawn_off", open?: true, color? } — short double-barrelled sawn-off shotgun with curved pistol-grip stock;
  //     GUN["shotgun:sawn_off"] = { muzzle: [20, -3.4], eject: [5, -4.6], kind: "shotgun" }.
  //   · PROP welding_torch { color? }, welding_goggles { color? }, wrench { look: "socket" }.
  //   · BODY biker_vest { color? (#1b1d20) } + BODY waistcoat { biker: true } — sleeveless black leather biker vest with notched lapels
  //     and boxy shoulders (Writing Rules 5.9 clean: solid colour, no badges/patches/pockets/zips; bare arms for tyre forearm guards).
  //   · BODY forearm_guards { look: "tyre" } — curved matte-black motorcycle-tyre rubber shields with wire ties.
  //   · HEADWEAR welding_goggles (resting on forehead) / welding_goggles_down (over eyes while welding).
  //   · POSES under_bumper (supine low reach up under a front bumper with knife), chain_wrap (wrapping steel chain tight round fist).
  {
    const ink42 = (g, d, fill, w, extra) => el("path", { d, fill: fill ?? "none", stroke: INK, "stroke-width": w ?? 0.85, "stroke-linejoin": "round", "stroke-linecap": "round", ...(extra || {}) }, g);
    const ln42 = (g, d, col, w, extra) => el("path", { d, fill: "none", stroke: col, "stroke-width": w, "stroke-linecap": "round", "stroke-linejoin": "round", ...(extra || {}) }, g);
    const f2 = (v) => (Math.round(v * 100) / 100).toString();

    // ---------------------------------------------------------------- 1. PROP bike_chain + WEAPON.bike_chain
    if (PROPS.bike_chain) throw new Error("H2 rig: E042 pass A prop name taken: bike_chain");
    PROPS.bike_chain = (g, o) => {
      o = o || {};
      const st = o.color || "#26292e", hi = "#6c737c", gp = o.grip || "#141517";
      if (o.wrap) {
        // heavy iron links wrapped tight around the fist / knuckles (Day 0 brawl)
        for (const [x, y, rx, ry, rot] of [[-1.6, -2.4, 2.2, 1.3, -18], [0.2, -0.4, 2.3, 1.3, 10], [-1.2, 1.8, 2.2, 1.3, -12], [0.8, 3.6, 2.1, 1.2, 18]]) {
          el("ellipse", { cx: x, cy: y, rx, ry, transform: `rotate(${rot} ${x} ${y})`, fill: "none", stroke: INK, "stroke-width": 2.1 }, g);
          el("ellipse", { cx: x, cy: y, rx, ry, transform: `rotate(${rot} ${x} ${y})`, fill: "none", stroke: st, "stroke-width": 1.1 }, g);
        }
        // short loose tail hanging 9 units from the bottom of the fist
        for (let k = 0; k < 3; k++) {
          const cy = 5.4 + k * 2.4;
          el("ellipse", { cx: (k % 2) * 0.5, cy, rx: k % 2 ? 0.9 : 1.5, ry: 1.5, fill: "none", stroke: INK, "stroke-width": 1.6 }, g);
          el("ellipse", { cx: (k % 2) * 0.5, cy, rx: k % 2 ? 0.9 : 1.5, ry: 1.5, fill: "none", stroke: st, "stroke-width": 0.85 }, g);
        }
        return;
      }
      const len = Math.max(18, Math.min(44, o.len ?? 36));
      const G = o.lying ? el("g", { transform: `translate(${f2(-len * 0.45)},-1.4) scale(1,0.5) rotate(-90)` }, g) : g;
      // grip-taped handle in the fist (-3.2 .. +4.6)
      ink42(G, "M-1.7,-3.2 L1.7,-3.2 L1.6,4.8 L-1.6,4.8 Z", gp, 0.75);
      ln42(G, "M-1.4,-1.4 L1.4,-0.6 M-1.4,0.8 L1.4,1.6 M-1.4,3 L1.4,3.8", "#35393f", 0.45);
      // heavy interlocking blackened-steel security chain links from y=5.6 out to len (tip at y=len)
      const step = 2.6, y0 = 6.0, n = Math.max(4, Math.round((len - y0 - 1.2) / step));
      const sag = o.sag ?? 0;
      for (let k = 0; k < n; k++) {
        const u = k / Math.max(1, n - 1), cy = y0 + k * step;
        const cx = sag ? Math.sin(u * Math.PI) * sag * 4.5 : (k % 2 ? 0.25 : -0.25);
        const flat = k % 2 === 0;
        const rx = flat ? 1.85 : 0.95, ry = flat ? 1.8 : 1.95;
        el("ellipse", { cx: f2(cx), cy: f2(cy), rx: f2(rx), ry: f2(ry), fill: "none", stroke: INK, "stroke-width": 1.85 }, G);
        el("ellipse", { cx: f2(cx), cy: f2(cy), rx: f2(rx), ry: f2(ry), fill: "none", stroke: st, "stroke-width": 1.0 }, G);
        if (flat) ln42(G, `M${f2(cx + 0.9)},${f2(cy - 0.9)} L${f2(cx + 1.1)},${f2(cy + 0.7)}`, hi, 0.4, { opacity: 0.85 });
      }
      // weighted end ring / shackle link at the striking tip
      const yTip = y0 + (n - 1) * step + 1.8;
      el("ellipse", { cx: 0, cy: f2(yTip), rx: 2.2, ry: 2.1, fill: "none", stroke: INK, "stroke-width": 2.2 }, G);
      el("ellipse", { cx: 0, cy: f2(yTip), rx: 2.2, ry: 2.1, fill: "none", stroke: "#3a3f46", "stroke-width": 1.15 }, G);
    };
    if (H2_MATRIX && H2_MATRIX.WEAPON && !Object.getOwnPropertyDescriptor(H2_MATRIX.WEAPON, "bike_chain")) {
      Object.defineProperty(H2_MATRIX.WEAPON, "bike_chain", { value: Object.freeze({ fam: "bar", len: 36 }), enumerable: false, configurable: true });
    }

    // ---------------------------------------------------------------- 2. PROP shotgun { look: "sawn_off" }
    {
      const sgPrev = PROPS.shotgun;
      if (sgPrev) {
        PROPS.shotgun = (g, o) => {
          if (!o || o.look !== "sawn_off") return sgPrev(g, o);
          const w = o.color || "#6f4728", d = "#1c1e21";
          // sawn-off curved pistol-grip wooden stock (compact, ends near -7.5)
          ink42(g, "M-7.8,-1.4 C-6.4,-4.4 -4.2,-5.4 -1.6,-5.0 L-1.2,-1.2 L-3.4,1.2 C-4.8,2.4 -7.0,1.6 -7.8,-1.4 Z", w, 0.8);
          // steel break-action receiver + trigger guard
          ink42(g, "M-2.4,-5.6 L4.8,-5.6 L4.8,-1.2 L-2.4,-1.2 Z", "#3a3e43", 0.8);
          ink42(g, "M0.4,-1.0 C0.5,1.2 2.6,1.2 3.2,0.2", "none", 0.65);
          // short twin side-by-side barrels (ends at x=19.8)
          const B = el("g", { transform: o.open ? "rotate(18 4.8 -3.2)" : "" }, g);
          ink42(B, "M4.8,-5.8 L19.8,-5.8 L19.8,-3.1 L4.8,-3.1 Z", d, 0.75);
          ink42(B, "M4.8,-3.1 L19.8,-3.1 L19.8,-0.6 L4.8,-0.6 Z", d, 0.75);
          ln42(B, "M5.4,-3.1 L19.2,-3.1", "#525860", 0.45);
          ink42(B, "M6.4,-0.9 L14.2,-0.9 L13.6,1.1 L6.8,1.1 Z", w, 0.6); // short fore-end
          el("circle", { cx: 4.8, cy: -3.2, r: 0.85, fill: "#8e959b", stroke: INK, "stroke-width": 0.4 }, g);
          g.__place = gunPlace(g);
        };
        GUN["shotgun:sawn_off"] = { muzzle: [20, -3.4], eject: [4.8, -4.6], kind: "shotgun" };
      }
    }

    // ---------------------------------------------------------------- 3. PROP welding_torch, welding_goggles, wrench { look: "socket" }
    if (!PROPS.welding_torch) {
      PROPS.welding_torch = (g, o) => {
        o = o || {};
        // insulated black stinger handle in fist (-4..5), brass clamp jaw + angled electrode rod out to y=20
        ink42(g, "M-1.8,-4.2 L1.8,-4.2 L1.5,5.4 L-1.5,5.4 Z", o.grip || "#1d1f23", 0.75);
        ink42(g, "M-1.6,5.2 L1.8,5.2 L2.6,10.2 L-1.2,10.2 Z", o.color || "#c28e3a", 0.7);
        ln42(g, "M0.6,9.8 L3.2,20.2", INK, 2.0);
        ln42(g, "M0.6,9.8 L3.2,20.2", "#9ca4ac", 1.0);
        el("circle", { cx: 3.3, cy: 20.5, r: 1.0, fill: "#d8f2ff", stroke: "#4aa6ff", "stroke-width": 0.5 }, g);
        // heavy black power cable trailing back from handle butt
        ln42(g, "M0,-4.2 C-2,-8 -5,-10 -8,-14", "#1b1d20", 1.9);
      };
    }
    if (!PROPS.welding_goggles) {
      PROPS.welding_goggles = (g, o) => {
        o = o || {};
        const c = o.color || "#1c1e22", lens = o.lens || "#23302b";
        // strap hanging from the fist down to twin round dark-lensed welding goggles (Day 49 hand-off / Day 51 lamp post)
        ln42(g, "M-3.4,1 C-4.8,5 -5.4,8 -4.4,10.5 M3.4,1 C4.8,5 5.4,8 4.4,10.5", "#191b1e", 1.35);
        ln42(g, "M-1.2,10.5 L1.2,10.5", "#3a3e44", 1.1);
        for (const cx of [-3.2, 3.2]) {
          el("circle", { cx, cy: 11.2, r: 2.7, fill: c, stroke: INK, "stroke-width": 0.9 }, g);
          el("circle", { cx, cy: 11.2, r: 1.85, fill: lens, stroke: "#5c626a", "stroke-width": 0.55 }, g);
          ln42(g, `M${f2(cx - 0.8)},10.3 L${f2(cx + 0.5)},11.9`, "#7d998d", 0.45, { opacity: 0.75 });
        }
      };
      PROP_UPRIGHT.add("welding_goggles");
    }
    {
      const wrPrev = PROPS.wrench;
      if (wrPrev) {
        PROPS.wrench = (g, o) => {
          if (!o || o.look !== "socket") return wrPrev(g, o);
          const c = o.color || "#c8cfd6";
          // compact chrome socket ratchet wrench (length 19 past fist, head with cylindrical socket)
          ln42(g, "M0,-4 L0,16.5", INK, 2.8);
          ln42(g, "M0,-4 L0,16.5", c, 1.5);
          ink42(g, "M-1.5,-4.4 L1.5,-4.4 L1.4,3.4 L-1.4,3.4 Z", "#23262a", 0.65);
          el("circle", { cx: 0, cy: 17.6, r: 2.2, fill: c, stroke: INK, "stroke-width": 0.75 }, g);
          ink42(g, "M-1.4,16.8 L-4.8,16.8 L-4.8,19.4 L-1.4,19.4 Z", "#aeb6be", 0.65);
        };
      }
    }

    // ---------------------------------------------------------------- 4. BODY biker_vest (+ waistcoat { biker: true }) & tyre forearm_guards
    const drawBikerVest = (o, J) => {
      const u = J.up, perp = [-u[1], u[0]], side = J.view === "side";
      const w1 = side ? 4.8 : 6.9, w2 = side ? 5.1 : 6.4;
      const top = add(J.sh, mul(u, 2.0)), bot = add(J.hip, mul(u, -2.0));
      const pt = (b, x, y) => add(add(b, mul(perp, x)), mul(u, y));
      const tl = pt(top, -w1, 0), tr = pt(top, w1, 0), br = pt(bot, w2, 0), bl = pt(bot, -w2, 0);
      if (J.view === "back") {
        o.torso.setAttribute("d", `M${P(tl)} L${P(tr)} L${P(br)} L${P(bl)} Z`);
        if (o.lapel) o.lapel.setAttribute("d", `M${P(pt(top, -w1 + 0.6, -2.2))} L${P(pt(top, w1 - 0.6, -2.2))}`);
        return;
      }
      if (side) {
        const nk = pt(J.sh, w1 + 0.3, -6.2), col = pt(top, 1.0, 0.8);
        o.torso.setAttribute("d", `M${P(tl)} L${P(col)} L${P(nk)} L${P(br)} L${P(bl)} Z`);
        if (o.lapel) o.lapel.setAttribute("d", `M${P(col)} L${P(pt(J.sh, w1 - 1.2, -3.4))} L${P(nk)}`);
        return;
      }
      const v = add(J.sh, mul(u, -9.8));
      o.torso.setAttribute("d", `M${P(tl)} L${P(pt(top, -2.4, 0.4))} L${P(v)} L${P(pt(top, 2.4, 0.4))} L${P(tr)} L${P(br)} L${P(bl)} Z`);
      // notched biker collar lapels + subtle vertical front leather seam
      if (o.lapel) {
        const lL = `M${P(pt(top, -2.4, 0.4))} L${P(pt(J.sh, -4.4, -4.0))} L${P(v)}`;
        const lR = `M${P(pt(top, 2.4, 0.4))} L${P(pt(J.sh, 4.4, -4.0))} L${P(v)}`;
        const mid = `M${P(v)} L${P(add(bot, mul(u, 0.3)))}`;
        o.lapel.setAttribute("d", `${lL} ${lR} ${mid}`);
      }
    };
    if (!BODY.biker_vest) {
      BODY.biker_vest = {
        make: (F, a, g) => ({
          torso: el("path", { fill: a.color || "#1c1e21", stroke: INK, "stroke-width": 1.45, "stroke-linejoin": "round" }, g),
          lapel: el("path", { fill: "none", stroke: "#484d54", "stroke-width": 0.75, "stroke-linejoin": "round", "stroke-linecap": "round" }, g),
        }),
        draw: drawBikerVest,
      };
    }
    if (BODY.waistcoat) {
      const wcPrev = BODY.waistcoat;
      BODY.waistcoat = {
        make: (F, a, g) => (a && a.biker ? BODY.biker_vest.make(F, a, g) : wcPrev.make(F, a, g)),
        draw: (o, J, a, st, F) => (a && a.biker ? drawBikerVest(o, J) : wcPrev.draw(o, J, a, st, F)),
      };
    }
    if (BODY.forearm_guards) {
      const fgPrev = BODY.forearm_guards;
      BODY.forearm_guards = {
        make: (F, a, g) => {
          if (!a || a.look !== "tyre") return fgPrev.make(F, a, g);
          const c = a.color || "#1a1c1f";
          return {
            tyre: true,
            p: [thick(g, c, 6.2, 4.1), thick(g, c, 6.2, 4.1)],
            wire: [el("path", { fill: "none", stroke: "#697078", "stroke-width": 0.7, "stroke-linecap": "round" }, g), el("path", { fill: "none", stroke: "#697078", "stroke-width": 0.7, "stroke-linecap": "round" }, g)],
          };
        },
        draw: (o, J, a, st, F) => {
          if (!o || !o.tyre) return fgPrev.draw(o, J, a, st, F);
          [0, 1].forEach((i) => {
            const e = J.elbow[i], h = J.hand[i], A = lerpP(e, h, 0.34), B = lerpP(e, h, 0.88);
            setD(o.p[i], `M${P(A)} L${P(B)}`);
            const v = sub(B, A), l = Math.hypot(v[0], v[1]) || 1, pp = [-v[1] / l, v[0] / l];
            // two subtle wire binding bands + centre tread rib
            o.wire[i].setAttribute("d", [0.22, 0.78].map((u) => { const c = lerpP(A, B, u); return `M${P(add(c, mul(pp, -2.5)))} L${P(add(c, mul(pp, 2.5)))}`; }).join(" "));
          });
        },
        over: true,
      };
    }

    // ---------------------------------------------------------------- 5. HEADWEAR welding_goggles / welding_goggles_down
    if (!HEADWEAR.welding_goggles) {
      HEADWEAR.welding_goggles = {
        fill: "#1a1c20",
        side: "M-10.6,-6.2 C-4,-9.2 4,-9.4 10.4,-7.0 L10.4,-5.4 C4,-7.8 -4,-7.6 -10.6,-4.6 Z M3.2,-11.4 C3.2,-14.4 9.8,-14.2 9.8,-11.0 C9.8,-8.0 3.2,-8.2 3.2,-11.4 Z",
        front: "M-10.8,-7.4 C-4,-10.0 4,-10.0 10.8,-7.4 L10.8,-5.8 C4,-8.4 -4,-8.4 -10.8,-5.8 Z M-7.4,-11.2 C-7.4,-14.2 -1.0,-14.2 -1.0,-11.2 C-1.0,-8.2 -7.4,-8.2 -7.4,-11.2 Z M1.0,-11.2 C1.0,-14.2 7.4,-14.2 7.4,-11.2 C7.4,-8.2 1.0,-8.2 1.0,-11.2 Z",
        back: "M-10.8,-5.4 C-4,-3.4 4,-3.4 10.8,-5.4 L10.8,-3.8 C4,-1.8 -4,-1.8 -10.8,-3.8 Z",
      };
    }
    if (!HEADWEAR.welding_goggles_down) {
      HEADWEAR.welding_goggles_down = {
        fill: "#1a1c20",
        side: "M-10.6,-2.2 C-4,-3.4 4,-3.4 10.4,-2.4 L10.4,-0.8 C4,-1.8 -4,-1.8 -10.6,-0.6 Z M4.6,-2.0 C4.6,-5.0 11.2,-4.8 11.2,-1.6 C11.2,1.4 4.6,1.2 4.6,-2.0 Z",
        front: "M-10.8,-2.6 L10.8,-2.6 L10.8,-1.0 L-10.8,-1.0 Z M-7.4,-1.8 C-7.4,-4.8 -1.0,-4.8 -1.0,-1.8 C-1.0,1.2 -7.4,1.2 -7.4,-1.8 Z M1.0,-1.8 C1.0,-4.8 7.4,-4.8 7.4,-1.8 C7.4,1.2 1.0,1.2 1.0,-1.8 Z",
        back: "M-10.8,-2.4 C-4,-0.8 4,-0.8 10.8,-2.4 L10.8,-0.8 C4,0.8 -4,0.8 -10.8,-0.8 Z",
      };
    }

    // ---------------------------------------------------------------- 6. POSES under_bumper & chain_wrap
    if (!POSE.under_bumper) {
      // supine on asphalt reaching both arms up under a truck bumper (Day 25 severing the horn battery ground cable)
      POSE.under_bumper = () => ({
        lean: -82, bob: 92, ht: 14,
        legs: [{ a: 78, k: 22 }, { a: 66, k: 34 }],
        arms: [{ a: -18, e: -28 }, { a: -8, e: -18 }],
      });
    }
    if (!POSE.chain_wrap) {
      // brawler stance pulling heavy iron links tight around right fist (Day 0 diner)
      POSE.chain_wrap = () => ({
        lean: 12, bob: 5, ht: 6,
        legs: [{ a: 24, k: 18 }, { a: -22, k: 12 }],
        arms: [{ a: 46, e: -68 }, { a: 54, e: -54 }],
      });
    }
  }
  // ---- H2-E042 engine pass A (rig) END
