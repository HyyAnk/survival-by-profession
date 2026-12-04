  // ---- H2-E033 engine pass O (rig items, 2026-11-11) — guide/cast-items.md "H2-E033 engine pass O (rig items)",
  // guide/animals-farm-site.md "H2-E033: the Labrador". Additive: only the new names / new fields draw anything new.
  {
    const keyV = (k, t, d0) => { // a number or keys [[t, v], …] (smoothstep between keys)
      if (k == null) return d0; if (typeof k === "number") return k; if (!Array.isArray(k) || !k.length) return d0;
      if (t <= k[0][0]) return k[0][1];
      for (let i = 0; i < k.length - 1; i++) if (t < k[i + 1][0]) { const u = (t - k[i][0]) / Math.max(1e-6, k[i + 1][0] - k[i][0]); return lerp(k[i][1], k[i + 1][1], smooth(u)); }
      return k[k.length - 1][1];
    };
    const LEDC = { green: "#4dff8a", red: "#ff3b2f", amber: "#ffb43a" };
    // ---- 1. pistol `badge_light: "green" | "red" | "off"` — the station guard pistol: a small LED on the grip that lights green for a
    // station badge, red when it refuses a hand (pair with step `dry_fire`: the click). Redraws when the colour changes.
    {
      const p0 = PROPS.pistol;
      PROPS.pistol = (g, o) => {
        p0(g, o);
        if (!o || !o.badge_light) return;
        const c = LEDC[o.badge_light], lit = !!c;
        el("path", { d: "M-1.9,-2.3 L0.9,-2.3 L0.7,-0.5 L-2.1,-0.7 Z", fill: "#111214", stroke: INK, "stroke-width": 0.35, "stroke-linejoin": "round" }, g); // the LED window on the grip
        if (lit) el("circle", { cx: -0.6, cy: -1.45, r: 2.1, fill: c, opacity: 0.32 }, g);
        el("circle", { cx: -0.6, cy: -1.45, r: 0.62, fill: lit ? c : "#2b3035", stroke: lit ? "#f4fff6" : "none", "stroke-width": 0.2 }, g);
      };
    }
    // ---- 2. grip_trainer { squeeze?: 0..1 | [[t, v], …] (shot clock), reps?: per second (a squeeze-and-release loop instead),
    // color? (#e9ecef) } — a steel spring taped between two grey robot finger joints (Mara's grip trainer), held in the fist: the
    // two finger joints run on out of the fist, the spring between their ends; a squeeze closes them and compresses the spring.
    PROPS.grip_trainer = (g, o) => {
      const col = (o && o.color) || "#e9ecef", dk = "#3b4047";
      const R = el("g", {}, g);
      const fing = [0, 1].map(() => { const G = el("g", {}, R); return { G }; });
      for (const F of fing) {
        // two segments with a graphite knuckle between them and a rounded white tip, a grey tape band near the tip
        el("path", { d: "M-1.25,-1.4 L1.25,-1.4 L1.25,4.2 L-1.25,4.2 Z", fill: col, stroke: INK, "stroke-width": 0.55, "stroke-linejoin": "round" }, F.G);
        el("circle", { cx: 0, cy: 4.9, r: 1.15, fill: dk, stroke: INK, "stroke-width": 0.45 }, F.G);
        el("path", { d: "M-1.15,5.6 L1.15,5.6 L1.15,9.6 C1.15,10.7 -1.15,10.7 -1.15,9.6 Z", fill: col, stroke: INK, "stroke-width": 0.55, "stroke-linejoin": "round" }, F.G);
        el("path", { d: "M-1.3,7.1 L1.3,7.1 L1.3,8.5 L-1.3,8.5 Z", fill: "#9aa1a8", stroke: INK, "stroke-width": 0.35 }, F.G); // tape
        el("circle", { cx: 0, cy: 4.9, r: 0.38, fill: "#9aa1a8" }, F.G);
      }
      const spr = el("path", { fill: "none", stroke: INK, "stroke-width": 1.25, "stroke-linecap": "round", "stroke-linejoin": "round" }, R);
      const spr2 = el("path", { fill: "none", stroke: "#c9cfd4", "stroke-width": 0.55, "stroke-linecap": "round", "stroke-linejoin": "round" }, R);
      R.insertBefore(spr2, fing[0].G); R.insertBefore(spr, spr2);
      let cur = o || {};
      const set = (t) => {
        let v = cur.reps ? 0.5 - 0.5 * Math.cos(t * cur.reps * 2 * Math.PI) : keyV(cur.squeeze, t, 0);
        v = clamp01(v);
        const hw = 3.1 - 2.0 * v; // half gap between the finger joints at the spring
        fing[0].G.setAttribute("transform", `rotate(${n2(-9 + 7 * v)}) translate(${n2(-hw + 1.7)},0)`);
        fing[1].G.setAttribute("transform", `rotate(${n2(9 - 7 * v)}) translate(${n2(hw - 1.7)},0)`);
        const xs = -hw - 0.2, xe = hw + 0.2, y = 8.2, n = 5; let d = `M${n2(xs)},${y}`;
        for (let i = 1; i <= n * 2; i++) { const x = lerp(xs, xe, i / (n * 2)); d += ` L${n2(x)},${n2(y + (i % 2 ? -1.6 : 1.6) * (i === n * 2 ? 0 : 1))}`; }
        spr.setAttribute("d", d); spr2.setAttribute("d", d);
      };
      set(0);
      g.__place = (J, st, pr) => { if (pr) cur = pr; return false; };
      g.__tick = (t) => set(t); g.__tickFree = true;
    };
    // ---- 3. boat_hook { color? (#b08a5a wood; "#c9d0d6" = grey aluminium), carry?: "upright" | "shoulder" | "trail", tilt?, hand? (1),
    // scale? } — a harbour boat hook: a long pole with a steel head (a straight spike + a hook curving back) at the LEAD end. In the
    // pole family (fight matrix `pole`: pole_* poses, strike pose "auto", fight-gen hook / sweep / chop_down) it runs on along the rear
    // forearm exactly like the light_pole (lead end 150 past the rear fist, so the pole blows reach as measured), the short butt 14
    // behind the fist; the head always leads (pend is ignored). Carried upright: head UP, butt on the floor. Pose pole_hold_off = the
    // hook end jammed into a lunging chest, braced back (hold it off at the pole's length).
    {
      const PT0 = 150, PB = -14;
      // H2-E043 pass E4 (2026-12-04, opt-in): `len` (40–240 units past the rear fist; default 150) = a shorter / longer hook — the head
      // stays at the lead end, same size; a pole pose's slide is scaled with it (lead end = (150 + pslide) × len / 150 = the pose
      // variant `<pose>~h<len>`'s reachTip, H2_MATRIX.hookPose). No `len` = today's hook, byte for byte.
      const hookLenE4 = (o) => { const v = o && typeof o === "object" ? +o.len : NaN; return Number.isFinite(v) && v > 0 ? Math.round(Math.max(40, Math.min(240, v))) : PT0; };
      PROPS.boat_hook = (g, o) => {
        const PT = hookLenE4(o), PC = (PT + PB) / 2;
        const col = (o && o.color) || "#b08a5a", st0 = "#8a9299";
        const R = el("g", {}, g), S = el("g", {}, R);
        pole(S, `M0,${PB} L0,${PT - 4}`, col, 3.2, 1.8);
        el("path", { d: `M0.5,${PB + 4} L0.5,${PT - 8}`, stroke: shadeOf(col, 1.35), "stroke-width": 0.45, "stroke-linecap": "round", opacity: 0.8 }, S);
        pole(S, `M0,${PB} L0,${PB + 3}`, "#3b3f44", 3.6, 2.2); // the butt cap
        // the head: a steel ferrule, the straight spike on, a hook curving back off one side
        pole(S, `M0,${PT - 6} L0,${PT}`, "#6d757c", 3.8, 2.4);
        const sp = `M0,${PT} L0,${PT + 9}`;
        el("path", { d: sp, stroke: INK, "stroke-width": 2.6, "stroke-linecap": "round" }, S); el("path", { d: sp, stroke: st0, "stroke-width": 1.2, "stroke-linecap": "round" }, S);
        el("path", { d: `M-0.9,${PT + 8} L0,${PT + 11.2} L0.9,${PT + 8} Z`, fill: st0, stroke: INK, "stroke-width": 0.5, "stroke-linejoin": "round" }, S);
        const hk = `M0,${PT + 1} C4.6,${PT + 1.6} 6.6,${PT + 5} 5.4,${PT + 8.4} C4.8,${PT + 9.8} 3.4,${PT + 9.6} 3.2,${PT + 8.4}`;
        el("path", { d: hk, fill: "none", stroke: INK, "stroke-width": 2.7, "stroke-linecap": "round", "stroke-linejoin": "round" }, S);
        el("path", { d: hk, fill: "none", stroke: st0, "stroke-width": 1.3, "stroke-linecap": "round", "stroke-linejoin": "round" }, S);
        g.__place = (J, st, pr) => {
          const cur = (st && st.prop && typeof st.prop === "object" && st.prop.type === "boat_hook" ? st.prop : pr || o) || {}, i = cur.hand ?? 1, h = J.hand[i], e = J.elbow[i], sc = cur.scale || 1;
          let tr, k = 0;
          if (J.aim != null && i === 1) { // a pole technique: along the rear forearm, the head leading
            const ang = Math.atan2(h[1] - e[1], h[0] - e[0]) / D2R - 90 + (cur.rot || 0);
            tr = `translate(${P(h)}) rotate(${n2(ang)}) scale(${n2(sc)}) translate(0,${n2(PT === PT0 ? J.pslide || 0 : ((J.pslide || 0) * PT) / PT0)})`;
          } else {
            const mode = J.pcarry || cur.carry || "upright";
            if (mode === "shoulder") { const q = add(J.sh, [1, -3.5]), fw = PT === PT0 ? 56 : (56 * (PT - PB)) / (PT0 - PB); tr = `translate(${P(q)}) rotate(${n2(-78 + (cur.rot || 0))}) scale(${n2(sc)}) translate(0,${n2(fw - PT)})`; }
            else if (mode === "trail") { const back = PT - PB - 22, th = Math.asin(Math.max(0, Math.min(0.9, -h[1] / back))) / D2R; tr = `translate(${P(h)}) rotate(${n2(-th - 90 + (cur.rot || 0))}) scale(${n2(sc)}) translate(0,${n2(22 - PT)})`; }
            else { k = 1; const tl = cur.tilt ?? 6, foot = -h[1] / Math.cos(tl * D2R) / sc; tr = `translate(${P(h)}) rotate(${n2(tl + (cur.rot || 0))}) scale(${n2(sc)}) translate(0,${n2(Math.min(0, foot - PT))})`; }
          }
          g.setAttribute("transform", tr);
          S.setAttribute("transform", k ? `translate(0,${PC}) scale(1,-1) translate(0,${-PC})` : "");
          return true;
        };
      };
      if (H2_MATRIX) H2_MATRIX.WEAPON.boat_hook = { fam: "pole", len: PT0 };
      // H2-E043 pass E4: the pole pose drawn with a `len` hook — `<pose>~h<len>`, reachTip × len / 150 (pslide kept: the prop scales it).
      // A pose without the pole geometry (aim + reachTip, pole family / pole_*) or len 150 → the name unchanged.
      if (H2_MATRIX && !H2_MATRIX.hookPose) H2_MATRIX.hookPose = (name, len) => {
        const Lh = hookLenE4({ len }); if (Lh === PT0 || typeof name !== "string" || /~h\d/.test(name) || !POSE[name]) return name;
        const base = name.split("~")[0]; if (!(H2_MATRIX.FAMILY_OF[base] === "pole" || /^pole_/.test(base))) return name;
        let P0; try { P0 = POSE[name](); } catch (e) { return name; } if (!P0 || P0.aim == null || P0.reachTip == null) return name;
        const v = `${name}~h${Lh}`;
        if (!POSE[v]) POSE[v] = (arg) => { const p = POSE[name](arg); return { ...p, reachTip: (p.reachTip * Lh) / PT0 }; };
        return v;
      };
      if (H2_MATRIX && !H2_MATRIX.hookLen) H2_MATRIX.hookLen = (p) => (p && typeof p === "object" && p.type === "boat_hook" && p.len != null ? hookLenE4(p) : null);
      // pole_hold_off: braced back, the boat hook level at chest height, the head ≈ 120 ahead of the rear fist (a chest at arm + pole)
      if (H2_E020P && H2_E020P.pp && !POSE.pole_hold_off) POSE.pole_hold_off = () => H2_E020P.pp({ lean: -14, bob: 6, ht: -2, legs: [{ ik: [26, 0] }, { ik: [-26, 0] }] }, -10, -4, { slide: -30 });
    }
    // ---- 5. protein_bar_box { open?: true (the lid torn up: wrapped bars inside), color? (#c9a46a card), band? (#2f8f6a) } — a small
    // card box of protein bars held by its top in one hand (upright); plain card + one solid colour band, no text.
    // protein_bar { open?: true (the wrapper torn back, the brown bar showing), color? (#b9c3c9 foil), band? } — one wrapped bar in the fist.
    PROPS.protein_bar_box = (g, o) => {
      const c = (o && o.color) || "#c9a46a", b = (o && o.band) || "#2f8f6a", dk = shadeOf(c, 0.72);
      if (o && o.open) {
        for (const [x, k] of [[-3.6, 0], [-1.2, 1], [1.2, 0], [3.6, 1]]) gp(g, `M${x - 1.05},2.4 L${x - 1.05},-1.4 L${x - 0.6},-2 L${x + 0.6},-2 L${x + 1.05},-1.4 L${x + 1.05},2.4 Z`, k ? "#b9c3c9" : b, 0.45);
        gp(g, "M-5.6,1 L-7.6,-3 L-6.4,-3.6 L-4.8,0.4 Z", c, 0.6); // the torn lid flaps
        gp(g, "M5.6,1 L7.4,-2.4 L6.2,-3 L4.8,0.4 Z", c, 0.6);
      } else gp(g, "M-5.6,0 L5.6,0 L5.6,1.6 L-5.6,1.6 Z", dk, 0.6); // the shut lid
      gp(g, "M-5.6,1 L5.6,1 L5.6,9.6 L-5.6,9.6 Z", c, 0.8);
      el("path", { d: "M-5.6,4.4 L5.6,4.4 L5.6,6.4 L-5.6,6.4 Z", fill: b, stroke: "none" }, g);
      el("path", { d: "M-5.6,1 L5.6,1", stroke: INK, "stroke-width": 0.6 }, g);
    };
    PROPS.protein_bar = (g, o) => {
      const c = (o && o.color) || "#b9c3c9", b = (o && o.band) || "#2f8f6a";
      if (o && o.open) {
        gp(g, "M-1.4,6.2 L1.4,6.2 L1.4,10.6 C0.6,11.2 -0.6,11.2 -1.4,10.6 Z", "#6b4a2f", 0.5); // the bar out of the wrapper
        el("path", { d: "M-0.8,7.6 L0.8,7.6 M-0.8,9.2 L0.8,9.2", stroke: "#4a321e", "stroke-width": 0.4 }, g);
        gp(g, "M-1.7,-2 L1.7,-2 L1.7,6.4 L0.9,5.4 L0.2,6.6 L-0.6,5.4 L-1.7,6.4 Z", c, 0.55); // the torn foil
      } else {
        gp(g, "M-1.7,-2 L1.7,-2 L1.7,9.8 L-1.7,9.8 Z", c, 0.55);
        el("path", { d: "M-1.9,9.6 L-1.4,10.6 L-0.7,9.6 L0,10.6 L0.7,9.6 L1.4,10.6 L1.9,9.6", fill: "none", stroke: INK, "stroke-width": 0.4 }, g); // crimped end
      }
      el("path", { d: "M-1.7,2.4 L1.7,2.4 L1.7,4 L-1.7,4 Z", fill: b, stroke: "none" }, g);
    };
    PROP_UPRIGHT.add("protein_bar_box");
    // ---- 6. site_radio { alarm?: true | [[t0, t1], …] (shot clock: the lamp flashes orange-red + a halo), color? (#f2b51c body),
    // lamp? (#ff6a1e) } — a chunky site radio / alarm unit: yellow body, grey end caps, a carry handle (held by it, hanging upright),
    // a round speaker grille, a dome lamp on top. A free `prop` object stands on its feet at (x, y). Sound: add
    // `ringwaves { follow: "<actor>", from: "hand" }` (held) or `ringwaves { x, y }` at the lamp (free).
    PROPS.site_radio = (g, o) => {
      const c = (o && o.color) || "#f2b51c", gy = "#5b6168", lampC = (o && o.lamp) || "#ff6a1e";
      const free = !!(o && o.type === "prop"), G = el("g", { transform: free ? "translate(0,-14.6)" : "" }, g);
      pole(G, "M-4.6,3.2 L-4.6,0 L4.6,0 L4.6,3.2", gy, 2.2, 1.1); // the carry handle
      gp(G, "M-8,3 L8,3 L8,14 L-8,14 Z", c, 0.9);
      gp(G, "M-8.8,3 L-6.6,3 L-6.6,14.6 L-8.8,14.6 Z M6.6,3 L8.8,3 L8.8,14.6 L6.6,14.6 Z", gy, 0.8); // the end caps / feet
      el("circle", { cx: -1.4, cy: 8.8, r: 3.6, fill: "#2b2f33", stroke: INK, "stroke-width": 0.7 }, G);
      for (const r of [2.6, 1.6, 0.6]) el("circle", { cx: -1.4, cy: 8.8, r, fill: "none", stroke: "#5b6168", "stroke-width": 0.45 }, G);
      gp(G, "M3.6,5.6 L5.6,5.6 L5.6,7.2 L3.6,7.2 Z", "#2b2f33", 0.4); // a knob + a button
      el("circle", { cx: 4.6, cy: 10.6, r: 0.9, fill: gy, stroke: INK, "stroke-width": 0.4 }, G);
      const halo = el("circle", { cx: 1, cy: 0.6, r: 6.4, fill: lampC, opacity: 0 }, G);
      const lamp = el("path", { d: "M-1.4,3 C-1.4,-0.6 3.4,-0.6 3.4,3 Z", fill: shadeOf(lampC, 0.55), stroke: INK, "stroke-width": 0.6 }, G);
      const cur = o || {};
      if (cur.alarm) {
        g.__tick = (t) => {
          const on = cur.alarm === true || (Array.isArray(cur.alarm) && cur.alarm.some(([a, b]) => t >= a && t < b));
          const k = on ? (Math.sin(t * 2 * Math.PI * 2.2) > 0 ? 1 : 0.25) : 0;
          lamp.setAttribute("fill", k > 0.5 ? "#ffd2a0" : shadeOf(lampC, on ? 0.9 : 0.55)); halo.setAttribute("opacity", n2(0.42 * k));
        };
        g.__tickFree = true; g.__tick(0);
      }
    };
    PROP_UPRIGHT.add("site_radio");
    // ---- 7. charge_crate { lid?: true (shut), color? (#6b6a3e olive), n? (6 charges), count? } — a crate of red quarry charge
    // cylinders, lid off (red caps and their wire tails over the rim). Carried in BOTH hands (it sits level between them: poses
    // carry_front / carry_heavy) or a free `prop` (origin = its foot). charge_stick { wire?: false, color? (#c8322a) } — one red
    // charge cylinder with a wire tail, in the fist (the hand on its middle).
    PROPS.charge_crate = (g, o) => {
      const c = (o && o.color) || "#6b6a3e", red = "#c8322a", n = (o && o.n) || 6;
      const free = !!(o && o.type === "prop"), G = el("g", { transform: free ? "translate(0,-9.4)" : "translate(0,1.4)" }, g);
      if (!(o && o.lid)) {
        for (let k = 0; k < n; k++) {
          const x = -7.6 + (15.2 * (k + 0.5)) / n;
          gp(G, `M${n2(x - 1.1)},1.6 L${n2(x - 1.1)},-2.6 C${n2(x - 1.1)},-3.4 ${n2(x + 1.1)},-3.4 ${n2(x + 1.1)},-2.6 L${n2(x + 1.1)},1.6 Z`, red, 0.5);
          el("path", { d: `M${n2(x)},-3.1 C${n2(x + 0.6)},-5 ${n2(x + 1.8)},-5.2 ${n2(x + 2.1)},-4.2`, fill: "none", stroke: k % 2 ? "#f2d24a" : "#2b2f33", "stroke-width": 0.45, "stroke-linecap": "round" }, G);
        }
      }
      gp(G, "M-9,0 L9,0 L9,8 L-9,8 Z", c, 0.9);
      el("path", { d: "M-9,2.6 L9,2.6 M-9,5.4 L9,5.4", stroke: shadeOf(c, 0.7), "stroke-width": 0.6 }, G);
      gp(G, "M-9,0 L-7.4,0 L-7.4,8 L-9,8 Z M7.4,0 L9,0 L9,8 L7.4,8 Z", shadeOf(c, 0.82), 0.6);
      if (o && o.lid) gp(G, "M-9.4,-1.4 L9.4,-1.4 L9.4,0.4 L-9.4,0.4 Z", shadeOf(c, 1.12), 0.7);
      if (!free) g.__place = (J, st, pr) => { const q = lerpP(J.hand[0], J.hand[1], 0.5); g.setAttribute("transform", `translate(${P(q)}) rotate(${n2((pr && pr.rot) || 0)}) scale(${n2((pr && pr.scale) || 1)})`); return true; };
    };
    PROPS.charge_stick = (g, o) => {
      const red = (o && o.color) || "#c8322a";
      gp(g, "M-1.3,-4.6 L1.3,-4.6 L1.3,5.4 C1.3,6.2 -1.3,6.2 -1.3,5.4 Z", red, 0.55);
      el("path", { d: "M-1.3,-3.2 L1.3,-3.2", stroke: shadeOf(red, 0.6), "stroke-width": 0.5 }, g);
      if (!(o && o.wire === false)) for (const [col, dx] of [["#2b2f33", -0.4], ["#f2d24a", 0.4]]) el("path", { d: `M${dx},-4.6 C${dx},-8 ${dx - 3},-8.6 ${dx - 4.2},-11.6`, fill: "none", stroke: col, "stroke-width": 0.5, "stroke-linecap": "round" }, g);
    };
    // ---- 8. tablet { cracked: true } — a crack across the top corner of the glass, a small impact star; the screen still glows.
    {
      const t0 = PROPS.tablet;
      PROPS.tablet = (g, o) => {
        t0(g, o);
        if (!(o && o.cracked)) return;
        const d = "M11,-14.4 L8.8,-15.4 L6.2,-17.8 M8.8,-15.4 L9.4,-17.8 M8.8,-15.4 L7.2,-14.2 L5.4,-14.6 M8.8,-15.4 L11,-16.6 M7.2,-14.2 L7.6,-12.4";
        el("path", { d, fill: "none", stroke: "#1d2a33", "stroke-width": 0.55, "stroke-linecap": "round", "stroke-linejoin": "round" }, g);
        el("path", { d, fill: "none", stroke: "#f4fbff", "stroke-width": 0.22, "stroke-linecap": "round", "stroke-linejoin": "round", opacity: 0.9 }, g);
        el("circle", { cx: 8.8, cy: -15.4, r: 0.55, fill: "#f4fbff", opacity: 0.85 }, g);
      };
    }
    // ---- 4. fire_extinguisher { hang: true } — carried hanging by its carry handle (screen-up, swinging a little with the walk):
    // the black head with lever + handle at the fist, a small gauge, the red cylinder below, the black hose curling down its side.
    // (Without `hang` the old drawing along the forearm is unchanged — the club swing.) `color` (#c8102e).
    {
      const fe0 = PROPS.fire_extinguisher;
      PROPS.fire_extinguisher = (g, o) => {
        if (!(o && o.hang)) return fe0(g, o);
        const c = o.color || "#c8102e";
        const G = el("g", {}, g);
        gp(G, "M-3.2,0.6 L3.6,0.6 L3.2,-1.4 L-2.6,-1.4 Z", "#2b2f33", 0.6); // handle + lever
        gp(G, "M-1.6,0.6 L1.6,0.6 L1.8,3.6 L-1.8,3.6 Z", "#3b3f44", 0.6); // the valve head
        el("circle", { cx: 2.9, cy: 2.4, r: 1.2, fill: "#f4f4f0", stroke: INK, "stroke-width": 0.45 }, G); // gauge
        el("path", { d: "M2.9,2.4 L3.5,1.8", stroke: "#c8102e", "stroke-width": 0.35 }, G);
        gp(G, "M-3.6,5.2 C-3.6,3.6 3.6,3.6 3.6,5.2 L3.6,18.6 C3.6,19.6 -3.6,19.6 -3.6,18.6 Z", c, 0.9); // cylinder
        el("path", { d: "M-2.4,6 L-2.4,17.6", stroke: shadeOf(c, 1.45), "stroke-width": 0.7, "stroke-linecap": "round", opacity: 0.7 }, G);
        el("path", { d: "M-3.6,9.6 L3.6,9.6 L3.6,12.6 L-3.6,12.6 Z", fill: o.band || "#f4f4f0", stroke: "none", opacity: o.band ? 1 : 0.85 }, G); // label band (`band` = its colour)
        el("path", { d: "M-1.4,2.2 C-5.6,3 -6,8 -5,12.4 C-4.6,14.2 -4,15 -3.7,15.2", fill: "none", stroke: INK, "stroke-width": 1.2, "stroke-linecap": "round" }, G); // hose
        g.__place = (J, st, pr) => {
          const cur = pr || o, h = J.hand[cur.hand ?? 1];
          const sw = st && st.sec && cur.swing !== false ? Math.max(-14, Math.min(14, J.view === "side" ? 0.6 * ((st.sec.s || 0) + 1.3 * (st.sec.b || 0)) : 0.4 * (st.sec.w || 0))) : 0;
          g.setAttribute("transform", `translate(${P(h)}) rotate(${n2((cur.rot || 0) + sw)}) scale(${n2(cur.scale || 1)})`);
          return true;
        };
      };
    }
    // ---- fire_extinguisher `band` (H2-E018 v11, 2026-11-21): a solid colour band round the cylinder — blue (#2f6fd0) = dry powder,
    // black (#17191b) = CO2 (the story's job reflex reads it). Hanging: the label band takes the colour; club (along the forearm): a band
    // across the cylinder near the head. Without `band` = as before.
    {
      const fe1 = PROPS.fire_extinguisher;
      PROPS.fire_extinguisher = (g, o) => {
        fe1(g, o);
        if (!o || !o.band || o.hang) return;
        el("path", { d: "M7.4,-3.4 L10.6,-3.4 L10.6,3.4 L7.4,3.4 Z", fill: o.band, stroke: INK, "stroke-width": 0.5 }, g);
      };
    }
    // ---- 9. the Labrador's jaw (closed = the approved head) + the big-dog bark cycle `woof`, free prop dog_bed
    {
      const L0 = SPECIES.labrador;
      if (L0 && L0.head2) {
        const h0 = L0.head2;
        L0.head2 = (F, h, col, eye) => {
          h0(F, h, col, eye);
          // drawn under the head: the mouth inside, then the lower jaw (closed it lies inside the muzzle outline)
          const mouthIn = el("path", { d: "M3.2,1.3 L9.8,1.5 L8.6,6 L4.4,4.4 Z", fill: "#6e2a2e", stroke: INK, "stroke-width": 0.5, "stroke-linejoin": "round" }, null);
          const tongue = el("path", { d: "M5.2,3.6 C6.6,3.2 8,3.6 8.4,4.6 C7,5 5.8,4.6 5.2,3.6 Z", fill: "#d0606a", stroke: "none" }, null);
          const jaw = el("g", {}, null);
          el("path", { d: "M3.4,1.5 L9.5,1.25 C10,1.5 9.8,1.75 9.3,1.8 L4,2.45 C3.4,2.4 3.2,1.9 3.4,1.5 Z", fill: col, stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, jaw);
          const mg = el("g", { opacity: 0 }, null); mg.appendChild(mouthIn); mg.appendChild(tongue);
          h.insertBefore(jaw, h.firstChild); h.insertBefore(mg, jaw);
          // open: a full lower jaw (thicker than the closed sliver, which must stay inside the approved muzzle) swings down
          const thick = el("path", { d: "M3.4,1.5 L9.5,1.25 C10.2,1.6 10,2.6 9.2,2.9 L4.2,3.6 C3.2,3.5 2.9,2.2 3.4,1.5 Z", fill: col, stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round", opacity: 0 }, jaw);
          F.jaw = { setAttribute: (k, v) => { jaw.setAttribute(k, v); const a = parseFloat(String(v).replace(/^rotate\(/, "")) || 0; thick.setAttribute("opacity", a > 4 ? 1 : 0); } };
          F.mouthIn = mg; F.jawMax = 32; F.jawPv = "3.2 1.3";
        };
      }
      // woof: the big dog's bark — the head thrust forward and down with each bark, the jaw wide, the front legs braced, a jolt
      ANIMAL_CYCLE.woof = (ph) => {
        const p = APOSE.alert(), u = ((ph % 1) + 1) % 1, k = u < 0.32 ? Math.sin((u / 0.32) * Math.PI) : 0;
        p.legs = [{ a: 16, k: 0 }, { a: 10, k: 0 }, { a: -12, k: 8 }, { a: -16, k: 10 }]; // forelegs braced forward, hind set back
        p.beak = 0.04 + 0.96 * k; p.neck = 44 - 26 * k; p.tilt = 1.5 + 3.5 * k; p.bob = 0.8 * k; p.tail = 0.5;
        return p;
      };
      APOSE.woof = () => ANIMAL_CYCLE.woof(0.16);
      // paws_up: reared up on the hind legs, the forepaws up on a rail / the bow / a sill, head high (a dog looking over the bow of
      // a boat: ride seat "bow" + step pose paws_up — the hull hides the hind legs, the head and forepaws show over the gunwale)
      APOSE.paws_up = () => ({ legs: [{ a: 98, k: 30 }, { a: 86, k: 26 }, { a: 30, k: -24 }, { a: 24, k: -20 }], neck: 40, tilt: -34, tail: 0.5 });
      // dog_bed { color? (#5a6e7a), cushion? (#c9c1ae), part?: "back" | "front" } — an oval padded dog bed with a raised rim, a free
      // `prop` (origin = the floor under its middle, ≈ 46 units wide). A dog lying in it: actor `lie` at the bed's x, y − 2 × s.
      // part "back" = the base, the cushion and the back rim (draw it behind the dog); "front" = only the low front rim (a second
      // prop object with `layer: "actors"` / `front: true`, so the rim hides the dog's legs).
      PROPS.dog_bed = (g, o) => {
        const c = (o && o.color) || "#5a6e7a", cu = (o && o.cushion) || "#c9c1ae", part = o && o.part;
        if (part !== "front") {
          el("ellipse", { cx: 0, cy: 0.6, rx: 24, ry: 5.4, fill: "#000", opacity: 0.18 }, g);
          gp(g, "M-23,-2 C-23,-11 23,-11 23,-2 C23,2.6 -23,2.6 -23,-2 Z", c, 1.1); // the back rim + base
          gp(g, "M-18.6,-2.4 C-18.6,-7.4 18.6,-7.4 18.6,-2.4 C18.6,0.6 -18.6,0.6 -18.6,-2.4 Z", cu, 0.8); // the cushion
          el("path", { d: "M-12,-3.4 C-6,-4.6 6,-4.6 12,-3.4", fill: "none", stroke: shadeOf(cu, 0.8), "stroke-width": 0.6 }, g);
        }
        if (part !== "back") gp(g, "M-22.6,-1.4 C-16,3.4 16,3.4 22.6,-1.4 C22.8,1.8 21,3.8 16,4.4 C6,5.4 -6,5.4 -16,4.4 C-21,3.8 -22.8,1.8 -22.6,-1.4 Z", shadeOf(c, 1.08), 1); // the low front rim
      };
    }
  }
  // ---- H2-E033 engine pass O END
  // ---- H2-E033 engine pass 2F (rig items, 2026-11-11) — guides: close-quarters.md "Hand-0 pistol aim (pass 2F)", ground-fights.md
  // "Rest shapes (pass 2F)" + "Bodies on steep stairs (pass 2F)", fights-combat.md "Reload kneeling / crouched + shotgun shells (pass 2F)".
  // Everything here is NEW names / fields (rendered pictures unchanged): pistol aims `<aim>_l`, rest poses `rest_*` + `slump_wall`,
  // cycle `reload` with `pose` / `kind: "shells"` (no field = the old cycle, byte-identical), the shell drawn in hand 0 (J.shell).
  const H2_E033F = {};
  {
    // 2. the one-hand pistol aims for a gun in hand 0 (the LEFT hand): the same pose with the arms swapped — an arm layer `arm0`
    // with `pistol_aim_l` aims the left forearm along the bore (the stage's gunfire `aim_fix` uses them for hand-0 rounds)
    for (const k of ["pistol_aim", "pistol_aim2", "pistol_aim_back", "pistol_point_blank", "pistol_click"]) {
      const f0 = POSE[k]; if (!f0 || POSE[k + "_l"]) continue;
      POSE[k + "_l"] = (arg) => {
        const p = f0(arg), c = p.cqb, o = { ...p, arms: p.arms ? [p.arms[1], p.arms[0]] : p.arms };
        delete o.gunAim1; delete o.aim1;
        if (c) o.cqb = { ...c, blade: c.blade ? [c.blade[1], c.blade[0]] : c.blade, hand: c.hand == null ? c.hand : 1 - c.hand, rev: Array.isArray(c.rev) ? [c.rev[1], c.rev[0]] : c.rev };
        return o;
      };
    }
    // 4. REST SHAPES — the lie a kill fall ends in (stage: strike / hit / down `rest: "style"`, crowd `rest: "mixed"`). v = 0..1 per body
    // (a small seeded variation). rot −90 = head BEHIND the way it faced (on the back), rot +90 = head AHEAD (face down).
    const vv = (v) => (v == null ? 0.5 : v);
    const RP = {
      // on the back, flat: one arm flung back over the head, the other along the side, the head rolled a little
      rest_back: (v) => { v = vv(v); return { lean: 2 - 4 * v, rot: -90, pivot: [0, 0], lift: -2, ht: -8 + 16 * v, legs: [{ a: 4 + 10 * v, k: 6 * v }, { a: -4, k: 2 }], arms: [{ a: 152 + 18 * v, e: 12 }, { a: 14 + 10 * v, e: 8 }] }; },
      // on the back, one knee up (the foot flat on the floor near the hip), the arm on that side out over the chest
      rest_back_knee: (v) => { v = vv(v); return { lean: 0, rot: -90, pivot: [0, 0], lift: -2, ht: 6 * v, legs: [{ a: 46 + 10 * v, k: 98 + 14 * v }, { a: -2, k: 2 }], arms: [{ a: 28 + 10 * v, e: 74 }, { a: 8, e: 6 }] }; },
      // thrown on the back: both arms flung back over the head, legs splayed
      rest_back_arms: (v) => { v = vv(v); return { lean: -4, rot: -90, pivot: [0, 0], lift: -2, ht: -12 + 8 * v, legs: [{ a: 22 + 10 * v, k: 14 }, { a: -14, k: 22 + 10 * v }], arms: [{ a: 172, e: -6 }, { a: 144 + 14 * v, e: 22 }] }; },
      // face down, head ahead: one arm reaching on ahead, the other bent at the side, a calf lifted
      rest_front_reach: (v) => { v = vv(v); return { lean: 0, rot: 90, pivot: [0, 0], lift: -2, ht: -70, legs: [{ a: 4, k: 6 + 10 * v }, { a: -6, k: 24 + 18 * v }], arms: [{ a: 172, e: 0 }, { a: 30 + 30 * v, e: 80 }] }; },
      // face down, head ahead: arms under the head, one leg bent up at the knee
      rest_front_leg: (v) => { v = vv(v); return { lean: 0, rot: 90, pivot: [0, 0], lift: -2, ht: -64, legs: [{ a: 2, k: 4 }, { a: -10, k: 62 + 16 * v }], arms: [{ a: 128 + 16 * v, e: 46 }, { a: 154, e: 14 }] }; },
      // curled: knees drawn up to the chest, arms folded in (head behind)
      rest_curl: (v) => { v = vv(v); return { lean: 10, rot: -90, pivot: [0, 0], lift: -2, ht: 12, legs: [{ a: 74 + 10 * v, k: 124 }, { a: 58 + 10 * v, k: 112 + 10 * v }], arms: [{ a: 36, e: 96 }, { a: 24, e: 110 }] }; },
      // folded over the knees: knelt, then down onto the face (rump up a little, head ahead on the floor, arms limp ahead)
      rest_knees_fold: (v) => { v = vv(v); return { lean: 84 + 4 * v, bob: 34, ht: 24, legs: [{ ik: [-8, 0], bend: "down" }, { ik: [-15, 0], bend: "down" }], arms: [{ a: 70, e: 6 }, { a: 84 - 10 * v, e: -4 }] }; },
      // 5. slumped against a wall behind (a dead / unconscious body sitting): back leaning on it, head dropped onto the chest, arms
      // dead at the sides, legs out (the back is ≈ 11 units behind the root: stage `against` puts it on the wall)
      slump_wall: (v) => { v = vv(v); return { lean: -16, bob: 42, ht: 30 + 10 * v, legs: [{ ik: [38, -1], bend: "up" }, { ik: [28 + 6 * v, -1], bend: "up" }], arms: [{ a: 6, e: 6 }, { a: -10 + 8 * v, e: 4 }] }; },
      // 3. a dead one a few treads ABOVE lunging down at the one below (stage slope_fix inserts it before a blow its head is too high
      // for): sunk low on bent knees over the step, both arms clawing down — the head ≈ 38 units lower and ≈ 10 forward of z_stand's
      z_reach_down: () => ({ lean: 36, bob: 35, ht: 18, legs: [{ ik: [15, 0], bend: "fwd" }, { ik: [-11, 0], bend: "fwd" }], arms: [{ a: 62, e: 10 }, { a: 74, e: 4 }] }),
    };
    for (const k in RP) { if (POSE[k]) throw new Error("H2 rig: pass 2F pose name taken: " + k); POSE[k] = RP[k]; }
    // the rest shapes each fall style can end in: [head behind (driven back), head ahead (driven forward)] — the stage picks by the
    // blow's direction, else the body's seed
    H2_E033F.REST = { back: [["rest_back", "rest_back_knee"], null], thrown: [["rest_back_arms", "rest_back"], null], spin: [["rest_back_arms"], ["rest_front_reach"]],
      fwd: [null, ["rest_front_reach", "rest_front_leg"]], fold: [["rest_curl"], ["rest_front_leg"]], crumple: [["rest_curl"], ["rest_knees_fold"]], knees: [null, ["rest_knees_fold", "rest_front_reach"]] };
    H2_E033F.RP = RP;

    // 6. RELOAD kneeling / crouched (cycle `reload` + `pose: "kneel" | "crouch"`) and the SHOTGUN SHELL FEED (`kind: "shells"`, `n` shells
    // thumbed into the tube one by one under the receiver, then the pump racked). No field = the old standing magazine cycle.
    const STANCE = {
      stand: { lean: 6, legs: [{ a: 10, k: 6 }, { a: -10, k: 3 }] },
      kneel: { lean: 8, bob: 22, legs: [{ ik: [16, 0], bend: "up" }, { a: -4, k: 96 }] }, // on the rear knee, the front foot planted
      crouch: { lean: 16, bob: 14, legs: [{ ik: [11, 0] }, { ik: [-8, 0] }] },
    };
    const shOf = (b) => joints({ lean: b.lean, bob: b.bob || 0, legs: b.legs }).sh, SH0 = shOf(STANCE.stand);
    const reload0 = CYCLE.reload;
    // gun-frame point (ready hold, aim `ar` deg) → figure units for a shoulder `sh`
    const gunToFig = (sh, aim, q) => { const h1 = add(sh, GUN_HOLD.ready.h), r = aim * D2R; return [h1[0] + q[0] * Math.cos(r) - q[1] * Math.sin(r), h1[1] + q[0] * Math.sin(r) + q[1] * Math.cos(r)]; };
    CYCLE.reload = (ph, c) => {
      if (!c || (c.pose == null && c.kind == null)) return reload0(ph); // the old cycle, unchanged
      const st = STANCE[c.pose] || STANCE.stand, sh = shOf(st), d = [sh[0] - SH0[0], sh[1] - SH0[1]];
      if (c.kind !== "shells") { // the magazine reload in a lower stance: the same hands, moved with the shoulder
        const o = reload0(ph), out = { ...o, lean: st.lean, bob: st.bob || 0, legs: st.legs };
        if (o.arms && o.arms[0] && o.arms[0].ik) out.arms = [{ ...o.arms[0], ik: [o.arms[0].ik[0] + d[0], o.arms[0].ik[1] + d[1]] }, o.arms[1]];
        return out;
      }
      // shells: the trigger hand holds the gun at the chest, muzzle down-forward; the support hand: belt pouch → under the receiver →
      // thumbs it in → … n times; then onto the fore-end and racks it (the pump slides back 5 units and home)
      const p = ((ph % 1) + 1) % 1, n = Math.max(1, Math.round(c.n ?? 4)), aim = 30, base = { lean: st.lean, bob: st.bob || 0, ht: 14, legs: st.legs, gunHold: "ready", aim, arms: [{ a: 20, e: 40 }, { a: 20, e: 60 }] };
      const POUCH = [8 + d[0], -44 + d[1]], PORT = [5.2, 1.6], IN = [5.2, -1.4], FORE = [15, -2];
      const fig = (q) => gunToFig(sh, aim, q);
      const lerp2 = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
      const offGun = (P, shell) => ({ ...base, grip2: false, shell, arms: [{ ik: P, elbow: "down" }, base.arms[1]] });
      if (p < 0.8) {
        const k = Math.min(n - 1, Math.floor((p / 0.8) * n)), u = (p / 0.8) * n - k; // one shell: 0–0.3 to the pouch, 0.3–0.62 up to the port, 0.62–0.8 in, 0.8–1 back off
        if (u < 0.3) return offGun(lerp2(k === 0 ? fig(FORE) : fig(IN), POUCH, smooth(u / 0.3)), u > 0.22);
        if (u < 0.62) return offGun(lerp2(POUCH, fig(PORT), smooth((u - 0.3) / 0.32)), true);
        if (u < 0.8) return { ...base, grip2: lerp2(PORT, IN, smooth((u - 0.62) / 0.18)), shell: u < 0.74 };
        return { ...base, grip2: IN.slice() };
      }
      if (p < 0.86) return { ...base, grip2: lerp2(IN, FORE, smooth((p - 0.8) / 0.06)) };
      const kq = Math.sin(clamp01((p - 0.86) / 0.12) * Math.PI);
      return { ...base, grip2: [FORE[0] - 5 * kq, FORE[1]], cqb: { pump: 5 * kq } };
    };
    // the shell in the support hand (J.shell, set by joints from the pose): a red shell, brass base toward the palm, drawn in the gun's
    // frame like the reload magazine (created the first time a shell shows — nothing is added to a gun that never feeds one)
    H2_E033F.shell = (g, J, h, ang) => {
      if (!J.shell) { if (g.__shell) g.__shell.setAttribute("opacity", 0); return; }
      if (!g.__shell) { g.__shell = el("g", {}, g); gp(g.__shell, "M-1.6,-0.9 L2.4,-0.9 L2.4,0.9 L-1.6,0.9 Z", "#b8322a", 0.5); gp(g.__shell, "M-2.6,-1 L-1.6,-1 L-1.6,1 L-2.6,1 Z", "#d9a63a", 0.5); }
      const r = -ang * D2R, dd = [J.hand[0][0] - h[0], J.hand[0][1] - h[1]], q = [dd[0] * Math.cos(r) - dd[1] * Math.sin(r), dd[0] * Math.sin(r) + dd[1] * Math.cos(r)];
      g.__shell.setAttribute("opacity", 1); g.__shell.setAttribute("transform", `translate(${n2(q[0] + 1.2)},${n2(q[1] - 1.2)}) rotate(-70)`);
    };
  }
  // ---- H2-E033 engine pass 2F END (rig)