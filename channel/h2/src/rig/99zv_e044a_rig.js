  // ================================================================ H2-E044 ENGINE PASS A · rig items, weapons, headwear, poses & cycles
  // (2026-12-06, 100% opt-in, no motion level: untouched shots & characters render byte-identical)
  // Guides: guide/cast-items.md, guide/fights-combat.md, guide/everyday-acting.md, guide/set-pieces.md ("H2-E044 pass A").
  //   PROP ranging_pole { short?: bool (68 units = Rosa's 1.3 m spear; default 105 = 2 m survey pole), len?: number, stain?: bool,
  //     bands?: number, color? ("#c8382e"), white? ("#f2efe6"), point?: "up" | "down", lying?: bool } — WEAPON pole, compact back slot carry.
  //   PROP pickaxe { color? ("#a88454"), head? ("#4a4f55"), lying?: bool } — 1942 two-pointed iron pickaxe (WEAPON sledge, len 44).
  //   PROP drawing_tube { color? ("#181a1e"), cap? ("#3a3e45"), strap? ("#2c2f36" | false), open?: bool, lying?: bool } — held / free plan cylinder.
  //   PROP steel_rule { color? ("#c4cbd2"), folded?: bool, lying?: bool } — architect's straight / folding steel rule.
  //   PROP felling_axe { color? ("#b5834a"), head? ("#3f454b"), lying?: bool } — short wood-hafted felling axe (WEAPON bar, len 36 + low back carry).
  //   PROP bread_knife { color? ("#cfd5db"), handle? ("#5c3d24"), reverse?: bool, lying?: bool } — serrated baker's knife (WEAPON knife, len 19).
  //   PROP mug { text?: string, color? ("#f2efe6"), textColor? ("#22252a") } — opt-in legible side text (e.g. "LEON") on ceramic mug.
  //   HEADWEAR bobble_hat { color? ("#cc292b"), pomColor?: color } — winter knit hat with ribbed cuff and top pom-pom.
  //   HEADWEAR hijab { color? ("#1c1e22") } — single-piece matte head-and-shoulder wrap.
  //   BODY cab_belt { color? ("#343a42") } + axe_back `tool: "felling_axe"` + loadout compact `back` carry for `ranging_pole` & `felling_axe`.
  //   POSES sit_pole_lap, beam_wobble, z_seat_claw, lean_wheel_bar, plant_brace44, plant_heave44, z_plant_caught44,
  //     pass_duck44, stair_slide_back44, stair_slide_feet44, tumble_flail44, draw_on_hand.
  //   CYCLES balance_walk, z_seat_claw.
  {
    const n44 = (v) => (Math.round(v * 100) / 100).toString();
    for (const k of ["ranging_pole", "pickaxe", "drawing_tube", "steel_rule", "felling_axe", "bread_knife"]) {
      if (PROPS[k]) throw new Error("H2 rig: E044A prop name taken: " + k);
    }
    for (const k of ["bobble_hat", "hijab"]) {
      if (HEADWEAR[k]) throw new Error("H2 rig: E044A headwear name taken: " + k);
    }
    if (BODY.cab_belt) throw new Error("H2 rig: E044A body name taken: cab_belt");

    const ink44 = (g, d, fill, w, extra) => el("path", { d, fill: fill ?? "none", stroke: INK, "stroke-width": w ?? 0.8, "stroke-linejoin": "round", "stroke-linecap": "round", ...(extra || {}) }, g);
    const ln44 = (g, d, col, w, extra) => el("path", { d, fill: "none", stroke: col, "stroke-width": w, "stroke-linecap": "round", "stroke-linejoin": "round", ...(extra || {}) }, g);
    const R44 = (p, a) => { const r = a * D2R, c = Math.cos(r), s = Math.sin(r); return [p[0] * c - p[1] * s, p[0] * s + p[1] * c]; };
    const cqbPlace44 = (g, o) => (J, st, pr) => {
      const cur = (st && st.prop && typeof st.prop === "object" ? st.prop : pr || o) || {}, i = cur.hand ?? 1, C = J.cqb, d0 = cur.reverse ? CQB_K.rev : 0;
      const w = C && C.bw && C.blade && C.blade[i] != null && !(cur.reverse && !(C.rev && C.rev[i])) ? C.bw[i] : 0;
      if (!w && !d0) return false;
      const rel = lerp(d0, w ? C.blade[i] : d0, w), h = J.hand[i], e = J.elbow[i];
      const ang = Math.atan2(h[1] - e[1], h[0] - e[0]) / D2R - 90 + rel + (cur.rot || 0);
      g.setAttribute("transform", `translate(${P(h)}) rotate(${n44(ang)}) scale(${n44(cur.scale || 1)})`);
      return true;
    };

    // ---------------------------------------------------------------- 1. PROP ranging_pole (2m red-and-white survey pole / Rosa's 1.3m spear)
    const RP_FULL = 105, RP_SHORT = 68, RP_PB = -14, PT0_POLE = 150;
    const rpLenOf = (o) => {
      if (!o || typeof o !== "object") return RP_FULL;
      if (Number.isFinite(+o.len) && +o.len > 0) return Math.round(Math.max(40, Math.min(240, +o.len)));
      return o.short ? RP_SHORT : RP_FULL;
    };
    PROPS.ranging_pole = (g, o) => {
      o = o || {};
      const PT = rpLenOf(o), PB = RP_PB, PC = (PT + PB) / 2;
      const red = o.color || "#c8382e", wht = o.white || "#f2efe6", stCol = "#8a9299", ferCol = "#4b5158";
      const nb = Math.max(2, Math.min(10, Math.round(o.bands ?? (o.short ? 4 : 6))));
      if (o.lying) {
        el("ellipse", { cx: 0, cy: -0.5, rx: n44((PT - PB) * 0.46), ry: 1.8, fill: "#000", opacity: 0.18 }, g);
      }
      const R = o.lying ? el("g", { transform: `translate(${n44(-PC * 0.85)},-1.8) scale(1,0.68) rotate(-90)` }, g) : el("g", {}, g);
      const S = el("g", {}, R);
      const y0 = PB + 2.8, y1 = PT - 4.6, span = y1 - y0;
      // outer crisp ink casing along the cylindrical shaft
      ln44(S, `M0,${PB} L0,${y1}`, INK, 3.4);
      for (let k = 0; k < nb; k++) {
        const ya = y0 + (span * k) / nb, yb = y0 + (span * (k + 1)) / nb;
        el("path", { d: `M-1.05,${n44(ya)} L1.05,${n44(ya)} L1.05,${n44(yb)} L-1.05,${n44(yb)} Z`, fill: k % 2 === 0 ? red : wht, stroke: "none" }, S);
        if (k > 0) ln44(S, `M-1.15,${n44(ya)} L1.15,${n44(ya)}`, INK, 0.45);
      }
      // cylindrical highlight along +x edge
      ln44(S, `M0.52,${n44(y0 + 2)} L0.52,${n44(y1 - 2)}`, "#ffffff", 0.42, { opacity: 0.55 });
      // flat steel butt cap at PB
      ink44(S, `M-1.35,${PB} L1.35,${PB} L1.25,${n44(y0)} L-1.25,${n44(y0)} Z`, "#383c42", 0.55);
      // steel collar ferrule + hardened survey spike at PT .. PT + 9.5
      ink44(S, `M-1.35,${n44(y1)} L1.35,${n44(y1)} L1.2,${PT} L-1.2,${PT} Z`, ferCol, 0.55);
      ink44(S, `M-1.18,${PT} L1.18,${PT} L0.55,${n44(PT + 5.8)} L0,${n44(PT + 9.6)} L-0.55,${n44(PT + 5.8)} Z`, stCol, 0.65);
      ln44(S, `M0.3,${n44(PT + 0.8)} L0.08,${n44(PT + 7.6)}`, "#eef2f5", 0.42, { opacity: 0.85 });
      // optional dark dried stain on the steel point (cartoon smudge, no gore: sh_s1_061)
      const stn = el("path", {
        d: `M-1.1,${n44(PT - 1.6)} L1.05,${n44(PT - 0.8)} L0.52,${n44(PT + 6.2)} L0,${n44(PT + 9.5)} L-0.55,${n44(PT + 5.8)} Z`,
        fill: "#261f22", opacity: o.stain ? 0.88 : 0
      }, S);
      if (o.lying) return;

      g.__place = (J, st, pr) => {
        const cur = (st && st.prop && typeof st.prop === "object" && st.prop.type === "ranging_pole" ? st.prop : pr || o) || {};
        stn.setAttribute("opacity", cur.stain ? 0.88 : 0);
        const i = cur.hand ?? 1, h = J.hand[i], e = J.elbow[i], sc = cur.scale || 1;
        // (a) sit_pole_lap: laid horizontally across the knees in both hands
        if (J._lap44) {
          const mid = lerpP(J.hand[0], J.hand[1], 0.5), trm = st && st.t ? Math.sin(st.t * 26) * (J._lapTremor44 || 0.35) : 0;
          g.setAttribute("transform", `translate(${P([mid[0], mid[1] - 1.2 + trm * 0.35])}) rotate(${n44(-88 + trm + (cur.rot || 0))}) scale(${n44(sc)}) translate(0,${n44(-PC * 0.92)})`);
          S.setAttribute("transform", "");
          return true;
        }
        // (b) plant_brace: butt planted firmly against bench leg / bunk post, point angled up into the runner
        if (J._plant44) {
          const B = J._plant44.butt, T = J._plant44.tip;
          const ang = Math.atan2(T[1] - B[1], T[0] - B[0]) / D2R - 90;
          g.setAttribute("transform", `translate(${P(B)}) rotate(${n44(ang)}) scale(${n44(sc)}) translate(0,${n44(-PB)})`);
          S.setAttribute("transform", "");
          return true;
        }
        let tr, k = 0;
        if (J.aim != null && i === 1) {
          const ang = Math.atan2(h[1] - e[1], h[0] - e[0]) / D2R - 90 + (cur.rot || 0);
          tr = `translate(${P(h)}) rotate(${n44(ang)}) scale(${n44(sc)}) translate(0,${n44(((J.pslide || 0) * PT) / PT0_POLE)})`;
        } else {
          const mode = J.pcarry || cur.carry || "upright";
          if (mode === "shoulder") {
            const q = add(J.sh, [1, -3.5]), fw = (56 * (PT - PB)) / (PT0_POLE - PB);
            tr = `translate(${P(q)}) rotate(${n44(-78 + (cur.rot || 0))}) scale(${n44(sc)}) translate(0,${n44(fw - PT)})`;
          } else if (mode === "trail") {
            const back = PT - PB - 22, th = Math.asin(Math.max(0, Math.min(0.9, -h[1] / Math.max(20, back)))) / D2R;
            tr = `translate(${P(h)}) rotate(${n44(-th - 90 + (cur.rot || 0))}) scale(${n44(sc)}) translate(0,${n44(22 - PT)})`;
          } else {
            k = cur.point === "down" ? 0 : 1;
            const tl = cur.tilt ?? 6, foot = -h[1] / Math.cos(tl * D2R) / sc;
            tr = `translate(${P(h)}) rotate(${n44(tl + (cur.rot || 0))}) scale(${n44(sc)}) translate(0,${n44(k ? Math.min(0, foot - PT) : Math.max(0, foot - (PT + 9.6)))})`;
          }
        }
        g.setAttribute("transform", tr);
        S.setAttribute("transform", k ? `translate(0,${PC}) scale(1,-1) translate(0,${-PC})` : "");
        return true;
      };
    };
    // Also let knife_pole / pike_pole honour sit_pole_lap (`J._lap44`) if held in that pose
    for (const kp of ["knife_pole", "pike_pole"]) {
      if (PROPS[kp]) {
        const p0 = PROPS[kp];
        PROPS[kp] = function (g, o) {
          const r = p0.apply(this, arguments);
          const pl0 = g.__place;
          if (pl0) g.__place = (J, st, pr) => {
            if (J && J._lap44) {
              const cur = pr || o || {}, sc = cur.scale || 1, mid = lerpP(J.hand[0], J.hand[1], 0.5);
              g.setAttribute("transform", `translate(${P([mid[0], mid[1] - 1.2])}) rotate(${n44(-88 + (cur.rot || 0))}) scale(${n44(sc)}) translate(0,-64)`);
              return true;
            }
            return pl0(J, st, pr);
          };
          return r;
        };
      }
    }

    // ---------------------------------------------------------------- 2. PROP pickaxe (1942 double-pointed iron pickaxe, sledge family len 44)
    PROPS.pickaxe = (g, o) => {
      o = o || {};
      const hc = o.color || "#a88454", sc = o.head || "#4a4f55";
      if (o.lying) el("ellipse", { cx: -2, cy: -0.5, rx: 24, ry: 2.2, fill: "#000", opacity: 0.18 }, g);
      const G = o.lying ? el("g", { transform: "translate(-20,-1.8) scale(1,0.55) rotate(-90)" }, g) : g;
      // sturdy wooden haft along +y (-5 .. 43.5)
      ln44(G, "M0,-5 L0,43.2", INK, 3.5);
      ln44(G, "M0,-5 L0,43.2", hc, 2.1);
      ln44(G, "M0.55,-2 L0.55,36", "#d8b480", 0.45, { opacity: 0.8 });
      el("ellipse", { cx: 0, cy: -4.8, rx: 1.85, ry: 1.45, fill: hc, stroke: INK, "stroke-width": 0.7 }, G);
      // iron socket collar + arched double-pointed pick head (leading point on -x, rear point on +x)
      ink44(G, "M-2.1,36.8 L2.1,36.8 L2.3,42.2 L-2.3,42.2 Z", sc, 0.75);
      ink44(G, "M-2.1,37.4 C-7.4,37.2 -12.4,35.6 -16.4,33.0 L-15.6,31.9 C-11.4,33.6 -6.8,34.6 -2.1,34.8 L2.1,34.8 C6.8,34.6 11.4,33.6 15.6,31.9 L16.4,33.0 C12.4,35.6 7.4,37.2 2.1,37.4 Z", sc, 0.9);
      // reinforced socket eye over the arch
      ink44(G, "M-2.2,34.3 L2.2,34.3 L2.2,39.2 L-2.2,39.2 Z", shadeOf(sc, 0.86), 0.7);
      ink44(G, "M-1.2,39.2 L1.2,39.2 L0.9,43.8 L-0.9,43.8 Z", hc, 0.55); // wooden haft end flush through eye
      // steel bevel glints near both iron points
      ln44(G, "M-11.2,34.0 C-13.2,33.4 -14.8,32.8 -15.8,32.3 M11.2,34.0 C13.2,33.4 14.8,32.8 15.8,32.3", "#cfd6dc", 0.65);
    };

    // ---------------------------------------------------------------- 3. PROP drawing_tube (held / free architect's plan tube)
    PROPS.drawing_tube = (g, o) => {
      o = o || {};
      const col = o.color || "#181a1e", cap = o.cap || "#3a3e45", str = o.strap === false ? null : (o.strap || "#2c2f36");
      if (o.lying) el("ellipse", { cx: 0, cy: -0.4, rx: 15, ry: 2, fill: "#000", opacity: 0.2 }, g);
      const G = o.lying ? el("g", { transform: "translate(-12,-2.4) rotate(-88)" }, g) : g;
      // shoulder strap loop slack along one side
      if (str) ln44(G, "M-2.4,-7.5 C-5.8,-3.5 -5.8,6.5 -2.4,10.5", str, 1.05);
      // main cylindrical tube (-12 .. +14 around fist)
      ink44(G, "M-2.6,-11.5 L2.6,-11.5 L2.6,13.5 C2.6,14.2 -2.6,14.2 -2.6,13.5 Z", col, 0.85);
      // bottom end-cap
      ink44(G, "M-2.75,11.2 L2.75,11.2 L2.75,13.8 C2.75,14.4 -2.75,14.4 -2.75,13.8 Z", cap, 0.65);
      if (o.open) {
        // rolled cream blueprint sheets sticking out of the open top mouth
        ink44(G, "M-1.95,-11.2 L-1.95,-17.8 C-1.95,-18.5 1.95,-18.5 1.95,-17.8 L1.95,-11.2 Z", "#f2ecda", 0.65);
        el("ellipse", { cx: 0, cy: -17.8, rx: 1.95, ry: 0.65, fill: "#d8cfb8", stroke: INK, "stroke-width": 0.45 }, G);
        ln44(G, "M-0.7,-16.8 L-0.7,-11.8", "#ffffff", 0.4, { opacity: 0.7 });
        ink44(G, "M-2.8,-11.6 L2.8,-11.6 L2.8,-10.2 L-2.8,-10.2 Z", cap, 0.6); // threaded collar
      } else {
        // screw-on top cap with grip ribs
        ink44(G, "M-2.85,-14.4 C-2.85,-15.1 2.85,-15.1 2.85,-14.4 L2.85,-10.4 L-2.85,-10.4 Z", cap, 0.7);
        ln44(G, "M-2.1,-12.4 L2.1,-12.4 M-2.1,-11.3 L2.1,-11.3", INK, 0.4, { opacity: 0.65 });
      }
      // subtle matte sheen line
      ln44(G, "M1.25,-9.5 L1.25,10.5", "#5a606b", 0.45, { opacity: 0.55 });
    };
    PROP_UPRIGHT.add("drawing_tube");

    // ---------------------------------------------------------------- 4. PROP steel_rule (architect's straight / folding steel rule)
    PROPS.steel_rule = (g, o) => {
      o = o || {};
      const col = o.color || "#c4cbd2";
      if (o.lying) el("ellipse", { cx: 0, cy: -0.3, rx: o.folded ? 7.5 : 13, ry: 1.1, fill: "#000", opacity: 0.16 }, g);
      const G = o.lying ? el("g", { transform: `translate(${o.folded ? -5 : -10},-1.2) rotate(-90)` }, g) : g;
      const drawRule = (folded) => {
        while (G.firstChild) G.removeChild(G.firstChild);
        if (folded) {
          ink44(G, "M-1.3,-2.5 L0.1,-2.5 L0.1,12.8 L-1.3,12.8 Z", shadeOf(col, 0.88), 0.55);
          ink44(G, "M-0.3,-2.5 L1.25,-2.5 L1.25,12.8 L-0.3,12.8 Z", col, 0.6);
          el("circle", { cx: 0.45, cy: 12.1, r: 0.75, fill: "#d4ab46", stroke: INK, "stroke-width": 0.4 }, G);
          let td = "";
          for (let y = 0; y <= 10.5; y += 2.1) td += `M1.2,${n44(y)} L0.45,${n44(y)} `;
          ln44(G, td, INK, 0.35, { opacity: 0.75 });
        } else {
          ink44(G, "M-1.05,-3 L1.05,-3 L1.05,24.5 L-1.05,24.5 Z", col, 0.62);
          ln44(G, "M-0.45,-2.2 L-0.45,23.8", "#eef2f6", 0.4, { opacity: 0.85 });
          el("circle", { cx: 0, cy: 10.8, r: 0.68, fill: "#d4ab46", stroke: INK, "stroke-width": 0.38 }, G); // brass folding joint
          let td = "";
          for (let y = -1; y <= 23; y += 2.4) td += `M1.0,${n44(y)} L${y % 4.8 < 0.1 ? "0.1" : "0.45"},${n44(y)} `;
          ln44(G, td, INK, 0.35, { opacity: 0.75 });
        }
      };
      let lastFold = !!o.folded;
      drawRule(lastFold);
      if (!o.lying) {
        g.__place = (J, st, pr) => {
          const cur = (st && st.prop && typeof st.prop === "object" && st.prop.type === "steel_rule" ? st.prop : pr || o) || {};
          if (!!cur.folded !== lastFold) { lastFold = !!cur.folded; drawRule(lastFold); }
          return false;
        };
      }
    };

    // ---------------------------------------------------------------- 5. PROP felling_axe (bar family len 36 + low back carry without horns)
    PROPS.felling_axe = (g, o) => {
      o = o || {};
      const hc = o.color || "#b5834a", sc = o.head || "#3f454b";
      if (o.lying) el("ellipse", { cx: -2, cy: -0.5, rx: 19, ry: 2, fill: "#000", opacity: 0.18 }, g);
      const G = o.lying ? el("g", { transform: "translate(-16,-1.6) scale(1,0.55) rotate(-90)" }, g) : g;
      // ergonomic curved fawn-foot ash haft (-5 .. 35)
      ln44(G, "M0.4,-4.8 C1.2,7 -0.5,20 0.1,35.2", INK, 3.2);
      ln44(G, "M0.4,-4.8 C1.2,7 -0.5,20 0.1,35.2", hc, 1.9);
      ln44(G, "M0.8,-1 C1.3,8 0.3,19 0.65,28", "#dfb47c", 0.42, { opacity: 0.8 });
      ink44(G, "M-1.2,-5.4 L1.9,-4.6 L1.3,-2.4 L-1.0,-3.0 Z", hc, 0.65); // fawn-foot swell
      // flared felling bit on -x (leads every chop), flat poll on +x
      ink44(G, "M3.4,29.4 L3.4,35.8 L1.4,36.4 L-6.2,38.8 C-8.8,37.6 -10.0,35.2 -10.2,32.6 C-10.0,30.0 -8.8,27.6 -6.2,26.4 L1.4,28.8 Z", sc, 0.9);
      ln44(G, "M-9.3,28.2 C-10.3,30.8 -10.3,34.4 -9.3,37.0", "#dfe5ea", 1.05); // bright honed bit
      ln44(G, "M-4.2,28.0 L-2.1,32.6 L-4.2,37.2", "#262b30", 0.45);
      ln44(G, "M3.4,29.6 L3.4,35.6", "#6e767e", 0.55);
    };

    // ---------------------------------------------------------------- 6. PROP bread_knife (serrated baker's knife, knife family len 19)
    const BK_TIP = 19;
    PROPS.bread_knife = (g, o) => {
      o = o || {};
      const col = o.color || "#cfd5db", hd = o.handle || "#5c3d24";
      if (o.lying) el("ellipse", { cx: 0, cy: -0.35, rx: 12.5, ry: 1.4, fill: "#000", opacity: 0.17 }, g);
      const R = el("g", {}, g);
      // wooden riveted baker's handle (-6.8 .. 1.2)
      ink44(R, "M-1.25,-6.6 C-1.35,-7.6 1.35,-7.6 1.25,-6.6 L1.15,1.2 L-1.15,1.2 Z", hd, 0.72);
      el("circle", { cx: 0, cy: -4.4, r: 0.42, fill: "#d4b26a" }, R);
      el("circle", { cx: 0, cy: -1.4, r: 0.42, fill: "#d4b26a" }, R);
      // long parallel blade with rounded baker's tip + scalloped serrated -x edge (1.2 .. 19)
      let ser = "M1.2,1.2 L1.25,17.2 C1.25,18.5 0.5,19.1 -0.25,19.0 C-0.9,18.9 -1.25,18.2 -1.25,17.3";
      for (let y = 16.8; y >= 2.2; y -= 2.1) {
        ser += ` Q-0.65,${n44(y - 0.55)} -1.3,${n44(y - 1.1)} L-1.25,${n44(y - 2.0)}`;
      }
      ser += " L-1.2,1.2 Z";
      ink44(R, ser, col, 0.72);
      ln44(R, "M0.65,2.2 L0.7,17.0", "#f5f8fa", 0.5, { opacity: 0.9 });
      ink44(R, "M-1.38,0.6 L1.38,0.6 L1.38,1.5 L-1.38,1.5 Z", "#8f969d", 0.48); // bolster
      if (o.lying) { R.setAttribute("transform", "translate(0,-1.5) rotate(-90) translate(0,-6.2)"); return; }
      g.__place = cqbPlace44(g, o);
    };

    // ---------------------------------------------------------------- 7. PROP mug opt-in `{ text, color, textColor }` (e.g. "LEON")
    if (PROPS.mug) {
      const mug0 = PROPS.mug;
      PROPS.mug = (g, o) => {
        if (!o || (!o.text && !o.color)) return mug0(g, o);
        const col = o.color || "#f2efe6", tc = o.textColor || "#22252a";
        el("path", { d: "M-2.8,-6 L2.8,-6 L2.6,0 C2.6,0.8 -2.6,0.8 -2.6,0 Z", fill: col, stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g);
        el("path", { d: "M2.7,-4.6 C5,-4.6 5,-1.4 2.6,-1.4", fill: "none", stroke: INK, "stroke-width": 0.8 }, g);
        if (o.text) {
          const s = String(o.text).trim(), sz = Math.min(1.52, 3.65 / Math.max(2.2, s.length * 0.68));
          const tx = el("text", {
            x: -0.1, y: n44(-2.7 + sz * 0.35), "text-anchor": "middle",
            "font-family": "IBM Plex Mono, Inter, sans-serif", "font-weight": 800,
            "font-size": n44(sz), fill: tc
          }, g);
          tx.textContent = s;
        }
      };
    }

    // ---------------------------------------------------------------- 8. Fight Matrix + Loadout / axe_back registrations
    if (H2_MATRIX && H2_MATRIX.WEAPON) {
      const addW = (k, v) => { if (!Object.getOwnPropertyDescriptor(H2_MATRIX.WEAPON, k)) H2_MATRIX.WEAPON[k] = v; };
      addW("ranging_pole", { fam: "pole", len: RP_FULL });
      addW("pickaxe", { fam: "sledge", len: 44 });
      addW("felling_axe", { fam: "bar", len: 36 });
      addW("bread_knife", { fam: "knife", len: BK_TIP });
      const hk0 = H2_MATRIX.hookLen;
      H2_MATRIX.hookLen = (p) => {
        const ty = p ? (typeof p === "string" ? p : p.type) : null;
        if (ty === "ranging_pole") return rpLenOf(typeof p === "object" ? p : {});
        return hk0 ? hk0(p) : null;
      };
    }

    // BODY axe_back opt-in `tool: "felling_axe"` (low diagonal carry across the back without shoulder/head horns)
    if (BODY.axe_back) {
      const ab0 = BODY.axe_back;
      BODY.axe_back = Object.assign({}, ab0, {
        make: (F, a, g) => {
          if (!a || a.tool !== "felling_axe") return ab0.make(F, a, g);
          const gg = el("g", {}, g);
          PROPS.felling_axe(gg, { color: a.color, head: a.head });
          return { _fa44: true, g: gg, ty: "felling_axe", s: el("path", { fill: "none", stroke: "#3a2c20", "stroke-width": 0.9, "stroke-linecap": "round" }, g) };
        },
        draw: (o, J, a, st, F) => {
          if (!o || !o._fa44) return ab0.draw(o, J, a, st, F);
          const held = F && [F.prop, F.prop2].some((p) => p && (typeof p === "string" ? p : p.type) === "felling_axe");
          if (held) { o.g.setAttribute("opacity", 0); o.s.setAttribute("d", ""); return; }
          o.g.setAttribute("opacity", 1);
          const u = J.up || [0, -1], perp = [-u[1], u[0]], side = !J.view || J.view === "side", front = J.view === "front";
          const upA = Math.atan2(u[1], u[0]) / D2R;
          if (side) {
            // tucked low behind spine: head below shoulder blade, handle trailing past hip — zero collar/ear protrusion
            const c = add(lerpP(J.sh, J.hip, 0.56), mul(perp, -2.6));
            o.g.setAttribute("transform", `translate(${P(c)}) rotate(${n44(upA - 104)}) scale(0.88,0.42) translate(0,-16)`);
          } else {
            const c = lerpP(J.sh, J.hip, 0.52), sg = front ? 1 : -1;
            o.g.setAttribute("opacity", front ? 0 : 1); // front view: tucked behind torso, strap across chest
            o.g.setAttribute("transform", `translate(${P(c)}) rotate(${n44(upA + sg * 22 - 90)}) scale(0.9,-0.85) translate(0,-17)`);
          }
          const s0 = add(J.sh, mul(perp, side ? 1.2 : 5.4)), s1 = add(J.hip, mul(perp, side ? -2.2 : -5.4));
          o.s.setAttribute("d", `M${P(s0)} L${P(s1)}`);
        },
      });
    }

    // BODY loadout + H2.M21 opt-in support for `ranging_pole` & `felling_axe` (compact low back carry without horns)
    if (window.H2 && window.H2.M21 && BODY.loadout) {
      const MZ = window.H2.M21, ld0 = BODY.loadout;
      MZ.HOME.ranging_pole = ["back", "back2"];
      MZ.HOME.felling_axe = ["back", "back2"];
      const kind0 = MZ.kindOf, acc0 = MZ.accepts, geo0 = MZ.geo;
      MZ.kindOf = (ty) => (ty === "ranging_pole" ? "long" : kind0(ty));
      MZ.accepts = (id, ty, strict) => {
        if (ty === "ranging_pole") return MZ.slotKind(id) === "long";
        if (ty === "felling_axe") return (!strict && MZ.slotKind(id) === "long") || MZ.slotKind(id) === "tool";
        return acc0(id, ty, strict);
      };
      const geo44 = (J, s, ty) => {
        const v = J.view || "side", u = J.up || [0, -1], pp = [-u[1], u[0]], dn = [-u[0], -u[1]], upA = Math.atan2(u[1], u[0]) / D2R;
        const at = (B, x, y) => add(add(B, mul(pp, x)), mul(dn, y));
        const side = v === "side", front = v === "front", id = s.slot || "back", two = id === "back2";
        if (ty === "ranging_pole") {
          const sc = s.scale ?? 0.64, mid = 52;
          const c = side ? at(lerpP(J.sh, J.hip, 0.56), two ? -5.2 : -3.8, 0) : at(lerpP(J.sh, J.hip, 0.56), (front ? 1 : -1) * (two ? -2.2 : 2.2), 0);
          const ang = side ? upA + (two ? 10 : -10) : (front ? (two ? -74 : -106) : (two ? -106 : -74));
          const layer = side ? "b" : front ? "bc" : "o";
          const s0 = add(c, mul(R44([-22, 0], ang), sc)), s1 = add(c, mul(R44([26, 0], ang), sc));
          const sg = two ? -1 : 1;
          const strap = side ? `M${P(s0)} L${P(at(J.sh, 1.4, 0.6))} L${P(s1)}`
            : front ? `M${P(at(J.sh, sg * 6.0, 0.8))} L${P(at(J.hip, -sg * 6.2, -1.5))}`
            : `M${P(s0)} L${P(at(J.sh, -sg * 5.6, 0.8))} L${P(s1)}`;
          return { slot: id, v, kind: "long", layer, sc, c, ang, mid, grip: add(c, mul(R44([8, 0], ang), sc)), gripAng: ang, strap, _rp44: true };
        }
        // felling_axe in a long slot (`back` / `back2`): low diagonal carry (E3 pattern — zero horns)
        const sc = s.scale || 1, mid = 18;
        let ang, hd, ys = 0.32, layer = "bc";
        if (side) { ang = upA + (two ? 15 : 8); hd = at(lerpP(J.sh, J.hip, 0.38), two ? -2.6 : -1.4, 0); }
        else if (front) { const d0 = two ? -1 : 1; ang = d0 > 0 ? -126 : -54; hd = at(lerpP(J.sh, J.hip, 0.34), 0, 0); }
        else { const d0 = two ? 1 : -1; ang = d0 > 0 ? -110 : -70; ys = -0.35; layer = "o"; hd = at(lerpP(J.sh, J.hip, 0.4), 0, 0); }
        const c = sub(hd, mul(R44([32 - mid, 2 * ys], ang), sc));
        const s1 = add(c, mul(R44([26 - mid, 0], ang), sc)), s0 = add(c, mul(R44([2 - mid, 0], ang), sc));
        const sg = two ? -1 : 1;
        const strap = side ? `M${P(s0)} L${P(at(J.sh, 1.4, 0.6))} L${P(s1)}`
          : front ? `M${P(at(J.sh, sg * 6.2, 0.8))} L${P(at(J.hip, -sg * 6.4, -1.5))}`
          : `M${P(s0)} L${P(at(J.sh, -sg * 5.8, 0.8))} L${P(s1)}`;
        return { slot: id, v, kind: "long", layer, sc, c, ang, mid, ys, low: true, grip: add(c, mul(R44([-mid, 2 * ys], ang), sc)), gripAng: ang, strap, _fa44: true };
      };
      MZ.geo = (J, s, ty) => {
        if ((ty === "ranging_pole" || ty === "felling_axe") && MZ.slotKind(s && s.slot) === "long") return geo44(J, s, ty);
        return geo0(J, s, ty);
      };
      BODY.loadout = Object.assign({}, ld0, {
        draw: (o, J, a, st, F) => {
          ld0.draw(o, J, a, st, F);
          if (!o || !o.E) return;
          const has44 = o.E.some((E) => {
            const ty = E.s && E.s.item;
            return ty === "ranging_pole" || ty === "felling_axe" || (F && F._m21 && F._m21.ev && F._m21.ev[E.s.slot] && F._m21.ev[E.s.slot].some((e) => e[1] && (e[1].type === "ranging_pole" || e[1].type === "felling_axe")));
          });
          if (!has44) return;
          const t = ((st && st.t) || 0) - ((F && F._m21bo) || 0);
          const held = [F && F.prop, F && F.prop2].filter((p) => p && p.type), claim = new Set();
          for (const p of held) if (typeof p.m21 === "string" && p.m21 !== "free") claim.add(p.m21);
          const cont = o.E.map((E) => MZ.contentAt(F, E.s, t));
          for (const p of held) { if (p.m21) continue; const k = o.E.findIndex((E, i) => !claim.has(E.s.slot) && cont[i] && cont[i].type === p.type); if (k >= 0) claim.add(o.E[k].s.slot); }
          for (let i = 0; i < o.E.length; i++) {
            const E = o.E[i], it = cont[i], ty = it ? it.type : E.s.item;
            if ((ty !== "ranging_pole" && ty !== "felling_axe") || MZ.slotKind(E.s.slot) !== "long") continue;
            const gg = geo44(J, E.s, ty), par = gg.layer === "b" ? o.gB : gg.layer === "bc" ? o.gBc : o.gO;
            if (E.par !== par) { par.appendChild(E.gs); E.par = par; }
            const sig44 = "long44|" + (it ? JSON.stringify(it) : "-");
            if (E.sig !== sig44) {
              E.sig = sig44;
              while (E.gw.firstChild) E.gw.removeChild(E.gw.firstChild);
              E.p = {};
              if (it) {
                const ig = el("g", {}, E.gw), rotG = el("g", { transform: "rotate(-90)" }, ig);
                PROPS[it.type](rotG, it);
                E.p.ig = ig;
              }
            }
            const show = !!it && !claim.has(E.s.slot);
            if (E.p && E.p.ig) {
              E.p.ig.setAttribute("transform", `translate(${P(gg.c)}) rotate(${n44(gg.ang)}) scale(${n44(gg.sc)}${gg.low ? "," + n44(gg.sc * gg.ys) : ""}) translate(${n44(-gg.mid)},0)`);
            }
            E.gw.setAttribute("opacity", show && E.p && E.p.ig ? 1 : 0);
            E.strap.setAttribute("d", show && E.p && E.p.ig ? gg.strap || "" : "");
          }
        },
      });
    }

    // ---------------------------------------------------------------- 9. HEADWEAR bobble_hat & hijab
    // bobble_hat: snug winter knit beanie dome + ribbed turn-up cuff + fluffy top pom-pom (Rule 5.9: single solid colour by default; optional `pomColor`)
    const pomD = (cx, cy, r) => {
      const k = r * 0.92;
      return `M${n44(cx - r)},${n44(cy)} C${n44(cx - r)},${n44(cy - k)} ${n44(cx - k * 0.4)},${n44(cy - r * 1.08)} ${n44(cx)},${n44(cy - r)} C${n44(cx + k * 0.4)},${n44(cy - r * 1.08)} ${n44(cx + r)},${n44(cy - k)} ${n44(cx + r)},${n44(cy)} C${n44(cx + r)},${n44(cy + k)} ${n44(cx + k * 0.4)},${n44(cy + r * 1.08)} ${n44(cx)},${n44(cy + r)} C${n44(cx - k * 0.4)},${n44(cy + r * 1.08)} ${n44(cx - r)},${n44(cy + k)} ${n44(cx - r)},${n44(cy)} Z`;
    };
    const POM_SIDE = pomD(-0.8, -16.6, 3.1), POM_FRONT = pomD(0, -17.0, 3.15), POM_BACK = pomD(0, -17.0, 3.15);
    HEADWEAR.bobble_hat = {
      fill: "#cc292b",
      fillRule: "nonzero",
      side: `M-10.6,-2 C-11.2,-11 -4,-14.2 1,-13.8 C6.6,-13.4 11.2,-9.6 10.6,-4 Z M-11,-1.6 L10.8,-3.8 L11,-6.6 L-11.2,-4.6 Z ${POM_SIDE}`,
      front: `M-10.8,-3 C-11,-12 -5,-14.4 0,-14.4 C5,-14.4 11,-12 10.8,-3 Z M-11.2,-2.4 L11.2,-2.4 L11.2,-5.6 L-11.2,-5.6 Z ${POM_FRONT}`,
      back: `M-10.9,-1 C-11.2,-12 -5,-14.4 0,-14.4 C5,-14.4 11.2,-12 10.9,-1 Z M-11.2,0 L11.2,0 L11.2,-3.4 L-11.2,-3.4 Z ${POM_BACK}`,
      lines: {
        side: "M-7.8,-2.0 L-7.9,-4.8 M-3.6,-2.4 L-3.7,-5.2 M0.8,-2.8 L0.7,-5.6 M5.2,-3.3 L5.1,-6.0 M8.8,-3.6 L8.7,-6.3",
        front: "M-7.8,-2.5 L-7.8,-5.5 M-3.9,-2.5 L-3.9,-5.5 M0,-2.5 L0,-5.5 M3.9,-2.5 L3.9,-5.5 M7.8,-2.5 L7.8,-5.5",
        back: "M-7.8,-0.1 L-7.8,-3.3 M-3.9,-0.1 L-3.9,-3.3 M0,-0.1 L0,-3.3 M3.9,-0.1 L3.9,-3.3 M7.8,-0.1 L7.8,-3.3",
      },
      lineW: 0.55,
      lineOpacity: 0.45,
      init: (F, w, i) => {
        const pc = w && (w.pomColor || w.bobbleColor);
        if (!pc) return;
        const p = el("path", { fill: pc, stroke: INK, "stroke-width": 1.2, "stroke-linejoin": "round" });
        F.head.insertBefore(p, F.wear[i + 1] || null);
        const byV = { side: POM_SIDE, front: POM_FRONT, back: POM_BACK };
        p.setAttribute("d", byV[F.view || "side"] || POM_SIDE);
        (F.hooks ||= []).push((view) => p.setAttribute("d", byV[view] || POM_SIDE));
      },
    };

    // hijab: clean matte head-and-neck wrap framing the face oval + shoulder drape so neck never gaps on head tilt
    HEADWEAR.hijab = {
      fill: "#1c1e22",
      fillRule: "evenodd",
      side: "M-11.8,7.4 C-13.8,-5.2 -7.4,-13.8 0.8,-13.6 C6.8,-13.4 10.6,-10.2 10.9,-6.2 C7.8,-7.6 4.6,-7.4 2.2,-6.0 C-0.8,-4.2 -1.8,0.4 -1.2,5.6 C0.2,8.0 3.4,8.8 6.8,8.0 C5.6,10.6 1.4,11.8 -3.6,11.4 C-8.2,11.0 -11.0,9.6 -11.8,7.4 Z",
      front: "M-12.2,6.8 C-13.6,-5.8 -7.8,-14.0 0,-14.0 C7.8,-14.0 13.6,-5.8 12.2,6.8 C10.8,10.6 5.6,12.2 0,12.2 C-5.6,12.2 -10.8,10.6 -12.2,6.8 Z M0,-7.4 C-5.4,-7.4 -8.2,-3.0 -7.6,2.8 C-7.1,7.2 -4.0,9.4 0,9.4 C4.0,9.4 7.1,7.2 7.6,2.8 C8.2,-3.0 5.4,-7.4 0,-7.4 Z",
      back: "M-12.4,8.6 C-13.8,-5.6 -7.8,-14.0 0,-14.0 C7.8,-14.0 13.8,-5.6 12.4,8.6 C7.6,11.4 -7.6,11.4 -12.4,8.6 Z",
      under: {
        side: "M-11.2,4.5 C-12.2,9.8 -8.6,12.8 -2.2,12.2 L-2.6,5.5 Z",
        front: "",
        back: "M-9.5,4.0 L9.5,4.0 L10.2,11.5 L-10.2,11.5 Z",
      },
      init: (F, w) => {
        const col = (w && w.color) || "#1c1e22", foldCol = shadeOf(col, 1.45);
        const g = el("g", {}, F.g);
        const drape = el("path", { fill: col, stroke: INK, "stroke-width": 1.05, "stroke-linejoin": "round" }, g);
        const fold = el("path", { fill: "none", stroke: foldCol, "stroke-width": 0.55, "stroke-linecap": "round", opacity: 0.65 }, g);
        // keep over coat collar, under top arm/head
        if (F.head && F.head.parentNode === F.g) F.g.insertBefore(g, F.head);
        (F.hooks ||= []).push((view, J) => {
          if (!J || !J.head || !J.sh) return;
          const u = J.up || [0, -1], p = [-u[1], u[0]], dn = [-u[0], -u[1]];
          const hc = J.head.c, ha = (J.head.ang || 0) * D2R, co = Math.cos(ha), si = Math.sin(ha);
          const hq = (x, y) => [hc[0] + x * co - y * si, hc[1] + x * si + y * co];
          const atS = (x, y) => add(add(J.sh, mul(p, x)), mul(dn, y));
          if (view === "side") {
            const a0 = hq(-10.2, 7.6), a1 = hq(3.2, 9.6), b1 = atS(5.6, 5.2), b0 = atS(-6.4, 5.8), bm = atS(0.2, 7.6);
            drape.setAttribute("d", `M${P(a0)} L${P(a1)} Q${P(atS(5.2, 2.4))} ${P(b1)} Q${P(bm)} ${P(b0)} Q${P(atS(-6.6, 2.0))} ${P(a0)} Z`);
            fold.setAttribute("d", `M${P(hq(-4.8, 9.8))} Q${P(atS(-0.4, 4.4))} ${P(atS(3.8, 4.6))}`);
          } else {
            const aL = hq(-9.8, 7.8), aR = hq(9.8, 7.8), bR = atS(8.4, 5.4), bL = atS(-8.4, 5.4), bm = atS(0, 8.2);
            drape.setAttribute("d", `M${P(aL)} L${P(aR)} L${P(bR)} Q${P(bm)} ${P(bL)} Z`);
            fold.setAttribute("d", view === "front" ? `M${P(atS(-5.2, 2.8))} Q${P(atS(0, 5.8))} ${P(atS(5.2, 2.8))}` : `M${P(atS(-4.6, 3.6))} Q${P(atS(0, 5.4))} ${P(atS(4.6, 3.6))}`);
          }
        });
      },
    };

    // ---------------------------------------------------------------- 10. BODY cab_belt (diagonal + lap seatbelt holding seated cab driver)
    BODY.cab_belt = {
      over: true,
      make: (F, a, g) => ({
        s: el("path", { fill: "none", stroke: INK, "stroke-width": 3.4, "stroke-linecap": "round" }, g),
        c: el("path", { fill: "none", stroke: (a && a.color) || "#343a42", "stroke-width": 2.1, "stroke-linecap": "round" }, g),
        b: el("path", { fill: "#c9d0d6", stroke: INK, "stroke-width": 0.55, "stroke-linejoin": "round" }, g),
      }),
      draw: (o, J, a, st) => {
        const on = (a && a.always) || (st && st._cabBelt44) || (J && J._cabBelt44);
        const kn = J.knee && J.knee[0], hp = J.hip;
        const seated = kn && hp && Math.abs(kn[0] - hp[0]) > Math.abs(kn[1] - hp[1]) * 0.85 && J.rot == null;
        if (!on && !seated) { o.s.setAttribute("d", ""); o.c.setAttribute("d", ""); o.b.setAttribute("d", ""); return; }
        const u = J.up || [0, -1], perp = [-u[1], u[0]], side = !J.view || J.view === "side";
        const shTop = add(add(J.sh, mul(perp, side ? -3.4 : -5.6)), mul(u, 1.8));
        const hipLatch = add(add(hp, mul(perp, side ? 3.8 : 5.4)), mul(u, 1.4));
        const lapBack = add(add(hp, mul(perp, side ? -3.4 : -5.6)), mul(u, 0.8));
        const d = `M${P(shTop)} L${P(hipLatch)} M${P(lapBack)} L${P(hipLatch)}`;
        o.s.setAttribute("d", d); o.c.setAttribute("d", d);
        o.b.setAttribute("d", `M${P(add(hipLatch, [-1.5, -1.3]))} L${P(add(hipLatch, [1.5, -1.3]))} L${P(add(hipLatch, [1.5, 1.3]))} L${P(add(hipLatch, [-1.5, 1.3]))} Z`);
      },
    };

    // ---------------------------------------------------------------- 11. POSES & CYCLES (E044 Pass A)
    const SIT44 = () => [{ ik: [21, 0], bend: "up" }, { ik: [19, 0], bend: "up" }];
    const POSES44 = {
      // Rosa sitting on floor at dawn with her spear laid horizontally across her knees, hands gripping the shaft (sh_s2_074)
      sit_pole_lap: () => ({
        lean: 12, bob: 39, ht: 14,
        legs: [{ ik: [27, 0], bend: "up" }, { ik: [23, 0], bend: "up" }],
        arms: [{ ik: [18, -15], elbow: "down" }, { ik: [26, -14.5], elbow: "down" }],
        _lap44: true,
      }),
      // Caught off-balance on a narrow warehouse steel I-beam when the slung tube swings round (sh_s9_024)
      beam_wobble: () => ({
        lean: -14, bob: 5, ht: 10,
        legs: [{ ik: [5, 0] }, { ik: [-11, -7], bend: "up" }],
        arms: [{ a: 146, e: -16 }, { a: -54, e: 22 }],
      }),
      // Belted dead metro driver straining forward in his cab seat, both hands clawing (sh_s1_123–125)
      z_seat_claw: () => ({
        lean: 26, bob: 20, ht: -6,
        legs: SIT44(),
        arms: [{ a: 86, e: 18 }, { a: 100, e: 12 }],
        _cabBelt44: true,
      }),
      // Dorota leaning her full body weight down onto a crowbar wedged through the blast-door wheel spokes (sh_s5_054)
      lean_wheel_bar: () => ({
        lean: 40, bob: 14, ht: 14,
        legs: [{ ik: [19, 0] }, { ik: [-24, 0] }],
        arms: [{ ik: [23, -44], elbow: "up" }, { ik: [27, -42], elbow: "up" }],
      }),
      // Planted-pole low brace crouch + upward finish heave + caught snapping runner
      plant_brace44: () => ({
        lean: 28, bob: 18, ht: 6,
        legs: [{ ik: [24, 0] }, { ik: [-26, 0] }],
        arms: [{ ik: [10, -40], elbow: "down" }, { ik: [24, -46], elbow: "down" }],
      }),
      plant_heave44: () => ({
        lean: 10, bob: 6, ht: -8,
        legs: [{ ik: [24, 0] }, { ik: [-22, 0] }],
        arms: [{ ik: [18, -68], elbow: "down" }, { ik: [30, -80], elbow: "down" }],
      }),
      z_plant_caught44: () => ({
        lean: -14, bob: 5, ht: 8,
        legs: [{ ik: [14, 0] }, { ik: [-18, -2] }],
        arms: [{ a: 94, e: 14 }, { a: 108, e: 10 }],
      }),
      // Ducking low + stepping high through a breached brick wall hole (`pass_hole`, sh_s4_069)
      pass_duck44: () => ({
        lean: 46, bob: 24, ht: 20,
        legs: [{ ik: [18, -6], bend: "up" }, { ik: [-14, 0] }],
        arms: [{ ik: [14, -34], elbow: "down" }, { ik: [22, -38], elbow: "down" }],
      }),
      // Sliding rapidly down the steep wooden escalator steps on one's back / heels (`stair_slide`, sh_s4_023–027)
      stair_slide_back44: () => ({
        lean: -52, bob: 34, ht: 28,
        legs: [{ ik: [32, -4], bend: "up" }, { ik: [28, -2], bend: "up" }],
        arms: [{ ik: [-12, -8], elbow: "back" }, { ik: [8, -18], elbow: "down" }],
      }),
      stair_slide_feet44: () => ({
        lean: -26, bob: 26, ht: 14,
        legs: [{ ik: [28, 0], bend: "up" }, { ik: [20, -2], bend: "up" }],
        arms: [{ a: 54, e: 24 }, { a: -38, e: 28 }],
      }),
      // Splayed ragdoll silhouette for end-over-end escalator shaft tumbles (`tumble { endOverEnd: true }`)
      tumble_flail44: () => ({
        lean: 16, bob: 8, ht: -14,
        legs: [{ a: 46, k: 34 }, { a: -38, k: 48 }],
        arms: [{ a: 152, e: 22 }, { a: -42, e: 36 }],
      }),
      // Drawing on the back of one's raised hand (`sh_s7_009`, Finn drawing the clock tower)
      draw_on_hand: () => ({
        lean: 12, ht: 24,
        legs: [{ a: 5, k: 2 }, { a: -4, k: 1 }],
        arms: [{ ik: [14, -56], elbow: "down" }, { ik: [16, -58], elbow: "down" }],
      }),
    };
    for (const k of Object.keys(POSES44)) {
      if (POSE[k]) throw new Error("H2 rig: E044A pose name taken: " + k);
      POSE[k] = POSES44[k];
    }
    // Preserve custom flags (`_lap44`, `_cabBelt44`) on `joints(pose)` output so prop.__place / body.draw can read them directly
    if (window.H2 && window.H2.joints) {
      const jPrev44 = joints;
      joints = function (p) {
        const J = jPrev44(p);
        if (p && p._lap44) J._lap44 = true;
        if (p && p._cabBelt44) J._cabBelt44 = true;
        return J;
      };
      window.H2.joints = joints;
    }
    if (window.H2 && window.H2.TIRED23) {
      window.H2.TIRED23.sit_pole_lap = { plant: [0, 1], group: "floor" };
      window.H2.TIRED23.lean_wheel_bar = { plant: [0, 1], group: "low" };
    }

    // CYCLE balance_walk: cautious heel-to-toe tightrope walk along narrow steel I-beams, arms held wide for balance, eyes on the beam
    if (CYCLE.balance_walk || CYCLE.z_seat_claw) throw new Error("H2 rig: E044A cycle name taken");
    const TAU44 = 2 * Math.PI;
    CYCLE.balance_walk = (ph) => {
      const u = ((ph % 1) + 1) % 1;
      // 2 careful short heel-to-toe steps per cycle (stride ~22 units/half-cycle = ~44 units/cycle)
      const footStep = (off) => {
        const q = (u + off) % 1;
        if (q < 0.45) {
          const v = q / 0.45, e = v * v * (3 - 2 * v);
          return { ik: [-11 + 22 * e, -3.6 * Math.sin(Math.PI * v)] };
        }
        const v = (q - 0.45) / 0.55;
        return { ik: [11 - 22 * v, 0] };
      };
      const tilt = Math.sin(TAU44 * u), dip = Math.sin(TAU44 * u * 2);
      return {
        lean: 8 + 2.2 * dip,
        bob: 4 + 1.4 * Math.abs( tilt ),
        ht: 16,
        legs: [footStep(0), footStep(0.5)],
        arms: [
          { a: -64 + 12 * tilt, e: 16 + 6 * dip },
          { a: 112 - 12 * tilt, e: -14 - 6 * dip },
        ],
      };
    };

    // CYCLE z_seat_claw: belted cab zombie straining & alternating clawing arms forward against the diagonal belt
    CYCLE.z_seat_claw = (ph) => {
      const s = Math.sin(TAU44 * ph), c = Math.cos(TAU44 * ph);
      return {
        lean: 25 + 5 * Math.max(-0.4, s),
        bob: 20,
        ht: -6 + 7 * c,
        legs: SIT44(),
        arms: [
          { a: 86 + 14 * s, e: 18 - 10 * s },
          { a: 96 - 14 * s, e: 14 + 10 * s },
        ],
        _cabBelt44: true,
      };
    };
  }
