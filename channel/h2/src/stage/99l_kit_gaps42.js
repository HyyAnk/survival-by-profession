  // ================================================================ KIT GAPS 2026-11-23 (engine debt pass 4, H2_BACKLOG "Engine debt pass 3" OPEN list)
  // Guides: pipeline/h2/guide/aircraft.md "Transport helicopter (kit 2026-11-23)", guide/vehicles.md "Van doors", guide/cast-items.md "Kit gaps
  // 2026-11-23". The van doors live in 96_motion_24_27_3d.js (KIND.van); this module holds the stage-side parts of the other items.
  {
    const fx1 = (v) => (Math.round(v * 10) / 10).toString(), fx3 = (v) => (Math.round(v * 1000) / 1000).toString();
    const kv42 = (k, t, d0) => (k == null ? d0 : typeof k === "number" ? k : Array.isArray(k) ? keyAt(k, t, d0) : d0);
    const pth42 = (parent, d, fill, w, extra) => el("path", Object.assign({ d, fill: fill || "none", stroke: w === 0 ? "none" : INK, "stroke-width": w ?? 2.4, "stroke-linejoin": "round", "stroke-linecap": "round" }, extra || {}), parent);
    let UID42 = 0; const uid42 = (p) => `k42${p}${++UID42}`;

    // ---------------------------------------------------------------- 1. transport_heli — a tandem-rotor transport helicopter with a rear ramp
    // { type: "vehicle", kind: "transport_heli", id, x, y (the WHEELS on the ground / its belly line in the air), s?, face? (1 = nose right),
    //   color? (#4a5236 olive; "#3d4449" charcoal), moves, run (rotor spin-up / wind-down like utility_heli), rotor: false (stopped),
    //   ramp: 0..1 | [[t, 0..1]] | { at, dur (1.6), open (1), close? } (the rear ramp lowers about its hinge until its lip touches the ground),
    //   door: 0..1 | [[t, v]] (the crew door behind the cockpit opens dark), hover?: true | { bob, rate, roll }, cabinLight?: "red" | "white" | "off",
    //   beacon / lights / tilt }. ≈ 16 m nose to tail = 880 rig units, rotor hubs 6.4 m up. Seats: pilot / copilot (cockpit glass), cabin1..cabin4
    //   (troop seats, heads seen through the windows and the open ramp), ramp / ramp2 (standing ON the open ramp: up / low end, drawn in front),
    //   door (in the crew door). The ramp lip (open, on the ground) is at 470 units behind the centre: stage x − face × s × 470.
    const TH = { hubF: [292, -270], hubR: [-384, -360], R: 330, rps: 2.0, hinge: [-330, -58], rampLen: 150, rampDir: [-98, -114], belly: -44 };
    const TH_BODY = "M-250,-44 L330,-44 C390,-44 430,-64 442,-100 C450,-128 440,-150 420,-166 L372,-204 C356,-214 336,-218 316,-218 L-228,-218 C-262,-224 -290,-280 -302,-318 L-314,-340 L-452,-346 C-462,-346 -468,-338 -466,-326 L-452,-200 L-428,-172 L-330,-58 Z";
    const TH_SLOT = "M-332,-69.5 L-416.9,-168.3 L-366.9,-211.4 L-281.9,-112.5 Z"; // the rear cargo opening (covered while the ramp is shut)
    const TH_COVER = "M-332.3,-65.3 L-421.2,-168.6 L-366.6,-215.6 L-277.7,-112.2 Z", TH_SKIN = "M-330,-58 L-428,-172 L-411.3,-186.3 L-313.3,-72.3 Z";
    const TH_GLASS = "M372,-200 L414,-166 C424,-158 426,-148 418,-142 L362,-142 L354,-196 Z M300,-204 L340,-204 L346,-144 L300,-144 Z M398,-112 L432,-112 C434,-98 428,-84 418,-78 L398,-78 Z" +
      [-200, -140, -80, -20, 40, 100].map((x) => ` M${x + 4},-156 L${x + 22},-156 Q${x + 26},-156 ${x + 26},-152 L${x + 26},-128 Q${x + 26},-124 ${x + 22},-124 L${x + 4},-124 Q${x},-124 ${x},-128 L${x},-152 Q${x},-156 ${x + 4},-156 Z`).join("");
    const thRampV = (o, t) => {
      const r = o.ramp; if (r == null) return 0; if (typeof r === "number" || Array.isArray(r)) return clamp(kv42(r, t, 0), 0, 1);
      const a = r.at ?? 0, du = r.dur ?? 1.6, op = r.open ?? 1; let v = op * smooth(clamp((t - a) / du, 0, 1));
      if (r.close != null) v *= 1 - smooth(clamp((t - r.close) / du, 0, 1));
      return v;
    };
    // the open angle: the lip comes down to the ground (y 0) — closed the ramp points up-back along rampDir
    const thRampMax = (() => { const [hx, hy] = TH.hinge, L = TH.rampLen, a0 = Math.atan2(TH.rampDir[1], TH.rampDir[0]), a1 = Math.atan2(-hy, -Math.sqrt(Math.max(1, L * L - hy * hy))); let d = a1 - a0; while (d > 0) d -= 2 * Math.PI; return d / D2R; })(); // negative: swings back + down
    const thRampPt = (o, t, u) => { const [hx, hy] = TH.hinge, a = Math.atan2(TH.rampDir[1], TH.rampDir[0]) + thRampV(o, t) * thRampMax * D2R, b = a + Math.PI / 2; return [hx + Math.cos(a) * TH.rampLen * u + Math.cos(b) * 20, hy + Math.sin(a) * TH.rampLen * u + Math.sin(b) * 20]; }; // on the tread face (22 thick)
    const thBob = (o, t) => { if (!o.hover) return 0; const H = o.hover === true ? {} : o.hover, r = H.rate ?? 1, ph = (hash(String(o.id || "th")) % 100) / 17; return (H.bob ?? 6) * (Math.sin(t * 1.5 * r + ph) * 0.7 + Math.sin(t * 0.71 * r + ph * 2) * 0.45); };
    const thSpin = (o, t) => { const s = spinAt(o, t); return { v: s.v, rev: (s.rev * TH.rps) / AA.rps }; };
    VEH.transport_heli = { L: 900, color: "#4a5236", wheels: [[252, 19], [-176, 21]], glassFill: "#1c242b", glassAlpha: 0.86, vib: 0.3, pivot: [-40, -150], sinkDepth: 6,
      seats: { pilot: [380, -78], copilot: [326, -78], cabin1: [-150, -66], cabin2: [-90, -66], cabin3: [-30, -66], cabin4: [30, -66], door: [210, -46], ramp: [-380, -40], ramp2: [-440, -8] },
      front: ["ramp", "ramp2"], seatPose: { pilot: "sit_chair", copilot: "sit_chair", cabin1: "sit_chair", cabin2: "sit_chair", cabin3: "sit_chair", cabin4: "sit_chair" },
      body: TH_BODY + " " + TH_SLOT, glass: TH_GLASS, light: [426, -60], exhaust: [-420, -262],
      posAt(o, t, x, y) { return [x, y + thBob(o, t)]; },
      rock(o, t) { let a = 0; if (o.hover) { const H = o.hover === true ? {} : o.hover; a += (H.roll ?? 0.6) * Math.sin(t * 1.05 * (H.rate ?? 1) + 0.4); } return a; },
      seatFor(o, sk, t) { if (sk === "ramp") return thRampPt(o, t ?? 0, 0.42); if (sk === "ramp2") return thRampPt(o, t ?? 0, 0.82); return null; },
      make(V, o, P) {
        const B = V.body, col = o.color || this.color, lite = shadeHex(col, 1.22), dark = shadeHex(col, 0.66), id = uid42("th");
        const defs = el("defs", {}, B);
        // paint clipped to the body: a light roof band, a darker belly band
        const cp = el("clipPath", { id }, defs); el("path", { d: TH_BODY + " " + TH_SLOT, "clip-rule": "evenodd" }, cp);
        const paint = el("g", { "clip-path": `url(#${id})` }, B);
        el("path", { d: "M-500,-240 L460,-240 L460,-206 L-500,-206 Z", fill: lite }, paint);
        el("path", { d: "M-500,-70 L460,-70 L460,0 L-500,0 Z", fill: shadeHex(col, 0.8) }, paint);
        el("path", { d: TH_BODY, fill: "none", stroke: INK, "stroke-width": 3, "stroke-linejoin": "round" }, B);
        // sponson (fuel pod) along the lower side, struts
        pth42(B, "M-232,-98 L150,-98 C170,-98 180,-88 180,-72 C180,-56 170,-46 150,-46 L-232,-46 C-248,-46 -256,-58 -256,-72 C-256,-88 -248,-98 -232,-98 Z", shadeHex(col, 0.92), 2.6);
        el("path", { d: "M-226,-90 L146,-90", stroke: lite, "stroke-width": 2.6, "stroke-linecap": "round" }, B);
        el("path", { d: "M252,-40 L252,-20 M246,-44 L258,-44 M-176,-46 L-176,-22", stroke: INK, "stroke-width": 5, "stroke-linecap": "round" }, B);
        // engine pods on the rear pylon + exhaust, the front pylon + mast fairing, the rear mast
        pth42(B, "M-406,-292 L-262,-292 C-246,-292 -240,-282 -240,-272 C-240,-262 -246,-254 -262,-254 L-406,-254 Z", shadeHex(col, 0.86), 2.6);
        pth42(B, "M-262,-288 L-250,-288 L-246,-272 L-250,-258 L-262,-258 Z", "#22262a", 1.8);
        pth42(B, "M-418,-286 L-406,-290 L-406,-256 L-418,-260 Z", "#2e3236", 2);
        pth42(B, "M232,-218 C238,-240 260,-252 292,-254 C324,-252 344,-240 350,-218 Z", col, 2.6);
        el("path", { d: "M244,-226 C256,-242 276,-248 292,-248", fill: "none", stroke: lite, "stroke-width": 3, "stroke-linecap": "round" }, B);
        // seams, rivet rows, the crew-door frame, the hinge line of the ramp, a step
        el("path", { d: "M286,-216 L286,-46 M184,-186 L184,-46 M238,-186 L238,-46 M-228,-216 L-228,-100 M-120,-216 L-120,-160 M60,-216 L60,-160 M184,-186 L238,-186", fill: "none", stroke: dark, "stroke-width": 1.8 }, B);
        el("path", { d: "M-220,-168 L280,-168 M-220,-112 L180,-112", fill: "none", stroke: dark, "stroke-width": 2.2, "stroke-dasharray": "0.1 9", "stroke-linecap": "round" }, B);
        el("path", { d: "M200,-44 L222,-44 L222,-36 L200,-36 Z", fill: "#202427", stroke: INK, "stroke-width": 1.6 }, B);
        el("path", { d: "M370,-196 L392,-178 L386,-174 L364,-190 Z M306,-200 L316,-200 L304,-170 L302,-176 Z", fill: "#ffffff", opacity: 0.18 }, B);
        // the crew door: a dark opening while `door` > 0
        V.thDoor = el("path", { d: "M188,-184 L234,-184 L234,-48 L188,-48 Z", fill: "#1d2126", stroke: INK, "stroke-width": 2, opacity: 0 }, B);
        // the rear ramp (a group turned about the hinge): outer skin, its side plate, the inner (tread) face seen when it is down
        V.thRamp = el("g", {}, B);
        const [hx, hy] = TH.hinge;
        // the cover over the cargo opening while the ramp is shut (body paint, no outline: it hides the opening's own outline too)
        V.thCover = el("g", {}, B);
        el("path", { d: TH_COVER, fill: col }, V.thCover);
        { const c1 = uid42("tc"), c2 = uid42("tc"), cp1 = el("clipPath", { id: c1 }, defs), cp2 = el("clipPath", { id: c2 }, defs);
          el("rect", { x: -500, y: -70, width: 960, height: 80 }, cp1); el("rect", { x: -500, y: -240, width: 960, height: 34 }, cp2);
          el("path", { d: TH_COVER, fill: shadeHex(col, 0.8), "clip-path": `url(#${c1})` }, V.thCover); el("path", { d: TH_COVER, fill: lite, "clip-path": `url(#${c2})` }, V.thCover); }
        V.thRampIn = pth42(V.thRamp, TH_SKIN, "#3a3f37", 2.2, { opacity: 0 });
        { let tr = ""; for (let u = 0.12; u < 0.95; u += 0.1) { const x0 = -330 - 98 * u, y0 = -58 - 114 * u; tr += `M${fx1(x0 + 0.758 * 3)},${fx1(y0 - 0.652 * 3)} L${fx1(x0 + 0.758 * 19)},${fx1(y0 - 0.652 * 19)} `; }
          V.thTread = el("path", { d: tr, fill: "none", stroke: "#22251f", "stroke-width": 2.2, opacity: 0 }, V.thRamp); }
        V.thRampSkin = pth42(V.thRamp, TH_SKIN, col, 2.6);
        el("path", { d: "M-333,-66 L-422,-170", fill: "none", stroke: dark, "stroke-width": 1.8 }, V.thRamp);
        el("circle", { cx: hx, cy: hy, r: 4, fill: "#2a2e31", stroke: INK, "stroke-width": 1.4 }, B);
        // beacons: roof, belly, rear pylon
        V.thBeac = [[40, -220], [60, -46], [-458, -348]].map(([bx, by]) => ({ halo: el("circle", { cx: bx, cy: by, r: 16, fill: "#ff3b2f", opacity: 0 }, B), lamp: el("circle", { cx: bx, cy: by, r: 4.5, fill: "#8a1f1a", stroke: INK, "stroke-width": 1.4 }, B) }));
        // rotors: two masts, soft discs, three blades each (contra-rotating)
        const lg = el("linearGradient", { id: id + "d", x1: 0, y1: 0, x2: 1, y2: 0 }, defs);
        [[0, 0], [0.1, 0.75], [0.5, 0.45], [0.9, 0.75], [1, 0]].forEach(([of, op]) => el("stop", { offset: of, "stop-color": "#d9dfe3", "stop-opacity": op }, lg));
        V.thRot = [TH.hubF, TH.hubR].map(([cx, cy], k) => {
          pth42(B, `M${cx - 6},${k ? -340 : -252} L${cx + 6},${k ? -340 : -252} L${cx + 6},${cy + 2} L${cx - 6},${cy + 2} Z`, "#3a3f44", 2);
          const disc = el("ellipse", { cx, cy, rx: TH.R, ry: 12, fill: `url(#${id}d)`, opacity: 0 }, B);
          const bl = [0, 1, 2].map(() => [el("path", { fill: "none", stroke: INK, "stroke-width": 8, "stroke-linecap": "round" }, B), el("path", { fill: "none", stroke: "#33383c", "stroke-width": 4.2, "stroke-linecap": "round" }, B)]);
          el("ellipse", { cx, cy, rx: 16, ry: 6, fill: "#555c62", stroke: INK, "stroke-width": 2.2 }, B);
          return { cx, cy, disc, bl, dir: k ? -1 : 1 };
        });
        // cabin interior (back layer, behind the riders): dark walls, the troop-seat webbing, the cargo floor, the night light
        V.back = el("g", {}, null); V.backIn = el("g", {}, V.back);
        const cl = o.cabinLight ?? "red", wallC = cl === "white" ? "#8e989f" : "#2c3237", bid = uid42("tb");
        el("path", { d: TH_BODY }, el("clipPath", { id: bid }, defs));
        const BI = el("g", { "clip-path": `url(#${bid})` }, V.backIn); // everything inside the hull outline
        el("path", { d: TH_BODY, fill: wallC }, BI);
        el("path", { d: "M-230,-140 L180,-140 L180,-86 L-230,-86 Z", fill: "#3b4146", stroke: "#0c0e10", "stroke-width": 1.2 }, BI);
        let web = ""; for (let x = -224; x <= 176; x += 14) web += `M${x},-138 L${x},-88 `;
        el("path", { d: web + "M-230,-132 L180,-132 M-230,-108 L180,-108", fill: "none", stroke: "#6e2b21", "stroke-width": 2 }, BI);
        el("path", { d: "M-430,-56 L300,-56 L300,-46 L-430,-46 Z", fill: "#1b1e21" }, BI);
        if (cl !== "off") el("ellipse", { cx: -320, cy: -190, rx: 120, ry: 80, fill: grad42(defs, id + "cg", cl === "white" ? "#fff6dc" : "#ff4a36"), opacity: 0.45 }, BI);
      },
      draw(V, o, t, k) {
        const tr = `translate(0,${fx1(k.vib)})`;
        V.body.setAttribute("transform", tr); V.backIn.setAttribute("transform", tr);
        V.back.setAttribute("transform", V.g.getAttribute("transform")); V.back.setAttribute("opacity", k.on ? 1 : 0);
        // the ramp: skin side out while it is shut, the tread face shows as it comes down
        const rv = thRampV(o, t), [hx, hy] = TH.hinge;
        V.thRamp.setAttribute("transform", rv > 0.001 ? `rotate(${fx3(rv * thRampMax)},${hx},${hy})` : "");
        V.thCover.setAttribute("opacity", fx3(1 - smooth(clamp(rv / 0.06, 0, 1))));
        const inner = rv > 0.35 ? 1 : 0; V.thRampIn.setAttribute("opacity", inner); V.thTread.setAttribute("opacity", inner); V.thRampSkin.setAttribute("opacity", 1 - inner);
        V.thDoor.setAttribute("opacity", fx3(clamp(kv42(o.door, t, 0), 0, 1)));
        // rotors
        const sp = o.rotor === false ? { v: 0, rev: 0 } : thSpin(o, t), v = sp.v;
        const bo = v > 0.75 ? 0.26 : 1 - 0.74 * smooth(clamp((v - 0.3) / 0.45, 0, 1));
        for (const R of V.thRot) {
          R.disc.setAttribute("opacity", fx3(0.7 * smooth(clamp((v - 0.2) / 0.6, 0, 1))));
          R.bl.forEach((pp, i) => {
            const a = v === 0 ? 0.5 + (i * 2 * Math.PI) / 3 : R.dir * sp.rev * 2 * Math.PI + (i * 2 * Math.PI) / 3, cx = Math.cos(a), sy = Math.sin(a);
            const droop = (1 - smooth(clamp(v / 0.4, 0, 1))) * 16 * Math.abs(cx), mx = R.cx + TH.R * 0.55 * cx, my = R.cy + 6 * sy + droop * 0.25;
            const d = `M${R.cx},${R.cy} Q${fx1(mx)},${fx1(my)} ${fx1(R.cx + TH.R * cx)},${fx1(R.cy + 11 * sy + droop)}`;
            pp.forEach((e) => { e.setAttribute("d", d); e.setAttribute("opacity", fx3(bo)); });
          });
        }
        const bon = o.beacon || o.light ? o.beacon === true || o.light === true || inRanges(o.beacon, t) : v > 0.3;
        V.thBeac.forEach((R, i) => { const lit = bon && (t * 1.15 + i * 0.37) % 1 < 0.13; R.lamp.setAttribute("fill", lit ? "#ff5a4a" : "#8a1f1a"); R.halo.setAttribute("opacity", lit ? 0.5 : 0); });
      } };
    function grad42(defs, gid, c) { const g = el("radialGradient", { id: gid }, defs); el("stop", { offset: 0, "stop-color": c, "stop-opacity": 0.75 }, g); el("stop", { offset: 1, "stop-color": c, "stop-opacity": 0 }, g); return `url(#${gid})`; }
    // ---------------------------------------------------------------- 2. the pair carry: `prop: { type, pair: true }` = the same thing in BOTH
    // hands (two fuel cans / buckets / bags): hand 0 gets its twin (prop2), both arms hang straight down by the sides with a short swing in
    // walks (side view; front / back views keep the motion-25 carry). A later `prop` step without `pair` (or `prop: null`) drops the twin too,
    // unless that step writes its own `prop2`. Any level, opt-in.
    const hid42 = (o, k, v) => { Object.defineProperty(o, k, { value: v, writable: true, configurable: true, enumerable: false }); return v; };
    const isPair42 = (p) => !!(p && typeof p === "object" && p.pair);
    const twin42 = (p) => { const { pair, hand, ...r } = p; return r; };
    function pair42(S) {
      for (const A of S.list) {
        const L = A.do || [];
        if (!isPair42(A.prop) && !L.some((q) => isPair42(q.prop))) continue;
        if (isPair42(A.prop) && A.prop2 == null) A.prop2 = twin42(A.prop);
        let was = isPair42(A.prop);
        A.do = [...L].sort((a, b) => (a.t ?? 0) - (b.t ?? 0)).map((q) => {
          if (q.prop === undefined) return q;
          const now = isPair42(q.prop), out = q.prop2 !== undefined ? q : now ? { ...q, prop2: twin42(q.prop) } : was ? { ...q, prop2: null } : q;
          was = now; return out;
        });
        hid42(A, "_pair42", true);
      }
    }
    HOOKS.onJoints("pair42", (A, st, t, depth, J) => {
      if (!A || !A._pair42 || !st || !J || !J.sh || !J.hand || !J.elbow || !isPair42(st.prop)) return J;
      if ((J.view && J.view !== "side") || (st.down && t >= st.down.t0)) return J;
      if (st.cqbArm && ((st.cqbArm[0] && !st.cqbArm[0].off) || (st.cqbArm[1] && !st.cqbArm[1].off))) return J; // a planner's arm layer wins
      const up = J.up || [0, -1], fw = [-up[1], up[0]], dn = [-up[0], -up[1]], reach = H.L.upper + H.L.lower - 1.2;
      if (up[1] > -0.5) return J; // lying / tipped over: leave it
      const out = { ...J, elbow: J.elbow.slice(), hand: J.hand.slice() };
      for (const i of [0, 1]) {
        const d = (J.hand[i][0] - J.sh[0]) * fw[0] + (J.hand[i][1] - J.sh[1]) * fw[1], off = clamp(d * 0.22, -4, 4) + (i ? 1.2 : -1.2), dd = Math.sqrt(reach * reach - off * off);
        const G = [J.sh[0] + dn[0] * dd + fw[0] * off, J.sh[1] + dn[1] * dd + fw[1] * off];
        const [e, h] = H.ik(J.sh, G, H.L.upper, H.L.lower, "back");
        out.elbow[i] = e; out.hand[i] = h;
      }
      return out;
    });

    // ---------------------------------------------------------------- 3. steps glasses_off / glasses_on (any level)
    // `glasses_off: true | { item? (the face item: default any *glasses* / shades), keep?: false (pocketed about 1.25 s later), color? }` — the
    // near hand goes to the hinge by the eye (arm drawn over the head), the glasses come off the face at t + 0.32 into the fist (`glasses_held`,
    // the frame colour of the worn pair), the hand comes down in front of the chest (held there until a later step frees arm 1).
    // `glasses_on: true | { item?, color? }` — the reverse: from the hand (or a pocket) up to the face, on at t + 0.38, the arm free at t + 0.5.
    // A figure whose first glasses event is `glasses_on` starts the shot without them. Hand 1 must be free (its prop is replaced).
    function glasses42(S) {
      for (const A of S.list) {
        const L = A.do || [];
        if (!L.some((q) => q.glasses_off || q.glasses_on)) continue;
        const face = (A.spec && A.spec.face) || [], add = [], ev = [];
        const idxOf = (item) => face.map((w, i) => [w, i]).filter(([w]) => (item ? w.type === item : /glass|shades|specs/.test(w.type))).map(([, i]) => i);
        for (const q of L) {
          if (typeof q.t !== "number" || !(q.glasses_off || q.glasses_on)) continue;
          const off = !!q.glasses_off, K0 = off ? q.glasses_off : q.glasses_on, K = K0 === true ? {} : K0, T = q.t, idx = idxOf(K.item);
          const col = K.color || (idx.length && face[idx[0]].color) || "#2b2b2b", gp = { type: "glasses_held", color: col };
          if (off) {
            add.push({ t: T, arm1: { pose: "glasses_reach", blend: 0.3 }, armFront: 1 }, { t: T + 0.32, prop: gp }, { t: T + 0.46, arm1: { pose: "glasses_hold", blend: 0.34 }, armFront: false });
            if (K.keep === false) add.push({ t: T + 1.25, arm1: null, armBlend: 0.3, prop: null });
          } else add.push({ t: T, prop: gp, arm1: { pose: "glasses_reach", blend: 0.35 }, armFront: 1 }, { t: T + 0.38, prop: null }, { t: T + 0.5, arm1: null, armBlend: 0.35, armFront: false });
          ev.push({ t: T + (off ? 0.32 : 0.38), on: !off, idx });
        }
        A.do = [...L, ...add].sort((a, b) => (a.t ?? 0) - (b.t ?? 0));
        const F = A.F; if (!F || !F.facewear || !F.acc || !ev.length) continue;
        ev.sort((a, b) => a.t - b.t);
        const all = [...new Set(ev.flatMap((e) => e.idx))], on0 = !ev[0].on;
        F.acc.push({ a: { type: "k41_glasses" }, def: { make: () => ({}), draw: (oo, J, aa, st) => {
          const t = st && st.t; let on = on0; if (t != null) for (const e of ev) if (t >= e.t) on = e.on;
          for (const i of all) if (F.facewear[i]) F.facewear[i].setAttribute("opacity", on ? 1 : 0);
        } }, o: {}, g: el("g", {}, F.g) });
      }
    }

    // ---------------------------------------------------------------- 4. OBJ bed_line — a lying figure fitted to a painted bed (any level)
    // { type: "bed_line", id, head: [x, y], feet: [x, y] (the mattress top at the pillow end / the foot end, plate px — any slant: a bed seen
    //   in perspective), fit? (0.94: the figure's length / that distance), pillow?: true | "#hex" | false (a pillow under the head), blanket?:
    //   "#hex" | false (default "#7d8fa6"), cover? (0.62: how far up from the feet it reaches — 0.45 waist … 0.8 shoulders), drape? (units the
    //   blanket hangs over the near side, 9), z? }. Riders: `{ who, ride: "<id>", seat: "lie" | "lie_side" | "lie_front" }` — the figure lies
    //   along the line, scaled to fit it, head on the pillow; a written `pose` step still wins (sit up …). The blanket is drawn OVER the rider.
    const BED_POSE = { lie: "lie_back", lie_back: "lie_back", lie_side: "lie_side", lie_front: "lie_front" };
    const bedLen42 = {}, bedJ = (pose) => (bedLen42[pose] ||= (() => { const J = joints(POSE[pose]()); return { hc: J.head.c, len: Math.hypot(J.head.c[0], J.head.c[1]) + 9 }; })());
    function bedGeo42(o) {
      const h = o.head || [1000, 800], f = o.feet || [800, 800], v = [h[0] - f[0], h[1] - f[1]], D = Math.hypot(v[0], v[1]) || 1;
      return { h, f, v, D, ang: Math.atan2(v[1], v[0]), u: [v[0] / D, v[1] / D], n: v[0] >= 0 ? [v[1] / D, -v[0] / D] : [-v[1] / D, v[0] / D] }; // n = "up" off the mattress
    }
    OBJ.bed_line = {
      make(g, o) { const E = { G: el("g", {}, g) }; E.pillow = el("path", { stroke: INK, "stroke-linejoin": "round" }, E.G); E.bl = el("g", {}, null); E.blank = el("path", { stroke: INK, "stroke-linejoin": "round" }, E.bl); E.fold = el("path", { stroke: INK, "stroke-linejoin": "round" }, E.bl); return E; },
      draw(E, o, t, on, S) {
        S = S || o._stage; const G = bedGeo42(o), sc = (G.D * (o.fit ?? 0.94)) / bedJ("lie_back").len;
        if (S && S.front && E.bl.parentNode !== S.front) try { S.front.appendChild(E.bl); } catch (e) { /* validator */ }
        if (S && !E._ad && o.layer !== "back") { E._ad = true; const ob = S.objs.find((x) => x.E === E); if (ob) ob.sortable = true; hid42(o, "_z", (o.z ?? Math.max(G.f[1], G.h[1])) - 0.5); } // the pillow sorts just behind its rider (above the plate's occluders)
        const P = (b, a, k) => [b[0] + G.u[0] * a * sc + G.n[0] * k * sc, b[1] + G.u[1] * a * sc + G.n[1] * k * sc], pt = (p) => `${fx1(p[0])},${fx1(p[1])}`;
        if (o.pillow !== false) { // a soft lozenge under the head end
          const c = typeof o.pillow === "string" ? o.pillow : "#dfe7ec", a = P(G.h, 7, -1.5), b = P(G.h, -30, -1.5), m1 = P(G.h, -11, 5), m2 = P(G.h, -11, -8);
          E.pillow.setAttribute("d", `M${pt(a)} Q${pt(P(G.h, 8, 4))} ${pt(m1)} Q${pt(P(G.h, -32, 4))} ${pt(b)} Q${pt(P(G.h, -31, -7))} ${pt(m2)} Q${pt(P(G.h, 8, -7))} ${pt(a)} Z`); E.pillow.setAttribute("fill", c); E.pillow.setAttribute("stroke-width", fx3(1.1 * sc)); E.pillow.setAttribute("opacity", on ? 1 : 0);
        } else E.pillow.setAttribute("d", "");
        if (o.blanket === false) { E.blank.setAttribute("d", ""); E.fold.setAttribute("d", ""); return; }
        const col = o.blanket || "#7d8fa6", Lu = G.D / sc, cov = (o.cover ?? 0.62) * Lu, dr = o.drape ?? 9, top = [], N = 10;
        for (let i = 0; i <= N; i++) { const a = -4 + ((cov + 4) * i) / N, k = 4.5 + 3.5 * Math.sin((Math.PI * i) / N); top.push(P(G.f, a, k)); }
        const low = [P(G.f, cov, -dr), P(G.f, -4, -dr)];
        E.blank.setAttribute("d", `M${pt(P(G.f, -4, 0))} L${top.map(pt).join(" L")} L${low.map(pt).join(" L")} Z`);
        E.blank.setAttribute("fill", col); E.blank.setAttribute("stroke-width", fx3(1.1 * sc));
        E.fold.setAttribute("d", `M${pt(P(G.f, cov - 3.2, 8.2))} L${pt(P(G.f, cov, 8))} L${pt(P(G.f, cov, -dr))} L${pt(P(G.f, cov - 3.2, -dr))} Z`);
        E.fold.setAttribute("fill", shadeHex(col, 1.25)); E.fold.setAttribute("stroke-width", fx3(0.8 * sc));
        E.bl.setAttribute("opacity", on ? 1 : 0);
      },
      seat(o, sk, t, S) {
        const pose = BED_POSE[sk] || "lie_back", G = bedGeo42(o), B = bedJ(pose), sc = (G.D * (o.fit ?? 0.94)) / B.len;
        const f = (G.v[0] >= 0 ? 1 : -1) * (B.hc[0] >= 0 ? 1 : -1) || 1, drawn = Math.atan2(B.hc[1], f * B.hc[0]);
        return { x: G.f[0], y: G.f[1], face: f, s: sc, z: o.z ?? Math.max(G.f[1], G.h[1]), rot: (G.ang - drawn) / D2R, pose };
      },
      seatCur(o, A, cur, t, S, p) { cur.rideS = p.s / ((A.spec && A.spec.height) || 1); if (!A.do || !A.do.some((s2) => s2.pose && s2.t <= t)) cur.pose = p.pose; },
    };
    // ---------------------------------------------------------------- 5. robot pieces carried across a cut (any level; SP01 sh_s6_033 → 034)
    // A security robot cut apart in the shot before starts this one already in pieces: actor `was_cut: "waist" | "head" | "arm0" | "arm1" |
    // [several]` (+ `cut_dir`: ±1, the side the pieces fell, default behind it = −face). The pieces lie where the in-shot cut leaves them
    // (the same fall, long over: the upper half on the floor beside the kneeling legs, the helmet past the neck, the arm behind it), the
    // lower half takes the fall's last pose (waist: the kneeling legs, head: crumpled) unless the actor writes its own `pose`. Copy the
    // robot's x / y / face from the cut shot. Without `was_cut` nothing changes.
    const LAST42 = (style) => { const K = DOWN[style]; if (!K || !K.length) return null; const p = K[K.length - 1][0]; return typeof p === "string" ? p : { ...p }; };
    function snap42(S, B, T) {
      const prev = CUR; CUR = S;
      try {
        const ta = aClock(B, T), st = actorState(B, ta, S.plate), J = actorJoints(B, st, ta, 1), hs = (st.rideS || st.sNow || 1) * (B.spec.height || 1), c = (p) => [p[0], p[1]];
        return { w: { x: st.x, y: st.y, s: hs, f: st.face === -1 ? -1 : 1 }, J0: { view: J.view || "side", hip: c(J.hip), neck: c(J.neck), sh: c(J.sh), up: c(J.up), knee: J.knee.map(c), foot: J.foot.map(c), toe: J.toe.map(c), elbow: J.elbow.map(c), hand: J.hand.map(c), head: { c: c(J.head.c), ang: J.head.ang } } };
      } finally { CUR = prev; }
    }
    function wasCut42(S) {
      const RB = H.SP01B; if (!RB || !RB.isRobotSpec) return;
      for (const A of S.list) {
        if (A.was_cut == null || !RB.isRobotSpec(A.spec)) continue;
        const x = ((A.F && A.F.acc) || []).find((q) => q.a && q.a.type === "security_robot"); if (!x) continue;
        const kinds = [].concat(A.was_cut).map(String), T0 = -60, dir = A.cut_dir ?? -(A.face === -1 ? -1 : 1);
        const sn = snap42(S, { ...A, pose: "robot_stand", do: [] }, 0); // the robot standing where it was cut
        let death = null; const offs = [];
        for (const k of kinds) {
          if (k === "arm0" || k === "arm1") offs.push({ t: T0, hand: +k[3], dir, ...sn, land: sn.w.x });
          else if (k === "waist" || k === "head") { death = { t: T0, kind: k, dir, ...sn }; if (k === "head") death.neckLand = sn.w.x + dir * 6 * sn.w.s; }
        }
        x.a = { ...x.a, ...(death ? { _death: death } : {}), ...(offs.length ? { _armsOff: [...(x.a._armsOff || []), ...offs] } : {}) };
        if (death && A.pose == null) { const p = LAST42(death.kind === "waist" ? "robot_legs" : "crumple"); if (p) A.pose = p; }
      }
    }
    HOOKS.onMount("kit42", { pre: (S) => { try { pair42(S); glasses42(S); wasCut42(S); } catch (e) { /* a broken opt-in field must not stop the shot */ } } });
    H2Stage.TH42 = { TH, rampPt: thRampPt, rampV: thRampV };
  }
