  // ---- H2-E032 engine pass C (vehicles + effects, 2026-11-09)
  // Guides: pipeline/h2/guide/aircraft.md "H2-E032" (utility_heli, heli_cabin), guide/vehicles.md "H2-E032" (security_truck),
  // guide/set-pieces.md "H2-E032" (barricade, nvg_view, tablet_ui + screen app "cams", door_blast, grenade_roll, collapse,
  // bridge_span land/truss). Hooks outside this block (one line each): tractorAt → VEH[kind].posAt, vehTilt → VEH[kind].pivotFor,
  // bridge_span `land` / `truss` (inside the H2-E025 bridge_span code, guarded by those keys).
  {
    const fx1 = (v) => (Math.round(v * 10) / 10).toString(), fx3 = (v) => (Math.round(v * 1000) / 1000).toString();
    const pa = (p) => `${fx1(p[0])},${fx1(p[1])}`;
    const pth = (parent, d, fill, w, extra) => el("path", Object.assign({ d, fill: fill || "none", stroke: w === 0 ? "none" : INK, "stroke-width": w ?? 2.4, "stroke-linejoin": "round", "stroke-linecap": "round" }, extra || {}), parent);
    const tube = (parent, d, c, w) => { el("path", { d, fill: "none", stroke: INK, "stroke-width": w + 4, "stroke-linecap": "round", "stroke-linejoin": "round" }, parent); return el("path", { d, fill: "none", stroke: c, "stroke-width": w, "stroke-linecap": "round", "stroke-linejoin": "round" }, parent); };
    const grad = (defs, id, kind, stops, attrs) => { const g = el(kind, Object.assign({ id }, attrs || {}), defs); for (const [of, c, a] of stops) el("stop", { offset: of, "stop-color": c, "stop-opacity": a }, g); return `url(#${id})`; };
    let UID = 0; const uid = (p) => `c32${p}${++UID}`;
    const rot2 = (p, deg, c) => { const r = deg * D2R, cs = Math.cos(r), sn = Math.sin(r), x = p[0] - c[0], y = p[1] - c[1]; return [c[0] + cs * x - sn * y, c[1] + sn * x + cs * y]; };
    const adopt = (E, o, S) => { if (E._ad || !S || o.layer === "back") return; E._ad = true; const ob = S.objs.find((x) => x.E === E); if (ob) ob.sortable = true; };
    const toFront = (g, o) => { const S = o._stage; try { if (o.front !== false && S && S.front && g.parentNode !== S.front) S.front.appendChild(g); } catch (e) { /* validator */ } };
    const kv = (k, t, d0) => (k == null ? d0 : typeof k === "number" ? k : keyAt(k, t, d0));
    const ranges = (v, t) => (v === true ? true : Array.isArray(v) ? inRanges(v, t) : false);
    // a flame tongue (stage space, base centre x,y, width w, height h): a wavering pointed lobe — seek-safe in t
    const flameD = (x, y, w, h, t, ph) => { // three licking tongues (the middle one tallest) on a rounded base
      const tip = (k, u, hk) => { const sw = Math.sin(t * (8.3 + k) + ph + k * 1.9) * 0.16 + Math.sin(t * (4.9 + k * 0.7) + ph * 1.7 + k) * 0.1; return [x + w * (u + sw), y - h * hk * (0.78 + 0.22 * Math.sin(t * (6.7 + k * 1.3) + ph * 2.3 + k * 2))]; };
      const A = tip(0, -0.24, 0.62), B = tip(1, 0.02, 1), C = tip(2, 0.27, 0.55), d1 = [x - w * 0.12, y - h * 0.3], d2 = [x + w * 0.16, y - h * 0.26];
      return `M${fx1(x - w / 2)},${fx1(y)} C${fx1(x - w * 0.56)},${fx1(y - h * 0.22)} ${fx1(A[0] - w * 0.12)},${fx1(A[1] + h * 0.3)} ${pa(A)} C${fx1(A[0] + w * 0.04)},${fx1(A[1] + h * 0.22)} ${fx1(d1[0])},${fx1(d1[1] + h * 0.04)} ${pa(d1)} C${fx1(d1[0])},${fx1(B[1] + h * 0.45)} ${fx1(B[0] - w * 0.1)},${fx1(B[1] + h * 0.3)} ${pa(B)} C${fx1(B[0] + w * 0.08)},${fx1(B[1] + h * 0.32)} ${fx1(d2[0])},${fx1(B[1] + h * 0.5)} ${pa(d2)} C${fx1(d2[0] + w * 0.04)},${fx1(d2[1] - h * 0.04)} ${fx1(C[0] - w * 0.06)},${fx1(C[1] + h * 0.24)} ${pa(C)} C${fx1(C[0] + w * 0.12)},${fx1(C[1] + h * 0.3)} ${fx1(x + w * 0.56)},${fx1(y - h * 0.2)} ${fx1(x + w / 2)},${fx1(y)} Q${fx1(x)},${fx1(y + h * 0.06)} ${fx1(x - w / 2)},${fx1(y)} Z`;
    };
    // a puff cloud of n soft circles at a point (dust / smoke): the caller places them
    const puffGrad = (defs, color, id) => grad(defs, id, "radialGradient", [[0, color, 0.9], [0.55, color, 0.55], [1, color, 0]]);

    // ================================================================ 1. utility_heli — the team's military helicopter (side view)
    // { type: "vehicle", kind: "utility_heli", id, x, y (the SKIDS on the ground / its belly in the air), s?, face? (1 = nose right),
    //   color? (#3d4449 charcoal; "#4a5236" olive), moves, run, rotor: false, door: 0..1 | [[t, 0..1]] (the big cabin door slides
    //   back), cabinLight?: "red" (default) | "white" | "off", hover?: true | { bob (px, 6), rate (1), roll (deg, 0.8) },
    //   lurch?: [[t, deg]] (− = nose up; tilts about the rotor hub with a shudder), tail_strike?: t (the tail rotor hits a mast: sparks,
    //   blade bits flying, the stub smoking, the body thrashing), crash?: { t, land: [x, y] (skids hit here), slide?: [x, y] (stops
    //   here), fall? (0.55 s), slideDur? (1.5 s), hang? (deg the tail drops over the edge), edge? (stage x of the roof edge = the
    //   hinge; default the rear skid end) }, hang?: deg (static: already hanging), fire?: [[t0, t1]] (flames run along the belly),
    //   burn?: true | [[t0, t1]] (the whole machine burning + black smoke), wreck?: true (burned black shell, bent rotor, smoulder),
    //   rope?: { len (rig units, 330), sway (px, 10), at? (thrown out: unrolls), until?, slide?: [[t, u]] (seat "rope": 0 top … 1
    //   bottom), slide2? }, wash?: true, pad?: y, washColor?, searchlight?: true | [[t0, t1]] | { on, aim: [x, y] | [[t, x, y]],
    //   len? }, beacon / light, lights }
    //   Seats: pilot / copilot (behind the glass), cabin1..3 (on the troop bench, seen through the open door), door / door2 (standing
    //   in the doorway), sill / sill2 (sitting on the door sill, legs out over the skid: drawn in front), rope / rope2 (on the fast
    //   rope: drawn in front; pose fast_rope when the rig has it).
    const UH = { hub: [36, -238], R: 392, tail: [-512, -250], tr: 52, rps: 2.3, floor: -48, ropeTop: [64, -160], belly: -46 };
    const UH_BODY = "M-180,-46 L210,-46 C250,-46 286,-56 306,-76 L322,-100 C328,-112 326,-124 316,-134 L268,-170 C260,-176 250,-180 238,-180 L-150,-180 C-176,-180 -196,-172 -214,-160 L-468,-150 C-478,-150 -484,-145 -484,-138 L-484,-130 C-484,-124 -479,-121 -472,-121 L-270,-112 C-226,-104 -200,-86 -190,-66 C-186,-54 -184,-46 -180,-46 Z";
    const UH_DOORHOLE = "M-74,-154 L112,-154 L112,-48 L-60,-48 L-74,-64 Z";
    const UH_GLASS = "M266,-166 C282,-160 304,-140 314,-126 C318,-118 312,-110 302,-110 L258,-110 Q252,-110 252,-116 L252,-158 Q254,-166 266,-166 Z M152,-162 L204,-162 Q210,-162 210,-156 L210,-114 Q210,-108 204,-108 L152,-108 Q146,-108 146,-114 L146,-156 Q146,-162 152,-162 Z M262,-98 C280,-96 296,-90 304,-80 C298,-70 288,-64 276,-64 L266,-64 Q260,-64 260,-70 L260,-92 Q260,-98 262,-98 Z M-150,-150 L-106,-150 Q-98,-150 -98,-142 L-98,-118 Q-98,-110 -106,-110 L-150,-110 Q-158,-110 -158,-118 L-158,-142 Q-158,-150 -150,-150 Z";
    const uhTimes = (o) => { const C = o.crash; if (!C) return null; const tf = C.fall ?? 0.55, ts = C.slideDur ?? 1.5; return { t0: C.t, tf, ts, land: C.t + tf, rest: C.t + tf + ts, hang: C.t + tf + ts + 0.05 }; };
    const uhBob = (o, t) => { if (!o.hover) return 0; const H = o.hover === true ? {} : o.hover, r = H.rate ?? 1, ph = (hash(String(o.id || "uh")) % 100) / 17; return (H.bob ?? 6) * (Math.sin(t * 1.7 * r + ph) * 0.7 + Math.sin(t * 0.77 * r + ph * 2) * 0.45); };
    const uhScale = (o, y) => o.s || (CUR && CUR.plate ? scaleAt(CUR.plate, y) : 1);
    const uhHangA = (o, t) => { // the tail dropping over the edge: an eased drop with a heavy wobble
      const T = uhTimes(o); if (!T) return o.hang ? -o.hang : 0;
      const hg = o.crash.hang ?? o.hang ?? 0; if (!hg || t < T.hang) return 0;
      const a = t - T.hang, u = clamp(a / 0.9, 0, 1), e = 1 - Math.pow(1 - u, 3);
      return -hg * (e + (u >= 1 ? 0.06 * Math.exp(-(a - 0.9) * 4) * Math.sin((a - 0.9) * 13) : 0));
    };
    VEH.utility_heli = { L: 840, color: "#3d4449", wheels: [], glassFill: "#1c242b", glassAlpha: 0.86, vib: 0.3, pivot: [36, -120], sinkDepth: 6,
      seats: { pilot: [184, -70], copilot: [244, -70], cabin1: [-46, -76], cabin2: [4, -76], cabin3: [54, -76], door: [92, -48], door2: [42, -48], sill: [74, -46], sill2: [20, -46], rope: [64, 0], rope2: [64, 0] },
      front: ["sill", "sill2", "rope", "rope2"], seatPose: { pilot: "sit_chair", copilot: "sit_chair", cabin1: "sit_chair", cabin2: "sit_chair", cabin3: "sit_chair", sill: "sit_chair", sill2: "sit_chair", rope: "fast_rope", rope2: "fast_rope" },
      body: UH_BODY + " " + UH_DOORHOLE, glass: UH_GLASS, light: [290, -40], exhaust: [-196, -206],
      posAt(o, t, x, y) {
        const T = uhTimes(o);
        if (!T || t <= T.t0) return [x, y + uhBob(o, t)];
        const C = o.crash, P0 = tractorAt(o, T.t0), land = C.land || [P0[0], o.pad ?? P0[1]], sl = C.slide || land, a = t - T.t0;
        if (a < T.tf) { const u = a / T.tf; return [lerp(P0[0], land[0], u), lerp(P0[1], land[1], u * u)]; }
        const b = a - T.tf, v = clamp(b / T.ts, 0, 1), e = 1 - Math.pow(1 - v, 2.2), s = uhScale(o, land[1]);
        const bounce = s * 16 * Math.exp(-b * 6) * Math.abs(Math.sin(b * 11));
        return [lerp(land[0], sl[0], e), lerp(land[1], sl[1], e) - bounce];
      },
      rock(o, t) {
        let a = kv(o.lurch, t, 0);
        if (o.lurch) { const d = (kv(o.lurch, t + 0.05, 0) - kv(o.lurch, t - 0.05, 0)) * 10; a += clamp(Math.abs(d) * 0.08, 0, 1.6) * Math.sin(t * 38); } // shudder while it swings
        if (o.hover) { const H = o.hover === true ? {} : o.hover; a += (H.roll ?? 0.8) * Math.sin(t * 1.1 * (H.rate ?? 1) + 0.7); }
        if (o.tail_strike != null && t >= o.tail_strike) { const b = t - o.tail_strike; a += 5 * Math.exp(-b * 1.2) * Math.sin(b * 9) + 2.2 * Math.exp(-b * 2) * Math.sin(b * 23); }
        const T = uhTimes(o);
        if (T && t > T.t0) {
          const k = 1 - smooth(clamp((t - T.t0) / T.tf, 0, 1)); a *= k;
          if (t >= T.land) { const b = t - T.land; a += 3.4 * Math.exp(-b * 4) * Math.sin(b * 12); }
          a += uhHangA(o, t);
        } else if (!T && o.hang) a += -o.hang;
        return a;
      },
      pivotFor(o, t) {
        const T = uhTimes(o), hg = T ? o.crash.hang ?? o.hang : o.hang;
        if (hg && (!T || t >= T.hang)) { const C = o.crash || {}, f = o.face || 1, sl = (C.slide || C.land || [o.x, o.y]), s = uhScale(o, sl[1]); const px = C.edge != null ? clamp((C.edge - sl[0]) / (f * s), -160, 230) : -150; return [px, 0]; }
        if (T && t >= T.land) return [40, 0];
        return UH.hubCG || [36, -120];
      },
      seatDy(o, t) { const T = uhTimes(o); return T && t >= T.land ? 8 * smooth(clamp((t - T.land) / 0.12, 0, 1)) : o.wreck ? 8 : 0; },
      seatFor(o, sk, t) {
        if (sk !== "rope" && sk !== "rope2") return null;
        const R = o.rope || {}, len = R.len ?? 330, u = clamp(kv(sk === "rope2" ? R.slide2 : R.slide, t, 0), 0, 1), th = VEH.utility_heli.rock(o, t) + kv(o.tilt, t, 0);
        const d = [Math.sin(th * D2R), Math.cos(th * D2R)], n = [Math.cos(th * D2R), -Math.sin(th * D2R)], top = R.top || UH.ropeTop;
        const l = Math.min(len, u * len + (R.hands ?? 101.5)), sw = uhRopeSway(o, t, l / len) / uhScale(o, o.y);
        return [top[0] + d[0] * l + n[0] * (sw + (R.dx ?? -4.2)), top[1] + d[1] * l + n[1] * (sw + (R.dx ?? -4.2))];
      },
      make(V, o, P) {
        const B = V.body, wreck = !!o.wreck, col = wreck ? "#202223" : o.color || this.color, lite = shadeHex(col, 1.22), dark = shadeHex(col, 0.66), id = uid("uh");
        const defs = el("defs", {}, B);
        // far skid behind the body
        const far = el("g", {}, null); B.insertBefore(far, B.firstChild);
        tube(far, "M-138,-12 L216,-12 Q244,-12 256,-30", "#2a2e31", 4.4); tube(far, "M-84,-12 C-86,-28 -84,-38 -76,-46 M150,-12 C150,-28 152,-38 160,-46", "#2a2e31", 4);
        // paint clipped to the body: a lighter roof band, a darker belly band, a soft side shade
        const cp = el("clipPath", { id }, defs); el("path", { d: UH_BODY + " " + UH_DOORHOLE, "clip-rule": "evenodd" }, cp);
        const paint = el("g", { "clip-path": `url(#${id})` }, B);
        el("path", { d: "M-500,-190 L340,-190 L340,-168 L-500,-168 Z", fill: lite }, paint);
        el("path", { d: "M-500,-66 L340,-66 L340,0 L-500,0 Z", fill: shadeHex(col, 0.8) }, paint);
        el("path", { d: "M-500,-52 L340,-52 L340,0 L-500,0 Z", fill: shadeHex(col, 0.7) }, paint);
        if (wreck) { // burned shell: soot, blistered ash patches, rust-brown heat streaks
          const r = rng(hash("uhw" + (o.id || "")));
          el("path", { d: "M-230,-120 C-150,-160 40,-162 220,-130 L230,-46 L-230,-46 Z", fill: "#0e0f10", opacity: 0.6 }, paint);
          for (let i = 0; i < 12; i++) { const x0 = -470 + r() * 780, y0 = -176 + r() * 120, w = 20 + r() * 50, h = 8 + r() * 16; el("path", { d: `M${fx1(x0)},${fx1(y0)} q${fx1(w * 0.3)},${fx1(-h)} ${fx1(w * 0.7)},${fx1(-h * 0.4)} q${fx1(w * 0.4)},${fx1(h * 0.5)} ${fx1(w * 0.3)},${fx1(h * 1.2)} q${fx1(-w * 0.6)},${fx1(h * 0.5)} ${fx1(-w)},${fx1(-h * 0.8)} Z`, fill: i % 3 ? "#57514b" : "#6b4a33", opacity: 0.75 }, paint); }
          for (let i = 0; i < 6; i++) { const x0 = -200 + r() * 420; el("path", { d: `M${fx1(x0)},-46 q${fx1(10 - r() * 20)},-40 ${fx1(-6 + r() * 12)},${fx1(-70 - r() * 50)}`, fill: "none", stroke: "#3e2a1e", "stroke-width": 6 + r() * 6, opacity: 0.7, "stroke-linecap": "round" }, paint); }
        }
        el("path", { d: UH_BODY, fill: "none", stroke: INK, "stroke-width": 3, "stroke-linejoin": "round" }, B);
        // engine housing + twin exhaust + intake, mast fairing, hub cap, antennas
        P("M-178,-178 C-168,-200 -132,-214 -62,-216 L128,-216 C166,-214 190,-200 206,-178 Z", col);
        el("path", { d: "M-150,-200 C-120,-210 -80,-212 -30,-212 L118,-212", fill: "none", stroke: lite, "stroke-width": 3.4, "stroke-linecap": "round" }, B);
        P("M128,-210 L162,-210 Q172,-204 176,-194 L128,-194 Z", "#22262a", 2);
        el("path", { d: "M136,-208 L136,-196 M144,-208 L144,-196 M152,-207 L152,-196 M160,-206 L160,-196", stroke: "#575e64", "stroke-width": 1.6 }, B);
        P("M-150,-208 L-198,-216 Q-208,-216 -208,-206 Q-208,-196 -198,-196 L-150,-192 Z", "#2e3236", 2.2);
        P("M-150,-204 L-188,-210 L-188,-202 L-150,-198 Z", "#191b1d", 0);
        P("M8,-215 C10,-232 64,-232 66,-215 Z", shadeHex(col, 0.9), 2.4);
        el("path", { d: "M-104,-215 L-96,-232 M-20,-46 L-26,-30", stroke: INK, "stroke-width": 3, "stroke-linecap": "round" }, B);
        // tail: stabiliser, fin, tail skid
        P("M-362,-128 L-422,-134 Q-428,-134 -428,-128 L-428,-122 Q-428,-116 -422,-116 L-362,-118 Z", col, 2.4);
        P("M-440,-150 C-456,-198 -478,-248 -498,-278 Q-504,-288 -514,-288 L-530,-288 Q-540,-288 -538,-278 L-522,-156 Q-520,-142 -506,-138 L-462,-128 Z", col);
        el("path", { d: "M-452,-162 C-466,-202 -484,-240 -502,-268", fill: "none", stroke: lite, "stroke-width": 3, "stroke-linecap": "round" }, B);
        P("M-482,-127 L-494,-106 Q-496,-101 -490,-101 L-484,-101 L-470,-125 Z", col, 2.2);
        // panel seams, rivet rows, door rails, cockpit door, step
        el("path", { d: "M222,-176 L222,-48 M136,-178 L136,-48 M-168,-178 L-172,-80 M-214,-160 L-282,-111 M-60,-214 L-60,-180 M60,-215 L60,-180 M-322,-147 L-322,-115 M-402,-145 L-402,-121 M136,-100 L222,-100", fill: "none", stroke: dark, "stroke-width": 1.8 }, B);
        el("path", { d: "M-230,-156 L-460,-148 M-228,-118 L-460,-126 M-150,-172 L230,-172", fill: "none", stroke: dark, "stroke-width": 2.2, "stroke-dasharray": "0.1 9", "stroke-linecap": "round" }, B);
        el("path", { d: "M-206,-162 L112,-162 M-206,-51 L112,-51", fill: "none", stroke: "#25292c", "stroke-width": 2.6, "stroke-linecap": "round" }, B);
        el("path", { d: "M192,-96 L210,-96 L210,-91 L192,-91 Z", fill: "#202427", stroke: INK, "stroke-width": 1.6 }, B);
        el("path", { d: "M262,-150 L282,-130 L276,-126 L256,-146 Z M158,-158 L170,-158 L152,-124 L150,-130 Z", fill: "#ffffff", opacity: wreck ? 0 : 0.18 }, B);
        // searchlight pod under the nose (lens glows when on)
        P("M258,-46 L290,-46 L296,-36 Q296,-28 288,-28 L264,-28 Q256,-28 256,-36 Z", "#26292c", 2);
        V.uhLens = el("circle", { cx: 292, cy: -37, r: 6, fill: "#c9cdd0", stroke: INK, "stroke-width": 1.4 }, B);
        // the fast-rope bar over the door
        tube(B, "M38,-160 L92,-160", "#2a2e31", 4.2); P("M58,-166 L70,-166 L70,-156 L58,-156 Z", "#3a3f44", 1.6);
        // the sliding door: panel, belly band, a window, handle
        V.uhDoor = el("g", {}, B);
        const DOOR = "M-2,-156 L188,-156 L188,-46 L12,-46 L-2,-64 Z";
        el("path", { d: DOOR, fill: col }, V.uhDoor);
        el("path", { d: "M-2,-66 L188,-66 L188,-46 L12,-46 L-2,-64 Z", fill: shadeHex(col, 0.8) }, V.uhDoor);
        el("path", { d: "M-2,-156 L188,-156 L188,-150 L-2,-150 Z", fill: lite }, V.uhDoor);
        el("path", { d: "M34,-144 L104,-144 Q114,-144 114,-134 L114,-110 Q114,-100 104,-100 L34,-100 Q24,-100 24,-110 L24,-134 Q24,-144 34,-144 Z", fill: wreck ? "#0d0e0f" : "#1c242b", stroke: INK, "stroke-width": 2 }, V.uhDoor);
        el("path", { d: "M150,-102 L176,-102 L176,-96 L150,-96 Z", fill: "#202427", stroke: INK, "stroke-width": 1.8, "stroke-linejoin": "round" }, V.uhDoor);
        el("path", { d: "M20,-150 L20,-50 M120,-150 L120,-50", stroke: dark, "stroke-width": 1.6 }, V.uhDoor);
        el("path", { d: DOOR, fill: "none", stroke: INK, "stroke-width": 2.6, "stroke-linejoin": "round" }, V.uhDoor);
        if (wreck) V.uhDoor.setAttribute("opacity", 0);
        if (wreck) { // the glass is gone: black holes with jagged teeth left in the frames, an ash rim round the door opening
          if (V.glass) { V.glass.setAttribute("fill", "#060708"); V.glass.setAttribute("fill-opacity", 1); }
          const r = rng(hash("uht" + (o.id || ""))); let d = "";
          for (const [x0, y0, x1, y1] of [[146, -162, 210, -108], [252, -166, 316, -110], [-158, -150, -98, -110]]) for (let x = x0 + 4; x < x1 - 6; x += 9 + r() * 6) { const w = 5 + r() * 5; d += `M${fx1(x)},${y0} l${fx1(w / 2)},${fx1(6 + r() * 12)} l${fx1(w / 2)},${fx1(-6 - r() * 12 + 6 + r() * 2)} L${fx1(x + w)},${y0} Z M${fx1(x)},${y1} l${fx1(w / 2)},${fx1(-5 - r() * 10)} L${fx1(x + w)},${y1} Z `; }
          pth(B, d, "#59646c", 1);
          let rim = ""; for (let y = -150; y < -52; y += 12) rim += `M-74,${y} l${fx1(6 + r() * 8)},5 l${fx1(-6 - r() * 8)},5 M112,${y} l${fx1(-6 - r() * 8)},5 l${fx1(6 + r() * 8)},5 `;
          pth(B, rim, "#4a4540", 1.2);
          V.uhEmb = Array.from({ length: 6 }, (_, i) => el("circle", { cx: -160 + i * 64 + r() * 20, cy: -50 - r() * 8, r: 3 + r() * 2, fill: "#ff7a1a", opacity: 0 }, B));
        }
        // near skid + cross tubes (crushed flat after the crash)
        V.uhSkid = el("g", {}, B);
        V.uhSkidP = [tube(V.uhSkid, "M-150,-4 L230,-4 Q258,-4 270,-24", "#3a3f44", 5), tube(V.uhSkid, "M-96,-4 C-98,-24 -94,-36 -86,-46 M156,-4 C156,-24 160,-36 168,-46", "#3a3f44", 4.6)];
        tube(B, "M128,-24 L156,-24", "#4a5056", 3.2);
        // beacons: roof, belly, fin
        V.uhBeac = [[-36, -217], [40, -45], [-516, -290]].map(([bx, by]) => ({ halo: el("circle", { cx: bx, cy: by, r: 16, fill: "#ff3b2f", opacity: 0 }, B), lamp: el("circle", { cx: bx, cy: by, r: 4.5, fill: "#8a1f1a", stroke: INK, "stroke-width": 1.4 }, B) }));
        // rotors: main (soft disc + 4 blades + mast + hub) and tail (disc + 2 blades)
        const [hx, hy] = UH.hub, [tx, ty] = UH.tail, lg = el("linearGradient", { id: id + "d", x1: 0, y1: 0, x2: 1, y2: 0 }, defs);
        [[0, 0], [0.1, 0.75], [0.5, 0.45], [0.9, 0.75], [1, 0]].forEach(([of, op]) => el("stop", { offset: of, "stop-color": "#d9dfe3", "stop-opacity": op }, lg));
        V.uhDisc = el("ellipse", { cx: hx, cy: hy, rx: UH.R, ry: 12, fill: `url(#${id}d)`, opacity: 0 }, B);
        V.uhTDisc = el("circle", { cx: tx, cy: ty, r: UH.tr, fill: "#d9dfe3", stroke: "#eef2f4", "stroke-width": 1.2, opacity: 0 }, B);
        V.uhTBl = [0, 1].map(() => [el("path", { fill: "none", stroke: INK, "stroke-width": 5.4, "stroke-linecap": "round" }, B), el("path", { fill: "none", stroke: "#4a5057", "stroke-width": 2.6, "stroke-linecap": "round" }, B)]);
        V.uhTStub = el("path", { d: `M${tx},${ty} l-10,-8 M${tx},${ty} l12,6`, stroke: INK, "stroke-width": 4, "stroke-linecap": "round", opacity: 0 }, B);
        el("circle", { cx: tx, cy: ty, r: 5.5, fill: "#3a3f44", stroke: INK, "stroke-width": 1.8 }, B);
        P(`M${hx - 5},-226 L${hx + 5},-226 L${hx + 5},${hy + 2} L${hx - 5},${hy + 2} Z`, "#3a3f44", 2);
        V.uhBl = [0, 1, 2, 3].map(() => [el("path", { fill: "none", stroke: INK, "stroke-width": 8, "stroke-linecap": "round" }, B), el("path", { fill: "none", stroke: "#33383c", "stroke-width": 4.2, "stroke-linecap": "round" }, B)]);
        V.uhTip = [0, 1, 2, 3].map(() => el("path", { fill: "none", stroke: "#d8b23a", "stroke-width": 4.2, "stroke-linecap": "butt" }, B));
        el("ellipse", { cx: hx, cy: hy, rx: 15, ry: 6, fill: "#555c62", stroke: INK, "stroke-width": 2.2 }, B);
        // the fast rope (rig space, counter-rotated so it hangs plumb): ink + rope colour + coil at the end while it unrolls
        V.uhRopeI = el("path", { fill: "none", stroke: INK, "stroke-width": 6.4, "stroke-linecap": "round", opacity: 0 }, B);
        V.uhRope = el("path", { fill: "none", stroke: "#2f2a24", "stroke-width": 3.6, "stroke-linecap": "round", opacity: 0 }, B);
        V.uhCoil = el("ellipse", { rx: 9, ry: 6, fill: "#2f2a24", stroke: INK, "stroke-width": 2, opacity: 0 }, B);
        // cabin interior (back layer, behind the riders): dark walls, red night light, troop bench with webbing, far window, floor
        V.back = el("g", {}, null); V.backIn = el("g", {}, V.back);
        const BI = V.backIn, cl = o.cabinLight ?? "red", wallC = wreck ? "#0f1011" : cl === "white" ? "#8e989f" : "#2c3237";
        el("path", { d: "M-80,-160 L120,-160 L120,-46 L-80,-46 Z M140,-170 L320,-170 L320,-46 L140,-46 Z", fill: wallC }, BI);
        if (!wreck) {
          el("path", { d: "M-80,-160 L120,-160 L120,-148 L-80,-148 Z", fill: shadeHex(wallC, 1.35) }, BI);
          el("path", { d: "M-6,-140 L44,-140 L44,-112 L-6,-112 Z", fill: "#16222e", stroke: "#0c0e10", "stroke-width": 1.6 }, BI);
          el("path", { d: "M-70,-84 L110,-84 L110,-74 L-70,-74 Z", fill: "#3a3f44", stroke: "#0c0e10", "stroke-width": 1.4 }, BI);
          let web = ""; for (let x = -64; x <= 104; x += 14) web += `M${x},-136 L${x},-86 `;
          el("path", { d: "M-70,-138 L110,-138 L110,-86 L-70,-86 Z", fill: "#3b4146", stroke: "#0c0e10", "stroke-width": 1.2 }, BI);
          el("path", { d: web + "M-70,-134 L110,-134 M-70,-110 L110,-110", fill: "none", stroke: "#6e2b21", "stroke-width": 2 }, BI);
          el("path", { d: "M-80,-52 L120,-52 L120,-46 L-80,-46 Z", fill: "#1b1e21" }, BI);
          el("path", { d: "M100,-130 L110,-130 L110,-96 L100,-96 Z", fill: "#a8322a", stroke: "#0c0e10", "stroke-width": 1.2 }, BI); // extinguisher
          el("path", { d: "M160,-120 L200,-120 L200,-60 L160,-60 Z M250,-112 L296,-104 L296,-90 L250,-96 Z", fill: "#1d2124", stroke: "#0c0e10", "stroke-width": 1.4 }, BI); // seat back, panel
          V.uhPanel = el("path", { d: "M256,-106 L292,-100 L292,-96 L256,-101 Z", fill: "#59e08a", opacity: 0.6 }, BI);
          if (cl !== "off") { V.uhCabGlow = el("ellipse", { cx: 20, cy: -150, rx: 110, ry: 80, fill: grad(defs, id + "cg", "radialGradient", [[0, cl === "white" ? "#fff6dc" : "#ff4a36", 0.75], [1, cl === "white" ? "#fff6dc" : "#ff4a36", 0]]), opacity: 0.5 }, BI); el("path", { d: "M8,-160 L32,-160 L30,-155 L10,-155 Z", fill: cl === "white" ? "#fffbe6" : "#ff6a4a" }, BI); }
        }
        // ground (shadow, downwash) and world-space effects (searchlight beam, flames, smoke, sparks, flying bits)
        V.gnd = el("g", {}, null); V.g.parentNode.insertBefore(V.gnd, V.g);
        V.uhBeamGrad = el("linearGradient", { id: id + "bm", gradientUnits: "userSpaceOnUse" }, defs); el("stop", { offset: 0, "stop-color": "#fff6d0", "stop-opacity": 0.55 }, V.uhBeamGrad); el("stop", { offset: 1, "stop-color": "#fff6d0", "stop-opacity": 0 }, V.uhBeamGrad);
        V.uhBeam = el("path", { fill: `url(#${id}bm)`, opacity: 0 }, V.gnd);
        V.uhPool = el("ellipse", { fill: "#fff6d0", opacity: 0 }, V.gnd);
        V.uhShadow = el("ellipse", { rx: 380, ry: 15, fill: "#000", opacity: 0 }, V.gnd);
        const wc = o.washColor || "#cfc8b8", wf = puffGrad(defs, wc, id + "w");
        V.uhRip = Array.from({ length: 5 }, () => el("ellipse", { fill: "none", stroke: wc, opacity: 0 }, V.gnd));
        const r = rng(hash("uhwash" + (o.id || "")));
        V.uhDust = Array.from({ length: 22 }, (_, i) => ({ e: el("circle", { r: 1, fill: wf, opacity: 0 }, V.gnd), side: i % 2 ? 1 : -1, ph: r(), v: 0.6 + r() * 0.7, h: 0.3 + r() * 0.9 }));
        V.uhGrit = Array.from({ length: 14 }, (_, i) => ({ e: el("path", { fill: "none", stroke: shadeHex(wc, 0.8), "stroke-linecap": "round", opacity: 0 }, V.gnd), side: i % 2 ? 1 : -1, ph: r(), v: 0.8 + r() * 0.6, dy: -2 - r() * 14 }));
        V.fxW = el("g", {}, null); V.g.parentNode.appendChild(V.fxW);
        const sm = puffGrad(defs, "#2b2826", id + "s"), sm2 = puffGrad(defs, "#5a5450", id + "s2"), sm3 = puffGrad(defs, "#a7a29b", id + "s3");
        V.uhSmoke = Array.from({ length: 26 }, (_, i) => ({ e: el("circle", { r: 1, fill: wreck ? sm3 : i % 3 ? sm : sm2, opacity: 0 }, V.fxW), k: i / 26, ph: r(), dx: (r() - 0.5) * 2 }));
        V.uhFl = Array.from({ length: 14 }, () => ({ o: el("path", { fill: "#f2762a", stroke: "#8f2410", "stroke-width": 1.2, opacity: 0 }, V.fxW), i: el("path", { fill: "#ffd25a", opacity: 0 }, V.fxW), ph: r() * 6.28, w: 0.7 + r() * 0.6 }));
        V.uhGlowF = el("ellipse", { fill: grad(defs, id + "fg", "radialGradient", [[0, "#ffb347", 0.55], [1, "#ff7a1a", 0]]), opacity: 0 }, V.fxW);
        V.uhSpk = el("path", { fill: "none", stroke: "#ffd25a", "stroke-width": 3, "stroke-linecap": "round", opacity: 0 }, V.fxW);
        V.uhSpkI = el("path", { fill: "none", stroke: "#fff6c8", "stroke-width": 1.4, "stroke-linecap": "round", opacity: 0 }, V.fxW);
        V.uhBits = Array.from({ length: 7 }, (_, i) => ({ e: pth(V.fxW, i < 3 ? "M-26,-3 L26,-3 L26,3 L-26,3 Z" : "M-8,-5 L9,-4 L7,5 L-9,4 Z", i < 3 ? "#33383c" : "#5b6166", 1.6, { opacity: 0 }), vx: (r() - 0.5) * 700, vy: -250 - r() * 420, sp: (r() - 0.5) * 1600 }));
        V.uhScrape = el("path", { fill: "none", stroke: "#2a2622", "stroke-width": 4, "stroke-linecap": "round", opacity: 0 }, V.gnd);
        V.uhMk = { id };
      },
      draw(V, o, t, k) {
        const S = CUR, wreck = !!o.wreck, T = uhTimes(o), f = k.f, s = k.s;
        const crashedAt = T ? T.land : null, down = wreck || (crashedAt != null && t >= crashedAt);
        // rotor speed: spin-up / run / wind-down (AA spinAt); after impact it dies in ~1.5 s and two blades bend
        let sp = o.rotor === false || wreck ? { v: 0, rev: 0 } : spinAt(o, t);
        if (crashedAt != null && t >= crashedAt && !wreck) { const s0 = spinAt(o, crashedAt), a = t - crashedAt, tau = 1.1; sp = { v: s0.v * Math.exp(-a / tau), rev: s0.rev + AA.rps * s0.v * tau * (1 - Math.exp(-a / tau)) }; }
        const bend = wreck ? 1 : crashedAt != null ? smooth(clamp((t - crashedAt) / 0.25, 0, 1)) : 0;
        const sinkY = VEH.utility_heli.seatDy(o, t), tr = `translate(0,${fx1(k.vib + sinkY)})`;
        V.body.setAttribute("transform", tr); V.backIn.setAttribute("transform", tr);
        V.back.setAttribute("transform", V.g.getAttribute("transform")); V.back.setAttribute("opacity", k.on ? 1 : 0);
        // the skids splay flat on the impact (the body sits lower)
        V.uhSkid.setAttribute("transform", down ? `translate(0,${fx1(-sinkY)}) scale(1,${fx3(1 - 0.35 * (wreck ? 1 : smooth(clamp((t - crashedAt) / 0.12, 0, 1))))})` : "");
        const dv = clamp(kv(o.door, t, 0), 0, 1);
        V.uhDoor.setAttribute("transform", `translate(${fx1(-72 - 178 * smooth(dv))},0)`);
        // main rotor: side projection of 4 blades (fading into the disc as it speeds up); stopped / bent blades droop
        const [hx, hy] = UH.hub, a0 = sp.rev * 2 * Math.PI, v = sp.v;
        V.uhDisc.setAttribute("opacity", (0.7 * smooth(clamp((v - 0.2) / 0.6, 0, 1))).toFixed(3));
        const bo = v > 0.75 ? 0.26 : 1 - 0.74 * smooth(clamp((v - 0.3) / 0.45, 0, 1));
        V.uhBl.forEach((pp, i) => {
          const a = v === 0 ? Math.PI / 4 + (i * Math.PI) / 2 + 0.35 : a0 + (i * Math.PI) / 2, cx = Math.cos(a), sy = Math.sin(a);
          const droop = (1 - smooth(clamp(v / 0.4, 0, 1))) * 18 * Math.abs(cx) + (i % 2 ? 0 : bend * 70 * Math.abs(cx)) + (wreck && i === 1 ? 120 * Math.abs(cx) : 0), kink = i % 2 ? (wreck && i === 3 ? 0.9 : 0) : bend * 0.35;
          const R = UH.R * (1 - kink * 0.25), mx = hx + R * 0.55 * cx, my = hy + 6 * sy + droop * 0.25;
          const d = `M${hx},${hy} Q${fx1(mx)},${fx1(my)} ${fx1(hx + R * cx)},${fx1(hy + 11 * sy + droop)}`;
          pp.forEach((e) => { e.setAttribute("d", d); e.setAttribute("opacity", bo.toFixed(3)); });
          const q = (u) => [hx + R * u * cx, hy + 11 * u * u * sy + droop * u * u], [ax, ay] = q(0.9), [bx, by] = q(0.995);
          V.uhTip[i].setAttribute("d", `M${fx1(ax)},${fx1(ay)} L${fx1(bx)},${fx1(by)}`); V.uhTip[i].setAttribute("opacity", (bo * (wreck ? 0 : 1)).toFixed(3));
        });
        // tail rotor (gone after a tail strike: a smoking stub)
        const [tx, ty] = UH.tail, ta = a0 * 4.6, tgone = wreck || (o.tail_strike != null && t >= o.tail_strike);
        V.uhTDisc.setAttribute("opacity", tgone ? 0 : (0.16 * smooth(clamp((v - 0.2) / 0.6, 0, 1))).toFixed(3));
        V.uhTBl.forEach((pp, i) => { const a = (v === 0 ? 0.5 : ta) + (i * Math.PI) / 2, d = `M${fx1(tx - UH.tr * Math.cos(a))},${fx1(ty - UH.tr * Math.sin(a))} L${fx1(tx + UH.tr * Math.cos(a))},${fx1(ty + UH.tr * Math.sin(a))}`; pp.forEach((e) => { e.setAttribute("d", d); e.setAttribute("opacity", tgone ? 0 : bo.toFixed(3)); }); });
        V.uhTStub.setAttribute("opacity", tgone ? 1 : 0);
        // beacons + cockpit panel + cabin light flicker after the crash
        const bon = o.beacon || o.light ? o.beacon === true || o.light === true || inRanges(o.beacon, t) || inRanges(Array.isArray(o.light) ? o.light : null, t) : v > 0.3 && !down;
        V.uhBeac.forEach((R, i) => { const lit = bon && (t * 1.15 + i * 0.37) % 1 < 0.13; R.lamp.setAttribute("fill", lit ? "#ff5a4a" : "#8a1f1a"); R.halo.setAttribute("opacity", lit ? 0.5 : 0); });
        if (V.uhCabGlow) V.uhCabGlow.setAttribute("opacity", down ? ((t * 7) % 1 < 0.5 ? 0.15 : 0.45).toFixed(3) : 0.5);
        // the fast rope: from the bar, plumb in the world, swaying in the downwash
        const R0 = o.rope, ropeOn = R0 && !wreck && (R0.at == null || t >= R0.at) && (R0.until == null || t < R0.until);
        if (ropeOn) {
          const len = R0.len ?? 330, th = VEH.utility_heli.rock(o, t) + kv(o.tilt, t, 0), d = [Math.sin(th * D2R), Math.cos(th * D2R)], n = [Math.cos(th * D2R), -Math.sin(th * D2R)], top = R0.top || UH.ropeTop;
          const L = R0.at != null ? len * smooth(clamp((t - R0.at) / 0.7, 0, 1)) : len;
          let dd = ""; const N = 14; for (let i = 0; i <= N; i++) { const l = (i / N) * L, sw = uhRopeSway(o, t, l / len) / s; dd += (i ? " L" : "M") + pa([top[0] + d[0] * l + n[0] * sw, top[1] + d[1] * l + n[1] * sw]); }
          V.uhRope.setAttribute("d", dd); V.uhRopeI.setAttribute("d", dd); V.uhRope.setAttribute("opacity", 1); V.uhRopeI.setAttribute("opacity", 1);
          const unroll = R0.at != null && t - R0.at < 0.7, swe = uhRopeSway(o, t, L / len) / s;
          V.uhCoil.setAttribute("opacity", unroll ? 1 : 0); V.uhCoil.setAttribute("cx", fx1(top[0] + d[0] * L + n[0] * swe)); V.uhCoil.setAttribute("cy", fx1(top[1] + d[1] * L + n[1] * swe));
        } else { V.uhRope.setAttribute("opacity", 0); V.uhRopeI.setAttribute("opacity", 0); V.uhCoil.setAttribute("opacity", 0); }
        // ---- world space: pad shadow + downwash, searchlight, flames / smoke, tail-strike sparks + bits, scrape
        const W = (p, tt) => uhW(o, tt ?? t, S, p);
        const gy = o.pad ?? (o.crash && o.crash.land ? o.crash.land[1] : Math.max(o.y, ...(o.moves || []).map((m) => m.to[1]))), hpx = Math.max(0, gy - k.y), h = hpx / s;
        V.gnd.setAttribute("opacity", k.on ? 1 : 0);
        const hub = W([UH.hub[0], 0]), near = clamp(1 - h / 900, 0, 1);
        V.uhShadow.setAttribute("cx", fx1(hub[0])); V.uhShadow.setAttribute("cy", fx1(gy)); V.uhShadow.setAttribute("rx", fx1(380 * s * (0.6 + 0.4 * near))); V.uhShadow.setAttribute("ry", fx1(14 * s)); V.uhShadow.setAttribute("opacity", (0.22 * near).toFixed(3));
        const w = o.wash ? v * clamp(1 - h / 760, 0, 1) : 0;
        V.uhRip.forEach((e, i) => { const age = (t * 0.9 + i / 5) % 1, rr = (130 + age * 560) * s; e.setAttribute("cx", fx1(hub[0])); e.setAttribute("cy", fx1(gy)); e.setAttribute("rx", fx1(rr)); e.setAttribute("ry", fx1(rr * 0.06)); e.setAttribute("stroke-width", fx1((5 * (1 - age) + 1) * s)); e.setAttribute("opacity", (w * 0.55 * Math.sin(age * Math.PI)).toFixed(3)); });
        V.uhDust.forEach((p) => { const u = (t * 0.75 * p.v + p.ph) % 1, x = hub[0] + p.side * (60 + u * 640) * s, rr = (18 + 70 * u) * s * p.h; p.e.setAttribute("cx", fx1(x)); p.e.setAttribute("cy", fx1(gy - rr * 0.55 - u * 10 * s)); p.e.setAttribute("r", fx1(rr)); p.e.setAttribute("opacity", (w * 0.6 * Math.sin(Math.min(1, u * 1.3) * Math.PI)).toFixed(3)); });
        V.uhGrit.forEach((p) => { const u = (t * 1.3 * p.v + p.ph) % 1, x0 = hub[0] + p.side * (80 + u * 560) * s, len = (24 + 34 * u) * s; p.e.setAttribute("d", `M${fx1(x0)},${fx1(gy + p.dy * s * (1 - u))} l${fx1(p.side * len)},${fx1((-3 - 5 * u) * s)}`); p.e.setAttribute("stroke-width", fx1((3 * (1 - u) + 0.8) * s)); p.e.setAttribute("opacity", (w * 0.75 * (1 - u)).toFixed(3)); });
        // searchlight: a cone from the pod to the aim point (or 55° below the nose) + a pool on the ground
        const SL = o.searchlight, slOn = !down && SL && (SL === true || (Array.isArray(SL) ? inRanges(SL, t) : SL.on == null || SL.on === true || inRanges(SL.on, t)));
        V.uhLens.setAttribute("fill", slOn ? "#fffbe6" : "#c9cdd0");
        if (slOn && k.on) {
          const p0 = W([294, -36]), aim = SL.aim ? (Array.isArray(SL.aim[0]) ? [kv(SL.aim.map((q) => [q[0], q[1]]), t, 0), kv(SL.aim.map((q) => [q[0], q[2]]), t, 0)] : SL.aim) : [p0[0] + f * Math.cos(55 * D2R) * 900, p0[1] + Math.sin(55 * D2R) * 900];
          const dx = aim[0] - p0[0], dy = aim[1] - p0[1], L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, sp2 = L * 0.16;
          V.uhBeam.setAttribute("d", `M${pa(p0)} L${fx1(aim[0] - uy * sp2)},${fx1(aim[1] + ux * sp2)} L${fx1(aim[0] + uy * sp2)},${fx1(aim[1] - ux * sp2)} Z`); V.uhBeam.setAttribute("opacity", 1);
          V.uhBeamGrad.setAttribute("x1", fx1(p0[0])); V.uhBeamGrad.setAttribute("y1", fx1(p0[1])); V.uhBeamGrad.setAttribute("x2", fx1(aim[0])); V.uhBeamGrad.setAttribute("y2", fx1(aim[1]));
          V.uhPool.setAttribute("cx", fx1(aim[0])); V.uhPool.setAttribute("cy", fx1(aim[1])); V.uhPool.setAttribute("rx", fx1(sp2 * 1.1)); V.uhPool.setAttribute("ry", fx1(sp2 * 0.28)); V.uhPool.setAttribute("opacity", 0.32);
        } else { V.uhBeam.setAttribute("opacity", 0); V.uhPool.setAttribute("opacity", 0); }
        // flames: `fire` runs along the belly from the tail end to the nose, `burn` engulfs it; black smoke columns rise and drift
        const fr = Array.isArray(o.fire) ? o.fire.find(([a]) => t >= a) : null, fireOn = fr ? 1 - clamp((t - (fr[1] ?? 1e9)) / 1.5, 0, 1) : 0;
        const br = o.burn === true ? [0, 1e9] : Array.isArray(o.burn) ? o.burn.find(([a]) => t >= a) : null, burnOn = br ? clamp((t - br[0]) / 1.2, 0, 1) * (1 - clamp((t - (br[1] ?? 1e9)) / 2, 0, 1)) : 0;
        const fireAt = fr ? t - fr[0] : 0;
        let heat = 0;
        V.uhFl.forEach((F, i) => {
          const u = (i + 0.5) / V.uhFl.length, rx = lerp(-200, 220, u), run = clamp((fireAt * 1.4 - (1 - u) * 0.9), 0, 1), kk = Math.max(fireOn * run * (0.55 + 0.45 * Math.sin(i * 2.3)), burnOn * (0.8 + 0.4 * Math.sin(i * 1.7)));
          if (!k.on || kk <= 0.02) { F.o.setAttribute("opacity", 0); F.i.setAttribute("opacity", 0); return; }
          const yy = burnOn > fireOn * run && i % 2 ? -150 : UH.belly + 4, base = W([rx, yy]), ww = 44 * s * F.w * (0.6 + 0.6 * kk), hh = (70 + 110 * burnOn) * s * kk * F.w;
          F.o.setAttribute("d", flameD(base[0], base[1], ww, hh, t, F.ph)); F.i.setAttribute("d", flameD(base[0], base[1], ww * 0.5, hh * 0.55, t * 1.2, F.ph + 1));
          F.o.setAttribute("opacity", 0.95); F.i.setAttribute("opacity", 0.95); heat = Math.max(heat, kk);
        });
        if (heat > 0.02) { const c = W([0, -90]); V.uhGlowF.setAttribute("cx", fx1(c[0])); V.uhGlowF.setAttribute("cy", fx1(c[1])); V.uhGlowF.setAttribute("rx", fx1(520 * s)); V.uhGlowF.setAttribute("ry", fx1(220 * s)); V.uhGlowF.setAttribute("opacity", (0.55 * heat * (0.85 + 0.15 * Math.sin(t * 13))).toFixed(3)); } else V.uhGlowF.setAttribute("opacity", 0);
        // smoke: from the fire (black, thick), the smouldering wreck (thin grey) or the tail stub after a strike
        const tsk = o.tail_strike != null && t >= o.tail_strike && !down ? 1 : 0, smokeK = Math.max(fireOn > 0 ? 0.7 : 0, burnOn, wreck ? 0.35 : 0, tsk * 0.5, fr && fireOn <= 0 ? 0.3 : 0);
        V.uhSmoke.forEach((P, i) => {
          if (!k.on || smokeK <= 0) { P.e.setAttribute("opacity", 0); return; }
          const life = 3.2, age = (t * 0.55 + P.k * life + P.ph) % life, te = t - age, src = tsk && i % 3 === 0 ? UH.tail : [lerp(-180, 160, (i * 0.618) % 1), wreck ? -120 : -60];
          if (fr && te < fr[0] && !burnOn && !wreck && !(tsk && i % 3 === 0)) { P.e.setAttribute("opacity", 0); return; }
          if (tsk && i % 3 === 0 && te < o.tail_strike) { P.e.setAttribute("opacity", 0); return; }
          const p0 = W(src, te), uu = age / life, rr = (14 + 90 * Math.sqrt(uu)) * s * (wreck && !burnOn ? 0.55 : 1) * (1 + burnOn * 0.6);
          P.e.setAttribute("cx", fx1(p0[0] + (P.dx * 60 + 160 * uu) * s)); P.e.setAttribute("cy", fx1(p0[1] - uu * 520 * s)); P.e.setAttribute("r", fx1(rr));
          P.e.setAttribute("opacity", (smokeK * 0.8 * Math.min(1, uu / 0.12) * (1 - uu)).toFixed(3));
        });
        // tail strike: a spray of sparks + blade bits flying off the tail rotor
        const ts0 = o.tail_strike;
        if (ts0 != null && k.on && t >= ts0 && t < ts0 + 0.6) {
          const p0 = W(UH.tail, ts0), a = t - ts0, kk = 1 - a / 0.6; let d = "", d2 = "";
          for (let i = 0; i < 16; i++) { const an = i * 0.393 + 0.2 + Math.sin(i * 7.1) * 0.2, r0 = (10 + 260 * a) * s * (0.6 + 0.4 * ((i * 0.37) % 1)), r1 = r0 + 34 * s; d += `M${fx1(p0[0] + Math.cos(an) * r0)},${fx1(p0[1] + Math.sin(an) * r0 + 400 * a * a * s)} L${fx1(p0[0] + Math.cos(an) * r1)},${fx1(p0[1] + Math.sin(an) * r1 + 400 * a * a * s)} `; if (i % 2) d2 += `M${fx1(p0[0] + Math.cos(an) * r0)},${fx1(p0[1] + Math.sin(an) * r0)} l${fx1(Math.cos(an) * 12 * s)},${fx1(Math.sin(an) * 12 * s)} `; }
          V.uhSpk.setAttribute("d", d); V.uhSpk.setAttribute("stroke-width", fx1(3 * s)); V.uhSpk.setAttribute("opacity", kk.toFixed(3)); V.uhSpkI.setAttribute("d", d2); V.uhSpkI.setAttribute("opacity", kk.toFixed(3));
        } else if (T && k.on && t >= T.land && t < T.rest + 0.25) { // sliding: sparks spraying back from both skid shoes
          const kk = 1 - clamp((t - T.rest) / 0.25, 0, 1), sl = o.crash.slide || o.crash.land, dir = -Math.sign((sl[0] - o.crash.land[0]) || f); let d = "", d2 = "";
          for (const cp of [[-140, 0], [222, 0]]) { const c = W(cp); for (let i = 0; i < 9; i++) { const u = (t * 2.6 + i * 0.137 + cp[0] * 0.01) % 1, ang = (0.12 + 0.45 * ((i * 0.618) % 1)), v0 = (260 + 260 * ((i * 0.37) % 1)) * s, a1 = u * 0.45, a0 = Math.max(0, a1 - 0.05);
            const P = (a) => [c[0] + dir * Math.cos(ang) * v0 * a, Math.min(c[1], c[1] - Math.sin(ang) * v0 * a + 1500 * s * a * a)]; d += `M${pa(P(a0))} L${pa(P(a1))} `; if (i % 3 === 0) d2 += `M${pa(P(a0))} L${pa(P(a1))} `; } }
          V.uhSpk.setAttribute("d", d); V.uhSpk.setAttribute("stroke-width", fx1(2.4 * s)); V.uhSpk.setAttribute("opacity", (0.95 * kk).toFixed(3)); V.uhSpkI.setAttribute("d", d2); V.uhSpkI.setAttribute("opacity", (0.95 * kk).toFixed(3));
        } else { V.uhSpk.setAttribute("opacity", 0); V.uhSpkI.setAttribute("opacity", 0); }
        V.uhBits.forEach((Bt) => {
          if (ts0 == null || !k.on || t < ts0 || t > ts0 + 2.4) { Bt.e.setAttribute("opacity", 0); return; }
          const p0 = W(UH.tail, ts0), a = t - ts0, x = p0[0] + Bt.vx * a * s, y = p0[1] + (Bt.vy * a + 900 * a * a) * s;
          Bt.e.setAttribute("transform", `translate(${fx1(x)},${fx1(y)}) rotate(${fx1(Bt.sp * a)}) scale(${fx3(s)})`); Bt.e.setAttribute("opacity", a > 2 ? (1 - (a - 2) / 0.4).toFixed(3) : 1);
        });
        // scrape marks on the pad where it slid
        if (T && k.on && t >= T.land) { const p0 = tractorAt(o, T.land), p1 = tractorAt(o, Math.min(t, T.rest)); V.uhScrape.setAttribute("d", `M${fx1(p0[0] - 150 * s * f)},${fx1(p0[1] + 2)} L${fx1(p1[0] - 150 * s * f)},${fx1(p1[1] + 2)} M${fx1(p0[0] + 200 * s * f)},${fx1(p0[1] + 4)} L${fx1(p1[0] + 200 * s * f)},${fx1(p1[1] + 4)}`); V.uhScrape.setAttribute("stroke-width", fx1(4 * s)); V.uhScrape.setAttribute("opacity", 0.55); }
        else if (wreck) V.uhScrape.setAttribute("opacity", 0); else V.uhScrape.setAttribute("opacity", 0);
        V.fxW.setAttribute("opacity", k.on ? 1 : 0);
        if (V.uhPanel) V.uhPanel.setAttribute("opacity", down ? 0.15 : 0.6);
        if (V.uhEmb) V.uhEmb.forEach((e, i) => e.setAttribute("opacity", (0.35 + 0.55 * Math.max(0, Math.sin(t * (2.1 + i * 0.7) + i * 1.9))).toFixed(3)));
      },
    };
    // a rig point of a utility_heli → stage px at time t (position, tilt about the pivot, face, scale, the sink after impact)
    function uhW(o, t, S, p) {
      const M = VEH.utility_heli, [x, y] = tractorAt(o, t), s = o.s || scaleAt(S.plate, y, M13() ? x : undefined), f = o.face || 1, { a, pv } = vehTilt(M, o, t), q = rot2([p[0], p[1] + M.seatDy(o, t)], a, pv);
      return [x + f * q[0] * s, y + q[1] * s];
    }
    // the rope's sideways swing at u (0 top … 1 end), stage px: a slow pendulum + the rotor-wash flutter, bigger toward the end
    function uhRopeSway(o, t, u) {
      const R = o.rope || {}, amp = R.sway ?? 10, ph = (hash(String(o.id || "r")) % 100) / 13;
      return amp * Math.pow(u, 1.4) * (Math.sin(t * 1.3 + ph) + 0.45 * Math.sin(t * 7.3 - u * 5 + ph) + 0.25 * Math.sin(t * 13 - u * 9));
    }
    OBJ.vehicle.__c32uh = uhW;

    // ================================================================ 2. security_truck — white armoured security truck + roof gun emplacement
    // { type: "vehicle", kind: "security_truck", id, x, y (wheels on the ground), s?, face? (1 = nose right), color? (#eceeec),
    //   view?: "side" (default) | "rear" (tail-on: the gunner from behind, the gun pointing away) | "front" (head-on: the cab front, the
    //   shield facing the camera, the barrel coming at the lens) | "3q" (front three-quarter: the front + the receding right side),
    //   moves, run, lights, hazard, roof_gun?: true, tarp?: true, tarp_off?: t, gun?: [[t, elev]] (− up), pan?: [[t, deg]] (traverse: 0 =
    //   along the nose / at the lens in front view), belt?: n, dry?: t, glow?: [[t, 0..1]], shield?: false, shieldColor? (#7d8186) }
    //   The roof GUN EMPLACEMENT: a raised steel ring with a hatch rim and bolts, a curved steel gun shield with side wings (plain), a
    //   chunky heavy machine gun (receiver, feed cover, perforated barrel jacket, barrel, muzzle brake, sights, spade grips) on a
    //   cradle, a box feed with the belt hanging to the ammo can. Firing (`gunfire { vehicle, kind: "hmg" }`) adds a heavier muzzle
    //   flash + smoke, the shield lit by each round, and the gun + shield shaking with the recoil.
    //   Seats: ring (the gunner behind the shield: pose gunner + `grip: { obj: "<id>", hand: "both" }`), driver, passenger, roof, back.
    const ST_GUN = { pivot: [-10, -228], len: 108, grip: [-41, 0], eject: [-6, 10] };
    const stView = (o) => (o.view === "rear" || o.view === "front" || o.view === "3q" ? o.view : "side");
    const stRear = (o) => o.view === "rear";
    const stPan = (o, t) => kv(o.pan, t, kv(o.yaw, t, 0));
    const ST_SHOTS = new WeakMap();
    function stShots(o) { // every round fired by this truck (after the belt / dry trim), sorted
      const S = CUR; if (!S || !o.id) return [];
      const c = ST_SHOTS.get(o); if (c && c.S === S) return c.ts;
      const ts = []; for (const ob of S.objs) if (ob.o.type === "gunfire" && ob.o.vehicle === o.id) ts.push(...shotTimes(ob.o));
      ts.sort((a, b) => a - b); ST_SHOTS.set(o, { S, ts }); return ts;
    }
    const stFired = (o, t) => { let n = 0; for (const ts of stShots(o)) if (ts <= t) n++; return n; };
    const ST_TRIM = new WeakMap();
    function stTrim(o) { // drop the rounds past the belt / after the dry clack; aim the tracers; a heavier flash (once per mount)
      const S = CUR; if (!S || !o.id || ST_TRIM.get(o) === S) return; ST_TRIM.set(o, S);
      const mine = S.objs.filter((ob) => ob.o.type === "gunfire" && ob.o.vehicle === o.id).map((ob) => ob.o);
      mine.forEach((go) => { if (go.size == null) go.size = 1.7; });
      if (o.belt != null || o.dry != null) {
        const all = []; for (const go of mine) { go._ts = null; for (const ts of shotTimes(go)) all.push([ts, go]); }
        all.sort((a, b) => a[0] - b[0]);
        const keep = new Map(mine.map((go) => [go, []])); let n = 0;
        for (const [ts, go] of all) { const ok = (o.belt == null || n < o.belt) && (o.dry == null || ts < o.dry); if (ok) { n++; keep.get(go).push(ts); } }
        for (const [go, ts] of keep) go._ts = ts;
      }
      for (const go of mine) if (go.target != null || go.targets) go._tg = gunTargets(go); // the tracers go AT the targets
      ST_SHOTS.delete(o);
    }
    function stKick(o, t) { // the gun's kick now: each round (−5 units, 0.08 s) + the dry clack (a slam forward, then a jolt back)
      let kick = 0;
      for (const ts of stShots(o)) { const a = t - ts; if (a >= 0 && a < 0.08) kick = Math.min(kick, -5 * (1 - a / 0.08)); }
      if (o.dry != null) { const a = t - o.dry; if (a >= 0 && a < 0.25) kick += a < 0.05 ? 3 * (a / 0.05) : -6 * Math.exp(-(a - 0.05) * 18) * Math.cos((a - 0.05) * 30); }
      return kick;
    }
    function stJit(o, t) { // recoil shake of the whole emplacement (gun + shield) while it fires
      let last = -1; for (const ts of stShots(o)) { if (ts <= t) last = ts; else break; }
      const a = t - last; if (last < 0 || a > 0.09) return [0, 0];
      const k = 1 - a / 0.09, h = (hash("stj" + Math.round(last * 1000)) % 1000) / 1000;
      return [(h - 0.5) * 3.2 * k, -Math.abs(Math.sin(h * 9)) * 2.2 * k];
    }
    // the muzzle now (stage px), the view's own geometry
    function stGunAt(o, t, S) {
      const [x, y] = tractorAt(o, t), s = o.s || scaleAt(S.plate, y, M13() ? x : undefined), f = o.face || 1, elev = kv(o.gun, t, -4), pan = stPan(o, t), kick = stKick(o, t), [jx, jy] = stJit(o, t), V = stView(o);
      if (V === "side") {
        const c = Math.max(0.15, Math.cos(pan * D2R)), r = elev * D2R, pv = [ST_GUN.pivot[0] + kick + jx, ST_GUN.pivot[1] + jy];
        const at = (q) => { const qx = q[0] * c; return [x + f * (pv[0] + qx * Math.cos(r) - q[1] * Math.sin(r)) * s, y + (pv[1] + qx * Math.sin(r) + q[1] * Math.cos(r)) * s]; };
        return { p: at([ST_GUN.len, 0]), eject: at(ST_GUN.eject), grip: at(ST_GUN.grip), ang: f > 0 ? elev : 180 - elev, k: s, f, floor: y };
      }
      const L = 118, sp = Math.sin(pan * D2R), cp = Math.cos(pan * D2R), W = (q) => [x + f * (q[0] + jx) * s, y + (q[1] + jy) * s];
      if (V === "rear") { // the barrel runs away, up the frame
        const up = 0.42 + Math.max(0, -elev) * 0.012, b = [sp * 18, -231], tip = [b[0] + sp * L * 0.9, b[1] - L * up * cp + kick * 0.3];
        return { p: W(tip), eject: W([b[0] - 22, -224]), grip: W([0, -223]), ang: Math.atan2(tip[1] - b[1], f * (tip[0] - b[0])) / D2R, k: s, f, floor: y, base: W(b) };
      }
      // front / 3q: the barrel comes at the lens; pan swings it out to the side (full length at 90°)
      const ox = V === "3q" ? -14 : 0, b = [ox + sp * 14, -221], tip = [b[0] + sp * L * 0.95, b[1] + elev * 0.6 + kick * 0.25 * sp];
      const dx = tip[0] - b[0], dy = tip[1] - b[1];
      return { p: W(tip), eject: W([b[0] + 24, -222]), grip: W([ox, -224]), ang: Math.hypot(dx, dy) > 4 ? Math.atan2(dy, f * dx) / D2R : 90, k: s, f, floor: y, base: W(b), at: Math.abs(cp) };
    }
    // draw the side-view heavy machine gun in g (gun units: pivot at the trunnion, pointing +x)
    function stDrawGun(g) {
      const G = (d, fill, w) => pth(g, d, fill, w ?? 2);
      el("path", { d: "M-24,14 C-30,20 -28,30 -16,32", fill: "none", stroke: INK, "stroke-width": 6.4, "stroke-linecap": "round" }, g);
      const belt = el("path", { d: "M-24,14 C-30,20 -28,30 -16,32", fill: "none", stroke: "#c9962e", "stroke-width": 4, "stroke-dasharray": "2.2 1.3", "stroke-linecap": "butt" }, g);
      G("M-20,22 L8,22 L8,44 L-20,44 Z", "#4b5236", 2.2); G("M-14,22 L-14,18 L2,18 L2,22", "none", 2); el("path", { d: "M-20,30 L8,30", stroke: "#3a4029", "stroke-width": 1.6 }, g); // ammo can
      G("M-8,10 L8,10 L6,22 L-6,22 Z", "#3a3f44", 2); // cradle yoke
      G("M-31,-10 L16,-10 L16,10 L-31,10 Z", "#2a2d30", 2.4); // receiver
      G("M-24,-15 L8,-15 L8,-10 L-24,-10 Z", "#34383c", 1.8); // feed cover
      el("path", { d: "M-28,0 L12,0 M-4,-10 L-4,10", stroke: "#45494d", "stroke-width": 1.4 }, g);
      G("M-31,-7 L-42,-10 M-31,7 L-42,10", "none", 4); el("circle", { cx: -43, cy: -10, r: 3, fill: "#1b1c1e", stroke: INK, "stroke-width": 1.4 }, g); el("circle", { cx: -43, cy: 10, r: 3, fill: "#1b1c1e", stroke: INK, "stroke-width": 1.4 }, g); // spade grips
      G("M16,-7.5 L64,-7.5 L64,7.5 L16,7.5 Z", "#3a3e42", 2.2); // perforated jacket
      for (let x = 20; x < 62; x += 6) for (const yy of [-3.4, 3.4]) el("circle", { cx: x, cy: yy, r: 1.7, fill: "#121416" }, g);
      const glow = el("path", { d: "M64,0 L98,0", stroke: "#ff5a1a", "stroke-width": 10, "stroke-linecap": "round", opacity: 0 }, g);
      el("path", { d: "M64,0 L98,0", stroke: INK, "stroke-width": 8.6, "stroke-linecap": "round" }, g);
      const barrel = el("path", { d: "M64,0 L98,0", stroke: "#26292c", "stroke-width": 5.2, "stroke-linecap": "round" }, g);
      G("M96,-5.5 L108,-5.5 L108,5.5 L96,5.5 Z", "#18191b", 1.8); el("path", { d: "M100,-5.5 L100,5.5 M104,-5.5 L104,5.5", stroke: "#45494d", "stroke-width": 1.2 }, g); // muzzle brake
      G("M28,-7.5 C30,-15 42,-15 44,-7.5", "none", 2.4); // carry handle
      G("M90,-5 L90,-10 M2,-15 L2,-20 L7,-20", "none", 1.8); // sights
      return { belt, glow, barrel };
    }
    VEH.security_truck = { L: 430, color: "#eceeec", wheels: [[-128, 25], [142, 25]], glassFill: "#1d252c", glassAlpha: 0.88, vib: 0.6,
      seats: { driver: [168, -70], passenger: [130, -70], ring: [-74, -153], roof: [-150, -172], back: [-196, 0] }, front: ["roof"],
      seatPose: { driver: "sit_chair", passenger: "sit_chair", ring: "gunner", roof: "stand", back: "stand" },
      body: "M-214,-30 L-214,-168 Q-214,-174 -208,-174 L92,-174 L92,-162 L170,-162 Q184,-160 190,-148 L206,-106 Q214,-100 214,-84 L214,-30 Z",
      glass: "M178,-150 L186,-150 L200,-108 L178,-108 Z M110,-150 L158,-150 Q162,-150 162,-146 L162,-124 Q162,-120 158,-120 L110,-120 Q106,-120 106,-124 L106,-146 Q106,-150 110,-150 Z",
      light: [208, -60], exhaust: [-212, -26], gun: ST_GUN,
      seatFor(o, sk, t) {
        const V = stView(o); if (V === "side") return null;
        if (V === "rear") return ({ ring: [0, -153], roof: [-40, -178], back: [26, 0], driver: [30, -70], passenger: [-30, -70] })[sk] || null;
        const ox = V === "3q" ? -14 : 0;
        return ({ ring: [ox, -159], roof: [ox + 40, -178], back: [ox, 0], driver: [ox - 34, -66], passenger: [ox + 34, -66] })[sk] || null;
      },
      riderView(o, sk, t) {
        const V = stView(o); if (V === "side") return null;
        const view = V === "rear" ? "back" : "front";
        if (sk === "ring") return { view, lean: 4, legs: [{ ik: [-7, 0] }, { ik: [7, 0] }], arms: [{ ik: [-18, -72] }, { ik: [18, -72] }] };
        if (sk === "driver" || sk === "passenger") return { view, bob: 34, ht: 2, legs: [{ ik: [-8, -24], bend: "up" }, { ik: [8, -24], bend: "up" }], arms: [{ ik: [-12, -40] }, { ik: [12, -40] }] };
        return { view, legs: [{ ik: [-7, 0] }, { ik: [7, 0] }], arms: [{ ik: [-14, -40] }, { ik: [14, -40] }] };
      },
      gunAt(o, t, S) { return stGunAt(o, t, S); },
      make(V, o, P) {
        const B = V.body, col = o.color || this.color, dark = shadeHex(col, 0.78), VW = stView(o), sc0 = o.shieldColor || "#7d8186";
        V.stV = VW;
        if (VW !== "side") { // tail-on / head-on: hide the generic side body (body, glass, lamps, wheels), draw the face
          Array.from(B.children || B.childNodes || []).forEach((n) => n.setAttribute && n.setAttribute("opacity", 0));
          V.stHideWheels = true;
        }
        if (VW === "rear") {
          const R = el("g", {}, B);
          pth(R, "M-84,-30 L-84,-172 Q-84,-178 -78,-178 L78,-178 Q84,-178 84,-172 L84,-30 Z", col, 3);
          pth(R, "M-84,-60 L84,-60 L84,-30 L-84,-30 Z", shadeHex(col, 0.86), 0);
          pth(R, "M-70,-164 L-2,-164 L-2,-44 L-70,-44 Z M2,-164 L70,-164 L70,-44 L2,-44 Z", "none", 2, { stroke: dark });
          pth(R, "M-52,-150 L-20,-150 L-20,-128 L-52,-128 Z M20,-150 L52,-150 L52,-128 L20,-128 Z", "#1d252c", 2);
          pth(R, "M-14,-104 L-6,-104 L-6,-88 L-14,-88 Z M6,-104 L14,-104 L14,-88 L6,-88 Z", "#5d646b", 1.4);
          pth(R, "M-80,-150 L-74,-150 L-74,-140 L-80,-140 Z M-80,-80 L-74,-80 L-74,-70 L-80,-70 Z M74,-150 L80,-150 L80,-140 L74,-140 Z M74,-80 L80,-80 L80,-70 L74,-70 Z", "#8c9196", 1.2);
          V.stTail = [[-74, -52], [74, -52]].map(([lx, ly]) => ({ lamp: pth(R, `M${lx - 7},${ly - 6} L${lx + 7},${ly - 6} L${lx + 7},${ly + 6} L${lx - 7},${ly + 6} Z`, "#7a1f1a", 1.6), halo: el("circle", { cx: lx, cy: ly, r: 22, fill: "#ff3b2f", opacity: 0 }, R) }));
          pth(R, "M-90,-30 L90,-30 L90,-18 L-90,-18 Z", "#2e3134", 2);
          for (const sx of [-1, 1]) pth(R, `M${sx * 70 - 16},-26 L${sx * 70 + 16},-26 L${sx * 70 + 16},12 Q${sx * 70 + 16},22 ${sx * 70 + 8},22 L${sx * 70 - 8},22 Q${sx * 70 - 16},22 ${sx * 70 - 16},12 Z`, "#1f2124", 2);
        } else if (VW === "front" || VW === "3q") {
          const R = el("g", {}, B), ox = VW === "3q" ? -14 : 0, X = (v) => v + ox;
          if (VW === "3q") { // the right side receding: box side with two small windows, the rear wheel
            pth(R, `M${X(84)},-178 L250,-166 L250,-40 L${X(84)},-30 Z`, shadeHex(col, 0.84), 3);
            pth(R, "M130,-140 L150,-139 L150,-122 L130,-123 Z M190,-136 L210,-135 L210,-120 L190,-121 Z", "#1d252c", 1.8);
            pth(R, `M${X(84)},-62 L250,-56 L250,-40 L${X(84)},-30 Z`, shadeHex(col, 0.72), 0);
            pth(R, "M196,-40 C196,-6 232,-6 232,-40 Z", "#1f2124", 2);
          }
          pth(R, `M${X(-84)},-162 L${X(84)},-162 L${X(84)},-178 L${X(-84)},-178 Z`, shadeHex(col, 0.9), 2.6); // the box face over the cab
          const cab = `M${X(-84)},-30 L${X(-84)},-156 Q${X(-84)},-162 ${X(-78)},-162 L${X(78)},-162 Q${X(84)},-162 ${X(84)},-156 L${X(84)},-30 Z M${X(-60)},-150 L${X(60)},-150 L${X(64)},-112 L${X(-64)},-112 Z`;
          pth(R, cab, col, 3).setAttribute("fill-rule", "evenodd");
          V.stWin = el("path", { d: `M${X(-60)},-150 L${X(60)},-150 L${X(64)},-112 L${X(-64)},-112 Z`, fill: "#1d252c", "fill-opacity": 0.82, stroke: INK, "stroke-width": 2.4 }, R);
          el("path", { d: `M${X(-50)},-146 L${X(-38)},-146 L${X(-56)},-116 Z`, fill: "#fff", opacity: 0.2 }, R);
          pth(R, `M${X(-84)},-62 L${X(84)},-62 L${X(84)},-30 L${X(-84)},-30 Z`, shadeHex(col, 0.86), 0);
          pth(R, `M${X(-40)},-96 L${X(40)},-96 L${X(40)},-66 L${X(-40)},-66 Z`, "#2e3134", 2); el("path", { d: [-30, -20, -10, 0, 10, 20, 30].map((v) => `M${X(v)},-94 L${X(v)},-68`).join(" "), stroke: "#4a4f55", "stroke-width": 2 }, R);
          V.stHead = [-64, 64].map((hx) => ({ lamp: el("circle", { cx: X(hx), cy: -80, r: 9, fill: "#cfd3d6", stroke: INK, "stroke-width": 2 }, R), halo: el("circle", { cx: X(hx), cy: -80, r: 20, fill: "#fff6c8", opacity: 0 }, R) }));
          pth(R, `M${X(-92)},-42 L${X(92)},-42 L${X(92)},-24 L${X(-92)},-24 Z`, "#2e3134", 2);
          for (const sx of [-1, 1]) pth(R, `M${X(sx * 70 - 16)},-26 L${X(sx * 70 + 16)},-26 L${X(sx * 70 + 16)},12 Q${X(sx * 70 + 16)},22 ${X(sx * 70 + 8)},22 L${X(sx * 70 - 8)},22 Q${X(sx * 70 - 16)},22 ${X(sx * 70 - 16)},12 Z`, "#1f2124", 2);
          pth(R, `M${X(-96)},-138 L${X(-86)},-140 L${X(-86)},-118 L${X(-96)},-116 Z M${X(96)},-138 L${X(86)},-140 L${X(86)},-118 L${X(96)},-116 Z`, "#2e3134", 1.6); // mirrors
        } else {
          // lower skirt, rub strip, seams (box / cab / crew door / rear door), small gun-port windows, bolts, bumpers, step, tank, mirror
          pth(B, "M-214,-62 L214,-62 L214,-30 L-214,-30 Z", shadeHex(col, 0.86), 0);
          pth(B, "M-214,-66 L214,-66 L214,-60 L-214,-60 Z", "#5d646b", 1.4);
          el("path", { d: "M92,-170 L92,-34 M-176,-170 L-176,-34 M24,-164 L24,-40 M82,-164 L82,-40 M24,-164 L82,-164 M164,-158 L164,-34", fill: "none", stroke: dark, "stroke-width": 2 }, B);
          el("path", { d: "M-214,-130 L92,-130", fill: "none", stroke: dark, "stroke-width": 1.4, "stroke-dasharray": "0.1 10", "stroke-linecap": "round" }, B);
          pth(B, "M-130,-140 L-110,-140 L-110,-120 L-130,-120 Z M-30,-140 L-10,-140 L-10,-120 L-30,-120 Z M38,-146 L68,-146 L68,-124 L38,-124 Z", "#1d252c", 2);
          pth(B, "M-124,-112 a4,4 0 1,0 8,0 a4,4 0 1,0 -8,0 Z M-24,-112 a4,4 0 1,0 8,0 a4,4 0 1,0 -8,0 Z", "#8c9196", 1.2);
          pth(B, "M70,-100 L78,-100 L78,-86 L70,-86 Z M150,-100 L158,-100 L158,-86 L150,-86 Z", "#5d646b", 1.4);
          pth(B, "M-208,-150 L-202,-150 L-202,-138 L-208,-138 Z M-208,-60 L-202,-60 L-202,-48 L-208,-48 Z", "#8c9196", 1.2);
          pth(B, "M208,-46 L222,-46 L222,-24 L208,-24 Z M-222,-46 L-208,-46 L-208,-24 L-222,-24 Z", "#2e3134", 2);
          pth(B, "M200,-80 L214,-80 L214,-66 L200,-66 Z", "#2e3134", 1.6);
          pth(B, "M-216,-74 L-210,-74 L-210,-56 L-216,-56 Z", "#c8322a", 1.2);
          pth(B, "M-40,-30 L40,-30 L40,-16 L-40,-16 Z", "#8c9196", 1.8);
          pth(B, "M96,-24 L130,-24 L130,-18 L96,-18 Z", "#5d646b", 1.4);
          pth(B, "M186,-140 L198,-146 L200,-124 L188,-120 Z", "#2e3134", 1.6);
          el("path", { d: "M180,-148 L184,-148 L180,-112 Z", fill: "#ffffff", opacity: 0.25 }, B);
          const iw = el("circle", { cx: -134, cy: -25, r: 25, fill: "#141516", stroke: INK, "stroke-width": 2.2 }, null); B.insertBefore(iw, B.firstChild);
        }
        if (o.roof_gun === false) return;
        // ---- the emplacement. Layers: back (behind the gunner) / front (B, in front of him) depending on the view
        const ring = "#9aa1a7", rimC = "#c9cdd1", shF = sc0, shD = shadeHex(sc0, 0.72), shL = shadeHex(sc0, 1.18);
        if (VW !== "side") { V.back = el("g", {}, null); V.backIn = el("g", {}, V.back); }
        const BK = VW === "side" ? B : V.backIn;
        V.stEmp = el("g", {}, B); V.stEmpB = VW === "side" ? V.stEmp : el("g", {}, BK);
        V.stBeltI = el("path", { fill: "none", stroke: INK, "stroke-width": 6.4, "stroke-linecap": "round", opacity: 0 }, B);
        V.stBelt = el("path", { fill: "none", stroke: "#c9962e", "stroke-width": 4.2, "stroke-dasharray": "2.2 1.2", "stroke-linecap": "butt", opacity: 0 }, B);
        if (VW === "side") {
          // raised ring (a short steel drum on the roof) + hatch rim + bolts
          pth(B, "M-100,-174 L4,-174 L4,-200 L-100,-200 Z", ring, 2.6);
          el("path", { d: "M-100,-184 L4,-184", stroke: shadeHex(ring, 0.8), "stroke-width": 1.8 }, B);
          for (let x = -92; x <= -4; x += 11) el("circle", { cx: x, cy: -192, r: 1.8, fill: "#5d646b" }, B);
          pth(B, "M-106,-200 L10,-200 L10,-206 L-106,-206 Z", rimC, 2.4);
          // the gun group (rotates with elevation) and the shield (turns with pan) — both shake with the recoil
          V.hgun = el("g", {}, V.stEmp); V.stG = stDrawGun(V.hgun);
          V.stShield = el("g", {}, V.stEmp);
          pth(V.stShield, "M0,-34 L-30,-30 L-30,26 L0,30 Z", shD, 2.6); // the near wing, angled back toward the gunner
          el("path", { d: "M-15,-32 L-15,28", stroke: shadeHex(sc0, 0.6), "stroke-width": 1.6 }, V.stShield);
          pth(V.stShield, "M-2,-40 Q8,-38 10,-30 L10,30 Q8,36 -2,36 Z", shF, 2.6); // the curved front plate (seen on its edge)
          el("path", { d: "M2,-36 L6,-32 L6,26", stroke: shL, "stroke-width": 2, fill: "none" }, V.stShield);
          for (const yy of [-24, -6, 16]) el("circle", { cx: -24, cy: yy, r: 1.8, fill: "#4a4f55" }, V.stShield);
          V.stShieldFace = el("path", { fill: shF, stroke: INK, "stroke-width": 2.6, opacity: 0 }, V.stShield);
          V.stShFlash = el("path", { d: "M0,-34 L-30,-30 L-30,26 L0,30 Z", fill: "#ffb347", opacity: 0 }, V.stShield);
          tube(B, "M-48,-206 L-14,-218", "#3a3f44", 5); // the carriage arm from the ring to the cradle
        } else if (VW === "rear") {
          pth(B, "M-62,-178 L62,-178 L62,-200 L-62,-200 Z", ring, 2.6); for (let x = -54; x <= 54; x += 12) el("circle", { cx: x, cy: -190, r: 1.8, fill: "#5d646b" }, B);
          pth(B, "M-68,-200 Q0,-212 68,-200 L68,-205 Q0,-218 -68,-205 Z", rimC, 2.4);
          // back layer: the barrel (runs away), the shield's inner face, the receiver, grips, ammo can + belt
          V.stRB = { barI: el("path", { fill: "none", stroke: INK, "stroke-width": 12, "stroke-linecap": "round" }, V.stEmpB), jI: el("path", { fill: "none", stroke: INK, "stroke-width": 17, "stroke-linecap": "butt" }, V.stEmpB), bar: el("path", { fill: "none", stroke: "#2a2d30", "stroke-width": 7.5, "stroke-linecap": "round" }, V.stEmpB), jk: el("path", { fill: "none", stroke: "#3a3e42", "stroke-width": 12.5, "stroke-linecap": "butt" }, V.stEmpB), jh: el("path", { fill: "none", stroke: "#121416", "stroke-width": 3, "stroke-dasharray": "2.5 3.5" }, V.stEmpB), brake: pth(V.stEmpB, "M0,0", "#18191b", 2) };
          V.stShield = el("g", {}, V.stEmpB);
          pth(V.stShield, "M-74,-206 L-46,-210 L-46,-260 L-74,-252 Z M74,-206 L46,-210 L46,-260 L74,-252 Z", shL, 2.6); // wings (angled toward the camera)
          pth(V.stShield, "M-46,-208 L46,-208 L46,-262 Q0,-274 -46,-262 Z", shD, 2.8); // the inner face
          pth(V.stShield, "M-11,-238 L11,-238 L11,-222 L-11,-222 Z", "#121416", 1.6); // the gun slot
          for (const xx of [-36, 36]) for (const yy of [-250, -218]) el("circle", { cx: xx, cy: yy, r: 2, fill: "#4a4f55" }, V.stShield);
          V.stShFlash = el("path", { d: "M-46,-208 L46,-208 L46,-262 Q0,-274 -46,-262 Z", fill: "#ffb347", opacity: 0 }, V.stShield);
          V.hgun = el("g", {}, V.stEmpB);
          pth(V.hgun, "M-17,-240 L17,-240 L17,-216 L-17,-216 Z", "#2a2d30", 2.2); pth(V.hgun, "M-12,-244 L12,-244 L12,-240 L-12,-240 Z", "#34383c", 1.6);
          pth(V.hgun, "M-17,-232 L-26,-226 M17,-232 L26,-226", "none", 4.2); el("circle", { cx: -27, cy: -225, r: 3.2, fill: "#1b1c1e", stroke: INK, "stroke-width": 1.4 }, V.hgun); el("circle", { cx: 27, cy: -225, r: 3.2, fill: "#1b1c1e", stroke: INK, "stroke-width": 1.4 }, V.hgun);
          pth(V.hgun, "M-52,-226 L-26,-226 L-26,-202 L-52,-202 Z", "#4b5236", 2.2); el("path", { d: "M-46,-226 L-46,-230 L-32,-230 L-32,-226", fill: "none", stroke: INK, "stroke-width": 2 }, V.hgun);
          el("path", { d: "M-26,-222 C-22,-232 -20,-238 -15,-238", fill: "none", stroke: INK, "stroke-width": 6.4, "stroke-linecap": "round" }, V.hgun);
          V.stFeed = el("path", { d: "M-26,-222 C-22,-232 -20,-238 -15,-238", fill: "none", stroke: "#c9962e", "stroke-width": 4, "stroke-dasharray": "2.2 1.3" }, V.hgun);
        } else { // front / 3q: the back layer = nothing but the gunner's backdrop; the shield + gun in front of him
          const ox = VW === "3q" ? -14 : 0, X = (v) => v + ox;
          pth(B, `M${X(-62)},-178 L${X(62)},-178 L${X(62)},-200 L${X(-62)},-200 Z`, ring, 2.6); for (let x = -54; x <= 54; x += 12) el("circle", { cx: X(x), cy: -190, r: 1.8, fill: "#5d646b" }, B);
          pth(B, `M${X(-68)},-200 Q${X(0)},-212 ${X(68)},-200 L${X(68)},-205 Q${X(0)},-218 ${X(-68)},-205 Z`, rimC, 2.4);
          V.stShield = el("g", {}, V.stEmp);
          pth(V.stShield, `M${X(-74)},-208 L${X(-50)},-210 L${X(-50)},-260 L${X(-74)},-250 Z M${X(74)},-208 L${X(50)},-210 L${X(50)},-260 L${X(74)},-250 Z`, shD, 2.6); // wings (angled away)
          pth(V.stShield, `M${X(-50)},-208 L${X(50)},-208 L${X(50)},-262 L${X(22)},-262 L${X(16)},-236 L${X(-16)},-236 L${X(-22)},-262 L${X(-50)},-262 Z`, shF, 2.8); // the face, a notch to look over
          el("path", { d: `M${X(-44)},-254 L${X(-20)},-254 M${X(20)},-254 L${X(44)},-254`, stroke: shL, "stroke-width": 2.4 }, V.stShield);
          for (const xx of [-38, 38]) for (const yy of [-248, -218]) el("circle", { cx: X(xx), cy: yy, r: 2, fill: "#4a4f55" }, V.stShield);
          el("circle", { cx: X(0), cy: -221, r: 9, fill: "#121416", stroke: INK, "stroke-width": 2 }, V.stShield); // the gun port
          V.stShFlash = el("path", { d: `M${X(-50)},-208 L${X(50)},-208 L${X(50)},-262 L${X(-50)},-262 Z`, fill: "#ffb347", opacity: 0 }, V.stShield);
          V.hgun = el("g", {}, V.stEmp);
          V.stFB = { barI: el("path", { fill: "none", stroke: INK, "stroke-width": 15, "stroke-linecap": "round" }, V.hgun), jacket: el("path", { fill: "none", stroke: "#3a3e42", "stroke-width": 11, "stroke-linecap": "round" }, V.hgun),
            bar: el("path", { fill: "none", stroke: "#26292c", "stroke-width": 6, "stroke-linecap": "round" }, V.hgun), ringJ: el("circle", { r: 8, fill: "#3a3e42", stroke: INK, "stroke-width": 2.2 }, V.hgun),
            holes: el("path", { fill: "#121416" }, V.hgun), brake: el("circle", { r: 6, fill: "#18191b", stroke: INK, "stroke-width": 2 }, V.hgun), bore: el("circle", { r: 2.4, fill: "#000" }, V.hgun) };
        }
        V.stPuff = el("circle", { r: 1, fill: "#d9d4c8", opacity: 0 }, B);
        // the tarp: a lumpy grey sheet over the gun + shield, rope ties, folds
        if (o.tarp) {
          V.stTarp = el("g", {}, B);
          const TD = VW === "side" ? "M-110,-204 C-114,-230 -84,-276 -30,-282 C30,-288 104,-262 112,-236 C118,-220 112,-208 102,-204 Z" : "M-80,-204 C-84,-236 -56,-282 0,-284 C56,-282 84,-236 80,-204 Z";
          pth(V.stTarp, TD, "#7d8186", 2.6);
          el("path", { d: VW === "side" ? "M-60,-272 C-50,-250 -52,-226 -58,-206 M10,-282 C16,-256 14,-230 8,-206 M64,-262 C72,-244 74,-224 70,-206" : "M-36,-270 C-26,-250 -28,-226 -32,-206 M26,-272 C32,-250 34,-228 30,-206", fill: "none", stroke: "#9da1a5", "stroke-width": 2.6, "stroke-linecap": "round" }, V.stTarp);
          el("path", { d: VW === "side" ? "M-110,-222 L114,-228 M-84,-204 L-30,-280 M48,-204 L74,-262" : "M-80,-226 L80,-226 M-50,-204 L-56,-262", fill: "none", stroke: "#3b3125", "stroke-width": 2.4, "stroke-linecap": "round" }, V.stTarp);
          el("path", { d: VW === "side" ? "M-110,-222 l-8,22 M114,-228 l8,26" : "M-80,-226 l-8,26 M80,-226 l8,26", fill: "none", stroke: "#3b3125", "stroke-width": 2, "stroke-linecap": "round" }, V.stTarp);
        }
        // world space: the heavier muzzle smoke of the emplacement
        V.stFx = el("g", {}, null); V.g.parentNode.appendChild(V.stFx);
        const sg = puffGrad(el("defs", {}, V.stFx), "#d6d0c4", uid("sts"));
        V.stSm = Array.from({ length: 10 }, () => el("circle", { r: 1, fill: sg, opacity: 0 }, V.stFx));
        V.stMz = el("circle", { r: 1, fill: "#ffd77a", opacity: 0 }, V.stFx);
      },
      draw(V, o, t, k) {
        stTrim(o);
        const VW = V.stV;
        if (V.stHideWheels) { V.wheels.forEach((wh) => wh.w.setAttribute("opacity", 0)); V.light.setAttribute("opacity", 0); V.glow.setAttribute("opacity", 0); V.haz.forEach((H) => { H.lamp.setAttribute("opacity", 0); H.halo.setAttribute("opacity", 0); }); }
        const lit = inRanges(o.lights, t) || inRanges(o.run, t);
        if (V.stTail) V.stTail.forEach((L) => { L.lamp.setAttribute("fill", lit ? "#ff4a3a" : "#7a1f1a"); L.halo.setAttribute("opacity", lit ? 0.3 : 0); });
        if (V.stHead) V.stHead.forEach((L) => { L.lamp.setAttribute("fill", inRanges(o.lights, t) ? "#fff6c8" : "#cfd3d6"); L.halo.setAttribute("opacity", inRanges(o.lights, t) ? 0.3 : 0); });
        if (V.back) { V.back.setAttribute("transform", V.g.getAttribute("transform")); V.back.setAttribute("opacity", k.on ? 1 : 0); V.backIn.setAttribute("transform", `translate(0,${fx1(k.vib)})`); }
        if (!V.hgun) return;
        const elev = kv(o.gun, t, -4), pan = stPan(o, t), kick = stKick(o, t), gl = clamp(kv(o.glow, t, 0), 0, 1), [jx, jy] = stJit(o, t);
        const shots = stShots(o); let last = -1; for (const ts of shots) { if (ts <= t) last = ts; else break; }
        const fa = last >= 0 ? t - last : 9, flashK = fa < 0.06 ? 1 - fa / 0.06 : 0;
        const jit = `translate(${fx1(jx)},${fx1(jy)})`;
        V.stEmp.setAttribute("transform", jit); if (V.stEmpB !== V.stEmp) V.stEmpB.setAttribute("transform", jit);
        V.stShFlash.setAttribute("opacity", fx3(0.4 * flashK));
        const G = stGunAt(o, t, CUR), [x, y] = tractorAt(o, t), s = o.s || scaleAt(CUR.plate, y, M13() ? x : undefined), f = o.face || 1, loc = (p) => [(p[0] - x) / (f * s) - jx, (p[1] - y) / s - jy];
        if (VW === "side") {
          const c = Math.max(0.15, Math.cos(pan * D2R)), sn = Math.abs(Math.sin(pan * D2R));
          V.hgun.setAttribute("transform", `translate(${fx1(ST_GUN.pivot[0] + kick)},${ST_GUN.pivot[1]}) rotate(${fx1(elev)}) scale(${fx3(c)},1)`);
          V.stShield.setAttribute("transform", `translate(${ST_GUN.pivot[0] + 6},${ST_GUN.pivot[1]}) scale(${fx3(Math.max(0.35, c))},1)`);
          V.stShieldFace.setAttribute("d", sn > 0.05 ? `M-2,-40 L${fx1(-2 - 120 * sn * 0)},-40 L${fx1(8 + 60 * sn)},-38 L${fx1(8 + 60 * sn)},34 L-2,36 Z` : "M0,0"); V.stShieldFace.setAttribute("opacity", sn > 0.05 ? 1 : 0);
          V.stG.glow.setAttribute("opacity", fx3(0.55 * gl)); V.stG.barrel.setAttribute("stroke", gl > 0.05 ? "#b8542a" : "#26292c");
          V.stG.belt.setAttribute("stroke-dashoffset", fx1(-(stFired(o, t) * 2.9) % 29));
        } else if (VW === "rear") {
          const sp = Math.sin(pan * D2R), cp = Math.cos(pan * D2R);
          V.stShield.setAttribute("transform", `translate(${fx1(sp * 18)},0) scale(${fx3(Math.max(0.3, Math.abs(cp)))},1)`);
          V.hgun.setAttribute("transform", `translate(${fx1(sp * 10 + kick * 0.15)},${fx1(-kick * 0.3)})`);
          const b = loc(G.base), m = loc(G.p), d = `M${pa(b)} L${pa(m)}`, je = [lerp(b[0], m[0], 0.5), lerp(b[1], m[1], 0.5)], dj = `M${pa(b)} L${pa(je)}`; V.stRB.bar.setAttribute("d", d); V.stRB.barI.setAttribute("d", d); V.stRB.jI.setAttribute("d", dj); V.stRB.jk.setAttribute("d", dj); V.stRB.jh.setAttribute("d", dj);
          V.stRB.brake.setAttribute("d", `M${fx1(m[0] - 6)},${fx1(m[1] - 4)} L${fx1(m[0] + 6)},${fx1(m[1] - 4)} L${fx1(m[0] + 6)},${fx1(m[1] + 4)} L${fx1(m[0] - 6)},${fx1(m[1] + 4)} Z`);
          V.stFeed.setAttribute("stroke-dashoffset", fx1(-(stFired(o, t) * 2.9) % 29));
        } else {
          const b = loc(G.base), m = loc(G.p), at = G.at, L = Math.hypot(m[0] - b[0], m[1] - b[1]);
          const jEnd = [lerp(b[0], m[0], 0.45), lerp(b[1], m[1], 0.45)];
          V.stFB.barI.setAttribute("d", L > 2 ? `M${pa(b)} L${pa(m)}` : "M0,0"); V.stFB.jacket.setAttribute("d", L > 2 ? `M${pa(b)} L${pa(jEnd)}` : "M0,0"); V.stFB.bar.setAttribute("d", L > 2 ? `M${pa(jEnd)} L${pa(m)}` : "M0,0");
          V.stFB.ringJ.setAttribute("cx", fx1(b[0])); V.stFB.ringJ.setAttribute("cy", fx1(b[1])); V.stFB.ringJ.setAttribute("r", fx1(8 + 3 * at));
          let hd = ""; for (let i = 0; i < 6; i++) { const an = i * 1.047 + 0.3, rr = (5 + 2 * at) ; hd += circ(b[0] + Math.cos(an) * rr, b[1] + Math.sin(an) * rr, 1.3); } V.stFB.holes.setAttribute("d", at > 0.4 ? hd : "M0,0");
          V.stFB.brake.setAttribute("cx", fx1(m[0])); V.stFB.brake.setAttribute("cy", fx1(m[1])); V.stFB.brake.setAttribute("r", fx1(5 + 3 * at));
          V.stFB.bore.setAttribute("cx", fx1(m[0])); V.stFB.bore.setAttribute("cy", fx1(m[1])); V.stFB.bore.setAttribute("opacity", at > 0.5 ? 1 : 0);
        }
        // the tarp: on until tarp_off, then it lifts at the front, slides back and falls off the side in ~1.1 s
        if (V.stTarp) {
          const a = o.tarp_off != null ? t - o.tarp_off : -1;
          if (a < 0) { V.stTarp.setAttribute("transform", ""); V.stTarp.setAttribute("opacity", 1); }
          else if (a < 1.1) { const u = clamp(a / 1.1, 0, 1), lift = smooth(clamp(u / 0.35, 0, 1)), slide = smooth(clamp((u - 0.2) / 0.6, 0, 1)), fall = clamp((u - 0.6) / 0.4, 0, 1), piv = VW === "side" ? [-110, -204] : [-80, -204];
            V.stTarp.setAttribute("transform", `translate(${fx1((VW === "side" ? -150 : -100) * slide)},${fx1(150 * fall * fall)}) rotate(${fx1(-24 * lift + 60 * fall)},${piv[0]},${piv[1]})`); V.stTarp.setAttribute("opacity", fx3(1 - fall)); }
          else V.stTarp.setAttribute("opacity", 0);
        }
        // the belt laid along the roof (side view): rounds left = belt − fired, its free end creeps toward the gun
        const fired = stFired(o, t), left = o.belt != null ? Math.max(0, o.belt - fired) : null, covered = o.tarp && (o.tarp_off == null || t < o.tarp_off + 0.5);
        if (VW === "side" && o.belt != null && !covered && left > 0) {
          const L = 150 * left / Math.max(1, o.belt), x0 = ST_GUN.pivot[0] - 22, d = `M${fx1(x0)},-196 Q${fx1(x0 - 8)},-181 ${fx1(x0 - 26)},-178 L${fx1(x0 - 26 - L)},-178`;
          V.stBelt.setAttribute("d", d); V.stBeltI.setAttribute("d", d); V.stBelt.setAttribute("opacity", 1); V.stBeltI.setAttribute("opacity", 0.9); V.stBelt.setAttribute("stroke-dashoffset", fx1(-(fired * 3.4) % 34));
        } else { V.stBelt.setAttribute("opacity", 0); V.stBeltI.setAttribute("opacity", 0); }
        // the dry clack: a small grey puff at the receiver, no flash
        const da = o.dry != null ? t - o.dry : -1;
        if (da >= 0 && da < 0.6) { const q = loc(G.eject); V.stPuff.setAttribute("cx", fx1(q[0] - 6 * da)); V.stPuff.setAttribute("cy", fx1(q[1] - 16 - 20 * da)); V.stPuff.setAttribute("r", fx1(3 + 12 * da)); V.stPuff.setAttribute("opacity", fx3(0.75 * (1 - da / 0.6))); }
        else V.stPuff.setAttribute("opacity", 0);
        // world space: a hot glow round the muzzle on each round + a heavier smoke cloud rolling off the gun
        V.stFx.setAttribute("opacity", k.on ? 1 : 0);
        V.stMz.setAttribute("cx", fx1(G.p[0])); V.stMz.setAttribute("cy", fx1(G.p[1])); V.stMz.setAttribute("r", fx1(s * (34 + 10 * flashK))); V.stMz.setAttribute("opacity", fx3(0.4 * flashK));
        const recent = shots.filter((ts) => ts <= t && t - ts < 1.8).slice(-V.stSm.length);
        V.stSm.forEach((c, i) => {
          const ts = recent[recent.length - 1 - i]; if (ts == null) { c.setAttribute("opacity", 0); return; }
          const a = t - ts, u = a / 1.8, M = stGunAt(o, ts, CUR).p, h = (hash("sm" + Math.round(ts * 1000)) % 100) / 100;
          c.setAttribute("cx", fx1(M[0] + (h - 0.5) * 40 * s + 30 * s * u)); c.setAttribute("cy", fx1(M[1] - 60 * s * u)); c.setAttribute("r", fx1(s * (6 + 30 * Math.sqrt(u))));
          c.setAttribute("opacity", fx3(0.5 * (1 - u)));
        });
      },
    };
    // ================================================================ 3. barricade — desks and chairs jammed on a stair landing
    // { type: "barricade", x, y (the foot of the stack on the landing, at the top of the flight), line?: [[x, y], …] (the flight it
    //   falls down — any order, top = the end with the smaller y; or ground: "<plates_meta grounds id>" with a `line`), steps? (from
    //   the ground entry, else 12), dir? (±1: which way the flight goes down; default from the line), s? (figure px/unit; default the
    //   plate scale at y), size? (1 = ≈ 2 m tall, 4 m wide), seed?, color? (desk tops, #cfc6b4), gap?: { at, dur? (0.9), to: [x, y]
    //   (where the lifted desk is put down), rot? (deg) }, hands?: { n? (3), at?, until? } (grey-green arms reaching through the gaps
    //   from the flight side, grabbing), topple?: t (it slides off the landing and tumbles down the flight, piece by piece, bouncing on
    //   the treads, spinning, and comes to rest in a heap at the bottom with a dust cloud), pile?: [x, y] (where the heap ends; default
    //   the bottom of the line + a run-out), dust?: false, z? } — sorted with the actors at its foot y (`layer: "back"` = under them).
    //   Pair the topple with `fx.shake` (≈ 1.2 s, a car-wreck crash) and a crash SFX.
    const BAR_T = [ // the stack (figure units ×1.8, x along the landing away from the flight = −dir, y up = −): kind, dx, dy (centre), rot
      ["desk_side", 34, -70, 90], ["desk", -46, -38, 0], ["desk", -46, -114, 180], ["cabinet", 108, -50, 0], ["chair", -60, -180, -80],
      ["chair", 106, -148, 18], ["desk", 40, -178, -8], ["chair", -130, -48, 12]];
    const BAR_SZ = { desk: [140, 76], desk_side: [76, 140], chair: [56, 96], cabinet: [46, 100] };
    function barPiece(g, kind, col) { // drawn centred on (0, 0), side-on, upright (desk_side = a desk turned on its end)
      const G = el("g", {}, g), steel = "#5d646b", P = (d, f, w) => pth(G, d, f, w ?? 2.6);
      if (kind === "desk" || kind === "desk_side") {
        const D = el("g", { transform: kind === "desk_side" ? "rotate(-90)" : "" }, G), Q = (d, f, w) => pth(D, d, f, w ?? 2.6);
        Q("M-60,-31 L-54,-31 L-54,38 L-60,38 Z", steel); // the leg panel
        Q("M18,-31 L66,-31 L66,38 L18,38 Z", shadeHex(col, 0.82)); // the drawer pedestal
        el("path", { d: "M22,-8 L62,-8 M22,15 L62,15", stroke: INK, "stroke-width": 1.8 }, D);
        Q("M36,-22 L48,-22 M36,1 L48,1 M36,24 L48,24", "none", 2.4);
        Q("M-54,-24 L18,-24 L18,-6 L-54,-6 Z", shadeHex(col, 0.7), 1.8); // modesty panel
        Q("M-70,-38 L70,-38 Q72,-38 72,-35 L72,-31 L-72,-31 L-72,-35 Q-72,-38 -70,-38 Z", col, 2.6); // the top
      } else if (kind === "chair") {
        P("M-24,-48 Q-24,-52 -20,-52 L-14,-52 Q-10,-52 -10,-48 L-12,-8 L-22,-8 Z", "#2b2e31");
        P("M-24,-8 L22,-8 Q26,-8 26,-4 L26,0 L-24,0 Z", "#2b2e31");
        P("M-3,0 L3,0 L3,30 L-3,30 Z", "#8c9196", 1.8);
        P("M-28,32 L28,32", "none", 4); P("M-26,32 L-24,38 M26,32 L24,38", "none", 3);
        el("circle", { cx: -23, cy: 41, r: 4, fill: "#1b1c1e", stroke: INK, "stroke-width": 1.6 }, G); el("circle", { cx: 23, cy: 41, r: 4, fill: "#1b1c1e", stroke: INK, "stroke-width": 1.6 }, G);
        P("M14,-14 L22,-14 L22,-10 L14,-10 Z M16,-14 L16,-24 L24,-24", "#2b2e31", 2);
      } else {
        P("M-23,-50 L23,-50 L23,50 L-23,50 Z", "#a9b0b5", 2.6);
        el("path", { d: "M-19,-18 L19,-18 M-19,16 L19,16", stroke: INK, "stroke-width": 1.8 }, G);
        P("M-8,-36 L8,-36 M-8,-2 L8,-2 M-8,32 L8,32", "none", 2.6);
      }
      return G;
    }
    function barGeo(o, S) {
      const s0 = o.s || scaleAt(S.plate, o.y, o.x), k = s0 * (o.size ?? 1) * 0.55; // the pieces are drawn at 1.8× (a desk 140 × 76 = 1.4 × 0.75 m)
      let line = o.line, steps = o.steps;
      if (!line && o.ground) { const G = (S.shot.stage.grounds || plateMeta(S.plate).grounds || []).find((q) => q.id === o.ground); if (G && G.line) { line = G.line; steps = steps ?? G.steps; } }
      line = line ? line.slice() : [[o.x, o.y], [o.x - 600, o.y + 400]];
      if (line[0][1] > line[line.length - 1][1]) line.reverse(); // top first
      const segs = []; let L = 0; for (let i = 1; i < line.length; i++) { const l = Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]); segs.push([L, l, line[i - 1], line[i]]); L += l; }
      const at = (d) => { d = clamp(d, 0, L); for (const [l0, l, a, b] of segs) if (d <= l0 + l || l0 + l >= L) { const u = l ? (d - l0) / l : 0; return [lerp(a[0], b[0], u), lerp(a[1], b[1], u)]; } return line[line.length - 1]; };
      const dir = o.dir ?? (Math.sign(line[line.length - 1][0] - line[0][0]) || 1);
      return { k, line, L, at, dir, steps: steps ?? 12, bot: line[line.length - 1], top: line[0] };
    }
    // one piece now: { x, y, rot } (stage px / deg) — the stack pose, the lift-out, the topple: slide off, tumble down, rest
    function barPose(o, G, P, i, t) {
      const rest = [o.x - G.dir * P.dx * G.k, o.y + P.dy * G.k, P.rot * -G.dir];
      const gp = o.gap, isGap = gp && i === (gp.piece ?? 0);
      let base = rest;
      if (gp && !isGap && (i === 5 || i === 6) && t >= gp.at + (gp.dur ?? 0.9) * 0.5) { const e = smooth(clamp((t - gp.at - (gp.dur ?? 0.9) * 0.5) / 0.6, 0, 1)); rest[1] += 14 * G.k * e; rest[2] += G.dir * -9 * e; } // the pieces above sag into the gap
      if (isGap && t >= gp.at) { const u = smooth(clamp((t - gp.at) / (gp.dur ?? 0.9), 0, 1)), hh = BAR_SZ[P.kind][Math.abs(Math.round((gp.rot ?? 0) / 90)) % 2 ? 0 : 1] / 2, to = gp.to ? [gp.to[0], gp.to[1] - hh * G.k] : [rest[0] - G.dir * 160 * G.k, o.y - hh * G.k]; base = [lerp(rest[0], to[0], u), lerp(rest[1], to[1], u) - Math.sin(u * Math.PI) * 40 * G.k, lerp(rest[2], gp.rot ?? 0, u)]; return { x: base[0], y: base[1], rot: base[2] }; }
      if (o.topple == null || t < o.topple + P.del) {
        // creaking: the stack shudders a little in the half second before it goes
        const pre = o.topple != null ? t - (o.topple - 0.5) : -1, sh = pre > 0 && t < o.topple + P.del ? Math.sin(t * 40 + i) * 0.8 * Math.min(1, pre * 2) : 0;
        return { x: rest[0] + sh, y: rest[1], rot: rest[2] + sh * 0.6 };
      }
      const tau = t - o.topple - P.del, tipT = 0.32, r = P.r * G.k;
      const tip = (u) => { const e = u * u; return { x: rest[0] + G.dir * e * (Math.abs(rest[0] - G.top[0]) + r * 0.3), y: rest[1] + e * e * r * 0.4, rot: rest[2] + G.dir * 35 * e }; };
      if (tau < tipT) return tip(tau / tipT);
      // down the flight: distance under gravity along the slope, hops on the treads, spinning (blended in from the tip over 0.3 s)
      const b = tau - tipT, acc = 900 * G.k / 1.3 * (0.7 + 0.5 * P.h), v0 = 120 * G.k, d = v0 * b + 0.5 * acc * b * b, T0 = tip(1), kb = smooth(clamp(b / 0.3, 0, 1));
      if (d < G.L) {
        const p = G.at(d), stepLen = G.L / G.steps * (1.6 + P.h), hop = (14 + 22 * P.h) * G.k * Math.abs(Math.sin((Math.PI * d) / stepLen)) * (0.6 + 0.4 * Math.min(1, d / (G.L * 0.3)));
        return { x: lerp(T0.x, p[0], kb), y: lerp(T0.y, p[1] - r * 0.55 - hop, kb), rot: rest[2] + G.dir * (35 + P.spin * b) };
      }
      // the run-out on the bottom landing: it skids, slows and settles flat-ish
      const tL = (-v0 + Math.sqrt(v0 * v0 + 2 * acc * G.L)) / acc, bb = b - tL, u = clamp(bb / 0.9, 0, 1), e = 1 - (1 - u) * (1 - u);
      const endRot = rest[2] + G.dir * (35 + P.spin * tL), fin = Math.round(endRot / 90) * 90 + P.lie;
      const bx = (o.pile ? o.pile[0] : G.bot[0] + G.dir * P.run * G.k) + G.dir * P.dx2 * G.k, by = o.pile ? o.pile[1] : G.bot[1];
      return { x: lerp(G.bot[0], bx, e), y: lerp(G.bot[1] - r * 0.55, by - P.lieH * G.k - P.stack * G.k, e) - (u < 0.3 ? Math.sin(u / 0.3 * Math.PI) * 10 * G.k : 0), rot: lerp(endRot, fin, e) };
    }
    OBJ.barricade = {
      make: (g, o, id) => {
        const E = { G: el("g", {}, g), pcs: [] }, r = rng(hash("bar" + (o.seed ?? 1) + (o.id || ""))), col = o.color || "#cfc6b4";
        const defs = el("defs", {}, E.G), dg = puffGrad(defs, "#8f887e", uid("bd"));
        E.arms = el("g", {}, E.G);
        E.armP = Array.from({ length: (o.hands && o.hands.n) || 3 }, () => ({ ink: el("path", { fill: "none", stroke: INK, "stroke-width": 9, "stroke-linecap": "round", "stroke-linejoin": "round", opacity: 0 }, E.arms), sk: el("path", { fill: "none", stroke: "#9fb08e", "stroke-width": 5, "stroke-linecap": "round", "stroke-linejoin": "round", opacity: 0 }, E.arms), ph: r() * 6.28, h: r(), side: r() }));
        BAR_T.forEach(([kind, dx, dy, rot], i) => {
          const P = { kind, dx: dx + (r() - 0.5) * 8, dy: dy + (r() - 0.5) * 4, rot: rot + (r() - 0.5) * 6, r: Math.hypot(...BAR_SZ[kind]) / 2, h: r(), spin: (r() < 0.5 ? -1 : 1) * (200 + r() * 420), run: 40 + r() * 220, dx2: (r() - 0.5) * 90, lie: (r() - 0.5) * 20, lieH: 20 + r() * 10, stack: i > 4 ? 30 + r() * 30 : 0, del: 0 };
          P.del = [0.18, 0.32, 0.08, 0.42, 0.0, 0.05, 0.02, 0.55][i] + r() * 0.06; // the top and the near-edge pieces go first
          P.g = barPiece(E.G, kind, col); E.pcs.push(P);
        });
        E.dust = Array.from({ length: 22 }, (_, i) => ({ e: el("circle", { r: 1, fill: dg, opacity: 0 }, E.G), k: i / 16, ph: r(), dx: r() - 0.5 }));
        return E;
      },
      draw: (E, o, t, on, S) => {
        if (o.layer !== "back") adopt(E, o, S);
        o._z = o.z ?? o.y;
        E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const G = barGeo(o, S);
        E.pcs.forEach((P, i) => { const q = barPose(o, G, P, i, t); P.g.setAttribute("transform", `translate(${fx1(q.x)},${fx1(q.y)}) rotate(${fx1(q.rot)}) scale(${fx3(G.k)})`); });
        // the dead's arms through the gaps: from the flight side, reaching over the landing, clawing
        const H = o.hands, hOn = H && t >= (H.at ?? 0) && (H.until == null || t < H.until) && (o.topple == null || t < o.topple);
        E.armP.forEach((A, i) => {
          if (!hOn) { A.ink.setAttribute("opacity", 0); A.sk.setAttribute("opacity", 0); return; }
          const a = t - (H.at ?? 0), ext = smooth(clamp(a / 0.5 - i * 0.3, 0, 1)), k = G.k, y0 = o.y - (40 + 120 * ((i * 0.37 + A.h * 0.4) % 1)) * k;
          const x0 = o.x + G.dir * 30 * k, reach = (150 + 40 * A.side) * ext, w = Math.sin(t * 5 + A.ph) * 10, w2 = Math.sin(t * 7.3 + A.ph * 2) * 8;
          const el2 = [x0 - G.dir * reach * 0.55 * k, y0 + w * 0.3 * k], wr = [x0 - G.dir * reach * k, y0 + (w - 6) * k];
          const fing = [0, 1, 2].map((j) => { const an = (-30 + j * 30 + w2) * D2R; return `M${pa(wr)} l${fx1(-G.dir * Math.cos(an) * 14 * k)},${fx1(Math.sin(an) * 14 * k)}`; }).join(" ");
          const d = `M${fx1(x0)},${fx1(y0)} L${pa(el2)} L${pa(wr)} ${fing}`;
          A.ink.setAttribute("d", d); A.sk.setAttribute("d", d); A.ink.setAttribute("stroke-width", fx1(8 * k)); A.sk.setAttribute("stroke-width", fx1(4.4 * k)); A.ink.setAttribute("opacity", ext > 0 ? 1 : 0); A.sk.setAttribute("opacity", ext > 0 ? 1 : 0);
        });
        // dust: a cloud rolling down the flight behind the pieces and billowing up at the bottom
        E.dust.forEach((P) => {
          if (o.dust === false || o.topple == null || t < o.topple + 0.2) { P.e.setAttribute("opacity", 0); return; }
          const a = t - o.topple - 0.25 - P.k * 1.1; if (a < 0 || a > 3.2) { P.e.setAttribute("opacity", 0); return; }
          const u = clamp(a / 1.2, 0, 1), p = G.at(G.L * clamp(P.k * 1.15, 0, 1)), rr = (26 + 70 * Math.sqrt(a / 3.2)) * G.k * 1.8;
          P.e.setAttribute("cx", fx1(p[0] + P.dx * 90 * G.k)); P.e.setAttribute("cy", fx1(p[1] - rr * 0.35 - u * 40 * G.k)); P.e.setAttribute("r", fx1(rr)); P.e.setAttribute("opacity", fx3(0.5 * Math.min(1, a / 0.2) * (1 - a / 3.2)));
        });
      },
    };

    // ================================================================ 4. nvg_view — the night-vision POV over the whole picture
    // { type: "nvg_view", at? (the goggles come down: the view opens out of black with a green flare), until?, strength? (0..1, 1),
    //   ramp? (s, 0.22), tubes?: 2 (two overlapping tube circles) | 1, r? (tube radius px, 560), gap? (px between the tube centres,
    //   600), grain? (0..1, 0.55), bloom?: true (bright spots bloom: lamps, muzzle flashes), tint? (#7dff8a), flicker? (0.04),
    //   flip?: false (no flare at `at`) } — a filter on the camera (plate + figures + effects all turn green monochrome, brighter, a
    //   little contrast, a soft bloom) + a frame-fixed overlay: black round tube vignette with a soft edge and a faint bright rim,
    //   moving grain, a slow brightness flicker. Cut to it on the line ("the kitchen turns green"); `until` = the goggles go up.
    OBJ.nvg_view = {
      make: (g, o, id) => {
        const S = o._stage, host = S && S.cam && S.cam.parentNode, E = { S, id: uid("nv") };
        const svg = el("svg", { viewBox: "0 0 1920 1080", width: 1920, height: 1080 }, null);
        try { svg.setAttribute("style", "position:absolute;left:0;top:0;width:1920px;height:1080px;pointer-events:none;overflow:hidden"); (host || g).appendChild(svg); } catch (e) { g.appendChild(svg); }
        const defs = el("defs", {}, svg), R = o.r ?? 560, gp = o.gap ?? 600, two = (o.tubes ?? 2) === 2;
        E.cs = two ? [[960 - gp / 2, 540], [960 + gp / 2, 540]] : [[960, 540]]; E.R = two ? R : (o.r ?? 640);
        // vignette: black everywhere except the tube circles (blurred mask → a soft union edge)
        const mf = el("filter", { id: E.id + "mb", x: "-20%", y: "-20%", width: "140%", height: "140%" }, defs); el("feGaussianBlur", { stdDeviation: 26 }, mf);
        const mask = el("mask", { id: E.id + "m", maskUnits: "userSpaceOnUse", x: -50, y: -50, width: 2020, height: 1180 }, defs);
        el("rect", { x: -50, y: -50, width: 2020, height: 1180, fill: "#fff" }, mask);
        const mg = el("g", { filter: `url(#${E.id}mb)` }, mask);
        E.holes = E.cs.map(([cx, cy]) => el("circle", { cx, cy, r: E.R, fill: "#000" }, mg));
        E.vig = el("rect", { x: -50, y: -50, width: 2020, height: 1180, fill: "#020403", mask: `url(#${E.id}m)` }, svg);
        // the inner edge: a darker falloff toward the rim (a wider-blurred copy of the mask) + a faint bright rim along the union outline
        const mf2 = el("filter", { id: E.id + "mb2", x: "-20%", y: "-20%", width: "140%", height: "140%" }, defs); el("feGaussianBlur", { stdDeviation: 90 }, mf2);
        const mask2 = el("mask", { id: E.id + "m2", maskUnits: "userSpaceOnUse", x: -50, y: -50, width: 2020, height: 1180 }, defs);
        el("rect", { x: -50, y: -50, width: 2020, height: 1180, fill: "#fff" }, mask2);
        const mg2 = el("g", { filter: `url(#${E.id}mb2)` }, mask2);
        E.holes2 = E.cs.map(([cx, cy]) => el("circle", { cx, cy, r: E.R * 0.86, fill: "#000" }, mg2));
        E.fall = el("rect", { x: -50, y: -50, width: 2020, height: 1180, fill: "#000", opacity: 0.55, mask: `url(#${E.id}m2)` }, svg);
        E.rim = el("path", { fill: "none", stroke: o.tint || "#7dff8a", "stroke-width": 3, opacity: 0.16 }, svg);
        // grain: moving speckle (turbulence re-seeded every frame), green-white
        const gf = el("filter", { id: E.id + "gr", x: 0, y: 0, width: "100%", height: "100%" }, defs);
        E.turb = el("feTurbulence", { type: "fractalNoise", baseFrequency: 0.9, numOctaves: 1, seed: 1, result: "n" }, gf);
        el("feColorMatrix", { in: "n", type: "matrix", values: "0 0 0 0 0.75  0 0 0 0 1  0 0 0 0 0.78  0 0 0 2.6 -1.35" }, gf);
        E.grain = el("rect", { x: 0, y: 0, width: 1920, height: 1080, filter: `url(#${E.id}gr)`, opacity: 0 }, svg);
        E.flare = el("rect", { x: 0, y: 0, width: 1920, height: 1080, fill: "#d8ffdc", opacity: 0 }, svg);
        // bloom for the camera: highlights blurred and added back (used through CSS filter url())
        const bf = el("filter", { id: E.id + "bl", x: 0, y: 0, width: "100%", height: "100%", "color-interpolation-filters": "sRGB" }, defs);
        el("feColorMatrix", { in: "SourceGraphic", type: "matrix", values: "0.3 0.59 0.11 0 -0.55  0.3 0.59 0.11 0 -0.55  0.3 0.59 0.11 0 -0.55  0 0 0 1 0", result: "hi" }, bf);
        el("feGaussianBlur", { in: "hi", stdDeviation: 9, result: "bl" }, bf);
        el("feComposite", { in: "SourceGraphic", in2: "bl", operator: "arithmetic", k1: 0, k2: 1, k3: 1.4, k4: 0 }, bf);
        E.svg = svg; E.f0 = null;
        return E;
      },
      draw: (E, o, t, on, S) => {
        const cam = E.S && E.S.cam;
        if (E.f0 == null) { try { E.f0 = (cam && cam.style && cam.style.filter) || ""; } catch (e) { E.f0 = ""; } }
        const a = o.at ?? 0, ramp = o.ramp ?? 0.22, out = o.until != null ? clamp((o.until - t) / 0.18, 0, 1) : 1;
        const k = on ? (o.strength ?? 1) * smooth(clamp((t - a) / ramp, 0, 1)) * out : 0;
        const fl = 1 + (o.flicker ?? 0.04) * (Math.sin(t * 13.7) * 0.6 + Math.sin(t * 31.3) * 0.4);
        try {
          if (cam && cam.style) cam.style.filter = k > 0.001 ? `${E.f0} ${o.bloom === false ? "" : `url(#${E.id}bl)`} grayscale(${fx3(k)}) sepia(${fx3(k)}) hue-rotate(${fx1(62 * k)}deg) saturate(${fx3(1 + 3.4 * k)}) brightness(${fx3((1 + 0.32 * k) * (k > 0 ? fl : 1))}) contrast(${fx3(1 + 0.18 * k)})`.trim() : E.f0;
          E.svg.style.opacity = k > 0.001 ? "1" : "0";
        } catch (e) { /* validator DOM */ }
        E.svg.setAttribute("opacity", k > 0.001 ? 1 : 0);
        if (k <= 0.001) return;
        // the goggles come down: the tube circles open out of black (0.18 s) with a green-white flare
        const fa = t - a, open = o.flip === false ? 1 : smooth(clamp(fa / 0.18, 0, 1));
        const Rn = E.R * (0.15 + 0.85 * open);
        E.holes.forEach((h) => h.setAttribute("r", fx1(Rn))); E.holes2.forEach((h) => h.setAttribute("r", fx1(Rn * 0.86)));
        if (E.cs.length === 2) { // the union outline of the two tubes: the outer arcs only
          const [[x1, y1], [x2]] = E.cs, hx = (x2 - x1) / 2, hh = Rn > hx ? Math.sqrt(Rn * Rn - hx * hx) : 0, xm = (x1 + x2) / 2;
          E.rim.setAttribute("d", hh > 0 ? `M${fx1(xm)},${fx1(y1 - hh)} A${fx1(Rn)},${fx1(Rn)} 0 1,0 ${fx1(xm)},${fx1(y1 + hh)} A${fx1(Rn)},${fx1(Rn)} 0 1,0 ${fx1(xm)},${fx1(y1 - hh)} Z` : circ(x1, y1, Rn) + circ(x2, y1, Rn));
        } else E.rim.setAttribute("d", circ(E.cs[0][0], E.cs[0][1], Math.max(1, Rn - 4)));
        E.vig.setAttribute("opacity", fx3(Math.min(1, k * 1.1)));
        E.flare.setAttribute("opacity", o.flip === false ? 0 : fx3(0.55 * clamp(1 - (fa - 0.08) / 0.3, 0, 1) * (fa >= 0 ? 1 : 0)));
        E.turb.setAttribute("seed", String(1 + (Math.floor(t * 24) % 97)));
        E.grain.setAttribute("opacity", fx3(k * (o.grain ?? 0.55) * 0.55));
      },
    };

    // ================================================================ 5. tablet_ui + the "cams" app (a grid of night traffic cameras)
    // Apps registry shared with agent B (turret_ui): APPS[name] = { make(G, W, H, o, id) → E, draw(E, o, t, on, S) } — G is already
    // clipped to the W × H screen (origin top-left). Used by `tablet_ui { app }` and by `screen { app, quad }`.
    const APPS = OBJ.__tabApps || (Object.defineProperty(OBJ, "__tabApps", { value: {}, enumerable: false }), OBJ.__tabApps);
    const MONO = "IBM Plex Mono, Consolas, monospace", SANS = "Inter, 'Segoe UI', Arial, sans-serif";
    const UI = { bg: "#0a0f13", panel: "#121a20", edge: "#2a3640", text: "#d8e6ea", dim: "#7d8e96", green: "#59e08a", red: "#ff4a3a", amber: "#ffb43a" };
    const txt = (parent, s, a) => { const e = el("text", Object.assign({ "font-family": MONO, "font-weight": 700, fill: UI.text }, a), parent); e.textContent = s; return e; };
    const clockAt = (base, t) => { const m = /^(\d+):(\d+)(?::(\d+))?$/.exec(base || "02:40:00") || [0, 2, 40, 0]; let sec = (+m[1]) * 3600 + (+m[2]) * 60 + (+(m[3] || 0)) + Math.floor(t); const p = (v) => String(v).padStart(2, "0"); sec = ((sec % 86400) + 86400) % 86400; return `${p(Math.floor(sec / 3600))}:${p(Math.floor(sec / 60) % 60)}:${p(sec % 60)}`; };
    // ---- the camera feeds: each draws a little night CCTV scene into (0, 0, w, h) and returns a function (t) that animates it
    const CAMS = {
      ring_road(G, w, h, r) { // a jammed ring road seen from a gantry: cars stopped, doors open, people running between the lanes
        pth(G, `M0,0 L${w},0 L${w},${h} L0,${h} Z`, "#101820", 0);
        pth(G, `M0,${h * 0.22} L${w},${h * 0.22} L${w},${h * 0.3} L0,${h * 0.3} Z`, "#1a2530", 0);
        pth(G, `M${w * 0.42},${h * 0.22} L${w * 0.58},${h * 0.22} L${w * 1.05},${h} L${-w * 0.05},${h} Z`, "#2a3138", 0);
        let ln = ""; for (const u of [0.25, 0.5, 0.75]) for (let k = 0; k < 7; k++) { const v0 = 0.25 + k * 0.11, v1 = v0 + 0.05, x0 = lerp(0.42 + u * 0.16, -0.05 + u * 1.1, (v0 - 0.22) / 0.78), x1 = lerp(0.42 + u * 0.16, -0.05 + u * 1.1, (v1 - 0.22) / 0.78); ln += `M${fx1(x0 * w)},${fx1(v0 * h)} L${fx1(x1 * w)},${fx1(v1 * h)} `; }
        el("path", { d: ln, stroke: "#8a8f86", "stroke-width": Math.max(1, w * 0.006), opacity: 0.6 }, G);
        for (let i = 0; i < 6; i++) el("circle", { cx: w * (0.05 + i * 0.18), cy: h * 0.2, r: w * 0.008, fill: "#ffb347" }, G);
        const car = (lx, v, col) => { const sc = 0.35 + 0.75 * ((v - 0.22) / 0.78), x = lerp(0.42 + lx * 0.16, -0.05 + lx * 1.1, (v - 0.22) / 0.78) * w, y = v * h, cw = w * 0.085 * sc, ch = h * 0.07 * sc;
          pth(G, `M${fx1(x - cw / 2)},${fx1(y - ch)} L${fx1(x + cw / 2)},${fx1(y - ch)} L${fx1(x + cw / 2)},${fx1(y)} L${fx1(x - cw / 2)},${fx1(y)} Z`, col, Math.max(0.6, w * 0.002), { stroke: "#05080a" });
          el("path", { d: `M${fx1(x - cw / 2)},${fx1(y - ch * 0.75)} l${fx1(-cw * 0.28)},${fx1(-ch * 0.1)} l0,${fx1(ch * 0.55)} l${fx1(cw * 0.28)},${fx1(ch * 0.1)} Z`, fill: col, opacity: 0.85 }, G);
          el("circle", { cx: x - cw * 0.32, cy: y - ch * 0.2, r: Math.max(0.8, cw * 0.06), fill: "#ff3b2f" }, G); el("circle", { cx: x + cw * 0.32, cy: y - ch * 0.2, r: Math.max(0.8, cw * 0.06), fill: "#ff3b2f" }, G); };
        const cols = ["#8c949b", "#5c7fa8", "#c8c9c4", "#7a3a34", "#3e4a52", "#b9a46a"];
        for (let i = 0; i < 16; i++) car([0.125, 0.375, 0.625, 0.875][i % 4], 0.3 + Math.floor(i / 4) * 0.17 + r() * 0.04, cols[i % cols.length]);
        const people = Array.from({ length: 9 }, () => ({ e: el("g", {}, G), v: 0.35 + r() * 0.6, x0: r(), sp: (r() < 0.5 ? -1 : 1) * (0.05 + r() * 0.08), ph: r() }));
        people.forEach((P) => { const sc = 0.4 + 0.8 * P.v; el("circle", { cx: 0, cy: -h * 0.05 * sc, r: w * 0.007 * sc, fill: "#e8e2d0" }, P.e); el("path", { d: `M0,${fx1(-h * 0.045 * sc)} L0,0`, stroke: "#e8e2d0", "stroke-width": Math.max(0.8, w * 0.004 * sc) }, P.e); });
        return (t) => people.forEach((P) => { const x = ((P.x0 + P.sp * t) % 1 + 1) % 1; P.e.setAttribute("transform", `translate(${fx1(x * w)},${fx1(P.v * h + Math.abs(Math.sin(t * 9 + P.ph * 6)) * -h * 0.006)})`); });
      },
      hospital(G, w, h, r) { // a hospital forecourt: the lit entrance canopy, ambulances stopped in a heap, beacons still flashing
        pth(G, `M0,0 L${w},0 L${w},${h} L0,${h} Z`, "#0e151c", 0);
        pth(G, `M${w * 0.05},${h * 0.05} L${w * 0.95},${h * 0.05} L${w * 0.95},${h * 0.5} L${w * 0.05},${h * 0.5} Z`, "#26323b", 0);
        for (let i = 0; i < 10; i++) for (let j = 0; j < 3; j++) el("rect", { x: w * (0.08 + i * 0.087), y: h * (0.09 + j * 0.11), width: w * 0.05, height: h * 0.06, fill: r() < 0.55 ? "#d8c58a" : "#18222a", opacity: 0.9 }, G);
        pth(G, `M${w * 0.35},${h * 0.42} L${w * 0.65},${h * 0.42} L${w * 0.68},${h * 0.5} L${w * 0.32},${h * 0.5} Z`, "#e9eef0", 0);
        pth(G, `M0,${h * 0.5} L${w},${h * 0.5} L${w},${h} L0,${h} Z`, "#2b3036", 0);
        const amb = [[0.3, 0.72, -18], [0.42, 0.66, 12], [0.55, 0.78, -6], [0.66, 0.7, 28], [0.47, 0.86, 70]].map(([u, v, rot]) => {
          const g2 = el("g", { transform: `translate(${fx1(u * w)},${fx1(v * h)}) rotate(${rot})` }, G), aw = w * 0.13, ah = h * 0.1;
          pth(g2, `M${fx1(-aw / 2)},${fx1(-ah / 2)} L${fx1(aw / 2)},${fx1(-ah / 2)} L${fx1(aw / 2)},${fx1(ah / 2)} L${fx1(-aw / 2)},${fx1(ah / 2)} Z`, "#eef0ee", Math.max(0.6, w * 0.002), { stroke: "#05080a" });
          el("rect", { x: -aw / 2, y: -ah * 0.05, width: aw, height: ah * 0.16, fill: "#c8322a" }, g2);
          return [el("rect", { x: -aw * 0.3, y: -ah * 0.62, width: aw * 0.2, height: ah * 0.14, fill: "#2f5fb0" }, g2), el("rect", { x: aw * 0.1, y: -ah * 0.62, width: aw * 0.2, height: ah * 0.14, fill: "#2f5fb0" }, g2)];
        });
        const glow = el("ellipse", { cx: w * 0.48, cy: h * 0.72, rx: w * 0.3, ry: h * 0.2, fill: "#3a7bff", opacity: 0 }, G);
        return (t) => { amb.forEach((L, i) => L.forEach((e, k) => e.setAttribute("fill", Math.sin(t * 11 + i + k * Math.PI) > 0 ? "#8fd0ff" : "#2f5fb0"))); glow.setAttribute("opacity", fx3(0.04 + 0.05 * Math.max(0, Math.sin(t * 11)))); };
      },
      stadium(G, w, h, r) { // a stadium emptying onto the street, something chasing the crowd
        pth(G, `M0,0 L${w},0 L${w},${h} L0,${h} Z`, "#0d1319", 0);
        pth(G, `M${-w * 0.1},${h * 0.55} Q${w * 0.5},${-h * 0.15} ${w * 1.1},${h * 0.55} L${w * 1.1},${h * 0.62} L${-w * 0.1},${h * 0.62} Z`, "#2f3a44", 0);
        for (let i = 0; i < 4; i++) { const x = w * (0.12 + i * 0.25); el("path", { d: `M${fx1(x)},${fx1(h * 0.6)} L${fx1(x)},${fx1(h * 0.08)}`, stroke: "#5d646b", "stroke-width": w * 0.006 }, G); el("rect", { x: x - w * 0.03, y: h * 0.04, width: w * 0.06, height: h * 0.05, fill: "#fffbe6" }, G); el("circle", { cx: x, cy: h * 0.07, r: w * 0.07, fill: "#fff6d0", opacity: 0.18 }, G); }
        pth(G, `M0,${h * 0.62} L${w},${h * 0.62} L${w},${h} L0,${h} Z`, "#262c31", 0);
        el("path", { d: `M0,${h * 0.8} L${w},${h * 0.8}`, stroke: "#8a8f86", "stroke-width": w * 0.004, "stroke-dasharray": `${w * 0.04} ${w * 0.03}` }, G);
        const crowd = Array.from({ length: 46 }, (_, i) => ({ e: el("circle", { r: w * 0.007, fill: i % 9 === 0 ? "#9fb08e" : ["#e8e2d0", "#c8322a", "#5c7fa8", "#d9a12a"][i % 4] }, G), x0: r(), y: 0.64 + r() * 0.32, sp: 0.06 + r() * 0.06, chase: i % 9 === 0, ph: r() }));
        return (t) => crowd.forEach((C) => { const x = ((C.x0 + (C.chase ? 1.4 : 1) * C.sp * t) % 1.1) - 0.05; C.e.setAttribute("cx", fx1(x * w)); C.e.setAttribute("cy", fx1((C.y + Math.sin(t * 8 + C.ph * 6) * 0.004) * h)); });
      },
      ferry(G, w, h, r) { // the ferry terminal: a mob on the ramp, the boat already pulling away
        pth(G, `M0,0 L${w},0 L${w},${h} L0,${h} Z`, "#0b1520", 0);
        pth(G, `M0,${h * 0.35} L${w},${h * 0.35} L${w},${h} L0,${h} Z`, "#13283a", 0);
        let wv = ""; for (let i = 0; i < 14; i++) { const y = h * (0.4 + r() * 0.55), x = w * r(); wv += `M${fx1(x)},${fx1(y)} l${fx1(w * 0.06)},0 `; }
        el("path", { d: wv, stroke: "#3c6a8a", "stroke-width": w * 0.004, opacity: 0.7 }, G);
        pth(G, `M0,${h * 0.55} L${w * 0.42},${h * 0.62} L${w * 0.42},${h * 0.7} L0,${h * 0.78} Z`, "#4a5056", 0);
        pth(G, `M0,${h * 0.78} L${w * 0.42},${h * 0.7} L${w * 0.42},${h * 0.74} L0,${h} Z`, "#2b3036", 0);
        const mob = Array.from({ length: 34 }, (_, i) => ({ e: el("circle", { r: w * 0.007, fill: ["#e8e2d0", "#c8322a", "#5c7fa8", "#d9a12a", "#9fb08e"][i % 5] }, G), x: r() * 0.4, y: 0.6 + r() * 0.12, ph: r() }));
        const boat = el("g", {}, G);
        pth(boat, `M${-w * 0.16},${-h * 0.02} L${w * 0.16},${-h * 0.02} L${w * 0.13},${h * 0.06} L${-w * 0.14},${h * 0.06} Z`, "#e9eef0", Math.max(0.6, w * 0.002), { stroke: "#05080a" });
        pth(boat, `M${-w * 0.09},${-h * 0.09} L${w * 0.08},${-h * 0.09} L${w * 0.08},${-h * 0.02} L${-w * 0.09},${-h * 0.02} Z`, "#cfd6da", Math.max(0.6, w * 0.002), { stroke: "#05080a" });
        for (let i = 0; i < 6; i++) el("rect", { x: -w * 0.08 + i * w * 0.027, y: -h * 0.075, width: w * 0.016, height: h * 0.025, fill: "#ffd77a" }, boat);
        const wake = el("path", { fill: "none", stroke: "#cfe6f2", "stroke-width": w * 0.004, opacity: 0.7 }, G);
        return (t) => { const bx = w * (0.58 + 0.025 * t), by = h * (0.5 - 0.004 * t); boat.setAttribute("transform", `translate(${fx1(bx)},${fx1(by)}) scale(${fx3(1 - 0.02 * t)})`); wake.setAttribute("d", `M${fx1(bx - w * 0.15)},${fx1(by + h * 0.05)} L${fx1(w * 0.44)},${fx1(h * 0.66)} M${fx1(bx - w * 0.15)},${fx1(by + h * 0.06)} L${fx1(w * 0.46)},${fx1(h * 0.74)}`);
          mob.forEach((M) => { M.e.setAttribute("cx", fx1((M.x + Math.sin(t * 6 + M.ph * 6) * 0.006) * w)); M.e.setAttribute("cy", fx1((M.y + Math.cos(t * 7 + M.ph * 5) * 0.004) * h)); }); };
      },
      corridor(G, w, h, r) { // an office corridor high up: ceiling lights, doors, a guard going down, another lunging
        pth(G, `M0,0 L${w},0 L${w},${h} L0,${h} Z`, "#1a2128", 0);
        const vx = w * 0.5, vy = h * 0.42;
        pth(G, `M0,0 L${w},0 L${fx1(vx + w * 0.08)},${fx1(vy - h * 0.08)} L${fx1(vx - w * 0.08)},${fx1(vy - h * 0.08)} Z`, "#2a333b", 0);
        pth(G, `M0,${h} L${w},${h} L${fx1(vx + w * 0.08)},${fx1(vy + h * 0.1)} L${fx1(vx - w * 0.08)},${fx1(vy + h * 0.1)} Z`, "#3b3530", 0);
        pth(G, `M${fx1(vx - w * 0.08)},${fx1(vy - h * 0.08)} L${fx1(vx + w * 0.08)},${fx1(vy - h * 0.08)} L${fx1(vx + w * 0.08)},${fx1(vy + h * 0.1)} L${fx1(vx - w * 0.08)},${fx1(vy + h * 0.1)} Z`, "#0e1215", 0);
        for (let i = 0; i < 4; i++) { const u = 0.25 + i * 0.2; el("path", { d: `M${fx1(lerp(w * 0.3, vx - w * 0.03, u))},${fx1(lerp(h * 0.04, vy - h * 0.07, u))} L${fx1(lerp(w * 0.7, vx + w * 0.03, u))},${fx1(lerp(h * 0.04, vy - h * 0.07, u))}`, stroke: "#f2f6e8", "stroke-width": Math.max(1, h * 0.025 * (1 - u * 0.7)) }, G); }
        for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) { const u = 0.2 + i * 0.25, x0 = lerp(sd < 0 ? 0 : w, vx + sd * w * 0.08, u), y0 = lerp(h * 0.15, vy - h * 0.05, u), y1 = lerp(h * 0.95, vy + h * 0.09, u); el("path", { d: `M${fx1(x0)},${fx1(y0)} L${fx1(x0)},${fx1(y1)}`, stroke: "#6b4a33", "stroke-width": Math.max(1, w * 0.02 * (1 - u)) }, G); }
        const guard = el("g", {}, G), lunge = el("g", {}, G), fig = (g2, col, sc) => { el("circle", { cx: 0, cy: -h * 0.3 * sc, r: h * 0.045 * sc, fill: col }, g2); el("path", { d: `M0,${fx1(-h * 0.26 * sc)} L0,${fx1(-h * 0.1 * sc)} M0,${fx1(-h * 0.1 * sc)} L${fx1(-w * 0.02 * sc)},0 M0,${fx1(-h * 0.1 * sc)} L${fx1(w * 0.02 * sc)},0 M0,${fx1(-h * 0.22 * sc)} L${fx1(w * 0.04 * sc)},${fx1(-h * 0.16 * sc)}`, stroke: col, "stroke-width": Math.max(1, w * 0.008 * sc), "stroke-linecap": "round" }, g2); };
        fig(guard, "#c9cdd1", 1.2); fig(lunge, "#9fb08e", 1.15);
        return (t) => { const fall = clamp((t - 0.6) / 0.9, 0, 1); guard.setAttribute("transform", `translate(${fx1(w * 0.42)},${fx1(h * 0.86)}) rotate(${fx1(-80 * fall * fall)})`); lunge.setAttribute("transform", `translate(${fx1(w * (0.62 - 0.08 * clamp(t / 0.8, 0, 1)))},${fx1(h * 0.86)}) rotate(${fx1(-14 * clamp(t / 0.8, 0, 1))})`); };
      },
      towers(G, w, h, r) { // the two towers at night, the glass skybridge, a helicopter light crossing
        pth(G, `M0,0 L${w},0 L${w},${h} L0,${h} Z`, "#0b1118", 0);
        pth(G, `M${w * 0.22},${h * 0.04} L${w * 0.4},${h * 0.04} L${w * 0.4},${h} L${w * 0.22},${h} Z`, "#1d2a35", 0);
        pth(G, `M${w * 0.6},${h * 0.26} L${w * 0.76},${h * 0.26} L${w * 0.76},${h} L${w * 0.6},${h} Z`, "#1a2530", 0);
        pth(G, `M${w * 0.4},${h * 0.36} L${w * 0.6},${h * 0.36} L${w * 0.6},${h * 0.41} L${w * 0.4},${h * 0.41} Z`, "#5d8aa3", 0);
        for (let i = 0; i < 40; i++) { const tw = r() < 0.6, x = tw ? w * (0.23 + r() * 0.15) : w * (0.61 + r() * 0.13), y = tw ? h * (0.06 + r() * 0.9) : h * (0.28 + r() * 0.7); el("rect", { x, y, width: w * 0.012, height: h * 0.012, fill: r() < 0.5 ? "#d8c58a" : "#7aa6c2", opacity: 0.85 }, G); }
        const heli = el("circle", { r: w * 0.007, fill: "#ff3b2f" }, G);
        return (t) => { heli.setAttribute("cx", fx1(w * (0.9 - 0.06 * t))); heli.setAttribute("cy", fx1(h * (0.12 + 0.01 * Math.sin(t)))); heli.setAttribute("opacity", (t * 1.2) % 1 < 0.2 ? 1 : 0.35); };
      },
      static(G, w, h, r) { pth(G, `M0,0 L${w},0 L${w},${h} L0,${h} Z`, "#1a1d20", 0); const L = Array.from({ length: 12 }, () => el("rect", { x: 0, width: w, fill: "#c9cdd1", opacity: 0.2 }, G)); return (t) => L.forEach((e, i) => { const y = ((Math.sin(t * 37 + i * 7.3) + 1) / 2) * h; e.setAttribute("y", fx1(y)); e.setAttribute("height", fx1(h * 0.01 * (1 + (i % 3)))); }); },
    };
    APPS.cams = {
      make(G, W, H, o, id) {
        const E = { cells: [] }, r = rng(hash("cams" + (o.seed ?? 3))), fs = W / 1000;
        el("rect", { x: 0, y: 0, width: W, height: H, fill: UI.bg }, G);
        const bar = H * 0.075;
        el("rect", { x: 0, y: 0, width: W, height: bar, fill: UI.panel }, G);
        el("path", { d: `M0,${bar} L${W},${bar}`, stroke: UI.edge, "stroke-width": 2 * fs }, G);
        txt(G, o.title || "PORT MERROW · TRAFFIC CAMERAS", { x: 16 * fs, y: bar * 0.68, "font-size": 20 * fs, fill: UI.text, "letter-spacing": 1 });
        E.live = el("circle", { cx: W - 250 * fs, cy: bar * 0.5, r: 7 * fs, fill: UI.red }, G);
        txt(G, "LIVE", { x: W - 236 * fs, y: bar * 0.68, "font-size": 18 * fs, fill: UI.red });
        E.clock = txt(G, clockAt(o.clock, 0), { x: W - 16 * fs, y: bar * 0.68, "font-size": 20 * fs, fill: UI.text, "text-anchor": "end" });
        const feeds = (o.feeds || ["ring_road", "hospital", "stadium", "ferry", "corridor", "towers"]).map((f, i) => (typeof f === "string" ? { kind: f } : f));
        const n = feeds.length, cols = n <= 1 ? 1 : n <= 4 ? 2 : 3, rows = Math.ceil(n / cols), gap = 8 * fs, gx0 = gap, gy0 = bar + gap, cw = (W - gap * (cols + 1)) / cols, ch = (H - bar - gap * (rows + 1)) / rows;
        E.area = [gx0, gy0, W - gap * 2, H - bar - gap * 2];
        const LBL = { ring_road: "RING ROAD · J4", hospital: "ST ALBAN GENERAL", stadium: "HARBOUR STADIUM", ferry: "FERRY TERMINAL", corridor: "SPIRE · FLOOR 58", towers: "HALVARD TOWERS", static: "CAM" };
        feeds.forEach((F, i) => {
          const cx = gx0 + (i % cols) * (cw + gap), cy = gy0 + Math.floor(i / cols) * (ch + gap), cid = `${id}c${i}`;
          const C = { F, i, x: cx, y: cy, w: cw, h: ch, g: el("g", {}, G) };
          const cp = el("clipPath", { id: cid }, el("defs", {}, C.g)); el("rect", { x: 0, y: 0, width: cw, height: ch }, cp);
          C.in = el("g", { "clip-path": `url(#${cid})` }, C.g);
          C.anim = (CAMS[F.kind] || CAMS.static)(el("g", {}, C.in), cw, ch, rng(hash(cid + F.kind)));
          el("rect", { x: 0, y: 0, width: cw, height: ch, fill: "#7aa6a0", opacity: 0.08 }, C.in); // the CCTV green-grey cast
          let sl = ""; for (let y = 0; y < ch; y += 4 * fs) sl += `M0,${fx1(y)} L${fx1(cw)},${fx1(y)} `; el("path", { d: sl, stroke: "#000", "stroke-width": 1.2 * fs, opacity: 0.14 }, C.in);
          C.noise = el("g", { opacity: 0 }, C.in); C.nl = Array.from({ length: 14 }, () => el("rect", { x: 0, width: cw, fill: "#d8dde0" }, C.noise));
          C.black = el("g", { opacity: 0 }, C.in); el("rect", { x: 0, y: 0, width: cw, height: ch, fill: "#000" }, C.black);
          txt(C.black, "NO SIGNAL", { x: cw / 2, y: ch / 2 + 10 * fs, "font-size": 26 * fs * Math.min(1, cw / 320), fill: "#9aa3aa", "text-anchor": "middle", "letter-spacing": 3 });
          C.rec = el("circle", { cx: 16 * fs, cy: 16 * fs, r: 6 * fs, fill: UI.red }, C.in);
          txt(C.in, "REC", { x: 27 * fs, y: 22 * fs, "font-size": 14 * fs, fill: UI.text });
          C.ts = txt(C.in, clockAt(o.clock, 0), { x: cw - 10 * fs, y: 22 * fs, "font-size": 14 * fs, fill: UI.text, "text-anchor": "end" });
          txt(C.in, `CAM ${String(F.cam ?? i + 1).padStart(2, "0")} · ${F.label || LBL[F.kind] || "CAM"}`, { x: 10 * fs, y: ch - 10 * fs, "font-size": 14 * fs, fill: UI.text });
          el("rect", { x: 0, y: 0, width: cw, height: ch, fill: "none", stroke: UI.edge, "stroke-width": 2 * fs }, C.g);
          E.cells.push(C);
        });
        return E;
      },
      draw(E, o, t, on) {
        E.clock.textContent = clockAt(o.clock, t); E.live.setAttribute("opacity", (t * 1.1) % 1 < 0.6 ? 1 : 0.3);
        // focus: one feed grows to fill the grid (0.35 s), the others fade
        const fk = Array.isArray(o.focus) ? o.focus.filter(([a]) => t >= a).pop() : o.focus != null ? [0, o.focus] : null, fi = fk ? fk[1] : null, fu = fk && fk[1] != null ? smooth(clamp((t - fk[0]) / 0.35, 0, 1)) : 0;
        const blackT = new Map((o.black || []).map(([i, bt]) => [i, bt]));
        E.cells.forEach((C) => {
          const isF = C.i === fi, [ax, ay, aw, ah] = E.area;
          if (isF) { const sx = lerp(1, aw / C.w, fu), sy = lerp(1, ah / C.h, fu), x = lerp(C.x, ax, fu), y = lerp(C.y, ay, fu); C.g.setAttribute("transform", `translate(${fx1(x)},${fx1(y)}) scale(${fx3(sx)},${fx3(sy)})`); C.g.setAttribute("opacity", 1); C.g.parentNode && C.g.parentNode.appendChild(C.g); }
          else { C.g.setAttribute("transform", `translate(${fx1(C.x)},${fx1(C.y)})`); C.g.setAttribute("opacity", fx3(1 - fu)); }
          const bt = blackT.get(C.i), a = bt != null ? t - bt : -1, gone = a >= 0.28;
          if (!gone) C.anim(t);
          C.noise.setAttribute("opacity", a >= 0 && a < 0.28 ? 0.85 : 0);
          if (a >= 0 && a < 0.28) C.nl.forEach((e, k) => { const y = ((Math.sin(t * 53 + k * 9.1) + 1) / 2) * C.h; e.setAttribute("y", fx1(y)); e.setAttribute("height", fx1(C.h * 0.012 * (1 + (k % 4)))); e.setAttribute("opacity", fx3(0.3 + 0.5 * ((k * 0.37) % 1))); });
          C.black.setAttribute("opacity", gone ? 1 : 0);
          C.rec.setAttribute("opacity", gone ? 0 : (t * 1.3 + C.i * 0.2) % 1 < 0.55 ? 1 : 0.15);
          C.ts.textContent = clockAt(o.clock, t);
        });
      },
    };
    // ---- H2-E032 engine pass 2 (2026-11-09): REAL SCENES in the camera tiles + the full-frame `cctv` overlay (owner: "the monitor
    // pictures are very sketchy, just dots — build the BIG scenes first, then bring them back into the monitor"). Guide:
    // guide/set-pieces.md "Real scenes in the feeds". A feed `{ label, scene: { plate, cam, actors, crowd, objects, tint, … } }` is a
    // normal stage description: mounted by the same engine (mountShot) inside the tile and drawn every frame (renderShot) at the tablet
    // shot's time (+ `offset`, `loop`), "cover"-fitted to the tile (`align` 0..1 = where the crop sits across), under a CCTV look
    // (desaturated grade, grey-green cast, scanlines, moving grain, vignette, a slow interference band, REC, timestamp, label).
    // `{ label, shot: "<shot id>" }` = the SAME scene as a full shot of the episode: the build tools (pipeline/h2/feeds.mjs, called by
    // merge / preview / build) copy that shot's stage into `scene` (+ its `dur`); one left unresolved shows static. Crowds in a tile are
    // capped at `crowdMax` (14) members. A grid without scene feeds is the old app (cams1) — old feeds draw exactly as before.
    {
      const cams1 = APPS.cams;
      const sceneFeed = (f) => !!(f && typeof f === "object" && (f.scene || f.shot));
      const fx5 = (v) => (Math.round(v * 100000) / 100000).toString();
      const pad2 = (v) => String(v).padStart(2, "0");
      // the CCTV look over a w × h picture (origin top-left), shared by the scene tiles and the full-frame `cctv` object.
      // o: { tint (true | colour | false), tintAlpha, scan, noise, noiseN, vignette, rec, border } · layout(w, h) · draw(t, st)
      function cctvLayer(G, w0, h0, fs, o, id, label) {
        const L = { w: -1, h: -1 }, defs = el("defs", {}, G);
        const vg = el("radialGradient", { id: id + "vg", cx: "50%", cy: "50%", r: "71%" }, defs);
        for (const [of, a] of [[0.5, 0], [0.82, 0.3], [1, 0.66]]) el("stop", { offset: of, "stop-color": "#000", "stop-opacity": a }, vg);
        L.tint = o.tint === false ? null : el("rect", { x: 0, y: 0, fill: typeof o.tint === "string" ? o.tint : "#7aa6a0", opacity: o.tintAlpha ?? 0.13 }, G);
        L.scan = o.scan === false ? null : el("path", { stroke: "#000", "stroke-width": fx1(1.2 * fs), opacity: 0.16 }, G);
        L.band = el("rect", { x: 0, fill: "#eef4ee", opacity: 0.05 }, G);
        L.noise = o.noise === false ? null : el("g", {}, G);
        L.dots = L.noise ? Array.from({ length: o.noiseN ?? 60 }, (_, k) => el("rect", { fill: k % 3 ? "#e9eee9" : "#000" }, L.noise)) : [];
        L.vig = o.vignette === false ? null : el("rect", { x: 0, y: 0, fill: `url(#${id}vg)` }, G);
        L.burstG = el("g", { opacity: 0 }, G); L.burst = Array.from({ length: 14 }, () => el("rect", { x: 0, fill: "#d8dde0" }, L.burstG));
        L.black = el("g", { opacity: 0 }, G); L.blackR = el("rect", { x: 0, y: 0, fill: "#000" }, L.black);
        L.noSig = txt(L.black, "NO SIGNAL", { "font-size": fx1(26 * fs), fill: "#9aa3aa", "text-anchor": "middle", "letter-spacing": 3 });
        L.rec = o.rec === false ? null : el("circle", { cx: fx1(16 * fs), cy: fx1(16 * fs), r: fx1(6 * fs), fill: UI.red }, G);
        if (L.rec) txt(G, "REC", { x: fx1(27 * fs), y: fx1(22 * fs), "font-size": fx1(14 * fs), fill: UI.text });
        L.ts = txt(G, "", { y: fx1(22 * fs), "font-size": fx1(14 * fs), fill: UI.text, "text-anchor": "end" });
        L.lab = txt(G, label, { x: fx1(10 * fs), "font-size": fx1(14 * fs), fill: UI.text });
        L.border = o.border === false ? null : el("rect", { x: 0, y: 0, fill: "none", stroke: UI.edge, "stroke-width": fx1(2 * fs) }, G);
        L.layout = (w, h) => {
          if (Math.abs(w - L.w) < 0.05 && Math.abs(h - L.h) < 0.05) return;
          L.w = w; L.h = h;
          for (const r of [L.tint, L.vig, L.blackR, L.border]) if (r) { r.setAttribute("width", fx1(w)); r.setAttribute("height", fx1(h)); }
          if (L.scan) { let d = ""; for (let y = 0; y < h; y += 4 * fs) d += `M0,${fx1(y)} L${fx1(w)},${fx1(y)} `; L.scan.setAttribute("d", d); }
          L.band.setAttribute("width", fx1(w)); L.burst.forEach((e) => e.setAttribute("width", fx1(w)));
          L.noSig.setAttribute("x", fx1(w / 2)); L.noSig.setAttribute("y", fx1(h / 2 + 10 * fs)); L.noSig.setAttribute("font-size", fx1(26 * fs * Math.min(1, w / (320 * fs))));
          L.ts.setAttribute("x", fx1(w - 10 * fs)); L.lab.setAttribute("y", fx1(h - 10 * fs));
        };
        // st: { gone (cut to black), burst (s into the glitch, < 0 = none), clock (text), k (blink / band phase) }
        L.draw = (t, st) => {
          const w = L.w, h = L.h, n = Math.floor(t * 12), r = rng(hash(id + ":" + n));
          L.dots.forEach((e) => { const s = (0.7 + 1.7 * r()) * fs; e.setAttribute("x", fx1(r() * w)); e.setAttribute("y", fx1(r() * h)); e.setAttribute("width", fx1(s)); e.setAttribute("height", fx1(s * 0.6)); e.setAttribute("opacity", fx3(0.07 + 0.2 * r())); });
          const bu = (((t * 0.11 + (st.k || 0)) % 1.25) - 0.12) * h; L.band.setAttribute("y", fx1(bu)); L.band.setAttribute("height", fx1(h * 0.05));
          const b = st.burst ?? -1; L.burstG.setAttribute("opacity", b >= 0 ? 0.85 : 0);
          if (b >= 0) L.burst.forEach((e, k) => { e.setAttribute("y", fx1(((Math.sin(t * 53 + k * 9.1) + 1) / 2) * h)); e.setAttribute("height", fx1(h * 0.012 * (1 + (k % 4)))); e.setAttribute("opacity", fx3(0.3 + 0.5 * ((k * 0.37) % 1))); });
          L.black.setAttribute("opacity", st.gone ? 1 : 0);
          if (L.rec) L.rec.setAttribute("opacity", st.gone ? 0 : (t * 1.3 + (st.k || 0)) % 1 < 0.55 ? 1 : 0.15);
          L.ts.textContent = st.clock || "";
        };
        L.layout(w0, h0);
        return L;
      }
      // a stage description mounted inside a tile: the plate (an svg <image>; its painted margin when measured), the camera group,
      // the tint, the figures layer, a screen-fixed layer. The engine's globals (CUR, STAGE_GROUNDS) are restored after every call.
      function nestMount(parent, F, id, dur0) {
        const st0 = F.scene, cap = F.crowdMax ?? 14;
        const st = { ...st0, crowd: (st0.crowd || []).map((c) => (c && (c.n || 0) > cap ? { ...c, n: cap, ...(Array.isArray(c.who) ? { who: c.who.slice(0, cap) } : {}) } : c)) };
        const pm = (data().plates || {})[st.plate] || {}, m = pm.ext, e = (Array.isArray(m) ? m : m > 0 ? [m, m, m, m] : [0, 0, 0, 0]).map((v) => Math.max(0, +v || 0));
        const url = data().plateUrl || "assets/img/h2/{id}.jpg", ext = Math.max(...e) > 0 && F.ext !== false;
        const N = { F, dur: Math.max(0.5, F.dur ?? st0.dur ?? dur0) };
        N.root = el("g", {}, parent); N.camG = el("g", {}, N.root);
        N.img = el("image", ext ? { href: url.replace("{id}", st.plate + "__ext"), x: fx1(-7.5 - 1935 * e[0]), y: fx1(-1080 * e[1]), width: fx1(1935 * (1 + e[0] + e[2])), height: fx1(1080 * (1 + e[1] + e[3])), preserveAspectRatio: "none" }
          : { href: url.replace("{id}", st.plate), x: -7.5, y: 0, width: 1935, height: 1080, preserveAspectRatio: "none" }, N.camG);
        N.tintR = el("rect", { x: -1920, y: -1080, width: 5760, height: 3240, fill: "#06142a", opacity: 0 }, N.camG);
        N.svg = el("g", { class: "h2svg" }, N.camG);
        N.screen = el("g", {}, N.root);
        N.tintEl = { style: {} };
        N.cam = { style: {}, parentNode: N.screen, querySelector: (s) => (s === ".h2plate" ? N.img : N.camG.querySelector(s)), appendChild: (c) => N.camG.appendChild(c) };
        const root = { querySelector: (s) => (s === ".h2cam" ? N.cam : s === ".h2svg" ? N.svg : s === ".h2tint" ? N.tintEl : null), querySelectorAll: () => [] };
        const pc = CUR, pg = STAGE_GROUNDS;
        try { N.S = mountShot(root, { id, stage: st }, N.dur); } finally { CUR = pc; STAGE_GROUNDS = pg; }
        N.S.dur = N.dur;
        return N;
      }
      function nestRender(N, t, w, h) {
        const F = N.F; let tl = t + (F.offset || 0);
        tl = F.loop ? ((tl % N.dur) + N.dur) % N.dur : clamp(tl, 0, N.dur - 0.001);
        const pc = CUR, pg = STAGE_GROUNDS;
        try { renderShot(N.S, tl, tl); } finally { CUR = pc; STAGE_GROUNDS = pg; }
        N.camG.setAttribute("transform", String(N.cam.style.transform || "").replace(/px/g, "").replace(/deg/g, ""));
        if (N.tintEl.style.background) { N.tintR.setAttribute("fill", N.tintEl.style.background); N.tintR.setAttribute("opacity", String(N.tintEl.style.opacity ?? 0.35)); }
        const k = Math.max(w / 1920, h / 1080), ox = (w - 1920 * k) * clamp(F.align ?? 0.5, 0, 1), oy = (h - 1080 * k) / 2;
        N.root.setAttribute("transform", `translate(${fx1(ox)},${fx1(oy)}) scale(${fx5(k)})`);
      }
      const LBL = { ring_road: "RING ROAD · J4", hospital: "ST ALBAN GENERAL", stadium: "HARBOUR STADIUM", ferry: "FERRY TERMINAL", corridor: "SPIRE · FLOOR 58", towers: "HALVARD TOWERS", static: "CAM" };
      APPS.cams = {
        make(G, W, H, o, id) {
          if (!(o.feeds || []).some(sceneFeed)) return cams1.make(G, W, H, o, id); // the old grid, untouched
          const E = { cells: [], v2: true }, fs = W / 1000, dur0 = (o._stage && o._stage.shotDur) || 4;
          el("rect", { x: 0, y: 0, width: W, height: H, fill: UI.bg }, G);
          const bar = H * 0.075;
          el("rect", { x: 0, y: 0, width: W, height: bar, fill: UI.panel }, G);
          el("path", { d: `M0,${bar} L${W},${bar}`, stroke: UI.edge, "stroke-width": 2 * fs }, G);
          txt(G, o.title || "PORT MERROW · TRAFFIC CAMERAS", { x: 16 * fs, y: bar * 0.68, "font-size": 20 * fs, fill: UI.text, "letter-spacing": 1 });
          E.live = el("circle", { cx: W - 250 * fs, cy: bar * 0.5, r: 7 * fs, fill: UI.red }, G);
          txt(G, "LIVE", { x: W - 236 * fs, y: bar * 0.68, "font-size": 18 * fs, fill: UI.red });
          E.clock = txt(G, clockAt(o.clock, 0), { x: W - 16 * fs, y: bar * 0.68, "font-size": 20 * fs, fill: UI.text, "text-anchor": "end" });
          const feeds = o.feeds.map((f) => (typeof f === "string" ? { kind: f } : f));
          const n = feeds.length, cols = o.cols || (n <= 1 ? 1 : n <= 4 ? 2 : 3), rows = Math.ceil(n / cols), gap = 8 * fs, gx0 = gap, gy0 = bar + gap, cw = (W - gap * (cols + 1)) / cols, ch = (H - bar - gap * (rows + 1)) / rows;
          E.area = [gx0, gy0, W - gap * 2, H - bar - gap * 2];
          feeds.forEach((F, i) => {
            const cx = gx0 + (i % cols) * (cw + gap), cy = gy0 + Math.floor(i / cols) * (ch + gap), cid = `${id}c${i}`;
            const C = { F, i, x: cx, y: cy, w: cw, h: ch, g: el("g", { transform: `translate(${fx1(cx)},${fx1(cy)})` }, G), scene: sceneFeed(F) };
            const defs = el("defs", {}, C.g), cp = el("clipPath", { id: cid }, defs); C.clipR = el("rect", { x: 0, y: 0, width: fx1(cw), height: fx1(ch) }, cp);
            C.in = el("g", { "clip-path": `url(#${cid})` }, C.g);
            el("rect", { x: 0, y: 0, width: 4000, height: 4000, fill: "#0b0f12" }, C.in);
            const lab = `CAM ${pad2(F.cam ?? i + 1)} · ${F.label || LBL[F.kind] || "CAM"}`;
            if (C.scene && F.scene && F.scene.plate) {
              const fl = el("filter", { id: cid + "f", x: 0, y: 0, width: 1, height: 1, "color-interpolation-filters": "sRGB" }, defs);
              el("feColorMatrix", { type: "saturate", values: String(F.sat ?? 0.32) }, fl);
              C.N = nestMount(el("g", F.grade === false ? {} : { filter: `url(#${cid}f)` }, C.in), F, `${id}f${i}`.replace(/[^a-zA-Z0-9_-]/g, ""), dur0);
            } else C.anim = (CAMS[F.kind] || CAMS.static)(el("g", {}, C.in), cw, ch, rng(hash(cid + (F.kind || "static")))); // a pictogram feed, or a `shot` the build did not resolve (static)
            C.L = cctvLayer(C.in, cw, ch, fs, C.scene ? F : { ...F, noise: false, vignette: false, tintAlpha: 0.08 }, cid, lab);
            if (C.L.border) C.g.appendChild(C.L.border); // the frame line sits outside the clip
            E.cells.push(C);
          });
          return E;
        },
        draw(E, o, t, on, S) {
          if (!E.v2) return cams1.draw(E, o, t, on, S);
          E.clock.textContent = clockAt(o.clock, t); E.live.setAttribute("opacity", (t * 1.1) % 1 < 0.6 ? 1 : 0.3);
          const fk = Array.isArray(o.focus) ? o.focus.filter(([a]) => t >= a).pop() : o.focus != null ? [0, o.focus] : null, fi = fk ? fk[1] : null, fu = fk && fk[1] != null ? smooth(clamp((t - fk[0]) / 0.35, 0, 1)) : 0;
          const blackT = new Map((o.black || []).map(([i, bt]) => [i, bt])), [ax, ay, aw, ah] = E.area;
          E.cells.forEach((C) => {
            // focus: the tile is re-laid out at its new size (the scene re-fitted, the text kept its size) — never stretched
            const isF = C.i === fi, x = isF ? lerp(C.x, ax, fu) : C.x, y = isF ? lerp(C.y, ay, fu) : C.y, w = isF ? lerp(C.w, aw, fu) : C.w, h = isF ? lerp(C.h, ah, fu) : C.h;
            const op = isF ? 1 : 1 - fu;
            C.g.setAttribute("transform", `translate(${fx1(x)},${fx1(y)})`); C.g.setAttribute("opacity", fx3(op));
            if (isF && C.g.parentNode) C.g.parentNode.appendChild(C.g);
            C.clipR.setAttribute("width", fx1(w)); C.clipR.setAttribute("height", fx1(h));
            const bt = blackT.get(C.i), a = bt != null ? t - bt : -1, gone = a >= 0.28;
            if (!gone && op > 0.004) { if (C.N) nestRender(C.N, t, w, h); else if (C.anim) C.anim(t); } // a tile out of sight is not drawn
            C.L.layout(w, h);
            C.L.draw(t, { gone, burst: a >= 0 && a < 0.28 ? a : -1, clock: clockAt(o.clock, t), k: C.i * 0.2 });
          });
        },
      };
      // ---- cctv: the full-frame CCTV overlay for a BIG scene shown as the traffic camera (each [WIDE] camera line = one full stage
      // shot of that place + this object). { type: "cctv", at, until, label ("RING ROAD · J4"), cam (1 → "CAM 01"), clock ("02:40:00",
      // ticks with the shot), date? (text before the clock), rec (true), tint (true | colour | false), tintAlpha (0.13), scan, noise,
      // vignette (true), sat (0.35: the picture desaturated through the camera layer's CSS filter; grade: false keeps the colour),
      // size (1.15 × the tile text) } — fixed over the camera (does not move with it), drawn above the shot.
      OBJ.cctv = {
        make: (g, o, id) => {
          const S = o._stage, E = { id: uid("cc") };
          const svg = el("svg", { viewBox: "0 0 1920 1080", width: 1920, height: 1080 }, null);
          try { svg.setAttribute("style", "position:absolute;left:0;top:0;width:1920px;height:1080px;pointer-events:none;overflow:hidden"); ((S && S.cam && S.cam.parentNode) || g).appendChild(svg); } catch (e) { g.appendChild(svg); }
          E.svg = svg; E.G = el("g", { opacity: 0 }, svg);
          E.L = cctvLayer(E.G, 1920, 1080, 1.92 * (o.size ?? 1.15), { ...o, border: false }, E.id, `CAM ${pad2(o.cam ?? 1)} · ${o.label || "TRAFFIC"}`);
          E.cam = S && S.cam; E.f0 = (E.cam && E.cam.style && E.cam.style.filter) || "";
          return E;
        },
        draw: (E, o, t, on) => {
          E.G.setAttribute("opacity", on ? 1 : 0); try { E.svg.style.opacity = on ? "1" : "0"; } catch (e) { /* validator */ }
          if (E.cam && E.cam.style && o.grade !== false) E.cam.style.filter = on ? `${E.f0 ? E.f0 + " " : ""}saturate(${o.sat ?? 0.35}) contrast(1.08) brightness(1.05)` : E.f0;
          if (!on) return;
          E.L.draw(t, { gone: false, burst: -1, clock: `${o.date ? o.date + " " : ""}${clockAt(o.clock, t)}` });
        },
      };
    }
    // ---- H2-E032 engine pass 2 END
    // ---- tablet_ui: a rugged landscape tablet held up to the camera (stage space) or the screen full-frame (`full: true`)
    // { type: "tablet_ui", app ("cams" | "turret_ui" | any registered app), x, y (centre), w? (px, 900), rot? (deg), at, until,
    //   full?: true (the app fills the frame, fixed over the camera: an insert), follow?: { actor, hand? (1), dx?, dy?, w? (figure units,
    //   60) } (rides on the actor's hand), sway? (px, hand-held drift), glow?, front?: false (drawn among the actors instead of on top),
    //   + the app's own fields (cams: feeds, clock, title, black, focus) }
    const TAB_AR = 0.625;
    OBJ.tablet_ui = {
      make: (g, o, id) => {
        const S = o._stage, E = { id: uid("tb") };
        let host = g;
        if (o.full) { const svg = el("svg", { viewBox: "0 0 1920 1080", width: 1920, height: 1080 }, null); try { svg.setAttribute("style", "position:absolute;left:0;top:0;width:1920px;height:1080px;pointer-events:none;overflow:hidden"); ((S && S.cam && S.cam.parentNode) || g).appendChild(svg); } catch (e) { g.appendChild(svg); } host = svg; E.svg = svg; }
        else toFront(g, o);
        const W = 1000, H = W * (o.full ? 0.5625 : TAB_AR);
        E.G = el("g", { opacity: 0 }, host);
        const D = el("g", {}, E.G); E.D = D;
        if (!o.full) {
          el("rect", { x: -W / 2 - 46, y: -H / 2 - 40, width: W + 92, height: H + 80, rx: 46, fill: "#000", opacity: 0.3, transform: "translate(14,18)" }, D);
          el("rect", { x: -W / 2 - 46, y: -H / 2 - 40, width: W + 92, height: H + 80, rx: 46, fill: "#1b1e21", stroke: INK, "stroke-width": 8 }, D);
          for (const [cx, cy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) el("path", { d: `M${cx * (W / 2 + 46)},${cy * (H / 2 - 30)} L${cx * (W / 2 + 46)},${cy * (H / 2 + 40) - cy * 46} Q${cx * (W / 2 + 46)},${cy * (H / 2 + 40)} ${cx * (W / 2)},${cy * (H / 2 + 40)} L${cx * (W / 2 - 60)},${cy * (H / 2 + 40)}`, fill: "none", stroke: "#3a3f44", "stroke-width": 22, "stroke-linecap": "round" }, D);
          el("rect", { x: -W / 2 - 8, y: -H / 2 - 8, width: W + 16, height: H + 16, rx: 8, fill: "#050607" }, D);
          el("circle", { cx: W / 2 + 26, cy: 0, r: 7, fill: "#2b2f33" }, D);
        }
        const cid = E.id + "s", cp = el("clipPath", { id: cid }, el("defs", {}, D)); el("rect", { x: 0, y: 0, width: W, height: H, rx: 6 }, cp);
        const scr = el("g", { transform: `translate(${-W / 2},${-H / 2})` }, D), C = el("g", { "clip-path": `url(#${cid})` }, scr);
        const app = APPS[o.app || "cams"];
        E.app = app; E.A = app ? app.make(C, W, H, o, E.id) : null;
        if (!app) { el("rect", { x: 0, y: 0, width: W, height: H, fill: UI.bg }, C); txt(C, `app "${o.app}" not loaded`, { x: W / 2, y: H / 2, "font-size": 28, fill: UI.dim, "text-anchor": "middle" }); }
        el("path", { d: `M0,0 L${W * 0.4},0 L${W * 0.1},${H} L0,${H} Z`, fill: "#ffffff", opacity: 0.035 }, scr);
        E.W = W; E.H = H;
        return E;
      },
      draw: (E, o, t, on, S) => {
        const a = o.at ?? 0, k = on ? EASE.out(clamp((t - a) / 0.25, 0, 1)) : 0;
        E.G.setAttribute("opacity", fx3(k)); if (E.svg) { try { E.svg.style.opacity = k > 0 ? "1" : "0"; } catch (e) { /* validator */ } }
        if (!on) return;
        let x = o.x ?? 960, y = o.y ?? 540, sc = (o.w || 900) / (E.W + 92), rot = o.rot || 0;
        if (o.full) { x = 960; y = 540; sc = Math.min(1920 / E.W, 1080 / E.H); rot = 0; }
        else if (o.follow) { const F = o.follow, A = S.actors[F.actor]; if (A && A.handPx && A.cur) { const hp = A.handPx[F.hand ?? 1] || A.handPx[1], hs = (A.cur.rideS || A.cur.sNow || 1) * (A.spec.height || 1); x = hp[0] + (F.dx || 0) * hs * A.cur.face; y = hp[1] + (F.dy || 0) * hs; sc = ((F.w ?? 60) * hs) / (E.W + 92); } }
        const sw = o.sway ?? (o.full ? 0 : 3), jx = sw * Math.sin(t * 1.3) + sw * 0.4 * Math.sin(t * 3.7), jy = sw * 0.7 * Math.cos(t * 1.1);
        E.D.setAttribute("transform", `translate(${fx1(x + jx)},${fx1(y + jy)}) rotate(${fx1(rot)}) scale(${fx3(sc)})`);
        if (E.A) E.app.draw(E.A, o, t, on, S);
      },
    };
    // ---- screen { app } → the registered app drawn into the screen quad (everything else: the old screen, untouched)
    if (OBJ.screen && !OBJ.screen.__c32) {
      const m0 = OBJ.screen.make, d0 = OBJ.screen.draw;
      OBJ.screen.make = (g, o, id) => {
        if (!o.app || !APPS[o.app]) return m0(g, o, id);
        const W = 400, Hh = o.h || 250, cid = uid("sc");
        let G, GO;
        if (o.quad4) { const Q4 = quad4Host(g, o.quad4, W, Hh, cid, o.slices); GO = Q4.G; G = Q4.H; } // H2-E035: 4-corner perspective face
        else { const [p0, p1, p3] = o.quad, M = [(p1[0] - p0[0]) / W, (p1[1] - p0[1]) / W, (p3[0] - p0[0]) / Hh, (p3[1] - p0[1]) / Hh, p0[0], p0[1]]; G = GO = el("g", { opacity: 0, transform: `matrix(${M.map((v) => v.toFixed(4)).join(",")})` }, g); }
        const cp = el("clipPath", { id: cid }, el("defs", {}, G)); el("rect", { x: 0, y: 0, width: W, height: Hh, rx: 6 }, cp);
        const glow = o.quad4 ? quad4Glow(GO, o.quad4, o.glowColor || "#bfe9ff") : el("rect", { x: -30, y: -30, width: W + 60, height: Hh + 60, rx: 40, fill: o.glowColor || "#bfe9ff", opacity: 0 }, G);
        const C = el("g", { "clip-path": `url(#${cid})` }, G), E = { G: GO, glow, c32: true, app: APPS[o.app] };
        E.A = E.app.make(C, W, Hh, o, cid);
        if (o.quad4) quad4Frame(GO, o.quad4, W); else el("rect", { x: 0, y: 0, width: W, height: Hh, fill: "none", stroke: "#141414", "stroke-width": 6, rx: 6 }, G);
        return E;
      };
      OBJ.screen.draw = (E, o, t, on, S) => {
        if (!E || !E.c32) return d0(E, o, t, on, S);
        const fl = o.flicker ? (Math.sin(t * 41) > 0.9 ? 0.55 : 1) : 1;
        E.G.setAttribute("opacity", on ? fx3(fl * (o.alpha ?? 1)) : 0); E.glow.setAttribute("opacity", on && o.glow !== false ? fx3(0.12 * fl) : 0);
        if (on) E.app.draw(E.A, o, t, on, S);
      };
      Object.defineProperty(OBJ.screen, "__c32", { value: true, enumerable: false });
    }

    // ================================================================ 6. blast effects for the fights
    // a helper object pushed into the shot at mount time (explosion / glass_burst with their own crowd kills, drawn by the stage loop)
    const subObj = (S, parentG, o2, front) => { o2._stage = S; const g2 = el("g", {}, front && S.front ? S.front : parentG); const E2 = OBJ[o2.type].make(g2, o2, uid("sub")); S.objs.push({ o: o2, g: g2, E: E2, sortable: false }); return o2; };
    // ---- door_blast: a breaching charge blows a (painted) steel door off its frame
    // { type: "door_blast", door?: "<plates_meta door>" | quad?: [tl, tr, br, bl] | box?: [x0, y0, x1, y1] (the door leaf on the plate),
    //   at (the bang), dir?: "in" (default: blown away from the camera into the dark room) | "out" (at the camera) | "left" | "right"
    //   (side-on: it flies that way, tumbles, lands flat and skids), charge?: true | [x, y] (the black charge block with a blinking red
    //   light on the door from `chargeAt` till the bang; default at the handle), chargeAt?, inside? (#0b0d0f the opening; insidePlate?:
    //   a twin plate seen through it), smoke?: true, size? (flash px, 0.9 × the door width), seed?, z? } — the leaf is cut out of the
    //   plate itself (its painting moves), a white flash + fireball core at the charge, smoke jets from the frame edges, debris, a lingering
    //   cloud rolling out of the opening. Pair with `fx.shake` (0.4 s) and sfx.
    function dbQuad(o, S) {
      if (o.quad) return o.quad;
      if (o.box) { const [x0, y0, x1, y1] = o.box; return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]; }
      const D = o.door && (plateMeta(S.plate).doors || {})[o.door]; if (D && D.quad) return D.quad;
      return [[900, 500], [1020, 500], [1020, 780], [900, 780]];
    }
    OBJ.door_blast = {
      make: (g, o, id) => {
        const S = o._stage, Q = dbQuad(o, S), E = { G: el("g", {}, g), Q, id: uid("db") }, r = rng(hash("db" + (o.seed ?? 1)));
        const cx = (Q[0][0] + Q[1][0] + Q[2][0] + Q[3][0]) / 4, cy = (Q[0][1] + Q[1][1] + Q[2][1] + Q[3][1]) / 4, w = Math.hypot(Q[1][0] - Q[0][0], Q[1][1] - Q[0][1]), h = Math.hypot(Q[3][0] - Q[0][0], Q[3][1] - Q[0][1]);
        Object.assign(E, { cx, cy, w, h });
        const defs = el("defs", {}, E.G), cp = el("clipPath", { id: E.id + "c" }, defs); el("path", { d: polyD(Q) }, cp);
        E.hole = el("path", { d: polyD(Q), fill: o.inside || "#0b0d0f", opacity: 0 }, E.G);
        if (o.insidePlate) { E.holeImg = el("g", { "clip-path": `url(#${E.id}c)`, opacity: 0 }, E.G); plateImage(S, E.holeImg, {}, o.insidePlate); }
        E.slab = el("g", {}, E.G); const sc = el("g", { "clip-path": `url(#${E.id}c)` }, E.slab);
        if (S) plateImage(S, sc, {}); else el("path", { d: polyD(Q), fill: "#7b8288" }, sc);
        E.slabEdge = el("path", { d: polyD(Q), fill: "none", stroke: INK, "stroke-width": 3, opacity: 0 }, E.slab);
        E.scorch = el("ellipse", { cx, cy: cy + h * 0.1, rx: w * 0.75, ry: h * 0.55, fill: "#141210", opacity: 0 }, E.G);
        const ch = Array.isArray(o.charge) && o.charge.every(Number.isFinite) ? o.charge : [cx + w * 0.22, cy + h * 0.02]; E.ch = ch; // charge: false = no block drawn, the blast still centred at the handle
        E.chG = el("g", { opacity: 0 }, E.G); const k = w / 110;
        pth(E.chG, `M${fx1(ch[0] - 9 * k)},${fx1(ch[1] - 14 * k)} L${fx1(ch[0] + 9 * k)},${fx1(ch[1] - 14 * k)} L${fx1(ch[0] + 9 * k)},${fx1(ch[1] + 14 * k)} L${fx1(ch[0] - 9 * k)},${fx1(ch[1] + 14 * k)} Z`, "#1b1c1e", 2);
        E.led = el("circle", { cx: ch[0], cy: ch[1] - 8 * k, r: 2.2 * k, fill: "#ff3b2f" }, E.chG);
        const sm = puffGrad(defs, "#8f8b85", E.id + "s"), sm2 = puffGrad(defs, "#55514c", E.id + "s2");
        E.jets = Array.from({ length: 16 }, (_, i) => { const u = i / 16, side = Math.floor(u * 4), v = (u * 4) % 1, a = Q[side], b = Q[(side + 1) % 4]; return { e: el("circle", { r: 1, fill: i % 2 ? sm : sm2, opacity: 0 }, E.G), p: [lerp(a[0], b[0], v), lerp(a[1], b[1], v)], ph: r() }; });
        E.cloud = Array.from({ length: 12 }, (_, i) => ({ e: el("circle", { r: 1, fill: i % 3 ? sm : sm2, opacity: 0 }, E.G), dx: (r() - 0.5) * 2, dy: (r() - 0.5), k: i / 12, ph: r() }));
        E.deb = Array.from({ length: o.debris ?? 12 }, () => { const s2 = (3 + r() * 7) * k; return { e: pth(E.G, `M${fx1(-s2)},${fx1(-s2 * 0.6)} L${fx1(s2 * 0.8)},${fx1(-s2)} L${fx1(s2)},${fx1(s2 * 0.5)} L${fx1(-s2 * 0.5)},${fx1(s2)} Z`, r() < 0.5 ? "#3a3532" : "#7b8288", 1.4, { opacity: 0 }), vx: (r() - 0.5) * 700, vy: -150 - r() * 450, sp: (r() - 0.5) * 1200 }; });
        E.flash = el("circle", { r: 1, fill: "#fffbe6", opacity: 0 }, E.G); E.core = el("circle", { r: 1, fill: "#ffb347", opacity: 0 }, E.G);
        E.spk = el("path", { fill: "none", stroke: "#ffd25a", "stroke-width": 3, "stroke-linecap": "round", opacity: 0 }, E.G);
        return E;
      },
      draw: (E, o, t, on, S) => {
        if (o.layer !== "back" && o.layer !== "front") { adopt(E, o, S); o._z = o.z ?? Math.max(E.Q[2][1], E.Q[3][1]) + 1; } // above the plate's own door occluders
        E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const a = t - (o.at ?? 0), dir = o.dir || "in", w = E.w, h = E.h, cx = E.cx, cy = E.cy, k = w / 110;
        E.chG.setAttribute("opacity", o.charge !== false && t >= (o.chargeAt ?? -1e9) && a < 0 ? 1 : 0);
        E.led.setAttribute("opacity", (t * 2.4) % 1 < 0.35 ? 1 : 0.2);
        const blown = a >= 0;
        E.hole.setAttribute("opacity", blown ? 1 : 0); if (E.holeImg) E.holeImg.setAttribute("opacity", blown ? 1 : 0);
        E.slabEdge.setAttribute("opacity", blown ? 1 : 0);
        if (!blown) { E.slab.setAttribute("transform", ""); E.slab.setAttribute("opacity", 1); }
        else if (dir === "in") { const u = clamp(a / 0.55, 0, 1), e = 1 - Math.pow(1 - u, 2), sc = 1 - 0.5 * e, rot = 14 * e; E.slab.setAttribute("transform", `translate(${fx1(cx)},${fx1(cy - h * 0.06 * Math.sin(u * Math.PI) + h * 0.25 * u * u)}) rotate(${fx1(rot)}) scale(${fx3(sc)},${fx3(sc * (1 - 0.55 * u))}) translate(${fx1(-cx)},${fx1(-cy)})`); E.slab.setAttribute("opacity", fx3(1 - clamp((a - 0.3) / 0.3, 0, 1))); }
        else if (dir === "out") { const u = clamp(a / 0.4, 0, 1), sc = 1 + 1.2 * u; E.slab.setAttribute("transform", `translate(${fx1(cx + w * 0.3 * u)},${fx1(cy + h * 0.6 * u * u)}) rotate(${fx1(-25 * u)}) scale(${fx3(sc)}) translate(${fx1(-cx)},${fx1(-cy)})`); E.slab.setAttribute("opacity", fx3(1 - clamp((a - 0.25) / 0.15, 0, 1))); }
        else { const sd = dir === "left" ? -1 : 1, fl = Math.max(E.Q[2][1], E.Q[3][1]), T1 = 0.5, u = Math.min(a, T1), x = cx + sd * (w * 2.6 * u / T1), y = cy - h * 0.3 * Math.sin(Math.min(1, u / T1) * Math.PI) + (a > T1 ? 0 : 0), rot = sd * 300 * Math.min(1, a / T1);
          if (a < T1) E.slab.setAttribute("transform", `translate(${fx1(x)},${fx1(y)}) rotate(${fx1(rot)}) translate(${fx1(-cx)},${fx1(-cy)})`);
          else { const b = a - T1, sl = 1 - Math.exp(-b * 4), xr = cx + sd * (w * 2.6 + w * 0.8 * sl); E.slab.setAttribute("transform", `translate(${fx1(xr)},${fx1(fl - h * 0.06)}) scale(1,0.12) rotate(${fx1(sd * 90)}) translate(${fx1(-cx)},${fx1(-cy)})`); }
          E.slab.setAttribute("opacity", 1); }
        // flash + core + sparks at the charge
        const ch = E.ch, fs = o.size ?? w * 0.9;
        E.flash.setAttribute("cx", fx1(ch[0])); E.flash.setAttribute("cy", fx1(ch[1])); E.flash.setAttribute("r", fx1(fs * (0.4 + 3 * Math.max(0, a)))); E.flash.setAttribute("opacity", blown && a < 0.16 ? fx3(1 - a / 0.16) : 0);
        E.core.setAttribute("cx", fx1(ch[0])); E.core.setAttribute("cy", fx1(ch[1])); E.core.setAttribute("r", fx1(fs * 0.45 * (1 - Math.exp(-Math.max(0, a) * 18)))); E.core.setAttribute("opacity", blown && a < 0.3 ? fx3(1 - a / 0.3) : 0);
        if (blown && a < 0.35) { let d = ""; for (let i = 0; i < 12; i++) { const an = i * 0.524 + 0.2, r0 = fs * (0.3 + 2.2 * a), r1 = r0 + fs * 0.3; d += `M${fx1(ch[0] + Math.cos(an) * r0)},${fx1(ch[1] + Math.sin(an) * r0)} L${fx1(ch[0] + Math.cos(an) * r1)},${fx1(ch[1] + Math.sin(an) * r1)} `; } E.spk.setAttribute("d", d); E.spk.setAttribute("stroke-width", fx1(3 * k)); E.spk.setAttribute("opacity", fx3(1 - a / 0.35)); } else E.spk.setAttribute("opacity", 0);
        E.scorch.setAttribute("opacity", blown ? fx3(0.35 * Math.min(1, a / 0.2)) : 0);
        // smoke jets out of the frame edges, then a cloud that rolls out of the opening and lingers
        E.jets.forEach((J) => { if (!blown || o.smoke === false || a > 1.6) { J.e.setAttribute("opacity", 0); return; } const u = a / 1.6, ox = J.p[0] - cx, oy = J.p[1] - cy, L = Math.hypot(ox, oy) || 1, d = (0.2 + 1.4 * Math.sqrt(u)) * w * 0.5; J.e.setAttribute("cx", fx1(J.p[0] + ox / L * d)); J.e.setAttribute("cy", fx1(J.p[1] + oy / L * d - u * h * 0.2)); J.e.setAttribute("r", fx1(w * (0.08 + 0.3 * Math.sqrt(u)))); J.e.setAttribute("opacity", fx3(0.75 * (1 - u))); });
        E.cloud.forEach((C) => { const b = a - 0.15 - C.k * 0.5; if (!blown || o.smoke === false || b < 0 || b > 5) { C.e.setAttribute("opacity", 0); return; } const u = b / 5, out = dir === "in" ? 0.6 : 1; C.e.setAttribute("cx", fx1(cx + C.dx * w * (0.4 + 0.9 * Math.sqrt(u)) * out)); C.e.setAttribute("cy", fx1(cy + C.dy * h * 0.4 - u * h * 0.5)); C.e.setAttribute("r", fx1(w * (0.25 + 0.6 * Math.sqrt(u)))); C.e.setAttribute("opacity", fx3(0.6 * Math.min(1, b / 0.2) * (1 - u))); });
        E.deb.forEach((D) => { if (!blown || a > 1.8) { D.e.setAttribute("opacity", 0); return; } const m = dir === "in" ? 0.5 : 1, x = ch[0] + D.vx * a * k * 0.5 * m, y = ch[1] + (D.vy * a + 900 * a * a) * k * 0.5; D.e.setAttribute("transform", `translate(${fx1(x)},${fx1(y)}) rotate(${fx1(D.sp * a)})`); D.e.setAttribute("opacity", 1); });
      },
    };
    // ---- grenade_roll: a grenade rolled along the floor from the hand, then the blast (+ a glass panel blown out, + crowd kills)
    // { type: "grenade_roll", from: { actor, hand? (1) } | [x, y] (the release point), to: [x, y] (where it stops — on the floor), at
    //   (release), dur? (0.9 s rolling), fuse? (the bang; default at + dur + 0.5), s? (figure px/unit; default the plate scale at to),
    //   size? (fireball px; default 70 × s), glass?: { pane | box, from?, n?, fall?, ground? } (a glass_burst at the bang — "the rail panel
    //   blows out"), kill?: explosion kill { r, r2, … } | true, smoke? (s, 4), color? } — the grenade (agent A's prop: green, the spoon
    //   flies off at the release) skids, bounces, rolls slowing and wobbles to a stop, then the explosion (with its own crowd kill).
    OBJ.grenade_roll = {
      make: (g, o, id) => {
        const S = o._stage, E = { G: el("g", {}, g) };
        toFront(g, o);
        E.n = el("g", {}, E.G); E.spin = el("g", {}, E.n);
        if (H.PROPS && H.PROPS.grenade) H.PROPS.grenade(E.spin, { centered: true, pin: false, lever: false, color: o.color });
        else { el("circle", { cx: 0, cy: 0, r: 2.8, fill: o.color || "#55703a", stroke: INK, "stroke-width": 0.75 }, E.spin); }
        E.lever = pth(E.G, "M0,0 L1.3,0.2 C1.9,1.6 1.8,3.8 1.3,5.2", "none", 0.75, { stroke: "#8c9399", opacity: 0 });
        E.shadow = el("ellipse", { rx: 3, ry: 0.8, fill: "#000", opacity: 0 }, E.G);
        const to = o.to || [960, 900], s = o.s || (S ? scaleAt(S.plate, to[1], to[0]) : 1), fuse = o.fuse ?? (o.at ?? 0) + (o.dur ?? 0.9) + 0.5;
        E.s = s; E.fuse = fuse;
        if (S) {
          subObj(S, g, { type: "explosion", x: to[0], y: to[1] - (o.size ?? 70 * s) * 0.35, at: fuse, size: o.size ?? 70 * s, debris: 10, smoke: o.smoke ?? 4, seed: o.seed, ...(o.kill ? { kill: o.kill === true ? { y: to[1] } : { y: to[1], ...o.kill } } : {}) }, true);
          if (o.glass) subObj(S, g, { type: "glass_burst", at: fuse - 0.02, craze: 0.02, ...o.glass }, true);
        }
        return E;
      },
      draw: (E, o, t, on, S) => {
        const a = t - (o.at ?? 0), s = E.s, show = on && a >= 0 && t < E.fuse;
        E.G.setAttribute("opacity", show ? 1 : 0); if (!show) return;
        const to = o.to || [960, 900];
        let from = Array.isArray(o.from) ? o.from : null;
        if (!from && o.from && o.from.actor) { const A = S.actors[o.from.actor]; if (A && A.handPx) { if (!E.from || a < 0.02) E.from = (A.handPx[o.from.hand ?? 1] || A.handPx[1]).slice(); from = E.from; } }
        from = from || [to[0] - 200, to[1]];
        const dur = o.dur ?? 0.9, u = clamp(a / dur, 0, 1), e = 1 - Math.pow(1 - u, 2.2), r = 2.8 * 1.3 * s;
        const x = lerp(from[0], to[0], e), drop = Math.max(0, (from[1]) - (to[1] - r)), yb = to[1] - r - Math.max(0, 1 - a / 0.18) * Math.abs(drop) * (1 - Math.min(1, a / 0.18)) * 0;
        const bounce = Math.abs(Math.sin(u * Math.PI * 3)) * (1 - u) * 8 * s * (u < 0.5 ? 1 : 0), y0 = a < 0.15 ? lerp(from[1], to[1] - r, (a / 0.15) * (a / 0.15)) : yb - bounce;
        const dist = Math.abs(x - from[0]), rot = (dist / Math.max(1, r)) * (180 / Math.PI) * Math.sign(to[0] - from[0] || 1) + (u >= 1 ? Math.sin((a - dur) * 18) * 10 * Math.exp(-(a - dur) * 5) : 0);
        E.n.setAttribute("transform", `translate(${fx1(x)},${fx1(y0)}) scale(${fx3(s)})`); E.spin.setAttribute("transform", `rotate(${fx1(rot)})`);
        E.shadow.setAttribute("cx", fx1(x)); E.shadow.setAttribute("cy", fx1(to[1])); E.shadow.setAttribute("rx", fx1(3.4 * s)); E.shadow.setAttribute("ry", fx1(0.9 * s)); E.shadow.setAttribute("opacity", 0.3);
        // the spoon pinging off at the release
        if (a < 0.6) { const lx = from[0] + 30 * s * a * Math.sign(from[0] - to[0] || -1), ly = from[1] - 40 * s * a + 120 * s * a * a; E.lever.setAttribute("transform", `translate(${fx1(lx)},${fx1(ly)}) rotate(${fx1(a * 900)}) scale(${fx3(s * 1.3)})`); E.lever.setAttribute("opacity", 1); } else E.lever.setAttribute("opacity", 0);
        void bounce;
      },
    };
    // ---- collapse: an opening buried — a steel door frame brought down (kind "frame") or a tunnel mouth caving in (kind "tunnel")
    // { type: "collapse", box: [x0, y0, x1, y1] (the opening: y1 = its floor), at, kind?: "frame" | "tunnel", fill? (0..1 of the opening
    //   the heap buries, 1), arch?: true (tunnel: the top is a half-ellipse), dur? (s the heap takes to rise, 1.4), slabs? (n, 9),
    //   beams? (frame: 3 steel I-beams), charge?: [x, y] | false (a fireball where the charge sits, at `at`), color? (concrete #8d8a84;
    //   frame steel #5d646b), dust? (s, 5), toward?: true (the dust rolls at the camera, growing), seed?, layer?: "actors" + z }
    //   Slabs break off the top edge one after another and fall with gravity, turning, onto the heap; the heap rises with a bumpy top
    //   and settles; a roaring dust cloud bursts out of the opening and hangs. Pair with `fx.shake` (a collapse: allowed) + sfx.
    OBJ.collapse = {
      make: (g, o, id) => {
        const S = o._stage, E = { G: el("g", {}, g), id: uid("co") }, [x0, y0, x1, y1] = o.box || [800, 500, 1100, 900], W = x1 - x0, Hh = y1 - y0, r = rng(hash("co" + (o.seed ?? 1))), tun = o.kind === "tunnel";
        const col = o.color || "#8d8a84", defs = el("defs", {}, E.G);
        Object.assign(E, { x0, y0, x1, y1, W, Hh });
        if (o.charge && S) subObj(S, g, { type: "explosion", x: o.charge[0], y: o.charge[1], at: o.at ?? 0, size: Math.min(W, Hh) * 0.35, debris: 8, smoke: 2, seed: o.seed }, true);
        E.heap = pth(E.G, "M0,0", shadeHex(col, 0.82), 3);
        E.heapTop = pth(E.G, "M0,0", "none", 0, { stroke: shadeHex(col, 1.18), "stroke-width": 5, "stroke-linecap": "round", opacity: 0.8 });
        E.heapRocks = pth(E.G, "M0,0", shadeHex(col, 0.62), 1.6);
        E.crack = pth(E.G, "M0,0", "none", 0, { stroke: "#1c1a18", "stroke-width": 4, "stroke-linecap": "round", "stroke-linejoin": "round", opacity: 0 });
        E.bumps = Array.from({ length: 9 }, () => r());
        E.rocks = Array.from({ length: 30 }, () => ({ u: r(), v: r(), s: 0.025 + r() * 0.05, rot: r() * 90 })); E.ck = Array.from({ length: 9 }, () => r());
        const n = o.slabs ?? (tun ? 11 : 7);
        E.slabs = Array.from({ length: n }, (_, i) => { const sw = W * (tun ? 0.13 + r() * 0.12 : 0.09 + r() * 0.1), sh = sw * (0.5 + r() * 0.35), j = () => (r() - 0.5) * 0.18;
          const pts = [[-0.5 + j(), -0.5], [0.1 + j(), -0.55], [0.5, -0.45 + j()], [0.52, 0.2 + j()], [0.45, 0.5], [-0.2 + j(), 0.55], [-0.5, 0.3 + j()]].map(([u, v]) => [u * sw, v * sh]);
          const g2 = el("g", { opacity: 0 }, E.G), c0 = shadeHex(col, i % 3 === 0 ? 0.78 : 0.9);
          pth(g2, polyD(pts), c0, 2.6); pth(g2, `M${pa(pts[0])} L${pa(pts[1])} L${pa(pts[2])} L${fx1(pts[2][0] - sw * 0.06)},${fx1(pts[2][1] + sh * 0.18)} L${fx1(pts[0][0] + sw * 0.05)},${fx1(pts[0][1] + sh * 0.18)} Z`, shadeHex(col, 1.12), 0);
          el("path", { d: `M${fx1(-sw * 0.3)},${fx1(sh * 0.1)} l${fx1(sw * 0.45)},${fx1(-sh * 0.05)} M${fx1(sw * 0.38)},${fx1(-sh * 0.1)} l${fx1(sw * 0.2)},${fx1(-sh * 0.25)}`, stroke: "#4a3a2c", "stroke-width": 2, "stroke-linecap": "round" }, g2);
          return { e: g2, u: (i + 0.5) / n + (r() - 0.5) * 0.08, del: i * 0.09 + r() * 0.12, rot0: (r() - 0.5) * 20, spin: (r() - 0.5) * 380, sh, rest: r() }; });
        E.beams = o.kind === "frame" || !tun ? Array.from({ length: o.beams ?? 3 }, (_, i) => { const L = W * (1.05 + r() * 0.2), th = Math.max(8, W * 0.06); const g2 = el("g", { opacity: 0 }, E.G); pth(g2, `M${fx1(-L / 2)},${fx1(-th / 2)} L${fx1(L / 2)},${fx1(-th / 2)} L${fx1(L / 2)},${fx1(th / 2)} L${fx1(-L / 2)},${fx1(th / 2)} Z`, o.steel || "#5d646b", 2.6); el("path", { d: `M${fx1(-L / 2)},${fx1(-th * 0.25)} L${fx1(L / 2)},${fx1(-th * 0.25)} M${fx1(-L / 2)},${fx1(th * 0.25)} L${fx1(L / 2)},${fx1(th * 0.25)}`, stroke: "#3a3f44", "stroke-width": 1.6 }, g2); return { g: g2, del: 0.05 + i * 0.16, a0: (i % 2 ? -1 : 1) * (8 + r() * 10), a1: (i % 2 ? 1 : -1) * (14 + r() * 18), yr: 0.25 + i * 0.22 + r() * 0.1, th }; }) : [];
        const dg = puffGrad(defs, tun ? "#a39d93" : "#9a948b", E.id + "d"), dg2 = puffGrad(defs, "#6e6962", E.id + "d2");
        E.dust = Array.from({ length: 22 }, (_, i) => ({ e: el("circle", { r: 1, fill: i % 3 ? dg : dg2, opacity: 0 }, E.G), u: r(), v: r(), k: i / 22, dx: r() - 0.5 }));
        E.grit = pth(E.G, "M0,0", "none", 0, { stroke: "#5a5650", "stroke-width": 2.4, "stroke-linecap": "round", opacity: 0 });
        return E;
      },
      draw: (E, o, t, on, S) => {
        if (o.layer !== "back" && o.layer !== "front") { adopt(E, o, S); o._z = o.z ?? E.y1 + 1; } // above the plate's occluders in the opening
        E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const a = t - (o.at ?? 0), { x0, y0, x1, y1, W, Hh } = E, tun = o.kind === "tunnel", dur = o.dur ?? 1.4, fill = o.fill ?? 1, G = 2600 * (Hh / 400);
        const hu = a < 0 ? 0 : smooth(clamp((a - 0.15) / dur, 0, 1)), top = y1 - Hh * fill * hu * 1.02;
        // the heap: a bumpy mound across the opening (wider than it at the foot), rising
        if (hu > 0.001) {
          let d = `M${fx1(x0 - W * 0.12)},${fx1(y1)} `; const N = E.bumps.length;
          for (let i = 0; i <= N; i++) { const u = i / N, x = lerp(x0 - W * 0.06, x1 + W * 0.06, u), edge = Math.pow(Math.sin(u * Math.PI), 0.35), yy = y1 - (y1 - top) * edge - (E.bumps[i % N] - 0.5) * Hh * 0.08 * hu; d += `L${fx1(x)},${fx1(Math.min(y1, yy))} `; }
          E.heap.setAttribute("d", d + `L${fx1(x1 + W * 0.12)},${fx1(y1)} Z`);
          E.heapTop.setAttribute("d", d.replace(/^M[^L]*L/, "M").replace(/ L[^L]*$/, ""));
          let rk = ""; for (const R of E.rocks) { const x = lerp(x0, x1, R.u), yy = lerp(y1, top, R.v * 0.85), sz = R.s * W * Math.min(1, hu * 1.5); if (yy > top + sz) rk += polyD([[x - sz, yy - sz * 0.4], [x + sz * 0.6, yy - sz * 0.7], [x + sz, yy + sz * 0.3], [x - sz * 0.5, yy + sz * 0.6]]); }
          E.heapRocks.setAttribute("d", rk || "M0,0");
        } else { E.heap.setAttribute("d", "M0,0"); E.heapRocks.setAttribute("d", "M0,0"); E.heapTop.setAttribute("d", "M0,0"); }
        // the top edge splitting just before it comes down: a jagged crack running across
        if (a > -0.05 && a < 1.2) { let d = `M${fx1(x0)},${fx1(y0 + Hh * 0.04)} `; E.ck.forEach((v, i) => { d += `L${fx1(lerp(x0, x1, (i + 1) / (E.ck.length + 1)))},${fx1(y0 + Hh * (0.02 + 0.08 * v))} `; }); d += `L${fx1(x1)},${fx1(y0 + Hh * 0.05)}`; E.crack.setAttribute("d", d); E.crack.setAttribute("opacity", fx3(Math.min(1, (a + 0.05) / 0.08) * (1 - clamp((a - 0.6) / 0.6, 0, 1)))); } else E.crack.setAttribute("opacity", 0);
        // slabs from the top edge (tunnel: along the arch), falling under gravity, turning, landing on the heap
        E.slabs.forEach((P) => {
          const b = a - P.del; if (b < 0) { P.e.setAttribute("opacity", 0); return; }
          const x = lerp(x0 + W * 0.05, x1 - W * 0.05, clamp(P.u, 0, 1)), arc = tun && o.arch !== false ? Math.sin(clamp(P.u, 0, 1) * Math.PI) : 1, ys = y0 + (tun ? (1 - arc) * Hh * 0.35 : 0) + P.sh * 0.5;
          const yl = Math.max(ys, y1 - Hh * fill * 0.85 * (0.5 + 0.5 * P.rest) - P.sh * 0.3), tl = Math.sqrt(2 * Math.max(1, yl - ys) / G);
          const fall = b < tl, y = fall ? ys + 0.5 * G * b * b : yl + (b - tl < 0.25 ? -Math.sin(((b - tl) / 0.25) * Math.PI) * P.sh * 0.15 : 0);
          const rot = P.rot0 + P.spin * Math.min(b, tl) + (fall ? 0 : 0);
          P.e.setAttribute("transform", `translate(${fx1(x + (fall ? 0 : P.rest * 4))},${fx1(y)}) rotate(${fx1(rot)})`); P.e.setAttribute("opacity", 1);
        });
        // beams (frame): the lintel tears loose and the steel drops across the doorway at angles
        E.beams.forEach((B) => { const b = a - B.del; if (b < 0) { B.g.setAttribute("opacity", 0); return; } const yl = y1 - Hh * fill * B.yr * 0.9, ys = y0 + B.th, tl = Math.sqrt(2 * Math.max(1, yl - ys) / G), u = clamp(b / tl, 0, 1), y = b < tl ? ys + 0.5 * G * b * b : yl, ang = lerp(B.a0, B.a1, smooth(u)) + (b >= tl && b - tl < 0.3 ? Math.sin((b - tl) * 30) * 2 * (1 - (b - tl) / 0.3) : 0);
          B.g.setAttribute("transform", `translate(${fx1((x0 + x1) / 2)},${fx1(y)}) rotate(${fx1(ang)})`); B.g.setAttribute("opacity", 1); });
        // dust: bursts out of the opening (toward the camera: growing), rolls along the floor and hangs
        const life = o.dust ?? 5;
        E.dust.forEach((P) => { const b = a - 0.05 - P.k * 0.6; if (b < 0 || b > life) { P.e.setAttribute("opacity", 0); return; } const u = b / life, g2 = 1 - Math.exp(-b * 2.2), tw = o.toward !== false;
          const x = lerp(x0, x1, P.u) + P.dx * W * 0.9 * g2, y = lerp(y0 + Hh * 0.4, y1, P.v) - g2 * Hh * 0.15 + (tw ? g2 * Hh * 0.1 : 0), rr = (0.08 + 0.32 * Math.sqrt(g2)) * Math.max(W, Hh) * (tw ? 1 + 0.6 * g2 : 1);
          P.e.setAttribute("cx", fx1(x)); P.e.setAttribute("cy", fx1(y)); P.e.setAttribute("r", fx1(rr)); P.e.setAttribute("opacity", fx3(0.8 * Math.min(1, b / 0.15) * (1 - u))); });
        if (a >= 0 && a < 2.2) { let d = ""; for (let i = 0; i < 14; i++) { const u = ((i * 0.37 + a * 0.9) % 1), x = lerp(x0, x1, (i * 0.618) % 1), y = y0 + u * Hh; d += `M${fx1(x)},${fx1(y)} l0,${fx1(Hh * 0.03)} `; } E.grit.setAttribute("d", d); E.grit.setAttribute("opacity", fx3(0.8 * (1 - a / 2.2))); } else E.grit.setAttribute("opacity", 0);
      },
    };

    // ================================================================ 7. heli_cabin — inside the helicopter, looking across at the open door
    // { type: "vehicle", kind: "heli_cabin", id, x? (960), y? (the far wall's floor line on the stage, 760), s? (default: fills the frame
    //   width), door?: 0..1 | [[t, 0..1]] (the far-side sliding door: 1 = open — the plate is the view out: the night city), cabinLight?:
    //   "red" (default) | "white" | "off", run?: true (default: the airframe vibrates; false = still), bob?: px (the cabin rises and falls
    //   against the view, 4), rope?: true (the fast-rope bag + bar over the door) } — the far wall (quilted panels, the troop bench with
    //   red webbing, a small window, the door opening onto the plate), the ceiling (grab rail, the red dome light), the ribbed floor,
    //   dark near pillars at both edges. Seats: bench1..bench4 (on the far bench, facing the camera — the front view), door (sitting
    //   on the sill, side-on, legs out), near1 / near2 (sitting on the near side, seen from behind: drawn in front). A pose step on a
    //   rider replaces the seat pose (a tablet in the lap: arms posed + a `tablet_ui { follow }` or a `screen`).
    const HC = { W: 470 };
    const hcSit = (view) => ({ view, bob: 34, ht: 2, legs: [{ ik: [-8, -24], bend: "up" }, { ik: [8, -24], bend: "up" }], arms: [{ ik: [-13, -17] }, { ik: [13, -17] }] });
    VEH.heli_cabin = { L: 520, color: "#22272b", wheels: [], glassFill: "#000", glassAlpha: 0, vib: 0.25,
      seats: { bench1: [-172, -36], bench2: [-122, -36], bench3: [148, -36], bench4: [192, -36], door: [10, -4], near1: [-96, 44], near2: [70, 44] },
      front: ["near1", "near2"], seatPose: { bench1: hcSit("front"), bench2: hcSit("front"), bench3: hcSit("front"), bench4: hcSit("front"), door: "sit_chair", near1: hcSit("back"), near2: hcSit("back") },
      body: "M-300,-300 L300,-300 L300,120 L-300,120 Z", glass: "M-212,-206 L212,-206 L212,56 L-212,56 Z", light: [0, -400], exhaust: [0, -400],
      posAt(o, t, x, y) { const b = o.bob ?? 4, ph = (hash(String(o.id || "hc")) % 100) / 15; return [o.x ?? 960, (o.y ?? 540 + 82 * (o.s || 1920 / HC.W)) + b * (Math.sin(t * 1.6 + ph) * 0.7 + Math.sin(t * 0.7 + ph * 2) * 0.4)]; },
      make(V, o, P) {
        const B = V.body, cl = o.cabinLight ?? "red", id = uid("hc"), defs = el("defs", {}, B);
        if (o.s == null) o.s = 1920 / HC.W; // fills the frame width
        // the near frame (front): pillars at the edges, a ceiling lip, the floor lip, a seat-back silhouette bottom left
        el("path", { d: "M-212,-206 L212,-206 L212,-196 L-212,-196 Z", fill: "#15181b" }, B);
        P("M-262,-260 L-196,-260 L-206,60 L-262,60 Z M262,-260 L196,-260 L206,60 L262,60 Z", "#1b1f22", 3);
        el("path", { d: "M-226,-240 L-214,40 M226,-240 L214,40", stroke: "#2e3438", "stroke-width": 4 }, B);
        P("M-212,40 L212,40 L212,80 L-212,80 Z", "#191c1f", 2);
        P("M-212,-28 Q-206,-50 -186,-52 L-150,-52 Q-136,-50 -134,-36 L-130,60 L-212,60 Z", "#2a2f33", 2.6);
        el("path", { d: "M-196,-44 L-196,52 M-168,-46 L-166,52", stroke: "#6e2b21", "stroke-width": 3 }, B);
        // the back layer: everything across the cabin
        V.back = el("g", {}, null); V.backIn = el("g", {}, V.back); const BI = V.backIn;
        const wall = "#363d43", dark = "#262b30";
        el("path", { d: "M-230,-206 L230,-206 L230,0 L-230,0 Z M-60,-150 L110,-150 L110,0 L-60,0 Z M140,-122 L188,-122 L188,-80 L140,-80 Z", fill: wall, "fill-rule": "evenodd", stroke: INK, "stroke-width": 2 }, BI);
        let rib = ""; for (let x = -220; x <= 220; x += 36) if (x < -64 || x > 114) rib += `M${x},-200 L${x},-6 `;
        el("path", { d: rib, stroke: "#2b3136", "stroke-width": 2.4 }, BI);
        let quilt = ""; for (let y = -190; y < -60; y += 22) quilt += `M-226,${y} L-64,${y} M114,${y} L226,${y} `;
        el("path", { d: quilt, stroke: "#434b52", "stroke-width": 1.4, "stroke-dasharray": "3 4" }, BI);
        el("path", { d: "M-230,-60 L-60,-60 L-60,0 L-230,0 Z M110,-60 L230,-60 L230,0 L110,0 Z", fill: dark }, BI);
        // the door opening: rails top and bottom, the slid-back door panel, the sill
        el("path", { d: "M-64,-154 L114,-154 L114,-150 L-64,-150 Z M-64,0 L114,0 L114,6 L-64,6 Z", fill: "#14171a" }, BI);
        const dc = el("clipPath", { id: id + "dc" }, defs); el("rect", { x: -60, y: -150, width: 170, height: 150 }, dc);
        V.hcDoor = el("g", {}, el("g", { "clip-path": `url(#${id}dc)` }, BI)); pth(V.hcDoor, "M-60,-150 L110,-150 L110,0 L-60,0 Z", "#3f474e", 2.4); pth(V.hcDoor, "M-30,-130 L50,-130 L50,-92 L-30,-92 Z", "#16202a", 2); el("path", { d: "M80,-80 L96,-80", stroke: INK, "stroke-width": 4, "stroke-linecap": "round" }, V.hcDoor);
        el("path", { d: "M-226,-170 L-60,-170 M114,-170 L226,-170", stroke: "#8a9298", "stroke-width": 4, "stroke-linecap": "round" }, BI); // grab rails
        // troop benches: frame, seat pan, red webbing backs
        for (const [x0, x1] of [[-222, -66], [116, 224]]) {
          el("path", { d: `M${x0},-118 L${x1},-118 L${x1},-48 L${x0},-48 Z`, fill: "#2f353a", stroke: "#0c0e10", "stroke-width": 1.6 }, BI);
          let web = ""; for (let x = x0 + 8; x < x1; x += 12) web += `M${x},-114 L${x},-50 `; el("path", { d: web + `M${x0},-100 L${x1},-100 M${x0},-74 L${x1},-74`, stroke: "#7a2f24", "stroke-width": 2.4 }, BI);
          el("path", { d: `M${x0 - 2},-44 L${x1 + 2},-44 L${x1 + 2},-34 L${x0 - 2},-34 Z`, fill: "#4a5258", stroke: "#0c0e10", "stroke-width": 1.6 }, BI);
          el("path", { d: `M${x0 + 10},-34 L${x0 + 6},0 M${x1 - 10},-34 L${x1 - 6},0`, stroke: "#5d646b", "stroke-width": 3 }, BI);
        }
        // the ceiling: panels, the dome light, the fast-rope bar over the door
        el("path", { d: "M-230,-230 L230,-230 L230,-206 L-230,-206 Z", fill: "#1d2226" }, BI);
        if (o.rope !== false) { el("path", { d: "M-20,-200 L80,-200", stroke: "#2a2e31", "stroke-width": 7, "stroke-linecap": "round" }, BI); el("path", { d: "M10,-198 L10,-176 Q10,-170 18,-170 L44,-170 Q52,-170 52,-176 L52,-198", fill: "#3a3a30", stroke: "#0c0e10", "stroke-width": 1.6 }, BI); }
        V.hcLamp = el("path", { d: "M-140,-206 L-110,-206 L-114,-198 L-136,-198 Z", fill: cl === "white" ? "#fffbe6" : cl === "red" ? "#ff6a4a" : "#3a3f44" }, BI);
        // the floor: ribbed, tie-down rings
        el("path", { d: "M-230,0 L230,0 L230,56 L-230,56 Z", fill: "#202427" }, BI);
        let fl = ""; for (let y = 8; y < 56; y += 10) fl += `M-226,${y} L226,${y} `; el("path", { d: fl, stroke: "#2c3135", "stroke-width": 2 }, BI);
        for (const x of [-150, -40, 80, 180]) el("circle", { cx: x, cy: 22, r: 4, fill: "none", stroke: "#6b7278", "stroke-width": 2 }, BI);
        // the cabin light: a soft red (or white) wash over the inside
        if (cl !== "off") V.hcGlow = el("ellipse", { cx: -125, cy: -150, rx: 260, ry: 190, fill: grad(defs, id + "g", "radialGradient", [[0, cl === "white" ? "#fff6dc" : "#ff4a36", 0.55], [1, cl === "white" ? "#fff6dc" : "#ff4a36", 0]]), opacity: 0.6 }, BI);
      },
      draw(V, o, t, k) {
        const vib = o.run === false ? 0 : Math.sin(t * 61) * 0.35 + Math.sin(t * 37) * 0.25;
        V.body.setAttribute("transform", `translate(0,${fx1(vib)})`); V.backIn.setAttribute("transform", `translate(0,${fx1(vib)})`);
        V.back.setAttribute("transform", V.g.getAttribute("transform")); V.back.setAttribute("opacity", k.on ? 1 : 0);
        const dv = clamp(kv(o.door, t, 1), 0, 1);
        V.hcDoor.setAttribute("transform", `translate(${fx1(-170 * smooth(dv))},0)`);
        if (V.hcGlow) V.hcGlow.setAttribute("opacity", fx3(0.55 + 0.05 * Math.sin(t * 2.1)));
        V.light.setAttribute("opacity", 0); V.glow.setAttribute("opacity", 0);
      },
    };
    // ==== C32 MORE
  }
  // ---- H2-E032 engine pass C END