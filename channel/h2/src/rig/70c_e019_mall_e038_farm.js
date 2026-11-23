  // ---- H2-E019 engine pass A (CEO × Merrick Grand mall items, 2026-11-18) — guide/cast-items.md "H2-E019 Merrick items",
  // guide/fight-matrix.md "H2-E019 weapons". Additive only: two new `look`s on PROPS.halligan (`ribbon_scissors`, `strainer`),
  // PROPS.golf_club redrawn on the bat-v2 forearm frame at motion ≥ 14 (or `iron: true`; below 14 the old drawing, unchanged), baton
  // `tele: true`, torch `look: "long"`, HAIR stick_bun, HEADWEAR chopsticks / party_hat, BODY necktie / bottle_strap, PROPS placard /
  // solar_panel / noodle_bowl. Nothing drawn before changes.
  {
    const ink = (g, d, fill, w, extra) => el("path", { d, fill: fill ?? "none", stroke: INK, "stroke-width": w ?? 0.8, "stroke-linejoin": "round", "stroke-linecap": "round", ...(extra || {}) }, g);
    const line = (g, d, col, w, extra) => el("path", { d, fill: "none", stroke: col, "stroke-width": w, "stroke-linecap": "round", "stroke-linejoin": "round", ...(extra || {}) }, g);
    const M14on = () => { const c = typeof window !== "undefined" && window.H2_DATA && window.H2_DATA.cast; return !!((c && c.motion >= 14) || (H2_MATRIX && H2_MATRIX._shot14)); };
    const textLines = (g, lines, cx, cy, W, H, fill, maxFs) => {
      if (!lines.length) return;
      const tg = el("g", {}, g); g.__unmirror = tg;
      const mx = Math.max(...lines.map((l) => l.length)), fs = Math.min(maxFs, W / (mx * 0.82), H / (lines.length * 1.12));
      const y0 = cy - ((lines.length - 1) * fs * 1.12) / 2;
      lines.forEach((ln, i) => { const t = el("text", { x: n2(cx), y: n2(y0 + i * fs * 1.12 + fs * 0.36), "font-family": "H2Hand, 'Segoe Print', cursive", "font-weight": 700, "font-size": n2(fs), fill, "text-anchor": "middle" }, tg); t.textContent = ln; });
    };

    // PROP halligan { look: "ribbon_scissors", open?: 0..1, color? (#d8b04a) } — the giant gold ceremonial ribbon scissors of the
    // opening (Day 0): two big gold ring handles round / behind the fist, the pivot just past it, the closed blades one long narrow
    // gold blade to a point 34 past the fist (= the halligan frame: bar family, len 34, every motion-14 long-bar blow — the swing
    // into the temple, the overhead crack, the handle jab `hal_haft` at one too close). `open` spreads the two pieces about the pivot
    // (the ribbon cut on the stage).
    const scissorsDraw = (g, o) => {
      o = o || {};
      const c = o.color || "#d8b04a", dk = shadeOf(c, 0.74), hi = "#f8e7a6", op = Math.max(0, Math.min(1, +o.open || 0)), a = op * 36;
      const G = o.lying ? el("g", { transform: "translate(-12,-1.6) rotate(-90)" }, g) : g;
      for (const sd of [-1, 1]) {
        const K = el("g", a ? { transform: `rotate(${n2(-sd * a / 2)},0,1.6)` } : {}, G);
        ink(K, `M0,0.6 L${n2(sd * 2.3)},3.6 L${n2(sd * 1.5)},18 L${n2(sd * 0.2)},34.2 L0,34.2 Z`, sd < 0 ? c : dk, 0.75); // one blade
        // its ring handle on the other side, behind the fist (two strokes: ink under gold)
        el("ellipse", { cx: n2(-sd * 2.9), cy: -6.4, rx: 2.5, ry: 4.4, fill: "none", stroke: INK, "stroke-width": 2.8 }, K);
        el("ellipse", { cx: n2(-sd * 2.9), cy: -6.4, rx: 2.5, ry: 4.4, fill: "none", stroke: c, "stroke-width": 1.4 }, K);
        line(K, `M${n2(-sd * 0.6)},-1.6 L${n2(-sd * 0.2)},1.4`, INK, 1.6);
      }
      line(G, "M-1.1,5 L-0.5,30", hi, 0.5); // the shine down the blade
      el("circle", { cx: 0, cy: 1.6, r: 1.05, fill: dk, stroke: INK, "stroke-width": 0.6 }, G); // the pivot screw
    };
    // PROP halligan { look: "strainer", color? (#c08a34 brass), mesh? (#dcbc6c) } — Hana's long-handled brass noodle strainer (a
    // spider): a brass rod handle with a hanging ring at the butt and a wide shallow round wire-mesh basket at the far end (26–36 past
    // the fist). Same frame / reach as the halligan (bar family, len 34): jam the basket into a face (`bar_jab`, auto blows), hook an
    // ankle (`swing_low` / `bar_low` with `pt: "knee", down: "legs"`).
    const strainerDraw = (g, o) => {
      o = o || {};
      const c = o.color || "#c08a34", rim = shadeOf(c, 0.66), mesh = o.mesh || "#dcbc6c";
      const G = o.lying ? el("g", { transform: "translate(-12,-1.6) rotate(-90)" }, g) : g;
      line(G, "M0,-10 L0,27", INK, 2.5); line(G, "M0,-10 L0,27", c, 1.25); // the brass rod
      line(G, "M0.35,-8 L0.35,25", "#f3dc9a", 0.4);
      el("ellipse", { cx: 0, cy: -12, rx: 1.3, ry: 1.7, fill: "none", stroke: INK, "stroke-width": 1.3 }, G); // the hanging ring
      el("ellipse", { cx: 0, cy: -12, rx: 1.3, ry: 1.7, fill: "none", stroke: c, "stroke-width": 0.6 }, G);
      const B = "M0,26 C-7,26 -7.4,36.6 0,36.6 C7.4,36.6 7,26 0,26 Z";
      ink(G, B, mesh, 1.15, { "fill-opacity": 0.72 }); // the wire basket (its round face to the viewer)
      line(G, "M-5.2,28.6 L5.2,28.6 M-6.2,31.3 L6.2,31.3 M-5.4,34 L5.4,34 M-3,26.6 L-3.4,36.1 M0,26.1 L0,36.5 M3,26.6 L3.4,36.1", rim, 0.32);
      line(G, "M0,26 C-6.6,26.1 -6.9,36.3 0,36.5", rim, 0.7, { opacity: 0.7 }); // the brass rim
    };
    const halPrev = PROPS.halligan;
    PROPS.halligan = (g, o) => (o && o.look === "ribbon_scissors" ? scissorsDraw(g, o) : o && o.look === "strainer" ? strainerDraw(g, o) : halPrev(g, o));

    // PROP golf_club (motion ≥ 14, or `iron: true`) — the long golf iron (the CEO's weapon from Day 9): ON along the forearm like the
    // bat v2 (same placement / floor clearance: PROPS.bat's frame), a black rubber grip 5 behind the fist (room for both hands), a thin
    // steel shaft and the iron's small angled head at 44–47 (WEAPON golf_club = bat family, len 46: the two-hand bat blows
    // bat_swing_* / bat_chop*, motion-8 variety, auto at every height incl. a stair above). `color` (shaft), `head`.
    // `lying: true` = a free stage prop on the floor (origin = the middle of its lower edge).
    const golfOld = PROPS.golf_club;
    const golfArt = (g, o) => {
      const st = (o && o.color) || "#c3cad0", head = (o && o.head) || "#9aa3aa";
      line(g, "M0,8.6 L0,44", INK, 2.2); line(g, "M0,8.6 L0,44", st, 1.05);
      line(g, "M0.3,12 L0.3,42.4", "#eef2f5", 0.35);
      ink(g, "M-1.3,-5.6 L1.3,-5.6 L1.05,9.4 L-1.05,9.4 Z", "#1c1c1c", 0.6); // the black grip
      ink(g, "M-0.9,42.6 L0.9,42.6 L1.5,46.4 C-1,47.6 -5,47.9 -6.8,47.2 C-7.7,46.6 -7.5,45.3 -6.4,44.8 L-1.2,44.5 Z", head, 0.75); // the head (toe to −x)
      line(g, "M-5.8,46.3 L-1,45.8", "#d6dbdf", 0.35);
    };
    PROPS.golf_club = (g, o) => {
      if (!((o && (o.iron || o.v2)) || M14on())) return golfOld(g, o);
      if (o && o.lying) { el("ellipse", { cx: 5, cy: -0.3, rx: 26, ry: 1.2, fill: "#000", opacity: 0.18 }, g); golfArt(el("g", { transform: "translate(26,-1.6) rotate(90)" }, g), o); return; }
      PROPS.bat(g, { ...(o || {}), v2: true }); // the bat v2 placement (g.__place); its drawing is replaced below
      while (g.firstChild) g.removeChild(g.firstChild);
      golfArt(g, o);
    };

    // PROP baton { tele: true, lying? } — the security chief's black TELESCOPIC baton, racked open: a black foam grip at the fist and
    // three steel-black sections to a ball tip 24 past it (fight matrix bar family, len 24 — the existing `baton` entry). Without
    // `tele` the old conductor's baton, unchanged.
    const batonPrev = PROPS.baton;
    PROPS.baton = (g, o) => {
      if (!o || !o.tele) return batonPrev(g, o);
      const G = o.lying ? el("g", { transform: "translate(-10,-1.4) rotate(-90)" }, g) : g;
      line(G, "M0,8 L0,16", INK, 2.1); line(G, "M0,8 L0,16", "#2c2f33", 1.1);
      line(G, "M0,15.6 L0,23", INK, 1.75); line(G, "M0,15.6 L0,23", "#3a3e43", 0.8);
      line(G, "M0.32,9.6 L0.3,22.4", "#8d949b", 0.3);
      ink(G, "M-1.3,-3.4 L1.3,-3.4 L1.2,8.6 L-1.2,8.6 Z", "#18191b", 0.65); // the foam grip
      el("circle", { cx: 0, cy: 23.6, r: 1.05, fill: "#2c2f33", stroke: INK, "stroke-width": 0.55 }, G); // the tip
    };

    // PROP torch { look: "long", color? (#c4cbd1 silver), on?: false (dark lens) } — Orrin's long silver torch along the forearm:
    // a knurled barrel, a flared head and a warm lens 17 past the fist. Light beams stay stage `beam` objects.
    const torchPrev = PROPS.torch;
    PROPS.torch = (g, o) => {
      if (!o || o.look !== "long") return torchPrev(g, o);
      const c = o.color || "#c4cbd1", G = o.lying ? el("g", { transform: "translate(-6,-1.8) rotate(-90)" }, g) : g;
      ink(G, "M-1.5,-6.8 L1.5,-6.8 L1.5,12.4 L-1.5,12.4 Z", c, 0.75);
      line(G, "M-0.9,-4.6 L0.9,-4.6 M-0.9,-2.6 L0.9,-2.6 M-0.9,-0.6 L0.9,-0.6", shadeOf(c, 0.68), 0.4);
      line(G, "M0.6,1.4 L0.6,11.4", "#f2f5f7", 0.4);
      ink(G, "M-1.6,-7.6 L1.6,-7.6 L1.6,-6.6 L-1.6,-6.6 Z", shadeOf(c, 0.6), 0.55); // the tail cap
      ink(G, "M-1.5,12.2 L1.5,12.2 L2.6,16.2 L-2.6,16.2 Z", c, 0.75); // the head
      ink(G, "M-2.5,15.9 L2.5,15.9 L2.5,17 L-2.5,17 Z", o.on === false ? "#9aa3aa" : "#fff0a6", 0.6); // the lens
    };

    // HAIR stick_bun (women's set v2, one outline — H2-E019 Hana): black hair pulled up smooth into a high round bun on the crown (the
    // top_bun's seamless outline); its identity is the pair of chopsticks stuck through the bun = HEADWEAR `chopsticks` (list it).
    HAIR.stick_bun = JSON.parse(JSON.stringify(HAIR.top_bun));
    // HEADWEAR chopsticks { color? (#b03a2e red lacquer) } — two chopsticks crossed through a high bun (stick_bun / top_bun), their
    // thick ends out above it; side / front / back.
    const stick = (x1, y1, x2, y2, w1, w2) => { const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L; return `M${n2(x1 + nx * w1)},${n2(y1 + ny * w1)} L${n2(x2 + nx * w2)},${n2(y2 + ny * w2)} L${n2(x2 - nx * w2)},${n2(y2 - ny * w2)} L${n2(x1 - nx * w1)},${n2(y1 - ny * w1)} Z`; };
    const STK_FB = stick(4.6, -13, -5.8, -18.6, 0.4, 0.62) + " " + stick(-4.6, -13, 5.8, -18.6, 0.4, 0.62);
    HEADWEAR.chopsticks = { fill: "#b03a2e", strokeW: 0.5, fillRule: "nonzero", side: stick(-4.4, -12.4, 6, -18.6, 0.4, 0.62) + " " + stick(5.4, -12.2, -5.2, -18.4, 0.4, 0.62), front: STK_FB, back: STK_FB };
    // HEADWEAR party_hat { color? (#d8b04a gold) } — the opening-day paper party hat: a plain cone on the crown, one solid colour
    // (no stripes, no pom-pom, no text: look rule 5.9). The dead of the opening day wear it (W01 zmg_* variants).
    HEADWEAR.party_hat = {
      fill: "#d8b04a", strokeW: 1.1,
      side: "M-5.6,-8.6 L-1.4,-22.6 C-1,-23.6 0.4,-23.6 0.6,-22.6 L5.2,-9.4 C1.6,-7.9 -2.2,-7.8 -5.6,-8.6 Z",
      front: "M-5.8,-8.8 L-0.8,-22.8 C-0.4,-23.8 0.4,-23.8 0.8,-22.8 L5.8,-8.8 C2,-7.5 -2,-7.5 -5.8,-8.8 Z",
      back: "M-5.8,-8.8 L-0.8,-22.8 C-0.4,-23.8 0.4,-23.8 0.8,-22.8 L5.8,-8.8 C2,-7.5 -2,-7.5 -5.8,-8.8 Z",
    };

    // BODY necktie { color? (#d4a93a gold silk), loose?: true (the knot pulled down, the blade swinging a little — "loosened from Day
    // 1"), shirt?: false | colour (the white shirt V at the collar; default white) } — a long tie down the chest from the collar to
    // about the belt, over the jacket (list it AFTER the jacket); hidden from behind. Side view: a narrow strip in front of the chest.
    BODY.necktie = {
      make: (F, a, g) => ({ sh: a.shirt === false ? null : el("path", { fill: typeof a.shirt === "string" ? a.shirt : "#f2f0ea", stroke: INK, "stroke-width": 0.6, "stroke-linejoin": "round" }, g),
        t: el("path", { fill: a.color || "#d4a93a", stroke: INK, "stroke-width": 0.7, "stroke-linejoin": "round" }, g) }),
      draw: (o, J, a, st) => {
        if (J.view === "back") { o.t.setAttribute("d", ""); if (o.sh) o.sh.setAttribute("d", ""); return; }
        const u = J.up, perp = [-u[1], u[0]], side = J.view === "side", loose = !!a.loose;
        const T = Math.hypot(J.hip[0] - J.neck[0], J.hip[1] - J.neck[1]) || 30, Lb = T * 0.56;
        const sway = side && st && st.sec ? Math.max(-2, Math.min(2, -0.08 * ((st.sec.s || 0) + (st.sec.b || 0)))) : 0; // motion 3: the blade trails
        const at = (k, d) => add(add(J.neck, mul(perp, k)), mul(u, -d)); // k across (+ = the chest side in side view), d down the torso
        const k0 = loose ? 3.2 : 1.4, sw = (loose ? 1.1 : 0) + sway;
        if (side) {
          const f = 2.8;
          if (o.sh) o.sh.setAttribute("d", `M${P(at(f - 2.4, 0.6))} L${P(at(f + 1.3, 0.6))} L${P(at(f + 0.9, k0 + 4.4))} Z`);
          o.t.setAttribute("d", `M${P(at(f - 0.2, k0))} L${P(at(f + 1.5, k0))} L${P(at(f + 1.3, k0 + 1.8))} L${P(at(f + 0.1, k0 + 1.8))} Z ` +
            `M${P(at(f + 0.1, k0 + 1.8))} L${P(at(f + 1.3, k0 + 1.8))} L${P(at(f + 1.9 + sw * 0.6, k0 + Lb - 1.6))} L${P(at(f + 0.9 + sw, k0 + Lb))} L${P(at(f - 0.1 + sw * 0.6, k0 + Lb - 1.8))} Z`);
          return;
        }
        if (o.sh) o.sh.setAttribute("d", `M${P(at(-2.7, 0.4))} L${P(at(2.7, 0.4))} L${P(at(0, k0 + 5.6))} Z`);
        o.t.setAttribute("d", `M${P(at(-1.1, k0))} L${P(at(1.1, k0))} L${P(at(0.7, k0 + 1.9))} L${P(at(-0.7, k0 + 1.9))} Z ` +
          `M${P(at(-0.7, k0 + 1.9))} L${P(at(0.7, k0 + 1.9))} L${P(at(1.7 + sw, k0 + Lb - 1.6))} L${P(at(0.15 + sw, k0 + Lb))} L${P(at(-1.4 + sw, k0 + Lb - 1.6))} Z`);
      },
      over: true,
    };
    // BODY bottle_strap { color? (#cfe3e6 clear bottles), strap? (#3b3a33), n? (3) } — empty plastic bottles hanging neck-up from a
    // strap across the chest (the armed men's leader, Day 33): the strap shoulder → opposite hip, the bottles bunched at the hip.
    BODY.bottle_strap = {
      make: (F, a, g) => ({ s: el("path", { fill: "none", stroke: a.strap || "#3b3a33", "stroke-width": 1.3, "stroke-linecap": "round" }, g),
        b: el("path", { fill: a.color || "#cfe3e6", "fill-opacity": 0.9, stroke: INK, "stroke-width": 0.6, "stroke-linejoin": "round" }, g) }),
      draw: (o, J, a) => {
        const u = J.up, perp = [-u[1], u[0]], side = J.view === "side", back = J.view === "back";
        const s0 = add(J.sh, mul(perp, side ? -1.4 : back ? -4.6 : 4.6)), hp = add(J.hip, mul(perp, side ? -3.6 : back ? 5.4 : -5.4));
        o.s.setAttribute("d", `M${P(s0)} L${P(add(hp, mul(u, 1.6)))}`);
        const q = (c, hw, h0, h1) => `M${P(add(add(c, mul(perp, -hw)), mul(u, h0)))} L${P(add(add(c, mul(perp, hw)), mul(u, h0)))} L${P(add(add(c, mul(perp, hw)), mul(u, h1)))} L${P(add(add(c, mul(perp, -hw)), mul(u, h1)))} Z`;
        const n = Math.max(1, Math.min(4, a.n ?? 3)), ks = side ? [-1.2, 0.8, 2.6].slice(0, n) : [-2.4, 0, 2.4, 4.8].slice(0, n);
        o.b.setAttribute("d", ks.map((k, i) => { const c = add(add(hp, mul(perp, k)), mul(u, i % 2 ? 0.6 : 0)); return q(c, 1, 0.4, -6.2) + " " + q(c, 0.45, 2, 0.4); }).join(" "));
      },
      over: true,
    };

    // PROP placard { text? ("" — "\n" = a new line), color? (#c9a46e cardboard), ink? (#141414 marker), w? (26), h? (15),
    // rolled?: true } — a cardboard protest sign written in thick black marker (Hana's "YOU NEVER\nREAD MY\nLETTERS"; the window sign
    // "OPEN\n9 TO 9"): held upright by its lower edge in front of the body (the fist 3 above the lower edge; both hands = a pose with
    // arm 0 on the other side), the text big and centred and never mirrored. rolled: true = rolled up into a tube in the fist. As a
    // free stage prop (propped in a window) the origin is the middle of its lower edge (scale ≈ the plate's figure px / 100).
    PROPS.placard = (g, o) => {
      o = o || {}; const c = o.color || "#c9a46e";
      if (o.rolled) {
        ink(g, "M-1.7,-11.4 L1.7,-11.4 L1.7,9.4 L-1.7,9.4 Z", c, 0.75);
        el("ellipse", { cx: 0, cy: -11.4, rx: 1.7, ry: 0.7, fill: shadeOf(c, 0.8), stroke: INK, "stroke-width": 0.5 }, g);
        line(g, "M-0.6,-11.4 C-0.2,-11.8 0.6,-11.6 0.5,-11.2", INK, 0.35);
        line(g, "M-1.1,-6 L1.2,-6.6 M-1.1,3 L1.2,2.4", shadeOf(c, 0.8), 0.4);
        return;
      }
      const W = o.w || 26, H = o.h || 15, x0 = -W / 2, y0 = 3 - H;
      ink(g, `M${n2(x0)},${n2(y0)} L${n2(x0 + W)},${n2(y0 + 0.5)} L${n2(x0 + W - 0.3)},${n2(y0 + H)} L${n2(x0 + 0.2)},${n2(y0 + H - 0.3)} Z`, c, 0.9);
      line(g, `M${n2(x0 + 0.8)},${n2(y0 + 1.1)} L${n2(x0 + W - 0.8)},${n2(y0 + 1.5)}`, shadeOf(c, 1.12), 0.4, { opacity: 0.8 });
      textLines(g, String(o.text || "").split("\n").filter(Boolean), 0, y0 + H / 2, W - 3, H - 3, o.ink || "#141414", H * 0.36);
    };
    // PROP solar_panel { open?: false (folded = one panel), lying?: true, cable?: false } — the folding solar charger the size of a
    // laptop: two dark-blue cell panels side by side in a black frame with a centre hinge, a thin black cable off its lower corner.
    // Held: upright by its lower edge like the placard; lying: flat (on a sill, the roof), seen a little from above.
    PROPS.solar_panel = (g, o) => {
      o = o || {}; const open = o.open !== false, W = open ? 22 : 11, H = 8, cell = "#24407a", grid = "#6d8fc9";
      if (o.lying) {
        ink(g, `M${n2(-W / 2)},-1.4 L${n2(W / 2)},-1.4 L${n2(W / 2)},0 L${n2(-W / 2)},0 Z`, "#1b1c1f", 0.6);
        ink(g, `M${n2(-W / 2)},-1.4 L${n2(-W / 2 + 3)},-5 L${n2(W / 2 + 3)},-5 L${n2(W / 2)},-1.4 Z`, cell, 0.7);
        let d = ""; for (let i = 1; i < (open ? 6 : 3); i++) { const x = -W / 2 + (W * i) / (open ? 6 : 3); d += `M${n2(x)},-1.5 L${n2(x + 3)},-4.9 `; }
        line(g, d + `M${n2(-W / 2 + 1.5)},-3.2 L${n2(W / 2 + 1.5)},-3.2`, grid, 0.3);
        if (open) line(g, "M0,-1.4 L3,-5", "#1b1c1f", 0.7);
      } else {
        const y0 = 3 - H;
        ink(g, `M${n2(-W / 2)},${n2(y0)} L${n2(W / 2)},${n2(y0)} L${n2(W / 2)},3 L${n2(-W / 2)},3 Z`, "#1b1c1f", 0.7);
        ink(g, `M${n2(-W / 2 + 0.8)},${n2(y0 + 0.8)} L${n2(W / 2 - 0.8)},${n2(y0 + 0.8)} L${n2(W / 2 - 0.8)},2.2 L${n2(-W / 2 + 0.8)},2.2 Z`, cell, 0);
        let d = ""; for (let i = 1; i < (open ? 6 : 3); i++) { const x = -W / 2 + (W * i) / (open ? 6 : 3); d += `M${n2(x)},${n2(y0 + 0.8)} L${n2(x)},2.2 `; }
        line(g, d + `M${n2(-W / 2 + 0.8)},${n2(y0 + H / 2)} L${n2(W / 2 - 0.8)},${n2(y0 + H / 2)}`, grid, 0.3);
        if (open) line(g, `M0,${n2(y0)} L0,3`, "#1b1c1f", 0.9);
      }
      if (o.cable !== false) line(g, `M${n2(W / 2 - 0.6)},${o.lying ? 0 : 3} C${n2(W / 2 + 1)},${o.lying ? 2.4 : 7} ${n2(W / 2 + 4)},${o.lying ? 1.6 : 8} ${n2(W / 2 + 6)},${o.lying ? 0.2 : 6}`, "#1b1b1b", 0.6);
    };
    // PROP noodle_bowl { text? ("KWAN'S NOODLES"), print? (#c8322b), full?: true (noodles + broth), lying?: true (on its side) } —
    // Kwan's white noodle bowl printed with the shop's name in red round its side (legible only in a close / insert: scale 4–6), held
    // flat on the fingers (origin = the hand under its foot) or as a free prop on a floor / counter (origin = the middle of its foot).
    PROPS.noodle_bowl = (g, o) => {
      o = o || {}; const G = o.lying ? el("g", { transform: "rotate(-80) translate(0,-1)" }, g) : g;
      if (o.full) { ink(G, "M-5.8,-6.6 C-3,-8.2 3,-8.2 5.8,-6.6 C3,-5.6 -3,-5.6 -5.8,-6.6 Z", "#c99a4a", 0.5); line(G, "M-4,-6.8 C-2.6,-7.8 -1.4,-6 0,-7 C1.4,-7.9 2.6,-6.1 4,-7", "#f3d98a", 0.55); }
      ink(G, "M-6.4,-6.6 L6.4,-6.6 C6.4,-2 3.8,-0.8 2.4,-0.6 L2.6,0 L-2.6,0 L-2.4,-0.6 C-3.8,-0.8 -6.4,-2 -6.4,-6.6 Z", "#f6f4ee", 0.8);
      line(G, "M-6.2,-5.6 C-3,-4.8 3,-4.8 6.2,-5.6", o.print || "#c8322b", 0.45);
      textLines(G, [String(o.text ?? "KWAN'S NOODLES")].filter(Boolean), 0, -3.2, 10.4, 2.2, o.print || "#c8322b", 1.6);
    };
    ["placard", "solar_panel", "noodle_bowl"].forEach((k) => PROP_UPRIGHT.add(k));
  }
  // ---- H2-E019 engine pass A END (rig)
  // ---- H2-E038 engine pass A (farmer items, 2026-11-20) — guide/cast-items.md "H2-E038 items", guide/fights-combat.md "Flame weeder
  // fights", guide/animals-farm-site.md "H2-E038 cattle". Additive: new names / new opt-in options only (nothing drawn before changes;
  // the pitchfork's tines-first frame only at h2/cast.json motion ≥ 16 or with `fight: true`).
  {
    const ink = (g, d, fill, w, extra) => el("path", { d, fill: fill ?? "none", stroke: INK, "stroke-width": w ?? 0.8, "stroke-linejoin": "round", "stroke-linecap": "round", ...(extra || {}) }, g);
    const line = (g, d, col, w, extra) => el("path", { d, fill: "none", stroke: col, "stroke-width": w, "stroke-linecap": "round", "stroke-linejoin": "round", ...(extra || {}) }, g);
    const castMotion = () => { const c = typeof window !== "undefined" && window.H2_DATA && window.H2_DATA.cast; return (c && c.motion) || 0; };

    // ================= THE FLAME WEEDER =================
    // PROP weeder_wand { pilot?: true (the tiny blue pilot flame at the tip), lying?: true } — drawn in the GUN frame (origin = the trigger
    // hand on the grip at the back end, +x toward the tip, bore y −3): black trigger grip + valve, a long black wand (≈ 1.1 m, 62 units),
    // a steel cone at the tip. A gun-family prop: it sits at the ready (low, tip down) in every walk and plain pose; the wand poses aim it
    // and put the support hand ON it (grip2 [18, −2]). GUN.weeder_wand.muzzle = the cone's mouth (stage flame_jet starts there).
    GUN.weeder_wand = { muzzle: [63, -3], eject: [0, -3], kind: "flame" };
    PROPS.weeder_wand = (g, o) => {
      o = o || {};
      const G = o.lying ? el("g", { transform: "translate(-30,-1.5)" }, g) : g;
      ink(G, "M-1.8,-1.4 L1.8,-1.4 L1.2,4.6 L-2.4,4.0 Z", "#1a1b1d", 0.75); // trigger grip
      ink(G, "M1.4,-1 C1.6,1.4 3.6,1.6 4.2,0.2", "none", 0.6); // trigger guard
      ink(G, "M-4.6,-5.2 L5.4,-5.2 L5.4,-1 L-4.6,-1 Z", "#2a2c2f", 0.75); // valve body
      line(G, "M5,-3 L56,-3", INK, 2.9); line(G, "M5,-3 L56,-3", "#26282b", 1.5); // the wand
      line(G, "M6,-3.6 L55,-3.6", "#4d5157", 0.4);
      ink(G, "M15,-4.6 L21,-4.6 L21,-1.4 L15,-1.4 Z", "#1a1b1d", 0.6); // the support grip
      ink(G, "M55.4,-4.4 L62.8,-6 L62.8,0 L55.4,-1.6 Z", "#b9c0c6", 0.7); // steel cone
      line(G, "M56.6,-3.8 L61.8,-4.8", "#e6eaed", 0.4);
      line(G, "M-0.6,4.4 C-1,6.4 -2.6,7.4 -4.4,7.6", INK, 2.2); line(G, "M-0.6,4.4 C-1,6.4 -2.6,7.4 -4.4,7.6", "#202124", 1.1); // hose stub
      if (o.pilot !== false && !o.lying) {
        const pf = el("path", { fill: "#5aa8ff", stroke: "#2a5bd8", "stroke-width": 0.35, opacity: 0.95 }, G), pc = el("path", { fill: "#e4f4ff" }, G);
        const set = (t) => { const k = 1 + 0.18 * Math.sin((t || 0) * 23) + 0.1 * Math.sin((t || 0) * 37); pf.setAttribute("d", `M62.8,-4.6 C64.4,-4.6 ${n2(65 + 2.4 * k)},-3.6 ${n2(65.4 + 2.6 * k)},-3 C${n2(65 + 2.4 * k)},-2.4 64.4,-1.4 62.8,-1.4 Z`); pc.setAttribute("d", `M62.9,-3.7 C63.8,-3.6 ${n2(64.2 + k)},-3.2 ${n2(64.6 + k)},-3 C${n2(64.2 + k)},-2.8 63.8,-2.4 62.9,-2.3 Z`); };
        set(0); g.__tick = set;
      }
      g.__place = gunPlace(g);
    };
    // wand poses (side view facing right; aim = the wand's angle, + = tip down; the support hand lands on it by grip2)
    const WG = [18, -2];
    const WAND = {
      wand_ready: () => ({ lean: 4, bob: 2, ht: 4, legs: [{ a: 12, k: 8 }, { a: -10, k: 4 }], arms: [{ a: 40, e: 30 }, { ik: [8, -50], elbow: "down" }], aim: 40, grip2: WG }),
      wand_aim: () => ({ lean: 9, bob: 5, ht: 2, legs: [{ a: 24, k: 18 }, { a: -24, k: 6 }], arms: [{ a: 40, e: 30 }, { ik: [12, -53], elbow: "down" }], aim: 2, grip2: WG }),
      wand_aim_low: () => ({ lean: 16, bob: 8, ht: 12, legs: [{ a: 26, k: 26 }, { a: -22, k: 8 }], arms: [{ a: 40, e: 30 }, { ik: [13, -51], elbow: "down" }], aim: 32, grip2: WG }),
      wand_aim_up: () => ({ lean: -4, bob: 3, ht: -10, legs: [{ a: 20, k: 12 }, { a: -24, k: 6 }], arms: [{ a: 40, e: 30 }, { ik: [10, -58], elbow: "down" }], aim: -32, grip2: WG }),
      wand_sweep: () => ({ lean: 8, bob: 6, ht: 2, legs: [{ a: 28, k: 22 }, { a: -26, k: 8 }], arms: [{ a: 40, e: 30 }, { ik: [12, -52], elbow: "down" }], aim: 8, grip2: WG }),
      // the wand swung like a bar (a body blow: hit.getup): raised back over the shoulder, then brought across into the chest
      wand_club_wind: () => ({ lean: -8, bob: 4, ht: -4, legs: [{ ik: [18, 0] }, { ik: [-22, 0] }], arms: [{ a: 40, e: 30 }, { ik: [0, -82], elbow: "down" }], aim: -132, grip2: [12, -2], reachTip: 40 }),
      wand_club: () => ({ lean: 18, bob: 6, ht: 6, legs: [{ ik: [26, 0] }, { ik: [-22, 0] }], arms: [{ a: 40, e: 30 }, { ik: [20, -66], elbow: "down" }], aim: 14, grip2: [12, -2], reachTip: 40 }),
      // walking with the wand over the near shoulder (tip back and up), the free arm swinging
      wand_carry: () => ({ lean: 3, legs: [{ a: 5, k: 2 }, { a: -4, k: 1 }], arms: [{ a: -8, e: 10 }, { ik: [7, -70], elbow: "down" }], aim: -158, grip2: false }),
    };
    for (const k in WAND) { if (POSE[k]) throw new Error("H2 rig: E038 pose name taken: " + k); POSE[k] = WAND[k]; }
    // fight matrix: the wand (family "wand" — the burn poses by the head's height; stage turns a burn strike into the jet before any
    // melee pass, so these are never placed like a melee blow). The club is the written pose pair wand_club_wind → wand_club.
    if (H2_MATRIX) {
      H2_MATRIX.WEAPON.weeder_wand = { fam: "wand", len: 62 };
      H2_MATRIX.BLOWS.wand = [["wand_aim_up", "wand_ready"], ["wand_aim", "wand_ready"], ["wand_aim_low", "wand_ready"], ["wand_aim_low", "wand_ready", 1]];
      // the burn pose for a target: dy = target head − wand grip height (rig units, + = below), dx = horizontal distance (units)
      H2_MATRIX.wandPick = (dx, dy, lying) => { const a = Math.atan2(dy, Math.max(20, Math.abs(dx))) / D2R; return lying || a > 13 ? "wand_aim_low" : a < -11 ? "wand_aim_up" : "wand_aim"; };
    }
    // BODY weeder_tank { color? (#8d9298 steel grey), straps?: true, hose?: true, empty?: true (story only — nothing changes) } — the
    // steel cylinder on two shoulder straps (≈ 0.55 of the torso, round top), a black hose from its foot round the hip to the wand's
    // grip (to the hand holding a weeder_wand; else a slack loop at the hip). Side: on the back; front: the straps (the tank's top
    // edge over each shoulder); back: the tank over the back.
    BODY.weeder_tank = {
      make: (F, a, g) => {
        const c = a.color || "#8d9298";
        const hose = a.hose === false ? null : { ink: el("path", { fill: "none", stroke: INK, "stroke-width": 2.5, "stroke-linecap": "round" }, g), col: el("path", { fill: "none", stroke: "#202124", "stroke-width": 1.3, "stroke-linecap": "round" }, g) };
        const st = el("path", { fill: "none", stroke: "#26282b", "stroke-width": 1.7, "stroke-linecap": "round" }, g);
        const tank = el("path", { fill: c, stroke: INK, "stroke-width": 1.15, "stroke-linejoin": "round" }, g);
        const shine = el("path", { fill: "none", stroke: shadeOf(c, 1.3), "stroke-width": 0.7, "stroke-linecap": "round" }, g);
        const cap = el("path", { fill: "#2a2c2f", stroke: INK, "stroke-width": 0.6 }, g);
        return { hose, st, tank, shine, cap };
      },
      draw: (o, J, a, st, F) => {
        const u = J.up, perp = [-u[1], u[0]], side = J.view === "side", back = J.view === "back", front = J.view === "front";
        const hh = 8.6, hw = side ? 4.2 : 4.8, cc = add(lerpP(J.sh, J.hip, 0.4), mul(perp, side ? -8.6 : 0));
        const Q = (x, y) => P(add(add(cc, mul(perp, x)), mul(u, y)));
        if (front) {
          o.tank.setAttribute("d", ""); o.shine.setAttribute("d", ""); o.cap.setAttribute("d", "");
          o.st.setAttribute("d", `M${P(add(J.sh, mul(perp, -3.8)))} l${P(mul(u, -12))} M${P(add(J.sh, mul(perp, 3.8)))} l${P(mul(u, -12))}`);
        } else {
          o.tank.setAttribute("d", `M${Q(-hw, -hh)} L${Q(-hw, hh - hw)} C${Q(-hw, hh + hw * 0.35)} ${Q(hw, hh + hw * 0.35)} ${Q(hw, hh - hw)} L${Q(hw, -hh)} C${Q(hw, -hh - 1.4)} ${Q(-hw, -hh - 1.4)} ${Q(-hw, -hh)} Z`);
          o.shine.setAttribute("d", `M${Q(hw * 0.45, hh - hw - 0.4)} L${Q(hw * 0.45, -hh + 1.2)}`);
          o.cap.setAttribute("d", `M${Q(-1.2, hh + hw * 0.25 - 0.4)} L${Q(-1.2, hh + hw * 0.25 + 1.6)} L${Q(1.2, hh + hw * 0.25 + 1.6)} L${Q(1.2, hh + hw * 0.25 - 0.4)} Z`);
          o.st.setAttribute("d", side && a.straps !== false ? `M${Q(hw * 0.4, hh - 2)} C${P(add(J.sh, mul(perp, -1)))} ${P(add(J.sh, mul(perp, 3)))} ${P(add(lerpP(J.sh, J.hip, 0.45), mul(perp, 3.2)))}` : back && a.straps !== false ? `M${P(add(J.sh, mul(perp, -3.8)))} L${Q(-hw * 0.6, hh)} M${P(add(J.sh, mul(perp, 3.8)))} L${Q(hw * 0.6, hh)}` : "");
        }
        if (!o.hose) return;
        const pr = st && st.prop !== undefined ? st.prop : F && F.prop, ty = pr && (typeof pr === "string" ? pr : pr.type), bot = add(cc, mul(u, -hh - 1));
        let d;
        if (ty === "weeder_wand") {
          const h = J.hand[(pr && pr.hand) ?? 1], hip = add(J.hip, mul(u, -4));
          d = `M${P(bot)} C${P(add(add(bot, mul(u, -10)), mul(perp, side ? 1 : 0)))} ${P(add(hip, [0, 9]))} ${P(add(h, [-2.6, 6]))} S${P(add(h, [-1, 3]))} ${P(h)}`;
        } else d = back || side ? `M${P(bot)} C${P(add(bot, mul(u, -12)))} ${P(add(add(J.hip, mul(u, -10)), mul(perp, side ? 6 : 4)))} ${P(add(add(J.hip, mul(u, 1)), mul(perp, side ? 4 : 5)))}` : "";
        o.hose.ink.setAttribute("d", d); o.hose.col.setAttribute("d", d);
      },
    };

    // ================= BURNING (cycles; the flames are drawn by stage.js) =================
    const flail = (th, k) => [{ a: 128 + 38 * Math.sin(th * 2.3) * k, e: 26 + 34 * Math.sin(th * 3.1 + 1) }, { a: 146 + 40 * Math.sin(th * 2.3 + 2.2) * k, e: 20 + 36 * Math.sin(th * 2.7 + 2) }];
    if (CYCLE.run) CYCLE.burn_run = (ph) => { const p = CYCLE.run(ph), th = ph * 2 * Math.PI; return { ...p, lean: (p.lean || 0) + 4 + 6 * Math.sin(th * 0.5), arms: flail(th, 1) }; };
    if (CYCLE.walk) CYCLE.burn_stagger = (ph) => { const p = CYCLE.walk(ph), th = ph * 2 * Math.PI; return { ...p, lean: -12 + 14 * Math.sin(th * 0.5 + 0.6), ht: -10 + 8 * Math.sin(th), arms: flail(th, 1.1) }; };
    // a dead one held off at the end of a catch pole: leaning hard into the loop, arms clawing forward, feet scrabbling
    CYCLE.z_strain = (ph) => { const th = ph * 2 * Math.PI; return { lean: 22 + 5 * Math.sin(th), ht: 6, bob: 2, legs: [{ a: 22 + 12 * Math.sin(th), k: 12 + 14 * Math.max(0, Math.sin(th)) }, { a: -28 + 12 * Math.sin(th + Math.PI), k: 10 + 14 * Math.max(0, Math.sin(th + Math.PI)) }], arms: [{ a: 96 + 14 * Math.sin(th * 2), e: -8 + 16 * Math.sin(th * 2 + 1) }, { a: 102 + 14 * Math.sin(th * 2 + 2), e: -6 + 14 * Math.sin(th * 2) }] }; };
    CYCLE.burn_flail = (ph) => { const th = ph * 2 * Math.PI; return { lean: -10 + 12 * Math.sin(th * 0.5), ht: -12 + 10 * Math.sin(th), bob: 2 + 2 * Math.sin(th * 2), legs: [{ a: 12 + 14 * Math.sin(th), k: 10 + 16 * Math.max(0, Math.sin(th)) }, { a: -14 + 14 * Math.sin(th + Math.PI), k: 8 + 16 * Math.max(0, Math.sin(th + Math.PI)) }], arms: flail(th, 1.2) }; };

    // ================= CATCH POLE (Cass) =================
    // PROP catch_pole { color? (#b9c0c6 steel) } — gun-family frame (origin = the rear fist on the black grip, +x toward the far end): a
    // 1.5 m steel pole (86 units past the fist), the cable loop at the far end (`loop`: the loop's centre = GUN.catch_pole.muzzle).
    GUN.catch_pole = { muzzle: [90, -1], eject: [0, 0], kind: "none" };
    PROPS.catch_pole = (g, o) => {
      const c = (o && o.color) || "#b9c0c6";
      line(g, "M-14,-1 L86,-1", INK, 2.8); line(g, "M-14,-1 L86,-1", c, 1.5);
      ink(g, "M-15,-2.6 L-3,-2.6 L-3,0.6 L-15,0.6 Z", "#1c1d1f", 0.6); // rear grip
      ink(g, "M84,-2.6 L88,-2.6 L88,0.6 L84,0.6 Z", "#3a3d41", 0.6); // the tube end
      el("ellipse", { cx: 91.5, cy: -1, rx: 3.6, ry: 4.6, fill: "none", stroke: INK, "stroke-width": 1.5 }, g); // the cable loop
      el("ellipse", { cx: 91.5, cy: -1, rx: 3.6, ry: 4.6, fill: "none", stroke: "#cfd5da", "stroke-width": 0.6 }, g);
      line(g, "M-3,-2 L84,-2", "#2a2c2f", 0.45); // the cable down the pole
      g.__place = gunPlace(g);
    };
    const CP = {
      catch_ready: () => ({ lean: 6, bob: 3, ht: 2, legs: [{ a: 18, k: 12 }, { a: -16, k: 4 }], arms: [{ a: 40, e: 30 }, { ik: [4, -58], elbow: "down" }], aim: 14, grip2: [22, -1] }),
      // braced back, pole level at neck height of a dead one ≈ 100 units ahead (the loop holds it there)
      catch_hold: () => ({ lean: -12, bob: 6, ht: -4, legs: [{ a: 26, k: 16 }, { a: -30, k: 6 }], arms: [{ a: 40, e: 30 }, { ik: [6, -64], elbow: "down" }], aim: -7, grip2: [24, -1] }),
    };
    for (const k in CP) { if (POSE[k]) throw new Error("H2 rig: E038 pose name taken: " + k); POSE[k] = CP[k]; }

    // ================= PITCHFORK (farm) =================
    // At motion ≥ 16 (cast) or with `fight: true` the pitchfork in a pose that sets `aim` (every staff_* blow, fork_lift / fork_toss) is
    // drawn on along the aim with the THREE TINES LEADING (the tine tips 66 past the fist = the matrix's striking point, the handle 34
    // behind it, where grip2 holds it). `hay: true` = a forkful of hay on the tines (also PROP fork_hay). Carried (no aim) = as before.
    {
      const fork0 = PROPS.pitchfork;
      const forkHay = (G, x0, w) => { ink(G, `M${x0 - 2},-3 C${x0 + 1},-9 ${x0 + w * 0.5},-11 ${x0 + w},-7 C${x0 + w + 3},-4 ${x0 + w + 2},2.6 ${x0 + w - 2},3.4 C${x0 + w * 0.5},5 ${x0 + 2},4 ${x0 - 2},2 Z`, "#d8bf6a", 0.8); line(G, `M${x0 + 2},-5 L${x0 + 7},-8 M${x0 + w * 0.5},-6 L${x0 + w * 0.6},-10 M${x0 + w - 3},-4 L${x0 + w + 2},-6 M${x0 + 3},1 L${x0 + w - 2},-1`, "#a8873a", 0.45); };
      PROPS.pitchfork = (g, o) => {
        o = o || {};
        const old = el("g", {}, g); fork0(old, o);
        if (o.hay) { const hg = el("g", { transform: "translate(0,-50) rotate(-90)" }, old); forkHay(hg, -2, 14); }
        // motion 37 (2026-11-23, E038 backlog "tines pass the head"): the tine TIPS at 66 = the matrix's striking point (they reached 70)
        const mkFork = (dx) => {
          const G = el("g", { opacity: 0 }, g);
          line(G, `M-34,0 L${49 + dx},0`, INK, 3.1); line(G, `M-34,0 L${49 + dx},0`, (o && o.color) || "#9a6a3a", 1.7);
          ink(G, `M${48.6 + dx},-1.3 L${48.6 + dx},1.3 L${52 + dx},1.1 L${52 + dx},-1.1 Z`, "#8e959b", 0.7);
          const a = 52 + dx, b = 57.4 + dx, c = 54 + dx, e = 70 + dx;
          const tn = `M${e},-6.2 L${b},-6.2 C${c},-6.2 ${a},-3.6 ${a},0 C${a},3.6 ${c},6.2 ${b},6.2 L${e},6.2 M${a},0 L${e},0`;
          line(G, tn, INK, 3); line(G, tn, "#b8bfc5", 1.6);
          if (o.hay) forkHay(G, 54 + dx, 15);
          return G;
        };
        const nw16 = mkFork(0); let nw37 = null; // made on the first motion-37 frame only (an older episode's DOM stays byte-identical)
        const M37 = () => { const c = window.H2_DATA && window.H2_DATA.cast; return !!((c && c.motion >= 37) || (H2_MATRIX && H2_MATRIX._shot37)); };
        let nw = nw16;
        const want = () => !!o.fight || castMotion() >= 16;
        g.__place = (J, st, pr) => {
          const cur = pr || o, i = cur.hand ?? 1;
          if (!(want() && J.aim != null && i === 1)) { old.setAttribute("opacity", 1); nw16.setAttribute("opacity", 0); if (nw37) nw37.setAttribute("opacity", 0); return false; }
          if (M37() && !nw37) nw37 = mkFork(-4);
          nw = M37() ? nw37 : nw16; const off = nw === nw37 ? nw16 : nw37; if (off) off.setAttribute("opacity", 0);
          old.setAttribute("opacity", 0); nw.setAttribute("opacity", 1);
          const flip = cur.upright === false && Math.abs(((cur.rot || 0) % 360) - 180) < 1; // stage's old staff_ground flip: not needed here
          g.setAttribute("transform", `translate(${P(J.hand[1])}) rotate(${n2(J.aim + (flip ? 0 : cur.rot || 0))}) scale(${n2(cur.scale || 1)})`);
          return true;
        };
      };
      PROPS.fork_hay = (g, o) => PROPS.pitchfork(g, { ...(o || {}), hay: true });
      PROP_UPRIGHT.add("fork_hay");

      // hay forking over a rail: the fork low and level in the hay, both hands (fork_lift), then swung up and over (fork_toss)
      const FK = {
        fork_lift: () => ({ lean: 24, bob: 12, ht: 14, legs: [{ a: 30, k: 30 }, { a: -24, k: 8 }], arms: [{ a: 40, e: 30 }, { ik: [18, -46], elbow: "down" }], aim: 16, grip2: [-18, 0], elbow2: "down" }),
        fork_toss: () => ({ lean: -10, bob: 2, ht: -12, legs: [{ a: 18, k: 8 }, { a: -22, k: 6 }], arms: [{ a: 40, e: 30 }, { ik: [12, -84], elbow: "down" }], aim: -38, grip2: [-18, 0], elbow2: "down" }),
      };
      for (const k in FK) { if (POSE[k]) throw new Error("H2 rig: E038 pose name taken: " + k); POSE[k] = FK[k]; }
    }

    // ================= GUNS + SMALL PROPS =================
    // PROP shotgun { look: "double" } — the grain man's double-barrelled shotgun: two barrels side by side (seen from the side: two lines
    // with a rib), wooden stock + fore-end, the break-open hinge, no pump (the pump step does nothing on it). `open: true` = broken open.
    {
      const sg0 = PROPS.shotgun;
      PROPS.shotgun = (g, o) => {
        if (!o || o.look !== "double") return sg0(g, o);
        const w = o.color || "#7a4f2c", d = "#1c1d1f";
        ink(g, "M-13.6,-6.2 L-3,-4.8 L-1.2,-1 L-2,2.8 L-3.6,2.4 L-4,-0.6 L-13.6,0.6 C-14.4,0.4 -14.4,-6 -13.6,-6.2 Z", w, 0.8);
        ink(g, "M-3,-5.8 L5,-5.8 L5,-1.2 L-3,-1.2 Z", "#3a3d40", 0.8); // action
        ink(g, "M0.8,-0.8 C0.8,1.6 3,1.6 3.6,0.4", "none", 0.7);
        const B = el("g", { transform: o.open ? "rotate(14 5 -3)" : "" }, g);
        ink(B, "M5,-6 L32.6,-6 L32.6,-3.2 L5,-3.2 Z", d, 0.7); ink(B, "M5,-3.2 L32.6,-3.2 L32.6,-0.6 L5,-0.6 Z", d, 0.7);
        line(B, "M6,-3.2 L32,-3.2", "#4a4f55", 0.4);
        ink(B, "M8,-1 L20,-1 L19,1.2 L8.6,1.2 Z", w, 0.6); // fore-end
        el("circle", { cx: 5, cy: -3, r: 0.9, fill: "#8e959b", stroke: INK, "stroke-width": 0.4 }, g); // hinge pin
        g.__place = gunPlace(g);
      };
      GUN["shotgun:double"] = { muzzle: [33, -3.4], eject: [5, -4.6], kind: "shotgun" };
    }
    // PROP shell_box { color? (#c8302a), open?: true } — a small red box of shotgun shells (held flat, or a free prop on a shelf / the
    // ground: origin = its bottom middle). No text.
    PROPS.shell_box = (g, o) => {
      const c = (o && o.color) || "#c8302a";
      ink(g, "M-4.4,-5.4 L4.4,-5.4 L4.4,0 L-4.4,0 Z", c, 0.75); ink(g, "M-4.4,-5.4 L-2.8,-7 L6,-7 L4.4,-5.4 Z", shadeOf(c, 1.2), 0.6); ink(g, "M4.4,-5.4 L6,-7 L6,-1.6 L4.4,0 Z", shadeOf(c, 0.75), 0.6);
      if (o && o.open) for (let i = 0; i < 4; i++) { ink(g, `M${n2(-3.2 + i * 2)},-5.4 L${n2(-3.2 + i * 2)},-7.6 L${n2(-1.8 + i * 2)},-7.6 L${n2(-1.8 + i * 2)},-5.4`, "#c8302a", 0.4); el("rect", { x: n2(-3.3 + i * 2), y: -8.4, width: 1.6, height: 0.9, fill: "#c9a43a", stroke: INK, "stroke-width": 0.3 }, g); }
    };
    // PROP cow_bell { color? (#c9a43a brass), strap? (#6b4a2a) } — Clover's big brass bell on its leather strap, held by the strap in the
    // fist, the bell hanging below (upright). Rung = stage `bell_ring { follow, from: "hand" }` (set-pieces.md).
    PROPS.cow_bell = (g, o) => {
      const c = (o && o.color) || "#c9a43a", s = (o && o.strap) || "#6b4a2a";
      line(g, "M-1.6,-1 C-3,2 -2.4,5 -1.2,6.6 M1.6,-1 C3,2 2.4,5 1.2,6.6", INK, 2); line(g, "M-1.6,-1 C-3,2 -2.4,5 -1.2,6.6 M1.6,-1 C3,2 2.4,5 1.2,6.6", s, 1);
      ink(g, "M-2.6,6.6 L2.6,6.6 L4.6,15 C2,16 -2,16 -4.6,15 Z", c, 0.85);
      line(g, "M1.2,7.6 L2.8,14.2", shadeOf(c, 1.35), 0.5);
      el("circle", { cx: 0, cy: 16, r: 1.1, fill: "#5a4a2a", stroke: INK, "stroke-width": 0.4 }, g);
    };
    // PROP dance_ticket { n? (2), color? (#f2a6c4 pink), text?: true } — two small pink cardboard tickets fanned in the fingers (a free
    // prop on the straw: `lying: true`). The words SHOW DANCE · CLOSING NIGHT · ADMIT ONE are drawn small (legible only in a close
    // insert: free prop scale 8–12); `text: false` = blank; `top: true` = words only on the front ticket (a fanned pair
    // never overlaps its text — H2-E038).
    PROPS.dance_ticket = (g, o) => {
      o = { read: true, ...(o || {}) }; /* debt pass 3: unmirrored words by default (`read: false` = the old mirrored drawing) */ const c = o.color || "#f2a6c4", n = o.n ?? 2, G = o.lying ? el("g", { transform: "translate(0,-0.6) scale(1,0.45)" }, g) : g;
      if (o.read && o.big) { // `big: true` with `read` (owner 2026-11-20, E038 8:11 "ticket words too small / back one blank"): the pair fanned
        // wider (22° apart), the words BIG on EVERY ticket (title 2.3, the back one's words peek out past the front), each in its own unmirror group
        const U = [];
        for (let i = 0; i < n; i++) {
          const T = el("g", { transform: `rotate(${(i - (n - 1) / 2) * 22}) translate(${i * 3},${-i * 1.2})` }, G);
          ink(T, "M-5.5,-9.5 L5.5,-9.5 L5.5,-1 L-5.5,-1 Z", c, 0.5);
          const TT = el("g", { "data-layout-allow-overlap": "" }, T); U.push(TT); // a fanned pair overlaps on purpose (hyperframes check)
          if (o.text !== false) [["SHOW DANCE", -6.6, 2.3, 9.4], ["CLOSING NIGHT", -4.3, 1.45, 8.2], ["ADMIT ONE", -2.1, 1.45, 6]].forEach(([s, y, fs, tl]) => {
            const tx = el("text", { x: 0, y, "text-anchor": "middle", "font-family": "League Gothic, Impact, sans-serif", "font-size": fs, fill: "#3a1a2a", textLength: tl, lengthAdjust: "spacingAndGlyphs" }, TT); tx.textContent = s;
          });
        }
        g.__unmirror = U; return;
      }
      for (let i = 0; i < n; i++) {
        const T = el("g", { transform: `rotate(${(i - (n - 1) / 2) * 14}) translate(${i * 1.6},${-i * 0.6})` }, G);
        ink(T, "M-5,-9 L5,-9 L5,-1 L-5,-1 Z", c, 0.5);
        line(T, "M-4.2,-6.2 L4.2,-6.2", shadeOf(c, 0.8), 0.2, { "stroke-dasharray": "0.5 0.5" });
        // `read: true` (opt-in, 2026-11-20): the front ticket's words sit in an unmirror group — readable when the holder faces left
        const TT = o.read && (!o.top || i === n - 1) ? (g.__unmirror = el("g", {}, T)) : T;
        if (o.text !== false && (!o.top || i === n - 1)) [["SHOW DANCE", -7.1, 1.5], ["CLOSING NIGHT", -4.6, 1.15], ["ADMIT ONE", -2.4, 1.15]].forEach(([s, y, fs]) => {
          const tx = el("text", { x: 0, y, "text-anchor": "middle", "font-family": "League Gothic, Impact, sans-serif", "font-size": fs, fill: "#3a1a2a" }, TT); tx.textContent = s;
        });
      }
    };
    // PROP padlock { tag?: "#c8302a", open?: true } — the stock-gate padlock: a key in the lock with a red key tag hanging from it (`tag`
    // = its colour), `open: true` = the shackle sprung up out of the body. Without both: as before.
    {
      const pad0 = PROPS.padlock;
      PROPS.padlock = (g, o) => {
        const r = pad0(g, o);
        if (o && o.open) { const sh = g.firstChild; if (sh && sh.setAttribute) sh.setAttribute("transform", "translate(0,-2.6)"); }
        if (o && o.tag) { line(g, "M0.6,0.4 L0.6,2.6", "#b8bfc5", 0.9); line(g, "M0.6,2.6 C0.4,4 1,5 1.6,5.6", "#cfc6ae", 0.4); ink(g, "M0.4,5.4 L4.6,5.4 L4.6,8.4 L0.4,8.4 Z", typeof o.tag === "string" ? o.tag : "#c8302a", 0.45); }
        return r;
      };
    }
    // PROP blanket { fill? } — the folded blanket's colour (default grey, unchanged; `color` stays ignored as before): the sky-blue fleece = { type: "blanket", fill: "#8fc4ea" }
    { const bl0 = PROPS.blanket; PROPS.blanket = (g, o) => { const r = bl0(g, o); if (o && o.fill) { const b = g.firstChild; if (b && b.setAttribute) b.setAttribute("fill", o.fill); const f = b && b.nextSibling; if (f && f.setAttribute) f.setAttribute("stroke", shadeOf(o.fill, 1.15)); } return r; }; }
    // PROP feed_tub { color? (#1f2022), full?: "#c9a24e" (feed) | true } — a big black rubber feed tub (≈ 0.6 m across): a free prop on the
    // ground (origin = its bottom middle; scale ≈ the figure scale × 100 / 30) or carried in both hands (carry_front).
    PROPS.feed_tub = (g, o) => {
      const c = (o && o.color) || "#1f2022";
      ink(g, "M-11,-10 L11,-10 L9,0 L-9,0 Z", c, 0.9); ink(g, "M-11.8,-10.8 C-6,-12.6 6,-12.6 11.8,-10.8 C6,-9 -6,-9 -11.8,-10.8 Z", shadeOf(c, 1.6), 0.8);
      if (o && o.full) ink(g, "M-10.4,-10.8 C-6,-12 6,-12 10.4,-10.8 C6,-9.8 -6,-9.8 -10.4,-10.8 Z", typeof o.full === "string" ? o.full : "#c9a24e", 0);
      line(g, "M-8,-7 L-7,-1.6", shadeOf(c, 1.8), 0.5);
    };
    // PROP vet_case { color? (#7d848b) } — the vet's heavy grey case carried by its top handle (hangs below the fist, upright).
    PROPS.vet_case = (g, o) => {
      const c = (o && o.color) || "#7d848b";
      line(g, "M-2.4,3.2 L-2.4,0.4 L2.4,0.4 L2.4,3.2", INK, 1.4);
      ink(g, "M-8,3 L8,3 L8,14 L-8,14 Z", c, 0.9); line(g, "M-8,5.6 L8,5.6", shadeOf(c, 0.75), 0.6);
      ink(g, "M-1.4,4.2 L1.4,4.2 L1.4,6.6 L-1.4,6.6 Z", "#c9a43a", 0.4);
    };
    // PROP kit_roll { color? (#8a7a56 canvas), ties? (#3a2e1e) } — one rolled canvas kit roll with two ties, held by a tie (hangs) or
    // as a free prop (`lying: true`: on its side).
    PROPS.kit_roll = (g, o) => {
      const c = (o && o.color) || "#8a7a56", tie = (o && o.ties) || "#3a2e1e", G = o && o.lying ? el("g", { transform: "translate(0,-3) rotate(90)" }, g) : g;
      ink(G, "M-3,2 L3,2 L3,14 L-3,14 Z", c, 0.85); el("ellipse", { cx: 0, cy: 14, rx: 3, ry: 1.1, fill: shadeOf(c, 0.8), stroke: INK, "stroke-width": 0.6 }, G);
      line(G, "M-3.2,5 L3.2,5 M-3.2,11 L3.2,11", tie, 0.9); line(G, "M0,0 L0,5", tie, 0.7);
    };
    ["shell_box", "cow_bell", "dance_ticket", "feed_tub", "vet_case", "kit_roll"].forEach((k) => PROP_UPRIGHT.add(k));

    // ================= CAST ITEMS =================
    // HEADWEAR straw_hat { color? (#d9b96a) } — Amos's frayed wide-brimmed straw hat: a round crown, a wide flat brim, a few broken straws
    // poking out of the brim edge. One solid colour (look rule 5.9). Held = PROP straw_hat (= prop hat { kind: "straw_hat" }).
    HEADWEAR.straw_hat = {
      fill: "#d9b96a", fillRule: "nonzero",
      side: "M-7,-8.2 C-7.6,-15 -3.2,-17.2 1,-16.8 C5,-17.2 8,-14.4 7.4,-8.2 Z M-17,-8.8 C-10,-6.8 10,-6.8 17,-8.8 C16,-5.8 8,-5 0,-5 C-8,-5 -16,-5.8 -17,-8.8 Z M-16.8,-8.6 L-19.6,-9.8 L-17.2,-7.6 Z M16.8,-8.4 L19.4,-6.8 L16.4,-7 Z M10.4,-5.4 L11.4,-3.2 L8.8,-5.2 Z M-5.8,-5 L-6.6,-2.8 L-4.4,-4.9 Z",
      front: "M-7.2,-8.6 C-7.6,-15.6 -3.6,-17.6 0,-17.6 C3.6,-17.6 7.6,-15.6 7.2,-8.6 Z M-18,-9 C-12,-6.2 12,-6.2 18,-9 C17,-5.2 9,-4 0,-4 C-9,-4 -17,-5.2 -18,-9 Z M-17.8,-8.8 L-20.4,-9.6 L-17.6,-7.4 Z M17.8,-8.8 L20.2,-7.2 L17.2,-7.2 Z M6,-4.3 L6.8,-2 L4.6,-4.1 Z M-9.4,-4.6 L-10.4,-2.6 L-8,-4.4 Z",
      back: "M-7.2,-8.6 C-7.6,-15.6 -3.6,-17.6 0,-17.6 C3.6,-17.6 7.6,-15.6 7.2,-8.6 Z M-18,-9 C-12,-6.2 12,-6.2 18,-9 C17,-5.2 9,-4 0,-4 C-9,-4 -17,-5.2 -18,-9 Z M-17.8,-8.8 L-20.4,-9.6 L-17.6,-7.4 Z M17.8,-8.8 L20.2,-7.2 L17.2,-7.2 Z M3,-4.1 L3.6,-1.8 L1.6,-4 Z",
    };
    PROPS.straw_hat = (g, o) => PROPS.hat(g, { ...(o || {}), kind: "straw_hat" });
    // FACEWEAR beard { style: "long", color? } — the drover's LONG beard: from the sideburns round the jaw, hanging to a point on the chest.
    {
      const LONG = {
        side: "M-5.2,-1.2 C-3.2,2.2 0.2,3 4.6,2.2 C7.8,1.7 10.6,2.1 11.4,3.5 C11.8,7 10.8,12 9.8,17 C8.6,22 6.6,26.4 4.2,28.6 C2.6,25.2 0.8,22 -1.2,19 C-3.6,15 -5.2,10 -5.6,5 C-5.8,2.6 -5.6,0.6 -5.2,-1.2 Z",
        front: "M-10.1,-0.2 C-8.2,1.8 -5.4,2.8 -2.8,2.2 C-1.2,1.8 1.2,1.8 2.8,2.2 C5.4,2.8 8.2,1.8 10.1,-0.2 C11,4.4 10,10 8,15 C6,21 3,26 0,29.4 C-3,26 -6,21 -8,15 C-10,10 -11,4.4 -10.1,-0.2 Z",
        back: "",
      };
      const fr = FACEWEAR.beard.frame;
      FACEWEAR.beard.frame = (p, w, F, view, ex, gz) => {
        if (fr) fr(p, w, F, view, ex, gz);
        if (w.style === "long" || w.long) { const want = LONG[view] || ""; if (p.getAttribute("d") !== want) p.setAttribute("d", want); }
      };
    }
    // BODY work_shirt { color? (#9a4a2a rust), rolled?: true } — a plain work shirt with the sleeves rolled to the elbow (a short sleeve
    // with a turned-up cuff band) and an open collar V. BODY scrubs { color? (#2f6b4a bottle green) } — a vet's scrubs top: short sleeves,
    // a V-neck. Both one solid colour (the cuff / V are the same colour, a shade darker).
    if (BODY.polo) {
      const polo = BODY.polo;
      const mk = (def, extra) => ({
        make: (F, a, g) => { const o = polo.make(F, { ...a, color: a.color || def }, g), c = a.color || def; o.e38 = extra.make(g, c, a); return o; },
        draw: (o, J, a, st, F) => { polo.draw(o, J, a, st, F); extra.draw(o.e38, J, a); },
      });
      BODY.work_shirt = mk("#9a4a2a", {
        make: (g, c) => ({ cuffs: [0, 1].map(() => el("path", { fill: "none", stroke: shadeOf(c, 0.78), "stroke-width": 4.6, "stroke-linecap": "butt" }, g)), v: el("path", { fill: shadeOf(c, 0.7), stroke: INK, "stroke-width": 0.5, "stroke-linejoin": "round" }, g) }),
        draw: (E, J, a) => {
          const u = J.up, perp = [-u[1], u[0]], side = J.view === "side";
          [0, 1].forEach((i) => E.cuffs[i].setAttribute("d", a.rolled === false ? "" : `M${P(lerpP(J.sh, J.elbow[i], 0.52))} L${P(lerpP(J.sh, J.elbow[i], 0.64))}`));
          const n = add(J.neck, mul(u, -2.4));
          E.v.setAttribute("d", J.view === "back" ? "" : side ? `M${P(add(n, mul(perp, 1.6)))} L${P(add(add(n, mul(u, -4.6)), mul(perp, 2.8)))} L${P(add(n, mul(perp, 3.2)))} Z` : `M${P(add(n, mul(perp, -2.2)))} L${P(add(n, mul(u, -5)))} L${P(add(n, mul(perp, 2.2)))} Z`);
        },
      });
      BODY.scrubs = mk("#2f6b4a", {
        make: (g, c) => ({ v: el("path", { fill: shadeOf(c, 0.62), stroke: INK, "stroke-width": 0.5, "stroke-linejoin": "round" }, g) }),
        draw: (E, J) => {
          const u = J.up, perp = [-u[1], u[0]], side = J.view === "side", n = add(J.neck, mul(u, -2.2));
          E.v.setAttribute("d", J.view === "back" ? "" : side ? `M${P(add(n, mul(perp, 1)))} L${P(add(add(n, mul(u, -6)), mul(perp, 3)))} L${P(add(n, mul(perp, 3.4)))} Z` : `M${P(add(n, mul(perp, -3)))} L${P(add(n, mul(u, -7)))} L${P(add(n, mul(perp, 3)))} Z`);
        },
      });
    }
    // BODY dusty { color? (#cbbf9f), head? (#d3cdbd) } — grain dust from cap to boots, still ALIVE: a grey-beige film over the body lines
    // and whatever is worn before it in the list (list it LAST), a few specks, the head tinted grey (a living head only — a dead head
    // keeps its colour). The grain man: body [..., { type: "dusty" }].
    BODY.dusty = {
      make: (F, a, g) => {
        const c = a.color || "#cbbf9f";
        const film = el("path", { fill: "none", stroke: c, "stroke-width": 3.4, "stroke-linecap": "round", "stroke-linejoin": "round", opacity: 0.55 }, g);
        const torso = el("path", { fill: "none", stroke: c, "stroke-width": 7, "stroke-linecap": "round", opacity: 0.4 }, g);
        const specks = el("path", { fill: "none", stroke: shadeOf(c, 1.12), "stroke-width": 0.9, "stroke-linecap": "round", "stroke-dasharray": "0.2 3.2", opacity: 0.9 }, g);
        if (F.headC && F.spec.kind !== "zombie") F.headC.setAttribute("fill", a.head || "#d3cdbd");
        return { film, torso, specks };
      },
      draw: (o, J) => {
        const limb = (a, b, c) => `M${P(a)} L${P(b)} L${P(c)}`;
        o.film.setAttribute("d", [limb(J.foot[0], J.knee[0], J.hip), limb(J.foot[1], J.knee[1], J.hip), limb(J.hand[0], J.elbow[0], J.sh), limb(J.hand[1], J.elbow[1], J.sh), `M${P(J.hip)} L${P(J.neck)}`].join(" "));
        o.torso.setAttribute("d", `M${P(lerpP(J.hip, J.sh, 0.1))} L${P(lerpP(J.hip, J.sh, 0.9))}`);
        o.specks.setAttribute("d", `M${P(lerpP(J.hip, J.sh, 0.05))} L${P(J.sh)} M${P(J.knee[0])} L${P(J.foot[0])} M${P(J.knee[1])} L${P(J.foot[1])}`);
      },
      over: true,
    };

    // ================= CATTLE (animals-farm-site.md "H2-E038 cattle") =================
    // SPECIES calf (≈ 0.55 of a cow, big head, long legs for its size; colour by `color`, default black). spec / crowd options:
    //   color, headColor, look: { patches: false } (a plain red / black / white beast), bell: true | { color } (Clover's brass bell on a
    //   leather strap at the neck). Poses: bawl (head up, mouth open), drink (head down into a trough at ≈ knee height), slam (a cow
    //   shoving its pen gate: head down, braced forward), tangled (caught in barbed wire: legs splayed, the wire drawn round the legs).
    //   Cycles: bawl (the bawling: head up / mouth open, down / shut), slam (lunges into the gate and rocks back).
    SPECIES.calf = { legU: 12.5, legL: 13, bl: 31, bh: 17, lw: 2.4, body: "#232323", head: "#232323", neckLen: 8, neckW: 8, stride: 38, headScale: 1.05 };
    Object.assign(APOSE, {
      bawl: () => ({ legs: [{ a: 4, k: 0 }, { a: -3, k: 0 }, { a: 3, k: 0 }, { a: -5, k: 0 }], neck: 66, mouth: 1, tail: 0.3 }),
      drink: () => ({ legs: [{ a: 8, k: 0 }, { a: -2, k: 0 }, { a: 2, k: 0 }, { a: -5, k: 0 }], neck: -34, tilt: 2 }),
      slam: () => ({ legs: [{ a: 18, k: 6 }, { a: 10, k: 4 }, { a: -16, k: -6 }, { a: -22, k: -8 }], neck: -8, tilt: 4, tail: 0.5 }),
      tangled: () => ({ legs: [{ a: 22, k: 30 }, { a: -14, k: 20 }, { a: 18, k: -20 }, { a: -24, k: -10 }], neck: 6, tilt: 6, tail: -0.5, tangled: true }),
    });
    Object.assign(ANIMAL_CYCLE, {
      bawl(ph) { const th = ph * 2 * Math.PI, k = 0.5 + 0.5 * Math.sin(th); const p = APOSE.bawl(); p.neck = 30 + 38 * k; p.mouth = Math.max(0, k * 1.2 - 0.2); return p; },
      slam(ph) { const th = ph * 2 * Math.PI, k = Math.max(0, Math.sin(th)); const p = APOSE.slam(); p.legs = p.legs.map((l, i) => ({ a: l.a + (i < 2 ? 10 : -10) * k, k: l.k })); p.neck = -8 - 10 * k; p.tilt = 4 + 4 * k; p.dx = 4 * k; return p; },
    });
    const ANIM_COATS = { red: { color: "#9b4527", headColor: "#9b4527" }, black: { color: "#232323", headColor: "#232323" }, white: { color: "#f2efe6", headColor: "#f2efe6" }, pied: {}, roan: { color: "#b9776a", headColor: "#9b4527" }, dun: { color: "#c9a97a", headColor: "#b08e5c" } };
    H2_E038 = {
      COATS: ANIM_COATS,
      // the spec of a crowd member: crowd { species?, coats?: [name | { color, headColor, patches }], bell?: [i…] | true, calves?: n }
      crowdSpec(C, i, spec) {
        const r = rng(hash("e38coat:" + (C.seed ?? 0) + ":" + i));
        const out = { ...spec };
        if (C.calves && i < C.calves) { out.species = "calf"; }
        const coats = C.coats;
        if (coats && coats.length) {
          const pick = coats[Math.floor(r() * coats.length)], cc = typeof pick === "string" ? ANIM_COATS[pick] || {} : pick;
          if (pick === "pied" || (cc.patches)) { if (out.species !== "calf") out.species = "cow"; out.look = { ...(out.look || {}), patches: true }; }
          else { out.look = { ...(out.look || {}), patches: false }; if (cc.color) out.color = cc.color; if (cc.headColor) out.headColor = cc.headColor; }
        }
        if (C.bell === true || (Array.isArray(C.bell) && C.bell.includes(i))) out.bell = true;
        return out;
      },
      // make: extra elements for an animal (bawling mouth, bell, wire) — called by animalFigure; draw: per frame from drawAnimal
      make(F, spec, sp) {
        if (spec.kind && spec.kind !== "animal") return;
        const cattle = ["cow", "bullock", "calf"].includes(spec.species);
        if (!cattle && !spec.bell) return;
        const E = {};
        if (cattle) { const big = sp.headScale || 1.45; E.mouth = el("path", { d: "M5.4,4.6 L9.8,5.6 L6.8,9.4 Z", fill: "#5a2424", stroke: INK, "stroke-width": 0.6, "stroke-linejoin": "round", opacity: 0, transform: `scale(${big})` }, F.head); }
        if (spec.bell) { const bc = (spec.bell && spec.bell.color) || "#c9a43a"; E.strap = el("path", { fill: "none", stroke: "#6b4a2a", "stroke-width": 2.2, "stroke-linecap": "round" }, F.g); E.bell = el("path", { fill: bc, stroke: INK, "stroke-width": 1, "stroke-linejoin": "round" }, F.g); E.clap = el("circle", { r: 1, fill: "#5a4a2a" }, F.g); }
        E.wire = el("path", { fill: "none", stroke: "#8a9096", "stroke-width": 0.9, "stroke-linecap": "round", opacity: 0 }, F.g);
        E.barbs = el("path", { fill: "none", stroke: "#5d6267", "stroke-width": 0.7, "stroke-linecap": "round", opacity: 0 }, F.g);
        F.e38 = E;
      },
      draw(F, ap, nb, hc, knees, feet, S, t) {
        const E = F.e38; if (!E) return;
        if (E.mouth) E.mouth.setAttribute("opacity", clamp01((ap.mouth || 0) * 1.4));
        if (E.bell) {
          const a = lerpP(nb, hc, 0.38), d = sub(hc, nb), L0 = Math.hypot(d[0], d[1]) || 1, nn = [-d[1] / L0, d[0] / L0], w = (F.sp.neckW || 10) / 2 + 1;
          const lo = add(a, mul(nn, -w)), hi = add(a, mul(nn, w)), low = lo[1] > hi[1] ? lo : hi, sw = 1.6 * Math.sin(t * 2.2 + hash(F.id) % 5);
          E.strap.setAttribute("d", `M${P(lo)} L${P(hi)}`);
          const b0 = [low[0] + sw * 0.3, low[1] + 1], b1 = [b0[0] + sw, b0[1] + 7];
          E.bell.setAttribute("d", `M${n2(b0[0] - 2)},${n2(b0[1])} L${n2(b0[0] + 2)},${n2(b0[1])} L${n2(b1[0] + 3.4)},${n2(b1[1])} C${n2(b1[0] + 1.4)},${n2(b1[1] + 1.2)} ${n2(b1[0] - 1.4)},${n2(b1[1] + 1.2)} ${n2(b1[0] - 3.4)},${n2(b1[1])} Z`);
          E.clap.setAttribute("cx", n2(b1[0])); E.clap.setAttribute("cy", n2(b1[1] + 1.1));
        }
        if (ap.tangled) {
          let d = "", bb = "";
          for (const k of ["fn", "hn"]) {
            const p = S(lerpP(knees[k], feet[k], 0.4)), q = S(lerpP(knees[k], feet[k], 0.85));
            for (let i = 0; i < 3; i++) { const y = lerpP(p, q, i / 2); d += `M${n2(y[0] - 4)},${n2(y[1] - 1.5)} C${n2(y[0] - 1)},${n2(y[1] - 3.6)} ${n2(y[0] + 5)},${n2(y[1] - 1)} ${n2(y[0] + 3)},${n2(y[1] + 1.6)} C${n2(y[0] + 1)},${n2(y[1] + 3.4)} ${n2(y[0] - 4)},${n2(y[1] + 2)} ${n2(y[0] - 4.6)},${n2(y[1])} `; bb += `M${n2(y[0] + 3.6)},${n2(y[1] - 0.6)} l1.4,-1.2 M${n2(y[0] - 4.2)},${n2(y[1] + 0.8)} l-1.4,1 `; }
          }
          const a = S(feet.fn), b = S(feet.hn); d += `M${n2(a[0] + 6)},${n2(a[1] - 2)} C${n2(a[0] - 4)},${n2(a[1] - 8)} ${n2(b[0] + 6)},${n2(b[1] - 6)} ${n2(b[0] - 6)},${n2(b[1] - 1)}`;
          E.wire.setAttribute("d", d); E.barbs.setAttribute("d", bb); E.wire.setAttribute("opacity", 1); E.barbs.setAttribute("opacity", 1);
        } else { E.wire.setAttribute("opacity", 0); E.barbs.setAttribute("opacity", 0); }
      },
      // crowd behaviours for animals (stage drawAnimalCrowd): bawl (staggered heads up, mouths open), drink, slam
      abeh: {
        bawl: (kit, tz, m) => kit.cycle("bawl")((tz / (1.4 + (m.per || 2) * 0.3)) + m.ph),
        drink: (kit) => kit.pose("drink"),
        slam: (kit, tz, m) => kit.cycle("slam")(tz * 0.9 + m.ph),
        tangled: (kit) => kit.pose("tangled"),
      },
    };
  }
  // ---- H2-E038 engine pass A END (rig)