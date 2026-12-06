  // ---- H2-E036 engine pass A (SWAT items, 2026-11-15) — guide/cast-items.md "Cast items (H2-E036 SWAT)": stage objects flash_burst
  // (a flashbang going off) and flare_shot (the flare pistol's burning flare on its arc). New object types only — nothing old changes.
  {
    const f1 = (v) => (Number.isFinite(v) ? v : 0).toFixed(1), f3 = (v) => (Number.isFinite(v) ? v : 0).toFixed(3);
    // ---- flash_burst { x, y (the can on the floor), at, size? (px, 220: the white flash radius), smoke?: false, ring?: false, seed? }
    // A stun grenade going off: a blinding white core + a big white halo and a ring of short white rays (0–0.12 s), fading over
    // ≈ 0.6 s, then a low grey smoke cloud rolling out and up (≈ 3 s). No fireball, no debris. Pair it with fx.flash [[at, 0.25,
    // "#ffffff"]] for the whole frame going white, sfx flashbang-bang.
    const mkBurst = (g, o) => {
      const S = o._stage; if (o.front !== false && S && S.front && g.parentNode !== S.front) S.front.appendChild(g);
      const r = rng(hash("e36fb" + (o.seed ?? 0) + (o.x | 0))), E = { G: el("g", { opacity: 0 }, g) };
      E.smoke = Array.from({ length: 8 }, (_, i) => ({ c: el("circle", { fill: "#bdb9b2", opacity: 0 }, E.G), dx: (r() - 0.5) * 2.2, k: i / 8, w: 0.7 + r() * 0.6 }));
      E.halo = el("circle", { fill: "#ffffff", opacity: 0 }, E.G);
      E.halo2 = el("circle", { fill: "#fff8dc", opacity: 0 }, E.G);
      E.rays = el("path", { fill: "none", stroke: "#ffffff", "stroke-linecap": "round", opacity: 0 }, E.G);
      E.ring = el("ellipse", { fill: "none", stroke: "#ffffff", opacity: 0 }, E.G);
      E.core = el("circle", { fill: "#ffffff", opacity: 0 }, E.G);
      return E;
    };
    const drawBurst = (E, o, t, on) => {
      const a = o.at ?? 0, u = t - a;
      if (!on || u < 0 || u > 4) { E.G.setAttribute("opacity", 0); return; }
      E.G.setAttribute("opacity", 1);
      const R = o.size ?? 220, x = o.x, y = o.y;
      const fl = u < 0.06 ? u / 0.06 : Math.max(0, 1 - (u - 0.06) / 0.55);
      E.core.setAttribute("cx", f1(x)); E.core.setAttribute("cy", f1(y - R * 0.05)); E.core.setAttribute("r", f1(R * (0.16 + 0.1 * fl))); E.core.setAttribute("opacity", f3(Math.min(1, fl * 1.2)));
      E.halo.setAttribute("cx", f1(x)); E.halo.setAttribute("cy", f1(y - R * 0.08)); E.halo.setAttribute("r", f1(R * (0.55 + 0.45 * Math.min(1, u / 0.1)))); E.halo.setAttribute("opacity", f3(0.85 * fl * fl));
      E.halo2.setAttribute("cx", f1(x)); E.halo2.setAttribute("cy", f1(y - R * 0.08)); E.halo2.setAttribute("r", f1(R * 1.25)); E.halo2.setAttribute("opacity", f3(0.35 * fl));
      if (u < 0.3) {
        let d = ""; const N = 14, L0 = R * 0.3, rr = rng(hash("e36fbr" + (o.seed ?? 0) + (o.x | 0)));
        for (let i = 0; i < N; i++) { const th = (i / N) * Math.PI * 2 + 0.2 + (rr() - 0.5) * 0.3, L1 = R * (0.5 + 0.35 * rr() + 0.5 * Math.min(1, u / 0.12)); d += `M${f1(x + Math.cos(th) * L0)},${f1(y - R * 0.08 + Math.sin(th) * L0 * 0.8)} L${f1(x + Math.cos(th) * L1)},${f1(y - R * 0.08 + Math.sin(th) * L1 * 0.8)} `; }
        E.rays.setAttribute("d", d); E.rays.setAttribute("stroke-width", f1(R * 0.035)); E.rays.setAttribute("opacity", f3(1 - u / 0.3));
      } else E.rays.setAttribute("opacity", 0);
      if (o.ring !== false && u < 0.5) { const k = u / 0.5; E.ring.setAttribute("cx", f1(x)); E.ring.setAttribute("cy", f1(y)); E.ring.setAttribute("rx", f1(R * (0.3 + 1.4 * k))); E.ring.setAttribute("ry", f1(R * (0.08 + 0.3 * k))); E.ring.setAttribute("stroke-width", f1(R * 0.03 * (1 - k))); E.ring.setAttribute("opacity", f3(0.9 * (1 - k))); }
      else E.ring.setAttribute("opacity", 0);
      E.smoke.forEach((s) => {
        if (o.smoke === false) { s.c.setAttribute("opacity", 0); return; }
        const v = u - 0.08 - s.k * 0.25; if (v < 0) { s.c.setAttribute("opacity", 0); return; }
        const k = Math.min(1, v / 3.2);
        s.c.setAttribute("cx", f1(x + s.dx * R * (0.25 + 0.5 * Math.sqrt(k)))); s.c.setAttribute("cy", f1(y - R * (0.05 + 0.45 * k * s.w)));
        s.c.setAttribute("r", f1(R * (0.12 + 0.3 * Math.sqrt(k)) * s.w)); s.c.setAttribute("opacity", f3(0.55 * Math.min(1, v / 0.2) * (1 - k)));
      });
    };
    OBJ.flash_burst = { make: (g, o) => mkBurst(g, o), draw: (E, o, t, on) => drawBurst(E, o, t, on) };

    // ---- flare_shot { actor? (the shooter: the flare leaves his gun's muzzle) | from?: [x, y], to: [x, y], at, dur? (0.9 s), arc? (px
    // above the straight line at mid-flight, 140), color? (#ff4a1a), size? (px, 12), burn? (s it keeps burning where it lands, 4),
    // trail?: false, seed? } — a signal flare on its arc: a white-hot core in a red-orange ball with a glow, a smoke trail behind it,
    // then burning and sputtering on the ground at `to` (sparks + a flickering glow). Keep the shooter still while it flies.
    const mkFlare = (g, o) => {
      const S = o._stage; if (o.front !== false && S && S.front && g.parentNode !== S.front) S.front.appendChild(g);
      const col = o.color || "#ff4a1a", E = { G: el("g", { opacity: 0 }, g) };
      E.trail = Array.from({ length: 14 }, () => el("circle", { fill: "#d6d2cb", opacity: 0 }, E.G));
      E.streak = el("path", { fill: "none", stroke: col, "stroke-linecap": "round", opacity: 0 }, E.G);
      E.glow = el("circle", { fill: col, opacity: 0 }, E.G);
      E.ball = el("circle", { fill: col, opacity: 0 }, E.G);
      E.core = el("circle", { fill: "#fff3c8", opacity: 0 }, E.G);
      E.sparks = el("path", { fill: "none", stroke: "#ffd27a", "stroke-linecap": "round", opacity: 0 }, E.G);
      return E;
    };
    const flareFrom = (E, o, t, S, early) => {
      if (o.from) return o.from;
      if (o.actor && S && (early || !E.last) && typeof muzzleNow === "function") { const M = muzzleNow({ actor: o.actor, _stage: S }, t, S); if (M) { E.last = M.p; return M.p; } }
      return E.last || o.to || [0, 0];
    };
    const drawFlare = (E, o, t, on, S) => {
      const a = o.at ?? 0, T = o.dur ?? 0.9, burn = o.burn ?? 4, u0 = t - a;
      if (!on || u0 < 0 || u0 > T + burn) { E.G.setAttribute("opacity", 0); return; }
      E.G.setAttribute("opacity", 1);
      const p0 = flareFrom(E, o, t, S, u0 < 0.06), p1 = o.to || [p0[0] + 600, p0[1]], arc = o.arc ?? 140, sz = o.size ?? 15;
      const at = (u) => [p0[0] + (p1[0] - p0[0]) * u, p0[1] + (p1[1] - p0[1]) * u - 4 * arc * u * (1 - u)];
      const u = Math.min(1, u0 / T), p = at(u), r = rng(hash("e36fl" + Math.floor(t * 30) + (o.seed ?? 0)));
      const fl = 0.85 + 0.3 * r();
      E.glow.setAttribute("cx", f1(p[0])); E.glow.setAttribute("cy", f1(p[1])); E.glow.setAttribute("r", f1(sz * 3.4 * fl)); E.glow.setAttribute("opacity", f3(0.28));
      E.ball.setAttribute("cx", f1(p[0])); E.ball.setAttribute("cy", f1(p[1])); E.ball.setAttribute("r", f1(sz * fl)); E.ball.setAttribute("opacity", 1);
      E.core.setAttribute("cx", f1(p[0])); E.core.setAttribute("cy", f1(p[1])); E.core.setAttribute("r", f1(sz * 0.5 * fl)); E.core.setAttribute("opacity", 1);
      // smoke trail: a puff left behind every T / 14 s along the path, each rising, growing and fading on its own clock (≈ 1.6 s)
      E.trail.forEach((c, k) => {
        const tk = (k + 0.5) * T / E.trail.length, age = u0 - tk;
        if (o.trail === false || age < 0 || age > 1.6) { c.setAttribute("opacity", 0); return; }
        const q = at(tk / T);
        c.setAttribute("cx", f1(q[0])); c.setAttribute("cy", f1(q[1] - age * 22)); c.setAttribute("r", f1(sz * (0.45 + age * 1.5))); c.setAttribute("opacity", f3(0.5 * (1 - age / 1.6)));
      });
      if (u < 1) { const q = at(Math.max(0, u - 0.07)); E.streak.setAttribute("d", `M${f1(q[0])},${f1(q[1])} L${f1(p[0])},${f1(p[1])}`); E.streak.setAttribute("stroke-width", f1(sz * 0.9)); E.streak.setAttribute("opacity", 0.75); }
      else E.streak.setAttribute("opacity", 0);
      if (u >= 1) {
        let d = ""; for (let i = 0; i < 7; i++) { const th = -Math.PI * (0.15 + 0.7 * r()), L = sz * (1.2 + 2.2 * r()); d += `M${f1(p[0])},${f1(p[1])} L${f1(p[0] + Math.cos(th) * L)},${f1(p[1] + Math.sin(th) * L)} `; }
        E.sparks.setAttribute("d", d); E.sparks.setAttribute("stroke-width", f1(sz * 0.18)); E.sparks.setAttribute("opacity", f3(Math.max(0, 1 - (u0 - T) / burn)));
      } else E.sparks.setAttribute("opacity", 0);
    };
    OBJ.flare_shot = { make: (g, o) => mkFlare(g, o), draw: (E, o, t, on, S) => drawFlare(E, o, t, on, S || o._stage) };
    // aimed gunfire (gunfire target) keeps these gun poses and only turns their bore (else it falls back to "aim")
    ["mg_prone", "mg_kneel", "shield_aim"].forEach((k) => AIM_POSES.add(k));
  }
  // ---- H2-E036 engine pass A END (stage)
  // ---- H2-E036 engine pass B (SWAT set pieces, 2026-11-15) — guides: vehicles.md "H2-E036 engine pass B" (swat_truck, box_truck
  // `view: "rear"`), set-pieces.md "Set pieces (H2-E036 SWAT)" (fuel_sheet + crowd kill `fire`, fire_sectors, strip_curtain, cargo_box,
  // plate_patch `bulge` / `thumps`, plate_drop `lean` (in the E035 block), drone_hud + cams feed `hud: "drone"`). Everything is OPT-IN:
  // new names or a new field; a shot without them is built and drawn exactly as before (box_truck side view: make / draw return at once).
  {
    const r1 = (v) => (Number.isFinite(v) ? Math.round(v * 10) / 10 : 0).toString(), r3 = (v) => (Number.isFinite(v) ? Math.round(v * 1000) / 1000 : 0).toString();
    const pp = (p) => r1(p[0]) + "," + r1(p[1]);
    const polyD = (P) => "M" + P.map(pp).join(" L") + " Z";
    const sid = (id, s) => String(id || "e36b").replace(/[^a-zA-Z0-9_-]/g, "") + s;
    const kvC = (k, t, d0) => (k == null ? d0 : typeof k === "number" ? k : typeof k === "boolean" ? (k ? 1 : 0) : keyAt(k, t, d0));
    const onC = (k, t) => k === true || (Array.isArray(k) && k.length && Array.isArray(k[0]) && k.some(([a, b]) => t >= a && t < (b ?? 1e9)));
    const inPolyC = (P, x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi || 1e-9) + xi) c = !c; } return c; };
    const bboxC = (P) => { const xs = P.map((p) => p[0]), ys = P.map((p) => p[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; };
    const adoptC = (E, o) => { const S = o._stage; if (!S || o.layer === "back" || E._ad) return; const ob = S.objs.find((x) => x.E === E); if (ob) { ob.sortable = true; E._ad = true; } };
    const toFront = (g, o) => { const S = o._stage; if (S && S.front && g.parentNode !== S.front) S.front.appendChild(g); };
    const radial = (defs, id, stops) => { const gr = el("radialGradient", { id }, defs); for (const [of, c, a] of stops) el("stop", { offset: of, "stop-color": c, "stop-opacity": a }, gr); return `url(#${id})`; };
    // a flame tongue (base centre cx, base y, half width bw, height hh, sway px)
    const tongueC = (cx, base, bw, hh, sway) => { const tx = cx + sway * 1.6, ty = base - hh; return `M${r1(cx - bw)},${r1(base)} C${r1(cx - bw * 1.25)},${r1(base - hh * 0.45)} ${r1(cx - bw * 0.3 + sway * 0.6)},${r1(base - hh * 0.62)} ${r1(tx - bw * 0.35)},${r1(base - hh * 0.86)} Q${r1(tx - bw * 0.05)},${r1(base - hh * 1.02)} ${r1(tx)},${r1(ty)} C${r1(tx + bw * 0.1)},${r1(base - hh * 0.8)} ${r1(cx + bw * 0.55 + sway * 0.4)},${r1(base - hh * 0.66)} ${r1(cx + bw * 0.7)},${r1(base - hh * 0.42)} C${r1(cx + bw * 1.2)},${r1(base - hh * 0.25)} ${r1(cx + bw * 1.05)},${r1(base - hh * 0.05)} ${r1(cx + bw)},${r1(base)} Z`; };

    // ================================================================ (1) swat_truck — the dark-blue armoured police truck (side view)
    // { type: "vehicle", kind: "swat_truck", id, x, y (wheels on the ground), s?, face? (1 = nose right), color? (#1f3150; Hale's convoy:
    //   matte grey "#3d4247"), moves, run, lights, hazard, tilt + pivot, beacon?: true | [[t0, t1]] (the red / blue light bar),
    //   hatch?: [[t, 0..1]] (roof hatch lid), rear?: [[t, 0..1]] (the rear doors swing out), rock?: amount | [[t, amount]] (thumps of a herd
    //   against its side: 1 ≈ ±1°), soot?: 0..1 | [[t, v]] (scorched black, the airport fire), laptop?: true | [[t0, t1]] (the screen
    //   glowing on the dash, behind the windscreen), reverse?: [[t0, t1]] (white reversing lamps) }
    // Seats: driver, passenger, back, back2 (seated, heads in the small armoured windows), hatch (standing up through the roof hatch:
    // waist hidden by the roof), roof (standing on the roof, drawn in front), rear (standing at the open rear doors, in front), step.
    const swThump = (t, seed) => aaThump(t, seed);
    VEH.swat_truck = { L: 360, color: "#1f3150", wheels: [[-112, 28], [118, 28]], glassFill: "#151b24", glassAlpha: 0.9, vib: 0.55,
      seats: { driver: [40, -60], passenger: [16, -60], back: [-52, -62], back2: [-102, -62], hatch: [-58, -110], roof: [-128, -160], rear: [-208, 0], step: [-176, 0] },
      front: ["roof", "rear", "step"], seatPose: { driver: "sit_chair", passenger: "sit_chair", back: "sit_chair", back2: "sit_chair", hatch: "stand", roof: "stand", rear: "stand", step: "stand" },
      body: "M-180,-34 L-180,-150 Q-180,-160 -170,-160 L58,-160 Q66,-160 70,-154 L104,-120 L160,-114 Q174,-112 176,-100 L178,-34 Z",
      glass: "M20,-150 L56,-150 Q60,-150 60,-146 L60,-122 Q60,-118 56,-118 L20,-118 Q16,-118 16,-122 L16,-146 Q16,-150 20,-150 Z M66,-151 L72,-151 L100,-121 L66,-121 Z M-122,-144 L-96,-144 L-96,-128 L-122,-128 Z M-68,-144 L-42,-144 L-42,-128 L-68,-128 Z",
      hatchAt: [-86, -34, -160], light: [174, -82], exhaust: [-176, -30], pivot: [0, 0],
      rock(o, t) { const amt = typeof o.rock === "number" ? o.rock : keyAt(o.rock, t, 0); return amt ? amt * 1.15 * swThump(t, "sw" + (o.id || "")) : 0; },
      pivotAt(a) { return a > 0 ? [146, 0] : [-142, 0]; },
      make(V, o, P) {
        const B = V.body, col = o.color || this.color, dark = shadeHex(col, 0.66), lite = shadeHex(col, 1.35), id = sid(o.id, "sw") + Math.round((o.x || 0) * 10);
        // wheel arches (dark, under the wheels), armour seams, bolts, doors, steps, ram, rails
        el("path", { d: "M-150,-34 A38,38 0 0 1 -74,-34 Z M80,-34 A38,38 0 0 1 156,-34 Z", fill: "#111417", stroke: INK, "stroke-width": 2 }, B);
        // the rear face (owner 2026-11-17, H2-E036: "the SWAT truck has no rear door"): a narrow 3/4 strip of the back behind the side,
        // with the two rear doors — centre split, small armoured windows, handles, hinges — and the step under them
        P("M-180,-160 L-208,-154 L-208,-40 L-180,-34 Z", shadeHex(col, 0.74), 2.2);
        el("path", { d: "M-194,-157 L-194,-37", stroke: INK, "stroke-width": 2 }, B);
        P("M-205,-142 L-197,-143.5 L-197,-128 L-205,-127 Z M-191,-144.5 L-183,-146 L-183,-130 L-191,-129 Z", "#151b24", 1.2);
        P("M-199,-97 L-196,-97.4 L-196,-88 L-199,-87.6 Z M-192,-98 L-189,-98.4 L-189,-89 L-192,-88.6 Z", "#0f1215", 1);
        P("M-210,-138 L-207,-138 L-207,-128 L-210,-128 Z M-210,-70 L-207,-70 L-207,-60 L-210,-60 Z", "#2a2e33", 1);
        P("M-214,-38 L-180,-33 L-180,-27 L-216,-32 Z", "#2a2d31", 1.6);
        P("M-180,-50 L178,-50 L178,-34 L-180,-34 Z", dark, 2);
        el("path", { d: "M-176,-98 L174,-98 M8,-156 L8,-50 M68,-150 L68,-50 M-28,-158 L-28,-50 M-150,-158 L-150,-50", fill: "none", stroke: dark, "stroke-width": 2 }, B);
        let bolts = ""; for (let x = -172; x < 172; x += 16) bolts += `M${x},-102 l0.01,0 M${x},-55 l0.01,0 `;
        el("path", { d: bolts, stroke: shadeHex(col, 0.5), "stroke-width": 3.2, "stroke-linecap": "round" }, B);
        P("M50,-92 L62,-92 L62,-87 L50,-87 Z M-20,-92 L-8,-92 L-8,-87 L-20,-87 Z", "#0f1215", 1.2); // door handles
        for (const cx of [-108, -55]) { el("circle", { cx, cy: -110, r: 4.2, fill: "#2a2e33", stroke: INK, "stroke-width": 1.4 }, B); } // gun-port plugs
        P("M4,-34 L74,-34 L74,-28 L4,-28 Z", "#2a2d31", 1.6); // running board
        P("M176,-90 L194,-92 L198,-36 L176,-34 Z", "#26292d", 2.2); el("path", { d: "M180,-78 L194,-79 M180,-62 L195,-62 M181,-46 L196,-47", stroke: "#4a4f55", "stroke-width": 2 }, B); // ram bumper
        P("M-190,-46 L-180,-46 L-180,-32 L-190,-32 Z", "#26292d", 1.6); // rear bumper
        el("path", { d: "M-150,-160 L-150,-166 L30,-166 L30,-160 M-100,-166 L-100,-160 M-40,-166 L-40,-160", fill: "none", stroke: INK, "stroke-width": 3 }, B); // roof rail
        el("path", { d: "M-6,-160 L-12,-206", stroke: INK, "stroke-width": 2 }, B); // antenna
        P("M74,-142 L86,-144 L88,-128 L76,-126 Z", "#1a1d21", 1.6); // mirror
        P("M66,-156 L74,-156 L74,-150 L66,-150 Z", "#d8dde0", 1.4); // spot lamp
        // the light bar on the cab roof: red (left) + blue (right)
        P("M18,-170 L60,-170 L60,-160 L18,-160 Z", "#2b2f34", 1.8);
        const hd = el("defs", {}, B);
        V.swLamp = [["#8a1f1a", "#ff4a3a", 22], ["#1f3f8f", "#5aa8ff", 40]].map(([c0, c1, x0], i) => ({ c0, c1, halo: el("circle", { cx: x0 + 9, cy: -173, r: 26, fill: radial(hd, id + "h" + i, [[0, c1, 0.9], [0.45, c1, 0.35], [1, c1, 0]]), opacity: 0 }, B), lamp: el("path", { d: `M${x0},-178 L${x0 + 18},-178 L${x0 + 18},-169 L${x0},-169 Z`, fill: c0, stroke: INK, "stroke-width": 1.6 }, B) }));
        // reversing lamps
        V.swRev = el("circle", { cx: -178, cy: -66, r: 16, fill: "#fffbe6", opacity: 0 }, B); el("path", { d: "M-182,-70 L-177,-70 L-177,-61 L-182,-61 Z", fill: "#e9ecec", stroke: INK, "stroke-width": 1.2 }, B);
        el("path", { d: "M-182,-84 L-177,-84 L-177,-75 L-182,-75 Z", fill: "#9a2a22", stroke: INK, "stroke-width": 1.2 }, B);
        // the laptop on the dash (seen through the windscreen)
        V.swLap = el("g", { opacity: 0 }, B);
        el("ellipse", { cx: 78, cy: -130, rx: 11, ry: 8, fill: "#8fd8ff", opacity: 0.3 }, V.swLap);
        el("path", { d: "M70,-136 L80,-137 L81,-125 L71,-124 Z", fill: "#bfeaff", stroke: INK, "stroke-width": 1 }, V.swLap);
        el("path", { d: "M72,-133 L79,-134 M72,-130 L78,-131 M72,-127 L79,-128", stroke: "#3b6f90", "stroke-width": 0.8 }, V.swLap);
        // rear doors: the doorway sliver + the near leaf swinging out (its pale inner face)
        // (2026-11-17) the doorway fills the rear face: dark inside, a bench and the far wall's dim edge show through
        V.swRearIn = el("g", { opacity: 0 }, B);
        el("path", { d: "M-182,-156 L-206,-151 L-206,-42 L-182,-37 Z", fill: "#0e1114", stroke: INK, "stroke-width": 1.6 }, V.swRearIn);
        el("path", { d: "M-204,-80 L-184,-78 L-184,-72 L-204,-74 Z", fill: "#2b3138" }, V.swRearIn);
        el("path", { d: "M-186,-150 L-186,-40", stroke: "#2b3138", "stroke-width": 2 }, V.swRearIn);
        V.swLeaf = el("path", { fill: shadeHex(col, 1.18), stroke: INK, "stroke-width": 2.2, "stroke-linejoin": "round", opacity: 0 }, B);
        // soot: dark scorch clipped to the body
        const cid = id + "c", cp = el("clipPath", { id: cid }, el("defs", {}, B)); el("path", { d: this.body }, cp);
        V.swSoot = el("g", { "clip-path": `url(#${cid})`, opacity: 0 }, B);
        const r = rng(hash(id + "soot"));
        el("rect", { x: -190, y: -170, width: 380, height: 140, fill: "#121212", opacity: 0.45 }, V.swSoot);
        for (let i = 0; i < 16; i++) el("ellipse", { cx: r1(-180 + r() * 360), cy: r1(-150 + r() * 110), rx: r1(20 + r() * 40), ry: r1(10 + r() * 22), fill: "#0b0b0b", opacity: r3(0.35 + r() * 0.4) }, V.swSoot);
        for (let i = 0; i < 9; i++) { const x = -170 + r() * 330; el("path", { d: `M${r1(x)},-160 C${r1(x + 6)},-140 ${r1(x - 4)},-128 ${r1(x + 3)},-108`, stroke: "#0b0b0b", "stroke-width": r1(4 + r() * 6), fill: "none", opacity: 0.5 }, V.swSoot); }
        void lite;
      },
      draw(V, o, t, k) {
        const amt = typeof o.rock === "number" ? o.rock : keyAt(o.rock, t, 0), jy = amt ? -amt * 1.4 * Math.abs(swThump(t, "sw" + (o.id || ""))) : 0;
        if (jy) V.body.setAttribute("transform", `translate(0,${(k.vib + jy).toFixed(2)})`);
        const bOn = onC(o.beacon, t), ph = (t * 3) % 1;
        V.swLamp.forEach((L, i) => { const lit = bOn && (i === 0 ? ph < 0.5 : ph >= 0.5); L.lamp.setAttribute("fill", lit ? L.c1 : L.c0); L.halo.setAttribute("opacity", lit ? 0.85 : 0); });
        V.swRev.setAttribute("opacity", onC(o.reverse, t) ? 0.55 : 0);
        V.swLap.setAttribute("opacity", onC(o.laptop, t) ? r3(0.92 + 0.08 * Math.sin(t * 7)) : 0);
        const v = clamp(kvC(o.rear, t, 0), 0, 1), w = 44 * smooth(v);
        V.swRearIn.setAttribute("opacity", v > 0.02 ? 1 : 0); V.swLeaf.setAttribute("opacity", v > 0.02 ? 1 : 0);
        // the leaf hangs on the rear face's outer edge and swings out (its pale inner face + small window)
        V.swLeaf.setAttribute("d", `M-208,-154 L${r1(-208 - w)},${r1(-150 + 5 * v)} L${r1(-208 - w)},${r1(-46 - 5 * v)} L-208,-40 Z M${r1(-208 - w * 0.75)},${r1(-141 + 4 * v)} L${r1(-208 - w * 0.3)},${r1(-142 + 2 * v)} L${r1(-208 - w * 0.3)},${r1(-127 + 2 * v)} L${r1(-208 - w * 0.75)},${r1(-126 + 4 * v)} Z`);
        V.swSoot.setAttribute("opacity", r3(clamp(kvC(o.soot, t, 0), 0, 1)));
      },
    };

    // ================================================================ (2) box_truck `view: "rear"` — the box lorry seen tail-on
    // { type: "vehicle", kind: "box_truck", view: "rear", id, x, y (tyres on the ground), s?, color? (#eceeed), moves (into the depth:
    //   the plate's scale shrinks it), shutter?: [[t, 0..1]] (the roller shutter: 1 = rolled up, the box open), load?: "crates" | "sacks"
    //   | "mixed" | false (the white blue-sealed crates + rice sacks inside), lamp?: true (a weak ceiling lamp inside), lights?: [[t0, t1]]
    //   (tail lamps), brake?: [[t0, t1]] (bright), tilt: [[t, deg]] + pivot: [±82, 0] (tipping onto its side: + = to the right), split?: t
    //   (the box bursts: cracks, the shutter pops, crates + sacks spill out and slide, rice fans out, dust), spill?: { n? (9), sacks? (4),
    //   dir? (±1, default the tip side), reach? (px, 260), drop? (px below the wheels where they land, 30) }, seed? }
    // Seats (rear view): tail (standing on the box floor at the tailgate), in1 / in2 (inside, left / right), floor (sitting on the box
    // floor: sit_floor — Rhea tied), hang (hanging on the tailgate, climbing in: drawn in front, climb_hold). Side view: unchanged.
    const BT = VEH.box_truck;
    if (BT && !BT.make && !BT.draw) {
      const BTR = { tail: [0, -54], in1: [-36, -62], in2: [36, -62], floor: [-34, -56], hang: [0, -8] };
      BT.front = ["hang"];
      BT.seats = { ...BT.seats, tail: [-236, -36], in1: [-196, -40], in2: [-160, -40], floor: [-200, -38], hang: [-240, 0] }; // side view: at the back end (the rear view uses seatFor)
      BT.seatPose = { floor: "sit_floor", hang: "climb_hold" };
      BT.seatFor = (o, sk) => (o.view === "rear" ? BTR[sk] || BTR.tail : null);
      const crateAt = (G, x, y, k, seal) => { // a white cold crate (bottom-centre x, y, size k)
        const w = 18 * k, h = 13 * k;
        el("path", { d: `M${r1(x - w / 2)},${r1(y - h)} L${r1(x + w / 2)},${r1(y - h)} L${r1(x + w / 2)},${r1(y)} L${r1(x - w / 2)},${r1(y)} Z`, fill: "#f2f3f0", stroke: INK, "stroke-width": 1.2 }, G);
        el("path", { d: `M${r1(x - w / 2)},${r1(y - h * 0.78)} L${r1(x + w / 2)},${r1(y - h * 0.78)}`, stroke: "#b9bdbf", "stroke-width": 0.8 }, G);
        el("path", { d: `M${r1(x)},${r1(y - h)} L${r1(x)},${r1(y - h * 0.45)}`, stroke: seal, "stroke-width": r1(1.8 * k) }, G);
        el("circle", { cx: r1(x), cy: r1(y - h * 0.42), r: r1(1.9 * k), fill: seal, stroke: INK, "stroke-width": 0.6 }, G);
      };
      const sackAt = (G, x, y, k) => el("path", { d: `M${r1(x - 11 * k)},${r1(y)} C${r1(x - 13 * k)},${r1(y - 9 * k)} ${r1(x - 8 * k)},${r1(y - 13 * k)} ${r1(x)},${r1(y - 12 * k)} C${r1(x + 9 * k)},${r1(y - 13 * k)} ${r1(x + 13 * k)},${r1(y - 8 * k)} ${r1(x + 11 * k)},${r1(y)} Z`, fill: "#d9cfae", stroke: INK, "stroke-width": 1.1 }, G);
      BT.make = function (V, o) {
        if (o.view !== "rear") return;
        const B = V.body, col = o.color || "#eceeed", seal = o.seal || "#1e7bff", id = sid(o.id, "bt") + Math.round((o.x || 0) * 10);
        Array.from(B.children || B.childNodes || []).forEach((n) => n.setAttribute && n.setAttribute("opacity", 0));
        const kids = Array.from((V.inner && (V.inner.children || V.inner.childNodes)) || []); if (kids[0] && kids[0].setAttribute) kids[0].setAttribute("rx", 96);
        // the inside of the box (back layer, behind the riders)
        V.back = el("g", {}, null); V.backIn = el("g", {}, V.back); const BI = V.backIn;
        el("path", { d: "M-64,-198 L64,-198 L44,-180 L-44,-180 Z", fill: "#2a2d31" }, BI);
        el("path", { d: "M-64,-198 L-44,-180 L-44,-86 L-64,-58 Z", fill: "#4c5258" }, BI);
        el("path", { d: "M64,-198 L44,-180 L44,-86 L64,-58 Z", fill: "#41474c" }, BI);
        el("path", { d: "M-44,-180 L44,-180 L44,-86 L-44,-86 Z", fill: "#596067" }, BI);
        el("path", { d: "M-64,-58 L-44,-86 L44,-86 L64,-58 Z", fill: "#6e757b" }, BI);
        el("path", { d: "M-54,-190 L-54,-72 M54,-190 L54,-72 M-44,-150 L44,-150", stroke: "#363b40", "stroke-width": 1.4 }, BI);
        V.btLamp = el("g", { opacity: o.lamp ? 1 : 0 }, BI);
        el("ellipse", { cx: 0, cy: -170, rx: 46, ry: 26, fill: "#fff2c4", opacity: 0.22 }, V.btLamp); el("path", { d: "M-8,-182 L8,-182 L8,-178 L-8,-178 Z", fill: "#fff6d8", stroke: INK, "stroke-width": 1 }, V.btLamp);
        const ld = o.load === undefined ? "mixed" : o.load;
        if (ld && ld !== "sacks") { for (const [x, y, k] of [[-30, -86, 0.8], [-12, -86, 0.8], [6, -86, 0.8], [24, -86, 0.8], [-21, -96.4, 0.8], [-3, -96.4, 0.8], [15, -96.4, 0.8], [-52, -62, 1], [-52, -75, 1], [-34, -64, 0.95]]) crateAt(BI, x, y, k, seal); }
        if (ld && ld !== "crates") { for (const [x, y, k] of [[46, -62, 1], [36, -64, 0.95], [50, -73, 0.95], [40, -76, 0.9], [30, -86, 0.8]]) sackAt(BI, x, y, k); }
        // the rear face (frame round the opening), sill, bumper, lamps, tyres, mirrors
        const F = el("g", {}, B); V.btF = F;
        el("path", { d: "M-76,-206 L76,-206 L76,-52 L-76,-52 Z M-64,-196 L-64,-58 L64,-58 L64,-196 Z", fill: col, "fill-rule": "evenodd", stroke: INK, "stroke-width": 2.6, "stroke-linejoin": "round" }, F);
        el("path", { d: "M-78,-211 L78,-211 L76,-204 L-76,-204 Z", fill: shadeHex(col, 0.8), stroke: INK, "stroke-width": 2 }, F);
        el("path", { d: "M-70,-200 L-70,-56 M70,-200 L70,-56", stroke: shadeHex(col, 0.72), "stroke-width": 2.4 }, F);
        el("path", { d: "M-70,-58 L70,-58 L70,-50 L-70,-50 Z", fill: "#8c9196", stroke: INK, "stroke-width": 1.6 }, F);
        el("path", { d: "M-60,-40 L60,-40 L60,-22 L-60,-22 Z", fill: "#1b1d20" }, F);
        el("path", { d: "M-82,-49 L82,-49 L82,-39 L-82,-39 Z", fill: "#2e3134", stroke: INK, "stroke-width": 1.8 }, F);
        el("path", { d: "M-24,-37 L24,-37 L24,-31 L-24,-31 Z", fill: "#6a7076", stroke: INK, "stroke-width": 1.2 }, F);
        for (const sx of [-1, 1]) {
          el("path", { d: `M${-80 * sx},-46 L${-44 * sx},-46 L${-44 * sx},0 L${-80 * sx},0 Z`, fill: "#202224", stroke: INK, "stroke-width": 2, "stroke-linejoin": "round" }, F);
          el("path", { d: `M${-62 * sx},-44 L${-62 * sx},-2`, stroke: "#3a3d40", "stroke-width": 1.6 }, F);
          el("path", { d: `M${-76 * sx},-150 L${-90 * sx},-152 M${-95 * sx},-162 L${-88 * sx},-162 L${-88 * sx},-134 L${-95 * sx},-134 Z`, fill: "#26292c", stroke: INK, "stroke-width": 2 }, F);
        }
        V.btLamps = [-1, 1].map((sx) => ({ halo: el("circle", { cx: 70 * sx, cy: -66, r: 18, fill: "#ff3b2f", opacity: 0 }, F), lamp: el("path", { d: `M${r1(66 * sx - 5)},-74 L${r1(66 * sx + 5)},-74 L${r1(66 * sx + 5)},-60 L${r1(66 * sx - 5)},-60 Z`, fill: "#8a1f1a", stroke: INK, "stroke-width": 1.2 }, F) }));
        // the roller shutter (clipped to the opening)
        const cid = id + "sh", cp = el("clipPath", { id: cid }, el("defs", {}, F)); el("path", { d: "M-64,-196 L64,-196 L64,-58 L-64,-58 Z" }, cp);
        const SG = el("g", { "clip-path": `url(#${cid})` }, F);
        V.btShut = el("path", { fill: shadeHex(col, 0.93), stroke: INK, "stroke-width": 1.6 }, SG);
        V.btSlats = el("path", { fill: "none", stroke: shadeHex(col, 0.7), "stroke-width": 1.4 }, SG);
        V.btBar = el("path", { fill: "none", stroke: "#4a4f55", "stroke-width": 4, "stroke-linecap": "round" }, SG);
        // split cracks
        V.btCrack = el("path", { d: "M-76,-150 L-68,-142 L-74,-130 L-66,-118 L-73,-104 M76,-188 L68,-176 L75,-166 L67,-150 M-40,-206 L-30,-198 L-18,-205 L-4,-197 L10,-206 L24,-198 M-76,-90 L-68,-84 L-75,-74", fill: "none", stroke: "#1b1d20", "stroke-width": 2.6, "stroke-linejoin": "round", opacity: 0 }, F);
        // the spill: crates + sacks in STAGE space (in front of the truck), dust
        if (o.split != null) {
          const SP = o.spill || {}, r = rng(hash(id + "spill" + (o.seed ?? 0))), n = SP.n ?? 9, ns = SP.sacks ?? 4;
          V.btSp = el("g", {}, V.g.parentNode);
          const dg = radial(el("defs", {}, V.btSp), id + "dg", [[0, "#c4bcad", 0.85], [0.6, "#b9b2a4", 0.5], [1, "#b0a998", 0]]);
          V.btDust = Array.from({ length: 16 }, (_, i) => ({ c: el("circle", { fill: dg, opacity: 0 }, V.btSp), u: r(), v: r(), d: i * 0.03 }));
          V.btPcs = Array.from({ length: n + ns }, (_, i) => {
            const sack = i >= n, G = el("g", { opacity: 0 }, V.btSp);
            if (sack) sackAt(G, 0, 6, 1); else crateAt(G, 0, 6.5, 1, seal);
            const rice = sack ? el("ellipse", { fill: "#f4f1e6", stroke: "#d8d2bf", "stroke-width": 0.8, opacity: 0 }, V.btSp) : null;
            return { G, sack, rice, u: r() * 2 - 1, h: r(), sp: (r() - 0.5) * 720, del: r() * 0.35, reach: 0.35 + r() * 0.65, dz: r(), side: (r() - 0.5) * 0.6 };
          });
        }
      };
      BT.draw = function (V, o, t, k) {
        if (o.view !== "rear") return;
        V.wheels.forEach((wh) => wh.w.setAttribute("opacity", 0)); V.light.setAttribute("opacity", 0); V.glow.setAttribute("opacity", 0); V.haz.forEach((H) => { H.lamp.setAttribute("opacity", 0); H.halo.setAttribute("opacity", 0); });
        V.back.setAttribute("transform", `${V.g.getAttribute("transform") || ""} ${V.body.getAttribute("transform") || ""}`); V.back.setAttribute("opacity", k.on ? 1 : 0);
        const sp = o.split, popped = sp != null && t >= sp, pv = popped ? smooth(clamp((t - sp) / 0.18, 0, 1)) : 0;
        const v = Math.max(clamp(kvC(o.shutter, t, 0), 0, 1), pv), yb = -196 + 138 * (1 - v);
        V.btShut.setAttribute("d", v < 0.995 ? `M-64,-200 L64,-200 L64,${r1(yb)} L-64,${r1(yb)} Z` : "");
        let sl = ""; for (let y = yb - 10; y > -196; y -= 10) sl += `M-64,${r1(y)} L64,${r1(y)} `; V.btSlats.setAttribute("d", v < 0.995 ? sl : "");
        V.btBar.setAttribute("d", v < 0.995 ? `M-64,${r1(yb - 1)} L64,${r1(yb - 1)} M-8,${r1(yb - 4)} L8,${r1(yb - 4)}` : "");
        const br = onC(o.brake, t), li = onC(o.lights, t) || br;
        V.btLamps.forEach((L) => { L.lamp.setAttribute("fill", br ? "#ff6a5a" : li ? "#d8392c" : "#8a1f1a"); L.halo.setAttribute("opacity", br ? 0.5 : li ? 0.22 : 0); });
        V.btCrack.setAttribute("opacity", popped ? 1 : 0);
        if (!V.btSp) return;
        // spill origin = the opening, carried by the vehicle's pose at the split
        const M = VEH.box_truck, { a, pv: piv } = vehTilt(M, o, sp), [X, Y] = tractorAt(o, sp), S = o._stage || CUR, s = o.s || (S ? scaleAt(S.plate, Y, M13() ? X : undefined) : 1), f = o.face || 1, ra = a * D2R;
        const toStage = (q) => { const dx = q[0] - piv[0], dy = q[1] - piv[1], qx = piv[0] + dx * Math.cos(ra) - dy * Math.sin(ra), qy = piv[1] + dx * Math.sin(ra) + dy * Math.cos(ra); return [X + f * s * qx, Y + s * qy]; };
        const SP = o.spill || {}, dir = SP.dir ?? (a > 0.5 ? 1 : a < -0.5 ? -1 : 1), reach = (SP.reach ?? 260), gY = Y + (SP.drop ?? 30) * s;
        V.btPcs.forEach((P) => {
          const tau = t - sp - P.del;
          if (!k.on || tau < 0) { P.G.setAttribute("opacity", 0); if (P.rice) P.rice.setAttribute("opacity", 0); return; }
          const o0 = toStage([P.u * 52, -70 - P.h * 90]), x1 = o0[0] + dir * reach * P.reach + P.side * 120 * s, y1 = gY + P.dz * 14 * s;
          const T = 0.55, u = clamp(tau / T, 0, 1), slide = tau > T ? 1 - Math.exp(-(tau - T) * 5) : 0;
          const x = lerp(o0[0], x1, u) + dir * 40 * s * slide, y = lerp(o0[1], y1, u * u) - 90 * s * Math.sin(Math.PI * u) * 0.6;
          const sp0 = P.sack ? P.sp * 0.4 : P.sp, rotT = sp0 * T, tgt = P.sack ? rotT * 0.2 : Math.round(rotT / 90) * 90, rot = tau < T ? sp0 * tau : lerp(rotT, tgt, smooth(clamp((tau - T) / 0.22, 0, 1)));
          P.G.setAttribute("opacity", 1); P.G.setAttribute("transform", `translate(${r1(x)},${r1(y)}) rotate(${r1(rot)}) scale(${r3(s * 1.15)})`);
          if (P.rice) { const g2 = clamp((tau - T) / 1.2, 0, 1); P.rice.setAttribute("cx", r1(x + dir * 18 * s * g2)); P.rice.setAttribute("cy", r1(y + 4 * s)); P.rice.setAttribute("rx", r1(3 + 13 * s * g2)); P.rice.setAttribute("ry", r1(1.5 + 3.5 * s * g2)); P.rice.setAttribute("opacity", g2 > 0 ? 0.95 : 0); }
        });
        V.btDust.forEach((D) => {
          const tau = t - sp - D.d; if (!k.on || tau < 0 || tau > 3) { D.c.setAttribute("opacity", 0); return; }
          const b = toStage([-80 + D.u * 160, -10]), up = 1 - Math.exp(-tau * 1.6);
          D.c.setAttribute("cx", r1(b[0] + (D.u - 0.5) * 160 * s * up)); D.c.setAttribute("cy", r1(gY - (20 + 70 * D.v) * s * up)); D.c.setAttribute("r", r1((18 + 40 * D.v) * s * (0.5 + up))); D.c.setAttribute("opacity", r3(0.9 * Math.min(1, tau / 0.12) * (1 - tau / 3)));
        });
      };
    }

    // ================================================================ (3) fuel_sheet — spilled jet fuel spreading, lit, a wall of fire
    // { type: "fuel_sheet", id, poly: [[x, y], …] (the sheet at full spread, measured on the plate), from: [x, y] (the source: the pits /
    //   the hose), at (it starts to run), dur? (4 s to fill the outline), persp? (0.45: how flat the ground is seen — y distances count
    //   ÷ persp, so it spreads wide, not tall), color? ("#3a4250"), alpha? (0.5), sheen?: true (rainbow film + drifting glints), edge?
    //   (0.06: wobble of the wet front), ignite?: { at, from? (default `from`), speed? (px/s along the ground, 520), h? (flame height in
    //   figure units at that spot, 1.5), w? (width factor, 1), n? (flame tongues, 80), smoke?: true, glow?: true, front?: true (the
    //   white-hot line racing ahead), die?: [t, dur] }, burnt?: true (the sheet goes black under the fire), flames?: "front" | "back",
    //   seed? }
    // The sheet lies on the ground (behind the actors); the flames, glow and smoke are drawn over them (`flames: "back"` = behind).
    // Crowd `kill: { fire: "<fuel_sheet id>", frac?, style?, fall?, fx? }` = each member drops when the fire front reaches it (members
    // never on the sheet live). OBJ.fuel_sheet.ignAt(o, x, y) = when the fire reaches that point (null = never).
    const fsK = (o) => o.persp ?? 0.45;
    const fsDist = (o, a, b) => Math.hypot(b[0] - a[0], (b[1] - a[1]) / fsK(o));
    const fsFrom = (o) => o.from || (() => { const b = bboxC(o.poly); return [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]; })();
    const fsRmax = (o, c) => Math.max(...o.poly.map((p) => fsDist(o, c, p))) * 1.04;
    const fsR = (o, t) => { const u = clamp((t - (o.at ?? 0)) / (o.dur ?? 4), 0, 1); return fsRmax(o, fsFrom(o)) * (1 - (1 - u) * (1 - u)); };
    const fsWetAt = (o, p) => { const R = fsRmax(o, fsFrom(o)), d = fsDist(o, fsFrom(o), p) / R; return d >= 1 ? 1e9 : (o.at ?? 0) + (1 - Math.sqrt(1 - d)) * (o.dur ?? 4); };
    const fsIgnAt = (o, p) => { const I = o.ignite; if (!I || !inPolyC(o.poly, p[0], p[1])) return null; const f = I.from || fsFrom(o); return Math.max(I.at + fsDist(o, f, p) / (I.speed ?? 520), fsWetAt(o, p) + 0.05); };
    const fsBlob = (c, R, k, edge, ph, t) => { const n = 60, P = []; for (let i = 0; i < n; i++) { const th = (i / n) * Math.PI * 2, rr = R * (1 + edge * (0.6 * Math.sin(3 * th + ph) + 0.4 * Math.sin(7 * th + ph * 2.3 + t * 0.6))); P.push([c[0] + Math.cos(th) * rr, c[1] + Math.sin(th) * rr * k]); } return polyD(P); };
    OBJ.fuel_sheet = {
      ignAt: (o, x, y) => fsIgnAt(o, [x, y]),
      make(g, o, id) {
        const S = o._stage, E = {}, u = sid(id, "fs"), defs = el("defs", {}, g), r = rng(hash(u + (o.seed ?? 0))), bb = bboxC(o.poly);
        E.bb = bb;
        el("path", { d: polyD(o.poly) }, el("clipPath", { id: u + "p" }, defs));
        E.blobC = el("path", { d: "M0,0" }, el("clipPath", { id: u + "b" }, defs));
        E.fireC = el("path", { d: "M0,0" }, el("clipPath", { id: u + "f" }, defs));
        const lg = el("linearGradient", { id: u + "rb", x1: 0, y1: 0, x2: 1, y2: 0.25, spreadMethod: "reflect" }, defs);
        [["#ff6ad5", 0], ["#ffd45a", 0.2], ["#6affb4", 0.4], ["#5ab4ff", 0.6], ["#b06aff", 0.8], ["#ff6ad5", 1]].forEach(([c, of]) => el("stop", { offset: of, "stop-color": c, "stop-opacity": 0.55 }, lg));
        E.lg = lg;
        // motion 30 (H2-E018 fix pass E2; set-pieces.md "Fire on still water (motion 30)"): the sheet's edge is SOFT (the outline ∩ the
        // spread, ragged by noise and blurred — `soft?` px, 10; `ragged?` px, 26) and the sheen is a thin-film rainbow (oily swirls of
        // magenta / gold / green / cyan / violet drifting slowly) instead of a pink gradient wash
        const m30 = M30E(S); let G1, G2; E.m42 = !!(S && S.m42);
        if (m30) {
          const pad = 90, reg = { filterUnits: "userSpaceOnUse", x: bb[0] - pad, y: bb[1] - pad, width: bb[2] - bb[0] + 2 * pad, height: bb[3] - bb[1] + 2 * pad };
          const sf = el("filter", { id: u + "sf", ...reg }, defs);
          el("feTurbulence", { type: "fractalNoise", baseFrequency: "0.011 0.03", numOctaves: 2, seed: (o.seed ?? 0) + 3, result: "n" }, sf);
          el("feDisplacementMap", { in: "SourceGraphic", in2: "n", scale: o.ragged ?? 26, xChannelSelector: "R", yChannelSelector: "G", result: "d" }, sf);
          el("feGaussianBlur", { in: "d", stdDeviation: o.soft ?? 10 }, sf);
          const mk = el("mask", { id: u + "sm", maskUnits: "userSpaceOnUse", x: reg.x, y: reg.y, width: reg.width, height: reg.height }, defs);
          el("path", { d: polyD(o.poly), fill: "#fff", "clip-path": `url(#${u}b)` }, el("g", { filter: `url(#${u}sf)` }, mk));
          G1 = el("g", { mask: `url(#${u}sm)` }, g); G2 = el("g", {}, G1);
          if (o.sheen !== false) {
            const ir = el("filter", { id: u + "ir", ...reg }, defs);
            el("feTurbulence", { type: "fractalNoise", baseFrequency: "0.0042 0.013", numOctaves: 2, seed: (o.seed ?? 0) + 11, result: "t" }, ir);
            E.irOff = el("feOffset", { in: "t", dx: 0, dy: 0, result: "o" }, ir);
            el("feColorMatrix", { in: "o", type: "matrix", values: "3.2 0 0 0 -1.1 3.2 0 0 0 -1.1 3.2 0 0 0 -1.1 0 0 0 0 1", result: "s" }, ir);
            const ct = el("feComponentTransfer", { in: "s" }, ir);
            el("feFuncR", { type: "table", tableValues: "1 0.4 0.22 0.95 0.3 0.3 1 0.45" }, ct);
            el("feFuncG", { type: "table", tableValues: "0.4 0.95 0.45 0.3 0.92 0.4 0.32 0.9" }, ct);
            el("feFuncB", { type: "table", tableValues: "0.6 0.3 1 0.45 0.35 1 0.5 0.3" }, ct);
            E.ir30 = el("rect", { x: reg.x, y: reg.y, width: reg.width, height: reg.height, fill: "#fff", filter: `url(#${u}ir)`, opacity: o.sheen === "strong" ? 0.25 : 0.17 }, G2);
          }
        } else { G1 = el("g", { "clip-path": `url(#${u}p)` }, g); G2 = el("g", { "clip-path": `url(#${u}b)` }, G1); }
        E.G = G1;
        el("rect", { x: bb[0] - 20, y: bb[1] - 20, width: bb[2] - bb[0] + 40, height: bb[3] - bb[1] + 40, fill: o.color || "#434a55", opacity: o.alpha ?? 0.42 }, G2);
        if (E.ir30) G2.appendChild(E.ir30); // the rainbow film over the dark sheet
        E.sheen = o.sheen === false || m30 ? null : el("rect", { x: bb[0] - 20, y: bb[1] - 20, width: bb[2] - bb[0] + 40, height: bb[3] - bb[1] + 40, fill: `url(#${u}rb)`, opacity: o.sheen === "strong" ? 0.3 : 0.15 }, G2);
        E.glints = o.sheen === false ? [] : Array.from({ length: 14 }, () => ({ e: el("ellipse", { fill: "#ffffff", opacity: 0 }, G2), x: bb[0] + r() * (bb[2] - bb[0]), y: bb[1] + r() * (bb[3] - bb[1]), ph: r() * 6, w: 10 + r() * 30 }));
        E.edgeL = el("path", { fill: "none", stroke: "#20242b", "stroke-width": 3, opacity: 0.4 }, G2);
        if (M13() && o.burnt !== false) { // M13: the char after the fire — a soft, uneven edge (the outline warped by noise + blurred, outside the
          // sheet's hard clip), blotchy (darker scorch, grey ash), its tone from the sheet's `color`; `char: { color?, alpha? (0.72), soft? (18 px), ragged? (120 px) }`
          const C = o.char || {}, mixH = (a, b, k) => { const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16), ch = (v, sh) => (v >> sh) & 255, m = (sh) => Math.round(ch(pa, sh) * (1 - k) + ch(pb, sh) * k); return "#" + ((1 << 24) | (m(16) << 16) | (m(8) << 8) | m(0)).toString(16).slice(1); };
          const cc = C.color || mixH(/^#[0-9a-f]{6}$/i.test(o.color || "") ? o.color : "#434a55", "#0e0e0f", 0.7), pad = 260;
          const F = el("filter", { id: u + "cf", filterUnits: "userSpaceOnUse", x: bb[0] - pad, y: bb[1] - pad, width: bb[2] - bb[0] + 2 * pad, height: bb[3] - bb[1] + 2 * pad }, defs);
          el("feTurbulence", { type: "fractalNoise", baseFrequency: 0.009, numOctaves: 3, seed: (o.seed ?? 0) + 7, result: "n" }, F);
          el("feDisplacementMap", { in: "SourceGraphic", in2: "n", scale: C.ragged ?? 120, xChannelSelector: "R", yChannelSelector: "G", result: "d" }, F);
          el("feGaussianBlur", { in: "d", stdDeviation: C.soft ?? 18 }, F);
          const mk = el("mask", { id: u + "cm", maskUnits: "userSpaceOnUse", x: bb[0] - pad, y: bb[1] - pad, width: bb[2] - bb[0] + 2 * pad, height: bb[3] - bb[1] + 2 * pad }, defs);
          el("path", { d: polyD(o.poly), fill: "#fff", filter: `url(#${u}cf)` }, mk);
          const bl = el("filter", { id: u + "cb", x: "-60%", y: "-60%", width: "220%", height: "220%" }, defs); el("feGaussianBlur", { stdDeviation: 16 }, bl);
          E.c13 = el("g", { mask: `url(#${u}cm)`, opacity: 0 }, g);
          E.burnt = el("g", { "clip-path": `url(#${u}f)`, opacity: 0 }, E.c13);
          el("rect", { x: bb[0] - pad, y: bb[1] - pad, width: bb[2] - bb[0] + 2 * pad, height: bb[3] - bb[1] + 2 * pad, fill: cc, opacity: C.alpha ?? 0.72 }, E.burnt);
          const W = bb[2] - bb[0], Hh = bb[3] - bb[1], nB = Math.max(6, Math.round(W / 120));
          for (let i = 0; i < nB; i++) { const ash = i % 3 === 2; el("ellipse", { cx: bb[0] + r() * W, cy: bb[1] + r() * Hh, rx: (40 + r() * 90) * (ash ? 0.6 : 1), ry: (16 + r() * 34) * (ash ? 0.6 : 1), fill: ash ? "#77797b" : "#070708", opacity: ash ? 0.25 : 0.5, filter: `url(#${u}cb)` }, E.burnt); }
        } else {
        E.burnt = el("g", { "clip-path": `url(#${u}f)`, opacity: 0 }, G2);
        el("rect", { x: bb[0] - 20, y: bb[1] - 20, width: bb[2] - bb[0] + 40, height: bb[3] - bb[1] + 40, fill: "#16110d", opacity: 0.78 }, E.burnt);
        el("rect", { x: bb[0] - 20, y: bb[1] - 20, width: bb[2] - bb[0] + 40, height: bb[3] - bb[1] + 40, fill: "#ff6a1a", opacity: 0.16 }, E.burnt);
        }
        const I = o.ignite;
        if (I) {
          const FG = el("g", {}, g); if (o.flames !== "back") toFront(FG, o);
          const fd = el("defs", {}, FG);
          E.glow = I.glow === false ? null : el("ellipse", { fill: radial(fd, u + "gl", [[0, "#ffb347", 0.7], [0.5, "#ff6a1a", 0.32], [1, "#ff3a0a", 0]]), opacity: 0 }, FG);
          const FL = el("g", { "clip-path": `url(#${u}p)` }, FG);
          E.ring = I.front === false ? null : el("path", { fill: "none", stroke: "#ffd27a", "stroke-width": 16, "stroke-linejoin": "round", opacity: 0 }, el("g", { "clip-path": `url(#${u}b)` }, FL));
          // flame points inside the outline (seeded), far → near
          const n = I.n ?? 80, pts = []; let guard = 0;
          while (pts.length < n && guard++ < n * 60) { const x = bb[0] + r() * (bb[2] - bb[0]), y = bb[1] + r() * (bb[3] - bb[1]); if (inPolyC(o.poly, x, y)) pts.push([x, y]); }
          pts.sort((a, b) => a[1] - b[1]);
          // flames sorted with the figures in depth bands (default): a body in front of a band is drawn over its flames, one behind it
          // burns behind them; `flames: "front"` = every flame over the figures (one layer)
          const nb = o.flames === "front" || o.flames === "back" || !S || !S.objs ? 1 : Math.max(1, I.bands ?? 9), bh = (bb[3] - bb[1]) / nb;
          const bands = Array.from({ length: nb }, (_, k) => {
            if (nb === 1) return el("g", {}, FG);
            const bg = el("g", {}, null), z = bb[1] + (k + 1) * bh;
            S.objs.push({ o: { type: "__fs_band", z, _stage: S }, g: bg, E: {}, sortable: true });
            return bg;
          });
          // motion 30: a CONTINUOUS sheet of fire — rows of joined flame fringes across the whole lit area (one path per row and layer:
          // outline, outer, mid, core), each tongue lit when the front reaches it, surging tallest AT the front (a running wall of fire)
          // and settling to a low burning carpet behind it; a glowing bed on the sheet under them. `ignite.sheet: false` = units only.
          if (m30 && I.sheet !== false && M13()) {
            const rr = rng(hash(u + "r30")), K3 = F13.kit(fd, u + "r30"), Hcap = (yy, xx) => { const sc = S && S.plate ? scaleAt(S.plate, yy, xx) : 1; let h = (I.h ?? 1) * 100 * sc; if (I.hmax) h = Math.min(h, I.hmax); else if (S && S.m17) h = Math.min(h, 330); return h; };
            const lg30 = (id, st) => { const gr = el("linearGradient", { id, x1: 0, y1: 0, x2: 0, y2: 1 }, fd); st.forEach(([of, c, a]) => el("stop", { offset: of, "stop-color": c, "stop-opacity": a }, gr)); return `url(#${id})`; };
            const G30 = { o: lg30(u + "r30o", [[0, "#b02a10", 0.25], [0.2, "#d23c17", 0.75], [0.5, "#ef7224", 0.97], [1, "#ffac3a", 1]]), l: lg30(u + "r30l", [[0, "#8a200b", 0.1], [0.25, "#8a200b", 0.55], [1, "#8a200b", 0.85]]) }; // translucent tips
            const RL = bands.map((B) => { const L = { l: el("g", {}, B), o: el("g", {}, B), m: el("g", {}, B), c: el("g", { filter: K3.soft }, B) }; return L; });
            const y0 = bb[1], y1 = bb[3], xm = (bb[0] + bb[2]) / 2, rows = [];
            let yy = y0 + 2; const dyMin = (y1 - y0) / (I.rows ?? 42);
            while (yy <= y1) {
              const H = Hcap(yy, xm), dy = Math.max(dyMin, 4, H * 0.3), sp = Math.max(9, (bb[2] - bb[0]) / 220, H * 0.46 * (I.w ?? 1)), xs = [], ti = [], hv = [], ph = [], yj = [], wv = [], mg = [], pt = [], fq = [], tl = [];
              // the front is RAGGED: a smooth noise (± ~0.3 s) on each tongue's catch time, so the lit edge is never a clean ellipse
              const rag = (x, y2) => (Math.sin(x * 0.011 + y2 * 0.023 + 1.3) + 0.6 * Math.sin(x * 0.027 - y2 * 0.041 + 4.1) + 0.4 * Math.sin(x * 0.061 + y2 * 0.07)) * (I.ragged ?? 0.16);
              for (let x = bb[0] + sp * 0.5 * rr(); x <= bb[2]; x += sp * (0.75 + 0.5 * rr())) { const q = [x, yy]; yj.push((rr() - 0.5) * dy * 1.4); if (!inPolyC(o.poly, q[0], q[1])) { xs.push(x); ti.push(null); hv.push(0); ph.push(0); continue; } const t0 = fsIgnAt(o, q); xs.push(x); ti.push(t0 == null ? null : Math.max(I.at ?? 0, t0 + rag(x, yy) + (I.ragged ?? 0.16) * 1.1 + 0.08 * rr())); hv.push(0.38 + 0.8 * rr() * rr() + 0.25 * rr()); ph.push(rr() * 40);
                // varied tongues (coordinator follow-up): height (≈ 1 in 8 a tall lick that throws flicks), width, some merged into wide
                // licks (a high valley to the next), own flicker rate, and a settle level after the front passes (≈ 30 % go out = patchy)
                const tall = rr() < 0.13; if (tall) hv[hv.length - 1] *= 1.55 + 0.5 * rr(); else hv[hv.length - 1] *= 0.7 + 0.5 * rr();
                tl[xs.length - 1] = tall; wv[xs.length - 1] = 0.6 + 1.1 * rr() * rr() + (tall ? 0.35 : 0); mg[xs.length - 1] = rr() < 0.22; { const pn = Math.sin(x * 0.012 + yy * 0.047 + (o.seed ?? 0) * 2.1) + 0.7 * Math.sin(x * 0.029 - yy * 0.083 + 1.7) + 0.4 * Math.sin(x * 0.067 + yy * 0.11 + 4.2); pt[xs.length - 1] = pn > 0.35 ? 0.85 + 0.6 * rr() : pn > -0.25 ? (rr() < 0.5 ? 0 : 0.3 + 0.3 * rr()) : 0; /* burning PATCHES (clustered), bare glowing water between */ } fq[xs.length - 1] = 6 + 9 * rr(); }
              if (ti.some((v) => v != null)) { const bi = Math.min(nb - 1, Math.max(0, Math.floor((yy - bb[1]) / bh))), L = RL[bi];
                rows.push({ bi, y: yy, H, sp, xs, ti, hv, ph, yj, wv, mg, pt, fq, tl, el: { l: el("path", { fill: G30.l, stroke: G30.l, "stroke-width": 1.2, "stroke-linejoin": "round", opacity: 0 }, L.l), o: el("path", { fill: G30.o, opacity: 0 }, L.o), m: el("path", { fill: K3.mid, opacity: 0 }, L.m), c: el("path", { fill: "#fff3b4", opacity: 0 }, L.c) } }); }
              yy += dy;
            }
            E.rows30 = rows;
            // H2-E045 pass F (look3 28:11 MK1, motion ≥ 55): the fringes read as flat orange stickers on the roofs / grass — no light around them.
            // Each band gets a GLOW layer under its fringes: the row's outer outline, blurred (≈ 0.25 of the flame height) and screen-blended,
            // so every burning patch throws a warm halo onto what it burns; the dark outline layer is lighter (0.6).
            if (S && S.m55 && rows.length) {
              const Hm = Hcap((y0 + y1) / 2, xm), gf = el("filter", { id: u + "g55", x: "-40%", y: "-80%", width: "180%", height: "260%" }, fd); el("feGaussianBlur", { stdDeviation: f1(Math.max(3, Hm * 0.3)) }, gf);
              const GW = bands.map((B) => { const gg = el("g", { filter: `url(#${u}g55)`, style: "mix-blend-mode:screen" }, null); B.insertBefore(gg, B.firstChild); return gg; });
              for (const R of rows) R.el.gw = el("path", { fill: "#ffa646", stroke: "#ff8a2a", "stroke-width": f1(Math.max(3, R.H * 0.4)), "stroke-linejoin": "round", opacity: 0 }, GW[R.bi] || GW[0]);
              E.g55 = true;
            }
            if (E.ring) { if (E.ring.remove) E.ring.remove(); else if (E.ring.parentNode) E.ring.parentNode.removeChild(E.ring); E.ring = null; } // (node validator DOM has no .remove) the surge of the rows IS the front (no clean white ellipse)
            // the burning bed on the sheet (behind the figures): the lit area glows orange under the flames
            E.bed30 = el("g", { mask: `url(#${u}sm)`, opacity: 0 }, g); E.bedC30 = el("path", { d: "M0,0" }, el("clipPath", { id: u + "bf" }, defs)); // the bed trails the flame front (no glow ahead of it)
            el("rect", { x: bb[0] - 40, y: bb[1] - 40, width: bb[2] - bb[0] + 80, height: bb[3] - bb[1] + 80, fill: "#ff7a24", opacity: 0.42 }, el("g", { "clip-path": `url(#${u}bf)` }, el("g", { filter: (() => { const F = el("filter", { id: u + "bd30", x: "-20%", y: "-40%", width: "140%", height: "180%" }, fd); el("feGaussianBlur", { stdDeviation: 18 }, F); return `url(#${u}bd30)`; })() }, E.bed30)));
            // H2-E045 pass E: `ignite.bed: false` = no glow bed (an invisible carrier sheet over stalls / a slope read as a lit haze box, look2 S2
            // 28:11); motion ≥ 55 drops it by default on a sheet with `alpha: 0` (`bed: true` keeps it)
            if (I.bed === false || (S && S.m55 && o.alpha === 0 && I.bed !== true)) { E.bed30.setAttribute("display", "none"); E.bed30 = null; }
          }
          if (M13()) { // M13 painted fire (F13): per band a bed / outer / mid / soft-core layer; heavier smoke; embers
            E.m13 = true; E.m17 = !!(S && S.m17); const K = F13.kit(fd, u), BL = bands.map((B) => (E.m17 ? F17 : F13).layers(B, K));
            E.fl = pts.map((p) => {
              const sc = S && S.plate ? scaleAt(S.plate, p[1], p[0]) : 1, bi = Math.min(nb - 1, Math.floor((p[1] - bb[1]) / bh));
              let h = (I.h ?? 1) * 100 * sc * (0.6 + 0.8 * r()); // H2-E036 fix pass: `ignite.hmax` (stage px) caps the flames near the lens (no figure-tall wall; varied, never a flat top)
              if (I.hmax) h = Math.min(h, I.hmax * (0.78 + 0.44 * ((p[0] * 0.0137 + p[1] * 0.0071) % 1)));
              else if (S && S.m17) h = Math.min(h, 330 * (0.78 + 0.44 * ((p[0] * 0.0137 + p[1] * 0.0071) % 1))); // M17: a near-lens cap (≈ 0.3 of the frame)
              return { p, ti: fsIgnAt(o, p), h, s: r(), U: S && S.m17 ? F17.unit(BL[bi], K) : F13.unit(BL[bi], K) };
            });
            E.smoke = I.smoke === false ? [] : Array.from({ length: 54 }, (_, j) => ({ e: el("circle", { fill: radial(fd, u + "sm" + j, j % 4 === 3 ? [[0, "#36363b", 0.92], [0.6, "#3c3c42", 0.75], [0.85, "#45454b", 0.35], [1, "#4a4a50", 0]] : [[0, "#121214", 0.97], [0.6, "#1c1c20", 0.86], [0.85, "#26262b", 0.42], [1, "#2e2e33", 0]]), opacity: 0 }, FG), j, s: r() }));
            E.emb = F13.embers(FG, Math.min(60, Math.round(n * 0.4)), u);
          } else {
          E.fl = pts.map((p) => {
            const sc = S && S.plate ? scaleAt(S.plate, p[1], p[0]) : 1, BG = bands[Math.min(nb - 1, Math.floor((p[1] - bb[1]) / bh))];
            return { p, ti: fsIgnAt(o, p), h: (I.h ?? 1) * 100 * sc * (0.65 + 0.7 * r()), s: r(), o: el("path", { fill: r() < 0.5 ? "#f2762a" : "#ee6422", stroke: "#a8380f", "stroke-width": 1.1, opacity: 0 }, BG), i: el("path", { fill: "#ffd25a", opacity: 0 }, BG) };
          });
          E.smoke = I.smoke === false ? [] : Array.from({ length: 34 }, (_, j) => ({ e: el("circle", { fill: radial(fd, u + "sm" + j, [[0, "#1f1f22", 0.95], [0.65, "#2a2a2e", 0.6], [1, "#333338", 0]]), opacity: 0 }, FG), j, s: r() }));
          }
        }
        return E;
      },
      draw(E, o, t, on) {
        const k = fsK(o), c = fsFrom(o), R = fsR(o, t), I = o.ignite, ed = o.edge ?? 0.06, ph = (o.seed ?? 0) * 1.7 + 0.4;
        E.G.setAttribute("opacity", on && t >= (o.at ?? 0) ? 1 : 0);
        if (E.c13) E.c13.setAttribute("opacity", on && t >= (o.at ?? 0) ? 1 : 0); // M13 char layer
        if (!on) { if (E.fl) { E.fl.forEach((F) => { if (F.U) (E.m17 ? F17 : F13).hideU(F.U); else { F.o.setAttribute("opacity", 0); F.i.setAttribute("opacity", 0); } }); if (E.emb) E.emb.forEach((P) => P.e.setAttribute("opacity", 0)); E.smoke.forEach((P) => P.e.setAttribute("opacity", 0)); if (E.glow) E.glow.setAttribute("opacity", 0); if (E.ring) E.ring.setAttribute("opacity", 0); } if (E.rows30) E.rows30.forEach((R) => { for (const e of Object.values(R.el)) e.setAttribute("opacity", 0); }); if (E.bed30) E.bed30.setAttribute("opacity", 0); return; }
        const bd = fsBlob(c, Math.max(1, R), k, ed, ph, t); E.blobC.setAttribute("d", bd); E.edgeL.setAttribute("d", bd);
        if (E.sheen) E.lg.setAttribute("gradientTransform", `translate(${r3(Math.sin(t * 0.21) * 0.15)},0) rotate(${r1(8 + Math.sin(t * 0.13) * 6)})`);
        if (E.irOff) { E.irOff.setAttribute("dx", r1(t * 6 + Math.sin(t * 0.3) * 10)); E.irOff.setAttribute("dy", r1(t * 1.2)); } // motion 30: the film drifts
        E.glints.forEach((G) => { const tw = Math.max(0, Math.sin(t * 1.3 + G.ph)); G.e.setAttribute("cx", r1(G.x + Math.sin(t * 0.3 + G.ph) * 12)); G.e.setAttribute("cy", r1(G.y)); G.e.setAttribute("rx", r1(G.w * (0.5 + 0.5 * tw))); G.e.setAttribute("ry", r1(1.6 + tw * 1.4)); G.e.setAttribute("opacity", r3(0.5 * tw * tw)); });
        if (!I) return;
        const ia = I.at ?? 0, die = I.die ? 1 - smooth(clamp((t - I.die[0]) / (I.die[1] ?? 2), 0, 1)) : 1, fF = I.from || c, FR = Math.max(0, (t - ia) * (I.speed ?? 520));
        E.fireC.setAttribute("d", t >= ia ? fsBlob(fF, Math.max(1, FR), k, 0.05, ph + 2, t) : "M0,0");
        E.burnt.setAttribute("opacity", o.burnt === false || t < ia ? 0 : 1);
        const Rm = fsRmax(o, fF);
        if (E.ring) { const live = t >= ia && FR < Rm; E.ring.setAttribute("d", live ? fsBlob(fF, Math.max(1, FR), k, 0.05, ph + 2, t) : "M0,0"); E.ring.setAttribute("opacity", live ? r3(0.4 * (1 - FR / Rm * 0.5)) : 0); }
        let lit = 0, sx = 0, sy = 0;
        if (E.m13) { // M13 painted fire
          const src = [], wl = clamp((I.wind ?? 40) / 160, -0.5, 0.5);
          if (E.bed30) { E.bed30.setAttribute("opacity", t >= ia ? r3(die * (0.62 + 0.1 * Math.sin(t * 7.3) * Math.sin(t * 2.9))) : 0); const FB = FR - (I.speed ?? 520) * 0.35; E.bedC30.setAttribute("d", FB > 1 ? fsBlob(fF, FB, k, 0.08, ph + 2, t) : "M0,0"); }
          if (E.rows30) { // motion 30: the continuous fire sheet (rows of joined flame fringes)
            const f1 = (v) => String(Math.round(v * 10) / 10), low = I.low ?? 0.45, burn = I.burn ?? 4;
            const grow = (a) => (a < 0.22 ? smooth(a / 0.22) * 1.45 : a < 0.9 ? 1.45 - 0.45 * smooth((a - 0.22) / 0.68) : 1 - (1 - low) * smooth(clamp((a - 0.9) / burn, 0, 1)));
            for (const R of E.rows30) {
              const n = R.xs.length, h = new Array(n), y = R.y, sp = R.sp;
              // the surge at the front (every tongue up), then each settles to its own patch level (`low` × 0 … 1.25, ≈ 30 % out) and
              // breathes slowly: dense at the front, low and patchy over the burnt water behind; each tongue flickers at its own rate
              const hAt = (i, a) => { if (a < 0.9) return grow(a); const tg = low * (R.pt[i] ?? 1), k = smooth(clamp((a - 0.9) / burn, 0, 1)); return (1.0 - (1.0 - tg) * k) * (1 - 0.3 * k * (0.5 + 0.5 * Math.sin(t * 1.3 + R.ph[i]))); };
              for (let i = 0; i < n; i++) { const ti = R.ti[i], a = ti == null ? -1 : t - ti, fq = R.fq[i] ?? 8; h[i] = a < 0 || die <= 0.01 ? 0 : R.H * R.hv[i] * hAt(i, a) * die * Math.min(1, a / 0.08) * (0.78 + 0.14 * Math.sin(t * fq + R.ph[i]) + 0.08 * Math.sin(t * fq * 2.3 + R.ph[i] * 1.7)); }
              const drop = (x, yy, r) => `M${f1(x)},${f1(yy - 3.2 * r)} C${f1(x + 0.3 * r)},${f1(yy - 1.7 * r)} ${f1(x + r)},${f1(yy - 0.8 * r)} ${f1(x + r)},${f1(yy)} A${f1(r)},${f1(r)} 0 0 1 ${f1(x - r)},${f1(yy)} C${f1(x - r)},${f1(yy - 0.8 * r)} ${f1(x - 0.3 * r)},${f1(yy - 1.7 * r)} ${f1(x)},${f1(yy - 3.2 * r)} Z`;
              const build = (kh) => {
                let d = "", i = 0, fl = ""; const far42 = E.m42 && R.H < 60, thr = Math.max(0.8, R.H * 0.22 * kh), yb = (q) => y + R.yj[q], hw = (q) => sp * 0.36 * (R.wv[q] || 1);
                while (i < n) {
                  if (!(h[i] * kh > thr)) { i++; continue; }
                  let j = i, ymax = yb(i); while (j + 1 < n && h[j + 1] * kh > thr) { j++; ymax = Math.max(ymax, yb(j)); }
                  const cw = (q) => Math.min(hw(q), h[q] * kh * 0.42 + 1), x0 = R.xs[i] - cw(i) * 1.4, x1 = R.xs[j] + cw(j) * 1.4; let px = x0, py = yb(i), hm = 0; for (let q = i; q <= j; q++) hm = Math.max(hm, h[q] * kh); d += `M${f1(x0)},${f1(py)}`;
                  for (let q = i; q <= j; q++) {
                    const hh = h[q] * kh, w = far42 ? Math.min(hw(q) * 1.35, hh * 0.55 + 1) : Math.min(hw(q), hh * 0.42 + 1), sw = (wl + 0.35 * Math.sin(t * (3.4 + R.hv[q] * 2) + R.ph[q])) * w * 1.4 * Math.min(1, hh / (R.H * kh + 1)), tx = R.xs[q] + sw, ty = yb(q) - hh;
                    d += ` C${f1(px + (tx - px) * 0.1)},${f1(py - (py - ty) * 0.5)} ${f1(tx - w)},${f1(ty + hh * 0.34)} ${f1(tx)},${f1(ty)}`;
                    const fv = (R.ph[q] * 0.37) % 1, vx = q < j ? (R.xs[q] + R.xs[q + 1]) / 2 : x1, vy = q < j ? (yb(q) + yb(q + 1)) / 2 - Math.min(hh, h[q + 1] * kh) * (R.mg[q] && hh > R.H * kh * 0.6 ? 0.7 + 0.18 * fv : far42 ? 0.44 + 0.3 * fv : 0.16 + 0.32 * fv) : yb(j);
                    d += ` C${f1(tx + w)},${f1(ty + hh * 0.34)} ${f1(vx - (vx - tx) * 0.1)},${f1(vy - (vy - ty) * 0.5)} ${f1(vx)},${f1(vy)}`;
                    px = vx; py = vy;
                    // a tall lick throws a flick: a tip breaks off and rises, shrinking (not every cycle)
                    if (kh === 1 && R.tl[q] && hh > R.H * 0.5) { const per = 0.45 + 0.35 * ((R.ph[q] * 0.53) % 1), cy = Math.floor(t / per + R.ph[q]), u = (t / per + R.ph[q]) % 1; if (((R.ph[q] * 13 + cy * 0.37) % 1) < 0.6) fl += " " + drop(tx + wl * w * 2 * u + Math.sin(t * 7 + R.ph[q]) * w * 0.2, ty - hh * 0.06 - u * hh * 0.45, Math.max(1, w * 0.42 * (1 - u * 0.65))); }
                  }
                  d += ` Q${f1((x0 + x1) / 2)},${f1(ymax + Math.min(sp * 0.2, hm * 0.12))} ${f1(x0)},${f1(yb(i))}Z`;
                  i = j + 1;
                }
                return d + fl;
              };
              const dO = build(1), on3 = dO ? 1 : 0;
              R.el.l.setAttribute("d", dO || "M0,0"); R.el.o.setAttribute("d", dO || "M0,0"); R.el.m.setAttribute("d", on3 ? build(0.64) || "M0,0" : "M0,0"); R.el.c.setAttribute("d", on3 ? build(0.32) || "M0,0" : "M0,0");
              R.el.l.setAttribute("opacity", on3 * (E.g55 ? 0.6 : 0.95)); if (R.el.gw) { R.el.gw.setAttribute("d", dO || "M0,0"); R.el.gw.setAttribute("opacity", on3 * 0.9); } R.el.o.setAttribute("opacity", on3 * 0.97); R.el.m.setAttribute("opacity", on3 * 0.95); R.el.c.setAttribute("opacity", on3 * 0.55);
            }
          }
          E.fl.forEach((F, i) => {
            const a = F.ti == null ? -1 : t - F.ti;
            if (a < 0 || die <= 0.01) { (E.m17 ? F17 : F13).hideU(F.U); return; }
            if (E.rows30 && (i % 3 !== 0 || (a > 1.2 && Math.sin(F.p[0] * 0.012 + F.p[1] * 0.047 + (o.seed ?? 0) * 2.1) + 0.7 * Math.sin(F.p[0] * 0.029 - F.p[1] * 0.083 + 1.7) < -0.1))) { (E.m17 ? F17 : F13).hideU(F.U); return; } // motion 30: over the rows only every third unit burns (the taller licks), and none in a burnt-out patch
            lit++; sx += F.p[0]; sy += F.p[1];
            const low = I.low ?? 0.45, ov = E.m17 ? 1.12 : 1.3, grow = a < 0.3 ? smooth(a / 0.3) * ov : a < 0.8 ? ov - (E.m17 ? 0.12 : 0.3) * smooth((a - 0.3) / 0.5) : 1 - (1 - low) * smooth(clamp((a - 0.8) / (I.burn ?? 4), 0, 1));
            const hh = F.h * grow * die, bw = F.h * (E.m17 ? 0.27 : 0.4) * (I.w ?? 1) * (0.85 + 0.3 * grow / ov);
            (E.m17 ? F17 : F13).drawU(F.U, F.p[0], F.p[1], bw, hh, t + i * 0.37, F.s, wl, Math.min(1, a / 0.12));
            if (i % 2 === 0) src.push({ x: F.p[0], y: F.p[1], h: hh });
          });
          F13.drawEmbers(E.emb, src, t, ia, I.wind ?? 40, die, E.bb.join(","));
          if (E.glow) { const bb = E.bb, fr = lit / Math.max(1, E.fl.length); E.glow.setAttribute("cx", r1(lit ? sx / lit : (bb[0] + bb[2]) / 2)); E.glow.setAttribute("cy", r1(lit ? sy / lit - 60 : bb[1])); E.glow.setAttribute("rx", r1((bb[2] - bb[0]) * (0.4 + 0.45 * fr))); E.glow.setAttribute("ry", r1((bb[3] - bb[1]) * 1.3 + 260 * fr)); E.glow.setAttribute("opacity", r3(0.62 * Math.min(1, fr * 3) * die * (0.88 + 0.12 * Math.sin(t * 9) * Math.sin(t * 3.1)))); }
          const per = 4.2;
          E.smoke.forEach((P) => {
            const tt = t - ia - P.s * per; if (tt < 0) { P.e.setAttribute("opacity", 0); return; }
            const cyc = Math.floor(tt / per), age = (tt % per) / per, rr = rng(hash("fsm" + P.j + ":" + cyc)), cand = E.fl.filter((F) => F.ti != null && F.ti <= ia + P.s * per + cyc * per);
            if (!cand.length) { P.e.setAttribute("opacity", 0); return; }
            const F = cand[Math.floor(rr() * cand.length)], h = F.h;
            // H2-E036 fix pass: `ignite.smokeClear: { box: [x0, y0, x1, y1], at? }` — from `at` (an in-shot cut) no smoke rises from the flames
            // inside box (a reframe on the figures there is not lost under the smoke); every other puff is unchanged
            const SC = I.smokeClear; if (SC && t >= (SC.at ?? -1e9) && F.p[0] >= SC.box[0] && F.p[0] <= SC.box[2] && F.p[1] >= SC.box[1] && F.p[1] <= SC.box[3]) { P.e.setAttribute("opacity", 0); return; }
            P.e.setAttribute("cx", r1(F.p[0] + (I.wind ?? 40) * age * per * (0.8 + 0.6 * rr()) + Math.sin(t * 0.7 + P.j) * 14));
            P.e.setAttribute("cy", r1(F.p[1] - h * (0.9 + 6.2 * age)));
            P.e.setAttribute("r", r1(h * (0.42 + 2.1 * age) * (0.8 + 0.4 * rr())));
            P.e.setAttribute("opacity", r3(0.8 * Math.min(1, age * 6) * Math.min(1, (1 - age) * 2.2) * (0.45 + 0.55 * die)));
          });
          return;
        }
        E.fl.forEach((F, i) => {
          const a = F.ti == null ? -1 : t - F.ti;
          if (a < 0 || die <= 0.01) { F.o.setAttribute("opacity", 0); F.i.setAttribute("opacity", 0); return; }
          lit++; sx += F.p[0]; sy += F.p[1];
          const low = I.low ?? 0.45, grow = a < 0.3 ? smooth(a / 0.3) * 1.3 : a < 0.8 ? 1.3 - 0.3 * smooth((a - 0.3) / 0.5) : 1 - (1 - low) * smooth(clamp((a - 0.8) / (I.burn ?? 4), 0, 1)), fl = 0.8 + 0.2 * Math.sin(t * (7 + F.s * 6) + F.s * 30) + 0.08 * Math.sin(t * (19 + F.s * 9) + i);
          const hh = F.h * grow * fl * die, bw = F.h * 0.3 * (I.w ?? 1), sw = Math.sin(t * (4 + F.s * 3) + i * 1.7) * bw * 0.5;
          F.o.setAttribute("d", tongueC(F.p[0], F.p[1], bw, hh, sw)); F.i.setAttribute("d", tongueC(F.p[0], F.p[1], bw * 0.45, hh * 0.5, sw * 0.6));
          F.o.setAttribute("opacity", 0.93); F.i.setAttribute("opacity", 0.95);
        });
        if (E.glow) { const bb = E.bb, fr = lit / Math.max(1, E.fl.length); E.glow.setAttribute("cx", r1(lit ? sx / lit : (bb[0] + bb[2]) / 2)); E.glow.setAttribute("cy", r1(lit ? sy / lit - 60 : bb[1])); E.glow.setAttribute("rx", r1((bb[2] - bb[0]) * (0.35 + 0.4 * fr))); E.glow.setAttribute("ry", r1((bb[3] - bb[1]) * 1.2 + 220 * fr)); E.glow.setAttribute("opacity", r3(0.55 * Math.min(1, fr * 3) * die * (0.9 + 0.1 * Math.sin(t * 9)))); }
        const per = 3.4;
        E.smoke.forEach((P) => {
          const tt = t - ia - P.s * per; if (tt < 0) { P.e.setAttribute("opacity", 0); return; }
          const cyc = Math.floor(tt / per), age = (tt % per) / per, rr = rng(hash("fsm" + P.j + ":" + cyc)), cand = E.fl.filter((F) => F.ti != null && F.ti <= ia + P.s * per + cyc * per);
          if (!cand.length) { P.e.setAttribute("opacity", 0); return; }
          const F = cand[Math.floor(rr() * cand.length)], h = F.h;
          P.e.setAttribute("cx", r1(F.p[0] + (I.wind ?? 40) * age * per + Math.sin(t * 0.8 + P.j) * 10)); P.e.setAttribute("cy", r1(F.p[1] - h * (0.7 + 4.2 * age)));
          P.e.setAttribute("r", r1(h * (0.35 + 1.5 * age))); P.e.setAttribute("opacity", r3(0.78 * Math.sin(Math.min(1, age * 1.2) * Math.PI) * (0.4 + 0.6 * die)));
        });
      },
    };
    Object.defineProperty(OBJ, "__fs_band", { enumerable: false, value: { make: () => ({}), draw: () => {} } }); // a depth band of a fuel_sheet's flames (sorted)
    // crowd kill `{ fire: "<fuel_sheet id>" }` (hooked in crowdKills: opt-in)
    Object.defineProperty(OBJ, "__fireKills", { enumerable: false, value: (C, members, W, out, stateOf, styleOf) => {
      const S = CUR, ob = S && S.objs.find((x) => x.o.type === "fuel_sheet" && x.o.id === W.fire), o = ob && ob.o; if (!o || !o.ignite) return;
      const I = o.ignite, f = I.from || fsFrom(o), span = fsRmax(o, f) / (I.speed ?? 520) + (o.dur ?? 4) + 1.5, frac = W.frac ?? 1;
      members.forEach((m, i) => {
        if (out[i] != null || ((m.ph * 613.7) % 1) >= frac) return;
        for (let tt = I.at; tt <= I.at + span; tt += 0.08) {
          const p = stateOf(C, m, tt), ta = fsIgnAt(o, [p.x, p.y]);
          if (ta != null && ta <= tt) { out[i] = { t: tt + ((m.ph * 131.7) % 1) * (W.jitter ?? 0.25), style: W.style && W.style !== "mix" ? W.style : styleOf(m.ph), fx: W.fx !== false, dur: W.fall ?? 0.8 }; break; }
        }
      });
    } });

    // ================================================================ (4) fire_sectors — interlocking fields of fire from a firing line
    // { type: "fire_sectors", shooters: [[x, y], …] (each rifle on the rail, NEAR), far: [[x0, y0], [x1, y1]] (the far edge the sectors
    //   reach, split evenly — or ends: [[x, y], …] n + 1 points), overlap? (0.15 of a sector each side: neighbours overlap), at?, until?,
    //   grow? (0.9 s: the wedges draw out from the rail), colors? (["#ffd34a", "#8fd8ff"] alternate), alpha? (0.12), lines?: true (dashed
    //   sector edges), hold?: [[x, y], …] (the line the herd breaks against: dashed white), actors?: ["<key>", …] (sector i flares for a
    //   moment at each round that actor's `gunfire` fires), flash? (0.2 extra alpha) } — on the ground, behind the figures.
    OBJ.fire_sectors = {
      make(g, o) {
        const n = (o.shooters || []).length, E = { G: el("g", { opacity: 0 }, g) };
        E.w = Array.from({ length: n }, (_, i) => el("path", { fill: (o.colors || ["#ffd34a", "#8fd8ff"])[i % (o.colors || [0, 0]).length], opacity: o.alpha ?? 0.12 }, E.G));
        E.ln = o.lines === false ? null : el("path", { fill: "none", stroke: "#fff8dc", "stroke-width": 2.2, "stroke-dasharray": "14 10", opacity: 0.55 }, E.G);
        E.hold = o.hold ? el("path", { fill: "none", stroke: "#ffffff", "stroke-width": 3.4, "stroke-dasharray": "22 14", opacity: 0 }, E.G) : null;
        return E;
      },
      draw(E, o, t, on) {
        const a = o.at ?? 0, fade = smooth(clamp((t - a) / 0.5, 0, 1)), sh = o.shooters || [], n = sh.length;
        E.G.setAttribute("opacity", on && n ? r3(fade) : 0); if (!on || !n) return;
        const ends = o.ends || Array.from({ length: n + 1 }, (_, i) => [lerp(o.far[0][0], o.far[1][0], i / n), lerp(o.far[0][1], o.far[1][1], i / n)]);
        const gr = smooth(clamp((t - a) / (o.grow ?? 0.9), 0, 1)), ov = o.overlap ?? 0.15;
        if (!E.shots && o.actors && o._stage) E.shots = o.actors.map((key) => { const ts = []; for (const ob of o._stage.objs) if (ob.o.type === "gunfire" && ob.o.actor === key) ts.push(...shotTimes(ob.o)); return ts; });
        let ln = "";
        sh.forEach((P, i) => {
          const q0 = ends[i], q1 = ends[i + 1], dx = q1[0] - q0[0], dy = q1[1] - q0[1];
          const A = [q0[0] - dx * ov, q0[1] - dy * ov], Bp = [q1[0] + dx * ov, q1[1] + dy * ov], L = (q) => [lerp(P[0], q[0], gr), lerp(P[1], q[1], gr)];
          E.w[i].setAttribute("d", polyD([P, L(A), L(Bp)]));
          const fl = E.shots && E.shots[i] && E.shots[i].some((s) => t >= s && t < s + 0.12);
          E.w[i].setAttribute("opacity", r3((o.alpha ?? 0.12) + (fl ? o.flash ?? 0.2 : 0)));
          ln += `M${pp(P)} L${pp(L(A))} M${pp(P)} L${pp(L(Bp))} `;
        });
        if (E.ln) E.ln.setAttribute("d", ln);
        if (E.hold) { E.hold.setAttribute("d", "M" + o.hold.map(pp).join(" L")); E.hold.setAttribute("opacity", r3(0.7 * smooth(clamp((t - a - (o.grow ?? 0.9)) / 0.4, 0, 1)))); }
      },
    };

    // ================================================================ (5) strip_curtain — hanging steel / PVC flaps in a doorway
    // { type: "strip_curtain", quad: [tl, tr, br, bl] (the curtain plane, measured: top rail + the strips' bottom ends), n? (9), color?
    //   ("#5d666e"), alpha? (1; clear PVC ≈ 0.5), inside?: "<colour>" | false (filled behind the strips — covers the painted ones; daylight
    //   beyond: a light colour), part?: true (any actor / crowd member whose feet are inside the doorway's span pushes the strips aside),
    //   reach? (px, 60: how far a body pushes), burst?: t | [t…] (they fling apart and swing back), sway? (px, 2), dir? (1), z?, layer? }
    // Sorted with the figures at the bottom line (z = the lower bottom corner unless given) — a figure passing through shows the strips
    // parted round him.
    OBJ.strip_curtain = {
      make(g, o) {
        const n = o.n ?? 9, E = { G: el("g", {}, g) };
        E.in = o.inside === false ? null : el("path", { d: polyD(o.quad), fill: o.inside || "#1d2226" }, E.G);
        E.st = Array.from({ length: n }, (_, i) => ({ p: el("path", { fill: o.color || "#5d666e", "fill-opacity": o.alpha ?? 1, stroke: INK, "stroke-width": 1.3, "stroke-linejoin": "round" }, E.G), hl: el("path", { fill: "none", stroke: shadeHex(o.color || "#5d666e", 1.45), "stroke-width": 1.2, opacity: 0.6 }, E.G), i }));
        o._z = o.z ?? Math.max(o.quad[2][1], o.quad[3][1]);
        return E;
      },
      draw(E, o, t, on, S0) {
        adoptC(E, o); E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        const S = S0 || o._stage, [tl, tr, br, bl] = o.quad, n = E.st.length, wU = 1 / n, reach = o.reach ?? 60;
        const xs = o.quad.map((q) => q[0]), x0 = Math.min(...xs) - reach, x1 = Math.max(...xs) + reach, yTop = Math.min(tl[1], tr[1]), yBot = Math.max(bl[1], br[1]) + 50;
        const bodies = [];
        if (o.part !== false && S) {
          for (const A of Object.values(S.actors || {})) { const c = A.cur; if (c && c.x >= x0 && c.x <= x1 && c.y >= yTop && c.y <= yBot) bodies.push([c.x, (c.rideS || c.sNow || 1)]); }
          for (const cr of S.crowds || []) for (const m of cr.m) { const p = crowdState(cr.C, m, t); if (p && p.x >= x0 && p.x <= x1 && p.y >= yTop && p.y <= yBot) bodies.push([p.x, 1]); }
        }
        const bursts = o.burst == null ? [] : Array.isArray(o.burst) ? o.burst : [o.burst];
        E.st.forEach((T) => {
          const u0 = T.i * wU + wU * 0.06, u1 = (T.i + 1) * wU - wU * 0.06, um = (u0 + u1) / 2;
          const P = (A, B, u) => [lerp(A[0], B[0], u), lerp(A[1], B[1], u)], t0 = P(tl, tr, u0), t1 = P(tl, tr, u1), b0 = P(bl, br, u0), b1 = P(bl, br, u1), bm = P(bl, br, um), sw = Math.abs(b1[0] - b0[0]);
          let dx = Math.sin(t * 1.3 + T.i * 1.9) * (o.sway ?? 2), lift = 0;
          for (const [bx, bs] of bodies) { const d = bm[0] - bx, R = reach * bs + sw; if (Math.abs(d) < R) { const k = 1 - Math.abs(d) / R; dx += Math.sign(d || 1) * k * (R * 0.85); lift += k * 26 * bs; } }
          for (const b of bursts) { const a = t - b; if (a >= 0 && a < 4) dx += (um < 0.5 ? -1 : 1) * (o.dir ?? 1) * sw * 2.6 * Math.exp(-a * 2.1) * Math.cos(a * 6.5 + T.i * 0.35); }
          const d = [dx, -lift], B0 = [b0[0] + d[0], b0[1] + d[1]], B1 = [b1[0] + d[0], b1[1] + d[1]], C0 = [(t0[0] + b0[0]) / 2 + d[0] * 0.25, (t0[1] + b0[1]) / 2], C1 = [(t1[0] + b1[0]) / 2 + d[0] * 0.25, (t1[1] + b1[1]) / 2];
          T.p.setAttribute("d", `M${pp(t0)} Q${pp(C0)} ${pp(B0)} L${pp(B1)} Q${pp(C1)} ${pp(t1)} Z`);
          const tm = P(tl, tr, um), Bm = [(B0[0] + B1[0]) / 2, (B0[1] + B1[1]) / 2], Cm = [(tm[0] + bm[0]) / 2 + d[0] * 0.25, (tm[1] + bm[1]) / 2];
          T.hl.setAttribute("d", `M${pp(tm)} Q${pp(Cm)} ${pp(Bm)}`);
        });
      },
    };

    // ================================================================ (6) cargo_box — a silver ribbed air-cargo / shipping container
    // { type: "cargo_box", id?, x, y (the ground under the middle of its near face), s? (else the plate's scale there), view? ("long" | "end"),
    //   len? (units, long side 330 ≈ 6 m), h? (units, 140), wide? (units, end face 140), depth? (units: the other face seen in 3/4 — + = it
    //   recedes to the right, − to the left; 0 = flat), top? (units: the roof seen from above, 0), color? ("#c3c9ce"), moves?: [{ at, dur, to,
    //   ease? }] (slid / pushed: key the forklift with the same timing), grind?: true (dust + a scrape at the base and a judder while it
    //   moves), tilt?: [[t, deg]], pivot? ([x, 0] units, default the bottom middle), shake?: [[t, dur, amp]], z?, layer? } — sorted with the figures.
    OBJ.cargo_box = {
      make(g, o, id) {
        const E = { G: el("g", {}, g) }, col = o.color || "#c3c9ce", dark = shadeHex(col, 0.72), end = o.view === "end", L = end ? o.wide ?? 140 : o.len ?? 330, H = o.h ?? 140, dp = o.depth ?? 0, tp = o.top ?? 0;
        E.sh = el("ellipse", { cx: 0, cy: 0, rx: L * 0.55, ry: 5, fill: "#000", opacity: 0.22 }, E.G);
        E.B = el("g", {}, E.G);
        const P = (d, f, w) => el("path", { d, fill: f, stroke: INK, "stroke-width": w ?? 2.4, "stroke-linejoin": "round" }, E.B);
        const x0 = -L / 2, x1 = L / 2, sx = Math.sign(dp) || 1, ax = dp, ay = -Math.abs(dp) * 0.35 - tp;
        if (dp) { const xe = sx > 0 ? x1 : x0; P(`M${xe},0 L${xe},${-H} L${xe + ax},${-H + ay} L${xe + ax},${ay} Z`, shadeHex(col, 0.84)); let rb = ""; for (let k = 1; k < 6; k++) { const u = k / 6; rb += `M${r1(xe + ax * u)},${r1(ay * u)} L${r1(xe + ax * u)},${r1(-H + ay * u)} `; } el("path", { d: rb, stroke: dark, "stroke-width": 1.4, fill: "none" }, E.B); }
        if (tp || dp) P(`M${x0},${-H} L${x1},${-H} L${x1 + ax},${-H + ay} L${x0 + ax},${-H + ay} Z`, shadeHex(col, 1.08));
        P(`M${x0},0 L${x0},${-H} L${x1},${-H} L${x1},0 Z`, col);
        let rib = ""; if (!end) for (let x = x0 + 14; x < x1 - 8; x += 13) rib += `M${r1(x)},${-H + 10} L${r1(x)},-8 `;
        el("path", { d: rib, stroke: dark, "stroke-width": 2, fill: "none" }, E.B);
        if (!end) el("path", { d: rib.replace(/M(-?[\d.]+)/g, (m0, a) => `M${r1(+a + 3.5)}`).replace(/L(-?[\d.]+)/g, (m0, a) => `L${r1(+a + 3.5)}`), stroke: shadeHex(col, 1.18), "stroke-width": 1.4, fill: "none" }, E.B);
        P(`M${x0},${-H} L${x1},${-H} L${x1},${-H + 9} L${x0},${-H + 9} Z M${x0},-8 L${x1},-8 L${x1},0 L${x0},0 Z`, shadeHex(col, 0.8), 1.8);
        P(`M${x0},0 L${x0},${-H} L${x0 + 8},${-H} L${x0 + 8},0 Z M${x1 - 8},0 L${x1 - 8},${-H} L${x1},${-H} L${x1},0 Z`, shadeHex(col, 0.78), 1.8);
        if (end) { el("path", { d: `M0,${-H + 9} L0,-8 M${r1(-L * 0.3)},${-H + 12} L${r1(-L * 0.3)},-11 M${r1(-L * 0.12)},${-H + 12} L${r1(-L * 0.12)},-11 M${r1(L * 0.12)},${-H + 12} L${r1(L * 0.12)},-11 M${r1(L * 0.3)},${-H + 12} L${r1(L * 0.3)},-11`, stroke: "#4f565c", "stroke-width": 2.6, fill: "none" }, E.B); el("path", { d: `M${r1(-L * 0.36)},${r1(-H * 0.45)} L${r1(-L * 0.06)},${r1(-H * 0.45)} M${r1(L * 0.06)},${r1(-H * 0.45)} L${r1(L * 0.36)},${r1(-H * 0.45)}`, stroke: "#4f565c", "stroke-width": 3, fill: "none" }, E.B); }
        if (o.grind) { const r = rng(hash(sid(id, "cb"))); E.dust = Array.from({ length: 10 }, () => ({ c: el("circle", { fill: "#b8b1a2", opacity: 0 }, g), u: r(), v: r() })); E.scr = el("path", { fill: "none", stroke: "#6f6a60", "stroke-width": 2, opacity: 0 }, g); }
        E.L = L; o._z = o.z ?? o.y;
        return E;
      },
      draw(E, o, t, on, S0) {
        adoptC(E, o); const S = S0 || o._stage, [x, y] = tractorAt(o, t), s = o.s || (S ? scaleAt(S.plate, y, x) : 1);
        o._z = o.z ?? y;
        const mv = (o.moves || []).some((m) => t >= m.at && t < m.at + (m.dur || 2));
        let jx = 0, jy = 0; if (o.grind && mv) { jx = Math.sin(t * 61) * 1.2; jy = -Math.abs(Math.sin(t * 47)) * 1.4; }
        for (const [a, d, amp] of o.shake || []) if (t >= a && t < a + d) { const k = 1 - (t - a) / d; jx += Math.sin((t - a) * 58) * (amp ?? 2) * k; jy += Math.cos((t - a) * 47) * (amp ?? 2) * 0.4 * k; }
        const tl = kvC(o.tilt, t, 0), pv = o.pivot || [0, 0];
        E.G.setAttribute("transform", `translate(${r1(x + jx)},${r1(y + jy)}) scale(${r3(s)})` + (tl ? ` rotate(${r1(tl)},${pv[0]},${pv[1]})` : ""));
        E.G.setAttribute("opacity", on ? 1 : 0);
        if (E.dust) {
          E.dust.forEach((D, i) => { const ph = (t * 1.6 + D.u) % 1, show = on && mv; D.c.setAttribute("cx", r1(x + (D.u - 0.5) * E.L * s + (ph - 0.5) * 30 * s)); D.c.setAttribute("cy", r1(y - ph * 30 * s)); D.c.setAttribute("r", r1((6 + 16 * ph) * s)); D.c.setAttribute("opacity", show ? r3(0.5 * (1 - ph)) : 0); void i; });
          E.scr.setAttribute("d", `M${r1(x - E.L * 0.5 * s)},${r1(y + 1)} L${r1(x + E.L * 0.5 * s)},${r1(y + 1)}`); E.scr.setAttribute("opacity", on && mv ? 0.6 : 0);
        }
      },
    };

    // ================================================================ (7) plate_patch `bulge` / `thumps` — a painted thing pushed from behind
    // plate_patch { region, from: [0, 0], bulge?: px | [[t, px]] (the patch swells outward by that many px at its edge — the steel door
    //   bowing toward the camera), thumps?: [t…] | [[t, px]] (a shove from behind: a quick swell of 6 px (or px) that springs back),
    //   pivot?: [x, y] (the centre it swells from, default the region's centre) } — the door, its window and handle are all cut from the plate.
    if (OBJ.plate_patch) {
      const pq0 = OBJ.plate_patch;
      OBJ.plate_patch = { ...pq0, draw: (E, o, t, on, S) => {
        pq0.draw(E, o, t, on, S);
        if ((o.bulge == null && !o.thumps) || !E || !E.img) return;
        const P = o.region || (o.box ? [[o.box[0], o.box[1]], [o.box[2], o.box[3]]] : [[0, 0], [1, 1]]), bb = bboxC(P), c = o.bulgeAt || [(bb[0] + bb[2]) / 2, bb[3]], half = Math.max(8, Math.min(bb[2] - bb[0], bb[3] - bb[1]) / 2);
        let px = kvC(o.bulge, t, 0);
        for (const th of o.thumps || []) { const [tt, amp] = Array.isArray(th) ? th : [th, 6], a = t - tt; if (a >= 0 && a < 0.8) px += amp * (a < 0.07 ? a / 0.07 : Math.exp(-(a - 0.07) * 7) * Math.cos((a - 0.07) * 18)); }
        const cur = o.shake || o.rock ? E.img.getAttribute("transform") || "" : E.base || "";
        if (!px) { E.img.setAttribute("transform", cur); return; }
        const k = 1 + px / half, ky = 1 + (0.5 * px) / half; // swells from its foot (stays on the floor), less in height
        E.img.setAttribute("transform", `translate(${r1(c[0])},${r1(c[1])}) scale(${r3(k)},${r3(ky)}) translate(${r1(-c[0])},${r1(-c[1])}) ${cur}`);
      } };
    }

    // ================================================================ (8) drone_hud + cams feed `hud: "drone"` — the drone camera's OSD
    // { type: "drone_hud", at?, until?, alt? (m, number | [[t, m]], 120), bat? (%, number | [[t, %]], 78), speed? (m/s, 0), heading? (deg |
    //   [[t, deg]], 40), clock? ("15:10:00", ticks), label? ("DRONE 1"), rec?: true, size? (1), color? ("#f2f6f2") } — fixed over the camera
    //   (the camera may drift under it): corner brackets, a centre reticle, a compass tape, REC + clock, battery, ALT / SPD, GPS bars.
    //   Tablet: `tablet_ui { app: "cams", feeds: [{ label, scene | shot, hud: "drone", alt?, bat?, heading?, tint: false, scan: false,
    //   noise: false, vignette: false, rec: false, grade: false }] }` puts the same OSD on that tile.
    const clockC = (c, t) => { const m = /^(\d+):(\d+)(?::(\d+))?$/.exec(c || "15:10:00"); if (!m) return c || ""; let s = +m[1] * 3600 + +m[2] * 60 + +(m[3] || 0) + Math.floor(t); s %= 86400; const z = (v) => String(v).padStart(2, "0"); return `${z(Math.floor(s / 3600))}:${z(Math.floor(s / 60) % 60)}:${z(s % 60)}`; };
    function hudMake(G, o) {
      const H = { G }, c = o.color || "#f2f6f2", T = (x, y, fs, anchor) => { const e = el("text", { x, y, "font-size": fs, fill: c, "font-family": "IBM Plex Mono, monospace", "font-weight": 600, "text-anchor": anchor || "start", stroke: "#000", "stroke-width": 0.35, "paint-order": "stroke" }, G); return e; };
      H.br = el("path", { fill: "none", stroke: c, "stroke-width": 3, opacity: 0.9 }, G);
      H.ret = el("path", { fill: "none", stroke: c, "stroke-width": 2, opacity: 0.9 }, G);
      H.tape = el("path", { fill: "none", stroke: c, "stroke-width": 1.6, opacity: 0.85 }, G);
      H.rec = el("circle", { r: 7, fill: "#ff3b30" }, G);
      H.tRec = T(0, 0, 18); H.tClk = T(0, 0, 18); H.tBat = T(0, 0, 18, "end"); H.tAlt = T(0, 0, 20); H.tLab = T(0, 0, 16); H.tHd = T(0, 0, 16, "middle"); H.tGps = T(0, 0, 16, "end");
      H.bat = el("path", { fill: "none", stroke: c, "stroke-width": 2 }, G); H.batF = el("path", { fill: c }, G);
      H.tRec.textContent = "REC"; H.tLab.textContent = o.label || "DRONE 1"; H.tGps.textContent = "GPS 14 SAT";
      return H;
    }
    function hudDraw(H, o, t, w, h, k) {
      const m = 34 * k, L = 60 * k, fsz = (v) => r1(v * k);
      H.br.setAttribute("d", `M${r1(m)},${r1(m + L)} L${r1(m)},${r1(m)} L${r1(m + L)},${r1(m)} M${r1(w - m - L)},${r1(m)} L${r1(w - m)},${r1(m)} L${r1(w - m)},${r1(m + L)} M${r1(w - m)},${r1(h - m - L)} L${r1(w - m)},${r1(h - m)} L${r1(w - m - L)},${r1(h - m)} M${r1(m + L)},${r1(h - m)} L${r1(m)},${r1(h - m)} L${r1(m)},${r1(h - m - L)}`);
      H.br.setAttribute("stroke-width", r1(3 * k));
      const cx = w / 2, cy = h / 2, a = 22 * k, b = 9 * k;
      H.ret.setAttribute("d", `M${r1(cx - a)},${r1(cy)} L${r1(cx - b)},${r1(cy)} M${r1(cx + b)},${r1(cy)} L${r1(cx + a)},${r1(cy)} M${r1(cx)},${r1(cy - a)} L${r1(cx)},${r1(cy - b)} M${r1(cx)},${r1(cy + b)} L${r1(cx)},${r1(cy + a)}`); H.ret.setAttribute("stroke-width", r1(2 * k));
      const hd = kvC(o.heading, t, 40), tw = 360 * k, ty = m + 22 * k; let tp = `M${r1(cx - tw / 2)},${r1(ty)} L${r1(cx + tw / 2)},${r1(ty)} `;
      for (let d = Math.ceil((hd - 45) / 5) * 5; d <= hd + 45; d += 5) { const x = cx + ((d - hd) / 45) * (tw / 2), long = d % 15 === 0; tp += `M${r1(x)},${r1(ty)} L${r1(x)},${r1(ty + (long ? 12 : 6) * k)} `; }
      tp += `M${r1(cx)},${r1(ty + 14 * k)} L${r1(cx - 6 * k)},${r1(ty + 24 * k)} L${r1(cx + 6 * k)},${r1(ty + 24 * k)} Z`;
      H.tape.setAttribute("d", tp); H.tape.setAttribute("stroke-width", r1(1.6 * k));
      const hh = ((Math.round(hd) % 360) + 360) % 360; H.tHd.textContent = String(hh).padStart(3, "0") + "°"; H.tHd.setAttribute("x", r1(cx)); H.tHd.setAttribute("y", r1(ty + 42 * k)); H.tHd.setAttribute("font-size", fsz(16));
      const x0 = m + 14 * k, y0 = m + 28 * k;
      H.rec.setAttribute("cx", r1(x0 + 6 * k)); H.rec.setAttribute("cy", r1(y0 - 6 * k)); H.rec.setAttribute("r", r1(7 * k)); H.rec.setAttribute("opacity", o.rec === false ? 0 : (t * 1.3) % 1 < 0.55 ? 1 : 0.2);
      H.tRec.setAttribute("x", r1(x0 + 18 * k)); H.tRec.setAttribute("y", r1(y0)); H.tRec.setAttribute("font-size", fsz(18)); H.tRec.setAttribute("opacity", o.rec === false ? 0 : 1);
      H.tClk.textContent = clockC(o.clock, t); H.tClk.setAttribute("x", r1(x0 + 66 * k)); H.tClk.setAttribute("y", r1(y0)); H.tClk.setAttribute("font-size", fsz(18));
      const bat = Math.round(clamp(kvC(o.bat, t, 78), 0, 100)), bx = w - m - 14 * k, by = y0;
      H.tBat.textContent = bat + "%"; H.tBat.setAttribute("x", r1(bx - 46 * k)); H.tBat.setAttribute("y", r1(by)); H.tBat.setAttribute("font-size", fsz(18));
      H.bat.setAttribute("d", `M${r1(bx - 38 * k)},${r1(by - 14 * k)} L${r1(bx - 4 * k)},${r1(by - 14 * k)} L${r1(bx - 4 * k)},${r1(by + 1 * k)} L${r1(bx - 38 * k)},${r1(by + 1 * k)} Z M${r1(bx - 2 * k)},${r1(by - 9 * k)} L${r1(bx)},${r1(by - 9 * k)} L${r1(bx)},${r1(by - 4 * k)} L${r1(bx - 2 * k)},${r1(by - 4 * k)}`);
      H.bat.setAttribute("stroke-width", r1(2 * k));
      const fw = 30 * k * bat / 100; H.batF.setAttribute("d", `M${r1(bx - 36 * k)},${r1(by - 12 * k)} L${r1(bx - 36 * k + fw)},${r1(by - 12 * k)} L${r1(bx - 36 * k + fw)},${r1(by - 1 * k)} L${r1(bx - 36 * k)},${r1(by - 1 * k)} Z`); H.batF.setAttribute("fill", bat <= 20 ? "#ff3b30" : o.color || "#f2f6f2");
      const alt = kvC(o.alt, t, 120), spd = kvC(o.speed, t, 0), yb = h - m - 16 * k;
      H.tAlt.textContent = `ALT ${Math.round(alt)} M   SPD ${spd.toFixed(1)} M/S`; H.tAlt.setAttribute("x", r1(m + 14 * k)); H.tAlt.setAttribute("y", r1(yb)); H.tAlt.setAttribute("font-size", fsz(20));
      H.tLab.setAttribute("x", r1(m + 14 * k)); H.tLab.setAttribute("y", r1(yb - 28 * k)); H.tLab.setAttribute("font-size", fsz(16));
      H.tGps.setAttribute("x", r1(w - m - 14 * k)); H.tGps.setAttribute("y", r1(yb)); H.tGps.setAttribute("font-size", fsz(16));
    }
    OBJ.drone_hud = {
      make(g, o, id) {
        const S = o._stage, E = {};
        const svg = el("svg", { viewBox: "0 0 1920 1080", width: 1920, height: 1080 }, null);
        try { svg.setAttribute("style", "position:absolute;left:0;top:0;width:1920px;height:1080px;pointer-events:none;overflow:hidden"); ((S && S.cam && S.cam.parentNode) || g).appendChild(svg); } catch (e) { g.appendChild(svg); }
        E.svg = svg; E.G = el("g", { opacity: 0 }, svg); E.H = hudMake(E.G, o); void id;
        return E;
      },
      draw(E, o, t, on) {
        E.G.setAttribute("opacity", on ? 1 : 0); try { E.svg.style.opacity = on ? "1" : "0"; } catch (e) { /* validator */ }
        if (on) hudDraw(E.H, o, t - (o.at ?? 0), 1920, 1080, o.size ?? 1.5);
      },
    };
    { // the tablet's camera grid: feeds with `hud: "drone"` get the OSD over their tile (other feeds / grids untouched)
      const APPS = OBJ.__tabApps;
      if (APPS && APPS.cams) {
        const c0 = APPS.cams;
        APPS.cams = {
          make(G, W, H, o, id) {
            const E = c0.make(G, W, H, o, id);
            if (E && E.cells && (o.feeds || []).some((f) => f && f.hud === "drone")) E.cells.forEach((C) => { if (C.F && C.F.hud === "drone") { C.hud = hudMake(el("g", {}, C.in), C.F); C.hud.tLab.setAttribute("opacity", 0); } });
            return E;
          },
          draw(E, o, t, on, S) {
            c0.draw(E, o, t, on, S);
            if (E && E.cells) E.cells.forEach((C) => { if (!C.hud) return; const w = +C.clipR.getAttribute("width"), h = +C.clipR.getAttribute("height"); hudDraw(C.hud, C.F, t, w, h, Math.max(0.35, w / 1920) * (C.F.hudSize ?? 1.6)); });
          },
        };
      }
    }
  }
  // ---- H2-E036 F08 truck crush (motion 13, 2026-11-16) — guide vehicles.md "Trucks run the dead down (motion 13)". A crowd `crush
  // { vehicle }` on a truck pushes front / rear wheel bumps onto the vehicle (vo._b25, as on the tank); every road vehicle that has no
  // bumps keeps its rock exactly as before (no _b25 = no change), and below motion 13 the crush code never targets a truck geometry.
  {
    const bumpAt = (o, t) => { let a = 0; for (const b of o._b25 || []) { const u = t - b.t; if (u >= 0 && u < 0.9) a += b.sg * (b.amp ?? 0.9) * (u < 0.3 ? Math.sin((Math.PI * u) / 0.3) : -0.35 * Math.exp(-(u - 0.3) * 6) * Math.sin(((u - 0.3) * Math.PI) / 0.2)); } const cap = o.bumpMax ?? 2; return Math.max(-cap, Math.min(cap, a)); }; // a packed crowd: many bumps at once never tip it more than ±2°
    for (const k of Object.keys(VEH)) {
      if (k === "tank") continue;
      const M = VEH[k], r0 = M.rock;
      if (!r0 && M.pivotAt) continue; // keeps vehTilt's pivot choice unchanged
      M.rock = function (o, t) { const a = r0 ? r0.call(this, o, t) : 0; return o && o._b25 && o._b25.length ? a + bumpAt(o, t) : a; };
    }
    if (VEH.swat_truck) VEH.swat_truck.crushGeo = { nose: 198, tail: -190, cl: 182, ch: 44, half: 92 };
    // `swing: { at, dur? (0.9), min? (0.16) }` on a side-view road vehicle (motion 13): the U-turn seen from high — the drawing narrows
    // to edge-on and opens out mirrored (cos curve; the side flips at the half-way point), so a truck that faced right ends facing LEFT.
    // The data `face` is unchanged (riders keep their seats: hide them for the swing); continue in the next shot with the opposite face.
    if (OBJ.vehicle) {
      const d0 = OBJ.vehicle.draw;
      OBJ.vehicle.draw = (V, o, t, on, S) => {
        const r = d0(V, o, t, on, S);
        if (o.swing && M13() && V && V.g) {
          const W = o.swing, a = W.at ?? 0, du = W.dur ?? 0.9;
          if (t > a) {
            const u = Math.min(1, (t - a) / du), c = Math.cos(Math.PI * u), k = (c >= 0 ? 1 : -1) * Math.max(W.min ?? 0.16, Math.abs(c));
            const tr = V.g.getAttribute("transform") || "";
            V.g.setAttribute("transform", tr.replace(/scale\(([-\d.]+),([-\d.]+)\)/, (m, sx, sy) => `scale(${(+sx * k).toFixed(3)},${sy})`));
          }
        }
        return r;
      };
    }
  }
  // ---- H2-E036 engine pass B END (stage)