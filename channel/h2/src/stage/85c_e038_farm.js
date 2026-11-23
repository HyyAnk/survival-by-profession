  // ---- H2-E038 engine pass A (stage, 2026-11-20) — guide/fights-combat.md "Flame weeder fights", guide/cast-items.md "H2-E038 items",
  // guide/animals-farm-site.md "H2-E038 cattle". Everything is OPT-IN (new names / fields): OBJ flame_jet; actor `burn`; strike pose
  // "burn" / "wand_aim*" / "wand_sweep" / "auto" with a weeder_wand (a flame burst, no melee); step `pole_hold`; crowd kill `burn`;
  // living crowd `mix` of non-zombie variants; animal crowd `species` / `coats` / `calves` / `bell` and behaviours bawl / drink / slam.
  // Hooks outside this block (one line each, inert without the new fields): mountShot (`OBJ.__e38pre`), the actor draw loop
  // (`A._burn`), drawCrowd (`K.burn`), crowdKills (`W.burn`), the crowd member specs (living mix, animal coats), drawAnimalCrowd (abeh).
  {
    const U_PER_M = 100 / 1.75; // rig units per metre (a person ≈ 100 units ≈ 1.75 m)
    const n2 = (v) => String(Math.round(v * 100) / 100), P = (p) => n2(p[0]) + "," + n2(p[1]), lerpP = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
    const mixC = (a, b, k) => { const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16), c = (s) => Math.round(((pa >> s) & 255) * (1 - k) + ((pb >> s) & 255) * k); return "#" + ((1 << 24) + (c(16) << 16) + (c(8) << 8) + c(0)).toString(16).slice(1); };
    const fr = (seed) => (hash(String(seed)) % 1000) / 1000;
    const BURN_STYLES = ["crumple", "knees", "fwd", "back"];
    const burnStyle = (s, seed) => (s === "face" ? "fwd" : s && DOWN[s] ? s : BURN_STYLES[Math.floor(fr(seed) * 4)]);

    // ================= flames on a body (figure units, inside the figure group: they move, scale and mirror with it) =================
    // st = { k: flame strength 0..1, char: 0..1 (charcoal head + soot), smoke: 0..1 (thin smoulder wisps), t }
    const TONGUES = [["hip", 0, 1.0], ["mid", 0.4, 1.25], ["sh", 0.9, 1.1], ["head", 1.7, 1.15], ["h0", 2.5, 0.75], ["h1", 3.1, 0.8], ["k0", 3.7, 0.7], ["k1", 4.4, 0.65], ["sh2", 5.2, 0.9]];
    function burnFx(F, J, st) {
      if (!F._b38) {
        const g = el("g", {}, F.g), B = { g };
        B.glow = el("circle", { fill: "#ff9a3a", opacity: 0 }, g); B.glow2 = el("circle", { fill: "#ffcf5a", opacity: 0 }, g);
        B.soot = el("path", { fill: "none", stroke: "#2b2826", "stroke-linecap": "round", "stroke-linejoin": "round", opacity: 0 }, g);
        B.sootT = el("path", { fill: "none", stroke: "#2b2826", "stroke-linecap": "round", opacity: 0 }, g);
        B.smoke = Array.from({ length: 5 }, () => el("circle", { fill: "#2e2b2a", opacity: 0 }, g));
        B.T = TONGUES.map(() => ({ o: el("path", { fill: "#e8521c", stroke: "#5a1608", "stroke-width": 0.9, "stroke-linejoin": "round" }, g), m: el("path", { fill: "#f7962a" }, g), c: el("path", { fill: "#ffe27a" }, g) }));
        B.wisp = Array.from({ length: 3 }, () => el("path", { fill: "none", stroke: "#8d8a86", "stroke-width": 1.1, "stroke-linecap": "round", opacity: 0 }, g));
        B.head0 = F.headC ? F.headC.getAttribute("fill") : null;
        F._b38 = B;
      }
      const B = F._b38, k = st.k || 0, ch = st.char || 0, sm = st.smoke || 0, t = st.t || 0, sd = hash(F.id) % 97;
      if (F.g.lastChild !== B.g) F.g.appendChild(B.g); // stay on top of anything added later (puffs)
      if (B.head0 && F.headC) F.headC.setAttribute("fill", ch > 0.001 ? mixC(B.head0.length === 7 ? B.head0 : "#ffffff", "#47423e", Math.min(1, ch)) : B.head0);
      // soot over the body lines + clothes
      const lim = (a, b, c) => `M${P(a)} L${P(b)} L${P(c)}`;
      B.soot.setAttribute("d", ch > 0.01 ? [lim(J.foot[0], J.knee[0], J.hip), lim(J.foot[1], J.knee[1], J.hip), lim(J.hand[0], J.elbow[0], J.sh), lim(J.hand[1], J.elbow[1], J.sh)].join(" ") : "");
      B.soot.setAttribute("stroke-width", 4.2); B.soot.setAttribute("opacity", (0.6 * ch).toFixed(3));
      B.sootT.setAttribute("d", ch > 0.01 ? `M${P(J.hip)} L${P(J.neck)}` : ""); B.sootT.setAttribute("stroke-width", 7); B.sootT.setAttribute("opacity", (0.55 * ch).toFixed(3));
      const pt = { hip: J.hip, mid: lerpP(J.hip, J.sh, 0.5), sh: J.sh, sh2: lerpP(J.sh, J.neck, 0.5), head: [J.head.c[0], J.head.c[1] - 6], h0: J.hand[0], h1: J.hand[1], k0: J.knee[0], k1: J.knee[1] };
      const chest = pt.mid;
      B.glow.setAttribute("cx", n2(chest[0])); B.glow.setAttribute("cy", n2(chest[1] - 6)); B.glow.setAttribute("r", n2(30 + 4 * Math.sin(t * 9 + sd)));
      B.glow.setAttribute("opacity", (0.2 * k).toFixed(3)); B.glow2.setAttribute("cx", n2(chest[0])); B.glow2.setAttribute("cy", n2(chest[1] - 8)); B.glow2.setAttribute("r", 16); B.glow2.setAttribute("opacity", (0.18 * k).toFixed(3));
      TONGUES.forEach(([key, ph, hk], i) => {
        const T = B.T[i];
        if (k < 0.02) { T.o.setAttribute("d", ""); T.m.setAttribute("d", ""); T.c.setAttribute("d", ""); return; }
        const p = pt[key], fl = 0.75 + 0.25 * Math.sin(t * (9 + i) + ph + sd) + 0.12 * Math.sin(t * 23 + i * 2.1), h = (16 + 10 * hk) * k * fl, w = (4.2 + 2.2 * hk) * (0.6 + 0.4 * k);
        const sway = Math.sin(t * (5 + i * 0.7) + ph) * w * 0.7, b = [p[0], p[1] + 2];
        const tongue = (sc, hs) => { const ww = w * sc, hh = h * hs, tip = [b[0] + sway * hs - 1.5, b[1] - hh]; return `M${n2(b[0] - ww)},${n2(b[1])} C${n2(b[0] - ww * 1.3)},${n2(b[1] - hh * 0.45)} ${n2(tip[0] - ww * 0.5)},${n2(b[1] - hh * 0.7)} ${n2(tip[0])},${n2(tip[1])} C${n2(tip[0] + ww * 0.3)},${n2(b[1] - hh * 0.62)} ${n2(b[0] + ww * 1.3)},${n2(b[1] - hh * 0.42)} ${n2(b[0] + ww)},${n2(b[1])} C${n2(b[0] + ww * 0.6)},${n2(b[1] + ww * 0.7)} ${n2(b[0] - ww * 0.6)},${n2(b[1] + ww * 0.7)} ${n2(b[0] - ww)},${n2(b[1])} Z`; };
        T.o.setAttribute("d", tongue(1, 1)); T.m.setAttribute("d", tongue(0.62, 0.72)); T.c.setAttribute("d", tongue(0.3, 0.42));
      });
      // black smoke trailing up and back off the burning body
      B.smoke.forEach((c, i) => {
        const age = ((t * 0.9 + i / B.smoke.length + sd * 0.013) % 1 + 1) % 1, on = k * (1 - age) * Math.min(1, age * 5);
        c.setAttribute("cx", n2(J.head.c[0] - 10 - age * 36 + Math.sin(t + i) * 3)); c.setAttribute("cy", n2(J.head.c[1] - 12 - age * 60));
        c.setAttribute("r", n2(5 + age * 14)); c.setAttribute("opacity", (0.5 * on).toFixed(3));
      });
      // smoulder: thin grey wisps curling up off the darkened body
      B.wisp.forEach((w, i) => {
        if (sm < 0.02) { w.setAttribute("opacity", 0); return; }
        const p = [pt.mid, pt.hip, J.head.c][i], age = ((t * 0.35 + i * 0.33) % 1 + 1) % 1, x0 = p[0] + (i - 1) * 4, y0 = p[1] - 2, hh = 26 + age * 22, sw = 5 + 3 * Math.sin(t * 1.3 + i);
        w.setAttribute("d", `M${n2(x0)},${n2(y0)} C${n2(x0 + sw)},${n2(y0 - hh * 0.35)} ${n2(x0 - sw)},${n2(y0 - hh * 0.65)} ${n2(x0 + sw * 0.5)},${n2(y0 - hh)}`);
        w.setAttribute("opacity", (0.55 * sm * (1 - age * 0.6)).toFixed(3));
      });
    }
    // ================= M17 (fire pass 2026-11-19): a flame MANTLE on the body + the whole figure charred =================
    // st = burnLook + { age (s since catching), since (s since the fall) }. 15 F17 units sit on the bones (torso ×4, head, thigh / knee /
    // shin ×2, elbow / hand ×2), rise world-up (figure space = world up, only mirrored), lean back off a standing / running body, lie
    // long and low along a body on the ground, and share one layer set so they join into one burning mass with one outline. They catch
    // from the chest out (0.1 s per ring) and die from the hands and feet in. Char tints EVERY colour of the figure (clothes, hair,
    // headwear, the head) toward charcoal — ink lines stay ink — except what it holds; glowing specks pulse on the body after the fall
    // and die out over ≈ 12 s; a dark smoke column; an orange pool of light on the ground under it.
    const CHAR17 = "#2a2522";
    let B17N = 0;
    const hex6 = (v) => (typeof v !== "string" ? null : /^#[0-9a-f]{6}$/i.test(v) ? v : /^#[0-9a-f]{3}$/i.test(v) ? "#" + v[1] + v[1] + v[2] + v[2] + v[3] + v[3] : null);
    const lum = (h) => { const p = parseInt(h.slice(1), 16); return (0.299 * ((p >> 16) & 255) + 0.587 * ((p >> 8) & 255) + 0.114 * (p & 255)) / 255; };
    function charTint17(F, skip, ch) {
      const set1 = (c, a) => {
        const v = c.getAttribute(a); if (!v) return;
        const R = c.__c17 || (c.__c17 = {}); let rec = R[a];
        if (!rec || v !== rec.last) { const h = hex6(v); if (!h) { R[a] = null; return; } rec = R[a] = { o: h, ink: lum(h) < 0.14 }; }
        if (rec.ink) return;
        const nv = ch > 0.001 ? mixC(rec.o, CHAR17, Math.min(0.86, ch * 0.82)) : rec.o; if (nv !== v) c.setAttribute(a, nv); rec.last = nv;
      };
      const walk = (n) => { for (const c of n.children || []) { if (skip.includes(c)) continue; set1(c, "fill"); set1(c, "stroke"); if (c.children && c.children.length) walk(c); } };
      walk(F.g);
    }
    const pts17 = (J) => {
      const L = (a, b, u) => lerpP(a, b, u), out = [
        [L(J.hip, J.neck, 0.4), 44, 13, 0], [L(J.hip, J.neck, 0.08), 36, 12, 1], [L(J.hip, J.neck, 0.7), 40, 12, 1], [L(J.hip, J.neck, 0.96), 34, 10, 1], [[J.head.c[0], J.head.c[1] + 5], 32, 10.5, 2]];
      for (let i = 0; i < 2; i++) out.push([L(J.hip, J.knee[i], 0.55), 25, 8.5, 2], [J.knee[i], 22, 8, 2], [L(J.knee[i], J.foot[i], 0.55), 15, 6.5, 3], [J.elbow[i], 22, 7.5, 2], [J.hand[i], 17, 6, 3]);
      return out;
    };
    function burnFx17(F, J, st) {
      if (!F._b17) {
        const id = "b17_" + (hash(String(F.id)) % 1000000) + "_" + (++B17N), g = el("g", {}, F.g), defs = el("defs", {}, g), B = { g };
        const gr = el("radialGradient", { id: id + "gl" }, defs); el("stop", { offset: 0, "stop-color": "#ffae4a", "stop-opacity": 1 }, gr); el("stop", { offset: 1, "stop-color": "#ff6a1a", "stop-opacity": 0 }, gr);
        const sg = el("radialGradient", { id: id + "sm" }, defs); [[0, "#1c1917", 0.95], [0.6, "#24201d", 0.7], [1, "#2c2724", 0]].forEach(([of, c, a]) => el("stop", { offset: of, "stop-color": c, "stop-opacity": a }, sg));
        B.gl = el("g", {}, null); F.g.insertBefore(B.gl, F.g.firstChild); // the pool of light on the ground, behind the body
        B.pool = el("ellipse", { fill: `url(#${id}gl)`, opacity: 0 }, B.gl);
        B.halo = el("ellipse", { fill: `url(#${id}gl)`, opacity: 0 }, g);
        B.smoke = Array.from({ length: 9 }, () => el("circle", { fill: `url(#${id}sm)`, opacity: 0 }, g));
        // ONE gradient for the whole mantle (user space, its top / bottom follow the flames each frame): per-unit gradients restarted
        // at every unit and stacked yellow bases over red tips — the body read as a pile of boxes
        const lgU = (gid, stops) => { const e = el("linearGradient", { id: gid, gradientUnits: "userSpaceOnUse", x1: 0, y1: -180, x2: 0, y2: 0 }, defs); stops.forEach(([of, c]) => el("stop", { offset: of, "stop-color": c }, e)); return e; };
        B.gO = lgU(id + "go", [[0, "#9e1f0c"], [0.3, "#d23c17"], [0.6, "#ef7224"], [1, "#ffac3a"]]); B.gM = lgU(id + "gm", [[0, "#f48a2c"], [0.45, "#ffb03a"], [1, "#ffd862"]]);
        const K = { ...F13.kit(defs, id), outer: `url(#${id}go)`, mid: `url(#${id}gm)` }, Ly = F17.layers(g, K), base = String(F.id);
        B.U = Array.from({ length: 15 }, (_, i) => ({ U: F17.unit(Ly, K), s: fr(base + "u" + i) }));
        B.speck = Array.from({ length: 8 }, () => el("circle", { fill: "#ff8a2a", opacity: 0 }, g));
        B.wisp = Array.from({ length: 3 }, () => el("path", { fill: "none", stroke: "#8d8a86", "stroke-width": 1.1, "stroke-linecap": "round", opacity: 0 }, g));
        F._b17 = B;
      }
      const B = F._b17, k = st.k || 0, ch = st.char || 0, sm = st.smoke || 0, t = st.t || 0, age = st.age ?? 9, since = st.since ?? -1, sd = hash(F.id) % 97;
      if (F.g.lastChild !== B.g) F.g.appendChild(B.g);
      if (F.g.firstChild !== B.gl) F.g.insertBefore(B.gl, F.g.firstChild);
      charTint17(F, [B.g, B.gl, F.propG, F.shadow], ch);
      const lying = J.head.c[1] > -38, P = pts17(J), sp = lying ? 0.04 : -0.16;
      let gTop = 1e9, gBot = -1e9;
      P.forEach(([p, h0, w0, ord], i) => {
        const T = B.U[i], ign = smooth(clamp((age - ord * 0.1) / 0.25, 0, 1)), ki = ign * (k >= 0.999 ? 1 : Math.pow(k, 1 + 0.5 * ord));
        if (ki < 0.03) { F17.hideU(T.U); return; }
        const hh = h0 * (lying ? 0.6 : 1) * ki * (0.72 + 0.5 * T.s), bw = w0 * (lying ? 1.05 : 1.1) * (0.6 + 0.4 * ki); // each unit its own height and lean: no saw-tooth
        const rb = lying ? 0.35 : 1.1, by = lying ? Math.min(p[1], -1) : p[1] - bw * 0.3; // a body on the ground: flames sit ON it (shallow bottoms, never below the ground line)
        F17.drawU(T.U, p[0] + (T.s - 0.5) * w0 * 0.6, by, bw, hh, t + i * 0.37 + sd, T.s, sp + (fr(String(T.s) + "l") - 0.5) * 0.36, 1, rb);
        gTop = Math.min(gTop, by - hh); gBot = Math.max(gBot, by + bw * rb * 0.75);
      });
      if (gBot > gTop) { const y1 = n2(gTop), y2 = n2(gBot + 2); B.gO.setAttribute("y1", y1); B.gO.setAttribute("y2", y2); B.gM.setAttribute("y1", n2(gTop + (gBot - gTop) * 0.25)); B.gM.setAttribute("y2", y2); }
      const mid = lerpP(J.hip, J.neck, 0.5), xs = P.map((q) => q[0][0]), x0 = Math.min(...xs), x1 = Math.max(...xs);
      B.pool.setAttribute("cx", n2((x0 + x1) / 2)); B.pool.setAttribute("cy", -0.5); B.pool.setAttribute("rx", n2(Math.max(44, (x1 - x0) * 0.75 + 24))); B.pool.setAttribute("ry", 10);
      B.pool.setAttribute("opacity", n2(0.42 * k * (0.9 + 0.1 * Math.sin(t * 11 + sd))));
      B.halo.setAttribute("cx", n2(mid[0])); B.halo.setAttribute("cy", n2(mid[1] - 10)); B.halo.setAttribute("rx", n2(lying ? 60 : 38)); B.halo.setAttribute("ry", n2(lying ? 34 : 52)); B.halo.setAttribute("opacity", n2(0.26 * k));
      // the smoke column: off the shoulders of a standing body (trailing back), straight up off a lying one; thinner once the flames die
      const src = lying ? [mid[0], mid[1] - 8] : [J.neck[0], J.neck[1] - 12], smk = Math.max(k, 0.45 * sm);
      B.smoke.forEach((c, i) => {
        const age2 = ((t * 0.62 + i / B.smoke.length + sd * 0.013) % 1 + 1) % 1, on = smk * (1 - age2) * Math.min(1, age2 * 5);
        if (on < 0.01) { c.setAttribute("opacity", 0); return; }
        c.setAttribute("cx", n2(src[0] - (lying ? 6 : 36) * age2 + Math.sin(t * 1.3 + i) * 4)); c.setAttribute("cy", n2(src[1] - 6 - age2 * 130));
        c.setAttribute("r", n2((7 + age2 * 26) * (0.6 + 0.4 * smk))); c.setAttribute("opacity", n2(0.62 * on));
      });
      // glowing specks on the charred body after the fall, dying out
      const sk = since < 0 ? 0 : clamp(1 - (since - 4) / 8, 0, 1) * sm;
      B.speck.forEach((c, i) => {
        const p = P[(i * 2 + 1) % P.length][0], fl = 0.5 + 0.5 * Math.sin(t * (2.2 + i * 0.7) + i * 1.9 + sd);
        if (sk * fl < 0.03) { c.setAttribute("opacity", 0); return; }
        c.setAttribute("cx", n2(p[0] + ((i * 37) % 7) - 3)); c.setAttribute("cy", n2(p[1] - ((i * 13) % 5))); c.setAttribute("r", n2(1.2 + 0.6 * fl));
        c.setAttribute("fill", fl > 0.7 ? "#ffd666" : "#ff7a22"); c.setAttribute("opacity", n2(0.85 * sk * fl));
      });
      B.wisp.forEach((w, i) => {
        if (sm < 0.02) { w.setAttribute("opacity", 0); return; }
        const p = [mid, J.hip, J.head.c][i], a2 = ((t * 0.35 + i * 0.33) % 1 + 1) % 1, xw = p[0] + (i - 1) * 4, yw = p[1] - 2, hw = 26 + a2 * 22, swv = 5 + 3 * Math.sin(t * 1.3 + i);
        w.setAttribute("d", `M${n2(xw)},${n2(yw)} C${n2(xw + swv)},${n2(yw - hw * 0.35)} ${n2(xw - swv)},${n2(yw - hw * 0.65)} ${n2(xw + swv * 0.5)},${n2(yw - hw)}`);
        w.setAttribute("opacity", n2(0.55 * sm * (1 - a2 * 0.6)));
      });
    }
    const burnFxAny = (F, J, b, t) => { if (b.m17) { const L = burnLook(b, t); L.age = t - b.at; L.since = t - b.fall; burnFx17(F, J, L); } else burnFx(F, J, burnLook(b, t)); };
    // the burn's look at time t: { k, char, smoke } (at = catches, fall = drops; smoulder: wisps for the rest of the shot)
    function burnLook(b, t) {
      if (t < b.at) return { k: 0, char: 0, smoke: 0 };
      const up = smooth(clamp((t - b.at) / 0.3, 0, 1)), die = 1 - smooth(clamp((t - b.fall - 0.5) / 1.6, 0, 1));
      const k = up * (t < b.fall + 0.5 ? 1 : 0.12 + 0.88 * die) * (t > b.fall + 3.5 ? 1 - smooth(clamp((t - b.fall - 3.5) / 1.5, 0, 1)) : 1);
      const char = Math.min(1, 0.15 + 0.85 * smooth(clamp((t - b.at) / Math.max(0.6, b.fall - b.at + 0.8), 0, 1)));
      const smoke = b.smoulder === false ? 0 : smooth(clamp((t - b.fall - 0.8) / 1.2, 0, 1));
      return { k, char, smoke, t };
    }

    // ================= mount: burn strikes → flame jets + target burns; pole holds; actor burns → steps =================
    const BURN_POSES = new Set(["burn", "wand_aim", "wand_aim_low", "wand_aim_up", "wand_sweep"]);
    const heldAtT = (A, T, h) => { let p = h === 0 ? A.prop2 : A.prop; for (const r of (A.do || []).slice().sort((a, b) => a.t - b.t)) { if (r.t > T) break; if (h === 0 && r.prop2 !== undefined) p = r.prop2; if (h !== 0 && r.prop !== undefined) p = r.prop; } return (typeof p === "string" ? p : p && p.type) || null; };
    const hsOf = (S, A, T) => { const [x, y] = posBefore(A, T); return (A.s || scaleAt(S.plate, y, x)) * (A.spec.height || 1); };
    function addJet(S, o) { const g = el("g", {}, S.front); o._stage = S; S.objs.push({ o, g, E: OBJ.flame_jet.make(g, o, `${S.shot.id}fj${S.objs.length}`), sortable: false }); }
    function burnStrikes(S) {
      for (const A of S.list) {
        const steps = (A.do || []).filter((q) => q.strike && typeof q.strike === "object");
        for (const q of steps) {
          const K = q.strike, T = q.t, pose0 = K.pose || "burn";
          const wand = heldAtT(A, T, 1) === "weeder_wand";
          if (!(BURN_POSES.has(pose0) || (pose0 === "auto" && wand && !K.club))) continue;
          const keys = (K.targets || (K.target ? [K.target] : [])).filter((k) => S.actors[k]), n = Math.max(1, keys.length);
          const burst = K.burst ?? 0.5 + 0.25 * (n - 1);
          const [ax, ay] = posBefore(A, T), hs = hsOf(S, A, T);
          let pose = pose0, face = K.face;
          if (keys.length) {
            const B = S.actors[keys[0]], [bx, by] = posBefore(B, T), hb = hsOf(S, B, T);
            let Pb; try { Pb = poseOf(poseBefore(B, T)); } catch (e) { Pb = POSE.z_stand(); }
            const Jb = joints(Pb), lying = !!(Pb.rot || Pb.squashY) || Jb.head.c[1] > -30 || (B.do || []).some((r) => r.down && r.t < T);
            const dy = ((by + Jb.head.c[1] * hb) - (ay - 52 * hs)) / hs, dx = Math.abs(bx - ax) / hs;
            if (pose === "burn" || pose === "auto") pose = n >= 3 ? "wand_sweep" : H.MATRIX && H.MATRIX.wandPick ? H.MATRIX.wandPick(dx, dy, lying) : "wand_aim";
            if (face === undefined && Math.abs(bx - ax) > 2) face = Math.sign(bx - ax);
          } else if (pose === "burn" || pose === "auto") pose = "wand_aim";
          delete q.strike; q._burn38 = { pose, targets: keys, burst };
          const add = [{ t: Math.max(0, T - 0.22), pose, blend: 0.18, ...(face ? { face } : {}) }];
          const busy = (A.do || []).some((r) => r !== q && r.t > T && r.t < T + burst + 0.7 && (r.pose || r.go || r.strike || r.cycle));
          if (K.recover !== false && !busy) add.push({ t: T + burst + 0.2, pose: K.recover || "wand_ready", blend: 0.35 });
          A.do.push(...add);
          // the jet (one per burst); targets catch one after another across the burst
          addJet(S, { type: "flame_jet", actor: A.key, bursts: [[T, T + burst]], targets: keys, len: K.len, spread: K.spread, _auto: true });
          keys.forEach((k, i) => {
            const B = S.actors[k], w = { ...(K.burn || {}) }, b0 = B.burn && typeof B.burn === "object" ? B.burn : {};
            B.burn = { ...w, ...b0, at: b0.at ?? w.at ?? T + 0.08 + (n > 1 ? (i * burst) / n : 0) };
          });
        }
        // the wand swung as a club: a melee body blow measured at the wand's front (40 past the fist)
        for (const q of (A.do || []).filter((r) => r.strike && r.strike.pose === "auto" && r.strike.club && heldAtT(A, r.t, 1) === "weeder_wand")) q.strike = { ...q.strike, pose: "wand_club", wind: q.strike.wind || "wand_club_wind", weight: q.strike.weight || "heavy" }; // auto + club: true = the club
        for (const q of (A.do || []).filter((r) => r.strike && /^wand_club/.test(String(r.strike.pose)))) if (q.strike.tool === undefined) q.strike = { ...q.strike, tool: 40, vary: q.strike.vary ?? false };
      }
    }
    function poleHolds(S) {
      for (const A of S.list) {
        for (const q of (A.do || []).filter((r) => r.pole_hold)) {
          const P0 = q.pole_hold, B = S.actors[P0.target], T = q.t; if (!B) continue;
          const until = P0.until ?? T + 3, [hx, hy] = posBefore(A, T), hs = hsOf(S, A, T);
          let f = faceBefore(A, T); const [bx0] = posBefore(B, T); if (Math.abs(bx0 - hx) > 2) f = Math.sign(bx0 - hx);
          A.do.push({ t: Math.max(0, T - 0.3), pose: "catch_ready", face: f, blend: 0.2 }, { t: T, pose: "catch_hold", blend: 0.15 });
          if (P0.release !== false && !(A.do || []).some((r) => r.t > until && r.t < until + 0.6 && r.pose)) A.do.push({ t: until, pose: "catch_ready", blend: 0.3 });
          const bx = hx + f * 95 * hs, by = posBefore(B, T)[1];
          B.do = B.do || [];
          B.do.push({ t: T, go: { to: [bx, by], dur: 0.2, gait: "walk" }, face: -f }, { t: T + 0.2, cycle: { name: "z_strain", rate: 1.7 } });
          if (P0.until != null) B.do.push({ t: until, cycle: null, pose: B.spec.kind === "zombie" ? "z_stand" : "stand" });
          q._pole38 = { target: P0.target, until };
        }
      }
    }
    function burnActors(S) {
      for (const A of S.list) {
        const b = A.burn; if (!b || typeof b !== "object" || b.at == null) continue;
        const at = b.at, seed = A.key + ":" + at;
        let fall = typeof b.fall === "number" ? b.fall : at + 1.2 + 1.4 * fr(seed);
        fall = Math.min(Math.max(fall, at + 0.3), at + 10);
        A.do = A.do || [];
        const steps = [];
        const movingAt = (A.do || []).some((q) => q.go && q.t <= at && at < q.t + (q.go.dur || 1));
        const run = b.run || (movingAt ? { steps: 2, gait: "stagger" } : null); // caught on the move: it staggers on a couple of steps
        if (run) {
          const [x, y] = posBefore(A, at), f = faceBefore(A, at), hs = hsOf(S, A, at);
          const to = run.to || [x + f * (run.steps || 4) * 30 * hs, y];
          const stagger = run.gait === "stagger";
          steps.push({ t: at + 0.05, go: { to, dur: Math.max(0.3, fall - at - 0.05), gait: stagger ? "walk" : "run", cycle: stagger ? "burn_stagger" : "burn_run" } });
        } else steps.push({ t: at + 0.05, cycle: { name: "burn_flail", rate: 1.5 + 0.4 * fr(seed + "r") } });
        if (!(A.do || []).some((r) => r.down && r.t >= at - 0.01)) steps.push({ t: fall, down: { style: burnStyle(b.style, seed), dur: 0.9 } });
        A.do.push(...steps); A.do.sort((p, q) => p.t - q.t);
        Object.defineProperty(A, "_burn", { value: S.m17 ? { at, fall, smoulder: b.smoulder, m17: true } : { at, fall, smoulder: b.smoulder }, configurable: true });
      }
    }
    Object.defineProperty(OBJ, "__e38pre", { enumerable: false, value: (S) => {
      const any = S.list.some((A) => A.burn || (A.do || []).some((q) => q.pole_hold || (q.strike && typeof q.strike === "object" && (BURN_POSES.has(q.strike.pose) || q.strike.pose === "auto" || /^wand_club/.test(String(q.strike.pose))))));
      if (!any) return;
      burnStrikes(S); poleHolds(S); burnActors(S);
      for (const A of S.list) if (A.do) A.do.sort((p, q) => p.t - q.t);
    } });
    Object.defineProperty(OBJ, "__e38fx", { enumerable: false, value: (A, J, t) => burnFxAny(A.F, J, A._burn, t) });

    // ================= crowd kill `burn` =================
    // crowd kill { …, burn: true | { run?: px (along the way it faces; default: on as it was going, 0.6 × its height), fall?: s from
    // catching to dropping (1.2–2.6), style?, smoulder? } } — each member of the wave catches at its kill time, runs / staggers on, drops.
    Object.defineProperty(OBJ, "__e38burn", { enumerable: false, value: (W, out, pre) => {
      const o = W.burn === true ? {} : W.burn;
      out.forEach((e, i) => { if (e && e !== (pre && pre[i]) && !e.burn) out[i] = { ...e, burn: { ...o } }; });
    } });
    Object.defineProperty(OBJ, "__e38crowdBurn", { enumerable: false, value: (C, members, mi, m, K, tz, plate, z) => {
      const cs0 = crowdState(C, m, K.t), x0 = cs0.x, y0 = cs0.y, mvng = cs0.mv && cs0.mv.u > 0 && cs0.mv.u < 1;
      const f0 = mvng ? (cs0.mv.tx > cs0.mv.sx ? 1 : -1) : cs0.dir || m.face, ms = scaleAt(plate, y0, x0, C.ground) * (C.scale || 1), hs = ms * ((m.F.spec && m.F.spec.height) || 1);
      const bw = K.burn, seed = (m.ph * 977.31).toFixed(3), fd = bw.fall ?? 1.2 + 1.4 * fr(seed), runPx = bw.run ?? (mvng ? 60 : 24) * hs;
      const tau = tz - K.t, sty = burnStyle(bw.style || (K.style !== "mix" ? K.style : null), seed);
      let x = x0, J, ex = null;
      if (tau < fd) {
        const u = tau / fd; x = x0 + f0 * runPx * (1 - (1 - u) * (1 - u));
        const pose = runPx > 4 ? CYCLE.burn_run(Math.abs(x - x0) / (30 * hs) + m.ph) : CYCLE.burn_flail(tau * 1.6 + m.ph);
        J = joints(pose);
      } else {
        x = x0 + f0 * runPx;
        J = downJ(sty, tau - fd, joints(z ? POSE.z_stand() : POSE.stand()), 0.9); ex = downExpr(tau - fd, 0.9);
      }
      m.cy = y0;
      draw(m.F, { x, y: y0, s: ms, face: f0, joints: J, expr: z ? "zombie" : "scared", exprOver: ex, t: tz, noShadow: false });
      burnFxAny(m.F, J, C._m17 ? { at: K.t, fall: K.t + fd, smoulder: bw.smoulder, m17: true } : { at: K.t, fall: K.t + fd, smoulder: bw.smoulder }, tz);
      if (m.F._puff) bodyPuff(m.F, null, -1, false);
      return true;
    } });

    // ================= flame_jet =================
    // { type: "flame_jet", actor, bursts: [[t0, t1], …] | at + until, len? (m, 4), spread? (deg half-angle, 10), sweep?: [deg0, deg1]
    //   (swung across each burst; a written jet without targets), targets?: [key…] (aimed at their chests, swept across them in order),
    //   aim?: [x, y], dry?: { at, cough?: [t…], gurgle?: true, last?: t }, smoke?: true, glow?: true, color?, front?: true }
    OBJ.flame_jet = {
      make(g, o, id) {
        const E = { G: el("g", { opacity: 0 }, g) };
        E.glowG = el("ellipse", { fill: "#ff8a2a", opacity: 0 }, E.G); E.glowN = el("ellipse", { fill: "#ffb347", opacity: 0 }, E.G);
        E.smoke = Array.from({ length: 12 }, () => el("circle", { fill: "#2e2b2a", opacity: 0 }, E.G));
        E.outer = el("path", { fill: o.color || "#e8521c", stroke: "#5a1608", "stroke-linejoin": "round" }, E.G);
        E.mid = el("path", { fill: "#f7962a" }, E.G); E.core = el("path", { fill: "#ffe27a" }, E.G);
        E.puffs = Array.from({ length: 9 }, () => el("path", { fill: "#f26a1e", stroke: "#5a1608", "stroke-linejoin": "round" }, E.G));
        E.ball = Array.from({ length: 4 }, (_, i) => el("circle", { fill: ["#e8521c", "#f7962a", "#f26a1e", "#ffe27a"][i], stroke: i < 3 ? "#5a1608" : "none" }, E.G));
        E.cough = Array.from({ length: 4 }, () => el("circle", { fill: "#f7962a", stroke: "#5a1608", opacity: 0 }, E.G));
        if (o._stage && o._stage.m17) { // M17: tongues licking up off the stream + a rolling bloom at its end (F17 units), puffs without outlines
          E.m17 = true; const d = el("defs", {}, E.G), K = F13.kit(d, id + "j17"), L = F17.layers(E.G, K);
          E.lick = Array.from({ length: 7 }, (_, i) => ({ U: F17.unit(L, K), s: fr(id + "lk" + i) }));
          E.bloom = Array.from({ length: 3 }, (_, i) => ({ U: F17.unit(L, K), s: fr(id + "bl" + i) }));
          E.puffs.forEach((p) => { p.setAttribute("stroke", "none"); p.setAttribute("fill", "#f7962a"); });
        }
        return E;
      },
      draw(E, o, t, on, S) {
        const hide = () => E.G.setAttribute("opacity", 0);
        const A = S.actors[o.actor];
        if (!on || !A || !A.J || !A.cur || A.cur.hidden) return hide();
        const pr = A.cur.prop ? (typeof A.cur.prop === "string" ? { type: A.cur.prop, hand: 1 } : A.cur.prop) : null, m = pr && H.gunMuzzle(A.J, pr);
        if (!m) return hide();
        const hs = (A.cur.rideS || A.cur.sNow) * (A.spec.height || 1), f = A.cur.face || 1;
        const P0 = [A.cur.x + f * m.p[0] * hs, A.cur.y + m.p[1] * hs], ang = (f > 0 ? m.ang : 180 - m.ang) * D2R;
        const L = (o.len ?? 4) * U_PER_M * hs, spread = ((o.spread ?? 9) * Math.PI) / 180;
        const bursts = (o.bursts || (o.at != null ? [[o.at, o.until ?? o.at + 1]] : [])).map((b) => [b[0], b[1]]);
        const D = o.dry;
        if (D && D.at != null) for (const b of bursts) if (b[1] > D.at) b[1] = Math.max(b[0], D.at);
        // the burst at t (+ a 0.3 s detached tail after it ends); dry coughs / the last tongue
        let cur = null;
        for (const [a, b] of bursts) if (t >= a && t < b + 0.3) { cur = { a, b, lenK: 1 }; break; }
        if (!cur && D && D.last != null && t >= D.last && t < D.last + 0.55 + 0.3) cur = { a: D.last, b: D.last + 0.55, lenK: 0.75, last: true };
        const coughs = D ? (D.cough || []).filter((c) => t >= c && t < c + 0.2) : [];
        const gurg = D && D.gurgle && t > D.at && (D.last == null || t < D.last);
        E.G.setAttribute("opacity", 1);
        // coughs: short broken puffs at the nozzle
        E.cough.forEach((c, i) => {
          const tc = coughs[0], u = tc != null ? (t - tc) / 0.2 : -1, g2 = gurg && !coughs.length && Math.sin(t * 31 + i * 2) > 0.6;
          if (u < 0 && !g2) { c.setAttribute("opacity", 0); return; }
          const d = (u >= 0 ? (0.06 + 0.07 * i + 0.25 * u) : 0.02 + 0.015 * i) * L, r = (u >= 0 ? 5 + 5 * u : 2.4) * hs * (1 - 0.15 * i);
          c.setAttribute("cx", n2(P0[0] + Math.cos(ang) * d)); c.setAttribute("cy", n2(P0[1] + Math.sin(ang) * d - (u >= 0 ? u * 6 * hs : 0)));
          c.setAttribute("r", n2(Math.max(0.5, r))); c.setAttribute("stroke-width", n2(0.8 * hs)); c.setAttribute("opacity", n2(u >= 0 ? 1 - u : 0.8));
        });
        const smokeOnly = !cur;
        if (!cur) { E.outer.setAttribute("d", ""); E.mid.setAttribute("d", ""); E.core.setAttribute("d", ""); E.puffs.forEach((p) => p.setAttribute("d", "")); E.ball.forEach((b) => b.setAttribute("opacity", 0)); E.glowG.setAttribute("opacity", 0); E.glowN.setAttribute("opacity", 0); }
        if (!cur && E.m17) [...E.lick, ...E.bloom].forEach((q) => F17.hideU(q.U));
        // the path: from the tip along the wand, bending onto the target(s); else straight (+ sweep), the end lifting a little
        let P1, Cc;
        if (cur) {
          const ub = clamp((t - cur.a) / Math.max(0.05, cur.b - cur.a), 0, 1), dir = [Math.cos(ang), Math.sin(ang)];
          const tk = (o.targets || []).map((k) => S.actors[k]).filter((B) => B && B.cur && !B.cur.hidden && B.J);
          let aimP = o.aim || null;
          if (tk.length) {
            const pts = tk.map((B) => { const hb = (B.cur.rideS || B.cur.sNow) * (B.spec.height || 1), c = B.J.hip && B.J.sh ? lerpP(B.J.hip, B.J.sh, 0.6) : [0, -62]; return [B.cur.x + (B.cur.face || 1) * c[0] * hb, B.cur.y + c[1] * hb]; });
            const ft = pts.length === 1 ? 0 : ub * (pts.length - 1), i0 = Math.min(pts.length - 1, Math.floor(ft)), i1 = Math.min(pts.length - 1, i0 + 1), fu = smooth(ft - i0);
            aimP = [lerp(pts[i0][0], pts[i1][0], fu), lerp(pts[i0][1], pts[i1][1], fu)];
          }
          if (aimP) {
            const dx = aimP[0] - P0[0], dy = aimP[1] - P0[1], dd = Math.hypot(dx, dy) || 1, Lt = Math.min(L, dd * 1.12);
            P1 = [P0[0] + (dx / dd) * Lt, P0[1] + (dy / dd) * Lt - 0.04 * Lt]; Cc = [P0[0] + dir[0] * Lt * 0.45, P0[1] + dir[1] * Lt * 0.45];
          } else {
            const sw = o.sweep ? (lerp(o.sweep[0], o.sweep[1], smooth(ub)) * Math.PI) / 180 : 0, a2 = ang + sw * f, Lb = L * cur.lenK;
            P1 = [P0[0] + Math.cos(a2) * Lb, P0[1] + Math.sin(a2) * Lb - 0.1 * Lb]; Cc = [P0[0] + Math.cos(a2) * Lb * 0.5, P0[1] + Math.sin(a2) * Lb * 0.5];
          }
          const grow = smooth(clamp((t - cur.a) / 0.14, 0, 1)), tail = smooth(clamp((t - cur.b) / 0.3, 0, 1));
          const at = (s) => [(1 - s) * (1 - s) * P0[0] + 2 * (1 - s) * s * Cc[0] + s * s * P1[0], (1 - s) * (1 - s) * P0[1] + 2 * (1 - s) * s * Cc[1] + s * s * P1[1]];
          const Lc = Math.hypot(P1[0] - P0[0], P1[1] - P0[1]), w0 = 2.4 * hs, w1 = E.m17 ? Math.max(w0 * 2.4, Math.tan(spread) * Lc * 0.6) : Math.max(w0 * 2, Math.tan(spread) * Lc * 0.6);
          const width = (s) => w0 + (w1 - w0) * Math.pow(s, 0.8);
          const band = (sc, s0, s1) => {
            const n = 16, Lf = [], Rt = [];
            for (let i = 0; i <= n; i++) {
              const s = s0 + (s1 - s0) * (i / n), p = at(s), q = at(Math.min(1, s + 0.02)), l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, nx = -(q[1] - p[1]) / l, ny = (q[0] - p[0]) / l;
              const w = width(s) * sc * (1 + 0.16 * Math.sin(t * 34 + s * 13) + 0.08 * Math.sin(t * 53 + s * 29)), wob = 0.12 * width(s) * Math.sin(t * 21 + s * 9);
              Lf.push([p[0] + nx * (w + wob), p[1] + ny * (w + wob)]); Rt.push([p[0] - nx * (w - wob), p[1] - ny * (w - wob)]);
            }
            return "M" + Lf.map((p) => `${n2(p[0])},${n2(p[1])}`).join(" L") + " L" + Rt.reverse().map((p) => `${n2(p[0])},${n2(p[1])}`).join(" L") + " Z";
          };
          const s0 = tail, s1 = Math.max(s0 + 0.001, grow);
          E.outer.setAttribute("d", s1 - s0 > 0.02 ? band(1, s0, s1) : ""); E.outer.setAttribute("stroke-width", n2(Math.max(0.8, 1.1 * hs)));
          E.mid.setAttribute("d", s1 - s0 > 0.02 ? band(0.62, s0, Math.max(s0, s1 - 0.03)) : ""); E.core.setAttribute("d", s1 - s0 > 0.05 ? band(0.28, s0, Math.min(s1, s0 + (s1 - s0) * 0.75)) : "");
          // rolling tongues flowing out along the stream
          E.puffs.forEach((p, i) => {
            const s = s0 + (s1 - s0) * (((t * 2.6 + i / E.puffs.length) % 1)), c = at(s), r = width(s) * (0.55 + 0.25 * Math.sin(i * 1.7 + t * 9));
            if (s1 - s0 < 0.05) { p.setAttribute("d", ""); return; }
            const rx = r * (1.15 + 0.15 * Math.sin(t * 7 + i)), ry = r * 0.72;
            p.setAttribute("d", `M${n2(c[0] - rx)},${n2(c[1])} A${n2(rx)},${n2(ry)} 0 1,0 ${n2(c[0] + rx)},${n2(c[1])} A${n2(rx)},${n2(ry)} 0 1,0 ${n2(c[0] - rx)},${n2(c[1])} Z`); p.setAttribute("stroke-width", n2(Math.max(0.6, 0.8 * hs)));
          });
          // the ball of flame rolling at the end (once the front has arrived)
          const bk = grow >= 0.98 && tail < 0.9 ? 1 - tail : 0;
          E.ball.forEach((b, i) => {
            const a = t * 5 + i * 1.9, r = w1 * (0.78 - 0.14 * i) * (0.9 + 0.12 * Math.sin(t * 17 + i)), off = w1 * 0.28;
            b.setAttribute("cx", n2(P1[0] + Math.cos(a) * off * (i < 3 ? 1 : 0.2))); b.setAttribute("cy", n2(P1[1] + Math.sin(a) * off * 0.6 - (i === 3 ? w1 * 0.1 : 0)));
            b.setAttribute("r", n2(Math.max(0.5, i === 3 ? r * 0.55 : r))); b.setAttribute("stroke-width", n2(Math.max(0.6, hs))); b.setAttribute("opacity", n2(E.m17 ? 0 : bk));
          });
          if (o.glow !== false) {
            const mx = (P0[0] + P1[0]) / 2, gy = Math.max(A.cur.y, (P0[1] + P1[1]) / 2);
            E.glowG.setAttribute("cx", n2(mx)); E.glowG.setAttribute("cy", n2(gy)); E.glowG.setAttribute("rx", n2(Lc * 0.55 + 20 * hs)); E.glowG.setAttribute("ry", n2(Lc * 0.1 + 8 * hs));
            E.glowG.setAttribute("opacity", n2(0.15 * grow * (1 - tail) * (0.9 + 0.1 * Math.sin(t * 13))));
            E.glowN.setAttribute("cx", n2(P1[0])); E.glowN.setAttribute("cy", n2(P1[1])); E.glowN.setAttribute("rx", n2(w1 * 2)); E.glowN.setAttribute("ry", n2(w1 * 1.6)); E.glowN.setAttribute("opacity", n2(0.18 * bk));
          }
          if (E.m17) { // M17: tongues licking up off the stream's top edge (fire rises) + a bloom of flame rolling up at its end
            const run = s1 - s0;
            E.lick.forEach((q, i) => {
              const s = s0 + run * (0.28 + 0.11 * i), c = at(s), wd = width(s);
              if (run < 0.1) { F17.hideU(q.U); return; }
              F17.drawU(q.U, c[0], c[1] - wd * 0.3, wd * 0.42, wd * (0.85 + 0.35 * Math.sin(t * 6 + i * 1.7)) * Math.min(1, run * 3) * (0.4 + 0.6 * (0.28 + 0.11 * i)) * (1 - tail), t + i * 0.29, q.s, -0.2 * f, 1);
            });
            E.bloom.forEach((q, i) => {
              if (bk < 0.02) { F17.hideU(q.U); return; }
              F17.drawU(q.U, P1[0] + (i - 1) * w1 * 0.55, P1[1] + w1 * 0.45, w1 * 0.62, w1 * [2.5, 1.9, 1.6][i] * bk, t + i * 0.43, q.s, 0.1 * f, 1);
            });
          }
          E._lastEnd = P1; E._lastW = w1;
        }
        // black smoke off the burning end (on during a burst, rising away for 1.5 s after)
        const lastB = bursts.filter((b) => b[0] <= t).pop(), endT = lastB ? lastB[1] : null, emit = cur ? 1 : endT != null ? 1 - clamp((t - endT) / 1.5, 0, 1) : 0;
        const SP = E._lastEnd;
        E.smoke.forEach((c, i) => {
          if (o.smoke === false || !SP || emit <= 0.01) { c.setAttribute("opacity", 0); return; }
          const age = ((t * 0.8 + i / E.smoke.length) % 1 + 1) % 1, r = ((E._lastW || 10) * 0.6 + age * 22 * hs);
          c.setAttribute("cx", n2(SP[0] - f * age * 30 * hs + Math.sin(t + i) * 4 * hs)); c.setAttribute("cy", n2(SP[1] - age * 110 * hs)); c.setAttribute("r", n2(r));
          c.setAttribute("opacity", n2(0.36 * emit * (1 - age) * Math.min(1, age * 4)));
        });
        if (smokeOnly && emit <= 0.01 && !coughs.length && !gurg) hide();
      },
    };

    // ================= crowds: living mixes, animal coats + behaviours =================
    // a NON-zombie crowd with `mix` naming a world mix of living variants (every one kind != "zombie": W01 `show_living`) picks its
    // members from it (white heads); any other mix on a living crowd is ignored as before
    Object.defineProperty(OBJ, "__e38liveMix", { enumerable: false, value: (C, world, cast, r, i) => {
      const mix = world && world.crowd_mix && world.crowd_mix[C.mix];
      if (!mix || !mix.length || !mix.every((v) => world.variants[v] && world.variants[v].kind && world.variants[v].kind !== "zombie")) return null;
      const v = mix[Math.floor(r() * mix.length)];
      return { ...resolve(cast, v, world), id: `${v}#l${i}` };
    } });
    if (CARRY && CARRY.pitchfork && !CARRY.fork_hay) CARRY.fork_hay = CARRY.pitchfork;
  }
  // ---- H2-E038 engine pass A END (stage)
  // ---- H2-E038 engine pass B (set pieces, 2026-11-20) — guides: set-pieces.md "H2-E038 set pieces" (bonfire, embers, carry_fire,
  // path_fire, fog_bank, big_wheel, wind_wheel, hand_pump, conveyor, grain_funnel, grain_sink, wire_fence, wind_ripple, crowd kill `sink`,
  // crowd phases `paths` / `heave`, crowd `follow` on an actor), animals-farm-site.md "H2-E038 set pieces: herds, pens, troughs" (stampede,
  // crowd kill `trample`, gate_row, hurdles, trough, flies). Everything is OPT-IN (new names / fields): a shot without them is built and
  // drawn exactly as before. Hooks outside this block (one line each, inert without the new fields): crowdKills (`W.trample || W.sink` →
  // OBJ.__e38bKills) and crowdState (`C._st38`: set only on a crowd with a `paths` / `heave` phase).
  {
    const r1 = (v) => (Number.isFinite(v) ? Math.round(v * 10) / 10 : 0).toString(), r2 = (v) => (Number.isFinite(v) ? Math.round(v * 100) / 100 : 0).toString(), r3 = (v) => (Number.isFinite(v) ? Math.round(v * 1000) / 1000 : 0).toString();
    const pp = (p) => r1(p[0]) + "," + r1(p[1]);
    const polyD = (P) => (P && P.length ? "M" + P.map(pp).join(" L") + " Z" : "");
    const lineD = (P) => (P && P.length ? "M" + P.map(pp).join(" L") : "");
    const kv = (k, t, d0) => (k == null ? d0 : typeof k === "number" ? k : typeof k === "boolean" ? (k ? 1 : 0) : keyAt(k, t, d0));
    const onR = (k, t) => k === true || (Array.isArray(k) && k.some((w) => Array.isArray(w) && t >= w[0] && t < (w[1] ?? 1e9)));
    const hid = (o, k, v) => { try { Object.defineProperty(o, k, { value: v, enumerable: false, writable: true, configurable: true }); } catch (e) { /* frozen */ } return v; };
    const UM = 100 / 1.75; // figure units per metre (a person = 100 units ≈ 1.75 m)
    const rf = (s) => (hash(String(s)) % 10007) / 10007;
    const SHUT = { eyes: "closed", mouth: "none", noBlink: true };
    const sidB = (id, s) => String(id || "e38b").replace(/[^a-zA-Z0-9_-]/g, "") + s;
    const kpAt = (S, x, y) => scaleAt(S.plate, y, x) * UM; // stage px per metre at a foot point
    if (!OBJ.__l38b) Object.defineProperty(OBJ, "__l38b", { value: { make: () => ({}), draw: () => {} }, enumerable: false });
    const layerB = (S, z) => { const o = { type: "__l38b", z: z ?? 0 }, g = el("g", {}, null); S.objs.push({ o, g, E: {}, sortable: true }); return { g, o }; };
    // an object drawn with the actors (sorted at `z` / its foot y) unless `layer: "back"` | `front: true`
    const solidL = (S, g, o, z) => (o.layer === "back" || o.front || !S ? { g, o: { z: 0 } } : layerB(S, z));
    const vis = (G, on) => G.setAttribute("opacity", on ? 1 : 0);

    // ---- ground metric: stage point <-> ground metres (X across, Z depth) from the plate's ground line (pinhole, focal f px).
    // A level ground (a flat side-on stage: no size change with y) keeps screen y as the depth, scaled so 1 unit ≈ 1 m of depth band.
    function gMetric(S, x, y, f) {
      const [a, b] = groundFor(S.plate, clamp(x, 0, 1919), clamp(y, 0, 1079)), k = (b[1] - a[1]) / ((b[0] - a[0]) || 1), flat = Math.abs(k) < 0.02;
      const hAt = (yy) => Math.max(2, a[1] + k * (yy - a[0])), kp0 = hAt(y) / 1.75;
      return {
        flat,
        toG: (px, py) => { const kp = hAt(py) / 1.75; return flat ? [(px - 960) / kp, py / (kp0 * 0.3)] : [(px - 960) / kp, f / kp]; },
        toS: (X, Z) => {
          if (flat) { const yy = Z * kp0 * 0.3, kp = hAt(yy) / 1.75; return [960 + X * kp, yy, hAt(yy) / 100]; }
          const kp = f / Math.max(0.3, Z), h = kp * 1.75, yy = a[0] + (h - a[1]) / k; return [960 + X * kp, yy, h / 100];
        },
      };
    }

    // ================================================================ (1) stampede — a herd galloping along a ground path, any view
    // { type: "stampede", id, path: [[x, y], …] (the run's centre line on the ground, start → end; past the end they run on straight),
    //   at? (0: the front leaves path[0]), speed? (m/s, 9 — a gallop; ramps up over `ramp` 0.8 s) | keys?: [[t, metres]] (the front's
    //   distance along the path), len? (m, 24: nose of the first to tail of the last), width? (m, 5: across), n? (30), species? ("cow"),
    //   coats? (["red", "black", "white", "pied"] — pass A names), polled?: true (no horns), hit? (m, 1.1: contact radius for `trample`),
    //   focal? (1800 px), dust? (1), scale? (1), until?, seed? }
    // Each beast is drawn by the view its run has on the screen: across → the rig's side-view animal at a gallop; toward the camera →
    // a code FRONT view (head low, horns, ears, the forelegs pumping); away → a code BACK view (rump, tail, hind legs kicking up dust).
    // Members leave the path start one after another (`len` deep) and are sorted with the actors by their feet. Points: `front`, `tail`.
    // Crowd kill `{ trample: "<stampede id>" }` (below) knocks the dead in its way flying / under the hooves.
    const STP_COAT = (spec) => { const pied = !!(spec.look && spec.look.patches); const base = spec.species === "sheep" ? "#ece6d6" : "#7a4a2e"; return { body: spec.color || (pied ? "#f2efe6" : base), head: spec.headColor || spec.color || (pied ? "#f2efe6" : base), pied }; };
    function stpPrep(o, S) {
      if (o._stp && o._stp.S === S) return o._stp;
      const P = o.path && o.path.length > 1 ? o.path : [[200, 900], [1700, 900]], f = o.focal ?? 1800, GM = gMetric(S, P[0][0], P[0][1], f);
      const W = P.map((p) => GM.toG(p[0], p[1])), cum = [0];
      for (let i = 1; i < W.length; i++) cum.push(cum[i - 1] + Math.hypot(W[i][0] - W[i - 1][0], W[i][1] - W[i - 1][1]));
      return hid(o, "_stp", { S, GM, W, cum, L: cum[cum.length - 1] });
    }
    function stpAt(T, d) {
      const W = T.W, c = T.cum; let i = 0; while (i < W.length - 2 && d > c[i + 1]) i++;
      const a = W[i], b = W[i + 1], L = (c[i + 1] - c[i]) || 1e-6, u = (d - c[i]) / L, dir = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
      return { p: [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u], dir };
    }
    const stpFront = (o, t) => { if (o.keys) return keyAt(o.keys, t, 0); const tau = t - (o.at ?? 0), v = o.speed ?? 9, rp = o.ramp ?? 0.8; if (tau <= 0) return 0; return tau < rp ? (v * tau * tau) / (2 * rp) : v * (tau - rp / 2); };
    function stpMember(o, T, M, t) {
      if (o.until != null && t >= o.until) return null;
      const D = stpFront(o, t), d = D * M.sp - M.back; if (d < 0) return null;
      const A = stpAt(T, d), nx = -A.dir[1], nz = A.dir[0], G = [A.p[0] + nx * M.lat, A.p[1] + nz * M.lat], s0 = T.GM.toS(G[0], G[1]);
      const B = stpAt(T, d + 0.6), s1 = T.GM.toS(B.p[0] + nx * M.lat, B.p[1] + nz * M.lat);
      if (![s0[0], s0[1], s0[2], s1[0], s1[1]].every(Number.isFinite)) return null;
      return { x: s0[0], y: s0[1], s: s0[2] * (o.scale || 1), dx: s1[0] - s0[0], dy: s1[1] - s0[1], d, g: G, dir: A.dir };
    }
    OBJ.stampede = {
      make(g, o, id) {
        const S = o._stage, n = o.n ?? 30, r = rng(hash("stp:" + (o.seed ?? id))), E = { M: [] };
        if (!S) return E;
        for (let i = 0; i < n; i++) {
          let spec = { kind: "animal", species: o.species || "cow", id: `stp${sidB(id, "")}_${i}` };
          if (H.E038 && spec.species !== "sheep") spec = H.E038.crowdSpec({ coats: o.coats || ["red", "black", "white", "pied"], seed: o.seed ?? 0 }, i, spec);
          const M = { back: r() * (o.len ?? 24), lat: (r() - 0.5) * (o.width ?? 5), ph: r(), sp: 0.94 + r() * 0.12, spec, col: STP_COAT(spec) };
          M.L = layerB(S, 0);
          M.dust = [0, 1, 2].map(() => el("ellipse", { fill: "#cbbd9b", opacity: 0 }, M.L.g));
          M.side = el("g", {}, M.L.g); M.F = figure(M.side, spec, { tag: `:stp${sidB(id, "")}:${i}` });
          const fv = (M.fv = el("g", { opacity: 0 }, M.L.g)), c = M.col, horn = !o.polled && spec.species !== "calf" && spec.species !== "sheep";
          const leg = () => ({ i: el("path", { fill: "none", stroke: INK, "stroke-width": 7.4, "stroke-linecap": "round", "stroke-linejoin": "round" }, fv), c: el("path", { fill: "none", stroke: c.body, "stroke-width": 4.4, "stroke-linecap": "round", "stroke-linejoin": "round" }, fv) });
          M.legB = leg(); M.body = el("path", { fill: c.body, stroke: INK, "stroke-width": 2.2, "stroke-linejoin": "round" }, fv);
          M.patch = el("path", { fill: "#232323", opacity: c.pied ? 1 : 0 }, fv); M.tail = el("path", { fill: "none", stroke: INK, "stroke-width": 2.6, "stroke-linecap": "round" }, fv);
          M.tuft = el("ellipse", { fill: "#2a2420", stroke: INK, "stroke-width": 1 }, fv); M.legF = leg();
          M.ears = el("path", { fill: c.head, stroke: INK, "stroke-width": 1.6, "stroke-linejoin": "round" }, fv);
          M.hornI = el("path", { fill: "none", stroke: INK, "stroke-width": horn ? 4.4 : 0, "stroke-linecap": "round" }, fv); M.horn = el("path", { fill: "none", stroke: "#efe6cc", "stroke-width": horn ? 2.2 : 0, "stroke-linecap": "round" }, fv);
          M.head = el("path", { fill: c.head, stroke: INK, "stroke-width": 2, "stroke-linejoin": "round" }, fv);
          M.blaze = el("path", { fill: "#f2efe6", opacity: !c.pied && spec.species === "cow" && c.body !== "#f2efe6" ? 1 : 0 }, fv);
          M.muz = el("ellipse", { fill: c.body === "#232323" ? "#4a3a36" : "#d9a796", stroke: INK, "stroke-width": 1.3 }, fv);
          M.dots = el("path", { fill: INK }, fv);
          E.M.push(M);
        }
        return E;
      },
      draw(E, o, t, on, S) {
        S = S || o._stage; if (!S || !E.M) return;
        if (S.m18 && OBJ.__m18A) return OBJ.__m18A.stpDraw(E, o, t, on, S, { stpPrep, stpMember, vis, layerB }); // motion 18 pass A: the herd at a real gallop (head low, bob, varied, 3/4 views)
        const T = stpPrep(o, S), dk = o.dust ?? 1;
        for (const M of E.M) {
          const q = on || t >= (o.at ?? 0) ? stpMember(o, T, M, t) : null;
          if (!q) { vis(M.L.g, false); M.L.o.z = -1e4; continue; }
          vis(M.L.g, true); M.L.o.z = q.y;
          const depth = Math.abs(q.dy) > 1.1 * Math.abs(q.dx), toward = q.dy > 0, ph = q.d / 2.6 + M.ph, phi = ph * 2 * Math.PI;
          if (!depth || T.GM.flat) {
            vis(M.side, true); vis(M.fv, false);
            const kit = H.animalKit(M.spec.species), sp = kit.sp, cyc = kit.cycle("run", true) ? "run" : "trot";
            draw(M.F, { x: q.x, y: q.y, s: q.s, face: q.dx >= 0 ? 1 : -1, pose: kit.cycle(cyc)(q.d * UM * q.s / (sp.stride * q.s * 2.5) + M.ph), t: t + M.ph, noShadow: false });
          } else {
            vis(M.side, false); vis(M.fv, true);
            M.fv.setAttribute("transform", `translate(${r1(q.x)},${r1(q.y)}) scale(${r3(q.s)})`);
            const bob = -2.5 * Math.abs(Math.sin(phi)), lg = (L, d) => { L.i.setAttribute("d", d); L.c.setAttribute("d", d); };
            if (toward) {
              const hn = 2.5 * Math.sin(phi), y0 = bob + hn;
              lg(M.legB, [0, 1].map((i) => { const sx = i ? 1 : -1, l = 6 * Math.max(0, Math.sin(phi + i * Math.PI + 1.2)); return `M${sx * 10},${r1(-40 + bob)} L${sx * 11},${r1(-2 - l)}`; }).join(" "));
              lg(M.legF, [0, 1].map((i) => { const sx = i ? 1 : -1, l = 13 * Math.max(0, Math.sin(phi + i * Math.PI)); return `M${sx * 8},${r1(-36 + bob)} L${r1(sx * 9.5)},${r1(-20 - l * 0.6 + bob * 0.5)} L${r1(sx * 8.5)},${r1(-l)}`; }).join(" "));
              M.body.setAttribute("d", `M-20,${r1(-50 + bob)} a20,16.5 0 1,0 40,0 a20,16.5 0 1,0 -40,0 Z`);
              M.patch.setAttribute("d", `M3,${r1(-58 + bob)} a8,6 0 1,0 16,0 a8,6 0 1,0 -16,0 Z`);
              M.tail.setAttribute("d", ""); M.tuft.setAttribute("rx", 0); M.tuft.setAttribute("ry", 0);
              M.ears.setAttribute("d", [-1, 1].map((sx) => `M${sx * 9},${r1(-60 + y0)} Q${sx * 16},${r1(-63.5 + y0)} ${sx * 21},${r1(-58 + y0)} Q${sx * 15},${r1(-55.5 + y0)} ${sx * 9},${r1(-57 + y0)} Z`).join(" "));
              const hd = [-1, 1].map((sx) => `M${sx * 7},${r1(-64 + y0)} Q${sx * 14},${r1(-66 + y0)} ${sx * 16},${r1(-73 + y0)}`).join(" "); M.hornI.setAttribute("d", hd); M.horn.setAttribute("d", hd);
              M.head.setAttribute("d", `M-9.5,${r1(-63 + y0)} C-11,${r1(-50 + y0)} -7.5,${r1(-35 + y0)} -6.5,${r1(-28 + y0)} C-5,${r1(-22 + y0)} 5,${r1(-22 + y0)} 6.5,${r1(-28 + y0)} C7.5,${r1(-35 + y0)} 11,${r1(-50 + y0)} 9.5,${r1(-63 + y0)} C5,${r1(-66.5 + y0)} -5,${r1(-66.5 + y0)} -9.5,${r1(-63 + y0)} Z`);
              M.blaze.setAttribute("d", `M-3,${r1(-63 + y0)} L3,${r1(-63 + y0)} L1.8,${r1(-36 + y0)} L-1.8,${r1(-36 + y0)} Z`);
              M.muz.setAttribute("cx", 0); M.muz.setAttribute("cy", r1(-27 + y0)); M.muz.setAttribute("rx", 6.8); M.muz.setAttribute("ry", 4.2);
              M.dots.setAttribute("d", `M-7.3,${r1(-52 + y0)} a1.7,1.7 0 1,0 3.4,0 a1.7,1.7 0 1,0 -3.4,0 M3.9,${r1(-52 + y0)} a1.7,1.7 0 1,0 3.4,0 a1.7,1.7 0 1,0 -3.4,0 M-3.7,${r1(-26.5 + y0)} a1.1,1.1 0 1,0 2.2,0 a1.1,1.1 0 1,0 -2.2,0 M1.5,${r1(-26.5 + y0)} a1.1,1.1 0 1,0 2.2,0 a1.1,1.1 0 1,0 -2.2,0`);
            } else {
              lg(M.legB, ""); lg(M.legF, [0, 1].map((i) => { const sx = i ? 1 : -1, l = 11 * Math.max(0, Math.sin(phi + i * Math.PI)); return `M${sx * 9},${r1(-38 + bob)} L${r1(sx * 10)},${r1(-18 + bob * 0.5 - l * 0.3)} L${r1(sx * 9.5)},${r1(-l)}`; }).join(" "));
              M.body.setAttribute("d", `M-18.5,${r1(-54 + bob)} a18.5,18 0 1,0 37,0 a18.5,18 0 1,0 -37,0 Z`);
              M.patch.setAttribute("d", `M-14,${r1(-60 + bob)} a7,6 0 1,0 14,0 a7,6 0 1,0 -14,0 Z`);
              const tw = Math.sin(phi), te = [r1(Math.sin(phi + 0.6) * 9), r1(-37 + bob)]; M.tail.setAttribute("d", `M0,${r1(-70 + bob)} Q${r1(tw * 4)},${r1(-55 + bob)} ${te[0]},${te[1]}`);
              M.tuft.setAttribute("cx", te[0]); M.tuft.setAttribute("cy", r1(+te[1] + 3)); M.tuft.setAttribute("rx", 2.6); M.tuft.setAttribute("ry", 4);
              M.ears.setAttribute("d", [-1, 1].map((sx) => `M${sx * 11},${r1(-70 + bob)} Q${sx * 17},${r1(-74 + bob)} ${sx * 21},${r1(-70 + bob)} Q${sx * 16},${r1(-68 + bob)} ${sx * 11},${r1(-69 + bob)} Z`).join(" "));
              const hd = [-1, 1].map((sx) => `M${sx * 7},${r1(-71 + bob)} Q${sx * 12},${r1(-75 + bob)} ${sx * 13},${r1(-80 + bob)}`).join(" "); M.hornI.setAttribute("d", hd); M.horn.setAttribute("d", hd);
              M.head.setAttribute("d", ""); M.blaze.setAttribute("d", ""); M.muz.setAttribute("rx", 0); M.muz.setAttribute("ry", 0); M.dots.setAttribute("d", "");
            }
          }
          // dust kicked up behind the hooves
          const vx = q.dx, vy = q.dy, vl = Math.hypot(vx, vy) || 1;
          M.dust.forEach((D, k) => { const age = ((t * 1.7 + M.ph + k / 3) % 1 + 1) % 1, sz = q.s * UM * (0.25 + 0.75 * age); if (!dk) { D.setAttribute("opacity", 0); return; }
            D.setAttribute("cx", r1(q.x - (vx / vl) * sz * 1.6 + (k - 1) * sz * 0.5)); D.setAttribute("cy", r1(q.y - (vy / vl) * sz * 0.6 - age * sz * 0.5)); D.setAttribute("rx", r1(sz * 0.9)); D.setAttribute("ry", r1(sz * 0.42)); D.setAttribute("opacity", r3(0.42 * dk * (1 - age))); });
        }
      },
      pos: (o, t, S) => { S = S || o._stage; const T = stpPrep(o, S), d = Math.max(0, stpFront(o, t) - (o.len ?? 24)), A = stpAt(T, d), p = T.GM.toS(A.p[0], A.p[1]); return [p[0], p[1]]; },
      point: (E, o, name, t) => { const S = o._stage, T = stpPrep(o, S), d = Math.max(0, stpFront(o, t) - (name === "tail" ? o.len ?? 24 : 0)), A = stpAt(T, d), p = T.GM.toS(A.p[0], A.p[1]); return [p[0], p[1]]; },
    };
    hid(OBJ, "__stp38", { stpPrep, stpMember, vis, layerB, drawTrampled: (...a) => drawTrampled(...a) }); // motion 18 pass A: the herd geometry for its trample events (inert without motion 18)

    // ---------------------------------------------------------------- crowd kill `trample` — a herd runs the dead down
    // crowd `kill: { trample: "<stampede id>" | "<animal crowd id>" (an animal crowd with `id` and a `move` run), at? (0: only after),
    //   frac? (1), falls?: { thrown, under } (weights, 0.45 / 0.55), jitter? (0) }` — each member is hit the moment a running beast reaches
    //   it: thrown ahead (flung 2–4.5 m the herd's way, up and down hard) or knocked flat under the hooves (drawn under the herd while it
    //   passes); a dry puff, a dust puff where it lands, then it lies still with closed eyes. Members the herd never reaches live.
    function trampleEvents(S, C, members, W) {
      const out = members.map(() => null), src = W.trample, ob = S.objs.find((q) => q.o.type === "stampede" && q.o.id === src), hc = !ob && S.crowds.find((cw) => cw.C.id === src && cw.C.kind === "animal");
      if (!ob && !hc) return out;
      const o = ob && ob.o, T = ob ? stpPrep(o, S) : null, herd = ob ? (ob.E && ob.E.M) || [] : hc.m, frac = W.frac ?? 1, Wt = W.falls || { thrown: 0.45, under: 0.55 };
      const t1 = (S.shotDur || 8) + 0.5, done = members.map((m) => ((m.ph * 613.7) % 1) >= frac);
      for (let t = Math.max(0, W.at ?? 0); t <= t1; t += 0.04) {
        const Hd = ob ? herd.map((M) => stpMember(o, T, M, t)).filter((q) => q && t > (o.at ?? 0))
          : herd.map((hm) => { const cs = crowdState(hc.C, hm, t); if (!cs.mv || !(cs.mv.u > 0 && cs.mv.u < 1)) return null; return { x: cs.x, y: cs.y, dx: cs.mv.tx - cs.mv.sx, dy: cs.mv.ty - cs.mv.sy }; }).filter(Boolean);
        if (!Hd.length) continue;
        members.forEach((m, i) => {
          if (done[i]) return;
          const p = crowdState(C, m, t), s = scaleAt(S.plate, p.y, p.x, C.ground) * (C.scale || 1), g = ob ? T.GM.toG(p.x, p.y) : null;
          const h = Hd.find((q) => (ob ? Math.hypot(g[0] - q.g[0], g[1] - q.g[1]) < (o.hit ?? 1.1) : Math.abs(p.x - q.x) < 46 * s && Math.abs(p.y - q.y) < 14 * s));
          if (!h) return;
          done[i] = true;
          const r = (m.ph * 977.31 + i * 0.618) % 1, rr = (m.ph * 31.7) % 1, tot = (Wt.thrown || 0) + (Wt.under || 0) || 1, thrown = r < (Wt.thrown || 0) / tot;
          const thr = thrown ? 1.6 + 2 * rr : 0.4 + 0.5 * rr; let p1, s1;
          if (ob) { const side = (rr - 0.5) * (thrown ? 1.2 : 0.3), G1 = [g[0] + h.dir[0] * thr - h.dir[1] * side, g[1] + h.dir[1] * thr + h.dir[0] * side], q1 = T.GM.toS(G1[0], G1[1]); p1 = [q1[0], q1[1]]; s1 = scaleAt(S.plate, q1[1], q1[0], C.ground) * (C.scale || 1); }
          else { const L = Math.hypot(h.dx, h.dy) || 1, kp = s * UM; p1 = [p.x + (h.dx / L) * thr * kp, p.y + (h.dy / L) * thr * kp * 0.5 + (rr - 0.5) * 10 * s]; s1 = scaleAt(S.plate, p1[1], p1[0], C.ground) * (C.scale || 1); }
          if (!p1.every(Number.isFinite)) { p1 = [p.x, p.y]; s1 = s; }
          const fx = Math.sign(p1[0] - p.x) || (rr < 0.5 ? -1 : 1);
          out[i] = { kind: "trample", t: t + ((m.ph * 131.7) % 1) * (W.jitter ?? 0), rs: thrown ? "thrown" : "under", p0: [p.x, p.y], p1, s0: s, s1, face: -fx, lift: thrown ? (0.35 + 0.4 * rr) * s * UM : 0 };
        });
        if (done.every(Boolean)) break;
      }
      return out;
    }
    function drawTrampled(C, m, e, tau, z) {
      const thrown = e.rs === "thrown", dur = thrown ? 0.78 : 0.42, key = thrown ? "thrown" : "back";
      const J0 = joints(z ? POSE.z_stand() : POSE.stand()), J = downJ(key, tau, J0, dur), u = EASE.out(clamp(tau / (dur * (thrown ? 0.9 : 1.3)), 0, 1));
      const ul = clamp(tau / (dur * 0.75), 0, 1), lift = thrown ? e.lift * 4 * ul * (1 - ul) : 0;
      const x = lerp(e.p0[0], e.p1[0], u), y = lerp(e.p0[1], e.p1[1], u), s = lerp(e.s0, e.s1, u);
      m.cy = thrown ? y : y - 30 * s;
      draw(m.F, { x, y: y - lift, s, face: e.face, joints: J, expr: z ? "zombie" : "worried", exprOver: tau > 0.12 ? SHUT : null, t: tau, noShadow: !!lift });
      bodyPuff(m.F, J, tau, true);
      if (!m.F._d38) m.F._d38 = el("ellipse", { fill: "#cdbf9e", opacity: 0 }, m.F.g);
      const ua = tau - dur * 0.7; if (ua < 0 || ua > 0.8) m.F._d38.setAttribute("opacity", 0); else { m.F._d38.setAttribute("cx", 0); m.F._d38.setAttribute("cy", r1(-2 - 6 * ua)); m.F._d38.setAttribute("rx", r1(12 + 26 * ua)); m.F._d38.setAttribute("ry", r1(3 + 6 * ua)); m.F._d38.setAttribute("opacity", r3(0.5 * (1 - ua / 0.8))); }
    }

    // ================================================================ (2) grain: funnels on the pile, the dead sucked under, a body sinking
    // { type: "grain_funnel", id, x, y (the funnel's middle on the slope), r? (px, 70), tilt? (0.42: ellipse height ÷ width), at? (0: opens),
    //   grow? (1.0 s), shut?: t (the cone fills back in over 1.2 s), color? ("#d9b75e") } — a dark cone opening in the grain: a deep hole in the
    //   middle, grain streaming round and down into it in a slow spiral. Behind the figures. Pair with `hill_sink` on the pile (the
    //   mountain sinks) and the crowd kill below.
    OBJ.grain_funnel = {
      make(g, o, id) {
        const G = el("g", { opacity: 0 }, g), uid = sidB(id, "gf"), d = el("defs", {}, G), gr = el("radialGradient", { id: uid }, d), col = o.color || "#d9b75e";
        [[0, "#140d06", 1], [0.3, "#4a3614", 1], [0.7, shadeHex(col, 0.72), 0.9], [1, col, 0]].forEach(([of, c, a]) => el("stop", { offset: of, "stop-color": c, "stop-opacity": a }, gr));
        return { G, cone: el("ellipse", { fill: `url(#${uid})` }, G), rim: el("ellipse", { fill: "none", stroke: shadeHex(col, 0.62), "stroke-width": 1.6, opacity: 0.7 }, G),
          st: Array.from({ length: 14 }, () => el("path", { fill: "none", stroke: shadeHex(col, 0.55), "stroke-width": 1.6, "stroke-linecap": "round" }, G)),
          hole: el("ellipse", { fill: "#120b05" }, G), hi: Array.from({ length: 8 }, () => el("path", { fill: "none", stroke: shadeHex(col, 1.25), "stroke-width": 1.2, "stroke-linecap": "round" }, G)) };
      },
      draw(E, o, t, on) {
        const a = o.at ?? 0, k = smooth(seg(t, a, a + (o.grow ?? 1))) * (o.shut != null ? 1 - smooth(seg(t, o.shut, o.shut + 1.2)) : 1);
        if (!(k > 0.01) || t < a) { E.G.setAttribute("opacity", 0); return; }
        E.G.setAttribute("opacity", 1);
        const r = (o.r ?? 70) * k, ry = r * (o.tilt ?? 0.42), cx = o.x, cy = o.y;
        E.cone.setAttribute("cx", r1(cx)); E.cone.setAttribute("cy", r1(cy)); E.cone.setAttribute("rx", r1(r * 1.15)); E.cone.setAttribute("ry", r1(ry * 1.15));
        E.rim.setAttribute("cx", r1(cx)); E.rim.setAttribute("cy", r1(cy)); E.rim.setAttribute("rx", r1(r * 0.82)); E.rim.setAttribute("ry", r1(ry * 0.82));
        E.hole.setAttribute("cx", r1(cx)); E.hole.setAttribute("cy", r1(cy + ry * 0.12)); E.hole.setAttribute("rx", r1(r * 0.2)); E.hole.setAttribute("ry", r1(ry * 0.22));
        const spin = (L, n, w, q0) => L.forEach((P, j) => { const q = 1 - (((t - a) * 0.45 + j / n + q0) % 1), a0 = j * (6.283 / n) + (t - a) * 0.9; let d = ""; for (let s = 0; s <= 6; s++) { const qq = Math.max(0.12, q - s * 0.035), an = a0 + s * 0.22 * (1.3 - qq); d += (s ? " L" : "M") + pp([cx + Math.cos(an) * r * qq, cy + Math.sin(an) * ry * qq]); } P.setAttribute("d", d); P.setAttribute("opacity", r3(w * Math.min(1, (1 - q) * 4) * Math.min(1, q * 3))); });
        spin(E.st, E.st.length, 0.85, 0); spin(E.hi, E.hi.length, 0.6, 0.5);
      },
    };
    // crowd kill `{ sink: "<grain_funnel id>" | ["id", …], at? (0), gap? (0.2 s between members of one funnel, nearest first), speed? (px/s
    //   at figure scale 1, 110: the slide in), dur? (1.5 s: going under), reach? (px: only members nearer than this to a funnel), frac? (1) }`
    //   — each member slides down into its nearest funnel as it opens (feet first, arms flung up), the grain closes over its chest, its head,
    //   the raised hands last: gone (a grain ring heaped round the body at the cut). Cartoon, no struggle shown past the arms.
    function sinkEvents(S, C, members, W) {
      const out = members.map(() => null), ids = Array.isArray(W.sink) ? W.sink : [W.sink], F = ids.map((id) => S.objs.find((q) => q.o.type === "grain_funnel" && q.o.id === id)).filter(Boolean).map((q) => q.o);
      if (!F.length) return out;
      const frac = W.frac ?? 1, gap = W.gap ?? 0.2, rows = [];
      members.forEach((m, i) => {
        if (((m.ph * 613.7) % 1) >= frac) return;
        let best = null; for (const f of F) { const t0 = Math.max(W.at ?? 0, (f.at ?? 0) + 0.35), p = crowdState(C, m, t0), d = Math.hypot(p.x - f.x, (p.y - f.y) * 1.5); if (!best || d < best.d) best = { f, t0, d }; }
        if (W.reach != null && best.d > W.reach) return;
        rows.push({ i, ...best });
      });
      for (const f of F) rows.filter((q) => q.f === f).sort((a, b) => a.d - b.d).forEach((q, rank) => {
        const m = members[q.i], t = q.t0 + rank * gap + ((m.ph * 131.7) % 1) * gap * 0.5, p = crowdState(C, m, t), s = scaleAt(S.plate, p.y, p.x, C.ground) * (C.scale || 1);
        const p1 = [f.x + (p.x - f.x) * 0.16, f.y + (p.y - f.y) * 0.16], dist = Math.hypot(p1[0] - p.x, p1[1] - p.y);
        out[q.i] = { kind: "sink", t, p0: [p.x, p.y], p1, s, slide: clamp(dist / ((W.speed ?? 110) * s), 0.5, 3), dur: W.dur ?? 1.5, face: p1[0] >= p.x ? 1 : -1, col: f.color || "#d9b75e" };
      });
      return out;
    }
    function drawSunk(C, m, e, tau, z, mi) {
      const u = clamp(tau / e.slide, 0, 1), eu = EASE.in(u), x = lerp(e.p0[0], e.p1[0], eu), ys = lerp(e.p0[1], e.p1[1], eu);
      const dp = clamp((tau - e.slide * 0.3) / e.dur, 0, 1), Hf = 100 * ((m.F.spec && m.F.spec.height) || 1), D = (0.12 + 1.25 * EASE.in(dp)) * Hf; // units under the surface
      const w = Math.sin(tau * 9 + m.ph), pose = { ...(z ? POSE.z_stand() : POSE.stand()), lean: -6 + 4 * w, ht: -10, arms: [{ a: 150 + 14 * w, e: 18 }, { a: 168 - 10 * w, e: -12 }], legs: [{ ik: [4, 0] }, { ik: [-4, 0] }] };
      m.cy = ys;
      draw(m.F, { x, y: ys + D * e.s, s: e.s, face: e.face, pose, expr: z ? "zombie" : "worried", t: tau });
      if (!m._g38c) { const cid = "g38s" + Math.round(m.ph * 1e6) + "_" + mi; m._g38r = el("rect", { x: -400, y: -400, width: 800, height: 400 }, el("clipPath", { id: cid }, el("defs", {}, m.F.g))); m._g38id = cid; m._g38c = true; }
      m._g38r.setAttribute("height", r1(Math.max(0, 400 - D))); m.F.g.setAttribute("clip-path", `url(#${m._g38id})`);
      if (!m.F._gd38) m.F._gd38 = el("ellipse", { fill: e.col, stroke: INK, "stroke-width": 1.5 }, m.F.g);
      if (m.F.g.lastChild !== m.F._gd38) m.F.g.appendChild(m.F._gd38);
      const ring = D < Hf * 1.18; m.F._gd38.setAttribute("cx", 0); m.F._gd38.setAttribute("cy", r1(-D)); m.F._gd38.setAttribute("rx", ring ? 22 : 0); m.F._gd38.setAttribute("ry", ring ? 7 : 0);
    }
    const unSink = (m) => { if (m._g38c) { m.F.g.removeAttribute("clip-path"); m._g38c = false; } if (m.F._gd38) { m.F._gd38.setAttribute("rx", 0); m.F._gd38.setAttribute("ry", 0); } if (m.F._d38) m.F._d38.setAttribute("opacity", 0); };
    Object.defineProperty(OBJ, "__e38bKills", { enumerable: false, value: (C, members, W, out) => {
      const ev = C._b38 && C._b38.get(W); if (!ev) return;
      ev.forEach((e, i) => { if (e && out[i] == null) out[i] = { t: e.t, style: e.style18 || "back", fx: true, dur: 0.8, _b38: e }; }); // motion 18 pass A: style18 = the fall it really takes
    } });

    // { type: "grain_sink", actor, at, depth? (0.35 of the body: thighs; 0.7 chest), dur? (1.2 s: "in one breath"), out?: { at, dur? (1.0) }
    //   (hauled back out), color? } — the actor goes DOWN into the grain (a `slide` go straight down + a straight `sink` cut that stay on
    //   the grain surface) and a heap of grain rings the body at the cut, streaming in. Give the actor a fixed `s` (else its size is
    //   taken where it stands at `at`). The haul: the puller `grip: { actor }` + `lean_pull` with the `out` time.
    OBJ.grain_sink = {
      make(g, o, id) { const S = o._stage, L = solidL(S, g, o, 0), G = el("g", { opacity: 0 }, L.g), col = o.color || "#d9b75e";
        return { L, G, dome: el("path", { fill: col, stroke: INK, "stroke-width": 1.8, "stroke-linejoin": "round" }, G), st: Array.from({ length: 8 }, () => el("path", { fill: "none", stroke: shadeHex(col, 0.62), "stroke-width": 1.4, "stroke-linecap": "round" }, G)) }; },
      draw(E, o, t, on, S) {
        S = S || o._stage; const A = S && S.actors[o.actor], P = o._gsP; if (!A || !A.cur || !P) { E.G.setAttribute("opacity", 0); return; }
        const sk = A.cur.sink, q = !sk ? null : typeof sk === "number" ? { depth: sk } : sk, dep = !q ? 0 : q.to != null ? lerp(q.depth ?? 0, q.to, smooth(seg(t, q.at || 0, (q.at || 0) + (q.dur ?? 1)))) : q.depth ?? 0;
        if (!(dep > 0.015)) { E.G.setAttribute("opacity", 0); return; }
        E.G.setAttribute("opacity", 1); E.L.o.z = A.cur.y + 1;
        const s = P.s * P.h, x = A.cur.x, yc = A.cur.y - dep * 100 * s, rx = 30 * s, ry = 8 * s;
        E.dome.setAttribute("d", `M${r1(x - rx)},${r1(yc + 1)} C${r1(x - rx * 0.7)},${r1(yc - ry)} ${r1(x + rx * 0.7)},${r1(yc - ry)} ${r1(x + rx)},${r1(yc + 1)} Z`);
        E.st.forEach((L, j) => { const sd = j < 4 ? -1 : 1, ph = ((t * 1.4 + j * 0.27) % 1), u0 = 2.6 - ph * 1.6, xx = x + sd * rx * u0 * (0.7 + 0.1 * (j % 4)), yy = yc + 2 + (j % 4) * 2.2 * s; L.setAttribute("d", `M${r1(xx)},${r1(yy)} L${r1(xx - sd * rx * 0.35)},${r1(yy - 1)}`); L.setAttribute("opacity", r3(0.8 * Math.sin(ph * Math.PI))); });
      },
    };

    // ================================================================ (3) conveyor — a grain belt running (the store's conveyors start)
    // { type: "conveyor", from: [x, y], to: [x, y] (the belt's top line), w? (px, 22: belt thickness), run?: [[t0, t1]] (the belt moves,
    //   ramping 0.6 s), speed? (px/s, 140), grain?: true (heaps of grain riding it), legs?: y (A-frame legs down to this floor y), color? }
    OBJ.conveyor = {
      make(g, o, id) { const G = el("g", {}, g); return { G, legs: el("path", { fill: "none", stroke: "#5b646b", "stroke-width": 4, "stroke-linecap": "round" }, G), body: el("path", { fill: o.color || "#6e777e", stroke: INK, "stroke-width": 2, "stroke-linejoin": "round" }, G), belt: el("path", { fill: "none", stroke: "#2b2b2b", "stroke-width": 4 }, G), cleats: el("path", { fill: "none", stroke: "#8b9297", "stroke-width": 1.6 }, G), grain: el("path", { fill: "#d9b75e", stroke: shadeHex("#d9b75e", 0.6), "stroke-width": 1 }, G), rol: el("path", { fill: "#9aa2a8", stroke: INK, "stroke-width": 1.6 }, G), hum: el("path", { fill: "none", stroke: "#e8eef2", "stroke-width": 1.6, opacity: 0 }, G) }; },
      draw(E, o, t, on) {
        vis(E.G, on); if (!on) return;
        const A = o.from, B = o.to, L = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, ux = (B[0] - A[0]) / L, uy = (B[1] - A[1]) / L, nx = -uy, ny = ux, w = o.w ?? 22;
        const P = (u, v) => [A[0] + ux * u + nx * v, A[1] + uy * u + ny * v];
        // travelled px: integral of the speed with 0.6 s ramps at each run window's ends
        let dist = 0; const sp = o.speed ?? 140; for (const [a, b] of o.run || []) { const e = Math.min(t, b ?? 1e9); if (e > a) dist += sp * (e - a); }
        const running = onR(o.run, t);
        E.body.setAttribute("d", polyD([P(0, -2), P(L, -2), P(L, w), P(0, w)]));
        E.belt.setAttribute("d", lineD([P(0, -1), P(L, -1)]));
        let dc = ""; for (let k = 0; k < L / 26 + 1; k++) { const u = (k * 26 + dist) % (L + 26); if (u > L) continue; dc += "M" + pp(P(u, 1)) + " L" + pp(P(u, w - 2)) + " "; } E.cleats.setAttribute("d", dc);
        let dg = ""; if (o.grain !== false && (o.run || []).length) for (let k = 0; k < L / 60 + 1; k++) { const u = (k * 60 + dist) % (L + 60); if (u > L || dist <= 0) continue; const c = P(u, -3); dg += `M${r1(c[0] - 12 * ux)},${r1(c[1] - 12 * uy)} Q${r1(c[0] - 8 * nx)},${r1(c[1] - 8 * ny)} ${r1(c[0] + 12 * ux)},${r1(c[1] + 12 * uy)} Z `; } E.grain.setAttribute("d", dg);
        const rr = w * 0.5, c0 = P(0, w / 2), c1 = P(L, w / 2); E.rol.setAttribute("d", `M${r1(c0[0] - rr)},${r1(c0[1])} a${r1(rr)},${r1(rr)} 0 1,0 ${r1(2 * rr)},0 a${r1(rr)},${r1(rr)} 0 1,0 ${r1(-2 * rr)},0 M${r1(c1[0] - rr)},${r1(c1[1])} a${r1(rr)},${r1(rr)} 0 1,0 ${r1(2 * rr)},0 a${r1(rr)},${r1(rr)} 0 1,0 ${r1(-2 * rr)},0`);
        if (o.legs != null) { let d = ""; for (const u of [0.15, 0.5, 0.85]) { const p = P(L * u, w); d += `M${pp(p)} L${r1(p[0] - 18)},${r1(o.legs)} M${pp(p)} L${r1(p[0] + 18)},${r1(o.legs)} `; } E.legs.setAttribute("d", d); }
        if (running) { const m = P(L * 0.5, -6), ph = (t * 3) % 1; E.hum.setAttribute("d", `M${r1(m[0] - 30 - ph * 30)},${r1(m[1] - 6 - ph * 14)} q${r1(-8)},${r1(-10)} 0,${r1(-20)} M${r1(m[0] + 30 + ph * 30)},${r1(m[1] - 6 - ph * 14)} q8,-10 0,-20`); E.hum.setAttribute("opacity", r3(0.7 * (1 - ph))); } else E.hum.setAttribute("opacity", 0);
      },
    };

    // ================================================================ (4) fire set pieces: bonfire, embers, a fire carried in the hand, fire racing down paths
    // { type: "bonfire", x, y (front foot of the pile, middle), w? (px, 420), h? (px, 520: flame height), lit?: [[t, 0..1]] (1; lighting /
    //   dying), pile?: true (a code heap of dark pallets — for a plate painted WITHOUT the pile), flames?: false (no code flames: the plate
    //   paints them — embers / heat / glow only), embers? (n, 40), wind? (px/s, 30), shimmer?: true (heat haze above), smoke?: true,
    //   glow?: false | { r? (px, 1.3 × w), alpha? (0.22) } (an orange light pool over the sand and everyone near it, drawn in front), z? }
    //   Code flames over a PAINTED bonfire (arena_bonfire_night) make it move; on a plate with the pile only it lights it (`lit` keys).
    OBJ.bonfire = {
      make(g, o, id) {
        const S = o._stage, L = solidL(S, g, o, o.z ?? o.y), E = { L, G: el("g", {}, L.g), f: [] }, w = o.w ?? 420, h = o.h ?? 520, uid = sidB(id, "bf");
        if (S && S.m17 && o.z == null) { // M17: a plate occluder cut round the painted pile (z past the bonfire's y) hid the code flames' lower half — only
          // their dark tips showed, as red spikes. The flames now sort just in front of any occluder that covers the fire's own base, and
          // over that PAINTED fire they are lighter (screen blend, lower): they make the painting move instead of hiding it.
          const inP = (P, x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi || 1e-9) + xi) c = !c; } return c; };
          const st = S.shot.stage, off = new Set(st.fgOff || []), fgs = ((plateMeta(S.plate).fg || []).filter((f) => !off.has(f.id))).concat(st.fg || []);
          const hit = fgs.filter((f) => f.poly && f.z > o.y && [[0, 0.06], [-0.2, 0.15], [0.2, 0.15], [0, 0.3]].some(([dx, dy]) => inP(f.poly, o.x + dx * w, o.y - dy * h)));
          if (hit.length) { // over the painted fire: no code flames (they read as ghost cones on the painting) — a flickering light that
            // brightens the painting (screen blend) + the embers / heat shimmer / smoke move it
            E.z17 = Math.max(...hit.map((f) => f.z)) + 0.5; L.o.z = E.z17; E.hk17 = 0.72;
            const fd = el("defs", {}, E.G), rg = el("radialGradient", { id: uid + "fl17" }, fd);
            [[0, "#fff2b0", 0.9], [0.45, "#ffc25a", 0.5], [1, "#ff8a2a", 0]].forEach(([of, c, a]) => el("stop", { offset: of, "stop-color": c, "stop-opacity": a }, rg));
            E.fl17 = el("ellipse", { fill: `url(#${uid}fl17)`, opacity: 0, style: "mix-blend-mode: screen" }, E.G);
          }
        }
        if (o.pile) { E.pile = el("g", {}, E.G); const r = rng(hash(uid)); const rows = 4; for (let rI = 0; rI < rows; rI++) { const n = rows - rI + 1, pw = (w * 0.78) / 4.2, ph = h * 0.075, y0 = o.y - rI * ph * 1.05; for (let k = 0; k < n; k++) { const x0 = o.x - (n * pw) / 2 + k * pw + (r() - 0.5) * pw * 0.15; el("path", { d: polyD([[x0, y0], [x0 + pw * 0.96, y0], [x0 + pw * 0.96, y0 - ph], [x0, y0 - ph]]), fill: r() < 0.5 ? "#3d2c1e" : "#4a3524", stroke: INK, "stroke-width": 1.6 }, E.pile); for (let j = 1; j < 4; j++) el("path", { d: `M${r1(x0 + (pw * 0.96 * j) / 4)},${r1(y0)} L${r1(x0 + (pw * 0.96 * j) / 4)},${r1(y0 - ph)}`, stroke: "#22170f", "stroke-width": 1.2 }, E.pile); } } }
        if (o.flames !== false) [[0, -0.05, 0.5, 1, 7], [-0.17, -0.02, 0.62, 0.62, 6], [0.18, -0.01, 0.6, 0.55, 6]].forEach(([dx, dy, fw, fh, n], k) => { const fo = { type: "fire", x: o.x + dx * w, y: o.y + dy * h, w: w * fw * (S && S.m17 && !E.hk17 ? 1.45 : 1), h: h * fh, n, glow: false, at: -1, _m17: !!(S && S.m17) }; const fg = el("g", {}, E.G); E.f.push({ o: fo, h0: fo.h, E: OBJ.fire.make(fg, fo, uid + "f" + k) }); });
        E.em = Array.from({ length: o.embers ?? 40 }, (_, k) => ({ c: el("circle", { fill: k % 3 ? "#ffcf6a" : "#ff8a2a" }, E.G), s: rf(uid + "e" + k), s2: rf(uid + "x" + k) }));
        E.sh = Array.from({ length: o.shimmer === false ? 0 : 6 }, () => el("path", { fill: "none", stroke: "#fff1c8", "stroke-width": 2.2, "stroke-linecap": "round" }, E.G));
        if (o.smoke !== false) { const so = { type: "smoke", x: o.x, y: o.y - h * 0.85, w: w * 0.35, h: 640, n: 10, drift: (o.wind ?? 30) * 6, alpha: 0.55 }; const sg = el("g", {}, E.G); E.smoke = { o: so, E: OBJ.smoke.make(sg, so, uid + "s") }; }
        if (o.glow !== false && S && S.front) { const gg = el("g", {}, S.front), d = el("defs", {}, gg), gr = el("radialGradient", { id: uid + "gl" }, d); el("stop", { offset: 0, "stop-color": "#ffb04a", "stop-opacity": 1 }, gr); el("stop", { offset: 1, "stop-color": "#ff7a1a", "stop-opacity": 0 }, gr); E.glow = el("ellipse", { fill: `url(#${uid}gl)`, opacity: 0 }, gg); }
        return E;
      },
      draw(E, o, t, on) {
        const k = clamp(kv(o.lit, t, 1), 0, 1), w = o.w ?? 420, h = o.h ?? 520, live = on && k > 0.02;
        vis(E.G, on); E.L.o.z = o.z ?? E.z17 ?? o.y;
        if (E.hk17 && !E.bl17) { E.bl17 = true; E.f.forEach((F) => { F.E.G.setAttribute("style", "mix-blend-mode: screen"); if (F.E.G.parentNode) F.E.G.parentNode.setAttribute("opacity", 0.55); if (F.E.L) F.E.L.line.setAttribute("display", "none"); }); } // soft light flames: no outlines over the painting // M17 over a painted fire
        E.f.forEach((F) => { F.o.h = F.h0 * (0.12 + 0.88 * k) * (E.hk17 || 1); OBJ.fire.draw(F.E, F.o, t, live && !E.fl17); });
        if (E.fl17) { E.fl17.setAttribute("cx", r1(o.x)); E.fl17.setAttribute("cy", r1(o.y - h * 0.42)); E.fl17.setAttribute("rx", r1(w * 0.5)); E.fl17.setAttribute("ry", r1(h * 0.62));
          E.fl17.setAttribute("opacity", live ? r3(k * (0.26 + 0.12 * Math.sin(t * 7.3) * Math.sin(t * 3.1 + 1) + 0.06 * Math.sin(t * 17.9))) : 0); }
        if (E.smoke) OBJ.smoke.draw(E.smoke.E, E.smoke.o, t, live);
        const wind = o.wind ?? 30;
        E.em.forEach((P) => { const life = 2.4 + P.s * 1.6, age = ((t / life + P.s) % 1 + 1) % 1, x = o.x + (P.s2 - 0.5) * w * 0.6 + wind * age * life + Math.sin(t * 2.3 + P.s * 30) * 14 * age, y = o.y - h * 0.35 - age * h * (0.9 + P.s);
          P.c.setAttribute("cx", r1(x)); P.c.setAttribute("cy", r1(y)); P.c.setAttribute("r", r1(1.4 + 1.8 * (1 - age))); P.c.setAttribute("opacity", live ? r3(k * (1 - age) * (0.6 + 0.4 * Math.sin(t * 17 + P.s * 40))) : 0); });
        E.sh.forEach((L, j) => { const ph = ((t * 0.5 + j / E.sh.length) % 1), yy = o.y - h * (0.85 + ph * 0.55), x0 = o.x - w * 0.22, x1 = o.x + w * 0.22; let d = ""; for (let s = 0; s <= 10; s++) { const xx = lerp(x0, x1, s / 10); d += (s ? " L" : "M") + pp([xx, yy + Math.sin(s * 1.3 + t * 7 + j) * 5]); } L.setAttribute("d", d); L.setAttribute("opacity", live ? r3(0.16 * k * Math.sin(ph * Math.PI)) : 0); });
        if (E.glow) { const G = o.glow || {}, R = G.r ?? w * 1.3; E.glow.setAttribute("cx", r1(o.x)); E.glow.setAttribute("cy", r1(o.y - h * 0.2)); E.glow.setAttribute("rx", r1(R)); E.glow.setAttribute("ry", r1(R * 0.62)); E.glow.setAttribute("opacity", live ? r3((G.alpha ?? 0.22) * k * (0.88 + 0.12 * Math.sin(t * 9) * Math.sin(t * 3.7))) : 0); }
      },
    };
    // { type: "embers", area: [x0, y0, x1, y1] (where they start) | x, y, w?, n? (36), rise? (px/s, 60), wind? (px/s, 80: drift with the
    //   wind), life? (s, 3), size? (2.6), color?, at?, until? } — glowing sparks blowing over (the horse lines downwind of the burning barn).
    OBJ.embers = {
      make(g, o, id) { const G = el("g", {}, g); return { G, P: Array.from({ length: o.n ?? 36 }, (_, k) => ({ c: el("circle", { fill: o.color || (k % 3 ? "#ffcf6a" : "#ff8a2a") }, G), s: rf(id + "e" + k), s2: rf(id + "f" + k) })) }; },
      draw(E, o, t, on) {
        const ar = o.area || [(o.x ?? 960) - (o.w ?? 200) / 2, (o.y ?? 540) - 10, (o.x ?? 960) + (o.w ?? 200) / 2, (o.y ?? 540) + 10], life = o.life ?? 3, a = o.at ?? 0;
        E.P.forEach((P) => { const tl = (t - a) / life + P.s, age = ((tl % 1) + 1) % 1, born = t - a >= age * life * 0.999 - P.s * life, x = lerp(ar[0], ar[2], P.s2) + (o.wind ?? 80) * age * life + Math.sin(t * 3 + P.s * 20) * 8, y = lerp(ar[1], ar[3], P.s) - (o.rise ?? 60) * age * life;
          P.c.setAttribute("cx", r1(x)); P.c.setAttribute("cy", r1(y)); P.c.setAttribute("r", r1((o.size ?? 2.6) * (1 - age * 0.6))); P.c.setAttribute("opacity", on && born ? r3((1 - age) * (0.55 + 0.45 * Math.sin(t * 15 + P.s * 50))) : 0); });
      },
    };
    // { type: "carry_fire", actor, hand? (1), dx?, dy? (figure units from the hand), w? (units, 40), h? (units, 60), grow? (s), at?, until?,
    //   smoke?: true } — a fire riding the actor's hand: the burning bale dragged by its twine (prop `hay_bale` in that hand), a torch.
    OBJ.carry_fire = {
      make(g, o, id) { const S = o._stage, L = solidL(S, g, o, 0), G = el("g", {}, L.g), fo = { type: "fire", x: 0, y: 0, w: 40, h: 60, n: 3, glow: true, _m17: !!(S && S.m17) }, so = { type: "smoke", x: 0, y: 0, w: 30, h: 260, n: 6, drift: 40, alpha: 0.5 };
        return { L, G, f: { o: fo, E: OBJ.fire.make(el("g", {}, G), fo, sidB(id, "cf")) }, s: o.smoke === false ? null : { o: so, E: OBJ.smoke.make(el("g", {}, G), so, sidB(id, "cs")) } }; },
      draw(E, o, t, on, S) {
        S = S || o._stage; const A = S && S.actors[o.actor]; if (!A || !A.cur || !A.handPx) { vis(E.G, false); return; }
        const p = A.handPx[o.hand ?? 1] || A.headPx, s = (A.s || scaleAt(S.plate, A.cur.y, A.cur.x)) * ((A.spec && A.spec.height) || 1), f = A.cur.face || 1; if (!p) { vis(E.G, false); return; }
        vis(E.G, on); E.L.o.z = A.cur.y + 2;
        Object.assign(E.f.o, { x: p[0] + (o.dx ?? 0) * s * f, y: p[1] + (o.dy ?? 0) * s, w: (o.w ?? 40) * s, h: (o.h ?? 60) * s, at: o.at ?? 0, grow: o.grow });
        OBJ.fire.draw(E.f.E, E.f.o, t, on);
        if (E.s) { Object.assign(E.s.o, { x: E.f.o.x, y: E.f.o.y - E.f.o.h * 0.8, w: E.f.o.w * 0.8, at: o.at ?? 0 }); OBJ.smoke.draw(E.s.E, E.s.o, t, on); }
      },
    };
    // { type: "path_fire", id, paths: [[[x, y], …], …] | line: [[x, y], …] (the corn paths / the straw line, ground polylines), width? (m,
    //   1.6), from? ([x, y]: where it is lit — default the first path's start; each path catches when the front reaches its start), at? (0),
    //   speed? (px/s, 260: with the wind), h? (1.4: flame height in figure units — taller than the corn), low?, burn?, wind? (px/s 60: the
    //   smoke), smoke?, die?, burnt?: true, n? } — expanded at mount into one `fuel_sheet` per path (an invisible sheet = the dry fuel),
    //   ids `<id>#0`, `<id>#1` …; a crowd `kill: { fire: "<path_fire id>" }` becomes one fire wave per path (the dead stop where it reaches).
    OBJ.path_fire = { make: () => ({}), draw: () => {} };
    function bufferPoly(S, P, wM) {
      const L = [], R = [];
      P.forEach((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, hw = (wM / 2) * kpAt(S, p[0], p[1]); L.push([p[0] - (dy / l) * hw, p[1] + (dx / l) * hw * 0.5]); R.push([p[0] + (dy / l) * hw, p[1] - (dx / l) * hw * 0.5]); });
      return L.concat(R.reverse());
    }

    // ================================================================ (5) pens, fences, hurdles
    // { type: "gate_row", from: [x, y], to: [x, y] (the line of the gate posts on the ground), n? (6 gates), h? (m, 1.3), at? + gap? (0.35 s:
    //   gate i swings at at + i·gap) | open?: [t0, t1, …] (each gate's own time), dur? (0.6), swing? (deg, 100), dir? (1: toward the camera;
    //   −1 away), hinge? ("left" | "right": the post each leaf hangs on), depth? (0.45: how far a swung leaf reaches down the screen ÷ its
    //   width), bars? (5), color? ("#9aa1a6" galvanised), show?: "swing" (each leaf drawn only while it swings — over a plate painted with the
    //   gates: put ONE `plate_fade` to the open-gates twin sweeping the row in step: dir "right", at = at, dur = n·gap, feather 0.02),
    //   slam?: [[t0, t1, i?]] (rattling in its frame: a beast slamming it — all gates or gate i) } — steel pen gates swinging open one after
    //   another down the line, a small bounce at the end. Each leaf is sorted with the actors at its foot.
    OBJ.gate_row = {
      make(g, o, id) {
        const S = o._stage, n = o.n ?? 6, E = { gates: [] }; if (!S) return E;
        for (let i = 0; i < n; i++) { const L = layerB(S, 0), G = el("g", {}, L.g); E.gates.push({ L, G, post: el("path", { fill: "#7c848b", stroke: INK, "stroke-width": 1.8 }, G), ink: el("path", { fill: "none", stroke: INK, "stroke-width": 4.6, "stroke-linecap": "round", "stroke-linejoin": "round" }, G), col: el("path", { fill: "none", stroke: o.color || "#9aa1a6", "stroke-width": 2.4, "stroke-linecap": "round", "stroke-linejoin": "round" }, G), bang: el("path", { fill: "none", stroke: "#f2f2f2", "stroke-width": 1.6, opacity: 0 }, G) }); }
        return E;
      },
      draw(E, o, t, on, S) {
        S = S || o._stage; if (!S) return; const n = E.gates.length, A = o.from, B = o.to, right = o.hinge === "right";
        E.gates.forEach((Gt, i) => {
          const h0 = [lerp(A[0], B[0], (right ? i + 1 : i) / n), lerp(A[1], B[1], (right ? i + 1 : i) / n)], e0 = [lerp(A[0], B[0], (right ? i : i + 1) / n), lerp(A[1], B[1], (right ? i : i + 1) / n)];
          const w = Math.hypot(e0[0] - h0[0], e0[1] - h0[1]) || 1, ux = (e0[0] - h0[0]) / w, uy = (e0[1] - h0[1]) / w;
          const ti = Array.isArray(o.open) ? o.open[i] : o.at != null ? o.at + i * (o.gap ?? 0.35) : null, du = o.dur ?? 0.6;
          let u = ti == null ? 0 : clamp((t - ti) / du, 0, 1); u = u <= 0 ? 0 : u < 1 ? EASE.in(u) : 1 + 0.06 * Math.exp(-(t - ti - du) * 6) * Math.sin((t - ti - du) * 22);
          let th = (o.swing ?? 100) * D2R * u;
          for (const sl of o.slam || []) if (t >= sl[0] && t < sl[1] && (sl[2] == null || sl[2] === i)) th += 0.05 * Math.sin(t * 34 + i * 2);
          const shown = o.show !== "swing" || (ti != null && t >= ti - 0.02 && t < ti + du + 0.4);
          vis(Gt.G, on && shown); if (!(on && shown)) { Gt.L.o.z = -1e4; return; }
          const kp0 = kpAt(S, h0[0], h0[1]), dirS = o.dir ?? 1, end = [h0[0] + ux * w * Math.cos(th), h0[1] + uy * w * Math.cos(th) + dirS * w * (o.depth ?? 0.45) * Math.sin(th)], kp1 = kpAt(S, end[0], end[1]), H0 = (o.h ?? 1.3) * kp0, H1 = (o.h ?? 1.3) * kp1, lift0 = 0.1 * kp0, lift1 = 0.1 * kp1;
          const P = (u2, v) => [lerp(h0[0], end[0], u2), lerp(h0[1] - lift0 - v * (H0 - lift0), end[1] - lift1 - v * (H1 - lift1), u2)];
          const nb = o.bars ?? 5; let d = `M${pp(P(0, 0))} L${pp(P(0, 1))} L${pp(P(1, 1))} L${pp(P(1, 0))} Z`;
          for (let b = 1; b < nb - 1; b++) d += ` M${pp(P(0, b / (nb - 1)))} L${pp(P(1, b / (nb - 1)))}`;
          d += ` M${pp(P(0, 0))} L${pp(P(1, 1))} M${pp(P(0.5, 0))} L${pp(P(0.5, 1))}`;
          Gt.ink.setAttribute("d", d); Gt.col.setAttribute("d", d); Gt.ink.setAttribute("stroke-width", r2(Math.max(2.4, 0.07 * kp0))); Gt.col.setAttribute("stroke-width", r2(Math.max(1.2, 0.04 * kp0)));
          const pw = 0.06 * kp0; Gt.post.setAttribute("d", polyD([[h0[0] - pw, h0[1]], [h0[0] + pw, h0[1]], [h0[0] + pw, h0[1] - H0 * 1.06], [h0[0] - pw, h0[1] - H0 * 1.06]]));
          const slamNow = (o.slam || []).some((sl) => t >= sl[0] && t < sl[1] && (sl[2] == null || sl[2] === i));
          if (slamNow) { const c = P(0.92, 0.6), ph = (t * 5) % 1, R = (6 + ph * 14) * kp0 / 60; Gt.bang.setAttribute("d", `M${r1(c[0] + R)},${r1(c[1] - R)} l${r1(R)},${r1(-R)} M${r1(c[0] + R * 1.3)},${r1(c[1])} l${r1(R * 1.4)},0 M${r1(c[0] + R)},${r1(c[1] + R)} l${r1(R)},${r1(R)}`); Gt.bang.setAttribute("opacity", r3(0.9 * (1 - ph))); } else Gt.bang.setAttribute("opacity", 0);
          Gt.L.o.z = Math.max(h0[1], end[1]) + 0.5;
        });
      },
    };
    // { type: "hurdles", from, to (foot line), n? (10 panels), h? (m, 0.9), color? ("#b08a5a" wood), fall?: { at, from?: "left" | "right" |
    //   [x, y] (the ripple starts there), gap? (0.07 s panel to panel), dur? (0.32), dir? (1: toward the camera) }, dust?: true } — a row of
    //   wooden sheep hurdles that topple in a ripple when the flock bursts them (pair: sheep crowd `move { gait: "run" }` + `dust_wave`).
    OBJ.hurdles = {
      make(g, o, id) { const S = o._stage, L = solidL(S, g, o, Math.max(o.from[1], o.to[1]) + 1), G = el("g", {}, L.g); return { L, G, ink: el("path", { fill: "none", stroke: INK, "stroke-width": 5, "stroke-linecap": "round", "stroke-linejoin": "round" }, G), col: el("path", { fill: "none", stroke: o.color || "#b08a5a", "stroke-width": 2.6, "stroke-linecap": "round", "stroke-linejoin": "round" }, G), dust: Array.from({ length: o.n ?? 10 }, () => el("ellipse", { fill: "#cdbf9e", opacity: 0 }, G)) }; },
      draw(E, o, t, on, S) {
        S = S || o._stage; vis(E.G, on); if (!on || !S) return;
        const n = o.n ?? 10, A = o.from, B = o.to, F = o.fall; let di = "";
        for (let i = 0; i < n; i++) {
          const a = [lerp(A[0], B[0], i / n), lerp(A[1], B[1], i / n)], b = [lerp(A[0], B[0], (i + 0.94) / n), lerp(A[1], B[1], (i + 0.94) / n)], kp = kpAt(S, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2), Hh = (o.h ?? 0.9) * kp;
          let th = 0, land = null;
          if (F) { const rank = F.from === "right" ? n - 1 - i : Array.isArray(F.from) ? Math.hypot((a[0] + b[0]) / 2 - F.from[0], (a[1] + b[1]) / 2 - F.from[1]) / (Math.hypot(B[0] - A[0], B[1] - A[1]) / n || 1) : i, ti = (F.at ?? 0) + rank * (F.gap ?? 0.07), du = F.dur ?? 0.32, u = clamp((t - ti) / du, 0, 1); th = (Math.PI / 2) * EASE.in(u); if (u >= 1) { const q = t - ti - du; th -= 0.12 * Math.exp(-q * 7) * Math.abs(Math.sin(q * 16)); land = q; } }
          const dz = (F && F.dir) ?? 1, top = (p) => [p[0], p[1] - Hh * Math.cos(th) + dz * Hh * 0.35 * Math.sin(th)];
          const Q = (u, v) => { const p = [lerp(a[0], b[0], u), lerp(a[1], b[1], u)], q = top(p); return [lerp(p[0], q[0], v), lerp(p[1], q[1], v)]; };
          di += `M${pp(Q(0, 0))} L${pp(Q(0, 1))} M${pp(Q(1, 0))} L${pp(Q(1, 1))} M${pp(Q(0, 0.25))} L${pp(Q(1, 0.25))} M${pp(Q(0, 0.6))} L${pp(Q(1, 0.6))} M${pp(Q(0, 0.95))} L${pp(Q(1, 0.95))} M${pp(Q(0, 0.25))} L${pp(Q(1, 0.95))} `;
          const D = E.dust[i]; if (D) { if (land == null || land > 0.9 || o.dust === false) D.setAttribute("opacity", 0); else { const c = Q(0.5, 0.5); D.setAttribute("cx", r1(c[0])); D.setAttribute("cy", r1(c[1])); D.setAttribute("rx", r1((0.5 + land * 1.4) * Hh)); D.setAttribute("ry", r1((0.15 + land * 0.3) * Hh)); D.setAttribute("opacity", r3(0.5 * (1 - land / 0.9))); } }
        }
        E.ink.setAttribute("d", di); E.col.setAttribute("d", di);
      },
    };
    // { type: "wire_fence", from, to (foot line), posts? (9), h? (m, 1.3), strands? (4), barbed?: true, post?: "wood" | "steel", color?,
    //   bulge?: { keys: [[t, 0..1]], u? (0.5: where along it, 0..1) | actor? ("<key>": the bulge rides that actor's x — the dead leaning
    //   on the wire as they follow him), w? (0.22 of the length), m? (0.8 m: the push at 1), dir? (1 toward the camera) },
    //   crack?: [t, …] (posts crack and fold one after another, nearest the bulge first), fall?: t | { at, dur? (0.6) } (the wire tears: the
    //   pushed stretch goes down flat), z? } — the farm wire fence: posts + taut strands (barbs), sagging and leaning under the press.
    OBJ.wire_fence = {
      make(g, o, id) { const S = o._stage, L = solidL(S, g, o, o.z ?? Math.max(o.from[1], o.to[1]) + 1), G = el("g", {}, L.g); return { L, G, posts: el("path", { fill: o.post === "steel" ? "#7d858c" : "#6b5a44", stroke: INK, "stroke-width": 1.6, "stroke-linejoin": "round" }, G), wire: el("path", { fill: "none", stroke: o.color || "#2a2a2a", "stroke-width": 1.3, "stroke-linecap": "round" }, G), barbs: el("path", { fill: "none", stroke: o.color || "#2a2a2a", "stroke-width": 1.1 }, G), snap: el("path", { fill: "none", stroke: "#e9dcc0", "stroke-width": 1.5, opacity: 0 }, G) }; },
      draw(E, o, t, on, S) {
        S = S || o._stage; vis(E.G, on); if (!on || !S) return;
        const A = o.from, B = o.to, np = o.posts ?? 9, Bg = o.bulge || null, Lx = B[0] - A[0] || 1;
        let uc = Bg ? Bg.u ?? 0.5 : 0.5; if (Bg && Bg.actor && S.actors[Bg.actor] && S.actors[Bg.actor].cur) uc = clamp((S.actors[Bg.actor].cur.x - A[0]) / Lx, 0, 1);
        const K = Bg ? clamp(kv(Bg.keys, t, 0), 0, 1.5) : 0, wB = Bg ? Bg.w ?? 0.22 : 0.22, bAt = (u) => K * Math.exp(-((u - uc) * (u - uc)) / (wB * wB));
        const fa = o.fall == null ? null : typeof o.fall === "number" ? o.fall : o.fall.at, fd = o.fall && o.fall.dur ? o.fall.dur : 0.6, Fk = fa == null ? 0 : smooth(seg(t, fa, fa + fd));
        const base = (u) => [lerp(A[0], B[0], u), lerp(A[1], B[1], u)], kpU = (u) => { const p = base(u); return kpAt(S, p[0], p[1]); };
        const push = (u, v) => { const kp = kpU(u), b = bAt(u), down = b > 0.25 ? Fk : 0, vv = v * (1 - down) + 0.04 * down; return { v: vv, dy: (Bg ? Bg.dir ?? 1 : 1) * b * (Bg ? Bg.m ?? 0.8 : 0.8) * kp * vv * 0.55 * (1 + down) }; };
        // crack order: posts nearest the bulge first
        const order = Array.from({ length: np }, (_, i) => i).sort((a, b) => Math.abs(a / (np - 1) - uc) - Math.abs(b / (np - 1) - uc)), crackT = new Array(np).fill(null);
        (o.crack || []).forEach((tc, k) => { if (order[k] != null) crackT[order[k]] = tc; });
        let dp = "", snapD = "", snapA = 0;
        for (let i = 0; i < np; i++) {
          const u = i / (np - 1), p = base(u), kp = kpU(u), H = (o.h ?? 1.3) * kp, pw = 0.05 * kp, q = push(u, 1), down = bAt(u) > 0.25 ? Fk : 0;
          let topX = p[0], topY = p[1] - q.v * H + q.dy;
          const tc = crackT[i]; if (tc != null && t >= tc) { const cu = EASE.out(clamp((t - tc) / 0.25, 0, 1)), cy = p[1] - 0.35 * H, ang = (55 + 30 * down) * D2R * cu, Lu = 0.65 * H; topX = p[0] + Math.sin(ang) * Lu * 0.2; topY = cy - Math.cos(ang) * Lu + Math.sin(ang) * Lu * 0.5; dp += polyD([[p[0] - pw, p[1]], [p[0] + pw, p[1]], [p[0] + pw, cy], [p[0] - pw, cy]]) + " " + polyD([[p[0] - pw, cy], [p[0] + pw, cy], [topX + pw, topY], [topX - pw, topY]]) + " "; const sa = t - tc; if (sa < 0.3) { snapA = Math.max(snapA, 1 - sa / 0.3); for (let k = 0; k < 5; k++) { const an = -2.6 + k * 0.5; snapD += `M${r1(p[0] + Math.cos(an) * pw * 2)},${r1(cy + Math.sin(an) * pw * 2)} L${r1(p[0] + Math.cos(an) * pw * (3 + sa * 30))},${r1(cy + Math.sin(an) * pw * (3 + sa * 30))} `; } } }
          else dp += polyD([[p[0] - pw, p[1]], [p[0] + pw, p[1]], [topX + pw, topY], [topX - pw, topY]]) + " ";
        }
        E.posts.setAttribute("d", dp); E.snap.setAttribute("d", snapD); E.snap.setAttribute("opacity", r3(snapA));
        const ns = o.strands ?? 4; let dw = "", db = "";
        for (let j = 0; j < ns; j++) {
          const v = 0.22 + (0.72 * j) / Math.max(1, ns - 1), pts = [];
          for (let k = 0; k <= 64; k++) { const u = k / 64, p = base(u), kp = kpU(u), H = (o.h ?? 1.3) * kp, q = push(u, v), fpos = (u * (np - 1)) % 1, sag = 0.035 * H * Math.sin(Math.PI * fpos) * (1 + 3 * K * Math.exp(-((u - uc) * (u - uc)) / (wB * wB))); pts.push([p[0], p[1] - q.v * H + q.dy + sag]); }
          dw += lineD(pts) + " ";
          if (o.barbed !== false) for (let k = 2; k < 64; k += 3) { const c = pts[k]; db += `M${r1(c[0] - 2.2)},${r1(c[1] - 2.2)} L${r1(c[0] + 2.2)},${r1(c[1] + 2.2)} M${r1(c[0] - 2.2)},${r1(c[1] + 2.2)} L${r1(c[0] + 2.2)},${r1(c[1] - 2.2)} `; }
        }
        E.wire.setAttribute("d", dw); E.barbs.setAttribute("d", db);
      },
    };

    // ================================================================ (6) troughs, tubs, buckets — water levels; flies
    // { type: "trough", x, y (front-bottom middle on the ground), kind? ("trough" | "tub" | "bucket"), w? (m: trough 2.2, tub 0.9, bucket
    //   0.32), level?: [[t, 0..1]] | n (0.6; 0 = dry), persp? (0.7: how much of the inside a camera above shows), color? (steel "#8e979e";
    //   tub "#3a6b8a"), water? ("#6f8fa8"), rain?: true (rings on the water), inflow?: { from: [x, y], on?: [[t0, t1]] } (a stream pouring in:
    //   the pump spout, a gutter), z? } — 3/4 from above: the water surface rises and falls inside (dry = the bare floor).
    OBJ.trough = {
      make(g, o, id) { const S = o._stage, L = solidL(S, g, o, o.z ?? o.y), G = el("g", {}, L.g), uid = sidB(id, "tr"), d = el("defs", {}, G), cp = el("clipPath", { id: uid }, d), kind = o.kind || "trough", col = o.color || (kind === "tub" ? "#3a6b8a" : "#8e979e");
        return { L, G, uid, cpP: el("path", {}, cp), inner: el("path", { fill: shadeHex(col, 0.55), stroke: INK, "stroke-width": 1.4 }, G), wat: el("path", { fill: o.water || "#6f8fa8", "clip-path": `url(#${uid})` }, G), hi: el("path", { fill: "none", stroke: "#dbe8f0", "stroke-width": 1.4, "clip-path": `url(#${uid})` }, G), rings: Array.from({ length: 6 }, () => el("ellipse", { fill: "none", stroke: "#e2eef5", "stroke-width": 1, opacity: 0, "clip-path": `url(#${uid})` }, G)), front: el("path", { fill: col, stroke: INK, "stroke-width": 2, "stroke-linejoin": "round" }, G), rim: el("path", { fill: "none", stroke: shadeHex(col, 1.35), "stroke-width": 2 }, G), flow: el("path", { fill: "none", stroke: "#cfe4f2", "stroke-width": 3, "stroke-linecap": "round", opacity: 0 }, G), splash: el("path", { fill: "none", stroke: "#e8f3fa", "stroke-width": 1.4, opacity: 0 }, G) }; },
      draw(E, o, t, on, S) {
        S = S || o._stage; vis(E.G, on); if (!on || !S) return;
        const kind = o.kind || "trough", kp = kpAt(S, o.x, o.y), Wm = o.w ?? (kind === "tub" ? 0.9 : kind === "bucket" ? 0.32 : 2.2), Hm = kind === "bucket" ? 0.34 : kind === "tub" ? 0.45 : 0.55, Dm = kind === "trough" ? 0.6 : Wm, pr = o.persp ?? 0.7, Lv = clamp(kv(o.level, t, 0.6), 0, 1);
        const W = Wm * kp, H = Hm * kp, Dp = Dm * kp * pr * 0.5, x = o.x, y = o.y, lv = Lv * H * 0.92, k = (s) => 4 * s; void k;
        let topD, waterD, frontD, innerD, surfC;
        if (kind === "trough") {
          const fl = [x - W / 2, y - H], fr = [x + W / 2, y - H], bl = [x - W / 2 + 4, y - H - Dp], br = [x + W / 2 - 4, y - H - Dp];
          topD = polyD([fl, fr, br, bl]); innerD = polyD([bl, br, [br[0], y - Dp * 0.4], [bl[0], y - Dp * 0.4]]);
          const yw = y - H - Dp * Lv * 0.96; waterD = polyD([[fl[0], y - H + 1], [fr[0], y - H + 1], [fr[0] - 4 * (yw < y - H ? 1 : 0), yw], [fl[0] + 4, yw]]); surfC = [x, (yw + y - H) / 2, W * 0.45, Math.max(2, (y - H - yw) * 0.4)];
          frontD = polyD([[fl[0], fl[1]], [fr[0], fr[1]], [fr[0] - 3, y], [fl[0] + 3, y]]);
        } else {
          const R = W / 2, ry = R * pr * 0.55, taper = kind === "bucket" ? 0.8 : 0.9;
          const ell = (cx, cy, rx, ry2) => `M${r1(cx - rx)},${r1(cy)} a${r1(rx)},${r1(ry2)} 0 1,0 ${r1(2 * rx)},0 a${r1(rx)},${r1(ry2)} 0 1,0 ${r1(-2 * rx)},0 Z`;
          topD = ell(x, y - H, R, ry); innerD = ell(x, y - H, R * 0.94, ry * 0.94); const wr = lerp(R * taper, R, Lv); waterD = ell(x, y - lv - ry * 0.0, wr * 0.94, ry * 0.9 * (wr / R)); surfC = [x, y - lv, wr * 0.8, ry * 0.75];
          frontD = `M${r1(x - R)},${r1(y - H)} A${r1(R)},${r1(ry)} 0 0,0 ${r1(x + R)},${r1(y - H)} L${r1(x + R * taper)},${r1(y)} A${r1(R * taper)},${r1(ry * taper)} 0 0,1 ${r1(x - R * taper)},${r1(y)} Z`;
        }
        E.cpP.setAttribute("d", topD); E.inner.setAttribute("d", innerD); E.wat.setAttribute("d", Lv > 0.01 ? waterD : ""); E.front.setAttribute("d", frontD); E.rim.setAttribute("d", topD);
        E.hi.setAttribute("d", Lv > 0.01 ? `M${r1(surfC[0] - surfC[2] * 0.6)},${r1(surfC[1] - surfC[3] * 0.3)} L${r1(surfC[0] - surfC[2] * 0.1)},${r1(surfC[1] - surfC[3] * 0.3)}` : "");
        E.rings.forEach((Rg, j) => { if (!o.rain || Lv < 0.01) { Rg.setAttribute("opacity", 0); return; } const ph = ((t * 1.3 + j * 0.37) % 1), sx = rf(E.uid + j + Math.floor(t * 1.3 + j * 0.37)), sy = rf(E.uid + "y" + j + Math.floor(t * 1.3 + j * 0.37)); Rg.setAttribute("cx", r1(surfC[0] + (sx - 0.5) * 2 * surfC[2])); Rg.setAttribute("cy", r1(surfC[1] + (sy - 0.5) * 2 * surfC[3])); Rg.setAttribute("rx", r1(2 + ph * 10)); Rg.setAttribute("ry", r1(1 + ph * 4)); Rg.setAttribute("opacity", r3(0.8 * (1 - ph))); });
        const fl = o.inflow, fon = fl && (!fl.on || onR(fl.on, t));
        if (fon) { const a = fl.from, b = [surfC[0] + (a[0] - surfC[0]) * 0.2, Lv > 0.01 ? surfC[1] : y - Dp * 0.4]; E.flow.setAttribute("d", `M${pp(a)} Q${r1(a[0] + (b[0] - a[0]) * 0.25)},${r1(a[1] + (b[1] - a[1]) * 0.1)} ${pp(b)}`); E.flow.setAttribute("opacity", r3(0.85 + 0.1 * Math.sin(t * 20))); const ph = (t * 4) % 1; E.splash.setAttribute("d", `M${r1(b[0] - 6 - ph * 8)},${r1(b[1] - 2 - ph * 6)} L${r1(b[0] - 3)},${r1(b[1])} M${r1(b[0] + 6 + ph * 8)},${r1(b[1] - 2 - ph * 6)} L${r1(b[0] + 3)},${r1(b[1])}`); E.splash.setAttribute("opacity", r3(0.9 * (1 - ph))); }
        else { E.flow.setAttribute("opacity", 0); E.splash.setAttribute("opacity", 0); }
        E.L.o.z = o.z ?? o.y;
      },
    };
    // { type: "flies", x, y | follow: "<actor>" (round its head) | area: [x0, y0, x1, y1] (thick as smoke over the pens), r? (px, 36), n? (24),
    //   size? (1.6), speed? (1), color? ("#1c1c1c"), at?, until? } — tiny dark dots buzzing in a cloud, a faint wing blur on each.
    OBJ.flies = {
      make(g, o, id) { const S = o._stage, G = el("g", {}, (S && S.front) || g); return { G, P: Array.from({ length: o.n ?? 24 }, (_, k) => ({ d: el("ellipse", { fill: o.color || "#1c1c1c" }, G), w: el("ellipse", { fill: "#e9eef2", opacity: 0.45 }, G), a: rf(id + "a" + k), b: rf(id + "b" + k), c: rf(id + "c" + k) })) }; },
      draw(E, o, t, on, S) {
        S = S || o._stage; vis(E.G, on); if (!on) return;
        let cx = o.x ?? 960, cy = o.y ?? 540; const A = o.follow && S && S.actors[o.follow]; if (A && A.headPx) { cx = A.headPx[0]; cy = A.headPx[1] - 10; }
        const ar = o.area, R = o.r ?? 36, sp = o.speed ?? 1, sz = o.size ?? 1.6;
        E.P.forEach((P) => { const tt = t * sp, x0 = ar ? lerp(ar[0], ar[2], P.a) : cx, y0 = ar ? lerp(ar[1], ar[3], P.b) : cy, rr = ar ? Math.min(ar[2] - ar[0], ar[3] - ar[1]) * 0.12 + R * 0.5 : R;
          const x = x0 + rr * Math.sin(tt * (3.1 + P.a * 4) + P.b * 9) * Math.cos(tt * (1.3 + P.c) + P.a * 5), y = y0 + rr * 0.6 * Math.sin(tt * (4.2 + P.c * 3) + P.c * 7) + Math.sin(tt * 23 + P.a * 40) * 1.5;
          P.d.setAttribute("cx", r1(x)); P.d.setAttribute("cy", r1(y)); P.d.setAttribute("rx", r2(sz)); P.d.setAttribute("ry", r2(sz * 0.8));
          P.w.setAttribute("cx", r1(x)); P.w.setAttribute("cy", r1(y - sz)); P.w.setAttribute("rx", r2(sz * (1.2 + 0.6 * Math.sin(t * 90 + P.a * 10)))); P.w.setAttribute("ry", r2(sz * 0.5)); });
      },
    };

    // ================================================================ (7) machines in the set: big wheel, windmill wheel, hand pump
    // { type: "big_wheel", x, y (the hub), r (px), seats? (16), turn? (deg/s, 6) | keys of deg/s, stop?: t (eases to a halt over 4 s), bulbs?
    //   (48 on the rim + 2 per spoke), lit?: [[t, 0|1]] | true (on), riders? (0.7: share of seats with tiny riders), color? ("#e8e4da"),
    //   legs?: { foot: y, spread? (px) } (code A-frame in front: when the plate has none), z? } — the funfair wheel turning slowly, its
    //   gondolas hanging level and swaying, bulbs chasing. Behind the figures. On funfair_hub_night (hub + legs painted) it fills the hub.
    OBJ.big_wheel = {
      make(g, o, id) { const G = el("g", {}, g), uid = sidB(id, "bw"), n = o.seats ?? 16, col = o.color || "#e8e4da", r = rng(hash(uid)), pal = ["#d8473a", "#f0b429", "#3a7bd5", "#3aa46b", "#9b59b6"];
        const E = { G, struct: el("path", { fill: "none", stroke: "#2a2f36", "stroke-width": 4.2, "stroke-linecap": "round" }, G), structC: el("path", { fill: "none", stroke: col, "stroke-width": 2.2, "stroke-linecap": "round" }, G), hub: el("circle", { fill: "#5b636b", stroke: INK, "stroke-width": 2 }, G), bulbs: el("g", {}, G), seats: [] };
        E.B = Array.from({ length: (o.bulbs ?? 48) + n * 2 }, () => ({ h: el("circle", { fill: "#ffd98a", opacity: 0 }, E.bulbs), c: el("circle", { fill: "#fff3c4" }, E.bulbs) }));
        for (let k = 0; k < n; k++) { const sg = el("g", {}, G); E.seats.push({ g: sg, arm: el("path", { fill: "none", stroke: "#2a2f36", "stroke-width": 1.8 }, sg), cup: el("path", { fill: pal[k % pal.length], stroke: INK, "stroke-width": 1.6, "stroke-linejoin": "round" }, sg), heads: el("path", { fill: "#fbfaf6", stroke: INK, "stroke-width": 1.1 }, sg), rid: r() < (o.riders ?? 0.7) ? (r() < 0.5 ? 1 : 2) : 0, sw: r() }); }
        if (o.legs) E.legs = el("path", { fill: "none", stroke: "#4a5058", "stroke-width": 7, "stroke-linecap": "round" }, G);
        return E; },
      draw(E, o, t, on) {
        vis(E.G, on); if (!on) return;
        const R = o.r ?? 300, n = E.seats.length, cx = o.x, cy = o.y, w = typeof o.turn === "object" ? null : o.turn ?? 6;
        let ang; if (w == null) { ang = 0; for (let s = 0; s < t; s += 0.1) ang += kv(o.turn, s, 6) * Math.min(0.1, t - s); } else if (o.stop != null && t > o.stop) { const u = clamp((t - o.stop) / 4, 0, 1); ang = w * o.stop + w * 4 * (u - u * u * u + (u * u * u * u) / 2); } else ang = w * t;
        const a0 = ang * D2R, lit = o.lit == null ? true : typeof o.lit === "boolean" ? o.lit : kv(o.lit, t, 1) > 0.5, P = (a, rr) => [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr];
        let d = `M${r1(cx - R)},${r1(cy)} a${r1(R)},${r1(R)} 0 1,0 ${r1(2 * R)},0 a${r1(R)},${r1(R)} 0 1,0 ${r1(-2 * R)},0 M${r1(cx - R * 0.9)},${r1(cy)} a${r1(R * 0.9)},${r1(R * 0.9)} 0 1,0 ${r1(1.8 * R)},0 a${r1(R * 0.9)},${r1(R * 0.9)} 0 1,0 ${r1(-1.8 * R)},0`;
        for (let k = 0; k < n; k++) { const a = a0 + (k * 2 * Math.PI) / n, b = a0 + ((k + 0.5) * 2 * Math.PI) / n; d += ` M${pp(P(a, R * 0.08))} L${pp(P(a, R))} M${pp(P(a, R * 0.9))} L${pp(P(b, R))}`; }
        if (E.legs && o.legs.foot != null) { const sp = o.legs.spread ?? R * 0.75; E.legs.setAttribute("d", `M${r1(cx)},${r1(cy)} L${r1(cx - sp)},${r1(o.legs.foot)} M${r1(cx)},${r1(cy)} L${r1(cx + sp)},${r1(o.legs.foot)}`); }
        E.struct.setAttribute("d", d); E.structC.setAttribute("d", d); E.hub.setAttribute("cx", r1(cx)); E.hub.setAttribute("cy", r1(cy)); E.hub.setAttribute("r", r1(R * 0.07));
        const nb = E.B.length - n * 2;
        E.B.forEach((B, j) => { let p; if (j < nb) p = P(a0 + (j * 2 * Math.PI) / nb, R * 0.95); else { const k = Math.floor((j - nb) / 2), q = (j - nb) % 2; p = P(a0 + (k * 2 * Math.PI) / n, R * (q ? 0.62 : 0.34)); } const br = lit ? 0.55 + 0.45 * Math.sin(t * 5 - j * 0.45) : 0, rb = Math.max(1.6, R * 0.011);
          B.c.setAttribute("cx", r1(p[0])); B.c.setAttribute("cy", r1(p[1])); B.c.setAttribute("r", r2(rb)); B.c.setAttribute("fill", lit ? "#fff3c4" : "#6d6a5f"); B.h.setAttribute("cx", r1(p[0])); B.h.setAttribute("cy", r1(p[1])); B.h.setAttribute("r", r2(rb * 3.2)); B.h.setAttribute("opacity", r3(0.35 * br)); });
        E.seats.forEach((Sx, k) => { const a = a0 + (k * 2 * Math.PI) / n, pv = P(a, R), sw = (4 + 3 * Sx.sw) * D2R * Math.sin(t * 1.3 + k * 1.7), cw = R * 0.15, ch = R * 0.11, hl = R * 0.07;
          const bx = pv[0] + Math.sin(sw) * hl, by = pv[1] + Math.cos(sw) * hl;
          Sx.arm.setAttribute("d", `M${pp(pv)} L${r1(bx)},${r1(by)}`);
          Sx.cup.setAttribute("d", `M${r1(bx - cw / 2)},${r1(by)} L${r1(bx + cw / 2)},${r1(by)} L${r1(bx + cw * 0.42)},${r1(by + ch)} Q${r1(bx)},${r1(by + ch * 1.25)} ${r1(bx - cw * 0.42)},${r1(by + ch)} Z`);
          const hr = cw * 0.16; let hd = ""; for (let q = 0; q < Sx.rid; q++) { const hx = bx + (q ? 0.2 : -0.18) * cw; hd += `M${r1(hx - hr)},${r1(by - hr * 0.6)} a${r2(hr)},${r2(hr)} 0 1,0 ${r2(2 * hr)},0 a${r2(hr)},${r2(hr)} 0 1,0 ${r2(-2 * hr)},0 `; } Sx.heads.setAttribute("d", hd); });
      },
    };
    // { type: "wind_wheel", x, y (the hub), r (px), blades? (18), turn? (deg/s, 40) | [[t, deg/s]], color? ("#9aa3a8") } — the iron farm
    //   windmill's fan wheel, drawn over the painted one (cover it: r a little bigger), blur disc when it spins fast.
    OBJ.wind_wheel = {
      make(g, o, id) { const G = el("g", {}, g); return { G, blur: el("circle", { fill: "#c5ccd0", opacity: 0 }, G), bl: el("path", { fill: o.color || "#9aa3a8", stroke: "#2f353a", "stroke-width": 1.3, "stroke-linejoin": "round" }, G), ring: el("path", { fill: "none", stroke: "#2f353a", "stroke-width": 2.4 }, G), hub: el("circle", { fill: "#5b636b", stroke: INK, "stroke-width": 1.6 }, G) }; },
      draw(E, o, t, on) {
        vis(E.G, on); if (!on) return;
        const R = o.r ?? 110, n = o.blades ?? 18, cx = o.x, cy = o.y; let ang = 0, spd = 0;
        if (Array.isArray(o.turn)) { for (let s = 0; s < t; s += 0.1) ang += kv(o.turn, s, 40) * Math.min(0.1, t - s); spd = kv(o.turn, t, 40); } else { spd = o.turn ?? 40; ang = spd * t; }
        let d = ""; for (let k = 0; k < n; k++) { const a = (ang + (k * 360) / n) * D2R, w0 = 0.07, w1 = 0.15, P = (aa, rr) => [cx + Math.cos(aa) * rr, cy + Math.sin(aa) * rr]; d += polyD([P(a - w0, R * 0.32), P(a + w0 * 0.3, R * 0.32), P(a + w1 * 0.4, R), P(a - w1, R * 0.98)]) + " "; }
        E.bl.setAttribute("d", d); E.ring.setAttribute("d", `M${r1(cx - R * 0.62)},${r1(cy)} a${r1(R * 0.62)},${r1(R * 0.62)} 0 1,0 ${r1(R * 1.24)},0 a${r1(R * 0.62)},${r1(R * 0.62)} 0 1,0 ${r1(-R * 1.24)},0`);
        E.hub.setAttribute("cx", r1(cx)); E.hub.setAttribute("cy", r1(cy)); E.hub.setAttribute("r", r1(R * 0.12));
        E.blur.setAttribute("cx", r1(cx)); E.blur.setAttribute("cy", r1(cy)); E.blur.setAttribute("r", r1(R)); E.blur.setAttribute("opacity", r3(clamp((Math.abs(spd) - 120) / 400, 0, 0.45)));
      },
    };
    // { type: "hand_pump", x, y (the pump's foot: on the well top / the trough edge), side? (1: the handle points right), strokes?: [[t0, t1]],
    //   rate? (strokes/s, 0.9), up? (32°), down? (−14°), paint?: true (false: the handle only, over a PAINTED pump), squeal?: true (a
    //   squeal mark on each upstroke), water?: true (a gush from the spout on each downstroke), spout?: [x, y], into?: "<trough id>" (the
    //   gush lands in it), color? ("#2f3a34" cast iron), s? } — the old iron hand pump: `grip: { obj: "<id>", hand: "both" }` puts the
    //   hands on the handle end (it rides the stroke). Point `grip` = the handle end, `spout`.
    function pumpGeo(o, t, S) {
      const kp = o.s ? o.s * UM : kpAt(S, o.x, o.y), sd = o.side ?? 1, H = 0.55 * kp, piv = [o.x - sd * 0.02 * kp, o.y - H], up = (o.up ?? 32) * D2R, dn = (o.down ?? -14) * D2R;
      let u = 0, ph = 0, active = false; for (const [a, b] of o.strokes || []) if (t >= a && t < (b ?? 1e9)) { ph = (t - a) * (o.rate ?? 0.9); u = (1 - Math.cos(ph * 2 * Math.PI)) / 2; active = true; }
      const ang = active ? lerp(up, dn, u) : up * 0.4, L = 0.75 * kp, end = [piv[0] + sd * Math.cos(ang) * L, piv[1] - Math.sin(ang) * L];
      const spout = o.spout || [o.x - sd * 0.16 * kp, o.y - H * 0.62];
      return { kp, sd, H, piv, end, spout, ph, active, rising: active && Math.sin(ph * 2 * Math.PI) < 0 };
    }
    OBJ.hand_pump = {
      make(g, o, id) { const S = o._stage, L = solidL(S, g, o, o.z ?? o.y), G = el("g", {}, L.g), col = o.color || "#2f3a34"; return { L, G, body: el("path", { fill: col, stroke: INK, "stroke-width": 2, "stroke-linejoin": "round" }, G), hdl: el("path", { fill: "none", stroke: INK, "stroke-width": 5, "stroke-linecap": "round" }, G), hdlC: el("path", { fill: "none", stroke: shadeHex(col, 1.5), "stroke-width": 2.4, "stroke-linecap": "round" }, G), sq: el("path", { fill: "none", stroke: "#f4f1e8", "stroke-width": 1.8, opacity: 0 }, G), gush: el("path", { fill: "none", stroke: "#cfe4f2", "stroke-width": 4, "stroke-linecap": "round", opacity: 0 }, G), drops: el("path", { fill: "#d9ecf7", opacity: 0 }, G) }; },
      draw(E, o, t, on, S) {
        S = S || o._stage; vis(E.G, on); if (!on || !S) return;
        const Q = pumpGeo(o, t, S), kp = Q.kp, x = o.x, y = o.y, sd = Q.sd, bw = 0.07 * kp;
        E.body.setAttribute("d", o.paint === false ? "" : polyD([[x - bw, y], [x + bw, y], [x + bw * 0.9, y - Q.H], [x - bw * 0.9, y - Q.H]]) + " " + polyD([[x - sd * bw, y - Q.H * 0.66], [Q.spout[0], Q.spout[1] - 0.025 * kp], [Q.spout[0] - sd * 0.01 * kp, Q.spout[1] + 0.03 * kp], [x - sd * bw, y - Q.H * 0.55]]) + ` M${r1(x - bw * 1.3)},${r1(y - Q.H)} L${r1(x + bw * 1.3)},${r1(y - Q.H)} L${r1(x + bw)},${r1(y - Q.H - 0.05 * kp)} L${r1(x - bw)},${r1(y - Q.H - 0.05 * kp)} Z`);
        const hd = `M${pp(Q.piv)} L${pp(Q.end)}`; E.hdl.setAttribute("d", hd); E.hdlC.setAttribute("d", hd); E.hdl.setAttribute("stroke-width", r2(Math.max(3, 0.05 * kp))); E.hdlC.setAttribute("stroke-width", r2(Math.max(1.4, 0.022 * kp)));
        if (o.squeal !== false && Q.rising) { const ph = (t * 6) % 1, c = Q.piv, R = 0.06 * kp * (1 + ph); E.sq.setAttribute("d", `M${r1(c[0] - sd * R)},${r1(c[1] - R)} l${r1(-sd * R * 0.4)},${r1(-R * 0.5)} l${r1(-sd * R * 0.2)},${r1(R * 0.4)} l${r1(-sd * R * 0.4)},${r1(-R * 0.5)}`); E.sq.setAttribute("opacity", r3(0.9 * (1 - ph))); } else E.sq.setAttribute("opacity", 0);
        const gk = o.water === false || !Q.active ? 0 : Math.max(0, Math.sin(Q.ph * 2 * Math.PI - 0.6));
        let to = [Q.spout[0] - sd * 0.08 * kp, y + 0.02 * kp]; if (o.into) { const T2 = S.objs.find((q) => q.o.id === o.into); if (T2) to = [T2.o.x + (Q.spout[0] - T2.o.x) * 0.5, T2.o.y - 0.4 * kpAt(S, T2.o.x, T2.o.y)]; }
        if (gk > 0.05) { E.gush.setAttribute("d", `M${pp(Q.spout)} Q${r1(Q.spout[0] - sd * 0.06 * kp)},${r1(Q.spout[1] + 0.05 * kp)} ${pp(to)}`); E.gush.setAttribute("stroke-width", r2(Math.max(1.5, 0.03 * kp * gk))); E.gush.setAttribute("opacity", r3(0.9 * gk)); let dd = ""; for (let k = 0; k < 5; k++) { const ph = (t * 3 + k * 0.2) % 1, px = to[0] + (k - 2) * 0.03 * kp * ph, py = to[1] - 0.06 * kp * Math.sin(ph * Math.PI); dd += `M${r1(px - 1.6)},${r1(py)} a1.6,1.6 0 1,0 3.2,0 a1.6,1.6 0 1,0 -3.2,0 `; } E.drops.setAttribute("d", dd); E.drops.setAttribute("opacity", r3(gk)); }
        else { E.gush.setAttribute("opacity", 0); E.drops.setAttribute("opacity", 0); }
      },
      gripPt: (o, t, S) => pumpGeo(o, t, S || o._stage).end,
      point: (E, o, name, t) => { const Q = pumpGeo(o, t, o._stage); return name === "spout" ? Q.spout : Q.end; },
    };

    // ================================================================ (8) air: fog rolling in, wind across the crop
    // { type: "fog_bank", from? ("right" | "left" | "far": the side it rolls in from — "far" = off the river toward the camera), at? (0),
    //   dur? (6 s: the front crossing), top? (y, 300: the fog's upper edge), bottom? (y, 1080), layers? (4) | z?: [y, …] (the depth lines
    //   its layers are sorted at), density? (0.85: how white the farthest gets), color? ("#e9eef0"), x0?, x1? (the span its front crosses)
    //   } — soft rolling white layers sorted with the figures: a figure behind more layers fades to a pale grey shape, then is gone; the
    //   near layer covers the lens last. Lifting = a later fog_bank is not needed: `until` + `fade?` (s, 3) clears it.
    OBJ.fog_bank = {
      make(g, o, id) { const S = o._stage, n = (o.z && o.z.length) || o.layers || 4, top = o.top ?? 300, bot = o.bottom ?? 1080, uid = sidB(id, "fg"), E = { L: [] }; if (!S) return E;
        const d = el("defs", {}, g), f = el("filter", { id: uid, x: "-20%", y: "-40%", width: "140%", height: "180%" }, d); el("feGaussianBlur", { stdDeviation: 22 }, f);
        for (let i = 0; i < n; i++) { const z = o.z ? o.z[i] : lerp(top + (bot - top) * 0.25, bot, i / Math.max(1, n - 1)), L = layerB(S, z), G = el("g", { filter: `url(#${uid})`, opacity: 0 }, L.g); E.L.push({ L, G, z, body: el("path", { fill: o.color || "#e9eef0" }, G), puffs: Array.from({ length: 9 }, () => el("ellipse", { fill: o.color || "#f3f6f7" }, G)) }); }
        return E; },
      draw(E, o, t, on) {
        const n = E.L.length, a = o.at ?? 0, du = o.dur ?? 6, top = o.top ?? 300, side = o.from || "right", dens = o.density ?? 0.85, al = 1 - Math.pow(1 - dens, 1 / Math.max(1, n));
        const fade = o.until != null ? 1 - smooth(seg(t, o.until, o.until + (o.fade ?? 3))) : 1, x0 = o.x0 ?? (side === "left" ? -200 : 2120), x1 = o.x1 ?? (side === "left" ? 2120 : -200);
        E.L.forEach((Ly, i) => {
          const lag = (i / Math.max(1, n)) * du * 0.25, u = clamp((t - a - lag) / du, 0, 1), eu = smooth(u), zb = Ly.z + 30;
          if (!(u > 0) || t < a) { Ly.G.setAttribute("opacity", 0); return; }
          let P;
          if (side === "far") { const fy = lerp(top - 60, 1140, eu), yb = Math.min(zb, fy); P = [[-60, top - 80], [1980, top - 80], [1980, yb], [-60, yb]]; Ly.G.setAttribute("opacity", r3(al * fade * clamp((fy - top) / 200, 0, 1))); }
          else { const fx = lerp(x0, x1, eu), xs = side === "left" ? -260 : 2180; P = [[xs, top - 80], [fx, top - 40], [fx + (side === "left" ? 40 : -40), (top + zb) / 2], [fx, zb], [xs, zb]]; Ly.G.setAttribute("opacity", r3(al * fade)); }
          Ly.body.setAttribute("d", polyD(P));
          Ly.puffs.forEach((Pf, k) => { const fr2 = (k + 0.5) / Ly.puffs.length, yy = lerp(top, zb, fr2), xF = side === "far" ? lerp(-100, 2020, ((k * 0.37 + t * 0.012 * (1 + i)) % 1)) : (Ly.body && P[1][0]) + Math.sin(t * 0.7 + k * 1.9 + i) * 50, yF = side === "far" ? Math.min(zb, lerp(top - 60, 1140, eu)) - 30 * Math.sin(k + t * 0.5) : yy;
            Pf.setAttribute("cx", r1(xF)); Pf.setAttribute("cy", r1(yF)); Pf.setAttribute("rx", r1(120 + 40 * Math.sin(t * 0.4 + k))); Pf.setAttribute("ry", r1(60 + 20 * Math.sin(t * 0.5 + k * 2))); });
        });
      },
    };
    // { type: "wind_ripple", poly (the standing crop on the plate), dir? (deg, 0 = blowing right), speed? (px/s, 160), gap? (px, 420 between
    //   gusts), w? (px, 140 gust width), at?, until?, alpha? (0.24), color? ("#fff3c4") } — pale gust bands rolling across the wheat / corn
    //   (the field swaying in the wind). Behind the figures; cut to `poly`.
    OBJ.wind_ripple = {
      make(g, o, id) { const uid = sidB(id, "wr"), d = el("defs", {}, g), cp = el("clipPath", { id: uid }, d); el("path", { d: polyD(o.poly || [[0, 0], [1920, 0], [1920, 1080], [0, 1080]]) }, cp); const f = el("filter", { id: uid + "b", x: "-30%", y: "-30%", width: "160%", height: "160%" }, d); el("feGaussianBlur", { stdDeviation: 14 }, f);
        const G = el("g", { "clip-path": `url(#${uid})` }, g), G2 = el("g", { filter: `url(#${uid}b)` }, G); return { G, B: Array.from({ length: 8 }, () => el("path", { fill: o.color || "#fff3c4", opacity: 0 }, G2)) }; },
      draw(E, o, t, on) {
        vis(E.G, on); if (!on) return;
        const a = (o.dir ?? 0) * D2R, ux = Math.cos(a), uy = Math.sin(a), nx = -uy, ny = ux, gap = o.gap ?? 420, w = o.w ?? 140, off = ((t - (o.at ?? 0)) * (o.speed ?? 160)) % gap;
        E.B.forEach((B, k) => { const c = -1400 + k * gap + off, P = (s, v) => [960 + ux * (c + s) + nx * v, 540 + uy * (c + s) + ny * v]; B.setAttribute("d", polyD([P(-w / 2, -1400), P(w / 2, -1400), P(w / 2 + 30, 1400), P(-w / 2 + 30, 1400)])); B.setAttribute("opacity", r3(o.alpha ?? 0.24)); });
      },
    };

    // ================================================================ (9) crowd phases `paths` / `heave` (crowdState hook) and crowd `follow` on an actor
    // crowd phase `{ at, behavior: "paths", lines: [[[x, y], …], …] (painted paths / lanes on the ground), speed? (m/s: 0.9 shamble, 3.2
    //   when `gait: "run"`), gait?, gap? (s, 0.7 between members on one line), spread? (px, 10: side jitter) }` — every member walks from
    //   where it stands to the start of its line (member i takes line i % n) and on along it, in single file (the dead pouring into the corn
    //   paths); they stop at the line's end. Kills (`fire`, `trample`, waves), `look`, `sink` all see where they are on the path.
    // crowd phase `{ at, behavior: "heave", amp? (px at figure scale 1, 12), rate? (Hz, 0.45), wave? (px, 700: the sway rolls across),
    //   toward?: [x, y] (they press that way: against a rail, a gate), press? (0.5), pose?, panic? }` — a packed crowd that cannot move:
    //   swaying as one body in rolling waves, leaning on whatever holds them (the jammed avenue at the gate; the press on the bonfire rail).
    // crowd phase `{ behavior: "follow", actor: "<key>" }` (or `obj: "<actor key>"`) — the existing follow phase trails an ACTOR (his
    //   walk along the fence ringing the bell); `along?: y` = they keep to that ground line (the far side of a fence) and only track his x;
    //   every other follow field as before (`lag`, `gap`, `keep`, `gait`, `arms`).
    let st38Busy = false;
    function pathsState(C, m, tz, P, Pc) {
      const lines = (P.lines || []).filter((l) => l && l.length); if (!lines.length) return null;
      if (!m._p38 || m._p38.P !== P) {
        const idx = m._p38i ?? 0, li = idx % lines.length, rank = Math.floor(idx / lines.length), st = crowdState(C, m, P.at), jit = ((m.ph * 53.1) % 1 - 0.5) * 2 * (P.spread ?? 10);
        const pts = [[st.x, st.y], ...lines[li].map((p) => [p[0] + jit, p[1] + jit * 0.3])], cum = [0], cpx = [0];
        for (let i = 1; i < pts.length; i++) { const dx = pts[i][0] - pts[i - 1][0], dy = pts[i][1] - pts[i - 1][1], L = Math.hypot(dx, dy), kp = CUR ? kpAt(CUR, (pts[i][0] + pts[i - 1][0]) / 2, (pts[i][1] + pts[i - 1][1]) / 2) : 60; cum.push(cum[i - 1] + L / Math.max(5, kp)); cpx.push(cpx[i - 1] + L); }
        hid(m, "_p38", { P, pts, cum, cpx, delay: rank * (P.gap ?? 0.7) + ((m.ph * 7) % 1) * 0.3 });
      }
      const Q = m._p38, z = C.kind === "zombie", gait = P.gait || (z ? "shamble" : "walk"), v = P.speed ?? (gait === "run" || gait === "sprint" ? 3.2 : 0.9), tot = Q.cum[Q.cum.length - 1];
      const dist = v * (tz - P.at - Q.delay), base = { P: Pc, phased: true, fromY: null };
      if (dist <= 0) return { ...base, x: Q.pts[0][0], y: Q.pts[0][1], mv: null, dir: 0 };
      const n = Q.pts.length;
      if (dist >= tot) { const a = Q.pts[n - 2], b = Q.pts[n - 1]; return { ...base, x: b[0], y: b[1], mv: null, dir: b[0] >= a[0] ? 1 : -1 }; }
      let i = 1; while (i < n - 1 && dist > Q.cum[i]) i++;
      const a = Q.pts[i - 1], b = Q.pts[i], u = (dist - Q.cum[i - 1]) / ((Q.cum[i] - Q.cum[i - 1]) || 1e-6), x = lerp(a[0], b[0], u), y = lerp(a[1], b[1], u), sl = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / sl, uy = (b[1] - a[1]) / sl;
      const trav = lerp(Q.cpx[i - 1], Q.cpx[i], u) + 1, vpx = (sl / Math.max(1e-3, (Q.cum[i] - Q.cum[i - 1]) / v)), far = Math.max(20, vpx);
      return { ...base, x, y, mv: { u: 0.5, sx: x - ux * trav, sy: y - uy * trav, tx: x + ux * far, ty: y + uy * far, gait, t0: tz - trav / Math.max(1, vpx), dur: (trav + far) / Math.max(1, vpx) }, dir: ux >= 0 ? 1 : -1 };
    }
    function st38(C, m, tz) {
      if (st38Busy) return null;
      const ph = crowdPhases(C); let pi = -1, cur = 0;
      for (let i = 1; i < ph.length; i++) if (tz >= ph[i].at) { cur = i; if (ph[i].behavior === "paths") pi = i; }
      const Pc = ph[cur]; if (pi < 0 && Pc.behavior !== "heave") return null;
      st38Busy = true; let r = null;
      try {
        r = pi >= 0 ? pathsState(C, m, tz, ph[pi], Pc) : null;
        if (!r) r = { ...crowdState(C, m, tz) };
        if (Pc.behavior === "heave") {
          const s = CUR ? scaleAt(CUR.plate, r.y, r.x, C.ground) * (C.scale || 1) : 1, w = Math.sin(2 * Math.PI * ((Pc.rate ?? 0.45) * tz - r.x / (Pc.wave ?? 700)) + ((m.ph * 3) % 1) * 0.8), tw = Pc.toward;
          let ux = 1, uy = 0; if (tw) { const dx = tw[0] - r.x, dy = tw[1] - r.y, L = Math.hypot(dx, dy) || 1; ux = dx / L; uy = dy / L; }
          const k = (w + (tw ? Pc.press ?? 0.5 : 0)) * (Pc.amp ?? 12) * s; r.x += k * ux; r.y += k * uy * 0.35; r.P = Pc; r.phased = true;
        }
      } finally { st38Busy = false; }
      return r;
    }
    if (!OBJ.__amark38) Object.defineProperty(OBJ, "__amark38", { enumerable: false, value: { make: () => ({}), draw: () => {}, pos: (o, t, S) => { const A = (S || o._stage).actors[o.actor], p = A ? posBefore(A, t) : [0, 0]; return o.along != null ? [p[0], o.along] : p; } } });

    // ================================================================ mount (no-op for shots without these names / fields)
    function pre38b(S) {
      // crowd follow on an actor → a hidden marker object the follow phase trails
      for (const cw of S.crowds) for (const p of cw.C.phases || []) {
        if (p.behavior !== "follow") continue;
        const key = p.actor || (typeof p.obj === "string" && p.obj[0] === "@" ? p.obj.slice(1).split("~")[0] : p.obj && S.actors[p.obj] && !S.objs.some((q) => q.o.id === p.obj) ? p.obj : null);
        if (!key || !S.actors[key]) continue;
        const mid = "@" + key + (p.along != null ? "~" + p.along : ""); if (p.obj !== mid) { p.obj = mid; cw.C._ph = null; }
        if (!S.objs.some((q) => q.o.id === mid)) S.objs.push({ o: { type: "__amark38", id: mid, actor: key, along: p.along, _stage: S }, g: el("g", {}, S.back), E: {}, sortable: false });
      }
      // crowd phases `paths` / `heave` → the crowdState hook
      S.crowds.forEach((cw) => { const C = cw.C; if ((C.phases || []).some((p) => p.behavior === "paths" || p.behavior === "heave") || C.behavior === "heave") { cw.m.forEach((m, i) => hid(m, "_p38i", i)); hid(C, "_st38", st38); C._kills = null; } });
      // grain_sink → the actor's slide-down + sink steps
      for (const ob of S.objs) {
        const o = ob.o; if (o.type !== "grain_sink") continue; const A = S.actors[o.actor]; if (!A) continue;
        A.do = A.do || []; if (A.do.some((q) => q._gs38 === o)) continue;
        const at = o.at ?? 0, p0 = posBefore(A, at), s = A.s || scaleAt(S.plate, p0[1], p0[0]) * (A.scale || 1); if (!A.s) A.s = s;
        const h = (A.spec && A.spec.height) || 1, dep = o.depth ?? 0.35, dur = o.dur ?? 1.2, Dp = dep * 100 * h * s;
        const st1 = { t: at, go: { to: [p0[0], p0[1] + Dp], gait: "slide", dur, ease: "inOut" }, sink: { depth: 0, to: dep, dur, edge: "straight" } }; hid(st1, "_gs38", o); A.do.push(st1);
        if (o.out) { const du = o.out.dur ?? 1.0, st2 = { t: o.out.at, go: { to: [p0[0], p0[1]], gait: "slide", dur: du, ease: "inOut" }, sink: { depth: dep, to: 0, dur: du, edge: "straight" } }; hid(st2, "_gs38", o); A.do.push(st2); }
        A.do.sort((a, b) => a.t - b.t); hid(o, "_gsP", { p0, Dp, dep, s, h });
      }
      // path_fire → one fuel_sheet per path; crowd kills on it → one fire wave per path
      for (const ob of S.objs.slice()) {
        const o = ob.o; if (o.type !== "path_fire") continue; const lines = o.paths || (o.line ? [o.line] : []), from = o.from || (lines[0] && lines[0][0]), sp = o.speed ?? 260;
        lines.forEach((Lp, k) => {
          const id2 = `${o.id}#${k}`; if (!Lp || Lp.length < 2 || S.objs.some((q) => q.o.id === id2)) return;
          const d0 = from ? Math.hypot(Lp[0][0] - from[0], Lp[0][1] - from[1]) : 0, a0 = (o.at ?? 0) + d0 / sp;
          const fo = { type: "fuel_sheet", id: id2, poly: bufferPoly(S, Lp, o.width ?? 1.6), from: Lp[0], at: a0 - 0.05, dur: 0.01, alpha: 0, sheen: false, burnt: o.burnt ?? true, flames: o.flames, seed: k + 1,
            ignite: { at: a0, from: Lp[0], speed: sp, h: o.h ?? 1.4, n: o.n ?? Math.max(24, Math.round(Lp.length * 10)), low: o.low ?? 0.35, burn: o.burn ?? 4, wind: o.wind ?? 60, smoke: o.smoke ?? true, glow: true, front: true, ...(o.die ? { die: o.die } : {}) } };
          fo._stage = S; const g = el("g", {}, S.back); S.objs.push({ o: fo, g, E: OBJ.fuel_sheet.make(g, fo, sidB(S.shot.id, "pf" + k + "_" + String(o.id))), sortable: false });
        });
      }
      for (const cw of S.crowds) { const C = cw.C; if (!C.kill) continue; const ws = Array.isArray(C.kill) ? C.kill : [C.kill]; let ch = false; const nw = [];
        for (const W of ws) { const pf = W && W.fire && S.objs.find((q) => q.o.type === "path_fire" && q.o.id === W.fire); if (pf) { ch = true; const n = (pf.o.paths || [pf.o.line]).length; for (let k = 0; k < n; k++) nw.push({ ...W, fire: `${W.fire}#${k}` }); } else nw.push(W); }
        if (ch) { C.kill = nw; C._kills = null; } }
      // trample / sink kill events (stage known: herds, funnels)
      for (const cw of S.crowds) {
        const C = cw.C; if (C.kind === "animal" || !C.kill) continue; const ws = (Array.isArray(C.kill) ? C.kill : [C.kill]).filter((W) => W && (W.trample || W.sink)); if (!ws.length) continue;
        const M = new Map(); ws.forEach((W) => M.set(W, W.trample ? trampleEvents(S, C, cw.m, W) : sinkEvents(S, C, cw.m, W))); hid(C, "_b38", M); C._kills = null;
      }
    }
    function post38b(S) {
      for (const cw of S.crowds) {
        const C = cw.C; if (!C._b38) continue;
        const prev = C._e25, members = cw.m;
        C._e25 = (C2, m, mi, tz, plate, z) => {
          const K = crowdKills(C2, members)[mi];
          if (K && K._b38 && tz >= K.t) { const e = K._b38; if (e.kind === "trample") { unSink(m); drawTrampled(C2, m, e, tz - K.t, z); } else drawSunk(C2, m, e, tz - K.t, z, mi); return true; }
          unSink(m);
          return prev ? prev(C2, m, mi, tz, plate, z) : null;
        };
      }
    }
    HOOKS.onMount("e038_b", { pre: pre38b, post: post38b });
  }
  // ---- H2-E038 engine pass B END (stage)