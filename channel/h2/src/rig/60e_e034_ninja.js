  // ---- H2-E034 engine pass A (ninja items, 2026-11-12) — guide/cast-items.md "Cast items (H2-E034 ninja)". Additive: only the new
  // names / new fields draw anything new — props kunai, shuriken, baby; body shuriken_pouch, kunai_belt, parachute_pack,
  // back_dressing, forearm_wraps, baby_sling; holster `at: "thigh"` (+ `suppressor`); hair top_knot; poses hold_baby, hold_baby_front,
  // thigh_reach. (Registrations elsewhere: matrix WEAPON.kunai below; stage.js THROWABLE / R_UNITS / CARRY.baby / draw_pistol `reach`.)
  const H2_E034A = {};
  {
    const nv = (v) => { const l = Math.hypot(v[0], v[1]) || 1; return [v[0] / l, v[1] / l]; };
    const ink = (d, fill, w, g) => el("path", { d, fill, stroke: INK, "stroke-width": w, "stroke-linejoin": "round", "stroke-linecap": "round" }, g);
    const line = (g, col, w, op) => el("path", { fill: "none", stroke: col, "stroke-width": w, "stroke-linecap": "round", "stroke-linejoin": "round", ...(op != null ? { opacity: op } : {}) }, g);
    const lum = (c) => { const m = /^#?([0-9a-f]{6})$/i.exec(c || ""); if (!m) return 0.5; const v = parseInt(m[1], 16); return (0.299 * (v >> 16) + 0.587 * ((v >> 8) & 255) + 0.114 * (v & 255)) / 255; };
    const stripD = (a, b, w0, w1) => { const d = nv(sub(b, a)), n = [-d[1], d[0]]; w1 = w1 ?? w0; return `M${P(add(a, mul(n, w0 / 2)))} L${P(add(b, mul(n, w1 / 2)))} L${P(sub(b, mul(n, w1 / 2)))} L${P(sub(a, mul(n, w0 / 2)))} Z`; };
    // a hand's held prop of a type (hand 1 = prop, hand 0 = prop2)
    const holds = (F, type) => [!!(F && F.prop2 && F.prop2.type === type), !!(F && F.prop && F.prop.type === type)];

    // ---- 1. kunai { color? (#17181b), ring? (true), reverse?: true (icepick grip), halo? (pale rim round a dark blade; false = none),
    // grip? (#34373c cord), lying?: true (a free floor prop: flat, blade to the right), centered?: true (drawn about its middle: the
    // thrown object) } — the black double-edged throwing knife: a leaf blade (point 12.6 units from the fist = the long combat_knife,
    // so every knife pose / strike / reach number is the same), a cord-wrapped grip with three wrap lines, a ring pommel behind the
    // fist. Held like combat_knife: forward grip along the forearm, `reverse` = icepick, a CQB pose's blade angle wins (J.cqb.blade).
    const KUN = { tip: 12.6, ringY: -8.4, ringR: 1.7, mid: 1.27 };
    const kunaiDraw = (R, o) => {
      const c = o.color || CQB_K.color, gc = o.grip || "#34373c", ring = o.ring !== false;
      const blade = "M-0.95,1.5 C-1.8,2.5 -2.35,4.2 -2.25,5.5 C-2.05,7.6 -1.05,10 0,12.6 C1.05,10 2.05,7.6 2.25,5.5 C2.35,4.2 1.8,2.5 0.95,1.5 Z";
      const grip = "M-1.05,-6.7 L1.05,-6.7 L1.05,1.5 L-1.05,1.5 Z", collar = "M-1.35,0.9 L1.35,0.9 L1.35,1.9 L-1.35,1.9 Z";
      if (o.halo !== false && lum(c) < 0.35) {
        el("path", { d: `${blade} ${grip}`, fill: "none", stroke: typeof o.halo === "string" ? o.halo : "#efe9da", "stroke-width": 2.6, "stroke-linejoin": "round", opacity: 0.9 }, R);
        if (ring) el("circle", { cx: 0, cy: KUN.ringY, r: KUN.ringR, fill: "none", stroke: typeof o.halo === "string" ? o.halo : "#efe9da", "stroke-width": 2.9, opacity: 0.9 }, R);
      }
      if (ring) { el("circle", { cx: 0, cy: KUN.ringY, r: KUN.ringR, fill: "none", stroke: INK, "stroke-width": 1.3 }, R); el("path", { d: `M0,${KUN.ringY + KUN.ringR} L0,-6.7`, stroke: INK, "stroke-width": 1.1 }, R); }
      ink(grip, gc, 0.65, R);
      line(R, "#8a9097", 0.45).setAttribute("d", "M-1,-5.2 L1,-4.1 M-1,-3.1 L1,-2 M-1,-1 L1,0.1");
      ink(blade, c, 0.75, R);
      ink(collar, gc, 0.5, R);
      line(R, "#4a4f56", 0.4).setAttribute("d", "M0,2.3 L0,11.2");
      line(R, "#e3e8ec", 0.7).setAttribute("d", "M1.35,2.6 C2,4.4 1.9,6.6 1.1,8.6 L0.35,11.4");
    };
    PROPS.kunai = (g, o) => {
      o = o || {};
      const R = el("g", {}, g); kunaiDraw(R, o);
      if (o.lying) R.setAttribute("transform", `translate(0,-2.1) rotate(-90) translate(0,${-KUN.mid})`);
      else if (o.centered) R.setAttribute("transform", `translate(0,${-KUN.mid})`);
      g.__place = (J, st, pr) => { // = combat_knife's CQB placement
        const cur = pr || o, i = cur.hand ?? 1, C = J.cqb, d0 = cur.reverse ? CQB_K.rev : 0;
        const w = C && C.bw && C.blade && C.blade[i] != null && !(cur.reverse && !(C.rev && C.rev[i])) ? C.bw[i] : 0;
        if (!w && !d0) return false; // along the forearm
        const rel = lerp(d0, w ? C.blade[i] : d0, w), h = J.hand[i], e = J.elbow[i];
        const ang = Math.atan2(h[1] - e[1], h[0] - e[0]) / D2R - 90 + rel + (cur.rot || 0);
        g.setAttribute("transform", `translate(${P(h)}) rotate(${n2(ang)}) scale(${n2(cur.scale || 1)})`);
        return true;
      };
    };
    if (H2_MATRIX && H2_MATRIX.WEAPON) H2_MATRIX.WEAPON.kunai = { fam: "knife", len: KUN.tip }; // the fight matrix: a knife

    // ---- 2. shuriken { color? (#9aa0a6 steel), points? (4 | 8), size? (1), lying?: true (flat on the floor: foreshortened) } — a flat
    // steel star, bright facets + an ink edge + a dark centre hole (reads at figure size). Held flat to the viewer just past the fist
    // ("between the fingers"); thrown with step `throw` (the ball object spins it flat); 4 points = his, 8 = the training brother's.
    const starD = (n, R, r, rot) => { let d = ""; for (let k = 0; k < 2 * n; k++) { const a = (k / (2 * n)) * 2 * Math.PI - Math.PI / 2 + (rot || 0), rr = k % 2 ? r : R; d += (k ? " L" : "M") + n2(Math.cos(a) * rr) + "," + n2(Math.sin(a) * rr); } return d + " Z"; };
    const facetD = (n, R, r, rot) => { let d = ""; for (let k = 0; k < n; k++) { const a0 = (k / n) * 2 * Math.PI - Math.PI / 2 + (rot || 0), a1 = a0 - Math.PI / n; d += `M0,0 L${n2(Math.cos(a0) * R)},${n2(Math.sin(a0) * R)} L${n2(Math.cos(a1) * r)},${n2(Math.sin(a1) * r)} Z `; } return d; };
    const shurikenDraw = (R, o) => {
      const n = +o.points === 8 ? 8 : 4, s = o.size || 1, Ro = (n === 8 ? 3.2 : 3.6) * s, ri = (n === 8 ? 1.7 : 1.05) * s, c = o.color || "#9aa0a6", rot = n === 4 ? Math.PI / 4 : 0;
      ink(starD(n, Ro, ri, rot), c, 0.6, R);
      el("path", { d: facetD(n, Ro * 0.97, ri * 0.97, rot), fill: shadeOf(c, 1.38), opacity: 0.95 }, R);
      ink(starD(n, Ro, ri, rot), "none", 0.6, R);
      el("circle", { r: 0.62 * s, fill: "#1b1c1e", stroke: INK, "stroke-width": 0.3 }, R);
    };
    PROPS.shuriken = (g, o) => {
      o = o || {};
      const R = el("g", {}, g); shurikenDraw(R, o);
      if (o.lying) R.setAttribute("transform", `translate(0,${n2(-0.6 * (o.size || 1))}) scale(1,0.36)`);
      g.__place = (J, st, pr) => {
        const cur = pr || o, i = cur.hand ?? 1, h = J.hand[i], e = J.elbow[i], q = add(h, mul(nv(sub(h, e)), 2.2 * (cur.size || 1)));
        g.setAttribute("transform", `translate(${P(q)}) rotate(${n2(cur.rot || 0)}) scale(${n2(cur.scale || 1)})`);
        return true;
      };
    };

    // ---- 3. body shuriken_pouch { color? (#17181b), side? "left" | "right" } — a small black pouch on the belt at the hip, a flap
    // with no buckle (a pale edge line so black on a black jacket still reads). Side view: on the hip; front: the figure's left hip =
    // screen right (face 1); back: screen left.
    BODY.shuriken_pouch = {
      over: true,
      make: (F, a, g) => { const c = a.color || "#17181b"; return { b: ink("", c, 0.7, g), f: ink("", shadeOf(c, 1.7), 0.6, g), e: line(g, "#8a9097", 0.5, 0.9) }; },
      draw: (o, J, a) => {
        const u = J.up, pp = [-u[1], u[0]], dn = mul(u, -1), v = J.view, sL = a.side === "right" ? -1 : 1;
        const M = v === "front" ? add(add(J.hip, mul(pp, 6.4 * sL)), mul(u, 3.4)) : v === "back" ? add(add(J.hip, mul(pp, -6.4 * sL)), mul(u, 3.4)) : add(add(J.hip, mul(u, 3.6)), mul(pp, 2.6));
        const Q = (x, y) => P(add(add(M, mul(pp, x)), mul(dn, y))), w = v === "side" ? 2.7 : 2.3;
        o.b.setAttribute("d", `M${Q(-w, 0)} L${Q(w, 0)} L${Q(w, 4.9)} Q${Q(w, 6.3)} ${Q(w - 1.3, 6.3)} L${Q(-w + 1.3, 6.3)} Q${Q(-w, 6.3)} ${Q(-w, 4.9)} Z`);
        o.f.setAttribute("d", `M${Q(-w - 0.25, -0.6)} L${Q(w + 0.25, -0.6)} L${Q(w + 0.25, 2.1)} Q${Q(0, 3.5)} ${Q(-w - 0.25, 2.1)} Z`);
        o.e.setAttribute("d", `M${Q(-w + 0.3, 2)} Q${Q(0, 3.1)} ${Q(w - 0.3, 2)}`);
      },
    };

    // ---- 4. body kunai_belt { color? (#34373c grips), n? (3: 1..3) } — kunai handles with their rings tucked at the small of the back
    // (like knife_sheaths): side view a fan of handles up and back behind the lower back; back view side by side over the garment;
    // front: hidden. Each kunai held in a hand takes one handle away (n = how many he still carries).
    BODY.kunai_belt = {
      behind: true,
      make: (F, a, g) => {
        const front = el("g", {}, F.g), sc = el("g", {}, g), c = a.color || "#34373c";
        const ks = [0, 1, 2].map(() => ({ h: el("path", { fill: "none", stroke: "#efe9da", "stroke-width": 3.4, "stroke-linecap": "round", opacity: 0.55 }, sc), g: ink("", c, 0.6, sc), w: line(sc, "#8a9097", 0.4), r: el("circle", { r: 1.2, fill: "none", stroke: INK, "stroke-width": 1.05 }, sc) }));
        return { g, front, sc, ks };
      },
      draw: (o, J, a, st, F) => {
        const v = J.view, host = v === "front" ? o.g : o.front; if (o.sc.parentNode !== host) host.appendChild(o.sc); // over the garment (side + back)
        const held = holds(F, "kunai").filter(Boolean).length, n = Math.max(0, Math.min(3, (a.n ?? 3)) - held);
        const u = J.up, pp = [-u[1], u[0]], B = v === "back" ? lerpP(J.sh, J.hip, 0.86) : add(lerpP(J.sh, J.hip, 0.86), mul(pp, -3.9));
        const at = (x, y) => add(add(B, mul(pp, x)), mul(u, y));
        o.ks.forEach((K, k) => {
          const off = v === "front" || k >= n;
          if (off) { K.h.setAttribute("d", ""); K.g.setAttribute("d", ""); K.w.setAttribute("d", ""); K.r.setAttribute("r", 0); return; }
          const j = k - (n - 1) / 2; // −1 … 1
          const base = v === "back" ? at(j * 2.1, 0) : at(-0.5 * j, -0.8 * j), dir = v === "back" ? nv(add(mul(pp, j * 0.3), u)) : nv(add(mul(pp, -0.55 + 0.2 * j), mul(u, 0.83)));
          const tip = add(base, mul(dir, 5.6)), rc = add(tip, mul(dir, 1.25));
          K.h.setAttribute("d", `M${P(base)} L${P(tip)}`);
          K.g.setAttribute("d", stripD(base, tip, 1.9, 1.7));
          const nn = [-dir[1], dir[0]], m1 = lerpP(base, tip, 0.35), m2 = lerpP(base, tip, 0.68);
          K.w.setAttribute("d", `M${P(add(m1, mul(nn, -0.9)))} L${P(add(add(m1, mul(nn, 0.9)), mul(dir, 0.7)))} M${P(add(m2, mul(nn, -0.9)))} L${P(add(add(m2, mul(nn, 0.9)), mul(dir, 0.7)))}`);
          K.r.setAttribute("cx", n2(rc[0])); K.r.setAttribute("cy", n2(rc[1])); K.r.setAttribute("r", 1.2);
        });
      },
    };

    // ---- 5. holster `at: "thigh"` (+ `suppressor: true`, `side`, `color`) — a drop-leg holster strapped to the right thigh: it follows
    // that thigh (side view leg 1 = the figure's right; front leg 0; back leg 1), pistol grip up out of its top, two thigh straps and
    // a drop strap from the belt; `suppressor` = the long can showing below the holster. Grip and can gone while a hand holds a
    // pistol. Without `at` the old hip holster (same code path).
    const thighGeo = (J, a) => {
      const v = J.view, lft = a && a.side === "left", li = v === "front" ? (lft ? 1 : 0) : v === "back" ? (lft ? 0 : 1) : 1;
      const u = J.up, pp = [-u[1], u[0]], out = v === "front" ? mul(pp, lft ? 1 : -1) : v === "back" ? mul(pp, lft ? -1 : 1) : mul(pp, 0.35);
      const hp = J.hip, kn = J.knee[li], d = nv(sub(kn, hp)), n = [-d[1], d[0]], len = Math.hypot(kn[0] - hp[0], kn[1] - hp[1]);
      const ax = (t, o) => add(add(hp, mul(d, len * t)), mul(out, o));
      const A = ax(0.1, 1.5), B = ax(0.58, 1.5), back = v === "side" ? mul(pp, -1) : out;
      const Q = (b, x, y) => add(add(b, mul(n, x)), mul(d, y));
      const pouch = `M${P(Q(A, -2.2, 0))} L${P(Q(A, 2.2, 0))} L${P(Q(B, 1.7, -1))} Q${P(Q(B, 1.7, 0.6))} ${P(Q(B, 0, 0.6))} Q${P(Q(B, -1.7, 0.6))} ${P(Q(B, -1.7, -1))} Z`;
      const gt = add(add(A, mul(d, -4.4)), mul(back, 1.5)), gn = nv(sub(gt, A)), gq = [-gn[1], gn[0]];
      const grip = `M${P(add(A, mul(gq, -1.3)))} L${P(add(A, mul(gq, 1.3)))} L${P(add(gt, mul(gq, 1.05)))} L${P(add(gt, mul(gq, -1.25)))} Z`;
      const can = `M${P(Q(B, -0.85, 0.2))} L${P(Q(B, 0.85, 0.2))} L${P(Q(B, 0.85, 5.6))} Q${P(Q(B, 0, 6.3))} ${P(Q(B, -0.85, 5.6))} Z`;
      const straps = [0.28, 0.5].map((t) => { const c0 = ax(t, -2.1), c1 = ax(t, 3.4); return `M${P(c0)} L${P(c1)}`; }).join(" ");
      const drop = `M${P(add(hp, mul(out, 2.4)))} L${P(Q(A, 0, -0.4))}`;
      return { pouch, grip, can, straps, drop, hand: lerpP(A, gt, 0.55), clip: `M${P(Q(A, -2.5, -0.7))} L${P(Q(A, 2.5, -0.7))} L${P(Q(A, 2.5, 0.9))} L${P(Q(A, -2.5, 0.9))} Z` };
    };
    H2_E034A.thighGeo = thighGeo;
    {
      const h0 = BODY.holster;
      const mk = (F, a, g) => { const c = a.color || CQB_K.color; return { drop: line(g, INK, 1.2), st: thick(g, "#2e3136", 2.1, 1.1), can: ink("", "#141516", 0.6, g), grip: ink("", "#2c2e30", 0.6, g), pouch: ink("", c, 0.7, g), clip: ink("", shadeOf(c, 1.6), 0.5, g), hl: line(g, "#6b7077", 0.45, 0.9) }; };
      const dr = (o, J, a, st, F) => {
        const G = thighGeo(J, a), held = !!(F && ((F.prop && F.prop.type === "pistol") || (F.prop2 && F.prop2.type === "pistol")));
        o.drop.setAttribute("d", G.drop); setD(o.st, G.straps); o.pouch.setAttribute("d", G.pouch); o.clip.setAttribute("d", G.clip);
        o.grip.setAttribute("d", held ? "" : G.grip); o.can.setAttribute("d", held || !a.suppressor ? "" : G.can);
        o.hl.setAttribute("d", "");
      };
      BODY.holster = { ...h0, make: (F, a, g) => (a.at === "thigh" ? mk(F, a, g) : h0.make(F, a, g)), draw: (o, J, a, st, F) => (a.at === "thigh" ? dr(o, J, a, st, F) : h0.draw(o, J, a, st, F)) };
    }
    // pose thigh_reach — the rear hand down at a thigh-holster grip (step draw_pistol / holster_pistol `reach: "thigh_reach"`)
    POSE.thigh_reach = () => { const p = { lean: 6, bob: 4, ht: 6, legs: [{ a: 6, k: 2 }, { a: -5, k: 3 }] }, G = thighGeo(joints(p), {}); return { ...p, arms: [{ a: 20, e: 40 }, { ik: G.hand, elbow: "back" }] }; };

    // ---- 6. body parachute_pack { color? (#17181b), strap? (#3a3d42) } — a flat black parachute container on the back (side: a slab
    // behind the back; back: the whole container with its flap seam), two shoulder straps + a chest strap in grey so they read over a
    // black jacket (front: both straps + the chest strap; side: the near strap over the shoulder down to the hip).
    BODY.parachute_pack = {
      make: (F, a, g) => { const c = a.color || "#17181b", sc = a.strap || "#3a3d42"; return { box: ink("", c, 1.1, g), seam: line(g, "#5a5f66", 0.55), st: thick(g, sc, 2.6, 1.3) }; },
      draw: (o, J, a, st) => {
        const u = J.up, pp = [-u[1], u[0]], v = J.view, Q = (b, x, y) => add(add(b, mul(pp, x)), mul(u, y));
        const bob = (st && st.sec && st.sec.bob) || 0, top = add(J.sh, mul(u, 2 - bob)), bot = add(J.hip, mul(u, 2.4 - bob)), chest = lerpP(J.sh, J.hip, 0.24);
        const rq = (b0, b1, x0, x1, r) => `M${P(Q(b0, x0 + r, 0))} L${P(Q(b0, x1 - r, 0))} Q${P(Q(b0, x1, 0))} ${P(Q(b0, x1, -r))} L${P(Q(b1, x1, r))} Q${P(Q(b1, x1, 0))} ${P(Q(b1, x1 - r, 0))} L${P(Q(b1, x0 + r, 0))} Q${P(Q(b1, x0, 0))} ${P(Q(b1, x0, r))} L${P(Q(b0, x0, -r))} Q${P(Q(b0, x0, 0))} ${P(Q(b0, x0 + r, 0))} Z`;
        if (v === "front") {
          o.box.setAttribute("d", "");
          o.seam.setAttribute("d", "");
          setD(o.st, `M${P(Q(J.sh, -3.6, 0.6))} L${P(Q(J.hip, -4.2, 1.5))} M${P(Q(J.sh, 3.6, 0.6))} L${P(Q(J.hip, 4.2, 1.5))} M${P(Q(chest, -3.7, 0))} L${P(Q(chest, 3.7, 0))}`);
          return;
        }
        if (v === "back") {
          o.box.setAttribute("d", rq(top, bot, -7.6, 7.6, 2.2));
          o.seam.setAttribute("d", `M${P(Q(top, -6.4, -4.2))} L${P(Q(top, 6.4, -4.2))} M${P(Q(lerpP(top, bot, 0.62), -4.6, 0))} L${P(Q(lerpP(top, bot, 0.62), 4.6, 0))}`);
          setD(o.st, `M${P(Q(J.sh, -3.8, 1.2))} L${P(Q(top, -3.8, -1.2))} M${P(Q(J.sh, 3.8, 1.2))} L${P(Q(top, 3.8, -1.2))}`);
          return;
        }
        o.box.setAttribute("d", rq(top, bot, -10.2, -4.1, 1.6)); // B1 fix: behind the back (it covered half the torso: a white shirt read black)
        o.seam.setAttribute("d", `M${P(Q(top, -9.4, -4))} L${P(Q(top, -4.9, -4))}`);
        setD(o.st, `M${P(Q(top, -1.6, -0.4))} Q${P(Q(J.sh, 0.4, 2.6))} ${P(Q(J.sh, 2.6, -1.2))} L${P(Q(chest, 2.8, 0))} L${P(Q(J.hip, 2.2, 2.4))}`);
      },
    };

    // ---- 7. body back_dressing { color? (#f4f2ea), stain?: true | "#b0302a" (a small red seep, mild), torn?: true (the strip half
    // lifted) } — the stitched cut across his back: a long white gauze strip taped diagonally across the upper back (back view; side
    // view: the strip on the back of the torso; front: two tape ends over the left shoulder). For a bare stick body: hidden whenever
    // another body item covers the torso (a jacket, a shirt, a gi, overalls …).
    const NO_DRESS = new Set(["overalls", "dress", "robe", "boxing_robe", "ghillie_suit", "lifejacket", "apron", "ghillie_cape"]);
    BODY.back_dressing = {
      make: (F, a, g) => { const c = a.color || "#f4f2ea"; return { s: ink("", c, 0.7, g), fl: ink("", shadeOf(c, 0.93), 0.6, g), tp: el("path", { fill: "#d8d2c0", stroke: INK, "stroke-width": 0.45, "stroke-linejoin": "round" }, g), sn: el("path", { fill: typeof a.stain === "string" ? a.stain : "#b0302a", opacity: 0.9 }, g), ln: line(g, shadeOf(c, 0.78), 0.4) }; },
      draw: (o, J, a, st, F) => {
        const clr = () => [o.s, o.fl, o.tp, o.sn, o.ln].forEach((p) => p.setAttribute("d", ""));
        if (F && F.acc && F.acc.some((x) => x.a !== a && x.o && (x.o.torso || NO_DRESS.has(x.a.type)))) return clr();
        const u = J.up, pp = [-u[1], u[0]], v = J.view, Q = (b, x, y) => add(add(b, mul(pp, x)), mul(u, y)), sp = (t) => lerpP(J.sh, J.hip, t);
        if (v === "front") { // two tape ends over the figure's left shoulder (screen right)
          clr();
          o.tp.setAttribute("d", `${stripD(Q(J.sh, 3.2, 1.2), Q(J.sh, 3.6, -2.6), 1.5)} ${stripD(Q(J.sh, 5.4, 0.6), Q(J.sh, 5.6, -2.4), 1.5)}`);
          return;
        }
        let A, B, w;
        if (v === "back") { A = Q(sp(0.02), -6.2, 0); B = Q(sp(0.7), 5.6, 0); w = 3.4; }
        else { A = Q(sp(0.04), -1.3, 0); B = Q(sp(0.58), -1.1, 0); w = 2.6; }
        const torn = !!a.torn, M = torn ? lerpP(A, B, 0.56) : B, d = nv(sub(B, A)), n = [-d[1], d[0]];
        o.s.setAttribute("d", stripD(A, M, w));
        if (torn) { // the lower half peeled up off the skin: turned out about the tear line, a little lighter
          const rot = v === "back" ? -32 : 26, r = rot * D2R, L1 = Math.hypot(B[0] - M[0], B[1] - M[1]) * 0.92, dd = [d[0] * Math.cos(r) - d[1] * Math.sin(r), d[0] * Math.sin(r) + d[1] * Math.cos(r)];
          o.fl.setAttribute("d", stripD(M, add(M, mul(dd, L1)), w, w * 0.92));
        } else o.fl.setAttribute("d", "");
        const tape = (c) => stripD(add(c, mul(d, -0.55)), add(c, mul(d, 0.55)), w + 1.6);
        o.tp.setAttribute("d", `${tape(add(A, mul(d, 0.6)))} ${torn ? "" : tape(add(B, mul(d, -0.6)))}`);
        o.ln.setAttribute("d", `M${P(add(lerpP(A, B, 0.2), mul(n, -w * 0.3)))} L${P(add(lerpP(A, B, torn ? 0.5 : 0.82), mul(n, -w * 0.3)))}`);
        if (a.stain) { const c = lerpP(A, B, 0.38), r1 = w * 0.32, r2 = w * 0.24; o.sn.setAttribute("d", `M${P(add(c, mul(d, -r1)))} Q${P(add(add(c, mul(d, -r1 * 0.2)), mul(n, r2 * 1.3)))} ${P(add(c, mul(d, r1)))} Q${P(add(add(c, mul(d, r1 * 0.3)), mul(n, -r2 * 1.2)))} ${P(add(c, mul(d, -r1)))} Z`); }
        else o.sn.setAttribute("d", "");
      },
    };

    // ---- 9. body forearm_wraps { color? (#8e949a steel grey), hand? 0 | 1 (default both) } — cloth bands wound from the wrist to just
    // below the elbow with four diagonal wrap lines (forearm_guards = solid foam pads; hand_wrap = the hand only). List after the jacket.
    BODY.forearm_wraps = {
      over: true,
      make: (F, a, g) => { const c = a.color || "#8e949a"; return { p: [0, 1].map(() => thick(g, c, 5.2, 3.5)), w: [0, 1].map(() => line(g, shadeOf(c, 0.6), 0.6)), e: [0, 1].map(() => line(g, shadeOf(c, 1.3), 0.5, 0.9)) }; },
      draw: (o, J, a) => [0, 1].forEach((i) => {
        if (a.hand != null && a.hand !== "both" && +a.hand !== i) { setD(o.p[i], ""); o.w[i].setAttribute("d", ""); o.e[i].setAttribute("d", ""); return; }
        const e = J.elbow[i], h = J.hand[i], A = lerpP(e, h, 0.2), B = lerpP(e, h, 0.9), d = nv(sub(B, A)), n = [-d[1], d[0]];
        setD(o.p[i], `M${P(A)} L${P(B)}`);
        let s = ""; for (let k = 1; k <= 4; k++) { const c = lerpP(A, B, k / 5); s += `M${P(add(add(c, mul(n, -1.6)), mul(d, -1)))} L${P(add(add(c, mul(n, 1.6)), mul(d, 1)))} `; }
        o.w[i].setAttribute("d", s.trim());
        o.e[i].setAttribute("d", `M${P(add(B, mul(n, -1.65)))} L${P(add(B, mul(n, 1.65)))}`);
      }),
    };

    // ---- 8. hair top_knot (men) — short-cropped cap (like crop / messy_short, a smooth edge) + a small tight knot high at the back of
    // the crown with a tie line (bun = the bigger women's knot). Not in any women's list.
    HAIR.top_knot = {
      side: "M-10.3,-0.6 C-11.2,-9.6 -5.2,-13 0.4,-12.7 C5.8,-12.7 10.7,-9.2 10.2,-3.4 C7.2,-6.2 3.2,-7.1 -0.6,-6.8 C-4.8,-6.4 -8.3,-4.3 -10.3,-0.6 Z M-7.7,-14.3 a2.5,2.2 0 1,1 5,0 a2.5,2.2 0 1,1 -5,0 Z",
      front: "M-10.3,-1.2 C-11.1,-10 -5.2,-12.9 0,-12.9 C5.2,-12.9 11.1,-10 10.3,-1.2 C8.4,-5.6 4.6,-7 0,-7 C-4.6,-7 -8.4,-5.6 -10.3,-1.2 Z M-2.4,-14.9 a2.4,2.1 0 1,1 4.8,0 a2.4,2.1 0 1,1 -4.8,0 Z",
      back: "M-10.6,1.6 C-11.6,-9.4 -5,-12.9 0,-12.9 C5,-12.9 11.6,-9.4 10.6,1.6 C9.4,5.6 5.4,8.2 0,8.5 C-5.4,8.2 -9.4,5.6 -10.6,1.6 Z M-2.4,-14.4 a2.4,2.1 0 1,1 4.8,0 a2.4,2.1 0 1,1 -4.8,0 Z",
      gloss: { side: "M-7.1,-12.6 L-3.7,-13", front: "M-2.1,-13.1 L2.1,-13.1", back: "M-2.1,-12.7 L2.1,-12.7" }, // the tie
    };

    // ---- 10. body baby_sling { color? (#f4f2ea), baby?: true (default) | false (the empty sling) } — a white cloth sling across the
    // body from the far shoulder to the near hip, a small swaddled baby in it at chest height (round white head, dot eyes, no hair,
    // peeking above the sling's edge). Back view: the strap only.
    // ---- 11. prop baby { color? (#f4f2ea) } — the swaddled baby held in both arms at the chest (cradled): the bundle lies across the
    // forearms, the head at the front end. Upright; pose hold_baby / hold_baby_front, or cast `carry` (stage CARRY.baby: both hands).
    const babyHead = (G, c, r) => { const H = { g: el("g", {}, G) }; H.c = el("circle", { r, fill: "#ffffff", stroke: INK, "stroke-width": 0.9 }, H.g); H.e = [0, 1].map(() => el("circle", { r: r * 0.13, fill: INK }, H.g)); H.hood = ink("", c, 0.8, H.g); return H; };
    const placeHead = (H, c, r, eyes) => { H.c.setAttribute("cx", n2(c[0])); H.c.setAttribute("cy", n2(c[1])); H.e.forEach((e, k) => { const q = eyes[k]; if (!q) { e.setAttribute("r", 0); return; } e.setAttribute("r", n2(r * 0.13)); e.setAttribute("cx", n2(c[0] + q[0] * r)); e.setAttribute("cy", n2(c[1] + q[1] * r)); }); };
    BODY.baby_sling = {
      make: (F, a, g) => { const c = a.color || "#f4f2ea"; return { band: ink("", c, 0.85, g), head: babyHead(g, c, 3.3), pouch: ink("", c, 0.9, g), fold: line(g, shadeOf(c, 0.75), 0.5) }; },
      draw: (o, J, a) => {
        const u = J.up, pp = [-u[1], u[0]], v = J.view, Q = (b, x, y) => add(add(b, mul(pp, x)), mul(u, y)), sp = (t) => lerpP(J.sh, J.hip, t), baby = a.baby !== false;
        const hideHead = () => { o.head.g.setAttribute("opacity", 0); };
        if (v === "back") { o.band.setAttribute("d", stripD(Q(J.sh, -4.2, 1), Q(J.hip, 5.2, 1.4), 3.2)); o.pouch.setAttribute("d", ""); o.fold.setAttribute("d", ""); hideHead(); o.head.hood.setAttribute("d", ""); return; }
        if (v === "front") {
          o.band.setAttribute("d", stripD(Q(J.sh, 4.4, 1), Q(J.hip, -5.4, 1.6), 3.2));
          const t0 = sp(0.2), b0 = sp(0.6), wx = baby ? 6.4 : 5;
          if (baby) { o.head.g.setAttribute("opacity", 1); placeHead(o.head, Q(t0, 0.4, 1.6), 3.3, [[-0.36, -0.05], [0.36, -0.05]]); } else hideHead();
          o.head.hood.setAttribute("d", "");
          o.pouch.setAttribute("d", `M${P(Q(t0, -wx, 0))} Q${P(Q(t0, 0, baby ? -1.4 : -0.6))} ${P(Q(t0, wx, 0))} Q${P(Q(sp(0.42), wx + (baby ? 1.2 : 0.2), 0))} ${P(Q(b0, wx * 0.6, 0))} Q${P(Q(b0, 0, -1.6))} ${P(Q(b0, -wx * 0.6, 0))} Q${P(Q(sp(0.42), -wx - (baby ? 1.2 : 0.2), 0))} ${P(Q(t0, -wx, 0))} Z`);
          o.fold.setAttribute("d", `M${P(Q(sp(0.33), -wx * 0.7, 0))} Q${P(Q(sp(0.4), 0, 0))} ${P(Q(sp(0.47), wx * 0.75, 0))}`);
          return;
        }
        // side: the band over the shoulder (back strap + front), the pouch bulging forward at the chest, the head peeking over its edge
        o.band.setAttribute("d", `${stripD(Q(J.sh, -1.6, 1.4), Q(J.hip, -2.6, 2.2), 2.6)} ${stripD(Q(J.sh, 0.4, 1.6), Q(sp(0.3), 2.6, 0), 2.6)}`);
        const t0 = sp(0.2), b0 = sp(0.62), ox = baby ? 9.2 : 4.6;
        if (baby) { o.head.g.setAttribute("opacity", 1); placeHead(o.head, Q(sp(0.17), 5.2, 1.4), 3.3, [[0.42, -0.08], [0.82, -0.08]]); } else hideHead();
        o.head.hood.setAttribute("d", "");
        o.pouch.setAttribute("d", `M${P(Q(t0, 0.6, 0))} L${P(Q(t0, ox - 1.2, 0.4))} Q${P(Q(sp(0.34), ox + 1, 0))} ${P(Q(sp(0.5), ox - 0.6, 0))} Q${P(Q(b0, ox * 0.5, -0.6))} ${P(Q(b0, 0.6, 0))} Z`);
        o.fold.setAttribute("d", `M${P(Q(sp(0.3), 1.6, 0))} Q${P(Q(sp(0.38), ox * 0.55, 0))} ${P(Q(sp(0.46), ox - 1.2, 0))}`);
      },
    };
    PROPS.baby = (g, o) => {
      o = o || {};
      const c = o.color || "#f4f2ea", R = el("g", {}, g);
      ink("M-14.4,-3.4 C-14.4,-7.2 -8,-8.4 -1.4,-8 C1.8,-7.8 3.6,-6.2 3.4,-3.8 C3.2,-0.6 0.6,1 -4.6,1 C-10,1 -14.4,0.4 -14.4,-3.4 Z", c, 0.95, R); // the swaddle
      line(R, shadeOf(c, 0.75), 0.5).setAttribute("d", "M-11.4,-6.8 C-9.4,-4.6 -8.6,-2.4 -8.8,0.4 M-6.2,-7.6 C-4.6,-5.4 -4,-2.8 -4.4,0.6");
      const H = babyHead(R, c, 3.4); placeHead(H, [2.6, -7.2], 3.4, [[0.3, -0.08], [0.7, -0.08]]);
      H.hood.setAttribute("d", "M-0.8,-10.6 C1.4,-11.6 4.6,-11.4 6.2,-9.6 L5.2,-9 C3.6,-10.2 1.4,-10.4 -0.2,-9.6 Z M-0.4,-3.6 C1.6,-3.2 4.2,-3.4 6,-4.6 L6.6,-3.4 C4.4,-2 1.6,-1.8 -0.8,-2.4 Z");
      if (o.centered) R.setAttribute("transform", "translate(5.5,3.5)");
    };
    PROP_UPRIGHT.add("baby");
    // poses: the baby cradled at the chest (side view: both forearms under the bundle; front view: across the chest)
    POSE.hold_baby = () => ({ lean: -3, ht: 10, legs: [{ a: 5, k: 2 }, { a: -4, k: 1 }], arms: [{ ik: [3, -56], elbow: "down" }, { ik: [12, -58], elbow: "down" }] });
    POSE.hold_baby_front = () => ({ view: "front", ht: 8, legs: [{ a: 5, k: 2 }, { a: -4, k: 1 }], arms: [{ ik: [-8, -53] }, { ik: [7, -55] }] });
  }
  // ---- H2-E034 engine pass A END
  // ---- H2-E034 engine pass B1 (rig: poses, cycles, props for the ninja stage items, 2026-11-12) — guides: set-pieces.md "H2-E034
  // engine pass B1", everyday-acting.md (quail / edge_walk). Additive: new names only. Poses quail, quail_front, quail_back, step_over_a,
  // step_over_b, hook_slide, hang_line, chute_hang, chute_flare, skydive, exit_dive, z_fall; cycles edge_walk, hand_over_hand,
  // haul_line; props slide_hook, stethoscope. (Stage side: stage.js block "H2-E034 engine pass B1".)
  {
    const nb = (k) => { if (POSE[k] || CYCLE[k]) throw new Error("H2 rig: E034 B1 name taken: " + k); };
    const ADD = {
      // QUAIL — a tight still ball on the floor (Day 19 / 47): squatting deep, chest on the thighs, head tucked down over the knees, arms
      // wrapped round the shins. Side / front / back view. Hold it still (`idle: false` keeps even the breathing out).
      quail: () => ({ lean: 41, bob: 38, hipX: -4, ht: 46, legs: [{ ik: [6, 0], bend: "up" }, { ik: [2.5, 0], bend: "up" }], arms: [{ ik: [13.5, -9], elbow: "down" }, { ik: [16, -11], elbow: "down" }] }), // upright crouched ball: feet flat, knees to the chest, head on the knees
      quail_front: () => ({ view: "front", bob: 45, ht: 0, legs: [{ a: 174, k: 177 }, { a: 174, k: 177 }], arms: [{ ik: [2.6, -12.5] }, { ik: [-2.6, -13.5] }] }),
      quail_back: () => ({ view: "back", bob: 45, legs: [{ a: 174, k: 177 }, { a: 174, k: 177 }], arms: [{ ik: [-6.5, -16] }, { ik: [6.5, -16] }] }),
      // stepping over a thread at ankle height: a = the lead knee lifted high over it, standing on the trail leg, arms a little out;
      // b = straddling it, the lead foot down beyond, the trail knee lifted to follow (step `step_over` keys both for you)
      step_over_a: () => ({ lean: 4, bob: 1, ht: 8, legs: [{ a: 62, k: 92 }, { a: -3, k: 2 }], arms: [{ a: 34, e: 20 }, { a: -16, e: 18 }] }),
      step_over_b: () => ({ lean: 6, bob: 4, ht: 10, legs: [{ a: 16, k: 4 }, { a: 38, k: 104 }], arms: [{ a: 28, e: 22 }, { a: -10, e: 16 }] }),
      // HOOK SLIDE — hanging under a sloping line from a folding hook (prop slide_hook) in both fists, legs tucked up; the actor's y = the
      // LINE (offWalk, fixed s). Step `ride_line` moves it along a `rope`.
      hook_slide: () => ({ lean: -6, bob: 108, ht: -10, air: true, legs: [{ a: 74, k: 96 }, { a: 62, k: 104 }], arms: [{ ik: [-0.6, 8.4], elbow: "back" }, { ik: [0.8, 8.2], elbow: "back" }] }),
      // a parachute harness: hanging, both hands up on the toggles (the lines run to the shoulders), legs loose / pulled to land
      chute_hang: () => ({ lean: 2, bob: 1, ht: -6, air: true, legs: [{ a: 12, k: 18 }, { a: 2, k: 9 }], arms: [{ ik: [-10, -97], elbow: "back" }, { ik: [9, -99], elbow: "back" }] }),
      chute_flare: () => ({ lean: -4, bob: 2, ht: 4, air: true, legs: [{ a: 26, k: 18 }, { a: 20, k: 12 }], arms: [{ ik: [5, -52], elbow: "back" }, { ik: [3, -50], elbow: "back" }] }),
      // freefall, belly to the earth, side view: back arched, arms out and bent up, knees bent (the body horizontal, head first)
      skydive: () => ({ lean: -16, ht: -22, rot: 90, pivot: [0, -46], air: true, legs: [{ a: -14, k: 64 }, { a: -24, k: 56 }], arms: [{ a: 118, e: -64 }, { a: 104, e: -58 }] }),
      // diving out of a door into the dark: crouched, launching forward, arms flung ahead
      exit_dive: () => ({ lean: 48, bob: 8, ht: 10, air: true, legs: [{ a: -38, k: 30 }, { a: 8, k: 34 }], arms: [{ a: 146, e: 8 }, { a: 128, e: 14 }] }),
      // a dead one dropping through glass / off an edge: arms flung up, legs bent, head back
      z_fall: () => ({ lean: -10, bob: -2, ht: -18, air: true, legs: [{ a: 26, k: 52 }, { a: -14, k: 34 }], arms: [{ a: 164, e: -24 }, { a: 138, e: 14 }] }),
      // BACK PAIN ("your back burns"): bent forward and a little sideways, knees soft, the near hand pressed flat to the lower back
      // (`back_pain`) or reaching over the shoulder to the upper back (`back_pain_high`), the other hand on the thigh, head down; front
      // view: leaning to one side, the hand on the side of the lower back. Give `expr: "worried"` (or a fight-gen `pain` beat).
      back_pain: () => ({ lean: 24, bob: 7, ht: 16, sway: 3, legs: [{ a: 12, k: 18 }, { a: -8, k: 10 }], arms: [{ ik: [14, -36], elbow: "down" }, { ik: [-9, -55], elbow: "back" }] }),
      back_pain_high: () => ({ lean: 18, bob: 5, ht: 18, legs: [{ a: 10, k: 14 }, { a: -8, k: 8 }], arms: [{ ik: [13, -38], elbow: "down" }, { ik: [-8.5, -63], elbow: "fwd" }] }),
      back_pain_front: () => ({ view: "front", sway: 9, bob: 6, ht: 8, legs: [{ a: 6, k: 10 }, { a: -4, k: 6 }], arms: [{ a: 22, e: 14 }, { ik: [9.5, -52] }] }),
    };
    for (const k in ADD) { nb(k); POSE[k] = ADD[k]; }
    // EDGE WALK — the slow silent walk on the outer edges of the feet (Day 33 / 47): knees soft, short deliberate steps with a high
    // lift and a slow set-down, the body level (no bob), arms held a little away from the body for balance. Not a crouch (sneak).
    nb("edge_walk"); CYCLE.edge_walk = (ph) => {
      const th = ph * 2 * Math.PI, set = (off) => Math.max(0, Math.sin(th + off + 1.3));
      return { lean: 3, bob: 4.5, ht: 6, sway: 1.4 * Math.sin(th), legs: [0, Math.PI].map((off) => ({ a: 13 * Math.sin(th + off) + 3, k: 12 + 30 * set(off) * set(off) })), arms: [0, Math.PI].map((off, i) => ({ a: 20 + 4 * i - 5 * Math.sin(th + off), e: 22 + 3 * i })) };
    };
    POSE.edge_walk = () => CYCLE.edge_walk(0.12);
    // HAND OVER HAND under a line (climbing back UP the cord, Day 27): hanging, facing along it, each hand grips for 60 % of the cycle
    // and swings forward to re-grip; the legs dangle and swing. Origin = the LINE. `o.x` (= go.cx) = the line's slope in degrees
    // (+ = rising ahead): the forward hand is higher. One cycle = 16 units of line. POSE.hang_line = hanging still from both hands.
    nb("hand_over_hand"); CYCLE.hand_over_hand = (ph, o) => {
      const sl = ((o && o.x) || 0) * D2R, g = 0.6, D = 16, sw = Math.sin(ph * 2 * Math.PI), tn = Math.tan(sl);
      const hand = (i) => { const p = (((ph + i * 0.5) % 1) + 1) % 1; let x, y; if (p < g) { x = 11 - (p / g) * g * D; y = 0; } else { const u = (p - g) / (1 - g); x = 11 - g * D + g * D * smooth(u); y = 2.6 * Math.sin(Math.PI * u); } return [x, y - x * tn + 1.6]; };
      return { lean: -12 + 3 * sw, bob: 100, ht: -20, air: true, legs: [{ a: 10 + 12 * sw, k: 14 + 6 * sw }, { a: 2 - 10 * sw, k: 18 - 4 * sw }], arms: [{ ik: hand(0), elbow: "back" }, { ik: hand(1), elbow: "back" }] };
    };
    POSE.hang_line = () => ({ lean: -12, bob: 100, ht: -20, air: true, legs: [{ a: 8, k: 14 }, { a: 0, k: 18 }], arms: [{ ik: [2, 1.6], elbow: "back" }, { ik: [8, 1.6], elbow: "back" }] });
    // HAUL LINE — standing, pulling a line in hand over hand at chest height (the sacks up the cord): one hand reaches forward-up along
    // the line while the other draws back to the chest, the body rocking back on each pull
    nb("haul_line"); CYCLE.haul_line = (ph) => {
      const th = ph * 2 * Math.PI, h = (off) => { const s = Math.sin(th + off); return [lerp(7, 27, 0.5 + 0.5 * s), lerp(-57, -69, 0.5 + 0.5 * s)]; };
      return { lean: -6 + 4 * Math.abs(Math.sin(th)), bob: 3, legs: [{ a: 16, k: 10 }, { a: -16, k: 4 }], arms: [{ ik: h(0), elbow: "down" }, { ik: h(Math.PI), elbow: "down" }] };
    };
    // ---- prop slide_hook { color? (#9aa0a6 steel), grip? (#2b2d31) } — a folding steel hook for sliding down a line: a short T handle in
    // both fists, a flat shank up 10 units, the J curl over the line ahead with a small roller. Upright (stays screen-up). With pose
    // hook_slide the curl sits on the actor's y (the line).
    PROPS.slide_hook = (g, o) => {
      o = o || {}; const c = o.color || "#9aa0a6";
      el("path", { d: "M-0.9,0.4 L-0.9,-8.6 L0.9,-8.6 L0.9,0.4 Z", fill: c, stroke: INK, "stroke-width": 0.6, "stroke-linejoin": "round" }, g); // shank
      el("path", { d: "M0,-8.2 C0,-11.6 3.6,-11.8 3.9,-8.6 L3.9,-7.4", fill: "none", stroke: INK, "stroke-width": 2.5, "stroke-linecap": "round" }, g); // the curl (ink)
      el("path", { d: "M0,-8.2 C0,-11.6 3.6,-11.8 3.9,-8.6 L3.9,-7.4", fill: "none", stroke: c, "stroke-width": 1.3, "stroke-linecap": "round" }, g);
      el("circle", { cx: 1.95, cy: -9.1, r: 1.05, fill: "#55595e", stroke: INK, "stroke-width": 0.45 }, g); // roller on the line
      el("path", { d: "M-3.2,0.2 L3.2,0.2 L3.2,2.1 L-3.2,2.1 Z", fill: o.grip || "#2b2d31", stroke: INK, "stroke-width": 0.6, "stroke-linejoin": "round" }, g); // T handle
      el("path", { d: "M-0.5,-7.6 L-0.5,-1", fill: "none", stroke: "#e3e8ec", "stroke-width": 0.4, "stroke-linecap": "round" }, g);
    };
    PROP_UPRIGHT.add("slide_hook");
    // ---- body flight_bag { color? (#2b2b2b), at? "hip" (default) | "chest", strap? (#55595e) } — the pilot's small black flight bag
    // clipped to the parachute harness: a soft rounded case with a flap and a grey clip strap up to the harness (side view: in front of
    // the hip / belly; front view: the figure's right side of the belly (screen left, face 1); back view: hidden). List it after the
    // garment (and after parachute_pack).
    BODY.flight_bag = {
      over: true,
      make: (F, a, g) => { const c = a.color || "#2b2b2b"; return { st: el("path", { fill: "none", stroke: a.strap || "#55595e", "stroke-width": 1.1, "stroke-linecap": "round" }, g), b: el("path", { fill: c, stroke: INK, "stroke-width": 0.7, "stroke-linejoin": "round" }, g), f: el("path", { fill: shadeOf(c, 1.45), stroke: INK, "stroke-width": 0.5, "stroke-linejoin": "round" }, g), clip: el("path", { fill: "#9aa0a6", stroke: INK, "stroke-width": 0.35 }, g) }; },
      draw: (o, J, a) => {
        const v = J.view; if (v === "back") { for (const k of ["st", "b", "f", "clip"]) o[k].setAttribute("d", ""); return; }
        const u = J.up, pp = [-u[1], u[0]], chest = a.at === "chest", base = lerpP(J.sh, J.hip, chest ? 0.42 : 0.86);
        const M = v === "front" ? add(base, mul(pp, -3.6)) : add(base, mul(pp, 4.4)), Q = (x, y) => P(add(add(M, mul(pp, x)), mul(u, -y)));
        const w = v === "front" ? 3.1 : 2.6, h = 5.6;
        o.b.setAttribute("d", `M${Q(-w, -0.4)} L${Q(w, -0.4)} L${Q(w, h - 1.2)} Q${Q(w, h)} ${Q(w - 1.2, h)} L${Q(-w + 1.2, h)} Q${Q(-w, h)} ${Q(-w, h - 1.2)} Z`);
        o.f.setAttribute("d", `M${Q(-w - 0.2, -0.6)} L${Q(w + 0.2, -0.6)} L${Q(w + 0.2, 1.8)} Q${Q(0, 2.9)} ${Q(-w - 0.2, 1.8)} Z`);
        const top = v === "front" ? add(lerpP(J.sh, J.hip, 0.18), mul(pp, -3.4)) : add(J.sh, mul(pp, 2.4));
        o.st.setAttribute("d", `M${Q(0, -0.6)} L${P(top)}`);
        o.clip.setAttribute("d", `M${Q(-0.9, -1.6)} L${Q(0.9, -1.6)} L${Q(0.9, -0.4)} L${Q(-0.9, -0.4)} Z`);
      },
    };
    // ---- prop carbine `wrap: true | "<colour>"` (#8e949a steel grey) — a dull cloth wound round the handguard and the barrel (four
    // diagonal turns + two on the barrel, a loose end): "hide anything that shines". Without `wrap` = as before.
    {
      const c1 = PROPS.carbine;
      PROPS.carbine = (g, o) => {
        c1(g, o);
        if (!o || !o.wrap) return;
        const wc = typeof o.wrap === "string" ? o.wrap : "#8e949a", ln = shadeOf(wc, 0.62);
        gp(g, "M9.6,-6 L22.2,-5.9 L22.2,-0.9 L9.6,-0.8 Z", wc, 0.7); // the cloth over the handguard
        gp(g, "M22,-4.5 L27.2,-4.4 L27.2,-2.2 L22,-2.1 Z", wc, 0.6); // round the barrel
        el("path", { d: "M11,-6 L13,-0.8 M14,-6 L16,-0.8 M17,-5.9 L19,-0.9 M20,-5.9 L21.8,-1 M23.4,-4.5 L24.6,-2.1 M25.6,-4.4 L26.8,-2.2", fill: "none", stroke: ln, "stroke-width": 0.5, "stroke-linecap": "round" }, g);
        gp(g, "M15.4,-0.9 C15.6,0.8 14.8,1.8 13.6,2.4 L13,1.6 C13.8,1.1 14.2,0.3 14.2,-0.9 Z", wc, 0.5); // the loose end
      };
    }
    // ---- prop glow_stick { lit? (default true), color? (#7fe39a), halo? (× the halo radius, default 1) } (H2-E018 v11, 2026-11-21):
    // a thin plastic chemical light stick held in the fist (along the forearm, like `marker`): a pale tube with a bright green core and a
    // soft green halo when lit (no flame, no heat). A dropped / thrown one on a floor = a free prop + a `glow` object for its light.
    PROPS.glow_stick = (g, o) => {
      o = o || {}; const c = o.color || "#7fe39a", lit = o.lit !== false;
      if (lit) {
        const r = 9 * (o.halo ?? 1);
        el("ellipse", { cx: 5, cy: 0, rx: r * 1.25, ry: r, fill: c, opacity: 0.18 }, g);
        el("ellipse", { cx: 5, cy: 0, rx: r * 0.7, ry: r * 0.55, fill: c, opacity: 0.22 }, g);
      }
      el("path", { d: "M-1.2,-1 L10.4,-1 C11.4,-1 11.4,1 10.4,1 L-1.2,1 C-2.2,1 -2.2,-1 -1.2,-1 Z", fill: lit ? shadeOf(c, 1.15) : "#dfe7e0", stroke: INK, "stroke-width": 0.5 }, g);
      el("path", { d: "M0,0 L9.6,0", stroke: lit ? "#f2fff4" : "#b9c6bc", "stroke-width": 0.7, "stroke-linecap": "round", opacity: lit ? 0.95 : 0.6 }, g);
      el("path", { d: "M10.6,-0.6 C12,-0.6 12.6,0.8 11.6,1.4", fill: "none", stroke: INK, "stroke-width": 0.45 }, g); // the hanging loop
    };
    // ---- prop beaker { liquid? (#9fd3e6; null = empty), flask?: true (a conical flask instead) } (H2-E018 v11): lab glassware held like
    // `jar` (same frame): a clear glass beaker with a pouring lip and graduation ticks, liquid inside. Flames on it = a `fire` object.
    PROPS.beaker = (g, o) => {
      o = o || {}; const liq = o.liquid === undefined ? "#9fd3e6" : o.liquid;
      const body = o.flask ? "M-1.4,-10.6 L1.4,-10.6 L1.4,-7 L4.2,-1.2 C4.6,-0.4 4.2,0 3.4,0 L-3.4,0 C-4.2,0 -4.6,-0.4 -4.2,-1.2 L-1.4,-7 Z"
        : "M-3.4,0 L3.4,0 L3.6,-9.4 L4.4,-10.2 L-3.6,-10.2 L-3.6,-9.4 Z";
      if (liq) el("path", { d: o.flask ? "M-3.9,-0.6 L3.9,-0.6 L2.6,-3.6 L-2.6,-3.6 Z" : "M-3.2,-0.5 L3.2,-0.5 L3.3,-5.2 L-3.3,-5.2 Z", fill: liq, opacity: 0.8 }, g);
      el("path", { d: body, fill: "#e6f2f6", "fill-opacity": 0.35, stroke: INK, "stroke-width": 0.7, "stroke-linejoin": "round" }, g);
      if (!o.flask) el("path", { d: "M2.2,-3 L3.2,-3 M2.2,-5 L3.2,-5 M2.2,-7 L3.2,-7", stroke: INK, "stroke-width": 0.35 }, g);
      el("path", { d: o.flask ? "M-0.6,-9.6 L-0.6,-7.6" : "M-2.4,-8.4 L-2.2,-1.6", stroke: "#ffffff", "stroke-width": 0.6, "stroke-linecap": "round", opacity: 0.8 }, g);
    };
    // ---- carbine `bayonet: true` (H2-E018 v11, 2026-11-21: Cass's bayonet "while they are few") — a steel blade fixed under the
    // muzzle: a black ring on the barrel, the blade running on past the muzzle (point at x ≈ 40). Without it = as before.
    {
      const c2 = PROPS.carbine;
      PROPS.carbine = (g, o) => {
        c2(g, o);
        if (!o || !o.bayonet) return;
        gp(g, "M25.4,-4.6 L27,-4.6 L27,-0.6 L25.4,-0.6 Z", "#17191b", 0.6); // the mounting ring
        gp(g, "M26.6,-1.9 L37.2,-2.1 L40.4,-1.2 L37.2,-0.3 L26.6,-0.5 Z", "#c9cfd4", 0.7, { stroke: "#2a2d30" }); // the blade
        el("path", { d: "M28,-1.2 L37,-1.2", fill: "none", stroke: "#eef2f5", "stroke-width": 0.4, "stroke-linecap": "round" }, g);
      };
    }
    // ---- prop stethoscope { color? (#202226 tubing), metal? (#c9d0d6), centered?: true (about its middle: thrown / falling), lying?: true
    // (flat on a floor: the tubes in a loose loop) } — the ear tubes in a Y onto one tube, the round chest piece at the end
    PROPS.stethoscope = (g, o) => {
      o = o || {}; const tc = o.color || "#202226", mc = o.metal || "#c9d0d6", R = el("g", {}, g);
      const tube = o.lying ? "M-9,-1 C-12,-2.6 -11,-4.4 -7.4,-4 C-3.6,-3.6 -1,-1.6 2,-1.4 C5.2,-1.2 7.6,-2.8 9.6,-1.6" : "M-3.6,-9.6 C-4.6,-5.8 -2.6,-3.4 0,-2.2 C2.6,-3.4 4.6,-5.8 3.6,-9.6 M0,-2.2 C0.2,2 -1.4,5.2 0.6,8.4";
      el("path", { d: tube, fill: "none", stroke: INK, "stroke-width": 1.9, "stroke-linecap": "round" }, R);
      el("path", { d: tube, fill: "none", stroke: tc, "stroke-width": 1.0, "stroke-linecap": "round" }, R);
      const ears = o.lying ? [[-9, -1], [-7.4, -4]] : [[-3.6, -9.6], [3.6, -9.6]];
      ears.forEach(([x, y]) => el("circle", { cx: x, cy: y, r: 0.75, fill: mc, stroke: INK, "stroke-width": 0.35 }, R));
      const cp = o.lying ? [10.8, -1.4] : [0.6, 9.9];
      el("ellipse", { cx: cp[0], cy: cp[1], rx: 1.9, ry: o.lying ? 0.9 : 1.6, fill: mc, stroke: INK, "stroke-width": 0.55 }, R);
      el("ellipse", { cx: cp[0] - 0.4, cy: cp[1] - 0.3, rx: 0.8, ry: 0.45, fill: "#f2f5f7", opacity: 0.9 }, R);
      if (o.centered && !o.lying) R.setAttribute("transform", "translate(0,0)");
    };
  }
  // ---- H2-E034 engine pass B1 END (rig)
  // ---- H2-E034 engine pass C (rig, 2026-11-12): LYING TORSO GARMENTS. A tee / polo / jacket / coat / combat shirt / dress on a body lying
  // down (the torso within ~45° of horizontal: rest shapes, lie_*, crowd kills) was the standing box laid flat — square shoulders, square
  // hem, the arms hidden in a pile — and read as a coloured board across the bodies (H2-E034 sh_s10_027). Lying, the torso panel is drawn
  // body-shaped instead: rounded shoulders, a soft chest / back curve, a rounded hem. OPT-IN (F.softLie, set by the stage from crowd / actor
  // `soft_lie: true`): every older lying body stays as rendered. Upright figures are unchanged.
  {
    const lyingU = (J) => Math.abs(J.up[0]) > 0.7;
    const bodyPanel = (J, w1, w2, topOff, botOff) => {
      const u = J.up, pp = [-u[1], u[0]], top = add(J.sh, mul(u, topOff)), bot = add(J.hip, mul(u, botOff)), mid = lerpP(top, bot, 0.45);
      const A = add(top, mul(pp, -w1)), B = add(top, mul(pp, w1)), br = add(bot, mul(pp, w2 * 0.92)), bl = add(bot, mul(pp, -w2 * 0.92)), r = w1 * 0.95;
      return `M${P(bl)} Q${P(add(bot, mul(u, -1.1)))} ${P(br)} Q${P(add(mid, mul(pp, Math.max(w1, w2) + 1.1)))} ${P(B)} C${P(add(B, mul(u, r)))} ${P(add(A, mul(u, r)))} ${P(A)} Q${P(add(mid, mul(pp, -(Math.max(w1, w2) + 0.7))))} ${P(bl)} Z`;
    };
    const wrapG = (name, dims) => {
      const B0 = BODY[name]; if (!B0) return;
      BODY[name] = { ...B0, draw: (o, J, a, st, F) => { const r = B0.draw(o, J, a, st, F); const el2 = o.torso || o.d; if (el2 && F && F.softLie && J && J.up && lyingU(J)) el2.setAttribute("d", dims(J, a)); return r; } };
    };
    wrapG("polo", (J) => { const s = J.view === "side"; return bodyPanel(J, s ? 4.2 : 6.4, s ? 4.4 : 6.2, 1.6, 1); });
    wrapG("jacket", (J, a) => { const s = J.view === "side", coat = a.length === "coat"; return bodyPanel(J, s ? 4.2 : 6.4, s ? (coat ? 5.2 : 4.4) : coat ? 7.6 : 6.4, 1.6, coat ? -5 : 1); });
    wrapG("combat_shirt", (J) => { const s = J.view === "side"; return bodyPanel(J, s ? 4 : 6.5, s ? 3.6 : 5.5, 1.5, 0.6); });
    wrapG("dress", (J) => { // the skirt to the shins as before, the top rounded
      const u = J.up, pp = [-u[1], u[0]], s = J.view === "side", w1 = s ? 4 : 6, wh = s ? 4.2 : 5.2, top = add(J.sh, mul(u, 1.2)), hip = add(J.hip, mul(u, 3));
      const s0 = lerpP(J.knee[0], J.foot[0], 0.22), s1 = lerpP(J.knee[1], J.foot[1], 0.22), mid = lerpP(s0, s1, 0.5), spread = Math.abs((s0[0] - s1[0]) * pp[0] + (s0[1] - s1[1]) * pp[1]) / 2, hw = Math.max(spread + 4, s ? 8 : 9.5);
      const A = add(top, mul(pp, -w1)), B = add(top, mul(pp, w1)), r = w1 * 0.95;
      return `M${P(A)} C${P(add(A, mul(u, r)))} ${P(add(B, mul(u, r)))} ${P(B)} Q${P(add(lerpP(top, hip, 0.5), mul(pp, wh + 1)))} ${P(add(hip, mul(pp, wh)))} L${P(add(mid, mul(pp, hw)))} Q${P(add(mid, mul(u, -1.4)))} ${P(add(mid, mul(pp, -hw)))} L${P(add(hip, mul(pp, -wh)))} Q${P(add(lerpP(top, hip, 0.5), mul(pp, -(wh + 0.6))))} ${P(A)} Z`;
    });
  }
  // ---- H2-E034 engine pass C END (rig)
  // ---- H2-E034 upright throw (2026-11-13) — guide/baseballs.md "Upright throw". The stage step `throw { style: "upright" }`: a cold
  // throw standing STRAIGHT — feet planted as in `stand`, torso vertical, no crouch, no lunge, the free hand hanging at the side; only
  // the throwing arm (hand 1) moves: up beside the head (the blade behind the ear) → a short straight release forward at shoulder
  // height → the arm pointing at the target. Additive: new pose names only (stage.js block of the same name adds the style).
  {
    const LG = [{ a: 5, k: 2 }, { a: -5, k: 1 }], FREE = { a: 6, e: 8 };
    const ADD = {
      throw_upright_wind: () => ({ lean: 0, legs: LG, arms: [FREE, { ik: [-8, -84], elbow: "down" }] }),
      throw_upright: () => ({ lean: 2, legs: LG, arms: [FREE, { ik: [27, -79], elbow: "down" }] }),
      throw_upright_follow: () => ({ lean: 2, legs: LG, arms: [FREE, { ik: [26, -68], elbow: "down" }] }),
    };
    for (const k in ADD) { if (POSE[k]) throw new Error("H2 rig: E034 upright throw name taken: " + k); POSE[k] = ADD[k]; }
    if (H2_E031A.ballAt && H2_E031A.THROW_HAND) for (const k of Object.keys(ADD)) { const J = joints(POSE[k]()); H2_E031A.THROW_HAND[k] = H2_E031A.ballAt(J, 1).map((v) => +v.toFixed(1)); }
    if (H2_E031A.THROW_STYLES) H2_E031A.THROW_STYLES.upright = ["throw_upright_wind", "throw_upright", "throw_upright_follow"];
  }
  // ---- H2-E034 upright throw END (rig)