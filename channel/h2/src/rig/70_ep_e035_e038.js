  // ---- H2-E035 engine pass A (chef items, 2026-11-15) — guide/cast-items.md "Cast items (H2-E035 chef)". Additive: only the new names /
  // new option fields draw anything new — headwear veil (+ the body sheet hook), skullcap; body side_towel, shears_belt, ankle_wrap,
  // forearm_marks; bandage_hand `twist`; props veil (floor), towel_cloth, pruning_shears, cake_knife, cake `tiers`, wire_spool,
  // walking_stick `kind: "broom"`, party_speaker, beef_strips, canvas_bag, phone `case` / `color`; poses snip_cut, crutch_stand; cycle
  // crutch_limp. (Registrations: matrix WEAPON.cake_knife / pruning_shears below; reach-check TIP; fight-gen knife family.)
  const H2_E035A = {};
  {
    const nv = (v) => { const l = Math.hypot(v[0], v[1]) || 1; return [v[0] / l, v[1] / l]; };
    const ink = (d, fill, w, g) => el("path", { d, fill, stroke: INK, "stroke-width": w, "stroke-linejoin": "round", "stroke-linecap": "round" }, g);
    const line = (g, col, w, op) => el("path", { fill: "none", stroke: col, "stroke-width": w, "stroke-linecap": "round", "stroke-linejoin": "round", ...(op != null ? { opacity: op } : {}) }, g);
    const clampV = (v, a, b) => Math.max(a, Math.min(b, v));
    // a smooth path through points (Catmull-Rom → cubic Bézier); `cont` = continue an open path (no M)
    const crD = (pts, cont) => {
      let d = cont ? ` L${P(pts[0])}` : `M${P(pts[0])}`;
      for (let i = 0; i < pts.length - 1; i++) {
        const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
        const c1 = add(p1, mul(sub(p2, p0), 1 / 6)), c2 = sub(p2, mul(sub(p3, p1), 1 / 6));
        d += ` C${P(c1)} ${P(c2)} ${P(p2)}`;
      }
      return d;
    };
    // scallops from a to b, each bulging toward `out` (a unit vector) by `h`
    const scallopD = (a, b, n, out, h) => { let d = ""; for (let k = 0; k < n; k++) { const p0 = lerpP(a, b, k / n), p1 = lerpP(a, b, (k + 1) / n), m = add(lerpP(p0, p1, 0.5), mul(out, h * 2)); d += ` Q${P(m)} ${P(p1)}`; } return d; };
    const heldType = (F, type) => !!(F && ((F.prop && F.prop.type === type) || (F.prop2 && F.prop2.type === type)));
    const cqbPlace = (g, o) => (J, st, pr) => { // = combat_knife / kunai CQB placement: the pose's blade angle wins
      const cur = pr || o, i = cur.hand ?? 1, C = J.cqb, d0 = cur.reverse ? CQB_K.rev : 0;
      const w = C && C.bw && C.blade && C.blade[i] != null && !(cur.reverse && !(C.rev && C.rev[i])) ? C.bw[i] : 0;
      if (!w && !d0) return false;
      const rel = lerp(d0, w ? C.blade[i] : d0, w), h = J.hand[i], e = J.elbow[i];
      const ang = Math.atan2(h[1] - e[1], h[0] - e[0]) / D2R - 90 + rel + (cur.rot || 0);
      g.setAttribute("transform", `translate(${P(h)}) rotate(${n2(ang)}) scale(${n2(cur.scale || 1)})`);
      return true;
    };

    // ---- 1. HEADWEAR veil { color? (#f6f4ef), dust? (true → #b9b8b2 + a dirtier hem), length? ("long" to the knees | "short" to the
    // shoulder blades), opacity? (0.8) } — the bride's veil fixed at the back of the crown (under a top_bun): the head part = the
    // usual headwear path (side: a fold down the back of the head; front: two thin edges at the temples; back: over the back of the
    // head below the bun); the falling sheet = a hook-drawn layer in figure space (side: behind the head and back, flaring to a soft
    // scalloped hem; front: two thin edges outside the shoulders; back: the whole sheet over the back). Sways with motion ≥ 3 (st.sec).
    const VEIL = { color: "#f6f4ef", dust: "#b9b8b2", dustEdge: "#7f7c72" };
    HEADWEAR.veil = {
      fill: VEIL.color, opacity: 0.8, strokeW: 0.9,
      side: "M-3.6,-12.2 C-7.6,-11.6 -11.4,-8 -12.2,-2.6 C-12.8,1.6 -12.6,5.6 -11.6,9.4 L-8.4,9.4 C-9.6,5 -9.6,0.6 -8.6,-3 C-7.6,-6.6 -5.8,-9.6 -3.6,-12.2 Z",
      front: "M-9.4,-8.4 C-11.8,-5 -12.7,0 -12.5,6.4 L-10.8,6.6 C-11,1.2 -10.6,-3.6 -9.4,-8.4 Z M9.4,-8.4 C11.8,-5 12.7,0 12.5,6.4 L10.8,6.6 C11,1.2 10.6,-3.6 9.4,-8.4 Z",
      back: "M-4.2,-9.6 C-8.6,-8 -11.6,-3.6 -11.8,1.6 C-11.8,5.6 -11.2,8.8 -10.6,10.6 L10.6,10.6 C11.2,8.8 11.8,5.6 11.8,1.6 C11.6,-3.6 8.6,-8 4.2,-9.6 C2,-8.2 -2,-8.2 -4.2,-9.6 Z",
      init: (F, w, i) => {
        const col = w.color || (w.dust ? VEIL.dust : VEIL.color), op = w.opacity ?? 0.8;
        if (F.wear[i] && !w.color && w.dust) F.wear[i].setAttribute("fill", col);
        const g = el("g", {}, F.g);
        const sheet = el("path", { fill: col, "fill-opacity": op, stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, g);
        const folds = line(g, shadeOf(col, 0.84), 0.55, 0.75);
        const edge = w.dust ? line(g, VEIL.dustEdge, 1.1, 0.85) : null, smudge = w.dust ? line(g, "#9a978c", 0.8, 0.7) : null;
        let lastV = null;
        (F.hooks ||= []).push((view, J, st) => {
          if (view !== lastV) { lastV = view; const host = view === "back" ? F.armTop : F.halo || F.body; if (host && host.parentNode === F.g) F.g.insertBefore(g, host); }
          const u = J.up, p = [-u[1], u[0]], dn = mul(u, -1), long = w.length !== "short", sec = st && st.sec;
          const ks = sec ? clampV(0.3 * ((sec.s || 0) + 0.6 * (sec.b || 0)), -7, 7) : 0, kw = sec ? clampV(0.25 * (sec.w || 0), -5, 5) : 0;
          const hc = J.head.c, ha = J.head.ang * D2R, co = Math.cos(ha), si = Math.sin(ha), hq = (x, y) => [hc[0] + x * co - y * si, hc[1] + x * si + y * co];
          const km = lerpP(J.knee[0], J.knee[1], 0.5), hem = long ? lerpP(J.hip, km, 1.08) : lerpP(J.sh, J.hip, 0.32);
          let d = "", fd = "", ed = "", sd = "";
          if (view === "side") {
            const sw = (q, k) => add(q, mul(p, -ks * k));
            const inner = long ? [hq(-8.6, 9), add(J.neck, mul(p, -3)), sw(add(lerpP(J.sh, J.hip, 0.35), mul(p, -3.4)), 0.3), sw(add(J.hip, mul(p, -3.6)), 0.6), sw(add(hem, mul(p, -3.2)), 1)]
              : [hq(-8.6, 9), add(J.neck, mul(p, -3)), sw(add(hem, mul(p, -3.4)), 1)];
            const outer = long ? [sw(add(hem, mul(p, -12.6)), 1), sw(add(J.hip, mul(p, -10.4)), 0.6), sw(add(add(J.sh, mul(p, -8.2)), mul(u, 1)), 0.25), hq(-11.8, 8.4)]
              : [sw(add(hem, mul(p, -9.6)), 1), sw(add(add(J.sh, mul(p, -8)), mul(u, 1)), 0.4), hq(-11.8, 8.4)];
            const hIn = inner[inner.length - 1], hOut = outer[0], sc = scallopD(hIn, hOut, long ? 5 : 3, dn, 0.75);
            d = crD(inner) + sc + crD(outer, true).replace(/^ L[^C]*/, "") + " Z";
            if (long) fd = [0.36, 0.7].map((t) => crD([lerpP(inner[1], outer[2], t), lerpP(inner[3], outer[1], t), lerpP(hIn, hOut, t)])).join(" ");
            if (edge) { ed = `M${P(hIn)}` + sc; const m = lerpP(hIn, hOut, 0.3), m2 = lerpP(hIn, hOut, 0.72); sd = `M${P(add(m, mul(u, 2.4)))} l${n2(-u[0] * 1.6 + p[0] * 0.8)},${n2(-u[1] * 1.6 + p[1] * 0.8)} M${P(add(m2, mul(u, 3.2)))} l${n2(-u[0] * 1.4 - p[0] * 0.6)},${n2(-u[1] * 1.4 - p[1] * 0.6)}`; }
          } else if (view === "front") {
            for (const s of [-1, 1]) {
              const sw = (q, k) => add(q, mul(p, kw * k));
              const pts = long ? [hq(s * 10.6, 5), add(J.sh, mul(p, s * 9.2)), sw(add(J.hip, mul(p, s * 10.6)), 0.6), sw(add(hem, mul(p, s * 12)), 1)] : [hq(s * 10.6, 5), sw(add(J.sh, mul(p, s * 9.4)), 0.6), sw(add(hem, mul(p, s * 10)), 1)];
              const out = pts.map((q, k) => add(q, mul(p, s * (1.1 + (2.6 * k) / (pts.length - 1))))).reverse(); // a thin edge flaring to the hem
              d += crD(pts) + crD(out, true) + " Z ";
            }
          } else { // back: the whole sheet over the back
            const sw = (q, k) => add(q, mul(p, kw * k));
            const L0 = long ? [hq(-10.4, 9.4), add(J.sh, mul(p, -10.2)), sw(add(J.hip, mul(p, -11)), 0.6), sw(add(hem, mul(p, -12.6)), 1)] : [hq(-10.4, 9.4), sw(add(J.sh, mul(p, -10.4)), 0.6), sw(add(hem, mul(p, -10.8)), 1)];
            const R0 = L0.map((q) => add(q, mul(p, 2 * (((J.neck[0] - q[0]) * p[0] + (J.neck[1] - q[1]) * p[1]))))); // mirrored about the spine
            R0.forEach((q, k) => { if (k) R0[k] = add(q, mul(p, 2 * kw * (k / (R0.length - 1)))); });
            const hL = L0[L0.length - 1], hR = R0[R0.length - 1], sc = scallopD(hL, hR, long ? 7 : 5, dn, 0.75);
            d = crD(L0) + sc + crD(R0.slice().reverse(), true).replace(/^ L[^C]*/, "") + ` Q${P(hq(0, 11.8))} ${P(L0[0])} Z`;
            fd = [0.33, 0.67].map((t) => crD([lerpP(L0[1], R0[1], t), lerpP(L0[L0.length - 2], R0[R0.length - 2], t), lerpP(hL, hR, t)])).join(" ");
            if (edge) { ed = `M${P(hL)}` + sc; const m = lerpP(hL, hR, 0.25), m2 = lerpP(hL, hR, 0.7); sd = `M${P(add(m, mul(u, 2.6)))} l1.4,-1.8 M${P(add(m2, mul(u, 3)))} l-1.2,-1.6`; }
          }
          sheet.setAttribute("d", d); folds.setAttribute("d", fd);
          if (edge) { edge.setAttribute("d", ed); smudge.setAttribute("d", sd); }
        });
      },
    };
    // prop veil { color?, dust? } — the long white veil lying crumpled on the floor (a free prop: origin = the floor under its middle,
    // ≈ 48 units long, seen from a low angle: a flat sheet with soft folds and the scalloped hem toward the camera)
    PROPS.veil = (g, o) => {
      o = o || {}; const c = o.color || (o.dust ? VEIL.dust : VEIL.color);
      const top = "M-30,-0.4 C-31.4,-5.4 -27.4,-9.6 -22.4,-8.8 C-19.4,-11.6 -14,-10.2 -13,-6.6 C-9,-7.6 -4,-4.8 1,-5.4 C7,-6.2 12,-3.8 17,-4.6 C22,-5.2 27,-3.2 30.4,-1";
      let hem = ""; for (let k = 0; k < 12; k++) { const x0 = 30.4 - k * 5.03, x1 = x0 - 5.03; hem += ` Q${n2((x0 + x1) / 2)},${n2(2.4)} ${n2(x1)},${n2(-0.1)}`; }
      el("path", { d: `${top} L30.4,-0.1${hem} Z`, fill: c, "fill-opacity": 0.95, stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g);
      el("path", { d: "M-27,-2.6 C-25,-6.4 -21,-6.6 -18.6,-4 M-22.6,-7.4 C-20.6,-5.4 -17.4,-5.8 -15.4,-7.6 M-16,-2.2 C-12,-4 -8,-2.4 -5,-3.6 M2,-4 C5,-2.2 8,-3.4 11,-2 M14,-3.4 C18,-1.8 22,-3 26,-1.6", fill: "none", stroke: shadeOf(c, 0.8), "stroke-width": 0.6, "stroke-linecap": "round", opacity: 0.9 }, g);
      el("path", { d: "M-24,-5.4 C-22,-7.4 -19,-7.8 -17,-6.8 M4,-4.8 C8,-5.4 11,-4.6 13,-3.8", fill: "none", stroke: "#ffffff", "stroke-width": 0.6, "stroke-linecap": "round", opacity: o.dust ? 0.35 : 0.9 }, g);
      if (o.dust) el("path", { d: `M30.4,-0.1${hem}`, fill: "none", stroke: VEIL.dustEdge, "stroke-width": 1, opacity: 0.8 }, g);
    };

    // ---- 2. BODY side_towel { color? (#f4f4f0), hip? "left" (default) | "right" } — a kitchen towel tucked into the waist at the hip,
    // hanging flat to mid-thigh with a folded top edge; follows that hip / thigh (+ a small swing at motion ≥ 3). Side view: the left
    // hip = the FAR hip (drawn behind the body and the jacket: it shows below the hem), `hip: "right"` = the near hip (over); front view:
    // the figure's left = screen right (face 1); back view: screen left. Hidden while a hand holds the prop `towel_cloth`.
    BODY.side_towel = {
      make: (F, a, g) => {
        const back = el("g", {}); F.g.insertBefore(back, F.halo || F.body);
        const sc = el("g", {}, g), c = a.color || "#f4f4f0";
        return { g, back, sc, p: ink("", c, 0.8, sc), fold: ink("", shadeOf(c, 0.9), 0.6, sc), ln: line(sc, shadeOf(c, 0.78), 0.5, 0.9) };
      },
      draw: (o, J, a, st, F) => {
        const v = J.view, right = a.hip === "right", host = o.g; // drawn over the legs in every view (the signature item must read; owner look)
        if (o.sc.parentNode !== host) host.appendChild(o.sc);
        if (heldType(F, "towel_cloth")) { o.p.setAttribute("d", ""); o.fold.setAttribute("d", ""); o.ln.setAttribute("d", ""); return; }
        const u = J.up, pp = [-u[1], u[0]], sL = right ? -1 : 1;
        const li = v === "side" ? (right ? 1 : 0) : v === "front" ? (right ? 0 : 1) : right ? 1 : 0;
        const M = v === "front" ? add(add(J.hip, mul(pp, 5.6 * sL)), mul(u, 2.8)) : v === "back" ? add(add(J.hip, mul(pp, -5.6 * sL)), mul(u, 2.8)) : add(add(J.hip, mul(u, 2.8)), mul(pp, right ? 1.4 : -0.9));
        const th = nv(sub(J.knee[li], J.hip)), sw = st && st.sec ? clampV(0.35 * (v === "side" ? (st.sec.s || 0) + (st.sec.b || 0) : (st.sec.w || 0)), -12, 12) * D2R : 0;
        let dir = nv(add(mul(th, 0.5), mul(u, -0.5))); dir = [dir[0] * Math.cos(sw) - dir[1] * Math.sin(sw), dir[0] * Math.sin(sw) + dir[1] * Math.cos(sw)];
        const n = [-dir[1], dir[0]], w = v === "side" ? 2.8 : 2.6, len = 13;
        const Q = (x, y) => P(add(add(M, mul(n, x)), mul(dir, y)));
        o.p.setAttribute("d", `M${Q(-w, 0)} L${Q(w, 0)} L${Q(w + 0.35, len)} Q${Q(w * 0.3, len + 0.9)} ${Q(0, len + 0.2)} Q${Q(-w * 0.4, len - 0.5)} ${Q(-w - 0.25, len + 0.3)} Z`);
        o.fold.setAttribute("d", `M${Q(-w - 0.3, -1.1)} L${Q(w + 0.3, -1.1)} L${Q(w + 0.35, 1.5)} L${Q(-w - 0.35, 1.5)} Z`);
        o.ln.setAttribute("d", `M${Q(w * 0.25, 2.4)} L${Q(w * 0.38, len - 0.6)} M${Q(-w * 0.45, 2.6)} L${Q(-w * 0.6, len - 1.2)}`);
      },
    };
    // prop towel_cloth { color? (#f4f4f0) } — the same towel bunched in the fist (smothering a phone on a counter; a cloth round the
    // hand): a lumpy bundle round the hand with fold lines and a corner hanging below. Upright (screen-up) at the hand.
    PROPS.towel_cloth = (g, o) => {
      const c = (o && o.color) || "#f4f4f0";
      ink("M-1.6,1.6 L-2.2,8.6 C-1.2,9.4 0.6,9.2 1.4,8.4 L1.8,2 Z", c, 0.7, g);
      ink("M-4.2,-0.6 C-4.8,-3.4 -2.4,-5 -0.6,-4.2 C0.8,-5.6 3.6,-4.8 3.8,-2.4 C5.2,-1.2 4.6,1.8 2.6,2.4 C1.4,3.8 -1.6,3.8 -2.6,2.4 C-4.2,2.2 -4.8,0.8 -4.2,-0.6 Z", c, 0.8, g);
      el("path", { d: "M-2.6,-2.2 C-1.4,-1.2 -0.2,-1.6 0.6,-2.8 M0.8,0.6 C1.8,0 2.6,0.4 3,1.2 M-2.8,1 C-1.8,0.2 -0.8,0.8 -0.4,1.8 M-0.6,4.4 L-0.9,8.2", fill: "none", stroke: shadeOf(c, 0.78), "stroke-width": 0.5, "stroke-linecap": "round" }, g);
    };
    PROP_UPRIGHT.add("towel_cloth");

    // ---- 3. pruning shears. PROP pruning_shears { color? (#c8322b handles), open? (false | true = 18° | degrees) } — held in the fist,
    // blades forward (+y past the fist, like a knife: CQB blade poses aim them), red handles back in the hand, a steel pivot. Knife
    // family in the fight matrix (reach 7.4: a short stab); `snip_cut` = the cutting pose on a wire / strap.
    const SHEAR_TIP = 7.4;
    const shearsDraw = (R, o) => {
      const c = o.color || "#c8322b", op = o.open === true ? 18 : +o.open || 0, a = (op / 2) * D2R, rot = (q, s) => [q[0] * Math.cos(s * a) - (q[1] - 1) * Math.sin(s * a), q[0] * Math.sin(s * a) + (q[1] - 1) * Math.cos(s * a) + 1];
      const T = (pts, s) => pts.map((q) => P(rot(q, s)));
      // handles (behind the pivot, in the fist): two red grips
      for (const s of [-1, 1]) { const h = T([[0.25 * s, 1], [0.9 * s, -2.4], [1.25 * s, -6.2]], -s * 0.6); const d = `M${h[0]} L${h[1]} L${h[2]}`; el("path", { d, fill: "none", stroke: INK, "stroke-width": 2.5, "stroke-linecap": "round", "stroke-linejoin": "round" }, R); el("path", { d, fill: "none", stroke: c, "stroke-width": 1.5, "stroke-linecap": "round", "stroke-linejoin": "round" }, R); }
      const b1 = T([[-0.6, 0.8], [1.2, 2.2], [1.5, 4.8], [0.3, SHEAR_TIP], [-0.3, 4.6], [-0.9, 2]], 1), b2 = T([[0.6, 0.8], [-1.1, 2.4], [-1.3, 4.6], [-0.4, 6.6], [0.2, 4.4], [0.7, 2]], -1);
      ink(`M${b2[0]} C${b2[1]} ${b2[2]} ${b2[3]} C${b2[4]} ${b2[5]} ${b2[0]} Z`, "#9aa1a7", 0.6, R);
      ink(`M${b1[0]} C${b1[1]} ${b1[2]} ${b1[3]} C${b1[4]} ${b1[5]} ${b1[0]} Z`, "#d3d8dc", 0.6, R);
      el("circle", { cx: 0, cy: 1, r: 0.75, fill: "#5a6066", stroke: INK, "stroke-width": 0.4 }, R);
    };
    PROPS.pruning_shears = (g, o) => { o = o || {}; const R = el("g", {}, g); shearsDraw(R, o); if (o.lying) R.setAttribute("transform", "translate(0,-1) rotate(-90)"); g.__place = cqbPlace(g, o); };
    // BODY shears_belt { color? (#c8322b handles), side? "right" (default) | "left" } — the shears hooked on the belt at the hip,
    // blades DOWN along the thigh, handles up. Side view: on the hip (the right = near side: over; left = far: behind the body); front:
    // the figure's right = screen left (face 1); back: screen right. Hidden while a hand holds pruning_shears.
    BODY.shears_belt = {
      make: (F, a, g) => { const back = el("g", {}); F.g.insertBefore(back, F.halo || F.body); const k = el("g", {}, g); shearsDraw(k, { color: a.color }); return { g, back, k }; },
      draw: (o, J, a, st, F) => {
        const v = J.view, left = a.side === "left", far = v === "side" && left, host = far ? o.back : o.g;
        if (o.k.parentNode !== host) host.appendChild(o.k);
        if (heldType(F, "pruning_shears")) { o.k.setAttribute("opacity", 0); return; }
        o.k.setAttribute("opacity", 1);
        const u = J.up, pp = [-u[1], u[0]], sR = left ? -1 : 1;
        const M = v === "front" ? add(add(J.hip, mul(pp, -6.2 * sR)), mul(u, 2.6)) : v === "back" ? add(add(J.hip, mul(pp, 6.2 * sR)), mul(u, 2.6)) : add(add(J.hip, mul(u, 2.6)), mul(pp, left ? 0.6 : 1.8));
        const ang = Math.atan2(-u[1], -u[0]) / D2R - 90 + (v === "side" ? 8 : v === "front" ? -6 * sR : 6 * sR); // blades down (+y = −up)
        o.k.setAttribute("transform", `translate(${P(add(M, mul(u, -0.6)))}) rotate(${n2(ang)}) scale(0.95)`);
      },
    };
    // pose snip_cut (side): the shears (hand 1) up at chest height snipping a wire / strap the other hand (0) holds taut just beyond
    POSE.snip_cut = () => ({ lean: 6, ht: 8, legs: [{ a: 8, k: 4 }, { a: -6, k: 2 }], arms: [{ ik: [22, -70], elbow: "down" }, { ik: [17, -66], elbow: "down" }] });

    // ---- 4. HEADWEAR skullcap { color? (#17181b) } — a close-fitting kitchen skullcap: a plain dome down to just above the ears (no
    // cuff, no seams — unlike the beanie's turned-up band); from behind it covers the whole back of the head.
    HEADWEAR.skullcap = {
      fill: "#17181b",
      side: "M-10.9,1 C-11.7,-9.6 -4.6,-12.7 0.6,-12.5 C6.2,-12.3 11,-9 10.8,-3.6 C7,-5 3,-5.4 -1,-4.6 C-4.6,-3.8 -7.6,-1.6 -10.9,1 Z",
      front: "M-10.9,-1.8 C-11.3,-10.7 -5.2,-12.7 0,-12.7 C5.2,-12.7 11.3,-10.7 10.9,-1.8 C7,-3.6 3.6,-4.2 0,-4.2 C-3.6,-4.2 -7,-3.6 -10.9,-1.8 Z",
      back: "M-10.9,0 C-11.6,-10.5 -5.2,-12.7 0,-12.7 C5.2,-12.7 11.6,-10.5 10.9,0 A10.9,10.9 0 0,1 -10.9,0 Z", // from behind it covers the whole back of the head (any white left under a cap edge reads as a grin)
    };

    // ---- 5. PROP cake_knife { color? (#d9dde2 blade), ribbon? (#ffffff), reverse?, lying? } — the long silver wedding-cake knife: a
    // slim blade with a rounded tip, its point 20.2 past the fist (1.6 × the combat knife), a white handle, a small white ribbon bow
    // at the bolster with two short tails that flutter. A KNIFE everywhere (matrix WEAPON.cake_knife: family knife, len 20.2): CQB
    // blade poses, strike `pose: "auto"`, fight-gen hit / thrust / slash / stab_down; any bar chop pose carries it along the forearm.
    const CK = { tip: 20.2 };
    PROPS.cake_knife = (g, o) => {
      o = o || {}; const R = el("g", {}, g), c = o.color || "#d9dde2", rb = o.ribbon || "#ffffff";
      ink("M-1.15,-7.4 C-1.15,-8.2 1.15,-8.2 1.15,-7.4 L1.15,0.8 L-1.15,0.8 Z", "#f4f2ec", 0.7, R);
      el("path", { d: "M-0.4,-6.8 L-0.4,0", stroke: "#d8d4c8", "stroke-width": 0.4, "stroke-linecap": "round" }, R);
      ink(`M-1.2,1.6 L1.35,1.6 L1.5,${CK.tip - 2.6} C1.5,${CK.tip - 0.8} 0.8,${CK.tip} 0.05,${CK.tip} C-0.75,${CK.tip} -1.2,${CK.tip - 0.9} -1.2,${CK.tip - 2} Z`, c, 0.75, R);
      el("path", { d: `M0.75,2.4 L0.85,${CK.tip - 2.4}`, stroke: "#ffffff", "stroke-width": 0.6, "stroke-linecap": "round", opacity: 0.95 }, R);
      el("path", { d: `M-0.55,2.4 L-0.5,${CK.tip - 3}`, stroke: "#9aa1a7", "stroke-width": 0.35, "stroke-linecap": "round", opacity: 0.8 }, R);
      ink("M-1.45,0.5 L1.45,0.5 L1.45,1.8 L-1.45,1.8 Z", "#c3c8cc", 0.5, R);
      // the ribbon: two tails (flutter about the knot) + two bow loops + the knot
      const tails = el("g", {}, R);
      const t1 = ink("M-0.1,1.3 C-1.4,0 -1,-2 -2.4,-3.6 L-1.4,-3.9 C-0.4,-2.2 -0.4,-0.4 0.4,1.1 Z", rb, 0.45, tails);
      const t2 = ink("M0.2,1.3 C1.6,0.2 1.4,-1.8 2.8,-3.2 L1.9,-3.7 C0.8,-2 0.6,-0.4 -0.2,1.1 Z", rb, 0.45, tails);
      ink("M0,1.1 C-2.6,-0.6 -3.9,1.8 -2.5,2.6 C-1.5,3.1 -0.6,2 0,1.1 Z", rb, 0.45, R);
      ink("M0,1.1 C2.6,-0.6 3.9,1.8 2.5,2.6 C1.5,3.1 0.6,2 0,1.1 Z", rb, 0.45, R);
      el("circle", { cx: 0, cy: 1.15, r: 0.55, fill: rb, stroke: INK, "stroke-width": 0.4 }, R);
      if (o.lying) R.setAttribute("transform", `translate(0,-1.5) rotate(-90) translate(0,${-CK.tip / 2 + 3})`);
      g.__place = cqbPlace(g, o);
      g.__tick = (t) => { const a = 9 * Math.sin(t * 11.3), b = 11 * Math.sin(t * 9.1 + 1.3); t1.setAttribute("transform", `rotate(${n2(a)},0,1.2)`); t2.setAttribute("transform", `rotate(${n2(b)},0,1.2)`); };
    };
    if (H2_MATRIX && H2_MATRIX.WEAPON) { H2_MATRIX.WEAPON.cake_knife = { fam: "knife", len: CK.tip }; H2_MATRIX.WEAPON.pruning_shears = { fam: "knife", len: SHEAR_TIP }; }

    // ---- 6. PROP cake `tiers: n` (+ stand? (true), color? (#fbfaf6), trim? (#e9e2d0), knocked?: true) — the tiered wedding cake on a
    // tall silver stand (a free prop: origin = the floor under the stand; 7 tiers + stand ≈ 1.1 × a figure's height at scale = the
    // figures' s): white drums getting smaller, a cream piping line round each tier's base, two or three sugar flowers on top.
    // `knocked: true` = toppled on its side, the stand lying, the tiers spilled along the floor (some broken open). Without `tiers`
    // the old celebration cake is drawn unchanged.
    const cake0 = PROPS.cake;
    const tierCake = (g, o) => {
      const n = Math.max(1, Math.min(9, Math.round(+o.tiers || 7))), ice = o.color || "#fbfaf6", trim = o.trim || "#e9e2d0", side = shadeOf(ice, 0.93), stand = o.stand !== false;
      const H = 10.5, R0 = 17, dR = n > 1 ? (R0 - 5) / (n - 1) : 0, SIL = "#cfd5da";
      const drum = (G, r, yb, broken) => { // a standing drum: side face + top ellipse + piping beads
        const ry = r * 0.22, yt = yb - H;
        ink(`M${n2(-r)},${n2(yt)} L${n2(-r)},${n2(yb)} A${n2(r)},${n2(ry)} 0 0,0 ${n2(r)},${n2(yb)} L${n2(r)},${n2(yt)} Z`, ice, 0.7, G);
        el("path", { d: `M${n2(r * 0.55)},${n2(yt + ry * 0.8)} L${n2(r * 0.55)},${n2(yb + ry * 0.8)}`, stroke: side, "stroke-width": n2(r * 0.42), opacity: 0.8 }, G);
        ink(ell(0, yt, r, ry), "#ffffff", 0.6, G);
        let bd = ""; const nb = Math.max(5, Math.round(r * 0.75)); for (let k = 0; k <= nb; k++) { const x = -r + (2 * r * k) / nb, y = yb + ry * Math.sqrt(Math.max(0, 1 - (x / r) ** 2)); bd += ell(x, y - 0.3, 0.75, 0.6); }
        el("path", { d: bd, fill: trim, stroke: INK, "stroke-width": 0.25 }, G);
        if (broken) { ink(`M${n2(r * 0.1)},${n2(yt + 0.6)} L${n2(r * 0.5)},${n2(yt + 3)} L${n2(r * 0.25)},${n2(yt + 5.6)} L${n2(r * 0.7)},${n2(yb - 1)} L${n2(r)},${n2(yb - 2)} L${n2(r)},${n2(yt)} Z`, "#e6be74", 0.45, G); el("path", { d: `M${n2(r * 0.55)},${n2(yt + 2.4)} L${n2(r * 0.85)},${n2(yt + 2.6)}`, stroke: "#fbf1dc", "stroke-width": 0.8 }, G); }
      };
      const flowers = (G, y) => { [[-2, y - 0.6, "#f7f0dc"], [1.8, y - 0.8, "#f2c4cc"], [0, y - 2.4, "#f7f0dc"]].forEach(([x, yy, f]) => { el("path", { d: ell(x, yy, 1.6, 1.4), fill: f, stroke: INK, "stroke-width": 0.4 }, G); el("circle", { cx: x, cy: yy, r: 0.45, fill: shadeOf(f, 0.85) }, G); }); };
      const standD = (G) => {
        ink(ell(0, -0.6, 9, 2.2), SIL, 0.7, G);
        ink("M-1.5,-1.5 L-1.2,-29.4 L1.2,-29.4 L1.5,-1.5 Z", SIL, 0.6, G);
        ink(ell(0, -10, 2.4, 1), SIL, 0.5, G); ink(ell(0, -20, 2.4, 1), SIL, 0.5, G);
        ink(ell(0, -30.4, 19.5, 3.8), SIL, 0.7, G);
        el("path", { d: "M-16,-31.2 C-8,-33 8,-33 16,-31.2", fill: "none", stroke: "#f2f5f7", "stroke-width": 0.6, opacity: 0.9 }, G);
      };
      if (!o.knocked) {
        let yb = stand ? -31 : 0;
        if (stand) standD(g);
        for (let k = 0; k < n; k++) { drum(g, R0 - k * dR, yb, false); yb -= H; }
        flowers(g, yb - (R0 - (n - 1) * dR) * 0.1);
        return;
      }
      // knocked over: the stand on its side, the bottom tiers still together where it dropped them, the upper ones rolled and broke
      // apart along the floor (one stands upright, one upside-down), a smear of icing + crumbs
      if (stand) { const S = el("g", { transform: "translate(-34,-2.2) rotate(84)" }, g); standD(S); }
      el("path", { d: "M-16,0.6 C-8,-1.4 6,-1.8 20,-1 C30,-0.6 44,-1.6 58,-0.4 C64,0 70,0.4 74,0.8 L-16,1.2 Z", fill: ice, stroke: INK, "stroke-width": 0.4, opacity: 0.92 }, g);
      const rr = rng(hash("cake_knocked" + n));
      let x = -14;
      for (let k = 0; k < n; k++) {
        const r = (R0 - k * dR) * 0.95, broken = k === 3 || k === 5;
        let th, X, Yc;
        if (k < 3) { th = -90 + (rr() - 0.5) * 8; X = x + H / 2; Yc = -r; x += H + 0.4; }
        else if (k === 4) { x += 4 + rr() * 5; th = (rr() - 0.5) * 10; X = x + r; Yc = -H / 2; x += 2 * r; }
        else if (k === n - 1) { x += 5 + rr() * 6; th = 180; X = x + r; Yc = -H / 2; x += 2 * r; }
        else { x += 4 + rr() * 7; th = -90 + (rr() - 0.5) * 40; X = x + H / 2; Yc = -r * 0.9; x += H; }
        const G = el("g", { transform: `translate(${n2(X)},${n2(Yc)}) rotate(${n2(th)})` }, g);
        drum(G, r, H / 2, broken);
      }
      let cd = ""; for (let k = 0; k < 18; k++) cd += ell(-10 + rr() * 84, -0.3 - rr() * 1.4, 0.5 + rr() * 0.6, 0.35 + rr() * 0.3);
      el("path", { d: cd, fill: "#e6be74", stroke: INK, "stroke-width": 0.2 }, g);
      let wd = ""; for (let k = 0; k < 7; k++) wd += ell(-6 + rr() * 76, -0.6 - rr() * 1.6, 1 + rr() * 1.4, 0.5 + rr() * 0.4);
      el("path", { d: wd, fill: ice, stroke: INK, "stroke-width": 0.3 }, g);
      flowers(g, 0.2);
    };
    PROPS.cake = (g, o) => (o && o.tiers ? tierCake(g, o) : cake0(g, o));

    // ---- 7. florist's wire. PROP wire_spool { color? (#3f8f3a) } — a small spool of thin green wire held in the fingers (just past
    // the fist, screen-up), a short loose end curling off it. BODY bandage_hand `twist: true` (+ twistColor? #3f8f3a): a neat green
    // wire twist tied off on the back of the bandaged hand (a tiny 3-turn spiral + a short tail; reads at a 2× push-in). The cut palm
    // before it is wrapped = the existing `palm_cut { hand, fresh: true, color? }` (a thin red line across the palm).
    PROPS.wire_spool = (g, o) => {
      const c = (o && o.color) || "#3f8f3a", R = el("g", {}, g);
      ink("M-2.2,-2.4 L2.2,-2.4 L2.2,2.4 L-2.2,2.4 Z", "#d8c49a", 0.55, R);
      ink("M-1.8,-1.9 L1.8,-1.9 L1.8,1.9 L-1.8,1.9 Z", c, 0.45, R);
      el("path", { d: "M-1.8,-1.1 L1.8,-0.7 M-1.8,-0.1 L1.8,0.3 M-1.8,0.9 L1.8,1.3", stroke: shadeOf(c, 1.35), "stroke-width": 0.35, "stroke-linecap": "round" }, R);
      ink("M-2.7,-2.9 L2.7,-2.9 L2.7,-2.1 L-2.7,-2.1 Z M-2.7,2.1 L2.7,2.1 L2.7,2.9 L-2.7,2.9 Z", "#b89c66", 0.45, R);
      el("path", { d: "M1.8,0.6 C3.6,0.8 4.4,2.4 3.6,3.6 C3,4.6 4.2,5.6 5.4,5", fill: "none", stroke: INK, "stroke-width": 0.85, "stroke-linecap": "round" }, R);
      el("path", { d: "M1.8,0.6 C3.6,0.8 4.4,2.4 3.6,3.6 C3,4.6 4.2,5.6 5.4,5", fill: "none", stroke: c, "stroke-width": 0.45, "stroke-linecap": "round" }, R);
      g.__place = (J, st, pr) => { const cur = pr || o || {}, i = cur.hand ?? 1, h = J.hand[i], e = J.elbow[i], q = add(h, mul(nv(sub(h, e)), 2.4)); g.setAttribute("transform", `translate(${P(q)}) rotate(${n2(cur.rot || 0)}) scale(${n2(cur.scale || 1)})`); return true; };
    };
    const bh1 = BODY.bandage_hand;
    BODY.bandage_hand = {
      ...bh1,
      make: (F, a, g) => { const o = bh1.make(F, a, g); if (a.twist) { const c = a.twistColor || "#3f8f3a"; o.tw = { ink: line(g, shadeOf(c, 0.72), 0.46), c: line(g, c, 0.22) }; } return o; },
      draw: (o, J, a, st, F) => {
        bh1.draw(o, J, a, st, F);
        if (!o.tw) return;
        const i = a.hand ?? 1, h = J.hand[i], e = J.elbow[i], d = nv(sub(h, e)), n = [-d[1], d[0]], up = n[1] < 0 ? n : mul(n, -1); // the back of the hand = the side facing up
        const c = add(add(h, mul(up, 1.5)), mul(d, -0.3));
        let s = ""; for (let k = 0; k <= 30; k++) { const t = k / 30, a2 = t * 3 * 2 * Math.PI, r = 0.25 + 1.95 * t, q = add(c, add(mul(d, Math.cos(a2) * r), mul(up, Math.sin(a2) * r * 0.8))); s += (k ? " L" : "M") + P(q); }
        const tEnd = add(c, mul(d, 1.9)); s += ` L${P(add(add(tEnd, mul(d, 1.6)), mul(up, 1.4)))}`;
        o.tw.ink.setAttribute("d", s); o.tw.c.setAttribute("d", s);
      },
    };

    // ---- 8. walking_stick `kind: "broom"` (color? #d8c08e pole, rag? #b5ad9e) — a broom handle used as a crutch: a plain pale wooden
    // pole from the floor up under the armpit, a rag wrapped round its top as a pad; the hand grips it on the way. Drawn in figure
    // space (armpit → through the hand → the floor under it), so it leans with every arm position; carried in the hand on the hurt side.
    // Cycle crutch_limp (+ pose crutch_stand): the limp with the RIGHT leg (1) hurt and the broom in hand 1 planting with that foot.
    const stick0 = PROPS.walking_stick;
    PROPS.walking_stick = (g, o) => {
      if (!(o && o.kind === "broom")) return stick0(g, o);
      const c = o.color || "#d8c08e", rag = o.rag || "#b5ad9e";
      const pi = el("path", { fill: "none", stroke: INK, "stroke-width": 3, "stroke-linecap": "round" }, g), pc = el("path", { fill: "none", stroke: c, "stroke-width": 1.6, "stroke-linecap": "round" }, g);
      const pad = ink("", rag, 0.7, g), wl = line(g, shadeOf(rag, 0.72), 0.45), tip = ink("", "#5a4a36", 0.5, g);
      g.__place = (J, st, pr) => {
        const cur = pr || o, i = cur.hand ?? 1, H = J.hand[i], sh = J.sh, dx = H[0] - sh[0];
        const gy = Math.max(J.foot[0][1], J.foot[1][1]);
        let T = [sh[0] + (J.view === "side" ? 1 : Math.sign(dx || (i ? 1 : -1)) * Math.min(4.5, Math.abs(dx) + 2)), sh[1] + 4], B;
        if (H[1] - T[1] > 6) { const k = (gy - T[1]) / (H[1] - T[1]); B = [T[0] + (H[0] - T[0]) * k, gy]; }
        else { T = [H[0], H[1] - 24]; B = [H[0], gy > H[1] + 4 ? gy : H[1] + 45]; } // the arm up: the pole hangs from the fist
        const d = nv(sub(B, T)), nn = [-d[1], d[0]], top = add(T, mul(d, -1.2));
        g.setAttribute("transform", "");
        const pd = `M${P(top)} L${P(B)}`; pi.setAttribute("d", pd); pc.setAttribute("d", pd);
        const Q = (x, y) => P(add(add(top, mul(nn, x)), mul(d, y)));
        pad.setAttribute("d", `M${Q(-2.4, -0.6)} C${Q(-1, -1.6)} ${Q(1, -1.6)} ${Q(2.4, -0.6)} L${Q(2.2, 5.4)} C${Q(1, 6.2)} ${Q(-1, 6.2)} ${Q(-2.2, 5.4)} Z`);
        wl.setAttribute("d", `M${Q(-2.2, 1.2)} L${Q(2.2, 2.4)} M${Q(-2.2, 3.2)} L${Q(2.2, 4.4)} M${Q(1.8, 5.6)} L${Q(3, 7.6)}`);
        const b0 = add(B, mul(d, -1.4)); tip.setAttribute("d", `M${P(add(b0, mul(nn, -1)))} L${P(add(b0, mul(nn, 1)))} L${P(add(B, mul(nn, 1)))} L${P(add(B, mul(nn, -1)))} Z`);
        return true;
      };
    };
    // the hurt leg = leg 1 (the figure's right), the broom in hand 1 (prop): it swings forward WITH the hurt foot and plants beside it
    // (the hand target follows that foot so the pole's foot lands ≈ 4 ahead of it); the free arm 0 swings opposite.
    CYCLE.crutch_limp = (ph, o) => {
      const w = CYCLE.limp(ph, o), th = ph * 2 * Math.PI, a1 = w.legs[0].a, fx = (L.thigh + L.shin) * Math.sin(a1 * D2R);
      const hx = 1 + (fx + 4 - 1) / 2.85;
      return { ...w, lean: 6, legs: [w.legs[1], w.legs[0]], arms: [{ a: -12 * Math.sin(th) + 4, e: 16 }, { ik: [clampV(hx, -2, 6.5), -45 + 0.8 * Math.sin(th)], elbow: "down" }] };
    };
    POSE.crutch_stand = () => ({ lean: 4, sway: -2, legs: [{ a: 3, k: 2 }, { a: 6, k: 22 }], arms: [{ a: 6, e: 10 }, { ik: [4, -45], elbow: "down" }] });

    // ---- 9. BODY ankle_wrap { leg? (1 = the right), color? (#e9e4d6 florist's tape) } — tape wound round the ankle and over the foot
    // (not the shin): a pale band from just above the ankle down over the foot to the toes' root, three wrap lines.
    BODY.ankle_wrap = {
      over: true,
      make: (F, a, g) => ({ ink: line(g, INK, 4.8), col: line(g, a.color || "#e9e4d6", 3.4), w: line(g, shadeOf(a.color || "#e9e4d6", 0.7), 0.5, 0.95) }),
      draw: (o, J, a) => {
        const i = a.leg ?? 1, k = J.knee[i], f = J.foot[i], t = J.toe[i], p0 = lerpP(k, f, 0.8), p2 = lerpP(f, t, 0.62);
        const d = `M${P(p0)} L${P(f)} L${P(p2)}`; o.ink.setAttribute("d", d); o.col.setAttribute("d", d);
        const sd = nv(sub(f, k)), sn = [-sd[1], sd[0]], fd = nv(sub(t, f)), fn = [-fd[1], fd[0]];
        const q1 = lerpP(k, f, 0.88), q2 = lerpP(f, t, 0.3);
        o.w.setAttribute("d", `M${P(add(q1, mul(sn, -1.5)))} L${P(add(add(q1, mul(sn, 1.5)), mul(sd, 0.9)))} M${P(add(add(f, mul(sn, -1.5)), mul(sd, -1)))} L${P(add(f, mul(fn, 1.4)))} M${P(add(q2, mul(fn, -1.4)))} L${P(add(add(q2, mul(fn, 1.4)), mul(fd, 0.8)))}`);
      },
    };

    // ---- 10. BODY forearm_marks { kind: "scars" (default) | "burn", arms? ([0, 1] for scars, [1] for a burn), color? } — skin marks
    // on the stick forearm (over everything, every view): `scars` = pale criss-cross oven-burn lines from the wrist to the elbow
    // (#efd2bf), readable at a 2× push-in; `burn` = one fresh red-pink patch along the forearm (#e0707a, a paler centre).
    BODY.forearm_marks = {
      over: true,
      make: (F, a, g) => ({ s: [0, 1].map(() => ({ a: line(g, a.kind === "burn" ? a.color || "#e0707a" : INK, a.kind === "burn" ? 3.4 : 1.2), b: line(g, a.kind === "burn" ? "#f3a3a8" : a.color || "#efd2bf", a.kind === "burn" ? 1.1 : 0.62) })) }),
      draw: (o, J, a) => {
        const arms = Array.isArray(a.arms) ? a.arms : a.arms != null ? [a.arms] : a.kind === "burn" ? [1] : [0, 1];
        [0, 1].forEach((i) => {
          const S = o.s[i];
          if (!arms.includes(i)) { S.a.setAttribute("d", ""); S.b.setAttribute("d", ""); return; }
          const e = J.elbow[i], h = J.hand[i], d = nv(sub(h, e)), n = [-d[1], d[0]], at = (t, w) => add(lerpP(e, h, t), mul(n, w));
          if (a.kind === "burn") { const dd = `M${P(at(0.38, 0))} L${P(at(0.62, 0))}`; S.a.setAttribute("d", dd); S.b.setAttribute("d", `M${P(at(0.43, 0))} L${P(at(0.57, 0))}`); return; }
          let dd = ""; [0.22, 0.36, 0.5, 0.64, 0.78].forEach((t, k) => { const s = k % 2 ? 1 : -1; dd += ` M${P(at(t - 0.06, -1.7 * s))} L${P(at(t + 0.06, 1.7 * s))}`; });
          dd += ` M${P(at(0.3, 1.5))} L${P(at(0.44, -1.5))}`;
          S.a.setAttribute("d", dd); S.b.setAttribute("d", dd);
        });
      },
    };

    // ---- 11. PROP party_speaker { color? (#1a1b1e), ring? (#6fd0ff), playing?: true | [[t0, t1], …], floor?: true } — the round black
    // battery party speaker: a drum on its side, a big round grille on its face, a carry strap on top. In the hand it hangs by the
    // strap (origin = the strap's top; swings at motion ≥ 3); `floor: true` = a free prop standing on the floor (origin = under it).
    // `playing` = the grille ring pulses softly and small note marks rise and fade (no text). Sound: a `ringwaves` object on it.
    PROPS.party_speaker = (g, o) => {
      o = o || {}; const c = o.color || "#1a1b1e", rc = o.ring || "#6fd0ff", R = el("g", {}, g);
      const cy = 12.8, r = 8.2;
      el("path", { d: "M-3.6,4.6 C-3.6,-0.6 3.6,-0.6 3.6,4.6", fill: "none", stroke: INK, "stroke-width": 1.9, "stroke-linecap": "round" }, R);
      el("path", { d: "M-3.6,4.6 C-3.6,-0.6 3.6,-0.6 3.6,4.6", fill: "none", stroke: "#3b3e43", "stroke-width": 0.9, "stroke-linecap": "round" }, R);
      ink(`M${-r + 2},${cy - r + 0.6} L${r + 3.6},${cy - r + 0.6} A${r * 0.42},${r - 0.6} 0 0,1 ${r + 3.6},${cy + r - 0.6} L${-r + 2},${cy + r - 0.6} Z`, shadeOf(c, 1.25), 0.8, R);
      ink(ell(-1.2, cy, r, r), c, 0.9, R);
      const ring = el("path", { d: ell(-1.2, cy, r - 1.3, r - 1.3), fill: "none", stroke: rc, "stroke-width": 0.9, opacity: 0.35 }, R);
      el("path", { d: ell(-1.2, cy, r - 2.4, r - 2.4), fill: "#26282c", stroke: INK, "stroke-width": 0.4 }, R);
      let dots = ""; for (let yy = -4; yy <= 4; yy += 1.6) for (let xx = -4; xx <= 4; xx += 1.6) if (xx * xx + yy * yy < 22) dots += ell(-1.2 + xx, cy + yy, 0.32, 0.32);
      el("path", { d: dots, fill: "#4a4d53" }, R);
      el("path", { d: ell(-1.2, cy, 1.5, 1.5), fill: "#34373c", stroke: INK, "stroke-width": 0.35 }, R);
      el("path", { d: `M${r + 1.4},${cy - 4} L${r + 1.4},${cy + 4}`, stroke: "#55595f", "stroke-width": 0.5, "stroke-linecap": "round" }, R);
      if (o.floor) R.setAttribute("transform", `translate(0,${-(cy + r)})`);
      const notes = [0, 1, 2].map(() => { const q = el("g", { opacity: 0 }, g); el("path", { d: "M0,0 L0,-3.6 L2,-3 L2,-2.2 L0.5,-2.7", fill: "none", stroke: INK, "stroke-width": 0.55, "stroke-linejoin": "round", "stroke-linecap": "round" }, q); el("path", { d: ell(-0.75, 0.1, 0.9, 0.7), fill: INK }, q); return q; });
      const on = (t) => o.playing === true || (Array.isArray(o.playing) && o.playing.some((w) => t >= w[0] && t < w[1]));
      g.__tick = (t) => {
        const p = on(t), y0 = o.floor ? -(cy + r) : 0;
        ring.setAttribute("opacity", p ? n2(0.45 + 0.5 * (0.5 + 0.5 * Math.sin(t * 2 * Math.PI * 2))) : 0.35);
        ring.setAttribute("stroke-width", p ? n2(0.9 + 0.5 * (0.5 + 0.5 * Math.sin(t * 2 * Math.PI * 2))) : 0.9);
        notes.forEach((q, k) => { if (!p) { q.setAttribute("opacity", 0); return; } const ph = (t * 0.7 + k / 3) % 1; q.setAttribute("opacity", n2(Math.sin(ph * Math.PI) * 0.9)); q.setAttribute("transform", `translate(${n2(-6 + k * 5 + 2 * Math.sin(ph * 6 + k))},${n2(y0 + cy - r - 1 - ph * 12)})`); });
      };
      g.__tickFree = true;
    };
    PROP_UPRIGHT.add("party_speaker"); PROP_HANG.add("party_speaker");

    // ---- 12. PROP phone `case: "<colour>" | "clear"` (+ `color`: the phone body, default #1d2226) — a case round the phone: a slightly
    // larger rounded slab in the case colour behind it (navy, …), `clear` = a pale translucent rim. Without them the phone is unchanged.
    const phone0 = PROPS.phone;
    PROPS.phone = (g, o) => {
      if (!(o && (o.case || o.color))) return phone0(g, o);
      if (o.case) el("rect", { x: -2.5, y: -7.1, width: 6, height: 9.8, rx: 1.5, fill: o.case === "clear" ? "#e8f2f6" : o.case, "fill-opacity": o.case === "clear" ? 0.55 : 1, stroke: INK, "stroke-width": 0.8 }, g);
      const G = el("g", {}, g); phone0(G, o);
      if (o.color) { const b = G.firstChild; if (b) { b.setAttribute("fill", o.color); if (o.case) b.setAttribute("stroke-width", 0.5); } }
      else if (o.case && G.firstChild) G.firstChild.setAttribute("stroke-width", 0.5);
    };

    // ---- 13. PROP beef_strips { n? (5), color? (#5a2a1e) } — a hank of dark salted beef strips tied on a string: the loop + knot at the
    // origin (the fist, or a hook: a free prop hangs from its origin too), the strips hanging below in different lengths. Swings.
    // PROP canvas_bag { color? (#c9b48a) } — a plain canvas holdall (the bag of cured beef): two handles up to the fist, a soft flat
    // body, a fold line and a seam (no print). `sack` stays the burlap sack (weave + a faded red band).
    PROPS.beef_strips = (g, o) => {
      o = o || {}; const n = Math.max(2, Math.min(9, Math.round(o.n ?? 5))), c = o.color || "#5a2a1e", rr = rng(hash("beef" + n));
      el("path", { d: "M-1.2,-0.4 C-1.6,-2.6 1.6,-2.6 1.2,-0.4", fill: "none", stroke: "#d8c9a4", "stroke-width": 0.7 }, g);
      for (let k = 0; k < n; k++) {
        const x0 = (k - (n - 1) / 2) * 0.9, x1 = (k - (n - 1) / 2) * 2.1, len = 9 + rr() * 5, w = 1.25;
        ink(`M${n2(x0 - w / 2)},1 C${n2(x0 - w)},${n2(len * 0.4)} ${n2(x1 - w)},${n2(len * 0.7)} ${n2(x1 - w / 2)},${n2(len)} L${n2(x1 + w / 2)},${n2(len + 0.4)} C${n2(x1 + w * 0.6)},${n2(len * 0.7)} ${n2(x0 + w)},${n2(len * 0.4)} ${n2(x0 + w / 2)},1 Z`, shadeOf(c, 0.85 + rr() * 0.35), 0.5, g);
      }
      ink("M-2,0 L2,0 L1.6,1.6 L-1.6,1.6 Z", "#d8c9a4", 0.5, g);
    };
    PROPS.canvas_bag = (g, o) => {
      const c = (o && o.color) || "#c9b48a";
      el("path", { d: "M-4.4,3.4 C-4.4,-1.6 -1,-1.8 -0.6,0 M4.4,3.4 C4.4,-1.6 1,-1.8 0.6,0", fill: "none", stroke: INK, "stroke-width": 1.5, "stroke-linecap": "round" }, g);
      el("path", { d: "M-4.4,3.4 C-4.4,-1.6 -1,-1.8 -0.6,0 M4.4,3.4 C4.4,-1.6 1,-1.8 0.6,0", fill: "none", stroke: shadeOf(c, 0.8), "stroke-width": 0.7, "stroke-linecap": "round" }, g);
      ink("M-7.6,3 L7.6,3 L8.4,13.6 C8.4,15 6.8,15.6 0,15.6 C-6.8,15.6 -8.4,15 -8.4,13.6 Z", c, 0.85, g);
      el("path", { d: "M-7.2,5.4 L7.2,5.4", stroke: shadeOf(c, 0.82), "stroke-width": 0.6 }, g);
      el("path", { d: "M-2.4,7.4 C-3,10 -2.6,12.4 -1.6,14.6 M3.6,7.2 C4.4,9.6 4.4,12 3.8,14.4", fill: "none", stroke: shadeOf(c, 0.78), "stroke-width": 0.5, "stroke-linecap": "round" }, g);
    };
    for (const k of ["beef_strips", "canvas_bag"]) { PROP_UPRIGHT.add(k); PROP_HANG.add(k); }
    H2_E035A.CAKE_KNIFE_TIP = CK.tip; H2_E035A.SHEARS_TIP = SHEAR_TIP;
  }
  // ---- H2-E035 engine pass A END (rig)
  // ---- H2-E035 engine pass B (chef set pieces, 2026-11-15) — motion 12: the meat CLEAVER joins the fight matrix (guide/fight-matrix.md
  // "Motion 12: the cleaver"). With `h2/cast.json → motion: 12` a cleaver in the striking hand is the bar family (len 18: the chop / swing /
  // backhand / floor chop by the head's height, motion-8 variety among them); below 12 WEAPON.cleaver reads as absent, so strike `pose: "auto"`
  // with a cleaver stays what it was (the boots) and the written cleaver fights of E016 / E031 are untouched. Non-enumerable getter: nothing
  // that lists the table sees it.
  if (H2_MATRIX && H2_MATRIX.WEAPON && !Object.getOwnPropertyDescriptor(H2_MATRIX.WEAPON, "cleaver")) {
    const M12 = () => { const c = typeof window !== "undefined" && window.H2_DATA && window.H2_DATA.cast; return !!(c && c.motion >= 12); };
    const CLEAVER = Object.freeze({ fam: "bar", len: 18 });
    Object.defineProperty(H2_MATRIX.WEAPON, "cleaver", { get: () => (M12() ? CLEAVER : undefined), enumerable: false, configurable: true });
    // a short bar-family tool (len ≤ 24: cleaver, hammer, baton) never takes the low sweep (`swing_low`) at motion 12 — its short head
    // swept low falls ~14 units short of a crouching head (fight-matrix cleaver × crouch); the low chop / chop take it
    const cand0 = H2_MATRIX.candidates;
    const pick0 = H2_MATRIX.pickBlow, M = H2_MATRIX;
    H2_MATRIX.pickBlow = (type, headY, o = {}) => {
      const b = pick0(type, headY, o), W = M.WEAPON[type];
      if (!b || b.pose !== "swing_low" || !M12() || !W || W.fam !== "bar" || !(W.len <= 24)) return b;
      let best = null; for (const [pose, wind, fl] of M.BLOWS.bar) { if (!!fl !== !!o.lying || pose === "swing_low") continue; const sp = M.strikePoint(pose, "bar", W.len), d = Math.abs(sp[1] - headY); if (!best || d < best.d) best = { pose, wind, sp, d }; }
      return best ? { ...b, pose: best.pose, wind: best.wind, sp: best.sp, off: best.d } : b;
    };
    H2_MATRIX.candidates = (fam, headY, tol, len) => { const L = cand0(fam, headY, tol, len); return M12() && (fam === "bar" || fam === "bat") && len != null && len <= 24 ? L.filter((c) => c.pose !== "swing_low") : L; };
  }
  // PROP kitchen_trolley { color? ("#a9b2b8" steel), load?: "meat" | "boxes" | "pots" | none, handle?: -1 | 1 (the push bar's end, default
  // −1 = left), lying? } — a steel kitchen / meat trolley: two flat steel shelves with a lip, four corner posts, four castors and a
  // tubular push bar at one end (≈ 0.9 m tall, 1 m long). Free prop object on the floor (stage `prop`), or pushed: actor pose `push` + the
  // prop object moving with a `go` (guide/set-pieces.md "Set pieces (H2-E035 chef)"). The old `trolley` stays the wire shopping trolley.
  if (!PROPS.kitchen_trolley) PROPS.kitchen_trolley = (g, o) => {
    o = o || {}; const c = o.color || "#a9b2b8", dk = "#5d666c", hd = o.handle === 1 ? 1 : -1, G = o.lying ? el("g", { transform: "rotate(90)" }, g) : g;
    const S = (d, f, w) => el("path", { d, fill: f || "none", stroke: INK, "stroke-width": w ?? 1.1, "stroke-linejoin": "round", "stroke-linecap": "round" }, G);
    for (const x of [-25, 25]) { el("circle", { cx: x, cy: -2.6, r: 2.6, fill: "#2f3337", stroke: INK, "stroke-width": 0.8 }, G); el("circle", { cx: x, cy: -2.6, r: 0.9, fill: "#8a9298" }, G); }
    S("M-27,-5.4 L-27,-46 M27,-5.4 L27,-46", null, 2.6); el("path", { d: "M-27,-5.4 L-27,-46 M27,-5.4 L27,-46", stroke: c, "stroke-width": 1.4 }, G);
    for (const y of [-12, -42]) { S(`M-29,${y} L29,${y} L29,${y + 3.2} L-29,${y + 3.2} Z`, c); el("path", { d: `M-28,${y + 0.8} L28,${y + 0.8}`, stroke: "#dfe5e9", "stroke-width": 0.6 }, G); }
    S(`M${hd * 27},-42 L${hd * 31},-52 L${hd * 31},-56`, null, 2.8); el("path", { d: `M${hd * 27},-42 L${hd * 31},-52 L${hd * 31},-56`, fill: "none", stroke: c, "stroke-width": 1.5, "stroke-linecap": "round" }, G);
    S(`M${hd * 30},-56 L${hd * 33},-56`, null, 3.2);
    void dk;
    if (o.load === "meat") { S("M-22,-42 Q-20,-49 -12,-48 Q-6,-49 -4,-42 Z", "#c45a5a", 0.9); S("M-3,-42 Q0,-50 9,-48 Q15,-48 16,-42 Z", "#b84b4f", 0.9); S("M-14,-46 Q-12,-47 -9,-46 M3,-46 Q6,-47 9,-46", null, 0.6); el("path", { d: "M-16,-45 L-10,-45 M2,-45 L10,-45", stroke: "#f1d6cc", "stroke-width": 0.9 }, G); }
    else if (o.load === "boxes") { S("M-22,-42 L-22,-53 L-6,-53 L-6,-42 Z", "#c8a26a", 0.9); S("M-4,-42 L-4,-50 L14,-50 L14,-42 Z", "#b88f58", 0.9); }
    else if (o.load === "pots") { S("M-20,-42 L-19,-51 L-5,-51 L-4,-42 Z", "#9aa3aa", 0.9); S("M2,-42 L3,-49 L17,-49 L18,-42 Z", "#8c959c", 0.9); }
  };
  // ---- H2-E035 engine pass B END (rig)
  // ---- H2-E035 engine pass C (2026-11-15) — guide/cast-items.md "Engine pass C (H2-E035 chef)". Additive: prop hairpin, prop
  // jacket_folded, phone `torch`, poses hold_small / carry_draped. Nothing old changes (the phone without `torch` draws as before).
  {
    const nv = (v) => { const l = Math.hypot(v[0], v[1]) || 1; return [v[0] / l, v[1] / l]; };
    const ink = (d, fill, w, g, extra) => el("path", { d, fill, stroke: INK, "stroke-width": w, "stroke-linejoin": "round", "stroke-linecap": "round", ...(extra || {}) }, g);
    const ivOn = (v, t) => v === true || (Array.isArray(v) && v.some((w) => t >= w[0] && t < w[1]));

    // ---- PROP hairpin { color? (pearl #e9e4da), metal? (#c9a24a gold), glint?: false, lying? } — a small hairpin with a pearl head,
    // pinched between finger and thumb (two short ink strokes at its foot), standing screen-up above the hand; a small 4-point glint
    // twinkles on the pearl (≈ every 1.6 s). ≈ 7 units tall: give `scale` 1.5–2 for a 2× push-in. `lying: true` (a free `prop` on a
    // table / floor) = the pin on its side, no fingers. Pose suggestion: hold_small (below).
    PROPS.hairpin = (g, o) => {
      o = o || {}; const pc = o.color || "#e9e4da", mc = o.metal || "#c9a24a", G = el("g", o.lying ? { transform: "rotate(-90) translate(-0.6,0)" } : {}, g);
      if (!o.lying) ink("M-2.2,1.6 L-0.55,-0.3 M2.3,1.2 L0.6,-0.5", "none", 1.15, G);
      ink("M0,0.6 L0,-5.2", "none", 1.1, G); el("path", { d: "M0,0.6 L0,-5.2", stroke: mc, "stroke-width": 0.5, "stroke-linecap": "round" }, G);
      ink("M0.4,0.4 C1.3,-1.2 1.2,-3 0.5,-4.6", "none", 0.85, G); el("path", { d: "M0.4,0.4 C1.3,-1.2 1.2,-3 0.5,-4.6", fill: "none", stroke: mc, "stroke-width": 0.38, "stroke-linecap": "round" }, G);
      el("path", { d: ell(0, -6.15, 1.25, 1.25), fill: pc, stroke: INK, "stroke-width": 0.5 }, G);
      el("path", { d: ell(-0.4, -6.55, 0.38, 0.32), fill: "#ffffff", opacity: 0.95 }, G);
      if (o.glint === false) return;
      const gl = el("path", { d: "M-0.4,-8.9 L-0.15,-7.05 L1.4,-6.6 L-0.15,-6.25 L-0.4,-4.4 L-0.65,-6.25 L-2.2,-6.6 L-0.65,-7.05 Z", fill: "#ffffff", stroke: "#fff6d8", "stroke-width": 0.15, opacity: 0 }, G);
      g.__tick = (t) => { const ph = ((t || 0) / 1.6) % 1, u = ph < 0.22 ? Math.sin((ph / 0.22) * Math.PI) : 0; gl.setAttribute("opacity", n2(u)); gl.setAttribute("transform", `translate(-0.4,-6.6) scale(${n2(0.55 + 0.55 * u)}) translate(0.4,6.6)`); };
      g.__tickFree = true;
    };
    PROP_UPRIGHT.add("hairpin");
    // hold_small: the hand raised in front of the chest, the forearm up, head tipped down to look at the small thing in the fingers
    POSE.hold_small = () => ({ lean: 4, ht: 12, legs: [{ a: 5, k: 2 }, { a: -4, k: 1 }], arms: [{ a: 6, e: 10 }, { ik: [12, -66], elbow: "down" }] });

    // ---- PROP jacket_folded { color? (navy #1f2a44), hand? (1), rest?: "chair" | "crates" | "floor" | "table", lying?, size? (1) } — a
    // suit jacket folded in half. HELD: it lies over the carrying FOREARM (the fold on the arm between elbow and hand, the cloth hanging
    // straight down on the near side; a sleeve end dangling below the hem, the lapel V with its button, a sheen along the fold) and follows
    // the arm every frame — best with pose carry_draped (forearm level at the waist). FREE (stage `prop`): default / `rest: "chair"` = draped
    // over a chair back or rail, origin = the fold (put it on the top rail); `rest: "crates" | "floor" | "table"` or `lying: true` = folded flat
    // on a surface, origin = under its middle (≈ 20 × 5 units).
    const JK = { c: "#1f2a44" };
    function jacketParts(g, c) {
      const sl = ink("M0,0", shadeOf(c, 0.82), 0.8, g), cuff = el("path", { fill: "none", stroke: shadeOf(c, 1.6), "stroke-width": 0.55, "stroke-linecap": "round" }, g);
      const pan = ink("M0,0", c, 0.95, g), crease = el("path", { fill: "none", stroke: shadeOf(c, 0.68), "stroke-width": 0.5, "stroke-linecap": "round" }, g);
      const sheen = el("path", { fill: "none", stroke: shadeOf(c, 1.9), "stroke-width": 0.6, "stroke-linecap": "round", opacity: 0.8 }, g);
      const vee = ink("M0,0", "#121726", 0.45, g), lap = el("path", { fill: "none", stroke: shadeOf(c, 1.75), "stroke-width": 1.1, "stroke-linecap": "round", "stroke-linejoin": "round" }, g);
      const btn = el("path", { fill: "#0c0f18" }, g);
      return { sl, cuff, pan, crease, sheen, vee, lap, btn };
    }
    // the draped shape from the two top points of the fold (A = elbow side, B = hand side; +y = down)
    function jacketDrape(Q, A, B, s) {
      const d = nv(sub(B, A)), up0 = [d[1], -d[0]], up = up0[1] > 0 ? mul(up0, -1) : up0, H = 18 * s;
      const tA = add(A, mul(up, 0.9 * s)), tB = add(B, mul(up, 0.9 * s)), mid = add(lerpP(tA, tB, 0.5), mul(up, 1.4 * s));
      const lo = Math.max(tA[1], tB[1]), bA = [tA[0] - 0.7 * s * Math.sign(B[0] - A[0] || 1), lo + H], bB = [tB[0] + 0.5 * s * Math.sign(B[0] - A[0] || 1), lo + H - 1.3 * s];
      const hm = lerpP(bA, bB, 0.5);
      Q.pan.setAttribute("d", `M${P(tA)} Q${P(mid)} ${P(tB)} L${P(bB)} Q${P([hm[0], hm[1] + 1.6 * s])} ${P(bA)} Z`);
      const s0 = lerpP(tA, tB, 0.12), s1 = lerpP(tA, tB, 0.34), sy0 = lo + H - 3 * s;
      Q.sl.setAttribute("d", `M${P([s0[0], sy0])} L${P([s1[0], sy0])} L${P([s1[0] - 0.3 * s, lo + H + 5.2 * s])} L${P([s0[0] - 0.5 * s, lo + H + 5.6 * s])} Z`);
      Q.cuff.setAttribute("d", `M${P([s0[0] - 0.4 * s, lo + H + 4 * s])} L${P([s1[0] - 0.25 * s, lo + H + 3.7 * s])}`);
      const cr0 = lerpP(tA, bA, 0.55), cr1 = lerpP(tB, bB, 0.55);
      Q.crease.setAttribute("d", `M${P(add(cr0, [0.6 * s * Math.sign(B[0] - A[0] || 1), 0]))} Q${P([lerp(cr0[0], cr1[0], 0.5), lerp(cr0[1], cr1[1], 0.5) + 0.8 * s])} ${P(add(cr1, [-0.6 * s * Math.sign(B[0] - A[0] || 1), 0]))}`);
      Q.sheen.setAttribute("d", `M${P(lerpP(tA, mid, 0.35))} Q${P(add(mid, mul(up, -0.5 * s)))} ${P(lerpP(tB, mid, 0.35))}`);
      const l0 = add(lerpP(tA, tB, 0.5), [0, 1.3 * s]), l1 = add(lerpP(tA, tB, 0.86), [0, 1 * s]), v = add(lerpP(tA, tB, 0.68), [0, 9.5 * s]);
      Q.vee.setAttribute("d", `M${P(l0)} L${P(v)} L${P(l1)} Z`);
      const n0 = add(l0, [0, 2.6 * s]), n1 = add(l1, [0, 2.6 * s]);
      Q.lap.setAttribute("d", `M${P(l0)} L${P(n0)} L${P(v)} L${P(n1)} L${P(l1)}`);
      Q.btn.setAttribute("d", ell(v[0], v[1] + 2.4 * s, 0.6 * s, 0.6 * s));
    }
    PROPS.jacket_folded = (g, o) => {
      o = o || {}; const c = o.color || JK.c, s = o.size || 1;
      if (o.lying || ["crates", "floor", "table"].includes(o.rest)) { // (`rest`, not `on`: `on` is the stage's visibility field)
        // folded flat: a low slab seen from slightly above (top face with the collar + lapel V, the front edge, a sleeve end at the side)
        const w = 10 * s, dp = 3 * s, h = 3.4 * s;
        ink(`M${-w + 1 * s},${-2.6 * s} L${-w - 3.2 * s},${-2.4 * s} L${-w - 3.4 * s},${-0.1 * s} L${-w + 1 * s},${0} Z`, shadeOf(c, 0.82), 0.7, g); // a sleeve end slipping out at the side, on the surface
        ink(`M${-w},0 L${w},0 L${w},${-h} L${-w},${-h} Z`, shadeOf(c, 0.8), 0.85, g);
        ink(`M${-w},${-h} L${w},${-h} L${w - 2 * s},${-h - dp} L${-w + 2 * s},${-h - dp} Z`, c, 0.85, g);
        el("path", { d: `M${-w + 0.8 * s},${-h * 0.5} L${w - 0.8 * s},${-h * 0.5}`, stroke: shadeOf(c, 0.62), "stroke-width": 0.45 }, g);
        const cx = 2 * s, ty = -h - dp;
        ink(`M${cx - 3.2 * s},${ty + 0.3 * s} L${cx},${-h - 0.4 * s} L${cx + 3.2 * s},${ty + 0.3 * s} Z`, "#121726", 0.4, g);
        el("path", { d: `M${cx - 3.2 * s},${ty + 0.3 * s} L${cx - 1.8 * s},${ty + 1.6 * s} L${cx},${-h - 0.4 * s} L${cx + 1.8 * s},${ty + 1.6 * s} L${cx + 3.2 * s},${ty + 0.3 * s}`, fill: "none", stroke: shadeOf(c, 1.75), "stroke-width": 0.8, "stroke-linejoin": "round" }, g);
        el("path", { d: `M${-w + 2.4 * s},${ty + 0.6 * s} L${w - 2.6 * s},${ty + 0.6 * s}`, stroke: shadeOf(c, 1.9), "stroke-width": 0.5, opacity: 0.8 }, g);
        return;
      }
      const Q = jacketParts(g, c);
      jacketDrape(Q, [-7 * s, 0], [7 * s, 0], s); // free: draped over a rail / chair back, origin = the fold
      g.__place = (J, st, pr) => {
        const cur = pr || o, i = cur.hand ?? 1, e = J.elbow[i], h = J.hand[i];
        g.setAttribute("transform", "");
        jacketDrape(Q, lerpP(e, h, 0.14), lerpP(e, h, 0.86), (cur.size || 1) * (cur.scale || 1) * 0.85);
        return true;
      };
    };
    // carry_draped: the carrying forearm level in front of the waist (a folded jacket / towel over it), the other arm relaxed
    POSE.carry_draped = () => ({ lean: 2, legs: [{ a: 5, k: 2 }, { a: -4, k: 1 }], arms: [{ a: 8, e: 8 }, { a: 4, e: 84 }] });

    // ---- PROP phone `torch: true | [[t0, t1], …]` — the phone's torch LED lit: a white dot with a soft halo at the phone's top end
    // (only inside the intervals). Pair it with a stage `beam { follow, kind: "phone" }` (stage.js pass C: a short wide soft cone from
    // the hand that follows the same intervals). Without `torch` the phone looks unchanged (the LED layer stays hidden).
    const phoneC = PROPS.phone;
    PROPS.phone = (g, o) => {
      phoneC(g, o);
      if (o && (o.screen === "off" || o.off) && !o.torch) return; // a dead phone has no torch
      // the LED layer is built lazily the first time `torch` is lit (a later step that adds `torch` to the same held phone works too);
      // a phone that never lights its torch keeps exactly its old drawing
      let cur = o || {}, L = null;
      const led = () => { L = el("g", { opacity: 0 }, g); el("path", { d: ell(2.1, -5.7, 2.6, 2.6), fill: "#fffbe8", opacity: 0.45 }, L); el("path", { d: ell(2.1, -5.7, 1.3, 1.3), fill: "#fffdf2", opacity: 0.8 }, L); el("path", { d: ell(2.1, -5.7, 0.55, 0.55), fill: "#ffffff" }, L); };
      g.__place = (J, st, pr) => { if (pr) cur = pr; return false; };
      g.__tick = (t) => { const v = ivOn(cur.torch, t || 0); if (v && !L) led(); if (L) L.setAttribute("opacity", v ? 1 : 0); };
      if (o && o.torch) g.__tickFree = true; // a free phone (stage prop) on the floor / a crate with its torch on
    };


    // ---- FREE walking_stick (both kinds): `floor: true` = standing on its foot, origin = the foot on the floor (lean it with the prop's
    // `rot`, e.g. −12 against a wall / counter); `lying: true` = flat on the floor, origin = under its middle. The broom kind (`kind:
    // "broom"`) as a free prop with neither flag stands on its foot too (it drew nothing before: its pole is built from the arm). Held
    // sticks are unchanged (the broom's arm-built pole replaces this drawing every frame).
    const stickC = PROPS.walking_stick;
    PROPS.walking_stick = (g, o) => {
      o = o || {};
      const broom = o.kind === "broom";
      if (!(o.floor || o.lying || broom)) return stickC(g, o);
      if (!(o.floor || o.lying)) stickC(g, o); // the broom: its (empty until held) arm-built paths + __place stay
      const S = el("g", { transform: o.lying ? "translate(0,-2.6) rotate(-90) translate(0,-23)" : "translate(0,-46)" }, g);
      if (broom) {
        const c = o.color || "#d8c08e", rag = o.rag || "#b5ad9e";
        ink("M0,1.2 L0,46", "none", 3, S); el("path", { d: "M0,1.2 L0,46", stroke: c, "stroke-width": 1.6, "stroke-linecap": "round" }, S);
        ink("M-2.4,0.6 C-1,-0.4 1,-0.4 2.4,0.6 L2.2,6.6 C1,7.4 -1,7.4 -2.2,6.6 Z", rag, 0.7, S);
        el("path", { d: "M-2.2,2.4 L2.2,3.6 M-2.2,4.4 L2.2,5.6 M1.8,6.8 L3,8.8", fill: "none", stroke: shadeOf(rag, 0.72), "stroke-width": 0.45, "stroke-linecap": "round" }, S);
        ink("M-1,44.6 L1,44.6 L1,46 L-1,46 Z", "#5a4a36", 0.5, S);
      } else { stickC(S, o); S.setAttribute("transform", o.lying ? "translate(0,-0.6) rotate(90) translate(-2,-20)" : "translate(-2,-46)"); }
      if (broom && !(o.floor || o.lying)) { const held = g.__place; g.__place = (J, st, pr) => { S.setAttribute("opacity", 0); return held(J, st, pr); }; }
    };

    // ---- FREE cleaver `lying: true` — flat on a counter / the floor, blade face up, origin = under its middle (as cake_knife `lying`).
    // In the hand nothing changes.
    const cleaverC = PROPS.cleaver;
    PROPS.cleaver = (g, o) => {
      if (!(o && o.lying)) return cleaverC(g, o);
      const R = el("g", { transform: "translate(0,-1.6) rotate(-90) translate(0,-8.6)" }, g);
      cleaverC(R, { ...o, lying: undefined, e32fwd: false });
    };
  }
  // ---- H2-E035 engine pass C END (rig)
  // ---- H2-E036 engine pass A (SWAT items, 2026-11-15) — guide/cast-items.md "Cast items (H2-E036 SWAT)". Additive: new names and
  // opt-in options only (riot_shield without `color` / `window`, cuff_wrist without `chain`, bandage_arm without `upper`, pistol without
  // kind "flare", tablet without `case` draw exactly as before). Headwear visor_helmet, body halligan_back / flashbangs, facewear
  // gas_mask, props halligan (fight matrix bar family, len 34), belt_mg (a belt-fed machine gun: GUN kind hmg, low tripod to the
  // ground + belt + ammo can), flashbang, pistol kind "flare" (+ free flare_pistol), bolt_cutters, cold_crate, ship_label, poses
  // shield_aim / shield_cover / shield_walk / mg_prone / mg_kneel / mg_feed.
  {
    const ink = (g, d, fill, w, extra) => el("path", { d, fill: fill ?? "none", stroke: INK, "stroke-width": w ?? 0.8, "stroke-linejoin": "round", "stroke-linecap": "round", ...(extra || {}) }, g);
    const line = (g, d, col, w, extra) => el("path", { d, fill: "none", stroke: col, "stroke-width": w, "stroke-linecap": "round", "stroke-linejoin": "round", ...(extra || {}) }, g);
    const rot2 = (v, a) => [v[0] * Math.cos(a) - v[1] * Math.sin(a), v[0] * Math.sin(a) + v[1] * Math.cos(a)];

    // ================================================================ 1. HEADWEAR visor_helmet
    // { type: "visor_helmet", color? (#1b1c1f black), visor? (clear #d4e8f2 | any colour), dark?: true (a smoked visor: the eyes are
    // hidden), opacity? (the clear visor's, 0.22), up?: true (the visor raised onto the brow), lineColor? (chin strap / rim, #4a4f57) }
    // — a tactical helmet (the combat_helmet dome) with a full clear face VISOR hinged at the temples, down over the whole face: the
    // eyes, the mouth and the expression show through the pale glass (two glints). `dark` = Hale's men (matte grey, dark visor).
    {
      const CH = HEADWEAR.combat_helmet;
      HEADWEAR.visor_helmet = {
        fill: "#1b1c1f", strokeW: 1.3, bandKey: "visor", bandFill: "#d4e8f2", bandW: 0.9,
        side: CH.side, front: CH.front, back: CH.back,
        band: {
          side: "M-1,-3.4 C4.6,-4.6 11,-4.2 13.8,-2.2 C14.8,1.4 14.6,5.6 13,8.8 C9.2,10.8 3.4,10.8 -0.6,9.6 C-1.4,5.2 -1.6,0.6 -1,-3.4 Z",
          front: "M-11,-3 C-5,-4.8 5,-4.8 11,-3 C12,1.2 11.6,6.2 10,9.2 C5.2,11.2 -5.2,11.2 -10,9.2 C-11.6,6.2 -12,1.2 -11,-3 Z",
          back: "",
        },
        lines: { side: CH.lines.side + " M-1,-3.2 L-2.6,-2.4", front: CH.lines.front, back: CH.lines.back },
        lineColor: "#4a4f57", lineW: 0.7,
        peakHi: {
          side: "M9.6,-1.6 L12.2,3.4 M11.6,-2 L12.6,0 M-9.4,-6.8 C-8.6,-10.6 -5.6,-13.2 -2,-14",
          front: "M5.4,-2.2 L8.2,3.2 M7.6,-2.6 L8.6,-0.6 M-9.6,-8 C-8.4,-11.6 -5,-14 -1.6,-14.6",
          back: "M-8,-10.6 C-5,-13.6 5,-13.6 8,-10.6",
        },
        hiColor: "#ffffff", hiW: 0.75,
        opts: {
          up: {
            band: {
              side: "M-0.8,-14.2 C4.8,-16.4 11.6,-14.6 13.8,-10 C14.2,-8.4 13.8,-6.8 13,-6 C8.8,-8.4 3.8,-9.4 -0.8,-9.2 C-1.4,-10.8 -1.4,-12.8 -0.8,-14.2 Z",
              front: "M-11,-12.8 C-5.4,-15 5.4,-15 11,-12.8 L11.6,-8.4 C5.4,-10.2 -5.4,-10.2 -11.6,-8.4 Z",
              back: "",
            },
            peakHi: { side: "M5,-13.6 L9.6,-12.8 M-9.4,-6.8 C-8.8,-9 -8,-10.4 -6.6,-11.8", front: "M-6,-12.6 L-2,-13.2", back: "M-8,-10.6 C-5,-13.6 5,-13.6 8,-10.6" },
          },
        },
        init: (F, w, i) => {
          const b = F.wearBand && F.wearBand[i];
          if (!b) return;
          if (w.dark) { if (!w.visor && !w.band) b.setAttribute("fill", "#262b33"); b.setAttribute("fill-opacity", w.opacity ?? 0.94); }
          else b.setAttribute("fill-opacity", w.opacity ?? 0.22);
        },
      };
    }

    // ================================================================ 2. halligan (prop) + halligan_back (body)
    // PROP halligan { color? (#8e959b steel), lying? } — the forcible-entry bar: a steel shaft along the forearm (the fist on it), the far
    // end a HEAD with a flat adze on one side and a tapered pick on the other, a flat two-prong CLAW (fork) poking out behind the fist.
    // Fight matrix: bar family, len 34 (strike pose "auto", fight-gen hit / chop_down, every bar_* pose; reach-check tip 34).
    const halliganDraw = (g, o) => {
      const c = (o && o.color) || "#8e959b", dk = shadeOf(c, 0.62), G = o && o.lying ? el("g", { transform: "translate(-12,-1.6) rotate(-90)" }, g) : g;
      const shaft = "M0,-7.4 L0,32.6";
      line(G, shaft, INK, 3.6); line(G, shaft, c, 2.1);
      line(G, "M0.5,-6 L0.5,31", "#cfd5da", 0.5); // shine
      // the fork (claw) behind the fist: two flat prongs, splayed a little and curved
      ink(G, "M-1.5,-7 L1.5,-7 L1.9,-9.6 C2.2,-11.2 2.8,-12.6 3.2,-13.8 L1.6,-13.6 C1.2,-12.2 0.6,-11 0.2,-10 C-0.2,-11 -0.8,-12.2 -1.2,-13.6 L-2.8,-13.8 C-2.4,-12.6 -1.8,-11.2 -1.6,-9.6 Z", c, 0.7);
      // the head: the adze (flat blade, forward) and the pick (tapered spike, back), a collar on the shaft
      ink(G, "M-1.6,31.2 L1.6,31.2 L1.6,36.4 L-1.6,36.4 Z", dk, 0.7);
      ink(G, "M1.4,32 L9.2,33 C9.8,33.1 10,33.6 10,34.2 L10,35.2 C10,35.6 9.6,35.8 9.2,35.8 L1.4,36 Z", c, 0.75); // adze
      ink(G, "M-1.4,32 C-4.6,32.2 -7.8,32.8 -10.8,34.2 C-7.8,34.8 -4.6,35.4 -1.4,35.8 Z", c, 0.75); // pick
      line(G, "M2.4,33.6 L8.8,34", "#cfd5da", 0.45);
    };
    PROPS.halligan = (g, o) => halliganDraw(g, o);
    if (H2_MATRIX) H2_MATRIX.WEAPON.halligan = { fam: "bar", len: 34 };
    // BODY halligan_back { color? } — the bar carried diagonally across the back (head up over the far shoulder, the claw at the
    // near hip); hidden while a halligan is in either hand.
    BODY.halligan_back = {
      behind: true,
      make: (F, a, g) => { const gg = el("g", {}, g); halliganDraw(gg, { color: a.color }); return { g: gg, s: el("path", { fill: "none", stroke: "#2a2a24", "stroke-width": 0.9, "stroke-linecap": "round" }, g) }; },
      draw: (o, J, a, st, F) => {
        const held = F && ((F.prop && F.prop.type === "halligan") || (F.prop2 && F.prop2.type === "halligan"));
        if (held) { o.g.setAttribute("opacity", 0); o.s.setAttribute("d", ""); return; }
        o.g.setAttribute("opacity", 1);
        const u = J.up, perp = [-u[1], u[0]], side = J.view === "side";
        const c = add(lerpP(J.sh, J.hip, side ? 0.5 : 0.3), mul(perp, side ? -3.6 : 0));
        // the bar's local +y (toward the head) runs up the back: side view tilted back ≈ 18° (the head over the back shoulder,
        // behind the helmet), front / back view ≈ 16° (the head over one shoulder, the claw hidden behind the torso)
        const d = rot2(u, (side ? -18 : 16) * D2R), phi = Math.atan2(-d[0], d[1]) / D2R;
        o.g.setAttribute("transform", `translate(${P(c)}) rotate(${n2(phi)}) scale(0.82) translate(0,-17)`);
        o.s.setAttribute("d", side ? `M${P(add(J.sh, mul(perp, -1.2)))} L${P(add(c, mul(perp, -0.6)))}` : "");
      },
    };

    // ================================================================ 3. flashbangs (body) + flashbang (prop)
    // BODY flashbangs { n? (2, 0–3), color? (#1c1d20) } — small black cylinder cans standing on the upper chest (over the vest /
    // chest rig: list it after them): front view a row of n, side view one standing proud at the chest; hidden from behind.
    BODY.flashbangs = {
      over: true,
      make: (F, a, g) => ({ c: [0, 1, 2].map(() => ({ b: el("path", { fill: a.color || "#1c1d20", stroke: "#6a7078", "stroke-width": 0.45, "stroke-linejoin": "round" }, g), t: el("path", { fill: "#9aa0a6", stroke: INK, "stroke-width": 0.4, "stroke-linejoin": "round" }, g) })) }),
      draw: (o, J, a) => {
        const n = Math.max(0, Math.min(3, a.n ?? 2)), u = J.up, perp = [-u[1], u[0]], view = J.view;
        o.c.forEach((C, k) => {
          if (view === "back" || k >= n || (view === "side" && k > 0)) { C.b.setAttribute("d", ""); C.t.setAttribute("d", ""); return; }
          const x = view === "side" ? 3.4 : n === 1 ? 3.6 : (k - (n - 1) / 2) * (n === 2 ? 7.4 : 3.6), base = add(lerpP(J.sh, J.hip, view === "side" ? 0.3 : 0.2), mul(perp, x));
          const q = (pts) => "M" + pts.map(([px, py]) => P(add(add(base, mul(perp, px)), mul(u, py)))).join(" L") + " Z";
          C.b.setAttribute("d", q([[-1.3, -0.4], [1.3, -0.4], [1.3, 4.2], [-1.3, 4.2]]));
          C.t.setAttribute("d", q([[-0.9, 4.4], [0.9, 4.4], [0.9, 5.7], [-0.9, 5.7]]));
        });
      },
    };
    // PROP flashbang { color? (#1c1d20), pin?: false, lever?: false, centered?: true } — the stun grenade: a short black cylinder with
    // a grey fuse head, the spoon lever down its side and the pin ring (1.3× life size, upright in the fist). Thrown / rolled = a free
    // `prop` object like the grenade (centered, go { to, at, dur, arc, spin }) from H2.E032A.GRENADE_HAND[pose]; the bang = stage
    // object `flash_burst` where it stops (guide/cast-items.md).
    PROPS.flashbang = (g, o) => {
      const c = (o && o.color) || "#1c1d20", G = el("g", { transform: (o && o.centered ? "translate(0,2.4) " : "") + "scale(1.3)" }, g);
      ink(G, "M-1.6,-0.4 L1.6,-0.4 L1.6,-4.4 L-1.6,-4.4 Z", c, 0.7);
      line(G, "M-1.6,-1.6 L1.6,-1.6 M-1.6,-3.2 L1.6,-3.2", "#4a4d52", 0.4); // two vent bands (dark grey, no text)
      ink(G, "M-0.9,-4.4 L0.9,-4.4 L1,-5.8 L-1,-5.8 Z", "#8c9399", 0.5); // fuse head
      if (!(o && o.lever === false)) line(G, "M1,-5.6 L2.2,-5.2 C2.5,-4 2.4,-2 2.1,-0.6", "#8c9399", 0.7);
      if (!(o && o.pin === false)) el("circle", { cx: -1.9, cy: -5.6, r: 1, fill: "none", stroke: "#b7bcc2", "stroke-width": 0.5 }, G);
    };
    PROP_UPRIGHT.add("flashbang");

    // ================================================================ 4. belt_mg (a belt-fed machine gun on a low tripod)
    // PROP belt_mg { color? (#1e1f22), tripod?: false (carried: legs folded, no can), belt?: true | false | n (links left: the belt
    // shortens; false = run out), can?: false, stand?: true (free prop: on its tripod, origin = the ground under the grip) }.
    // In hand 1 it is a GUN (kind hmg: gunfire { actor } fires hmg bursts, tracers every 3rd, brass) — the tripod legs and the ammo
    // can are drawn down to the figure's ground (y 0) whatever the pose: poses mg_prone (lying behind it), mg_kneel (kneeling, the
    // gun at chest height); the loader beside it: mg_feed. Free (`{ type: "prop", prop: "belt_mg", stand: true, x, y, scale }`) =
    // the gun left on its tripod.
    {
      GUN.belt_mg = { muzzle: [41.4, -3.6], eject: [5.4, -0.6], kind: "hmg" };
      if (H2_MATRIX) H2_MATRIX.WEAPON.belt_mg = { fam: "longgun", len: 0 };
      const MOUNT = [21, -1.2], FEED = [3.2, -1.4];
      const drawGun = (G, o) => {
        const c = (o && o.color) || "#1e1f22", c2 = "#2c2e31";
        ink(G, "M-17.2,-6.8 L-4.4,-5.6 L-3.4,-2.2 L-4.6,0.4 L-17.6,-0.6 C-18.4,-1 -18.4,-6.4 -17.2,-6.8 Z", c2, 0.8); // butt stock
        ink(G, "M-2.6,-2.4 L2.2,-2.4 L1.2,4.4 L-3.2,3.8 Z", c2, 0.75); // pistol grip
        line(G, "M2.2,-1.6 C2.6,0.8 4.8,0.9 5.4,-1.2", INK, 0.7); // trigger guard
        ink(G, "M-4.6,-8 L14.6,-8 L15.4,-0.8 L-4.6,-0.8 Z", c, 0.85); // receiver
        ink(G, "M-3.6,-8 L9.6,-8 L10.4,-9.8 L-2.4,-9.8 Z", c2, 0.6); // feed cover
        ink(G, "M4,-9.8 L9.4,-9.8 L9.4,-12.2 C9.4,-12.8 4,-12.8 4,-12.2 Z", "none", 0.7); // carry handle
        ink(G, "M15,-6.2 L22.6,-6.2 L22.6,-1.6 L15,-1.6 Z", c2, 0.65); // gas block / handguard
        ink(G, "M22.6,-5 L40,-5 L40,-2.4 L22.6,-2.4 Z", c, 0.65); // barrel
        ink(G, "M38.2,-5.4 L41.4,-5.4 L41.4,-1.8 L38.2,-1.8 Z", c2, 0.55); // flash hider
        ink(G, "M36.4,-5 L36.4,-7.6 L37.4,-7.6 L37.4,-5 Z", c2, 0.45); // front sight
        line(G, "M-3,-6.6 L13,-6.6", "#4a4f55", 0.45);
      };
      // tripod + can + belt in the gun's frame: `toL` maps a figure / ground point to gun-local units (or identity for a free prop)
      const drawMount = (S, o, toL, gy) => {
        const steel = "#3b3e43", m = MOUNT;
        // the mount point in figure units (via fromL) is passed in as `mF`; the feet sit on the ground at gy
        const mF = toL.fromL(m), feet = [[mF[0] + 9, gy], [mF[0] + 3, gy], [mF[0] - 13, gy]];
        const lg = feet.map((f) => toL.toL(f));
        let d = "";
        lg.forEach((f) => { d += `M${P(m)} L${P(f)} `; });
        line(S, d, INK, 2.4); line(S, d, steel, 1.2);
        lg.forEach((f) => ink(S, `M${n2(f[0] - 1.2)},${n2(f[1])} L${n2(f[0] + 1.2)},${n2(f[1])}`, "none", 1.2));
        ink(S, `M${n2(m[0] - 2)},${n2(m[1] - 0.6)} L${n2(m[0] + 2)},${n2(m[1] - 0.6)} L${n2(m[0] + 1.4)},${n2(m[1] + 2.2)} L${n2(m[0] - 1.4)},${n2(m[1] + 2.2)} Z`, steel, 0.6); // cradle
        if (o.can === false) return null;
        // the ammo can on the ground beside the tripod (upright in the figure frame), the belt from the feed tray down into it
        const cx = mF[0] - 6, cw = 4.6, ch = 5.6;
        const box = [[cx - cw, gy], [cx + cw, gy], [cx + cw, gy - ch], [cx - cw, gy - ch]].map((q) => toL.toL(q));
        ink(S, "M" + box.map(P).join(" L") + " Z", "#4f5a3a", 0.75);
        const lid = [[cx - cw, gy - ch + 1.2], [cx + cw, gy - ch + 1.2]].map((q) => toL.toL(q));
        line(S, `M${P(lid[0])} L${P(lid[1])}`, "#39422a", 0.5);
        return toL.toL([cx + 1, gy - ch]);
      };
      const drawBelt = (S, o, from, to, n) => {
        if (o.belt === false || !to) return;
        const mid = [(from[0] + to[0]) / 2 - 3, Math.max(from[1], to[1]) + 3.2];
        const d = `M${P(from)} Q${P(mid)} ${P(to)}`;
        line(S, d, INK, 2.6); line(S, d, "#c9a03a", 1.6, { "stroke-dasharray": n != null && n !== true ? "0.9 0.55" : "0.9 0.55" });
      };
      const flat = { toL: (q) => q, fromL: (q) => q };
      PROPS.belt_mg = (g, o) => {
        o = o || {};
        const free = o.type === "prop";
        if (free) {
          const G = el("g", { transform: "translate(0,-13)" }, g), S = el("g", {}, G);
          drawGun(G, o);
          if (o.tripod !== false) { const top = drawMount(S, o, flat, 13); if (o.belt !== false) drawBelt(S, o, FEED, top || [FEED[0] - 3, 12], o.belt); }
          return;
        }
        const S = el("g", {}, g), G = el("g", {}, g);
        drawGun(G, o);
        if (o.tripod === false) { if (o.belt !== false) drawBelt(S, o, FEED, [FEED[0] - 2, FEED[1] + 8], o.belt); }
        const place0 = gunPlace(g);
        g.__place = (J, st) => {
          place0(J, st);
          if (o.tripod === false) return true;
          const pr = (st && typeof st.prop === "object" && st.prop) || {};
          const i = pr.hand ?? 1, h = J.hand[i], e = J.elbow[i];
          const ang = (J.aim != null && i === 1 ? J.aim : Math.atan2(h[1] - e[1], h[0] - e[0]) / D2R) + (pr.rot || 0), r = ang * D2R, sc = pr.scale || 1;
          const T = { fromL: (q) => add(h, mul(rot2(q, r), sc)), toL: (q) => rot2(mul(sub(q, h), 1 / sc), -r) };
          while (S.firstChild) S.removeChild(S.firstChild);
          const top = drawMount(S, o, T, 0);
          drawBelt(S, o, FEED, top, o.belt);
          return true;
        };
      };
      // the gunner: lying behind the tripod (the support hand on the butt stock), kneeling behind it (chest height), the loader
      const P0 = POSE.aim_prone ? POSE.aim_prone() : null;
      if (P0) POSE.mg_prone = (arg) => ({ ...P0, aim: -90 + (arg ?? 0), aimRot: -90, grip2: [-10, -6.4] }); // aimRot: an aimed-gunfire mix adds it
      POSE.mg_kneel = (arg) => ({ lean: 10, ht: 4, bob: 30, legs: [{ ik: [12, 0], bend: "up" }, { ik: [-14, 0], bend: "down" }], arms: [{ a: 60, e: -10 }, { ik: [14, -40], elbow: "down" }], aim: arg ?? 0, grip2: [-10, -6.4] });
      POSE.mg_feed = () => ({ lean: 18, ht: 10, bob: 30, legs: [{ ik: [12, 0], bend: "up" }, { ik: [-14, 0], bend: "down" }], arms: [{ ik: [22, -30], elbow: "down" }, { ik: [18, -26], elbow: "down" }] });
    }

    // ================================================================ 5. flare pistol: { type: "pistol", kind: "flare" } (+ free flare_pistol)
    // the orange flare pistol from a freighter's emergency kit: a fat short barrel with a wide bore, a chunky orange grip, a hammer —
    // every one-hand pistol pose / holster / gunfire (kind pistol: a small flash) works; the flare itself = stage object `flare_shot`
    // (a burning red-orange ball on an arc, smoke trail, burning where it lands). Free: { type: "prop", prop: "flare_pistol", lying? }.
    {
      GUN["pistol:flare"] = { muzzle: [12.8, -4.6], eject: [1, -6.4], kind: "pistol" };
      const flareGun = (g, o) => {
        const c = (o && o.color) || "#f07d1a", dk = shadeOf(c, 0.72);
        ink(g, "M-2.6,-7.4 L12.8,-7.4 L12.8,-2 L-2.6,-2 Z", c, 0.8); // the fat barrel
        ink(g, "M11.4,-7.6 L13.4,-7.6 L13.4,-1.8 L11.4,-1.8 Z", dk, 0.6); // muzzle ring
        el("ellipse", { cx: 12.9, cy: -4.7, rx: 0.5, ry: 1.8, fill: "#2b2b2b" }, g); // the wide bore (seen edge-on)
        ink(g, "M-2.4,-2 L2.8,-2 L1.6,5 L-3.2,4.4 Z", dk, 0.75); // grip
        line(g, "M2.8,-2 C3,0.6 5.2,0.6 5.6,-1.8", INK, 0.7); // trigger guard
        ink(g, "M-3.4,-7 L-2.2,-8.6 L-1.2,-7.4 Z", "#2b2b2b", 0.5); // hammer
        line(g, "M-1,-6.2 L10.6,-6.2", shadeOf(c, 1.25), 0.5);
      };
      const p0 = PROPS.pistol;
      PROPS.pistol = (g, o) => { if (!(o && o.kind === "flare")) return p0(g, o); flareGun(g, o); g.__place = gunPlace(g); };
      PROPS.flare_pistol = (g, o) => { const G = el("g", { transform: o && o.lying ? "translate(-5,-2.6)" : "" }, g); flareGun(G, o); };
    }

    // ================================================================ 6. cuff_wrist { chain: "cut" } and bandage_arm { upper: true }
    {
      const cw = BODY.cuff_wrist;
      if (cw) {
        const d0 = cw.draw;
        cw.draw = (o, J, a, st, F) => {
          if (a.chain !== "cut") return d0(o, J, a, st, F);
          const i = a.hand ?? 1, e = J.elbow[i], h = J.hand[i], p = lerpP(e, h, 0.82);
          const dx = h[0] - e[0], dy = h[1] - e[1], l = Math.hypot(dx, dy) || 1, ax = [dx / l, dy / l], nx = [-ax[1], ax[0]];
          const a1 = add(p, mul(nx, 1.9)), a2 = add(p, mul(nx, -1.9));
          let d = `M${P(a1)} Q${P(add(p, mul(ax, 1.6)))} ${P(a2)} Q${P(add(p, mul(ax, -1.6)))} ${P(a1)}`;
          // two short links hanging from the ring and the cut end of a third (an open hook)
          const l1 = add(p, [0.2, 2.6]), l2 = add(p, [0.5, 4.6]), l3 = add(p, [0.7, 6.3]);
          d += ` M${P(add(l1, [0, -0.95]))} a0.55,0.95 0 1,0 0.01,0 Z M${P(add(l2, [-0.9, 0]))} a0.9,0.55 0 1,0 0.01,0 Z M${P(add(l3, [-0.5, -0.6]))} C${P(add(l3, [-0.9, 0.4]))} ${P(add(l3, [0.6, 0.9]))} ${P(add(l3, [0.6, 0.1]))}`;
          o.ink.setAttribute("d", d); o.col.setAttribute("d", d);
        };
      }
      const ba = BODY.bandage_arm;
      if (ba) {
        const d0 = ba.draw;
        ba.draw = (o, J, a, st, F) => {
          if (!a.upper) return d0(o, J, a, st, F);
          const i = a.hand ?? 1, s = J.sh, e = J.elbow[i];
          o.b.setAttribute("d", `M${P(lerpP(s, e, 0.18))} L${P(lerpP(s, e, 0.62))}`); o.o.setAttribute("d", "");
        };
      }
    }

    // ================================================================ 7. riot_shield { color, window } — the black SWAT shield
    // { type: "riot_shield", color: "#1c1d20", window?: true (default with a colour: a small clear viewing window at eye level) } —
    // opaque, held UPRIGHT by its back handle whatever the forearm does (prop2 = hand 0, the left arm; the gun in hand 1); poses
    // shield_aim (arg = the gun's aim), shield_cover (crouched behind it, the gun held low), shield_walk (an arm layer for a walk).
    // Without `color` / `window` the old clear riot shield is unchanged.
    {
      const rs0 = PROPS.riot_shield;
      PROPS.riot_shield = (g, o) => {
        if (!(o && (o.color || o.window))) return rs0(g, o);
        const c = o.color || "#1c1d20";
        const G = el("g", {}, g);
        ink(G, "M-1,-36 L13,-34 L13,24 L-1,27 Z", c, 1.5);
        line(G, "M0.8,-33.4 L11.2,-31.8 L11.2,22.4 L0.8,24.8 Z", shadeOf(c, 2.6), 0.55, { opacity: 0.85 }); // the inner rim (reads on a dark plate)
        if (o.window !== false) {
          ink(G, "M1.6,-29.2 L10.6,-28 L10.6,-22.6 L1.6,-23.4 Z", "#cfe4ee", 0.8, { "fill-opacity": 0.7 });
          line(G, "M3,-27.8 L5.4,-27.5", "#ffffff", 0.7);
        }
        ink(G, "M-1,-1.6 L3,-1.6 L3,1.6 L-1,1.6 Z", "#2b2b2b", 0.6);
        g.__place = (J, st, pr) => { const i = (pr && pr.hand) ?? 1, h = J.hand[i]; g.setAttribute("transform", `translate(${P(h)}) rotate(${n2((pr && pr.rot) || 0)}) scale(${n2((pr && pr.scale) || 1)})`); return true; };
      };
      POSE.shield_aim = (arg) => ({ lean: 8, bob: 4, ht: 4, legs: [{ a: 16, k: 14 }, { a: -20, k: 6 }], arms: [{ ik: [16, -48], elbow: "down" }, { ik: [17, -86], elbow: "down" }], aim: arg ?? 0, grip2: false }); // the gun over the shield's top edge
      POSE.shield_cover = () => ({ lean: 16, bob: 14, ht: 10, legs: [{ a: 30, k: 40 }, { a: -24, k: 16 }], arms: [{ ik: [17, -52], elbow: "down" }, { ik: [8, -46], elbow: "down" }], aim: 40, grip2: false });
      POSE.shield_walk = () => ({ lean: 6, legs: [{ a: 8, k: 4 }, { a: -8, k: 2 }], arms: [{ ik: [15, -60], elbow: "down" }, { ik: [10, -62], elbow: "down" }], aim: 20, grip2: false });
    }

    // ================================================================ 8. small things: bolt_cutters, cold_crate, ship_label, tablet case
    // PROP bolt_cutters { color? (#c8322b handle grips), open?: true } — long-handled bolt cutters along the forearm (the fist on the
    // grips), short steel jaws at the far end (≈ 0.6 m). `open` = the handles spread, the jaws apart.
    PROPS.bolt_cutters = (g, o) => {
      const red = (o && o.color) || "#c8322b", op = o && o.open ? 1 : 0, sp = 1 + op * 2.2;
      const hd = `M${n2(-sp)},20 L-0.6,-4 M${n2(sp)},20 L0.6,-4`;
      line(g, hd, INK, 2.4); line(g, hd, "#7d8288", 1.2);
      line(g, "M-0.6,-4 L-0.9,3 M0.6,-4 L0.9,3", INK, 3); line(g, "M-0.6,-4 L-0.9,3 M0.6,-4 L0.9,3", red, 1.9);
      ink(g, `M${n2(-sp)},19.4 L${n2(sp)},19.4 L${n2(sp * 0.6 + 0.8)},23.4 L${n2(-sp * 0.6 - 0.8)},23.4 Z`, "#5d636b", 0.6);
      ink(g, `M${n2(-0.6 - op * 1.4)},23.2 L${n2(-0.3 - op * 1.8)},27.4 L0,24.6 Z M${n2(0.6 + op * 1.4)},23.2 L${n2(0.3 + op * 1.8)},27.4 L0,24.6 Z`, "#8e959b", 0.55);
    };
    // PROP cold_crate { color? (#f4f5f2 white), seal? (#1e7bff bright blue), broken?: true (the seal snapped: the tag split, a strap
    // end hanging), cracked?: true (a dark crack down one side), label?: false | "torn" (the white shipping label on the side; torn =
    // a pale patch where it was), stack?: n | [cols, rows] (free prop: a stack, origin = the floor under its middle), lid?: false } — the
    // insulated white cold-chain medicine crate (≈ 0.6 × 0.4 m): rounded white box, a lid seam with a bright blue strap seal and a round
    // blue seal tag on the front. Carried in BOTH hands (carry_front / carry_heavy: it sits level between the fists); free `prop` = on
    // its foot. No text.
    {
      const crate = (G, o, x, y) => {
        const c = o.color || "#f4f5f2", seal = o.seal || "#1e7bff", T = (d) => d.replace(/(-?\d+\.?\d*),(-?\d+\.?\d*)/g, (m0, a, b) => `${n2(+a + x)},${n2(+b + y)}`);
        ink(G, T("M-10,-12.4 C-10,-13 -9.6,-13.4 -9,-13.4 L9,-13.4 C9.6,-13.4 10,-13 10,-12.4 L10,-0.6 C10,0 9.6,0.4 9,0.4 L-9,0.4 C-9.6,0.4 -10,0 -10,-0.6 Z"), c, 0.95);
        el("path", { d: T("M-9.4,-1.6 L9.4,-1.6 L9.4,-0.4 L-9.4,-0.4 Z"), fill: shadeOf(c, 0.86) }, G);
        line(G, T("M-10,-10.2 L10,-10.2"), shadeOf(c, 0.7), 0.6); // the lid seam
        if (o.lid !== false) ink(G, T("M-8.6,-13.4 L-7.2,-14.6 L7.2,-14.6 L8.6,-13.4 Z"), shadeOf(c, 0.93), 0.6);
        // the blue strap over the lid seam + the round seal tag on the front
        if (!o.broken) { ink(G, T("M-1.1,-14.6 L1.1,-14.6 L1.1,-7.8 L-1.1,-7.8 Z"), seal, 0.5); ink(G, T("M-2,-8.6 C-2,-10 2,-10 2,-8.6 C2,-7.2 -2,-7.2 -2,-8.6 Z"), seal, 0.55); line(G, T("M-0.8,-9.2 L0.6,-9.4"), "#bcd8ff", 0.45); }
        else { ink(G, T("M-1.1,-14.6 L1.1,-14.6 L1.1,-11.2 L-1.1,-11.6 Z"), seal, 0.5); ink(G, T("M1.4,-9.6 C1,-10.6 3.4,-10.8 3.8,-9.6 C4.2,-8.2 2,-7.6 1.4,-9.6 Z"), seal, 0.5); ink(G, T("M-1.6,-8.4 L-0.4,-6.6 L-1.4,-4.2 L-2.4,-4.4 L-1.6,-6.4 Z"), seal, 0.5); }
        if (o.label !== false) {
          if (o.label === "torn") el("path", { d: T("M3.6,-6.6 L8.4,-6.6 L8.2,-2.8 L4.4,-2.6 L3.8,-3.6 Z"), fill: shadeOf(c, 0.9) }, G);
          else { ink(G, T("M3.4,-6.8 L8.6,-6.8 L8.6,-2.6 L3.4,-2.6 Z"), "#ffffff", 0.45); line(G, T("M4.2,-5.8 L4.2,-4 M4.8,-5.8 L4.8,-4 M5.6,-5.8 L5.6,-4 M6.1,-5.8 L6.1,-4 M6.9,-5.8 L6.9,-4 M7.6,-5.8 L7.6,-4"), "#2b2b2b", 0.35); line(G, T("M4.2,-3.3 L7.8,-3.3"), "#9aa0a6", 0.3); }
        }
        if (o.cracked) line(G, T("M-6.4,-10 L-5.6,-7.8 L-6.8,-5.6 L-5.8,-3.4 L-6.6,-1.2"), "#3a3d42", 0.6);
      };
      PROPS.cold_crate = (g, o) => {
        o = o || {};
        const free = o.type === "prop";
        if (free) {
          const st = o.stack, cols = Array.isArray(st) ? st[0] : 1, rows = Array.isArray(st) ? st[1] : st || 1;
          for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) crate(g, { ...o, lid: r === rows - 1 ? o.lid : false }, (k - (cols - 1) / 2) * 20.4, -r * 14);
          return;
        }
        const G = el("g", {}, g);
        crate(G, o, 0, 9);
        g.__place = (J, st, pr) => { const q = lerpP(J.hand[0], J.hand[1], 0.5); g.setAttribute("transform", `translate(${P(q)}) rotate(${n2((pr && pr.rot) || 0)}) scale(${n2((pr && pr.scale) || 1)})`); return true; };
      };
      // PROP ship_label { color? (#ffffff), torn?: true } — the white shipping label torn off a crate: a barcode block + three grey
      // address lines (no legible text: the words go on an insert / paper close-up), held up by its edge (upright).
      PROPS.ship_label = (g, o) => {
        const c = (o && o.color) || "#ffffff", torn = o && o.torn !== false;
        ink(g, torn ? "M-0.8,-9 L8.4,-9 L8.4,-1.4 L7.4,-0.6 L6.6,-1.6 L5.4,-0.4 L4.4,-1.4 L3,-0.4 L2,-1.4 L0.6,-0.6 L-0.8,-1.4 Z" : "M-0.8,-9 L8.4,-9 L8.4,-0.6 L-0.8,-0.6 Z", c, 0.6);
        line(g, "M0.4,-8 L0.4,-5.6 M1,-8 L1,-5.6 M1.8,-8 L1.8,-5.6 M2.3,-8 L2.3,-5.6 M3.1,-8 L3.1,-5.6 M3.9,-8 L3.9,-5.6 M4.4,-8 L4.4,-5.6 M5.2,-8 L5.2,-5.6", "#1d1e20", 0.38);
        line(g, "M0.4,-4.4 L7.2,-4.4 M0.4,-3.2 L6,-3.2 M0.4,-2 L6.8,-2", "#8e959b", 0.32);
      };
      PROP_UPRIGHT.add("ship_label");
      // tablet { case: "<colour>" } — a rugged black case round the tablet (the silver flight-bag tablet: color "#c9ced3", case
      // "#18191b"); without `case` unchanged.
      const t0 = PROPS.tablet;
      PROPS.tablet = (g, o) => {
        if (o && o.case) { ink(g, "M-2.6,0.4 L14,0.4 L14,-21 L-2.6,-21 Z", o.case, 0.9); el("path", { d: "M-2.2,-12 L-2.2,-8 M13.6,-12 L13.6,-8", stroke: shadeOf(o.case, 1.8), "stroke-width": 0.6 }, g); }
        t0(g, o);
      };
    }

    // ================================================================ 9. FACEWEAR gas_mask
    // { type: "gas_mask", color? (#2a2c30), filter? } — a black half-face respirator over the nose and mouth (the eyes stay free) with a
    // round filter canister at the front and a thin head strap (the talking mouth is hidden under it).
    FACEWEAR.gas_mask = {
      side: "M1.2,0.6 C5,0 9.6,0.8 11,2.6 C11.8,5.4 10.6,8.6 7.6,9.6 C4.6,10.2 2,9.2 0.8,7 C0.2,4.8 0.4,2.4 1.2,0.6 Z M9.6,6 C9.6,3.8 12.6,3.4 14.2,4.6 C15.8,6 15.4,9 13.4,9.6 C11.4,10.2 9.6,8.6 9.6,6 Z M1,2.2 L-9.6,-0.2 M0.8,6.6 L-9.2,4.4",
      front: "M-6.6,1 C-3,-0.6 3,-0.6 6.6,1 C7.4,5 4.6,9.4 0,9.6 C-4.6,9.4 -7.4,5 -6.6,1 Z M-3.2,7.4 C-3.2,5.2 3.2,5.2 3.2,7.4 C3.2,9.8 -3.2,9.8 -3.2,7.4 Z M-6.6,2 L-10.4,0.6 M6.6,2 L10.4,0.6",
      back: "M-10,0.6 C-4,2.6 4,2.6 10,0.6 M-9.6,4.6 C-4,6.2 4,6.2 9.6,4.6",
      fill: "#2a2c30", strokeW: 0.8,
    };
  }
  // ---- H2-E036 engine pass A END (rig)
  // ---- H2-E036 engine pass B (SWAT set pieces, 2026-11-15) — guide/cast-items.md "H2-E036 pass B props": new props only (braid_cut,
  // scissors, headset). Nothing old changes.
  {
    const ink = (g, d, fill, w, extra) => el("path", { d, fill: fill ?? "none", stroke: INK, "stroke-width": w ?? 0.8, "stroke-linejoin": "round", "stroke-linecap": "round", ...(extra || {}) }, g);
    const line = (g, d, col, w) => el("path", { d, fill: "none", stroke: col, "stroke-width": w, "stroke-linecap": "round", "stroke-linejoin": "round" }, g);
    // PROP braid_cut { color? (#1b1b1d black), band? (#c8322b: the hair tie at the cut end), len? (22), lying?: true } — a long plait cut
    // off at the top: held by the cut end it hangs straight down from the fist (the barber's chair, Day 43); `lying` = on the floor.
    PROPS.braid_cut = (g, o) => {
      o = o || {}; const c = o.color || "#1b1b1d", L = o.len ?? 22, G = el("g", o.lying ? { transform: "rotate(-90)" } : {}, g);
      let d = "M-1.6,0 "; const n = 6, seg = (L - 3) / n;
      for (let i = 0; i < n; i++) { const y0 = 1.5 + i * seg, y1 = y0 + seg, w = 2.1 - i * 0.18; d += `C${n2(-w - 0.6)},${n2(y0 + seg * 0.3)} ${n2(-w - 0.6)},${n2(y0 + seg * 0.7)} ${n2(-w * 0.5)},${n2(y1)} `; }
      d += `L0,${n2(L + 2.4)} L${n2(0.5)},${n2(L - 0.2)} `;
      for (let i = n - 1; i >= 0; i--) { const y0 = 1.5 + i * seg, w = 2.1 - i * 0.18; d += `C${n2(w + 0.6)},${n2(y0 + seg * 0.7)} ${n2(w + 0.6)},${n2(y0 + seg * 0.3)} ${n2(i ? w * 0.5 : 1.6)},${n2(y0)} `; }
      d += "Z"; ink(G, d, c, 0.7);
      let ch = ""; for (let i = 1; i < n; i++) { const y = 1.5 + i * seg; ch += `M-1.2,${n2(y - 0.8)} L0,${n2(y)} L1.2,${n2(y - 0.8)} `; }
      line(G, ch, shadeOf(c, 2.6), 0.4);
      ink(G, "M-1.8,-0.6 L1.8,-0.6 L1.8,1.6 L-1.8,1.6 Z", o.band || "#c8322b", 0.5); // the tie at the cut end
      line(G, "M-1.4,-0.6 L-1.8,-1.8 M-0.4,-0.6 L-0.5,-2.1 M0.6,-0.6 L0.8,-2 M1.5,-0.6 L1.9,-1.7", c, 0.6); // the cut bristles
    };
    // PROP scissors { color? (#c9ced3 steel), handles? (#1b1b1d), open?: 0..1 (the blades apart), lying?: true } — barber's scissors held
    // by the finger rings, blades pointing up out of the fist.
    PROPS.scissors = (g, o) => {
      o = o || {}; const op = Math.max(0, Math.min(1, +o.open || 0)), a = 4 + op * 16, G = el("g", o.lying ? { transform: "rotate(90)" } : {}, g);
      for (const sd of [-1, 1]) {
        const B = el("g", { transform: `rotate(${n2(sd * a / 2)})` }, G);
        ink(B, `M${n2(sd * 0.2)},-1 L${n2(sd * 1.1)},-1 L${n2(sd * 0.3)},-12.5 L${n2(sd * 0.05)},-12 Z`, o.color || "#c9ced3", 0.5);
        ink(B, `M${n2(sd * 1.4)},2.6 m-1.3,0 a1.3,1.3 0 1,0 2.6,0 a1.3,1.3 0 1,0 -2.6,0 M${n2(sd * 0.4)},-0.6 L${n2(sd * 1.2)},1.4`, "none", 0.9, { stroke: o.handles || "#1b1b1d" });
      }
      el("circle", { cx: 0, cy: -1, r: 0.45, fill: "#6d7378" }, G);
    };
    PROP_UPRIGHT.add("scissors");
    // PROP headset { color? (#1d1e20), lying?: true (default as a free prop: on the road, the boom mic bent out) } — a radio headset:
    // the band, one ear cup with its pad, the boom mic and a short coiled cord end (Hale's, left on the road, Day 60).
    PROPS.headset = (g, o) => {
      o = o || {}; const c = o.color || "#1d1e20";
      line(g, "M-6.2,-0.6 C-6,-7.4 4.6,-8 5.6,-1.6", INK, 2.2); line(g, "M-6.2,-0.6 C-6,-7.4 4.6,-8 5.6,-1.6", "#3a3d41", 1.1);
      ink(g, "M3.2,-2.6 C3.2,-4.4 7.8,-4.4 7.8,-2.6 L7.8,0.6 C7.8,2.4 3.2,2.4 3.2,0.6 Z", c, 0.7);
      ink(g, "M-8.2,-2 C-8.2,-3.2 -4.4,-3.2 -4.4,-2 L-4.4,0.4 C-4.4,1.6 -8.2,1.6 -8.2,0.4 Z", "#4a4e53", 0.6);
      line(g, "M5.4,0.8 C2.4,2.8 -0.6,2.6 -2.6,1.2", INK, 0.9); ink(g, "M-3.8,0.4 L-2,0.4 L-2,2 L-3.8,2 Z", c, 0.5); // the boom + mic
      line(g, "M7.8,-0.4 C9.4,0.4 9.6,1.6 10.8,1.4 C11.8,1.2 11.6,2.6 12.8,2.6", "#2a2c2f", 0.7); // the cord end
    };
  }
  // ---- H2-E036 engine pass B END (rig)
  // ---- H2-E036 engine pass M14 (melee: halligan / long-bar blows + kicks, 2026-11-18) — guide/fight-variety.md "Motion 14",
  // guide/fight-matrix.md "Motion 14". Additive: new pose names only; the matrix offers them ONLY at motion 14 (h2/cast.json
  // `motion: 14`, or a shot's `stage.motion: 14` — stage.js sets MATRIX._shot14 while it mounts that shot). Below 14 every
  // candidates / pickBlow / blowKind answer is exactly the old one.
  if (H2_MATRIX) {
    const M = H2_MATRIX;
    const M14on = () => { const c = typeof window !== "undefined" && window.H2_DATA && window.H2_DATA.cast; return !!((c && c.motion >= 14) || M._shot14); };
    // hand 0 ON the shaft `along` units from the fist (+ toward the head end, − toward the claw), computed from hand 1's arm
    const grip0 = (P, along, elbow) => {
      const J = joints({ ...P, arms: [{ a: 0, e: 0 }, P.arms[1]] }), h = J.hand[1], e = J.elbow[1], l = Math.hypot(h[0] - e[0], h[1] - e[1]) || 1;
      return { ...P, arms: [{ ik: [h[0] + ((h[0] - e[0]) / l) * along, h[1] + ((h[1] - e[1]) / l) * along], elbow: elbow || "down" }, P.arms[1]] };
    };
    const once = (f) => { let c = null; return () => { if (!c) c = f(); return JSON.parse(JSON.stringify(c)); }; };
    // side view facing right, the bar on along hand 1's forearm (its head 31–36 past the fist: the pick points DOWN when the bar
    // points forward, so every level blow drops the pick / adze onto the head). Striking points (len 34, attacker units): hook
    // [69, −79] · overhead [66, −80] · rise [52, −91] · return [60, −75] · spike_down [68, −38] · pick_up [48, −114] · haft (the fist) [26, −78]
    const HP = {
      // 1. HOOK (side): one hand, cocked high behind the head, swung flat into the temple; the off arm flung back, the rear heel turning
      hal_hook_wind: () => ({ lean: -12, bob: 4, ht: -6, legs: [{ ik: [20, 0] }, { ik: [-22, 0] }], arms: [{ a: 70, e: 50 }, { a: 150, e: 105 }] }),
      hal_hook: () => ({ lean: 16, bob: 6, ht: 6, legs: [{ ik: [27, 0] }, { ik: [-14, -6], bend: "fwd" }], arms: [{ a: -40, e: 30 }, { a: 100, e: 2 }] }),
      // 2. OVERHEAD (down): both fists on the shaft, raised straight back over the head, brought down so the pick drops onto the crown
      hal_overhead_wind: once(() => grip0({ lean: -10, bob: 2, ht: -10, legs: [{ ik: [18, 0] }, { ik: [-22, 0] }], arms: [null, { a: 172, e: 36 }] }, -8, "up")),
      hal_overhead: once(() => grip0({ lean: 18, bob: 8, ht: 10, legs: [{ ik: [28, 0] }, { ik: [-26, 0] }], arms: [null, { a: 140, e: -44 }] }, -8, "down")),
      // 3. RISE (up): the hook brought up from low behind the hip under the chin, the body rising onto the rear toes
      hal_rise_wind: () => ({ lean: 22, bob: 14, ht: 12, legs: [{ ik: [22, 0] }, { ik: [-22, 0] }], arms: [{ a: 50, e: 60 }, { a: -40, e: -20 }] }),
      hal_rise: () => ({ lean: -4, bob: 0, ht: -8, legs: [{ ik: [24, 0] }, { ik: [-16, -5], bend: "fwd" }], arms: [{ a: -30, e: 40 }, { a: 62, e: 60 }] }),
      // 4. RETURN (back): the backhand that chains off a forehand — its wind-up IS a forehand's follow-through (the bar low across the
      // body), whipped back out with the chest opened, the off arm thrown back
      hal_return_wind: () => ({ lean: 26, bob: 10, ht: 8, legs: [{ ik: [26, 0] }, { ik: [-20, 0] }], arms: [{ a: 20, e: 30 }, { a: 10, e: -60 }] }),
      hal_return: () => ({ lean: -6, bob: 4, ht: -4, legs: [{ ik: [22, 0] }, { ik: [-24, 0] }], arms: [{ a: -60, e: 20 }, { a: 102, e: -8 }] }),
      // 5. SPIKE DOWN (down, a head BELOW: a stair below, crouching, kneeling): both fists drive the pick steeply down (wind = overhead)
      hal_spike_down: once(() => grip0({ lean: 26, bob: 6, ht: 18, legs: [{ ik: [24, 0] }, { ik: [-24, 0] }], arms: [null, { a: 86, e: -28 }] }, -8, "down")),
      // 6. PICK UP (up, a head a stair ABOVE): one hand, from low, the pick hooked up over the head
      hal_pick_wind: () => ({ lean: 4, bob: 8, ht: 2, legs: [{ ik: [22, 0] }, { ik: [-22, 0] }], arms: [{ a: 50, e: 70 }, { a: -20, e: 40 }] }),
      hal_pick_up: () => ({ lean: 2, bob: 0, ht: -14, legs: [{ ik: [26, 0] }, { ik: [-20, -3], bend: "fwd" }], arms: [{ a: 20, e: 40 }, { a: 140, e: -12 }] }),
      // 7. HAFT (thrust, CLOSE): the bar upright in both fists, the shaft driven into the face of one too close to swing at — its
      // striking point is the fist (reachTip 2): the auto pick offers it only when the head is < 46 units away
      hal_haft_wind: once(() => grip0({ lean: -8, bob: 4, ht: -4, legs: [{ ik: [18, 0] }, { ik: [-22, 0] }], arms: [null, { a: 30, e: 140 }], reachTip: 2 }, 13, "down")),
      hal_haft: once(() => grip0({ lean: 18, bob: 6, ht: 6, legs: [{ ik: [28, 0] }, { ik: [-24, 0] }], arms: [null, { a: 78, e: 92 }], reachTip: 2 }, 13, "down")),
    };
    // kicks with a bar in hand 1 (motion 14): the kick's legs, the bar arm cocked high (raised for the head blow that follows), the
    // off arm out for balance — stage.js swaps a kick for its hk_* twin when its kicker holds a long bar
    const KICK = ["front_kick_load", "front_kick", "push_kick", "side_kick_load", "side_kick", "back_kick_load", "back_kick"];
    for (const k of KICK) if (POSE[k]) HP["hk_" + k] = () => { const P = POSE[k](), back = /^back/.test(k); return { ...P, arms: [{ a: back ? 40 : 64, e: back ? 70 : 50 }, { a: back ? 120 : 150, e: back ? 60 : 40 }] }; };
    for (const k in HP) { if (POSE[k]) throw new Error("H2 rig: motion-14 pose name taken: " + k); POSE[k] = HP[k]; }
    // [pose, wind, kind, close?] — the bar family's extra head blows at motion 14 (a long bar: len ≥ 30 — halligan, pry bar, steel bar, axe)
    const HAL = [["hal_hook", "hal_hook_wind", "side"], ["hal_overhead", "hal_overhead_wind", "down"], ["hal_rise", "hal_rise_wind", "up"], ["hal_return", "hal_return_wind", "back"],
      ["hal_spike_down", "hal_overhead_wind", "down"], ["hal_pick_up", "hal_pick_wind", "up"], ["hal_haft", "hal_haft_wind", "thrust", 1]];
    const K14 = {}; for (const [pz, , k] of HAL) { K14[pz] = k; if (!M.FAMILY_OF[pz]) M.FAMILY_OF[pz] = "bar"; }
    const longBar = (fam, len) => fam === "bar" && len != null && len >= 30;
    const cand0 = M.candidates, pick0 = M.pickBlow, kind0 = M.blowKind;
    // + the HAL blows within `tol` of the head (the close haft only with o.close: the auto pick sets it for a head < 46 units away)
    M.candidates = (fam, headY, tol = 13, len, o) => {
      const L = cand0(fam, headY, tol, len);
      if (!M14on() || !longBar(fam, len)) return L;
      for (const [pz, w, k, close] of HAL) { if (close && !(o && o.close)) continue; const sp = M.strikePoint(pz, "bar", len), d = Math.abs(sp[1] - headY); if (d <= tol) L.push({ pose: pz, wind: w, kind: k, sp, d, ...(close ? { close: true } : {}) }); }
      return L;
    };
    // the high / low ends of the family: pick_up (a head a stair above) and spike_down (one below) when nearer than the old blows
    M.pickBlow = (type, headY, o = {}) => {
      const b = pick0(type, headY, o), W = type ? M.WEAPON[type] : null;
      if (!b || !M14on() || o.lying || !W || !longBar(W.fam, W.len)) return b;
      let best = b;
      for (const [pz, w] of [["hal_pick_up", "hal_pick_wind"], ["hal_spike_down", "hal_overhead_wind"]]) { const sp = M.strikePoint(pz, "bar", W.len), d = Math.abs(sp[1] - headY); if (d < best.off) best = { ...b, pose: pz, wind: w, sp, off: d }; }
      return best;
    };
    M.blowKind = (pose) => K14[String(pose || "").split("~")[0]] || kind0(pose);
    // stage.js: the kicker's twin with the bar cocked (null = keep the pose)
    const kickBar = (pose) => (typeof pose === "string" && KICK.includes(pose) && POSE["hk_" + pose] ? "hk_" + pose : null);
    M.M14 = { on: M14on, HAL, KICK, kickBar, longBar };
  }
  // ---- H2-E036 engine pass M14 END (rig)
  // ---- H2-E037 engine pass A (electrician items, 2026-11-17) — guide/cast-items.md "H2-E037 items". Additive: a new `look` on an
  // existing prop and new names only (nothing drawn before changes).
  {
    // PROP halligan { look: "bender" } — the electrician's CONDUIT BENDER: a metre-long steel pipe handle (rubber grip cap at the butt)
    // with a curved cast-iron SHOE at the far end (a crescent along the bend + a hook lip at its tip, a short heel behind the shaft).
    // Same frame, same reach as the halligan (fight matrix bar family, len 34, every motion-14 long-bar blow): only the drawing differs.
    const ink = (g, d, fill, w, extra) => el("path", { d, fill: fill ?? "none", stroke: INK, "stroke-width": w ?? 0.8, "stroke-linejoin": "round", "stroke-linecap": "round", ...(extra || {}) }, g);
    const line = (g, d, col, w, extra) => el("path", { d, fill: "none", stroke: col, "stroke-width": w, "stroke-linecap": "round", "stroke-linejoin": "round", ...(extra || {}) }, g);
    const fpath = (g, d, fill, sw, extra) => el("path", { d, fill, stroke: sw ? INK : "none", "stroke-width": sw ?? 0.8, "stroke-linejoin": "round", ...(extra || {}) }, g);
    const halC = PROPS.halligan;
    const benderDraw = (g, o) => {
      const c = (o && o.color) || "#8e959b", iron = (o && o.shoe) || "#4d5359", G = o && o.lying ? el("g", { transform: "translate(-12,-1.6) rotate(-90)" }, g) : g;
      const shaft = "M0,-9.4 L0,30.4";
      line(G, shaft, INK, 3.4); line(G, shaft, c, 1.9);
      line(G, "M0.45,-6 L0.45,28.6", "#cfd5da", 0.45); // shine
      ink(G, "M-1.9,-11.2 L1.9,-11.2 L1.9,-7.2 L-1.9,-7.2 Z", "#24272b", 0.7); // the rubber grip cap at the butt
      ink(G, "M-1.7,26.6 L1.7,26.6 L1.7,30.2 L-1.7,30.2 Z", shadeOf(iron, 0.8), 0.7); // the shoe's socket on the pipe
      ink(G, "M-1.6,27.4 C5.6,27.2 11,30.6 11.8,37.2 L8.8,37.8 C8.2,33.4 4.2,30.6 -1.6,30.6 Z", iron, 0.8); // the curved shoe
      ink(G, "M8.8,37.8 L11.8,37.2 L11.6,40 L9.4,39.6 Z", iron, 0.7); // the hook lip at the shoe's tip
      ink(G, "M-1.6,27.4 L-4.8,28.8 L-4.4,31.2 L-1.6,30.6 Z", iron, 0.7); // the heel
      line(G, "M1.4,28.6 C5.6,28.8 9.4,31.4 10.4,36", "#8c949b", 0.45); // the groove
    };
    PROPS.halligan = (g, o) => (o && o.look === "bender" ? benderDraw(g, o) : halC(g, o));
    // PROP padlock { color? } — the body colour (default brass, unchanged): Hollis's red lockout padlock = { type: "padlock", color: "#c8302a" }
    const padC = PROPS.padlock;
    PROPS.padlock = (g, o) => {
      const r = padC(g, o);
      if (o && o.color) { const body = g.querySelector && g.querySelector("rect"); if (body) body.setAttribute("fill", o.color); const sh = g.lastChild; if (sh && sh.getAttribute && sh.getAttribute("stroke") === "#f3d27a") sh.setAttribute("stroke", shadeOf(o.color, 1.35)); }
      return r;
    };

    // HEADWEAR cowboy_hat { color? (#7a5230) } — the stunt-show cowboy hat: a creased crown and a wide brim curled up at both sides.
    // One solid colour, no band (look rule 5.9). Nonzero fill so the crown over the brim stays solid.
    HEADWEAR.cowboy_hat = {
      fill: "#7a5230", fillRule: "nonzero",
      side: "M-7.6,-8.6 C-8.2,-14.6 -4.2,-17.8 0.4,-16.4 C4.2,-17.8 8.4,-15 7.8,-8.6 Z M-15.4,-10.6 C-13,-8.2 -8,-7.8 0,-8 C8,-7.8 13,-8.2 15.4,-10.6 C14,-6.6 8,-6 0,-6.2 C-8,-6 -14,-6.6 -15.4,-10.6 Z",
      front: "M-7.4,-8.4 C-8,-14 -6,-17.2 -2.4,-17.2 L0,-15.8 L2.4,-17.2 C6,-17.2 8,-14 7.4,-8.4 Z M-16,-11.6 C-13.6,-7.8 -8,-7.2 0,-7.2 C8,-7.2 13.6,-7.8 16,-11.6 C15.6,-6.6 9,-4.8 0,-4.8 C-9,-4.8 -15.6,-6.6 -16,-11.6 Z",
      back: "M-7.4,-8.4 C-8,-14 -6,-17.2 -2.4,-17.2 L0,-15.8 L2.4,-17.2 C6,-17.2 8,-14 7.4,-8.4 Z M-16,-11.6 C-13.6,-7.8 -8,-7.2 0,-7.2 C8,-7.2 13.6,-7.8 16,-11.6 C15.6,-6.6 9,-4.8 0,-4.8 C-9,-4.8 -15.6,-6.6 -16,-11.6 Z",
    };

    // ---- MASCOT LUMO (the firefly): HEADWEAR firefly_head + PROP firefly_head. The suit = BODY fox_suit { color: "#4c8c3c",
    // bib: "#f2d23c" } (green body, yellow chest point, the tail's tip yellow = the glowing tail). Colours: yellow #f2d23c, dark #1b1b1d.
    const FF = { y: "#f2d23c", d: "#1b1b1d", w: "#ffffff" };
    // a fuzzy (scalloped) circle: n bumps round radius r
    const fuzz = (cx, cy, r, n) => {
      let d = "";
      for (let k = 0; k <= n; k++) {
        const a = (k / n) * Math.PI * 2, p = [cx + r * Math.cos(a), cy + r * Math.sin(a)];
        if (k === 0) { d = `M${n2(p[0])},${n2(p[1])}`; continue; }
        const am = ((k - 0.5) / n) * Math.PI * 2, q = [cx + (r + 1.7) * Math.cos(am), cy + (r + 1.7) * Math.sin(am)];
        d += ` Q${n2(q[0])},${n2(q[1])} ${n2(p[0])},${n2(p[1])}`;
      }
      return d + " Z";
    };
    const BALL = fuzz(0, -3, 14.2, 22);
    // parts per view: [d, fill key, strokeW]
    const FFHEAD = {
      side: [
        [BALL, "y", 1.3],
        ["M-2,-16.4 C-3,-21 -5.4,-25 -8.6,-27.6", "none", 1.1], [ell(-9.2, -28.2, 2.3, 2.3), "y", 0.9],
        ["M3,-16.6 C3.4,-21.2 2.6,-25.4 0.8,-28.8", "none", 1.1], [ell(0.6, -29.6, 2.3, 2.3), "y", 0.9],
        [ell(7.4, -4, 3.2, 4.6), "d", 0.6], [ell(8.4, -5.6, 0.9, 1.2), "w", 0],
        ["M8.4,4.4 Q10.6,6.2 12.6,4.2", "none", 0.85],
      ],
      front: [
        [BALL, "y", 1.3],
        ["M-3.4,-16.4 C-5.4,-20.6 -7.6,-24 -10.4,-26.4", "none", 1.1], [ell(-11, -27, 2.3, 2.3), "y", 0.9],
        ["M3.4,-16.4 C5.4,-20.6 7.6,-24 10.4,-26.4", "none", 1.1], [ell(11, -27, 2.3, 2.3), "y", 0.9],
        [ell(-5.2, -3.6, 3.4, 4.8) + " " + ell(5.2, -3.6, 3.4, 4.8), "d", 0.6], [ell(-4.2, -5.4, 0.95, 1.25) + " " + ell(6.2, -5.4, 0.95, 1.25), "w", 0],
        ["M-4.4,4.6 Q0,8.4 4.4,4.6", "none", 0.85],
      ],
      back: [
        [BALL, "y", 1.3],
        ["M-3.4,-16.4 C-5.4,-20.6 -7.6,-24 -10.4,-26.4", "none", 1.1], [ell(-11, -27, 2.3, 2.3), "y", 0.9],
        ["M3.4,-16.4 C5.4,-20.6 7.6,-24 10.4,-26.4", "none", 1.1], [ell(11, -27, 2.3, 2.3), "y", 0.9],
      ],
    };
    const ffCol = (k, o) => (k === "y" ? (o && o.color) || FF.y : k === "d" ? FF.d : k === "w" ? FF.w : "none");
    const ffEls = (g) => Array.from({ length: 8 }, () => el("path", { stroke: INK, "stroke-linejoin": "round", "stroke-linecap": "round" }, g));
    const ffDraw = (els, view, o) => { const parts = FFHEAD[view] || FFHEAD.side; els.forEach((e, i) => { const p = parts[i]; if (!p) { e.setAttribute("d", ""); return; } e.setAttribute("d", p[0]); e.setAttribute("fill", ffCol(p[1], o)); e.setAttribute("stroke-width", p[2]); e.setAttribute("stroke", p[2] ? INK : "none"); }); };
    // HEADWEAR firefly_head { color? } — worn over the whole stick head (the dot face hidden); details per view from the init hook.
    HEADWEAR.firefly_head = { fill: FF.y, side: BALL, front: BALL, back: BALL };
    HEADWEAR.firefly_head.init = (F, w, i) => {
      const g = el("g", {}); const ref = F.wear[i]; if (ref && ref.nextSibling) F.head.insertBefore(g, ref.nextSibling); else F.head.appendChild(g);
      const els = ffEls(g); let last = null, lh = "";
      (F.hooks ||= []).push((view) => { if ((F.lieHat || "") !== lh) { lh = F.lieHat || ""; if (lh) g.setAttribute("transform", lh); else g.removeAttribute("transform"); } if (view === last) return; last = view; ffDraw(els, view, w); els[0].setAttribute("d", ""); });
    };
    // PROP firefly_head { color?, lying?, sit?, float?, worn?, rope? } — the costume head as a thing.
    //   held (default): in both hands in front of the chest (pose hold_head_big; origin = hand 1).
    //   sit: true — standing upright on a shelf / the floor, face forward (origin = its bottom): the costume-tunnel shelves (other mascot
    //     heads = the same with another `color`).
    //   lying: true — tipped on its side on the floor (origin = the floor).
    //   float: true — bobbing in water, face up to the sky, the lower third under a dark water line (origin = the water line); rope: true
    //     adds a short cord from its top to the left (tied to a boat rail: put the prop's origin next to the rail).
    //   worn: true — drawn ON the wearer's head (as fox_head worn).
    PROPS.firefly_head = (g, o) => {
      o = o || {};
      if (o.sit) { const k = el("g", { transform: "translate(0,-12.6) scale(0.82)" }, g); el("ellipse", { cx: 0, cy: 12.8, rx: 11, ry: 1.6, fill: "#000", opacity: 0.18 }, g); ffDraw(ffEls(k), "front", o); return; }
      if (o.lying) { const k = el("g", { transform: "translate(0,-12.4) rotate(-78) scale(0.9)" }, g); el("ellipse", { cx: 0, cy: 0, rx: 15, ry: 1.8, fill: "#000", opacity: 0.2 }, g); ffDraw(ffEls(k), "side", o); return; }
      if (o.float) {
        const k = el("g", { transform: "translate(0,-6) rotate(-62) scale(0.86)" }, g); ffDraw(ffEls(k), "front", o);
        // the water over its lower part: `water` = its colour (match the plate's water), `water: false` = only the ripple line
        // (the head's lower part then needs an occluder / the plate's own water in front)
        if (o.water !== false) fpath(g, "M-16,0.4 C-10,-1.4 -4,1.6 2,0 C8,-1.6 12,1.2 17,0 L17,7 L-16,7 Z", o.water || "#2c4656", 0, o.waterOpacity != null ? { "fill-opacity": o.waterOpacity } : undefined);
        line(g, "M-14,0.2 C-9,-1.2 -4,1.4 2,-0.2 C7,-1.4 11,1 15.6,-0.2", "#9fc0cf", 0.6);
        if (o.rope) line(g, "M-4,-16 C-10,-20 -16,-19 -22,-15", "#cfc6ae", 0.9);
        return;
      }
      const hand = el("g", {}, g), hk = el("g", { transform: "translate(3,-5) scale(0.9)" }, hand); ffDraw(ffEls(hk), "side", o);
      const fig = g.parentNode && g.parentNode.parentNode; let front = null, fe = null, fview = null;
      if (fig) { front = el("g", {}); const head = g.parentNode.nextSibling; fig.insertBefore(front, head && head.nextSibling ? head.nextSibling : null); fe = ffEls(front); g.__front = front; }
      g.__place = (J, st, pr) => {
        const cur = pr || o, i = cur.hand ?? 1, h = J.hand[i];
        if (cur.worn && front) {
          hand.setAttribute("opacity", 0); front.setAttribute("opacity", 1);
          if (J.view !== fview) { fview = J.view; ffDraw(fe, J.view || "side", o); }
          front.setAttribute("transform", `translate(${P(J.head.c)}) rotate(${n2(J.head.ang)})`);
        } else { hand.setAttribute("opacity", 1); if (front) front.setAttribute("opacity", 0); }
        g.setAttribute("transform", `translate(${P(h)}) rotate(${n2(cur.rot || 0)}) scale(${n2(cur.scale || 1)})`);
        return true;
      };
    };
  }
  // ---- H2-E037 engine pass A END (rig)
  // ---- H2-E020 engine pass A (Morrow Park robotics factory items, 2026-11-18) — guide/cast-items.md "H2-E020 Morrow Park items".
  // Additive only: two `look` options on PROPS.halligan (`fence_post`, `torque_wrench`) + BODY/PROP `teach_pendant` + PROP `multimeter`.
  {
    const ink = (g, d, fill, w, extra) => el("path", { d, fill: fill ?? "none", stroke: INK, "stroke-width": w ?? 0.8, "stroke-linejoin": "round", "stroke-linecap": "round", ...(extra || {}) }, g);
    const line = (g, d, col, w, extra) => el("path", { d, fill: "none", stroke: col, "stroke-width": w, "stroke-linecap": "round", "stroke-linejoin": "round", ...(extra || {}) }, g);
    const halPrev = PROPS.halligan;
    // PROP halligan { look: "fence_post" } — the intern's 1 m square extruded aluminium profile post from a robot cell fence,
    // grooved along its faces with a wrenched base bracket tab at the far end (bar family, len 34, motion-14 long-bar blows).
    const fencePostDraw = (g, o) => {
      const c = (o && o.color) || "#ced5dc", slot = shadeOf(c, 0.58), G = o && o.lying ? el("g", { transform: "translate(-12,-1.8) rotate(-90)" }, g) : g;
      ink(G, "M-1.85,-10.2 L1.85,-10.2 L1.85,34.2 L-1.85,34.2 Z", c, 0.85); // square extruded aluminium bar
      line(G, "M-0.95,-9.6 L-0.95,33.6", "#eef2f6", 0.5); // edge highlight
      line(G, "M0.35,-9.6 L0.35,33.6", slot, 0.65); // T-slot groove down the face
      ink(G, "M-2.05,-10.8 L2.05,-10.8 L2.05,-9.4 L-2.05,-9.4 Z", "#2a2d32", 0.65); // black plastic end cap at the butt
      ink(G, "M-2.2,32.6 L3.6,32.6 L3.2,34.6 L-2.2,34.6 Z", shadeOf(c, 0.82), 0.75); // sheared base bracket lug at the striking end
    };
    // PROP halligan { look: "torque_wrench" } — Juno's long steel torque wrench with a black knurled grip, silver micrometer collar,
    // steel shaft and teardrop ratchet head with a square drive lug (bar family, len 34, motion-14 long-bar blows).
    const torqueWrenchDraw = (g, o) => {
      const c = (o && o.color) || "#bcc4cc", head = "#6c747c", grip = "#1e2126", G = o && o.lying ? el("g", { transform: "translate(-12,-1.6) rotate(-90)" }, g) : g;
      const shaft = "M-1.6,-1.6 L0,-1.6 M0,-1.6 L0,29.6";
      line(G, "M0,-1.6 L0,29.6", INK, 3.2); line(G, "M0,-1.6 L0,29.6", c, 1.8);
      line(G, "M0.4,-1 L0.4,28.8", "#e8edf2", 0.45);
      ink(G, "M-1.8,-11.2 L1.8,-11.2 L1.8,-2.2 L-1.8,-2.2 Z", grip, 0.8); // black knurled handle
      line(G, "M-1.1,-9.6 L1.1,-9.6 M-1.1,-7.6 L1.1,-7.6 M-1.1,-5.6 L1.1,-5.6 M-1.1,-3.8 L1.1,-3.8", "#484e56", 0.45);
      ink(G, "M-2.0,-2.2 L2.0,-2.2 L2.0,-0.4 L-2.0,-0.4 Z", "#dde3e8", 0.65); // micrometer lock collar
      ink(G, "M-2.3,29.2 C-2.6,32.8 -1.5,34.8 0,34.8 C1.5,34.8 2.6,32.8 2.3,29.2 Z", head, 0.85); // teardrop ratchet head
      ink(G, "M2.1,30.8 L4.1,30.8 L4.1,33.1 L2.1,33.1 Z", "#23262b", 0.65); // 1/2-inch square drive lug
      el("circle", { cx: 0, cy: 32.1, r: 0.9, fill: "#3b4046", stroke: INK, "stroke-width": 0.45 }, G);
    };
    PROPS.halligan = (g, o) => (o && o.look === "fence_post" ? fencePostDraw(g, o) : o && o.look === "torque_wrench" ? torqueWrenchDraw(g, o) : halPrev(g, o));

    // BODY teach_pendant { color? (#8f969e), cord? (#282b30), lit?: true } — Ansel's grey handheld robot teach pendant on a neck strap,
    // with a glowing pale-cyan screen and a bright red emergency stop button; hidden while a teach_pendant prop is held.
    BODY.teach_pendant = {
      over: true,
      make: (F, a, g) => ({
        cord: el("path", { fill: "none", stroke: a.cord || "#282b30", "stroke-width": 0.95, "stroke-linecap": "round", "stroke-linejoin": "round" }, g),
        box: el("path", { fill: a.color || "#8f969e", stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g),
        scr: el("path", { fill: a.lit === false ? "#2b333a" : "#8ee0f5", stroke: INK, "stroke-width": 0.5, "stroke-linejoin": "round" }, g),
        stop: el("circle", { r: 1.05, fill: "#db2c24", stroke: INK, "stroke-width": 0.5 }, g),
      }),
      draw: (o, J, a, st, F) => {
        const held = F && ((F.prop && F.prop.type === "teach_pendant") || (F.prop2 && F.prop2.type === "teach_pendant"));
        const n = J.neck, u = J.up, perp = [-u[1], u[0]], side = J.view === "side";
        if (J.view === "back" || held) {
          o.cord.setAttribute("d", held && J.view !== "back" ? "" : `M${P(add(n, [-4, 0.4]))} Q${P(add(n, [0, -1.6]))} ${P(add(n, [4, 0.4]))}`);
          o.box.setAttribute("d", ""); o.scr.setAttribute("d", ""); o.stop.setAttribute("opacity", 0);
          return;
        }
        o.stop.setAttribute("opacity", 1);
        const tip = add(add(J.sh, mul(u, -10.2)), mul(perp, side ? 5.8 : 0.4));
        let ang = 0;
        if (st && st.sec) ang = Math.max(-22, Math.min(22, side ? 0.8 * ((st.sec.s || 0) + 1.1 * (st.sec.b || 0)) : 0.55 * (st.sec.w || 0)));
        const r = ang * (Math.PI / 180), R = (q) => add(tip, [q[0] * Math.cos(r) - q[1] * Math.sin(r), q[0] * Math.sin(r) + q[1] * Math.cos(r)]);
        const poly = (pts) => `M${pts.map((q) => P(R(q))).join(" L")} Z`;
        o.cord.setAttribute("d", `M${P(add(n, mul(perp, side ? -1.6 : -3.6)))} L${P(tip)} L${P(add(n, mul(perp, side ? 2.8 : 3.6)))}`);
        o.box.setAttribute("d", poly(side ? [[-1.6, 0.8], [2.2, 0.8], [2.2, 7.6], [-1.6, 7.6]] : [[-3.4, 0.8], [3.4, 0.8], [3.4, 7.8], [-3.4, 7.8]]));
        o.scr.setAttribute("d", poly(side ? [[-0.8, 2.0], [1.5, 2.0], [1.5, 5.2], [-0.8, 5.2]] : [[-2.3, 2.1], [2.3, 2.1], [2.3, 5.3], [-2.3, 5.3]]));
        const sp = R(side ? [1.7, 1.1] : [2.7, 1.1]);
        o.stop.setAttribute("cx", n2(sp[0])); o.stop.setAttribute("cy", n2(sp[1]));
      },
    };
    // PROP teach_pendant { color? (#8f969e), lit?: true, lying?: true } — the handheld robot controller held up (screen + red stop button).
    PROP_UPRIGHT.add("teach_pendant");
    PROPS.teach_pendant = (g, o) => {
      const c = (o && o.color) || "#8f969e", scr = o && o.lit === false ? "#2b333a" : "#8ee0f5";
      const G = o && o.lying ? el("g", { transform: "translate(0,-1.8) scale(1,0.58)" }, g) : el("g", { transform: "translate(0,-3.8)" }, g);
      ink(G, "M-4.2,-5.4 L4.2,-5.4 L4.6,4.8 L-4.6,4.8 Z", "#3d4249", 0.75); // side rubber bumpers
      ink(G, "M-3.4,-5.2 L3.4,-5.2 L3.6,4.6 L-3.6,4.6 Z", c, 0.75); // grey housing
      ink(G, "M-2.5,-3.8 L2.5,-3.8 L2.5,0.4 L-2.5,0.4 Z", scr, 0.55); // cyan screen
      line(G, "M-1.7,2.0 L1.7,2.0 M-1.7,3.3 L1.7,3.3", "#43484f", 0.65); // keypad rows
      el("circle", { cx: 3.1, cy: -5.2, r: 1.35, fill: "#db2c24", stroke: INK, "stroke-width": 0.6 }, G); // big red E-stop button
      if (!(o && o.lying)) line(G, "M0,4.8 C0.4,7.8 -1.4,9.6 -0.2,12.2", "#23262b", 0.9); // cable tail
    };
    // PROP multimeter { color? (#f2c424), battery_out?: true, lying?: true } — Juno's small yellow pocket multimeter (Day 55).
    PROP_UPRIGHT.add("multimeter");
    PROPS.multimeter = (g, o) => {
      const c = (o && o.color) || "#f2c424";
      const G = o && o.lying ? el("g", { transform: "translate(0,-1.4) scale(1,0.6)" }, g) : el("g", { transform: "translate(0,-3.2)" }, g);
      ink(G, "M-2.8,-4.4 L2.8,-4.4 L2.8,4.2 L-2.8,4.2 Z", c, 0.75);
      ink(G, "M-2.0,-3.5 L2.0,-3.5 L2.0,-1.2 L-2.0,-1.2 Z", "#5d6b63", 0.5); // LCD
      el("circle", { cx: 0, cy: 1.4, r: 1.35, fill: "#2a2d32", stroke: INK, "stroke-width": 0.5 }, G); // rotary dial
      line(G, "M-1.2,4.2 C-2.4,6.6 -1.8,8.4 -2.8,9.8", "#1d1f22", 0.65);
      line(G, "M1.2,4.2 C2.4,6.6 1.8,8.4 2.8,9.8", "#c8302a", 0.65);
      if (o && o.battery_out) ink(G, "M3.6,-1.6 L5.8,-1.6 L5.8,1.8 L3.6,1.8 Z", "#2b5ea8", 0.55); // 9V block beside it
    };
    // FACEWEAR beard { style: "thick", color? (#e8e5dc) } — Gus's thick bushy full beard + moustache hanging below the chin
    // (scalloped tufts so a white beard on a white head never reads as a flat surgical mask).
    {
      const THICK = {
        side: "M-5.2,-1.2 C-3.2,2.2 0.2,3.0 4.6,2.2 C7.8,1.7 10.6,2.1 11.4,3.5 C11.8,6.2 10.8,9.4 11.2,11.6 C9.6,13.8 8.0,15.6 5.2,15.8 C3.6,14.8 2.4,15.8 0.2,15.0 C-2.4,14.2 -4.2,11.8 -5.0,8.4 C-5.8,5.2 -5.8,1.8 -5.2,-1.2 Z",
        front: "M-10.1,-0.2 C-8.2,1.8 -5.4,2.8 -2.8,2.2 C-1.2,1.8 1.2,1.8 2.8,2.2 C5.4,2.8 8.2,1.8 10.1,-0.2 C11.2,3.8 10.6,8.2 8.8,11.8 C7.6,13.8 5.6,15.2 3.4,14.8 C2.0,16.0 -2.0,16.0 -3.4,14.8 C-5.6,15.2 -7.6,13.8 -8.8,11.8 C-10.6,8.2 -11.2,3.8 -10.1,-0.2 Z",
        back: "",
      };
      const frPrev = FACEWEAR.beard.frame;
      FACEWEAR.beard.frame = (p, w, F, view, ex, gz) => {
        if (frPrev) frPrev(p, w, F, view, ex, gz);
        if (w.style === "thick") { const want = THICK[view] || ""; if (p.getAttribute("d") !== want) p.setAttribute("d", want); }
      };
    }
    // PROP torch { look: "heavy" } — Gus's big black security flashlight along the forearm (flared head + warm lens).
    {
      const torchPrev = PROPS.torch;
      PROPS.torch = (g, o) => {
        if (!o || o.look !== "heavy") return torchPrev(g, o);
        const G = o.lying ? el("g", { transform: "translate(-4,-1.8) rotate(-90)" }, g) : g;
        ink(G, "M-1.7,-4.4 L1.7,-4.4 L1.8,9.8 L-1.8,9.8 Z", "#1d2025", 0.8);
        line(G, "M-1.0,-2.4 L1.0,-2.4 M-1.0,0 L1.0,0 M-1.0,2.4 L1.0,2.4", "#464c54", 0.45);
        ink(G, "M-1.8,9.6 L1.8,9.6 L2.9,13.8 L-2.9,13.8 Z", "#282c33", 0.8);
        ink(G, "M-2.7,13.5 L2.7,13.5 L2.7,14.6 L-2.7,14.6 Z", "#fff0a6", 0.65);
      };
    }
  }
  // ---- H2-E020 engine pass A END (rig)
  // ---- H2-E037 engine pass C (rig, 2026-11-19; guide/everyday-acting.md "Arm in front of the head"): pose `shush` (side view: the
  // near hand's index finger up across the lips, the arm drawn OVER the head, the head dipped a little), `shush_front` (front view),
  // `hand_over_mouth` (the near palm over the mouth: a gasp held in), `hands_over_eyes` (front view, both hands over the eyes).
  {
    const mouthAt = (p, mx, my) => { const J = joints(p), a = J.head.ang * D2R; return [J.head.c[0] + mx * Math.cos(a) - my * Math.sin(a), J.head.c[1] + mx * Math.sin(a) + my * Math.cos(a)]; };
    const C37 = {
      shush: () => { const p = { lean: 2, ht: 5, legs: [{ a: 5, k: 2 }, { a: -4, k: 1 }], arms: [{ a: 8, e: 8 }, { a: 20, e: 120 }] }, m = mouthAt(p, 3.8, 5.4); return { ...p, arms: [p.arms[0], { ik: [m[0] + 2.2, m[1] + 4.6], elbow: "down" }], armFront: 1, finger: [0.6, -8.4] }; },
      shush_front: () => { const p = { view: "front", ht: 3, legs: [{ a: 7, k: 0 }, { a: 7, k: 0 }], arms: [{ a: 14, e: -4 }, { a: 14, e: -4 }] }, m = mouthAt(p, 0, 5.4); return { ...p, arms: [p.arms[0], { ik: [m[0] + 0.4, m[1] + 4.4] }], armFront: 1, finger: [0, -8.4] }; },
      hand_over_mouth: () => { const p = { lean: -2, ht: -4, legs: [{ a: 5, k: 2 }, { a: -6, k: 1 }], arms: [{ a: 10, e: 10 }, { a: 20, e: 120 }] }, m = mouthAt(p, 3.8, 5.4); return { ...p, arms: [p.arms[0], { ik: [m[0] + 1.2, m[1] + 0.6], elbow: "down" }], armFront: 1 }; },
      hands_over_eyes: () => { const p = { view: "front", ht: 6, legs: [{ a: 7, k: 0 }, { a: 7, k: 0 }], arms: [{ a: 14, e: -4 }, { a: 14, e: -4 }] }, a = mouthAt(p, -3.4, -0.6), b = mouthAt(p, 3.4, -0.6); return { ...p, arms: [{ ik: a }, { ik: b }], armFront: "both" }; },
    };
    for (const k in C37) { if (POSE[k]) throw new Error("H2 rig: pose name taken: " + k); POSE[k] = C37[k]; }
  }
  // ---- H2-E037 engine pass C3 (rig, 2026-11-19; guide/cast-items.md "H2-E037 pass C3", guide/fight-matrix.md "Motion 15: the wrench").
  // Additive: PROP wrench { look: "torque" } (the old adjustable wrench unchanged without it), BODY belt_wrench, and the fight matrix's
  // `wrench` (bar family, len 23 — short: no swing_low) gated at motion 15 (h2/cast.json, or a shot's stage.motion: 15 → MATRIX._shot15).
  {
    // the chrome torque wrench, forearm frame (+x away from the fist): black rubber grip at the butt (in the fist), chrome collar and
    // round shaft, a round ratchet head with the square drive and the little direction lever at the far end (≈ 32 units ≈ half a metre)
    const torqueDraw = (g, o) => {
      const ch = (o && o.color) || "#cfd6dc", gr = (o && o.grip) || "#2a2d31";
      el("path", { d: "M-4,-2 L7,-2 L7,2 L-4,2 C-5.4,2 -5.4,-2 -4,-2 Z", fill: gr, stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g);
      el("path", { d: "M-2,-2 L-2,2 M0.5,-2 L0.5,2 M3,-2 L3,2 M5.5,-2 L5.5,2", stroke: "#4a4f55", "stroke-width": 0.5 }, g);
      el("path", { d: "M7,-2.3 L8.6,-2.3 L8.6,2.3 L7,2.3 Z", fill: ch, stroke: INK, "stroke-width": 0.7 }, g);
      el("path", { d: "M8.6,-1.4 L21.4,-1.2 L21.4,1.2 L8.6,1.4 Z", fill: ch, stroke: INK, "stroke-width": 0.8, "stroke-linejoin": "round" }, g);
      el("path", { d: "M9.2,-0.6 L20.8,-0.5", stroke: "#f6f8fa", "stroke-width": 0.6, "stroke-linecap": "round" }, g);
      el("path", { d: "M9.2,0.9 L20.8,0.8", stroke: "#8a949c", "stroke-width": 0.5, "stroke-linecap": "round" }, g);
      el("path", { d: "M24.6,-2.8 L26.4,-4.6", stroke: INK, "stroke-width": 1.1, "stroke-linecap": "round" }, g);
      el("circle", { cx: 23.4, cy: 0, r: 3.4, fill: ch, stroke: INK, "stroke-width": 0.9 }, g);
      el("circle", { cx: 23.4, cy: 0, r: 2.2, fill: "none", stroke: "#8a949c", "stroke-width": 0.5 }, g);
      el("path", { d: "M22.5,-0.9 L24.3,-0.9 L24.3,0.9 L22.5,0.9 Z", fill: "#4a5056", stroke: INK, "stroke-width": 0.4 }, g);
      el("path", { d: "M21.4,-2.3 C22.2,-3 23,-3.2 23.6,-3.2", fill: "none", stroke: "#f6f8fa", "stroke-width": 0.5, "stroke-linecap": "round" }, g);
    };
    const wr0 = PROPS.wrench;
    PROPS.wrench = (g, o) => (o && o.look === "torque" ? torqueDraw(g, o) : wr0(g, o));
    // BODY belt_wrench { color?, grip?, side?: "near" (default) | "far" (hip?: "right" | "left" also read) } — the torque wrench hung by
    // its grip on the belt, head DOWN along the thigh; hidden while either hand holds a `wrench` (the belt_cleaver hand-off: arm layer
    // `belt_reach` → prop: { type: "wrench", look: "torque" }, then the arm back)
    BODY.belt_wrench = {
      make: (F, a, g) => { const k = el("g", {}, g); torqueDraw(k, a); return { k, g, layer: null }; },
      draw: (o, J, a, st, F) => {
        const held = F && ((F.prop && F.prop.type === "wrench") || (F.prop2 && F.prop2.type === "wrench"));
        if (held) { o.k.setAttribute("opacity", 0); return; }
        o.k.setAttribute("opacity", 1);
        const far = a.side === "far" || a.hip === "left", side = J.view === "side", back = J.view === "back";
        const want = far && side ? "behind" : "over";
        if (F && o.layer !== want && F.g && F.armTop) { if (want === "behind") F.g.insertBefore(o.g, F.halo || F.body); else F.g.insertBefore(o.g, F.armTop); o.layer = want; }
        const u = J.up, perp = [-u[1], u[0]], sgn = far ? -1 : 1;
        const c = add(add(J.hip, mul(u, 3.2)), mul(perp, side ? (far ? -1.2 : 1.8) : back ? 5.6 * sgn : -5.6 * sgn));
        const d = [perp[0] * (side ? 0.12 : 0.05 * (back ? sgn : -sgn)) - u[0], perp[1] * (side ? 0.12 : 0.05 * (back ? sgn : -sgn)) - u[1]];
        o.k.setAttribute("transform", `translate(${P(c)}) rotate(${n2(Math.atan2(d[1], d[0]) / D2R)}) scale(0.8)`);
      },
    };
    if (H2_MATRIX && H2_MATRIX.WEAPON && !Object.getOwnPropertyDescriptor(H2_MATRIX.WEAPON, "wrench")) {
      const M15w = () => { const c = typeof window !== "undefined" && window.H2_DATA && window.H2_DATA.cast; return !!((c && c.motion >= 15) || H2_MATRIX._shot15); };
      const WR = Object.freeze({ fam: "bar", len: 23 });
      Object.defineProperty(H2_MATRIX.WEAPON, "wrench", { get: () => (M15w() ? WR : undefined), enumerable: false, configurable: true });
    }
  }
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
      o = o || {}; const c = o.color || "#f2a6c4", n = o.n ?? 2, G = o.lying ? el("g", { transform: "translate(0,-0.6) scale(1,0.45)" }, g) : g;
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