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