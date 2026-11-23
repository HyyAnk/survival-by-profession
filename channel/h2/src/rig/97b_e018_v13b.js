  // ---- H2-E018 v13b items (2026-11-23, from the v13 weak-spot list). Additive: new prop fields only — a prop without them draws as before.
  //  · carbine / marksman `mag: false` — the magazine out: an empty magazine well (a dark slot under the receiver). Read every frame from
  //    the prop the stage passes, so a step `{ t, prop: { type: "carbine", mag: false } }` (or the stage step `mag: false | true`) takes it
  //    out / puts it back without a redraw. Also on body `rifle_slung { mag: false }` and on loadout slots (`{ slot, item, mag: false }`).
  //  · carbine / marksman `light: true` — a weapon light: a black torch under the handguard with a pale lens (the beam + its light on the
  //    figures = stage.js block "H2-E018 v13b", it follows the gun). H2.V13B.LENS = the lens point in the gun frame per gun type.
  //  · fire_axe `carry: "shoulder"` — carried on the shoulder: the haft from the fist (in front of the chest, the stage IKs that arm) over the
  //    near shoulder, the head behind the back. `edge: "down"` turns the blade down the back (default: up, away from the neck).
  //    On a low crawl (the stage marks J._lc13b) the axe is DRAGGED in the leading hand: lying flat on the floor, the haft trailing back.
  //  · fire_axe `lying: true` (+ `rot` = its heading on the floor, deg; 0 = handle along the screen) — a free / dropped axe lying flat
  //    (the head on its side, foreshortened by the floor), origin = the middle of the haft on the floor; never drawn upright.
  //  · water_drum `anchor: "base"` — a free drum standing ON its origin (origin = the bottom middle; without it the drum hangs below
  //    its origin like the carried one).
  //    Guide: pipeline/h2/guide/cast-items.md "H2-E018 v13b items".
  {
    const RL13 = { on: () => { const c = window.H2_DATA && window.H2_DATA.cast; return !!((c && c.motion >= 36) || (H2_MATRIX && H2_MATRIX._shot37)); } }; // the clear reload's gate (below)
    const LENS13B = { carbine: [22.2, 0.2], marksman: [24.8, 0.2] }, WELL13B = { carbine: [4.6, 8.6], marksman: [4.8, 8.6] };
    const TORCH13B = { carbine: 13.6, marksman: 16.2 };
    // the empty well / the torch, made on first use (an old prop never gets them: its DOM stays identical)
    const sync13b = (g, type, cur) => {
      if (!cur) return;
      if (cur.mag === false) {
        if (!g.__mw13) { const w = WELL13B[type]; g.__mw13 = gp(g, `M${w[0]},-1.2 L${w[1]},-1.2 L${w[1] - 0.3},0.6 L${w[0] + 0.2},0.6 Z`, "#0b0c0d", 0.6); }
        if (g.__mag) g.__mag.setAttribute("opacity", 0);
        g.__mw13.setAttribute("opacity", 1);
      } else if (g.__mw13) g.__mw13.setAttribute("opacity", 0);
      if (cur.light) {
        if (!g.__tl13) {
          const x0 = TORCH13B[type], L = LENS13B[type], T = el("g", {}, g);
          gp(T, `M${x0},-1.6 L${L[0] - 1.4},-1.6 L${L[0] - 1.4},2 L${x0},2 Z`, "#17191b", 0.6); // the torch body on the rail
          gp(T, `M${L[0] - 1.6},-2.2 L${L[0] - 0.2},-2.2 L${L[0] - 0.2},2.6 L${L[0] - 1.6},2.6 Z`, "#3b3f44", 0.55); // the bezel
          el("ellipse", { cx: L[0], cy: L[1], rx: 0.55, ry: 1.9, fill: "#f6f8e6", stroke: INK, "stroke-width": 0.4 }, T); // the lens
          g.__tl13 = T;
        }
        g.__tl13.setAttribute("opacity", 1);
      } else if (g.__tl13) g.__tl13.setAttribute("opacity", 0);
    };
    for (const type of ["carbine", "marksman"]) {
      const g0 = PROPS[type];
      PROPS[type] = (g, o) => {
        g0(g, o);
        sync13b(g, type, o);
        const p0 = g.__place;
        if (p0) g.__place = (J, st, pr) => {
          const r = p0(J, st, pr); sync13b(g, type, (st && st.prop) || pr || o);
          if (J && J.mag && g.__hmag && !g.__hm13 && RL13.on()) { g.__hm13 = true; g.__hmag.setAttribute("fill", "#5a6169"); } // the clear reload: the magazine in the hand reads on a black glove
          return r;
        };
      };
    }
    // ---- the CLEAR reload (owner weak spot "the reload freezes", H2-E018 v13b): the old cycle moves only the support hand ~10 units in front
    // of the chest — with a black magazine on a black glove it reads as a figure holding one pose. On at motion ≥ 36 (cast, or a shot of its own
    // at 37+) or cycle `clear: true` (`clear: false` = the old one): the muzzle tips up and the head looks down at the well while the magazine
    // is out, the hand drops the old one to the belt pouch at the hip and comes back with the new one, a slap jolts the body, the charging
    // handle is pulled back to the cheek; the held magazine is drawn grey with a highlight. Shotgun shells (`kind: "shells"`) are untouched.
    {
      const M36R = RL13.on;
      const rl0 = CYCLE.reload;
      CYCLE.reload = (ph, c) => {
        const o = rl0(ph, c);
        if (c && c.kind === "shells") return o;
        if (!((c && c.clear === true) || (M36R() && !(c && c.clear === false)))) return o;
        const p = ((ph % 1) + 1) % 1, cl = (v) => Math.max(0, Math.min(1, v));
        const k = smooth(cl((p - 0.06) / 0.12)) * (1 - smooth(cl((p - 0.64) / 0.14))); // the gun tipped up / the head down while the mag is out
        const slap = p > 0.58 && p < 0.7 ? Math.sin(Math.PI * (p - 0.58) / 0.12) : 0, rack = p > 0.74 && p < 0.9 ? Math.sin(Math.PI * (p - 0.74) / 0.16) : 0;
        const arm1 = (o.arms && o.arms[1]) || { a: 20, e: 60 };
        const out = { ...o, aim: (o.aim ?? 22) - 28 * k, ht: (o.ht || 0) + 12 * k + 4 * slap, lean: (o.lean || 0) + 5 * slap - 3 * rack };
        if (p > 0.12 && p < 0.62) { // off the gun: well → belt pouch (hip, forward) → well, on the tipped gun
          const J = joints({ ...out, grip2: false, arms: [{ a: 20, e: 40 }, arm1] }), ar = out.aim * D2R, h = J.hand[1];
          const wp = [h[0] + 6.6 * Math.cos(ar) - 1 * Math.sin(ar), h[1] + 6.6 * Math.sin(ar) + 1 * Math.cos(ar)], pouch = [J.sh[0] + 9, J.sh[1] + 30];
          const u1 = smooth(cl((p - 0.12) / 0.16)), u2 = smooth(cl((p - 0.44) / 0.16));
          const T = p < 0.28 ? lerpP(wp, pouch, u1) : p < 0.44 ? [pouch[0] + 1.5 * Math.sin((p - 0.28) * 40), pouch[1]] : lerpP(pouch, wp, u2);
          out.grip2 = false; out.arms = [{ ik: T, elbow: "down" }, arm1];
        } else if (p >= 0.72 && p < 0.9) out.grip2 = lerpP([-1.6, -6.4], [-7.5, -6.6], rack); // the charging handle pulled back to the cheek
        return out;
      };
    }
    { // rifle_slung { mag: false, light: true } (the drawing is made once: the item does not change during a shot)
      const rs0 = BODY.rifle_slung;
      BODY.rifle_slung = { ...rs0, make: (F, a, g) => { const o = rs0.make(F, a, g); if (o && o.g && a && (a.mag === false || a.light)) sync13b(o.g, LENS13B[a.gun] ? a.gun : "carbine", a); return o; } };
    }

    // ---- fire_axe: lying flat (free / dropped / dragged), carried on the shoulder
    const FA_HEAD13B = [[32.4, -2.8], [32.6, -5.6], [30.4, -9.2], [28.4, -12.6], [33, -14.4], [39.4, -14.4], [44, -12.6], [42, -9.2], [39.8, -5.6], [40, -2.8], [40, 2.8], [37.6, 7.8], [34.8, 7.8], [32.4, 2.8]];
    const FA_K13B = 0.36; // the floor's foreshortening (across the screen = 1, into the depth = 0.36)
    // the axe lying on the floor, heading `yaw` (deg): handle -4 … 38 along the heading, the head flat on its side; origin = `at` along the
    // handle (17 = the middle of the haft; 28 = just under the head: the grip of a dragged axe)
    function lyingAxe13b(parent, yaw, at) {
      const r = (yaw || 0) * D2R, c = Math.cos(r), s = Math.sin(r);
      const pr = (x, y) => { const u = x - at; return [u * c - y * s, FA_K13B * (u * s + y * c)]; };
      const G = el("g", {}, parent), Q = (p) => P(pr(p[0], p[1]));
      el("ellipse", { cx: n2(pr(17, 0)[0]), cy: n2(pr(17, 0)[1] + 1.2), rx: n2(Math.abs(23 * c) + 6), ry: n2(2.6 + Math.abs(9 * s) * FA_K13B), fill: "#000", opacity: 0.16 }, G); // its shadow
      pole(G, `M${Q([-4, 0])} L${Q([38, 0])}`, "#b9874e", 3.2, 1.9);
      el("path", { d: "M" + FA_HEAD13B.map(Q).join(" L") + " Z", fill: "#c8102e", stroke: INK, "stroke-width": 1, "stroke-linejoin": "round" }, G);
      el("path", { d: `M${Q([29.4, -11.8])} L${Q([36.2, -12.9])} L${Q([43, -11.8])}`, fill: "none", stroke: "#e4e8ea", "stroke-width": 1.1, "stroke-linecap": "round", "stroke-linejoin": "round" }, G);
      return G;
    }
    const fa0 = PROPS.fire_axe;
    PROPS.fire_axe = (g, o) => {
      if (o && o.lying) { // free prop: OBJ.prop turns the group by `rot` — undo that, the heading is drawn into the floor instead
        const inner = el("g", { transform: `rotate(${n2(-(o.rot || 0))})` }, g);
        lyingAxe13b(inner, o.rot || 0, 17);
        return;
      }
      fa0(g, o);
      const p0 = g.__place;
      g.__place = (J, st, pr) => {
        const cur = (st && st.prop) || pr || o || {}, i = cur.hand ?? 1;
        const lc = !!(J && J._lc13b), sh = !lc && cur.carry === "shoulder";
        if (!lc && !sh) { // the usual hold: put back what a drag hid, then the old placement
          if (g.__std13) { g.__std13.forEach((e) => e.removeAttribute("visibility")); g.__drag13.setAttribute("visibility", "hidden"); }
          return p0 ? p0(J, st, pr) : false;
        }
        if (lc) { // dragged in the leading hand: lying flat, the haft trailing back along the floor
          if (!g.__drag13) { g.__std13 = Array.from(g.children); g.__drag13 = lyingAxe13b(g, -8, 28); }
          g.__std13.forEach((e) => e.setAttribute("visibility", "hidden")); g.__drag13.removeAttribute("visibility");
          const h = J.hand[i];
          g.setAttribute("transform", `translate(${n2(h[0])},${n2(Math.max(h[1], -2.6))}) scale(${n2(cur.scale || 1)})`);
          return true;
        }
        if (g.__std13) { g.__std13.forEach((e) => e.removeAttribute("visibility")); g.__drag13.setAttribute("visibility", "hidden"); }
        // on the shoulder: from the fist through the top of the near shoulder; the fist holds the haft 3 up from its butt
        const h = J.hand[i], u = J.up || [0, -1], side = !J.view || J.view === "side";
        const R = side ? [J.sh[0] + u[0] * 2.6 + u[1] * 2.2, J.sh[1] + u[1] * 2.6 - u[0] * 2.2] : [h[0] + (h[0] - J.sh[0]) * 0.2, h[1] - 12]; // front / back: the haft up over the shoulder
        let a = Math.atan2(R[1] - h[1], R[0] - h[0]) / D2R;
        if (Math.hypot(R[0] - h[0], R[1] - h[1]) < 2) a = -150;
        const e32 = !!cur.e32fwd, flip = cur.edge === "down";
        // e32fwd frame: the haft along +y (edge on −x); old frame: along +x (blade on −y)
        const T = e32 ? `rotate(${n2(a - 90)})${flip ? " scale(-1,1)" : ""} translate(0,-3)` : `rotate(${n2(a)})${flip ? "" : " scale(1,-1)"} translate(-3,0)`;
        g.setAttribute("transform", `translate(${P(h)}) ${T} scale(${n2(cur.scale || 1)})`);
        return true;
      };
    };

    // ---- water_drum `anchor: "base"`: the drum stands on its origin
    const wd0 = PROPS.water_drum;
    PROPS.water_drum = (g, o) => { if (o && o.anchor === "base" && !o.back) return wd0(el("g", { transform: "translate(1,-27.6)" }, g), o); return wd0(g, o); };

    window.H2.V13B = { LENS: LENS13B, lyingAxe: lyingAxe13b };
  }
  // ---- H2-E018 v13b items END (rig)
