  const H = window.H2, { el, POSE, CYCLE, EXPR, joints, blendJ: blendJ1, figure, draw, resolve, generic, seg, smooth, lerp, rng, hash, tremble, breathe } = H;
  const D2R = Math.PI / 180;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  // ---- Hook Registry (2026-11-22, Gói 3): explicit, inspectable lifecycle hooks replacing nested closure monkey-patching.
  // Mount `pre` hooks run LIFO (outer-to-inner, identical to `pre(S); m0(S)`) and `post` hooks run FIFO (inner-to-outer,
  // identical to `m0(S); post(S)`). `onJoints` chains post-processors on `actorJointsCore`; `onCam` / `onFrame` / `onUnmount`
  // are ordered by numeric `order`. Inspect live hooks via `H2Stage.hooks.summary()`.
  const HOOKS = {
    mountPre: [],
    mountPost: [],
    joints: [],
    cam: [],
    frame: [],
    unmount: [],
    onMount(name, { pre, post } = {}) {
      if (pre) this.mountPre.push({ name, fn: pre });
      if (post) this.mountPost.push({ name, fn: post });
    },
    runMount(S) {
      for (let i = this.mountPre.length - 1; i >= 0; i--) this.mountPre[i].fn(S);
      for (let i = 0; i < this.mountPost.length; i++) this.mountPost[i].fn(S);
    },
    onJoints(name, fn) {
      const idx = this.joints.length;
      this.joints.push({ name, fn });
      return (A, st, t, depth) => runJointsUpto(A, st, t, depth, idx);
    },
    onCam(name, fn, order = 50) { this.cam.push({ name, fn, order }); this.cam.sort((a, b) => a.order - b.order); },
    runCam(S, C, c, t, out) { for (let i = 0; i < this.cam.length; i++) this.cam[i].fn(S, C, c, t, out); },
    onFrame(name, fn, order = 50) { this.frame.push({ name, fn, order }); this.frame.sort((a, b) => a.order - b.order); },
    runFrame(S, t, z, cB28) { for (let i = 0; i < this.frame.length; i++) this.frame[i].fn(S, t, z, cB28); },
    onUnmount(name, fn, order = 50) { this.unmount.push({ name, fn, order }); this.unmount.sort((a, b) => a.order - b.order); },
    runUnmount(S) { for (let i = 0; i < this.unmount.length; i++) this.unmount[i].fn(S); },
    summary() {
      return {
        mountPre: this.mountPre.map((h) => h.name).reverse(),
        mountPost: this.mountPost.map((h) => h.name),
        joints: this.joints.map((h) => h.name),
        cam: this.cam.map((h) => h.name),
        frame: this.frame.map((h) => h.name),
        unmount: this.unmount.map((h) => h.name),
      };
    },
  };
  // natural-motion pass (2026-11-06): `h2/cast.json → motion: 2` = bone-length blends (blendJ2), overlapping action /
  // anticipation / follow-through (flowU) and idle life (idleLife). Without it (every episode built before) = motion 1, frame-identical.
  const M2 = () => { const c = window.H2_DATA && window.H2_DATA.cast; return !!(c && c.motion >= 2); };
  // motion 13 (H2-E036 engine pass, 2026-11-16): level decks (`size_x`), fall_off without the flip, vehicles on area grounds, rounds at
  // climbers / runners, firing from a seat, soft char on fuel_sheet, insidePlate behind a rising shutter, region boxes. Hooks: "M13".
  const M13 = () => { const c = window.H2_DATA && window.H2_DATA.cast; return !!(c && c.motion >= 13); };
  let V24 = null; // motion 24 (3-D vehicles): set by the block "motion 24 pass: 3-D vehicles" near the end of this file
  // motion 30 (H2-E018 fix pass, 2026-11-22): army_truck in 3-D (motion-24 block), fuel_sheet soft sheen + a continuous fire sheet,
  // the lightning strike. On with h2/cast.json `motion >= 30` OR the shot's `stage.motion >= 30` (S = the stage). Hooks: "M30E".
  const M30E = (S) => { const c = window.H2_DATA && window.H2_DATA.cast, st = S && S.shot && S.shot.stage; return !!((c && c.motion >= 30) || (st && st.motion >= 30)); };
  // motion 14 (H2-E036 engine pass M14, 2026-11-18; guide/fight-variety.md "Motion 14"): melee — the halligan / long-bar blows, kicks
  // that knock the dead down, space-maker kicks. On with h2/cast.json `motion: 14` OR a shot's `stage.motion: 14` (mountShot sets
  // H.MATRIX._shot14 while it mounts that shot; every motion-14 item is decided at mount). Hooks: "M14".
  const M14 = () => { const c = window.H2_DATA && window.H2_DATA.cast; return !!((c && c.motion >= 14) || (H.MATRIX && H.MATRIX._shot14)); };
  // motion 15 (H2-E037 engine pass C, 2026-11-19; guide/everyday-acting.md "Motion 15", guide/ground-fights.md "Motion 15"): a body
  // after `fall_off` / `tumble` is aimed at where it LIES, cycles on a seated / kneeling figure keep its legs, a slipped-off item's
  // prop takes the item's colour, the recorder's top face. On with h2/cast.json `motion: 15` OR a shot's `stage.motion: 15` — decided
  // at mount and kept on the shot's actors (A._m15), so a later mount never changes it. Hooks: "M15".
  const M15cast = () => { const c = window.H2_DATA && window.H2_DATA.cast; return !!(c && c.motion >= 15); };
  // M13 painted fire (H2-E036 fix pass X2, 2026-11-16; set-pieces.md "Painted fire (motion 13)"): `fire` and fuel_sheet flames are no
  // longer single orange triangles — each flame = 2–4 licking tongues of varied height (each flickers and sways on its own), a vertical
  // gradient (dark-red tips → orange → yellow base) with a thin red outline, an inner orange tongue, a soft blurred pale-yellow core and a
  // blurred ember bed that joins neighbours into one burning mass; embers rise from the lit flames. Motion < 13 = the old flames.
  const F13 = (() => {
    const f = (v) => String(Math.round(v * 10) / 10), fr = (v) => v - Math.floor(v);
    const kit = (defs, u) => {
      const lg = (id, stops) => { const g = el("linearGradient", { id, x1: 0, y1: 0, x2: 0, y2: 1 }, defs); stops.forEach(([of, c]) => el("stop", { offset: of, "stop-color": c }, g)); return `url(#${id})`; };
      const bl = (id, sd) => { const F = el("filter", { id, x: "-60%", y: "-60%", width: "220%", height: "220%" }, defs); el("feGaussianBlur", { stdDeviation: sd }, F); return `url(#${id})`; };
      return { outer: lg(u + "f13o", [[0, "#9e1f0c"], [0.28, "#d23c17"], [0.6, "#ef7224"], [1, "#ffac3a"]]), mid: lg(u + "f13m", [[0, "#f48a2c"], [0.5, "#ffb03a"], [1, "#ffd862"]]),
        soft: bl(u + "f13s", 2.6), bedF: bl(u + "f13b", 8) };
    };
    const layers = (parent, K) => ({ bed: el("g", { filter: K.bedF, opacity: 0.75 }, parent), outer: el("g", {}, parent), mid: el("g", {}, parent), core: el("g", { filter: K.soft }, parent) });
    const unit = (L, K) => ({ bed: el("ellipse", { fill: "#ffa53e", opacity: 0 }, L.bed), o: el("path", { fill: K.outer, stroke: "#8a200b", "stroke-width": 1.1, "stroke-linejoin": "round", opacity: 0 }, L.outer),
      m: el("path", { fill: K.mid, opacity: 0 }, L.mid), c: el("path", { fill: "#fff3b4", opacity: 0 }, L.core) });
    // one flame outline: nt tongues across the base, the tallest near the middle; sp = wind lean (−1…1 of the half width)
    const path = (cx, base, bw, hh, t, s, nt, sp) => {
      const mi = Math.max(0, Math.min(nt - 1, Math.floor(nt / 2) + (s < 0.3 ? -1 : s > 0.7 ? 1 : 0))), T = [];
      for (let j = 0; j < nt; j++) {
        const u = nt === 1 ? 0 : -0.6 + 1.2 * j / (nt - 1), ph = s * 40 + j * 2.3, hv = j === mi ? 1 : 0.42 + 0.36 * fr(s * (7 + j * 13));
        const h = hh * hv * (0.84 + 0.11 * Math.sin(t * (7 + 3 * j + s * 5) + ph) + 0.06 * Math.sin(t * (17 + 5 * j) + ph * 1.7));
        const sw = (sp + 0.35 * Math.sin(t * (3.2 + j * 0.9 + s * 2) + ph)) * bw * (h / Math.max(1, hh));
        T.push([cx + u * bw + sw, base - h, h]);
      }
      let d = `M${f(cx - bw)},${f(base)} C${f(cx - bw * 1.12)},${f(base - T[0][2] * 0.38)} ${f(T[0][0] - bw * 0.34)},${f(base - T[0][2] * 0.72)} ${f(T[0][0])},${f(T[0][1])}`;
      for (let j = 0; j + 1 < nt; j++) {
        const A = T[j], B = T[j + 1], vx = (A[0] + B[0]) / 2, vy = base - Math.min(A[2], B[2]) * 0.4;
        d += ` C${f(A[0] + bw * 0.12)},${f(A[1] + A[2] * 0.22)} ${f(vx - bw * 0.1)},${f(vy - A[2] * 0.06)} ${f(vx)},${f(vy)}`;
        d += ` C${f(vx + bw * 0.06)},${f(vy - B[2] * 0.1)} ${f(B[0] - bw * 0.26)},${f(B[1] + B[2] * 0.3)} ${f(B[0])},${f(B[1])}`;
      }
      const Z = T[nt - 1];
      return d + ` C${f(Z[0] + bw * 0.14)},${f(Z[1] + Z[2] * 0.3)} ${f(cx + bw * 1.12)},${f(base - Z[2] * 0.35)} ${f(cx + bw)},${f(base)} Q${f(cx)},${f(base + bw * 0.22)} ${f(cx - bw)},${f(base)} Z`;
    };
    const hideU = (U) => { U.bed.setAttribute("opacity", 0); U.o.setAttribute("opacity", 0); U.m.setAttribute("opacity", 0); U.c.setAttribute("opacity", 0); };
    const drawU = (U, cx, base, bw, hh, t, s, sp, op) => {
      if (hh < 0.6 || op <= 0.01) return hideU(U);
      const nt = 2 + Math.floor(fr(s * 7.31) * 2.999);
      U.o.setAttribute("d", path(cx, base, bw, hh, t, s, nt, sp));
      U.m.setAttribute("d", path(cx + bw * 0.05, base, bw * 0.66, hh * 0.64, t * 1.1 + 0.7, fr(s * 3.7), Math.max(2, nt - 1), sp * 0.8));
      U.c.setAttribute("d", path(cx, base, bw * 0.42, hh * 0.34, t * 1.25 + 1.3, fr(s * 5.3), 2, sp * 0.6));
      U.bed.setAttribute("cx", f(cx)); U.bed.setAttribute("cy", f(base - bw * 0.05)); U.bed.setAttribute("rx", f(bw * 1.5)); U.bed.setAttribute("ry", f(Math.max(3, bw * 0.4)));
      U.o.setAttribute("opacity", (0.96 * op).toFixed(3)); U.m.setAttribute("opacity", (0.95 * op).toFixed(3)); U.c.setAttribute("opacity", (0.9 * op).toFixed(3)); U.bed.setAttribute("opacity", (0.8 * op).toFixed(3));
    };
    // embers: small sparks rising from the lit flames ({ x, y (base), h }), drifting with the wind
    const embers = (parent, n, key) => Array.from({ length: n }, (_, j) => ({ e: el("circle", { fill: j % 3 ? "#ffd666" : "#ff8a2a", opacity: 0 }, parent), j, s: (hash(key + "em" + j) % 1000) / 1000 }));
    const drawEmbers = (EM, src, t, t0, wind, op, key) => EM.forEach((P) => {
      const per = 2.4, tt = t - t0 - P.s * per;
      if (tt < 0 || !src.length || op <= 0.01) { P.e.setAttribute("opacity", 0); return; }
      const cyc = Math.floor(tt / per), age = (tt % per) / per, rr = rng(hash(key + P.j + ":" + cyc)), F = src[Math.floor(rr() * src.length)], h = F.h;
      P.e.setAttribute("cx", f(F.x + (rr() - 0.5) * h * 0.6 + wind * age * per * 1.3 + Math.sin(t * 3 + P.j) * h * 0.12));
      P.e.setAttribute("cy", f(F.y - h * (0.6 + 2.6 * age * (0.7 + 0.6 * rr()))));
      P.e.setAttribute("r", f(Math.max(1.4, h * 0.026) * (1 - age * 0.5)));
      P.e.setAttribute("opacity", (op * (age < 0.1 ? age / 0.1 : 1 - age) * (0.65 + 0.35 * Math.sin(t * 21 + P.j))).toFixed(3));
    });
    return { kit, layers, unit, drawU, hideU, embers, drawEmbers };
  })();
  // M17 fire pass (2026-11-19, after H2-E038; guide/set-pieces.md "Fire (motion 17)"). On with h2/cast.json `motion: 17` OR a shot's
  // `stage.motion: 17` — decided at mount (S.m17) and kept on its objects / burning actors / crowds. A flame unit is no longer a fat
  // lobe: 3–5 SLENDER licking tongues (half width ≈ 0.27 × the height) with sharp tips that sway more than their roots, a tallest
  // tongue off-centre, valleys at varied heights and a detached flick that breaks off the top and rises; `fire` sizes its units from
  // its height (wide fires = more units, never wider ones); fuel_sheet / path_fire flames use them (no 1.3 overshoot, a near-lens cap);
  // a burning body = one flame mantle along its bones (rising world-up, joined into one burning mass, catching from the chest out),
  // a dark smoke column, a ground glow; burnt = the WHOLE figure charred (clothes, hair, headwear, head) + glowing specks that die
  // out; flame_jet = a wider roaring stream with tongues licking up off it and a rolling bloom at the end. Motion < 17 = unchanged.
  const M17cast = () => { const c = window.H2_DATA && window.H2_DATA.cast; return !!(c && c.motion >= 17); };
  const M18cast = () => { const c = window.H2_DATA && window.H2_DATA.cast; return !!(c && c.motion >= 18); };
  const F17 = (() => {
    const f = (v) => String(Math.round(v * 10) / 10), fr = (v) => v - Math.floor(v);
    // layers: the outline of every unit is drawn UNDER all the fills (layer `line`), so overlapping units read as ONE burning mass with
    // one outer outline (no scale-like inner edges)
    const layers = (parent, K) => ({ bed: el("g", { filter: K.bedF, opacity: 0.75 }, parent), line: el("g", {}, parent), outer: el("g", {}, parent), mid: el("g", {}, parent), core: el("g", { filter: K.soft }, parent) });
    const unit = (L, K) => {
      const U = F13.unit(L, K); U.o.setAttribute("stroke", "none");
      const ln = (sw) => el("path", { fill: "#8a200b", stroke: "#8a200b", "stroke-width": sw, "stroke-linejoin": "round", opacity: 0 }, L.line || L.outer);
      return { ...U, ol: ln(2.4), fl: ln(1.6), fk: el("path", { fill: K.outer, opacity: 0 }, L.outer), fm: el("path", { fill: "#ffc24a", opacity: 0 }, L.mid) };
    };
    // nt slender tongues across a base 2·bw wide; sp = lean (−1…1); the tips sway, the roots stay
    const path = (cx, base, bw, hh, t, s, nt, sp, rb) => {
      const T = [], mi = Math.min(nt - 1, Math.floor(fr(s * 5.17) * nt));
      for (let j = 0; j < nt; j++) {
        const u = nt === 1 ? 0 : -0.64 + 1.28 * (j + 0.22 * (fr(s * (3 + j * 7)) - 0.5)) / (nt - 1), ph = s * 40 + j * 2.3;
        const hv = j === mi ? 1 : 0.36 + 0.44 * fr(s * (7 + j * 13));
        const h = hh * hv * (0.8 + 0.13 * Math.sin(t * (8 + 3 * j + s * 5) + ph) + 0.07 * Math.sin(t * (21 + 5 * j) + ph * 1.7));
        const sw = (sp * 1.1 + 0.42 * Math.sin(t * (3.4 + j * 0.9 + s * 2) + ph) + 0.12 * Math.sin(t * (9 + j) + ph * 0.6)) * bw * (h / Math.max(1, hh));
        T.push([cx + u * bw + sw, base - h, h, u, sw]);
      }
      const A0 = T[0], tw = (bw * 0.64) / Math.max(1, nt - 1); // half the tongue spacing: the flanks near a tip bulge by it (round licks, not needles)
      let d = `M${f(cx - bw)},${f(base)} C${f(cx - bw * 1.06)},${f(base - A0[2] * 0.34)} ${f(A0[0] - tw * 0.8 - A0[4] * 0.4)},${f(A0[1] + A0[2] * 0.24)} ${f(A0[0])},${f(A0[1])}`;
      for (let j = 0; j + 1 < nt; j++) {
        const A = T[j], B = T[j + 1], vx = cx + ((A[3] + B[3]) / 2) * bw + (A[4] + B[4]) * 0.15, vy = base - Math.min(A[2], B[2]) * (0.26 + 0.18 * fr(s * (11 + j * 5)) + clamp((hh / Math.max(1, bw) - 3) * 0.05, 0, 0.25)); // a tall unit keeps a full body, tongues only at the top
        d += ` C${f(A[0] + tw * 0.75)},${f(A[1] + A[2] * 0.2)} ${f(vx - bw * 0.05)},${f(vy - A[2] * 0.14)} ${f(vx)},${f(vy)}`;
        d += ` C${f(vx + bw * 0.03)},${f(vy - B[2] * 0.16)} ${f(B[0] - tw * 0.75 - B[4] * 0.3)},${f(B[1] + B[2] * 0.22)} ${f(B[0])},${f(B[1])}`;
      }
      const Z = T[nt - 1];
      d += rb ? ` C${f(Z[0] + tw * 0.8 - Z[4] * 0.3)},${f(Z[1] + Z[2] * 0.24)} ${f(cx + bw * 1.06)},${f(base - Z[2] * 0.3)} ${f(cx + bw)},${f(base)} C${f(cx + bw * 0.95)},${f(base + bw * rb * 0.7)} ${f(cx + bw * 0.45)},${f(base + bw * rb)} ${f(cx)},${f(base + bw * rb)} C${f(cx - bw * 0.45)},${f(base + bw * rb)} ${f(cx - bw * 0.95)},${f(base + bw * rb * 0.7)} ${f(cx - bw)},${f(base)} Z`
        : ` C${f(Z[0] + tw * 0.8 - Z[4] * 0.3)},${f(Z[1] + Z[2] * 0.24)} ${f(cx + bw * 1.06)},${f(base - Z[2] * 0.3)} ${f(cx + bw)},${f(base)} Q${f(cx)},${f(base + bw * 0.18)} ${f(cx - bw)},${f(base)} Z`;
      return { d, tip: T[mi] };
    };
    const drop = (x, y, r) => `M${f(x)},${f(y - 3.4 * r)} C${f(x + 0.3 * r)},${f(y - 1.8 * r)} ${f(x + r)},${f(y - 0.8 * r)} ${f(x + r)},${f(y)} A${f(r)},${f(r)} 0 0 1 ${f(x - r)},${f(y)} C${f(x - r)},${f(y - 0.8 * r)} ${f(x - 0.3 * r)},${f(y - 1.8 * r)} ${f(x)},${f(y - 3.4 * r)} Z`;
    const hideU = (U) => { F13.hideU(U); U.ol.setAttribute("opacity", 0); U.fl.setAttribute("opacity", 0); U.fk.setAttribute("opacity", 0); U.fm.setAttribute("opacity", 0); };
    // rb (optional): a ROUND bottom bw·rb deep — units stacked up a body join in scallops instead of flat-bottomed steps
    const drawU = (U, cx, base, bw, hh, t, s, sp, op, rb) => {
      if (hh < 0.6 || op <= 0.01) return hideU(U);
      if (bw > hh * 0.8 && CUR && CUR.m42) { if (hh < 2.2) return hideU(U); bw = Math.max(hh * 0.8, bw * 0.3); if (rb) rb = Math.min(rb, 0.35); } // motion 42 (kit 2026-11-23): a dying / low unit shrinks into a small tongue, never a flat orange lens (lying bodies, low sheets)
      const nt = hh < 14 ? 2 : Math.min(3 + Math.floor(fr(s * 7.31) * 2.999), Math.max(2, Math.round((bw / hh) * 12))), O = path(cx, base, bw, hh, t, s, nt, sp, rb); // a tall narrow unit: fewer, fuller tongues (no needles)
      U.o.setAttribute("d", O.d); U.ol.setAttribute("d", O.d); U.ol.setAttribute("opacity", (0.97 * op).toFixed(3));
      U.m.setAttribute("d", path(cx + bw * 0.04, base, bw * 0.62, hh * 0.66, t * 1.1 + 0.7, fr(s * 3.7), Math.max(2, nt - 1), sp * 0.85, rb && rb * 0.8).d);
      U.c.setAttribute("d", path(cx, base, bw * 0.36, hh * 0.36, t * 1.3 + 1.3, fr(s * 5.3), 2, sp * 0.6, rb && rb * 0.6).d);
      U.bed.setAttribute("cx", f(cx)); U.bed.setAttribute("cy", f(base - bw * 0.05)); U.bed.setAttribute("rx", f(bw * 1.3)); U.bed.setAttribute("ry", f(Math.max(2, bw * 0.35)));
      U.o.setAttribute("opacity", (0.97 * op).toFixed(3)); U.m.setAttribute("opacity", (0.95 * op).toFixed(3)); U.c.setAttribute("opacity", (0.9 * op).toFixed(3)); U.bed.setAttribute("opacity", (0.75 * op).toFixed(3));
      // the flick: a tongue tip breaking off the tallest tongue and rising as it shrinks (not every cycle)
      const per = 0.45 + 0.3 * fr(s * 9.1), cyc = Math.floor(t / per + s), ph = fr(t / per + s), show = fr(s * 13 + cyc * 0.37) < 0.5 && hh > 10;
      if (!show) { U.fl.setAttribute("opacity", 0); U.fk.setAttribute("opacity", 0); U.fm.setAttribute("opacity", 0); return; }
      const tp = O.tip, r = Math.min(bw * 0.13, hh * 0.05) * (1 - ph * 0.6), x = tp[0] + sp * bw * 0.6 * ph + Math.sin(t * 7 + s * 20) * bw * 0.1, y = tp[1] - hh * 0.03 - ph * hh * 0.34;
      const fo = op * (ph < 0.12 ? ph / 0.12 : 1 - (ph - 0.12) / 0.88);
      U.fl.setAttribute("d", drop(x, y, r)); U.fl.setAttribute("opacity", fo.toFixed(3));
      U.fk.setAttribute("d", drop(x, y, r)); U.fk.setAttribute("opacity", fo.toFixed(3)); U.fm.setAttribute("d", drop(x, y + r * 0.2, r * 0.5)); U.fm.setAttribute("opacity", (fo * 0.9).toFixed(3));
    };
    return { layers, unit, drawU, hideU };
  })();
  const blendJ =(A, B, u, o) => (M2() ? H.blendJ2 : blendJ1)(A, B, u, o);
  const EASE = {
    none: (u) => u, in: (u) => u * u, out: (u) => 1 - (1 - u) * (1 - u), inOut: smooth,
    expoOut: (u) => (u >= 1 ? 1 : 1 - Math.pow(2, -10 * u)),
    expoIn: (u) => (u <= 0 ? 0 : Math.pow(2, 10 * (u - 1))),
    whip: (u) => (u < 0.5 ? 8 * u * u * u * u : 1 - Math.pow(-2 * u + 2, 4) / 2),
    lunge: (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u < 0.08 ? (625 / 27) * u * u : (4 / 27) + (23 / 27) * (1 - Math.pow(1 - (u - 0.08) / 0.92, 4))),
  };
  // H2-E001 (2026-10-17): climb = side-on ladder, climb_back = face-on ladder (seen from behind), crawl = hands and
  // knees under smoke, slide = down a pole (one held pose). A ladder/pole move usually sets the actor's `s` by hand.
  const GAIT = { tuck_roll: { stride: 100, cyc: "tuck_roll" }, z_crawl: { stride: 44, cyc: "z_crawl" }, walk: { stride: 176, cyc: "walk" }, run: { stride: 300, cyc: "run" }, sneak: { stride: 120, cyc: "sneak" }, shamble: { stride: 130, cyc: "shamble" }, sprint: { stride: 340, cyc: "sprint" }, limp: { stride: 110, cyc: "limp" },
    low_crawl: { stride: 60, cyc: "low_crawl" }, climb: { stride: 70, cyc: "climb" }, climb_back: { stride: 70, cyc: "climb_back" }, crawl: { stride: 90, cyc: "crawl" }, slide: { stride: 99999, cyc: "pole_slide" } };
  // GAIT strides are for a figure 180 px tall (s 1.8); a smaller / bigger figure takes proportionally shorter / longer strides
  // (engine pass 2026-10-21: far walkers no longer slide). Default speeds stay in stage px/s.
  const REF_S = 1.8;
  // stride calibration: how far (figure units) the planted foot travels back in one cycle of each ground gait, measured from
  // the cycle itself — a stride of exactly that length keeps the foot that touches the ground still (no sliding)
  const STRIDE_U = {};
  function strideUnits(gait) {
    if (STRIDE_U[gait] != null) return STRIDE_U[gait];
    const g = GAIT[gait] || GAIT.walk;
    if (!["walk", "run", "sneak", "shamble", "sprint", "crawl", "limp"].includes(g.cyc)) return (STRIDE_U[gait] = g.stride / REF_S);
    // each foot slides back under the hip while it carries the body (stance) and swings forward in the air: over one cycle
    // the summed backward travel of both feet is exactly the ground the body should cover
    let travel = 0, prev = null;
    for (let k = 0; k <= 240; k++) {
      const J = joints(CYCLE[g.cyc](k / 240));
      if (prev) for (const i of [0, 1]) travel += Math.max(0, prev[i] - J.foot[i][0]);
      prev = [J.foot[0][0], J.foot[1][0]];
    }
    return (STRIDE_U[gait] = travel > 5 ? travel : g.stride / REF_S);
  }
  const strideAt = (gait, s) => strideUnits(gait) * Math.max(0.05, s || REF_S);
  GAIT.jump = { stride: 99999, cyc: "walk" }; // a hop / drop: held pose jump_air along an arc, lands in a crouch
  // H2-E005 (construction worker): hand over hand along a horizontal rope (actor y = the rope line, CYCLE.traverse)
  GAIT.traverse = { stride: 36, cyc: "traverse" };
  const SPEED = { tuck_roll: 150, z_crawl: 32, low_crawl: 30, jump: 260, walk: 95, run: 330, sneak: 55, shamble: 60, sprint: 420, climb: 70, climb_back: 70, crawl: 45, slide: 520, trot: 170, limp: 50, fly: 280, traverse: 30 };
  // H2-E005 animals (kind "animal", rig.js SPECIES): gaits walk | trot | run | limp | sneak; stride = species stride × this
  // birds (rig.js SPECIES[…].bird, the peacock) add gait "fly": wings beat FLAP_RATE times a second (time, not distance)
  const ASTRIDE = { walk: 1, trot: 1.5, run: 2.5, limp: 0.75, sneak: 0.7, sprint: 2.5, shamble: 1, climb: 0.5 };
  const FLAP_RATE = 3.2;
  function lerpAPose(a, b, u) {
    if (u >= 1) return b;
    const L = (x, y) => lerp(x ?? 0, y ?? 0, u), O = (x, y) => (x == null && y == null ? undefined : L(x ?? y, y ?? x)), pick = (k) => (u < 0.5 ? a[k] : b[k]);
    return { legs: b.legs.map((l, i) => ({ a: L((a.legs[i] || l).a, l.a), k: L((a.legs[i] || l).k, l.k) })), neck: L(a.neck ?? 34, b.neck ?? 34), tilt: L(a.tilt, b.tilt), tail: O(a.tail, b.tail), lie: pick("lie"), sit: pick("sit"), turn: pick("turn"),
      wing: O(a.wing, b.wing), beak: O(a.beak, b.beak), head: O(a.head, b.head), hop: O(a.hop, b.hop), rise: O(a.rise, b.rise), perch: pick("perch"), fly: pick("fly") };
  }
  function animalPoseAt(A, st, t, s) {
    const kit = H.animalKit(A.spec.species), sp = kit.sp;
    const cyc = (name, dist) => kit.cycle(name)(dist / (sp.stride * s * (ASTRIDE[name] || 1)) + (A.phase || 0));
    if (st.moving) {
      const g = st.moving.gait, trav = st.moveDist, mc = st.moving.cycle;
      if (mc && kit.cycle(mc, true)) return st.moving.rate ? kit.cycle(mc)((t - st.moving.t0) * st.moving.rate + (A.phase || 0)) : cyc(mc, trav);
      if (st.moving.pose) return kit.pose(st.moving.pose);
      if (g === "fly" && kit.cycle("fly", true)) return kit.cycle("fly")((t - st.moving.t0) * (st.moving.rate || FLAP_RATE) + (A.phase || 0));
      return cyc(kit.cycle(g, true) ? g : g === "sprint" ? "run" : "walk", trav);
    }
    if (st.cyc) { const ph = (t - st.cyc.t0) * (st.cyc.rate || 1); return kit.cycle(st.cyc.name)(ph); }
    let p = kit.pose(st.pose === "stand" || st.pose === "z_stand" ? "stand" : st.pose);
    const bt = t - st.poseT;
    if (bt >= 0 && bt < 0.3 && st.prevPose) {
      const pg = st.prevPose === "__gait" && st.prevGait.gait;
      const prev = pg === "fly" && kit.cycle("fly", true) ? kit.cycle("fly")(0.3) : pg ? cyc(kit.cycle(pg, true) ? pg : "walk", st.prevGait.dist) : kit.pose(st.prevPose);
      p = lerpAPose(prev, p, smooth(bt / 0.3));
    }
    return p;
  }

  function data() { return window.H2_DATA || {}; }
  function plateMeta(id) { return (data().plates || {})[id] || {}; }
  // H2-E035 (2026-11-15) quad4: a 4-corner PERSPECTIVE face for `screen` (and screen { app }). quad4 = [tl, tr, br, bl] (stage px).
  // The W × Hh local art is drawn by `n` strips (along the axis with the stronger perspective), each its own affine map fitted to
  // the true projective (square → quad) corners of its strip, clipped to the strip with a hair of overlap → no seams. Returns
  // { G (the outer group, no transform — opacity goes here), H (the local-coords host the content is drawn into) }.
  function quadHomog(Q) {
    const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = Q, sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3;
    let g = 0, h = 0;
    if (Math.abs(sx) > 1e-9 || Math.abs(sy) > 1e-9) { const dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2, den = dx1 * dy2 - dx2 * dy1 || 1e-9; g = (sx * dy2 - dx2 * sy) / den; h = (dx1 * sy - sx * dy1) / den; }
    const a = x1 - x0 + g * x1, b = x3 - x0 + h * x3, d = y1 - y0 + g * y1, e = y3 - y0 + h * y3;
    const P = (u, v) => { const w = g * u + h * v + 1; return [(a * u + b * v + x0) / w, (d * u + e * v + y0) / w]; };
    P.g = g; P.h = h; return P;
  }
  function quad4Host(g, Q, W, Hh, id, n, pad) {
    const G = el("g", { opacity: 0 }, g), defs = el("defs", {}, G), hid = id + "q4", Hst = el("g", { id: hid }, defs), P = quadHomog(Q);
    // a grid of N cells along the axis with the stronger perspective (M across it), each cell = two triangles, each triangle its
    // EXACT affine map (its three corners on the true projective map) → continuous across every edge, no steps. Each clip is grown
    // ~3 stage px and drawn in order over the neighbours' opaque picture: no hairline seams. Semi-transparent extras (the glow) and
    // the bezel live outside, in stage px (quad4Glow / quad4Frame); `pad` (local units, default 0) pushes the outer clip edges out.
    const N = Math.max(2, Math.round(n || 32)), gu = Math.abs(P.g * W), gv = Math.abs(P.h * Hh), ext = pad ?? 0;
    // across the main axis: as many rows as it takes for every cell to be a parallelogram within ~0.15 stage px (the cell's centre
    // on the true map vs the mesh's diagonal midpoint) — else straight lines in the picture zig-zag from triangle to triangle
    const cellErr = (nu, nv) => { let m = 0; for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const u0 = i / nu, u1 = (i + 1) / nu, v0 = j / nv, v1 = (j + 1) / nv, c = P((u0 + u1) / 2, (v0 + v1) / 2), a = P(u0, v0), b = P(u1, v1); m = Math.max(m, Math.hypot(c[0] - (a[0] + b[0]) / 2, c[1] - (a[1] + b[1]) / 2)); } return m; };
    let minor = 1; while (minor < N && cellErr(gu >= gv ? N : minor, gu >= gv ? minor : N) > 0.15) minor++;
    const NU = gu >= gv ? N : minor, NV = gu >= gv ? minor : N;
    const L = (x, y) => P(x / W, y / Hh);
    const tri = (pl, k) => {
      const ql = pl.map(([x, y]) => L(x, y)), [p0, p1, p2] = pl, [q0, q1, q2] = ql;
      const u1 = [p1[0] - p0[0], p1[1] - p0[1]], u2 = [p2[0] - p0[0], p2[1] - p0[1]], w1 = [q1[0] - q0[0], q1[1] - q0[1]], w2 = [q2[0] - q0[0], q2[1] - q0[1]];
      const det = u1[0] * u2[1] - u2[0] * u1[1] || 1e-9, i00 = u2[1] / det, i01 = -u2[0] / det, i10 = -u1[1] / det, i11 = u1[0] / det;
      const a = w1[0] * i00 + w2[0] * i10, c = w1[0] * i01 + w2[0] * i11, b = w1[1] * i00 + w2[1] * i10, d = w1[1] * i01 + w2[1] * i11;
      const e = q0[0] - a * p0[0] - c * p0[1], f = q0[1] - b * p0[0] - d * p0[1];
      const grow = 3 / Math.sqrt(Math.abs(a * d - b * c) || 1), cx = (p0[0] + p1[0] + p2[0]) / 3, cy = (p0[1] + p1[1] + p2[1]) / 3;
      const pts = pl.map(([x, y]) => { const ox = ext && x <= 0 ? -ext : ext && x >= W ? W + ext : x, oy = ext && y <= 0 ? -ext : ext && y >= Hh ? Hh + ext : y, dd = Math.hypot(ox - cx, oy - cy) || 1, kk = (dd + grow) / dd; return `${(cx + (ox - cx) * kk).toFixed(2)},${(cy + (oy - cy) * kk).toFixed(2)}`; }).join(" ");
      const cid = `${id}q4c${k}`, cp = el("clipPath", { id: cid }, defs); el("polygon", { points: pts }, cp);
      const S = el("g", { transform: `matrix(${[a, b, c, d, e, f].map((v) => v.toFixed(4)).join(",")})` }, G);
      el("use", { href: `#${hid}`, "clip-path": `url(#${cid})` }, S);
    };
    let k = 0;
    for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) {
      const x0 = (i / NU) * W, x1 = ((i + 1) / NU) * W, y0 = (j / NV) * Hh, y1 = ((j + 1) / NV) * Hh;
      tri([[x0, y0], [x1, y0], [x1, y1]], k++); tri([[x0, y0], [x1, y1], [x0, y1]], k++);
    }
    return { G, H: Hst, P };
  }
  // the glow round a quad4 screen, in stage px (semi-transparent, so never inside the strips): the face grown by `grow` px
  function quad4Glow(GO, Q, color, grow) {
    const cx = (Q[0][0] + Q[1][0] + Q[2][0] + Q[3][0]) / 4, cy = (Q[0][1] + Q[1][1] + Q[2][1] + Q[3][1]) / 4;
    const pts = Q.map(([x, y]) => { const d = Math.hypot(x - cx, y - cy) || 1, k = (d + (grow ?? 4)) / d; return `${(cx + (x - cx) * k).toFixed(1)},${(cy + (y - cy) * k).toFixed(1)}`; }).join(" ");
    const glow = el("polygon", { points: pts, fill: color, stroke: color, "stroke-width": 24, "stroke-linejoin": "round", opacity: 0 }); GO.insertBefore(glow, GO.firstChild); return glow;
  }
  // the dark bezel round a quad4 screen (stage px, on top of the strips): the local 6-unit frame scaled to the face's size
  function quad4Frame(GO, Q, W) {
    const w = Math.max(2, (6 * (Math.hypot(Q[1][0] - Q[0][0], Q[1][1] - Q[0][1]) + Math.hypot(Q[2][0] - Q[3][0], Q[2][1] - Q[3][1]))) / 2 / W);
    return el("polygon", { points: Q.map(([x, y]) => `${x},${y}`).join(" "), fill: "none", stroke: "#141414", "stroke-width": w.toFixed(2), "stroke-linejoin": "round" }, GO);
  }
  // figure height (px) for a foot position y on this plate: meta.ground = [[y, px], [y, px]]
  // several ground lines (engine pass 3, 2026-10-21): meta.grounds / stage.grounds = [{ id, area: [x0,y0,x1,y1] | poly:
  // [[x,y]…], ground: [[y, px], [y, px]] }] — a stair, a pit, a deck on the water, a rooftop. A foot point inside an area
  // uses its line; an actor with `ground: "<id>"` uses that line wherever it stands (a figure IN the pit).
  let STAGE_GROUNDS = null;
  const inPoly = (pts, x, y) => { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi || 1e-9) + xi) c = !c; } return c; };
  function groundFor(plate, x, y, gid) {
    if (M13()) { const G = groundEntry13(plate, x, y, gid); return G && G.ground ? G.ground : plateMeta(plate).ground || [[540, 160], [1080, 330]]; } // M13
    const list = (STAGE_GROUNDS || []).concat(plateMeta(plate).grounds || []);
    if (gid) { const G = list.find((q) => q.id === gid); if (G) return G.ground; }
    if (x != null) for (const G of list) { if (G.id && G.only) continue; if (G.area ? x >= G.area[0] && x <= G.area[2] && y >= G.area[1] && y <= G.area[3] : G.poly ? inPoly(G.poly, x, y) : false) return G.ground; }
    return plateMeta(plate).ground || [[540, 160], [1080, 330]];
  }
  // M13 (motion 13): the ground entry under a foot point — as groundFor, plus a foot within 20 px of a LEVEL foot `line` (a deck seen
  // edge-on: |dy| ≤ 3 px end to end) inside its x span belongs to that ground even outside its thin `area`
  function groundEntry13(plate, x, y, gid) {
    const list = (STAGE_GROUNDS || []).concat(plateMeta(plate).grounds || []);
    if (gid) { const G = list.find((q) => q.id === gid); if (G && (G.ground || G.size_x)) return G; }
    if (x == null) return null;
    for (const G of list) { if (G.id && G.only) continue; if (G.area ? x >= G.area[0] && x <= G.area[2] && y >= G.area[1] && y <= G.area[3] : G.poly ? inPoly(G.poly, x, y) : false) if (G.ground || G.size_x) return G; }
    for (const G of list) { if ((G.id && G.only) || !G.line || G.line.length < 2 || !(G.ground || G.size_x)) continue; const a = G.line[0], b = G.line[G.line.length - 1]; if (Math.abs(b[1] - a[1]) > 3) continue; if (x >= Math.min(a[0], b[0]) && x <= Math.max(a[0], b[0]) && Math.abs(y - (a[1] + b[1]) / 2) <= 20) return G; }
    return null;
  }
  // M13: `size_x: [[x, px], …]` on a ground entry = the figure height by x (a level deck whose depth changes along x), piecewise linear
  const sizeX13 = (K, x) => { const P = [...K].sort((p, q) => p[0] - q[0]); if (x <= P[0][0]) return P[0][1]; for (let i = 0; i < P.length - 1; i++) if (x <= P[i + 1][0]) return lerp(P[i][1], P[i + 1][1], (x - P[i][0]) / (P[i + 1][0] - P[i][0] || 1)); return P[P.length - 1][1]; };
  // H2-E026 fixes: the screen slope (deg, + = going down to the right) of the ground line under a foot point — the ground entry's
  // `line: [[x, y], [x, y]]` (a stair flight); 0 when it has none
  // the ground entry under a point (motion 6 reads its `steps`): the same lookup groundSlope does
  function groundEntry(plate, x, y, gid) {
    const list = (STAGE_GROUNDS || []).concat(plateMeta(plate).grounds || []);
    let G = gid ? list.find((q) => q.id === gid) : null;
    if (!G && x != null) G = list.find((q) => !(q.id && q.only) && (q.area ? x >= q.area[0] && x <= q.area[2] && y >= q.area[1] && y <= q.area[3] : q.poly ? inPoly(q.poly, x, y) : false));
    if ((!G || !G.line) && x != null) {
      let bd = 60, best = null;
      for (const q of list) { if (!q.line) continue; const [a, b] = q.line, dx = b[0] - a[0], dy = b[1] - a[1], u = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1), d = Math.hypot(a[0] + u * dx - x, a[1] + u * dy - y); if (d < bd) { bd = d; best = q; } }
      if (best) G = best;
    }
    return G && G.line ? G : null;
  }
  function groundSlope(plate, x, y, gid) {
    const list = (STAGE_GROUNDS || []).concat(plateMeta(plate).grounds || []);
    let G = gid ? list.find((q) => q.id === gid) : null;
    if (!G && x != null) G = list.find((q) => !(q.id && q.only) && (q.area ? x >= q.area[0] && x <= q.area[2] && y >= q.area[1] && y <= q.area[3] : q.poly ? inPoly(q.poly, x, y) : false));
    if ((!G || !G.line) && x != null) { // a foot on the tread nosings sits on the area's edge: the nearest sloped line within 60 px
      let bd = 60; for (const q of list) { if (!q.line) continue; const [a, b] = q.line, dx = b[0] - a[0], dy = b[1] - a[1], u = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1), d = Math.hypot(a[0] + u * dx - x, a[1] + u * dy - y); if (d < bd && Math.abs(dy) > 2) { bd = d; G = q; } }
    }
    if (!G || !G.line) return 0;
    const [a, b] = G.line; return Math.atan2(b[1] - a[1], b[0] - a[0]) / D2R;
  }
  function rotJ(J, c, deg) { // rotate a joints set about c (figure units) by deg (as pose.rot)
    if (!deg) return J; const r = deg * D2R, R = (q) => { const s = Math.sin(r), co = Math.cos(r), x = q[0] - c[0], y = q[1] - c[1]; return [c[0] + x * co - y * s, c[1] + x * s + y * co]; };
    const o = { ...J, hip: R(J.hip), neck: R(J.neck), sh: R(J.sh), head: { ...J.head, c: R(J.head.c), ang: J.head.ang + deg } };
    for (const k of ["knee", "foot", "toe", "elbow", "hand"]) o[k] = J[k].map(R);
    if (J.up) { const s = Math.sin(r), co = Math.cos(r); o.up = [J.up[0] * co - J.up[1] * s, J.up[0] * s + J.up[1] * co]; }
    if (J.aim != null) o.aim = J.aim + deg;
    return o;
  }
  function scaleAt(plate, y, x, gid) {
    if (M13()) { const G = groundEntry13(plate, x, y, gid); if (G && Array.isArray(G.size_x) && G.size_x.length && x != null) return Math.max(20, sizeX13(G.size_x, x)) / 100; } // M13: size by x
    const [a, b] = groundFor(plate, x, y, gid), u = (y - a[0]) / (b[0] - a[0] || 1);
    return Math.max(20, lerp(a[1], b[1], u)) / 100;
  }
  function env(gt) { const E = data().env; if (!E || !E.v) return 0; const i = Math.floor(gt * E.fps); return i >= 0 && i < E.v.length ? E.v[i] / 255 : 0; }

  // ---------------------------------------------------------------- actor timeline
  // natural-motion pass (2026-11-06) — every pose change of `blend` ≥ 0.2 s (hits, swings, draws < 0.2 s are untouched):
  //  • overlapping action: the hips and legs lead (done at 80 % of the blend), the spine follows, the arms trail, the head
  //    arrives last — every part still lands exactly at the end of the blend, so the step's timing does not move;
  //  • on a BIG change (hip drop > 5, spine turn > 12°, a hand travelling > 18 units) with blend ≥ 0.3 s: a small anticipation
  //    (the body dips back the other way first: up before crouching, the arm back before reaching) and a follow-through
  //    (spine / arms / head pass the pose by a few % and settle). The legs never overshoot (planted feet stay planted).
  //  A pose step's `flow: false` (or the actor's `flow: false`) = the old single smooth blend.
  const FLOW_WIN = { legs: [0, 0.8], body: [0.04, 0.9], arms: [0.1, 1], head: [0.16, 1] };
  const FLOW_AMP = { body: [0.05, 0.05], arms: [0.06, 0.08], head: [0.03, 0.07] }; // [anticipation, follow-through]
  function flowU(v, bd, J0, J1) {
    if (bd < 0.2) return smooth(clamp(v, 0, 1));
    // weapon poses (gun aim, sword, CQB, bow) keep the single blend: aimed fire and blows are timed on it (H2-E029 sh_s5_018:
    // an aimed round right after a blade_brace_l blend of 0.2 s missed by 6 units with the arms trailing)
    const kit = (J) => J && (J.aim != null || J.sw || J.cqb || J.bow);
    if (kit(J0) || kit(J1)) return smooth(clamp(v, 0, 1));
    let big = false;
    if (bd >= 0.3 && J0 && J1) {
      const dh = Math.abs(J1.hip[1] - J0.hip[1]), da = Math.abs(Math.atan2(J1.up[1], J1.up[0]) - Math.atan2(J0.up[1], J0.up[0])) * 57.3;
      const dhand = Math.max(...[0, 1].map((i) => Math.hypot(J1.hand[i][0] - J0.hand[i][0], J1.hand[i][1] - J0.hand[i][1])));
      big = dh > 5 || (da > 12 && da < 348) || dhand > 18;
    }
    const out = {};
    for (const k in FLOW_WIN) {
      const [a, b] = FLOW_WIN[k], w = clamp((v - a) / (b - a), 0, 1);
      if (!big || k === "legs") { out[k] = smooth(w); continue; }
      const [an, ft] = FLOW_AMP[k];
      // arrive at 82 % of the part's window, overshoot by ft, settle back to the pose at 100 %; the dip comes in the first 25 %
      out[k] = smooth(Math.min(1, w / 0.82)) - an * Math.sin(Math.PI * Math.min(1, w / 0.25)) * (w < 0.25 ? 1 : 0) + (w > 0.82 ? ft * Math.sin(Math.PI * (w - 0.82) / 0.18) : 0);
    }
    return out;
  }
  // idle life (natural-motion pass 2026-11-06): a living person held in a resting pose for more than ~1 s is never a statue —
  //  standing: a slow weight shift (hips + spine) and now and then a glance down / up (the head tilts ~6° for ~1.5 s);
  //  sitting: the glance and a slight settle of the spine. While the actor `say`s (a quoted line) in stand / alert with
  //  empty hands, the front hand makes small open-hand beats and the head nods on the words.
  //  Living cast only (never the dead, never crowds — they have their own behaviours), side view, no grip / hands / struggle;
  //  `idle: false` on the actor switches it off (a frozen beat, a body hiding still). Deterministic in t (seeded by the id).
  const IDLE_STAND = new Set(["stand", "alert", "arms_crossed", "hold_phone", "hands_on_hips", "lean_wall", "hands_in_back", "think_chin", "look_far", "wait_shift"]);
  const IDLE_SIT = new Set(["sit_chair", "sit_floor", "hug_knees", "sit_bucket", "sit_slump", "sit_elbows_knees", "sit_wall", "sit_edge"]);
  const IDLE_TALK = new Set(["stand", "alert", "hands_on_hips", "wait_shift"]);
  function idleLife(pose, A, st, t) {
    if (!M2() || A.idle === false || A.spec.kind === "zombie" || typeof st.pose !== "string") return pose;
    const stand = IDLE_STAND.has(st.pose), sit = IDLE_SIT.has(st.pose);
    if ((!stand && !sit) || st.grip || st.hands || st.strug || st.att || st.down || (pose.view && pose.view !== "side")) return pose;
    const r = smooth(clamp((t - st.poseT - 0.9) / 1.0, 0, 1)); // fades in after the pose has settled
    if (r <= 0) return pose;
    const h = (hash(A.spec.id || "x") % 1000) / 1000, TAU = 2 * Math.PI, P = 6.5 + 2.5 * h, k = Math.floor((t + 11 * h) / P), q = ((t + 11 * h) / P) - k;
    const glance = q > 0.55 && q < 0.8 ? Math.pow(Math.sin(Math.PI * (q - 0.55) / 0.25), 2) * (k % 2 ? 6 : -4) : 0;
    const out = { ...pose, ht: (pose.ht || 0) + r * glance };
    if (stand) out.lean = (pose.lean || 0) + r * (1.1 * Math.sin(TAU * t / (6.3 + h) + 7 * h) + 0.7 * Math.sin(TAU * t / (3.7 + 1.4 * h) + 3 * h)); // the feet stay put
    else out.lean = (pose.lean || 0) + r * 0.8 * Math.sin(TAU * t / (7.2 + h) + 5 * h);
    if (st.say && t >= st.say[0] && t <= st.say[1] && IDLE_TALK.has(st.pose) && !st.prop && Array.isArray(pose.arms) && pose.arms[1] && pose.arms[1].a != null) {
      const env = smooth(clamp((t - st.say[0]) / 0.3, 0, 1)) * smooth(clamp((st.say[1] - t) / 0.3, 0, 1));
      const beat = Math.pow(Math.max(0, Math.sin(TAU * (t - st.say[0]) / (1.05 + 0.3 * h) + 1.3)), 2) * env;
      const arms = pose.arms.slice(); arms[1] = { ...arms[1], a: arms[1].a + 32 * beat, e: (arms[1].e || 0) + 62 * beat }; out.arms = arms;
      out.ht = out.ht + 2.5 * env * Math.sin(TAU * (t - st.say[0]) / 0.55);
    }
    return out;
  }
  // zombie life (motion 3, 2026-11-07): a dead one standing as an ACTOR was a statue that only breathed (crowds already move).
  // Now, held in a resting zombie pose: a slow uneven sway, the head lolling, the reaching arms drifting out of step, and every
  // few seconds a twitch (the head jerks, the body jolts — the same decaying shake as the crowd `jerk`). `idle: false` = off.
  // Never with grip / hands / struggle / attached / down; z_bang, z_pinned and the climbs keep their own motion.
  const M3 = () => { const c = window.H2_DATA && window.H2_DATA.cast; return !!(c && c.motion >= 3); };
  const easeFn = (e) => (typeof e === "function" ? e : EASE[e]);
  // walk / run ramps (motion 3): seconds to reach full speed / to stop, per ground gait
  const RAMP_GAITS = { walk: 0.32, sneak: 0.32, shamble: 0.36, limp: 0.36, run: 0.24, sprint: 0.26 };
  // trapezoid speed: rises over the first `ra` s, constant, falls over the last `ra` s (each ≤ 30 % of the move); arrives at the
  // same time as before. The walk cycle's phase follows the distance, so the feet stay planted while it speeds up / slows down.
  function rampEase(dur, ra, inOn, outOn) {
    const a = inOn ? Math.min(ra, dur * 0.3) / dur : 0, b = outOn ? Math.min(ra, dur * 0.3) / dur : 0;
    if (!a && !b) return null;
    const v = 1 / (1 - a / 2 - b / 2);
    return (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u < a ? (v * u * u) / (2 * a) : u > 1 - b ? 1 - (v * (1 - u) * (1 - u)) / (2 * b) : v * (a / 2 + (u - a)));
  }
  // turn (motion 3): a standing person who changes facing passes through the front view for TURN_S (4 frames) instead of
  // flipping in one frame. Not while seated / lying / kneeling, holding a weapon or a grip, mid-fight (a blow within 0.5 s),
  // on a cycle or a non-walking move, nor for a facing set in the first 0.05 s of the shot.
  const TURN_S = 0.13;
  function turning(A, st, t) {
    if (st.faceT == null || st.faceT < 0.05 || t < st.faceT || t >= st.faceT + TURN_S) return false;
    if (st.grip || st.hands || st.att || st.strug || st.down || st.on || st.cyc || st.rise) return false;
    if (st.moving && (!RAMP_GAITS[st.moving.gait] || st.moving.cycle || st.moving.pose)) return false;
    if (st.prop) { const ty = typeof st.prop === "string" ? st.prop : st.prop.type; if (!(H.PROP_HANG && H.PROP_HANG.has(ty))) return false; } // a held thing would float beside the front-view hands; a hanging bag may come along
    let p; try { p = poseOf(st.pose, st.poseArg); } catch (e) { return false; }
    if (!p || (p.view && p.view !== "side") || p.aim != null || p.gunHold || p.sw || p.cqb || p.bow || p.rot) return false;
    if (!st.moving && joints(p).hip[1] > -40) return false; // seated, kneeling, crouched, lying: no stand-up turn
    if (fightNear(A, st.faceT - 0.4, st.faceT + 0.5)) return false;
    return true;
  }
  // take (motion 3): a living face that turns scared / terrified / alert jerks the head back and the body leans away for a
  // moment (in over 0.07 s, out over ~0.4 s); the eyes blink as any expression changes (the blink hides the switch)
  const TAKE = { scared: [9, 4], terrified: [12, 6], alert: [4, 1.5], shout: [-3, -2] };
  // look (motion 3): a living actor with no gaze of its own looks at whoever is talking (say / chat) in the shot, else at the
  // nearest dead one on the move — the eyes only (a side head cannot turn); its own `look` or an expression's gaze wins
  function lookTargets(S, t) {
    if (S._lookT === t) return S._look;
    if (S._ltc) { const v = S._ltc.get(Math.round(t * 1000)); if (v) { S._lookT = t; S._look = v; return v; } } // motion 28: earlier frames' targets (turn28 samples)
    const talk = [], threat = [];
    for (const B of S.list) {
      const tb = aClock(B, t);
      const on = (B.do || []).some((q) => (q.say && tb >= q.t && tb <= q.t + q.say) || (q.chat && tb >= q.t && tb <= q.t + q.chat));
      const mv = B.spec.kind === "zombie" && (B.do || []).some((q) => q.go && tb >= q.t && tb <= q.t + (q.go.dur || 1.5));
      if (on || mv) {
        const bs = actorState(B, tb, S.plate), q0 = (B.do || []).filter((q) => (on ? (q.say || q.chat) : q.go) && q.t <= tb).pop();
        if (!bs.hidden && (bs.alpha ?? 1) > 0.2) (on ? talk : threat).push({ B, x: bs.x, y: bs.y, since: q0 ? tb - q0.t : 9 });
      }
    }
    S._lookT = t; S._look = { talk, threat };
    if (S._ltc) { S._ltc.set(Math.round(t * 1000), S._look); if (S._ltc.size > 40) S._ltc.delete(S._ltc.keys().next().value); }
    return S._look;
  }
  // ===== motion 28 (2026-11-21): the head TURNS back over the shoulder (≈ 0.23 s each way) instead of flipping in one frame.
  // u = the share of the last 8 frames (on the frame grid, so earlier frames' look targets are reused) in which the motion-4 rule
  // wanted the head back — seek-safe, a pure function of t. Rider glances (motion 27) and `lookBack` steps ramp on their own clocks.
  const M28 = () => { const c = window.H2_DATA && window.H2_DATA.cast; return !!((c && c.motion >= 28) || (CUR && CUR.shot && CUR.shot.stage && CUR.shot.stage.motion >= 28)); };
  const LT28_N = 7, LT28_DT = 1 / 30;
  function back4At28(S, A, t2, cur0, t0) {
    const c = Math.abs(t2 - t0) < 1e-6 ? cur0 : actorState(A, aClock(A, t2), S.plate);
    if (!c || c.hidden || c.look || A.idle === false) return 0;
    if (c.say && t2 >= c.say[0] && t2 <= c.say[1]) return 0;
    const gz = autoGaze(S, A, c, t2); return gz && gz.back && lookBackOk(A, c) ? 1 : 0;
  }
  function turn28(S, A, cur, t) {
    if (!S._ltc) S._ltc = new Map();
    const b = (k) => (t - k * LT28_DT < -1e-6 ? null : back4At28(S, A, t - k * LT28_DT, cur, t));
    const b0 = b(0), bN = b(LT28_N), bM = b(Math.round(LT28_N / 2));
    if (bN == null) { let n = 0, s = 0; for (let k = 0; k <= LT28_N; k++) { const v = b(k); if (v == null) break; s += v; n++; } return n ? smooth(s / n) : 0; } // the shot's first frames: what it had from t 0
    if (b0 === bN && bM === b0) return b0;
    let s = 0; for (let k = 0; k <= LT28_N; k++) s += k === 0 ? b0 : k === LT28_N ? bN : b(k);
    return smooth(s / (LT28_N + 1));
  }
  function stepTurn28(A, t) { // `lookBack` steps (CQB kit, aimed rounds behind): 0.18 s ramps between the states they set
    if (!A.do || !A.do.some((q) => q.lookBack !== undefined)) return null;
    let prev = A.lookBack ? 1 : 0, cur = prev, t0 = -1e9;
    for (const q of A.do) { if (q.t > t) break; if (q.lookBack === undefined) continue; const v = q.lookBack ? 1 : 0; if (v !== cur) { prev = cur; cur = v; t0 = q.t; } }
    const u = smooth(clamp((t - t0) / 0.18, 0, 1));
    return prev + (cur - prev) * u;
  }
  function lookBackOk(A, cur) { // standing / sitting still in a side pose, nothing in the hands that the turn would fight
    if (cur.tw27) return false; // motion 27 fix: a two-wheeler's rider watches the road — its look back is the glance of tw27Rider (cur.lookBack27)
    if (cur.moving && !(M5() && DEPTH_CAD[cur.moving.gait] && !cur.moving.depth && !cur.moving.cycle && !cur.moving.pose)) return false; // motion 5: a walker glances back too
    if (cur.cyc || cur.down || cur.grip || cur.att || cur.strug) return false;
    if (cur.prop && H.isGun && H.isGun(typeof cur.prop === "string" ? cur.prop : cur.prop.type)) return false;
    let p; try { p = poseOf(cur.pose, cur.poseArg); } catch (e) { return false; }
    return !(p.view && p.view !== "side") && !p.rot;
  }
  function autoGaze(S, A, cur, t) {
    const L = lookTargets(S, t), pick = (arr) => arr.filter((o) => o.B !== A).sort((p, q) => Math.abs(p.x - cur.x) - Math.abs(q.x - cur.x))[0];
    const tg = pick(L.talk) || (A.spec.kind !== "zombie" ? pick(L.threat) : null);
    if (!tg || Math.abs(tg.x - cur.x) < 4) return null;
    // H2-E027 2026-11-07: a rider's / a car's talker may carry no y (riders get it from the car) → NaN eyes; no gaze then
    if (![tg.x, tg.y, cur.x, cur.y].every(Number.isFinite)) return null;
    const ahead = (tg.x - cur.x) * (cur.face || 1) > 0, dy = clamp((tg.y - cur.y) / 400, -0.4, 0.4);
    const g = [ahead ? 1.2 : -1.0, dy];
    if (!ahead && tg.since > 0.3) g.back = true; // motion 4 may turn the head back (motion 3: the eyes only)
    return g;
  }
  // a fight event involving actor A (its own strike / combo / hit / shoot, or anyone's blow aimed at it) inside [t0, t1]: moves
  // and turns around such moments keep their old timing, so contact positions (reach-check) never shift
  function fightNear(A, t0, t1) {
    const ev = (q) => (q.strike || q.combo || q.hit || q.shoot) && q.t >= t0 - 0.1 && q.t <= t1;
    if ((A.do || []).some(ev)) return true;
    const list = (CUR && CUR.list) || [], key = A.key;
    return list.some((B) => B !== A && (B.do || []).some((q) => ev(q) && [q.strike, q.combo, q.hit].some((x) => x && typeof x === "object" && (x.target === key || (Array.isArray(x.targets) && x.targets.includes(key))))));
  }
  // secondary motion (motion 3, point 7, 2026-11-07): hanging hair (ponytails, braids, long hair), coat hems, scarf ends and
  // backpacks follow the body with a lag. A damped spring (≈ 1.6 Hz, ζ 0.35) driven by the actor's forward speed in its own
  // frame: walking off, the hair swings back and streams a little; stopping, it swings forward and settles. On ground gaits a
  // bounce on each footfall (side view) and a swish once per stride (front / back view). Deterministic in t (the speed comes from
  // positions sampled over the last 1.2 s), so any frame renders alone. → st.sec { s: deg, b: deg, w: deg, bob: units }.
  const SEC_DT = 0.05, SEC_N = 24, SEC_W = (() => { const om = 2 * Math.PI * 1.6, z = 0.28, od = om * Math.sqrt(1 - z * z), w = []; for (let j = 0; j < SEC_N; j++) { const tau = (j + 0.5) * SEC_DT; w.push(Math.exp(-z * om * tau) * Math.sin(od * tau)); } const sm = w.reduce((p, q) => p + q, 0); return w.map((q) => q / sm); })();
  const SEC_BOUNCE = { walk: 3, sneak: 2, shamble: 2.5, limp: 3, run: 7, sprint: 9 };
  function secMotion(A, cur, t, S) {
    if (A._swingy === undefined) {
      const hs = H.HAIR && H.HAIR[A.spec.hair?.style];
      A._swingy = !!((hs && hs.under) || (A.spec.body || []).some((b) => (b.type === "jacket" && b.length === "coat") || (b.type === "scarf" && b.tail !== false) || b.type === "backpack"));
      if (!A._swingy && ((hs && hs.e32swing) || (A.spec.body || []).some((b) => b.type === "key_card"))) A._swingy = true; // H2-E032 engine pass A: tousled_pixie tufts, the key card on its lanyard
    }
    if (!A._swingy || cur.hidden) return null;
    let sp = 0;
    const busy = (A.do || []).some((q) => q.t <= t && (q.go ? q.t + (q.go.dur || 99) >= t - SEC_DT * (SEC_N + 1) : (q.attach || q.down || q.struggle || q.on) ? true : false));
    if (busy) {
      // forward speed (figure units / s, the actor's own frame) at each sample, then drive = speed + a little of the acceleration
      // (so a gentle stop still swings the hair forward a few degrees)
      const vs = []; let prev = null;
      for (let j = 0; j <= SEC_N + 1; j++) {
        const tt = t - j * SEC_DT, bs = j === 0 ? cur : actorState(A, tt, S.plate);
        if (prev) { const sc = Math.max(0.2, (bs.sNow || 1) * (A.spec.height || 1)); vs.push(((prev.x - bs.x) / SEC_DT) * (prev.face || 1) / sc); }
        prev = bs;
      }
      for (let j = 0; j < SEC_N; j++) sp += SEC_W[j] * clamp(0.2 * vs[j] + 0.03 * (vs[j] - vs[j + 1]) / SEC_DT, -32, 32);
    }
    let b = 0, w = 0, bob = 0;
    if (cur.moving && SEC_BOUNCE[cur.moving.gait] && !cur.moving.cycle && !cur.moving.pose) {
      const env = clamp(Math.abs(sp) / 4, 0, 1), ph = (cur.movePh || 0) + (A.phase || 0), amp = SEC_BOUNCE[cur.moving.gait];
      b = amp * env * Math.sin(4 * Math.PI * ph - 1.2); w = amp * 1.4 * env * Math.sin(2 * Math.PI * ph - 1.0); bob = 0.5 * env * Math.sin(4 * Math.PI * ph - 0.8) * (amp / 3);
    }
    return { s: sp, b, w, bob };
  }
  // crowd members (motion 3): a mover goes at constant speed from t0 to t0 + dur, so its spring is the closed-form step
  // response — the hair whips back as it sets off and swings forward when it arrives; footfall bounce / stride swish as actors
  const SEC_OM = 2 * Math.PI * 1.6, SEC_Z = 0.28, SEC_OD = SEC_OM * Math.sqrt(1 - SEC_Z * SEC_Z);
  const secStep = (tau) => (tau <= 0 ? 0 : 1 - Math.exp(-SEC_Z * SEC_OM * tau) * (Math.cos(SEC_OD * tau) + (SEC_Z / Math.sqrt(1 - SEC_Z * SEC_Z)) * Math.sin(SEC_OD * tau)));
  function secCrowd(mv, tz, ms, ph) {
    if (!mv || !(mv.dur > 0)) return null;
    const dist = Math.hypot(mv.tx - mv.sx, mv.ty - mv.sy), vloc = dist / mv.dur / Math.max(0.2, ms), ss = clamp(0.2 * vloc, 0, 32);
    const t0 = mv.t0, t1 = mv.t0 + mv.dur, sp = ss * (secStep(tz - t0) - secStep(tz - t1));
    const on = tz > t0 && tz < t1, amp = SEC_BOUNCE[mv.gait || "walk"] || 3, env = on ? 1 : 0;
    return { s: sp, b: amp * env * Math.sin(4 * Math.PI * ph - 1.2), w: amp * 1.4 * env * Math.sin(2 * Math.PI * ph - 1.0), bob: 0.5 * env * Math.sin(4 * Math.PI * ph - 0.8) * (amp / 3) };
  }
  // ===== motion 4 (2026-11-07): depth walks, pose -> walk transitions, looking back over the shoulder, flinching at loud
  // events, walking by mood / load. Gate: h2/cast.json -> motion >= 4. Nothing to write (guide/everyday-acting.md "Motion 4").
  const M4 = () => { const c = window.H2_DATA && window.H2_DATA.cast; return !!(c && c.motion >= 4); };
  const DEPTH_CAD = { walk: 0.95, sneak: 0.65, shamble: 0.7, limp: 0.8, run: 1.45, sprint: 1.7 }; // steps (cycles) per second
  // a ground move mostly up / down the screen (>= 1.5 x as much as across, >= 40 px): seen from the front (coming toward the
  // camera, down the screen) or the back (going away, up the screen) - not around a blow, not with its own cycle / pose
  function depthView(A, g, gait, from, to, t0, dur) {
    const dcrawl = gait === "z_crawl" && M7(); // motion 7: a crawl along the depth (even into a fight: crawlers come for one)
    if (!M4() || g.cycle || g.pose || !(DEPTH_CAD[gait] || dcrawl) || g.depth === false) return null;
    const dx = to[0] - from[0], dy = to[1] - from[1];
    if (!(Math.abs(dy) > (M5() ? 1.0 : 1.5) * Math.abs(dx) && Math.abs(dy) > (dcrawl ? 24 : 40))) return null; // motion 5: diagonals from 45 deg
    if (!dcrawl && fightNear(A, t0, t0 + dur + 0.5)) return null;
    return dy > 0 ? "front" : "back";
  }
  function depthPose(A, gait, view, ph, st) {
    if (gait === "z_crawl") return CYCLE[view === "front" ? "z_crawl_toward" : "z_crawl_away"](ph); // motion 7
    const o = { run: gait === "run" || gait === "sprint" ? 1 : 0, zombie: A.spec.kind === "zombie" || gait === "shamble" };
    if (st && M25()) { const ld = A._pc || (A._m20c && A._m20c.rides && st.moving && A._m20c.rides.some((R) => st.moving.t0 >= R.tr - 0.05 && (!R.sd || st.moving.t0 < R.sd.t0))) ? 1 : st.prop && heavy25(st.prop) ? 0.75 : 0; if (ld) o.load = ld; } // motion 25: a heavy / big load (a pair_carry bearer, a carrier with a body on him)
    return (A._pc && H.depthWalk3 ? H.depthWalk3 : dWalk)(ph, view, o); // pair_carry bearers always walk in 3-D
  }
  // motion 25: a heavy or big thing in the hand(s) (the load walk of a depth walk; one hand: the arm hangs, the body leans away)
  const HEAVY25 = new Set(["crate", "hay_bale", "car_battery", "bottle_case", "bread_crate", "box_tins", "bench", "cello_case", "ammo_can", "noodle_stack", "book_bag_held", "food_tray"]);
  function heavy25(prop) { if (!prop) return false; const ty = typeof prop === "string" ? prop : prop.type; if (typeof prop === "object" && prop.heavy != null) return !!prop.heavy; return PROP_HEAVY.has(ty) || HEAVY25.has(ty); }
  // ===== motion 25 (2026-11-21, owner: "a run toward / away from the camera and back looks bad, the arms and legs splay out"):
  // depth walks / runs drawn in 3-D (rig H2.depthWalk3: knees and elbows bend toward / away from the camera, the run pumps bent
  // arms close to the body, the near foot lower on the screen) for actors AND crowds; a go that reverses along the depth (away →
  // back toward the camera, or the other way) brakes into it and turns through the side view (back → side → front) while it
  // starts again (both moves ease in / out at the turn); a go that switches between a side walk and a depth walk blends over
  // 0.22 s; chained depth goes keep the step phase (no foot pop at a go boundary); a stop out of a depth walk blends from the
  // last stride. Gate: h2/cast.json motion >= 25 or the shot's stage.motion >= 25 (guide/everyday-acting.md "Motion 25").
  const M25 = () => { const c = window.H2_DATA && window.H2_DATA.cast; return !!((c && c.motion >= 25) || (CUR && CUR.shot && CUR.shot.stage && CUR.shot.stage.motion >= 25)); };
  H.M25now = M25; // motion 25 fix (2026-11-21): rig body items that read the level at draw time (BODY.apron back view)
  const dWalk = (ph, view, o) => (M25() && H.depthWalk3 ? H.depthWalk3 : H.depthWalk)(ph, view, o);
  const TURN25 = { run: 0.36, sprint: 0.34, walk: 0.5, sneak: 0.55, shamble: 0.62, limp: 0.6 };
  // the braking pivot between the two depth views (side view, the actor's facing)
  function plant25(A, gait) {
    if (A.spec.kind === "zombie" || gait === "shamble") return { lean: 10, bob: 3, ht: 6, legs: [{ ik: [7, 0] }, { ik: [-6, 0] }], arms: [{ a: 74, e: 8 }, { a: 84, e: 4 }] };
    if (gait === "run" || gait === "sprint") return { lean: -12, bob: 7, ht: -5, legs: [{ ik: [12, 0] }, { ik: [-8, -2] }], arms: [{ a: 34, e: 56 }, { a: -28, e: 44 }] };
    return { lean: -3, bob: 2, legs: [{ ik: [7, 0] }, { ik: [-6, 0] }], arms: [{ a: 14, e: 22 }, { a: -10, e: 16 }] };
  }
  // the view a move is drawn in (null = not a walking gait: no turn)
  const mvView25 = (mv) => (!mv || mv.pose || mv.cycle || !DEPTH_CAD[mv.gait] ? null : mv.depth || "side");
  const OPP25 = { front: "back", back: "front" };
  let PC25 = null; // motion 25 carry pass: pair_carry (the block near the end of this file)
  // walking by mood / load: scared -> hunched forward, arms higher; tired / sad / crying -> head down, smaller arm swing;
  // a heavy thing hanging from the hand -> leaning into the effort (the carry arm stays as carryArms sets it)
  const PROP_HEAVY = new Set(["bucket_full", "jerrycan", "fuel_can", "ammo_can", "cello_case", "sack", "bin_bag", "bottle_case", "champagne_bucket", "kit_bag", "paint_tin", "sports_bag", "box_tins"]);
  function moodGait(A, st, pose) {
    if (A.spec.kind === "zombie" || !pose || (pose.view && pose.view !== "side")) return pose;
    const e = st.expr, ty = st.prop ? (typeof st.prop === "string" ? st.prop : st.prop.type) : null, out = { ...pose };
    const m5 = M5(); // motion 5: bigger, so a mood reads in a wide shot too
    if (e === "scared" || e === "terrified") { out.lean = (out.lean || 0) + (m5 ? 11 : 7); out.ht = (out.ht || 0) - (m5 ? 5 : 3); if (Array.isArray(out.arms)) out.arms = out.arms.map((a) => (a && a.a != null ? { ...a, a: a.a + (m5 ? 14 : 8), e: (a.e || 0) + (m5 ? 26 : 14) } : a)); }
    else if (e === "tired" || e === "sad" || e === "crying") { out.lean = (out.lean || 0) + (m5 ? 8 : 5); out.ht = (out.ht || 0) + (m5 ? 16 : 9); if (Array.isArray(out.arms)) out.arms = out.arms.map((a) => (a && a.a != null ? { ...a, a: 4 + (a.a - 4) * (m5 ? 0.3 : 0.45) } : a)); }
    if (ty && PROP_HEAVY.has(ty)) out.lean = (out.lean || 0) + (m5 ? 9 : 5);
    return out;
  }
  // loud events of the shot (gunfire rounds, explosions, a main gun, lightning, glass bursting): [{ t, w, by }] - by = the
  // shooter's key (it does not flinch at its own shots); rounds closer than 0.3 s to the one before count a third
  function loudEvents(S) {
    if (S._loud) return S._loud;
    const ev = [], at = (v) => (Array.isArray(v) ? v.flat().filter((q) => typeof q === "number") : typeof v === "number" ? [v] : []);
    for (const o of (S.shot.stage && S.shot.stage.objects) || []) {
      if (o.type === "gunfire") {
        if (o.kind === "silenced") continue;
        const w = o.kind === "shotgun" ? 1 : o.kind === "hmg" ? 0.7 : 0.8, gap = o.kind === "hmg" ? 0.085 : 0.11;
        for (const t of o.shots || []) ev.push({ t, w, by: o.actor });
        for (const b of o.bursts || []) for (let i = 0; i < (b[1] || 1); i++) ev.push({ t: b[0] + i * (b[2] ?? gap), w, by: o.actor });
      } else if (o.type === "explosion" || o.type === "main_gun") { for (const t of at(o.at).concat(at(o.shots))) ev.push({ t, w: 1.4, pos: o.x != null ? [o.x, o.y] : null }); }
      else if (o.type === "lightning" || o.type === "glass_burst") { const pos = o.to || (o.box ? [(o.box[0] + o.box[2]) / 2, (o.box[1] + o.box[3]) / 2] : null); for (const t of at(o.at)) ev.push({ t, w: 1, pos }); }
    }
    ev.sort((a, b) => a.t - b.t);
    for (let i = 1; i < ev.length; i++) if (ev[i].t - ev[i - 1].t < 0.3) ev[i].w *= 0.35;
    return (S._loud = ev);
  }
  // flinch 0..1 at t: up in 0.05 s, down over ~0.5 s (the strongest recent event)
  function flinchK(A, st, t) {
    if (!M4() || !CUR || A.spec.kind === "zombie" || st.down || st.grip || st.att || st.hidden || A.flinch === false) return 0;
    let k = 0;
    for (const e of loudEvents(CUR)) {
      if (e.t > t) break; if (e.by && e.by === A.key) continue; const tau = t - e.t; if (tau > 0.7) continue;
      let w = e.w;
      if (M5()) { // motion 5: fades with the distance (in figure heights; ~10 heights away = a quarter)
        const B = e.by && CUR.actors[e.by], p = e.pos || (B && B.cur ? [B.cur.x, B.cur.y] : null), fh = Math.max(20, (st.sNow || 1) * (A.spec.height || 1) * 96);
        if (p) { const dh = Math.hypot(p[0] - st.x, p[1] - st.y) / fh; w *= M6() ? (dh > 8.5 ? 0 : clamp(1.3 - 0.15 * dh, 0.08, 1)) : clamp(1.25 - 0.1 * dh, 0.25, 1); } // motion 6: dies out ~8 heights away
      }
      k = Math.max(k, w * (tau < 0.05 ? tau / 0.05 : Math.exp(-(tau - 0.05) * 6)));
    }
    if (k && st.prop && H.isGun && H.isGun(typeof st.prop === "string" ? st.prop : st.prop.type)) k *= 0.3; // armed: a small one
    return Math.min(1, k);
  }
  // ===== motion 5 (2026-11-07): feet on slopes / stairs, mouth shapes while talking, smears on fast hand moves, and the
  // motion-4 refinements (diagonal moves walk front / back from 45 deg, a stop out of a depth walk blends, mood walks read at a
  // distance, a walker can look back over the shoulder, a flinch fades with the distance to the bang). Gate: motion >= 5.
  const M5 = () => { const c = window.H2_DATA && window.H2_DATA.cast; return !!(c && c.motion >= 5); };
  // feet on a sloped ground line (stairs drawn as a ramp line, a hillside, a ramp): each planted foot sits on the slope (the
  // uphill foot higher), the knee re-solved; walking uphill leans into it, downhill leans back a little
  function slopeFeet(A, st, J) {
    if (!CUR || J.air || st.hidden) return J;
    if (M6()) { const G = groundEntry(CUR.plate, st.x, st.y, st.ground); if (G && G.steps > 0) return stairFeet(A, st, J, G); } // motion 6: on the treads
    const sl = groundSlope(CUR.plate, st.x, st.y, st.ground);
    if (!sl || Math.abs(sl) < 3 || Math.abs(sl) > 40) return J;
    const k = Math.tan(sl * D2R * (st.face || 1)), out = { ...J, knee: J.knee.slice(), foot: J.foot.slice(), toe: J.toe.slice() };
    for (let i = 0; i < J.foot.length; i++) {
      const f0 = J.foot[i]; if (f0[1] < -6) continue; // a lifted foot stays where the pose put it
      const T = [f0[0], f0[1] + f0[0] * k], l1 = Math.hypot(J.knee[i][0] - J.hip[0], J.knee[i][1] - J.hip[1]), l2 = Math.hypot(f0[0] - J.knee[i][0], f0[1] - J.knee[i][1]);
      const [kn, ft] = H.ik(J.hip, T, l1, l2, J.view === "side" ? "fwd" : i === 0 ? "left" : "right");
      out.knee[i] = kn; out.foot[i] = ft; out.toe[i] = [ft[0] + (J.toe[i][0] - f0[0]), ft[1] + (J.toe[i][1] - f0[1])];
    }
    return out;
  }
  function slopeLean(st) {
    if (!CUR || !st.moving) return 0;
    const sl = groundSlope(CUR.plate, st.x, st.y, st.ground);
    if (!sl || Math.abs(sl) < 3) return 0;
    const dir = Math.sign(st.moving.to[0] - st.moving.from[0]) || st.face || 1, up = -sl * dir; // > 0 = climbing
    return clamp(up * 0.4, -6, 12);
  }
  // mouth shapes (visemes) while talking: one shape per syllable (~6.5 a second), seeded by the actor, crossfading into the next:
  // open, wide, round, nearly closed. → draw st.mouthW / mouthH (multipliers of the talking ellipse)
  const VISEME = [[1, 1], [1.45, 0.6], [0.72, 1.18], [1.2, 0.3], [1.1, 0.85]];
  function visemeVoice(gt) { // motion 6: the voice's own shape per frame (envelope.py `m`), eased into the next frame's
    const E = data().env, x = gt * E.fps, i = Math.floor(x), fr = x - i, c = (k) => VISEME[+E.m[clamp(k, 0, E.m.length - 1)]] || VISEME[0];
    const a = c(i), b = c(i + 1), u = smooth(fr);
    return [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
  }
  function viseme(A, t) {
    const sy = t * 6.5 + (hash(A.spec.id || "x") % 100) / 37, i = Math.floor(sy), fr = sy - i;
    const pick = (n) => VISEME[hash((A.spec.id || "x") + ":" + n) % VISEME.length];
    const a = pick(i), b = pick(i + 1), u = smooth(clamp((fr - 0.6) / 0.4, 0, 1));
    return [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
  }
  // smears on fast hand moves outside fights: a pose step whose hand flies >= 28 units at >= 220 units / s in a blend <= 0.2 s
  // (a throw, a swat, a slap at a table) gets the fight `trail` on that hand. Not near a blow (the strike engine draws its own), not
  // with weapon poses; `smear: false` on the step = none.
  function autoTrails(S) {
    for (const A of S.list) {
      if ((A.spec.kind === "zombie" && !A.smearDead) || A.ride || typeof A.x !== "number") continue; // riders have no stage position of their own
      let prev = A.pose || "stand", prevArg;
      for (const q of A.do || []) {
        if (!q.pose) continue;
        const cur = q.pose, bl = q.blend ?? 0.25, p0 = prev, a0 = prevArg; prev = cur; prevArg = q.arg;
        if (q.smear === false || bl > 0.2 || bl < 0.05 || q._auto) continue; // only snappy moves (a throw, a swat, a slap)
        const near = S.list.some((B) => (B.do || []).some((r) => (r.strike || r.combo || r.hit || r.shoot) && Math.abs(r.t - q.t) < 0.6 && (B === A || [r.strike, r.combo, r.hit].some((x) => x && typeof x === "object" && x.target === A.key))));
        if (near) continue;
        let P0, P1; try { P0 = poseOf(p0, a0); P1 = poseOf(cur, q.arg); } catch (e) { continue; }
        if ([P0, P1].some((p) => p.aim != null || p.gunHold || p.sword || p.sw || p.cqb || p.bow || (p.view && p.view !== "side"))) continue;
        const J0 = joints(P0), J1 = joints(P1);
        if ([J0, J1].some((J) => J.aim != null || J.sw || J.cqb || J.bow)) continue; // weapon kits draw their own smears
        for (const hi of [1, 0]) {
          const d = Math.hypot(J1.hand[hi][0] - J0.hand[hi][0], J1.hand[hi][1] - J0.hand[hi][1]);
          if (d < 28 || d / bl < 220) continue; // the hand must really fly (>= 220 units / s)
          const o = { type: "trail", actor: A.key, hand: hi, at: q.t + 0.02, until: q.t + bl + 0.03, len: Math.min(0.14, bl * 0.7), _stage: S };
          const g = el("g", {}, S.front); S.objs.push({ o, g, E: OBJ.trail.make(g, o), sortable: false });
          break; // one smear per move (the faster hand)
        }
        if (M6()) for (const fi of [1, 0]) { // motion 6: a foot that flies (a kick at a door, a stamp, a scramble)
          const d = Math.hypot(J1.foot[fi][0] - J0.foot[fi][0], J1.foot[fi][1] - J0.foot[fi][1]);
          if (d < 22 || d / bl < 200) continue;
          const o = { type: "trail", actor: A.key, foot: fi, at: q.t + 0.02, until: q.t + bl + 0.03, len: Math.min(0.14, bl * 0.7), _stage: S };
          const g = el("g", {}, S.front); S.objs.push({ o, g, E: OBJ.trail.make(g, o), sortable: false });
          break;
        }
      }
      if (M6()) for (const q of A.do || []) { // motion 6: a jump draws the arc of its leading foot through the take-off
        if (!q.go || q.go.gait !== "jump" || q.smear === false) continue;
        const dur = q.go.dur || 0.6, o = { type: "trail", actor: A.key, foot: 0, at: q.t + 0.04, until: q.t + dur * 0.55, len: 0.14, _stage: S };
        const g = el("g", {}, S.front); S.objs.push({ o, g, E: OBJ.trail.make(g, o), sortable: false });
      }
    }
  }
  // ===== motion 6 (2026-11-07): feet on the stair treads (ground `steps`), mouth shapes read from the voice (env.m), smears on
  // fast feet and jumps, a flinch that dies out with distance. Gate: motion >= 6.
  const M6 = () => { const c = window.H2_DATA && window.H2_DATA.cast; return !!(c && c.motion >= 6); };
  // the staircase under a screen x: the ground line runs from its low end L to its high end U with `steps` treads; tread k
  // (u in [k/n, (k+1)/n) from L) is flat at the height of nosing k. Returns the screen y (or null off the flight).
  const stairEnds = (G) => (stairsOn() ? [G.line[0], G.line[G.line.length - 1]] : [G.line[0], G.line[1]]);
  function stairY(G, x) {
    // H2-E030 G: the flight's END points (a line of > 2 points used to stop at its 2nd point: feet sank below the upper treads) —
    // from H2-E030 on (stairsOn: cast.json `episode` ≥ E030); older episodes keep their first two points, as rendered
    const [a, b] = stairEnds(G), L = a[1] >= b[1] ? a : b, U = L === a ? b : a, n = Math.max(1, Math.round(G.steps));
    if (Math.abs(U[0] - L[0]) < 1) return null;
    const u = (x - L[0]) / (U[0] - L[0]);
    if (u < 0) return L[1]; if (u >= 1) return U[1];
    return L[1] + (U[1] - L[1]) * Math.floor(u * n) / n;
  }
  function stairFeet(A, st, J, G) {
    const hs = (st.sNow || 1) * (A.spec.height || 1), f = st.face || 1, [a, b] = stairEnds(G); // H2-E030 G: end points (stairY)
    const lineY = (x) => a[1] + (b[1] - a[1]) * ((x - a[0]) / ((b[0] - a[0]) || 1));
    const y0 = lineY(st.x), out = { ...J, knee: J.knee.slice(), foot: J.foot.slice(), toe: J.toe.slice() };
    let drop = 0; const tg = [];
    for (let i = 0; i < J.foot.length; i++) {
      const f0 = J.foot[i]; if (f0[1] < -16) { tg.push(null); continue; }
      const sy = stairY(G, st.x + f * f0[0] * hs); if (sy == null) { tg.push(null); continue; }
      const T = [f0[0], f0[1] + (sy - y0) / hs]; tg.push(T);
      const l = Math.hypot(J.knee[i][0] - J.hip[0], J.knee[i][1] - J.hip[1]) + Math.hypot(f0[0] - J.knee[i][0], f0[1] - J.knee[i][1]);
      if (f0[1] > -3) drop = Math.max(drop, Math.hypot(T[0] - J.hip[0], T[1] - J.hip[1]) - l + 0.3); // a planted foot must reach its tread
    }
    if (drop > 0) { const S2 = (p) => [p[0], p[1] + drop]; for (const k of ["hip", "neck", "sh"]) out[k] = S2(out[k]); out.elbow = out.elbow.map(S2); out.hand = out.hand.map(S2); out.head = { ...out.head, c: S2(out.head.c) }; }
    for (let i = 0; i < J.foot.length; i++) {
      const T = tg[i]; if (!T) continue;
      const l1 = Math.hypot(J.knee[i][0] - J.hip[0], J.knee[i][1] - J.hip[1]), l2 = Math.hypot(J.foot[i][0] - J.knee[i][0], J.foot[i][1] - J.knee[i][1]);
      const [kn, ft] = H.ik(out.hip, T, l1, l2, J.view === "side" ? "fwd" : i === 0 ? "left" : "right");
      out.knee[i] = kn; out.foot[i] = ft; out.toe[i] = [ft[0] + (J.toe[i][0] - J.foot[i][0]), ft[1] + (J.toe[i][1] - J.foot[i][1])];
    }
    return out;
  }
  // ---- H2-E030 engine pass E (2026-11-08): BODIES ON STAIRS + HAUL. guide/ground-fights.md "Bodies on stairs", guide/boats.md "Haul"
  // BODIES ON STAIRS: a body that comes to rest lying (a `down` / kill fall, a fight-gen kill, a crowd kill wave, a `down` at t 0 /
  // `state: "dead"` in a later shot at the same spot) on a ground with `steps` lies ON the treads: bent along the flight's step-nose
  // line (hips and shoulders on the noses, sagging a little into the tread corner, head up- or downhill by the fall), hands, elbows,
  // knees and feet draped down onto the tread below their edge, the part past the flight's top / foot flat on the landing / floor
  // (a neighbouring ground line at that height), never past the flight's open edge (the ground's `poly`, or a plates_meta rail whose
  // `floor_y` is "grounds.<this id>"). Not for: a body thrown over (`fall_off` / `throw_over`), a numeric `slope` (the old rigid tip),
  // `stairs: false` on the down / the crowd kill wave, a body that does not end lying (`sit` knock-downs). Gate: a ground with `steps`.
  const polyLineY = (pts, x) => { // y of a polyline at x (flat past its ends)
    const P = pts[0][0] <= pts[pts.length - 1][0] ? pts : pts.slice().reverse();
    if (x <= P[0][0]) return P[0][1];
    for (let i = 1; i < P.length; i++) if (x <= P[i][0]) { const a = P[i - 1], b = P[i]; return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0] || 1); }
    return P[P.length - 1][1];
  };
  // stairs: on in every episode since debt pass 3 (2026-11-23, owner: "I don't care if old episodes change") unless `stairs: false`
  // ---- Episode-id gates: REMOVED in debt pass 3 (2026-11-23, owner: "I don't care if old episodes change"). The three fixes that
  // reached episodes from a given id on (stairs: feet / rests / falls along the stair line; oneHandAim: a one-hand gun aimed by the scale
  // on its own ground; plateExt: plate_fade fades a plate's painted margins) are on in EVERY episode. epSince() stays as a no-op so the
  // call sites read the same; a new fix takes a motion level, never an id gate.
  const epSince = () => true;
  const stairsOn = (flag) => { if (flag === false) return false; if (flag === true) return true; return epSince("stairs"); };
  function stairGround(plate, x, y, gid) { const G = groundEntry(plate, x, y, gid); return G && G.steps > 0 && G.line && G.line.length >= 2 ? G : null; }
  // the flight's profile: nose(x) = the step-nose line (flat past the ends), tread(x) = the tread under x (nose k's height)
  function stairProfile(plate, G) {
    const a = G.line[0], b = G.line[G.line.length - 1], L = a[1] >= b[1] ? a : b, U = L === a ? b : a, n = Math.max(1, Math.round(G.steps));
    const x0 = Math.min(L[0], U[0]), x1 = Math.max(L[0], U[0]), rise = Math.abs(L[1] - U[1]) / n;
    const list = (STAGE_GROUNDS || []).concat(plateMeta(plate).grounds || []);
    const beyond = (E, x) => { // past an end: a flat neighbouring ground line at about that height, else flat at the end's height
      for (const q of list) {
        if (q === G || !q.line || q.line.length < 2 || q.steps) continue;
        const xs = q.line.map((p) => p[0]); if (x < Math.min(...xs) - 4 || x > Math.max(...xs) + 4) continue;
        const yy = polyLineY(q.line, x); if (Math.abs(yy - E[1]) <= 1.6 * rise + 6) return yy;
      }
      return E[1];
    };
    const inside = (x) => polyLineY(G.line, x);
    const nose = (x) => (x < x0 || x > x1 ? beyond((x < x0) === (L[0] < U[0]) ? L : U, x) : inside(x));
    const tread = (x) => { if (x < x0 || x > x1) return nose(x); const u = (x - L[0]) / (U[0] - L[0] || 1), k = clamp(Math.floor(u * n), 0, n - 1); return inside(L[0] + ((U[0] - L[0]) * k) / n); };
    return { nose, tread, L, U, rise };
  }
  // the screen y band a body may rest in at x: [back, front] (the poly's edges / an open-edge rail)
  function stairBand(plate, G, x) {
    let lo = -1e9, hi = 1e9;
    if (G.poly) {
      const ys = [], P = G.poly;
      for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if ((xi > x) !== (xj > x)) ys.push(yi + ((yj - yi) * (x - xi)) / (xj - xi)); }
      if (ys.length >= 2) { lo = Math.min(...ys); hi = Math.max(...ys); }
    }
    const R = plateMeta(plate).rails || {};
    for (const k in R) { const r = R[k]; if (r && r.line && r.line.length >= 2 && G.id && r.floor_y === "grounds." + G.id) { const xs = r.line.map((p) => p[0]); if (x >= Math.min(...xs) && x <= Math.max(...xs) && !(H2_E033F.strictRail && polyLineY(r.line, x) < polyLineY(G.line, x))) hi = Math.min(hi, polyLineY(r.line, x)); } } // 2F hook (strictRail, rest / motion 11): a HANDRAIL drawn above the treads is not the flight's open front edge
    return [lo, hi];
  }
  const REST_SAG = { hip: 0.45, neck: 0.2, sh: 0.2, head: 0.3, knee: 0.55, elbow: 0.6, foot: 0.9, toe: 0.9, hand: 0.9 };
  // a lying joints set (figure units, feet at the root) bent onto the flight: each point keeps its distance along the body (arc length
  // along the nose line from the root) and its offset across it; then it sags toward the tread under it (REST_SAG per joint)
  function stairRestJ(J, X0, Y0, f, hs, plate, G) {
    const P = stairProfile(plate, G), n0 = P.nose(X0);
    let [lo, hi] = stairBand(plate, G, X0);
    const edged = hi < 1e8; // a known open edge: every joint is kept behind it (below)
    if (lo < -1e8) lo = n0 - 1.2 * P.rise; if (hi > 1e8) hi = n0 + 1.2 * P.rise + 6; // no poly / edge: within about a riser of the line
    const d = clamp(Y0, Math.min(lo + 2, hi - 6), hi - 6) - n0; // the body's depth offset from the nose line, kept on the flight
    const walk = (s) => { // arc length s (px; sign = screen direction) from the root along the nose line → [x, y, ux, uy] (+x tangent)
      const dir = s < 0 ? -1 : 1; let x = X0, rem = Math.abs(s), ux = 1, uy = 0;
      { const dy = P.nose(X0 + dir * 2) - n0, sl = Math.hypot(2, dy); ux = 2 / sl; uy = (dir * dy) / sl; }
      for (let i = 0; i < 1200 && rem > 1e-6; i++) { const ny = P.nose(x + dir * 2) - P.nose(x), sl = Math.hypot(2, ny), k = Math.min(1, rem / sl); ux = 2 / sl; uy = (dir * ny) / sl; x += dir * 2 * k; rem -= sl * k; }
      return [x, P.nose(x) + d, ux, uy];
    };
    let scr = (q, sag) => { // → screen [X, Y]
      const [x, y, ux, uy] = walk(f * q[0] * hs), X = x - uy * q[1] * hs;
      return [X, y + ux * q[1] * hs + sag * Math.max(0, P.tread(X) - P.nose(X))];
    };
    let ang = (q) => { const w = walk(f * q[0] * hs); return (f * Math.atan2(w[3], w[2])) / D2R; };
    // 2026-11-23 (debt pass 3): a flight steep ON SCREEN (> 35°: a steep stair seen side-on, or one running up the screen into the depth)
    // turned the body's length into a near-vertical drop — the body hung head-down. There it lies as a rigid body tilted at most 30° with
    // the flight, its joints draped onto the treads (never inside the steps, pulled toward them by REST_SAG).
    const fA = Math.atan2(Math.abs(P.L[1] - P.U[1]), Math.abs(P.L[0] - P.U[0]) + 1e-6) / D2R;
    if (fA > 35) {
      const ta = (f * Math.atan2(P.nose(X0 + f * 8) - n0, 8)) / D2R, th = clamp(ta, -30, 30) * D2R, c = Math.cos(th), sn = Math.sin(th), y0 = n0 + d;
      scr = (q, sag) => {
        const rx = q[0] * c - q[1] * sn, ry = q[0] * sn + q[1] * c, X = X0 + f * rx * hs; let Y = y0 + ry * hs;
        const tr = P.tread(X) + d; Y = Y > tr ? tr : Y + sag * (tr - Y);
        return [X, Y];
      };
      ang = () => th / D2R;
    }
    const o = { ...J, head: { ...J.head } };
    for (const k of ["hip", "neck", "sh"]) o[k] = scr(J[k], REST_SAG[k]);
    for (const k of ["knee", "foot", "toe", "elbow", "hand"]) o[k] = J[k].map((q) => scr(q, REST_SAG[k]));
    o.head.c = scr(J.head.c, REST_SAG.head); o.head.ang = (J.head.ang || 0) + ang(J.head.c);
    // an open edge: no joint (nor the head's rim) hangs past it — the whole body slides back onto the flight
    let over = 0;
    if (edged) {
      const chk = (p, r) => { const h = stairBand(plate, G, p[0])[1]; if (h < 1e8) over = Math.max(over, p[1] + r - (h - 4)); };
      for (const k of ["hip", "neck", "sh"]) chk(o[k], 0);
      for (const k of ["knee", "foot", "elbow", "hand"]) o[k].forEach((p) => chk(p, 0));
      chk(o.head.c, 9 * hs);
    }
    const loc = (p) => [(p[0] - X0) / (f * hs), (p[1] - over - Y0) / hs];
    for (const k of ["hip", "neck", "sh"]) o[k] = loc(o[k]);
    for (const k of ["knee", "foot", "toe", "elbow", "hand"]) o[k] = o[k].map(loc);
    o.head.c = loc(o.head.c);
    if (J.up) { const r = ang(J.hip) * D2R, s = Math.sin(r), c = Math.cos(r); o.up = [J.up[0] * c - J.up[1] * s, J.up[0] * s + J.up[1] * c]; }
    o.air = true; // the root shadow would sit on the nose line under the feet only: none
    return o;
  }
  // a fall in progress / at rest → the fall's joints blended onto the treads as it lands (null: not lying on a flight)
  const lyingJ = (J) => J.head.c[1] > -30 && Math.abs(J.head.c[0] - J.foot[0][0]) > 35;
  function stairRestFall(Jd, Jend, tau, dur, X, Y, f, hs, plate, gid) {
    if (!plate || !lyingJ(Jend)) return null;
    const G = stairGround(plate, X, Y, gid); if (!G) return null;
    const w = dur === 0 ? 1 : smooth(clamp((tau - 0.35 * (dur || 0.9)) / (0.65 * (dur || 0.9)), 0, 1));
    if (w <= 0) return Jd;
    const R = stairRestJ(Jd, X, Y, f || 1, hs, plate, G);
    return w >= 1 ? R : blendJ(Jd, R, w);
  }

  // HAUL: one person hauled up to another's hand (over a boat rail, up onto a ledge / a truck bed / a wall top). A step on the HAULED
  // actor: haul: { by: "<hauler>", from?: "hand" (default) | "collar", grip?: 1 (the hauled one's hand that is held), hand?: 1 (the
  //   hauler's hand), to: [x, y] (stage px where it lands) | toRel: [dx, dy] (px from the hauler's feet: rides along with it after, a
  //   bobbing boat), dur?: 1.4, over?: y (the rail / edge top, stage px; default the hauler's feet − 14 units), pull?: [x, y] (hauler
  //   units: where its fist ends the pull; default the lean_pull fist), land?: "crouch", lifter?: "<actor>" (pushing from below: its
  //   hands under the feet until the pull takes over), z? (draw depth from the rail on; default just behind a riding hauler), face?,
  //   auto?: false (no automatic hauler / lifter steps) }
  // Phases (× dur): 0–0.15 lock (the hauler's hand closes on the hand / collar; the body turns to hang from it), 0.15–0.6 pull (the held
  // point rides up to the hauler's fist, the body hangs from it, the held arm stretched along the pull, legs scrambling at the hull),
  // 0.6–0.84 over (tipped forward over the rail, a knee hooked over, the other leg swinging after), 0.84–1 lands in a crouch.
  // The hauler gets (unless it has its own grip in that window or auto: false): grip on the hand / collar + lean_out_grab at t,
  // lean_pull at the lock, release at 0.8, its earlier pose back at 0.86. Hauler and hauled stay locked: the hauler's grip follows the
  // hauled one's hand, and the hauled one's body hangs from where the hauler's fist pulls.
  const HAUL = { lock: 0.15, pull: 0.6, over: 0.84 };
  function haulPoseJ(kind, o) { // o: { a (held arm angle, deg), gi (held hand), collar, ph (scramble phase), lean }
    const sc = Math.sin(o.ph), sc2 = Math.sin(o.ph + Math.PI);
    if (kind === "hang") {
      const free = { a: 104 + 14 * Math.sin(o.ph * 0.5 + 1), e: 26 }, held = o.ik ? { ik: o.ik, elbow: "down" } : { a: o.a, e: 0 };
      const arms = o.collar ? [{ a: 128 + 10 * sc, e: 18 }, { a: 140 + 10 * sc2, e: 14 }] : o.gi === 0 ? [held, free] : [free, held];
      return joints({ air: true, lean: o.lean ?? 4, ht: -16, legs: [{ a: 38 + 24 * sc, k: 70 + 26 * sc }, { a: 30 + 24 * sc2, k: 64 + 26 * sc2 }], arms });
    }
    if (kind === "over") return joints({ air: true, lean: 66, bob: 4, ht: 18, legs: [{ a: 92, k: 118 }, { a: -30 + 16 * sc, k: 34 + 12 * sc }], arms: [{ a: 62, e: 34 }, { a: 44, e: 26 }] });
    return null;
  }
  const haulPt = (H, J) => (H.from === "collar" ? J.neck : J.hand[H.grip ?? 1]);
  function haulerAt(A, H, t, plate, depth) { // the hauler's feet, facing, size (per unit) and depth z — a rider: its seat this frame
    const B = CUR && CUR.actors[H.by];
    if (!B || B === A || depth > 2) return null;
    if (B.ride) { const c = B.cur; return c && Number.isFinite(c.x) && Number.isFinite(c.y) ? { x: c.x, y: c.y, f: c.face || 1, su: c.rideS || c.sNow || 1, s: (c.rideS || c.sNow || 1) * (B.spec.height || 1), z: c.z ?? c.y } : null; }
    const bs = actorState(B, t, plate, depth + 1);
    return Number.isFinite(bs.x) ? { x: bs.x, y: bs.y, f: bs.face || 1, su: bs.sNow || 1, s: (bs.sNow || 1) * (B.spec.height || 1), z: bs.z ?? bs.y } : null;
  }
  // where the hauled body is now (sets st.x / y / face / sBase / z, st.haulJ = its joints while hauled)
  function haulPos(A, st, t, plate, depth) {
    const H = st.haul, D = H.dur ?? 1.4, u = clamp((t - H.t0) / D, 0, 1), B = haulerAt(A, H, t, plate, depth);
    const s0 = H.s0, hs0 = s0 * (A.spec.height || 1);
    if (!B) { st.x = H.from0[0]; st.y = H.from0[1]; return; }
    const f = H.face || (B.x >= H.from0[0] ? 1 : -1); st.face = f; st.moving = null;
    const s1 = B.su; // landing on the hauler's floor: its size per unit
    if (!A._hj || A._hj.t0 !== H.t0) { const tb = H.t0 - 0.001, sb = actorState(A, tb, plate, depth + 1); A._hj = { t0: H.t0, J: actorJoints(A, sb, tb, depth + 1) }; }
    const to = H.toRel ? [B.x + H.toRel[0], B.y + H.toRel[1]] : H.to || [B.x - B.f * 10 * B.s, B.y];
    const pullL = H.pull || joints(POSE.lean_pull()).hand[H.hand ?? 1], shL = joints(POSE.lean_pull()).sh;
    const pEnd = [B.x + B.f * pullL[0] * B.s, B.y + pullL[1] * B.s], bSh = [B.x + B.f * shL[0] * B.s, B.y + shL[1] * B.s];
    const ph = (t - H.t0) * 13, armA = (G) => { const v = [f * (bSh[0] - G[0]), bSh[1] - G[1]]; return clamp(Math.atan2(v[0], v[1]) / D2R, 45, 200); };
    const hang = (G, ik) => haulPoseJ("hang", { a: armA(G), gi: H.grip ?? 1, collar: H.from === "collar", ph, ik: H.from === "collar" ? null : ik });
    // held up higher than hanging (its floor): the held arm bends down to the grip instead (it reaches down to the hauler's hand)
    const hangAt = (G) => { let J = hang(G); const r0 = rootFor(G, J), r = floorR(r0); if (r[1] !== r0[1]) J = hang(G, [((G[0] - r[0]) * f) / hs0, (G[1] - r[1]) / hs0]); return { J, r }; };
    const rootFor = (G, J) => { const q = haulPt(H, J); return [G[0] - f * q[0] * hs0, G[1] - q[1] * hs0]; };
    // the held point at the end of the lock (the body hanging under where it was), brought within the hauler's reach (its
    // lean_out_grab shoulder + a straight arm): a body out of reach is drawn in to the hand as the grip closes — never a gap
    const qp = haulPt(H, A._hj.J), pw = [H.from0[0] + f * qp[0] * hs0, H.from0[1] + qp[1] * hs0]; // the held point before the haul
    const gSh = joints(POSE.lean_out_grab()).sh, rSh = [B.x + B.f * gSh[0] * B.s, B.y + gSh[1] * B.s], Lr = 26 * B.s, dv = [pw[0] - rSh[0], pw[1] - rSh[1]], dl = Math.hypot(dv[0], dv[1]);
    const p0 = dl > Lr ? [rSh[0] + (dv[0] * Lr) / dl, rSh[1] + (dv[1] * Lr) / dl] : pw.slice();
    let J1 = hang(p0), rL = rootFor(p0, J1);
    if (!H.air && rL[1] > H.from0[1]) { p0[1] -= rL[1] - H.from0[1]; J1 = hang(p0); rL = rootFor(p0, J1); } // never pushed down through its floor (unless held up in the air: lifted / carried)
    // the hauler's shoulder as it goes from lean_out_grab into lean_pull (its automatic steps): the held point never leaves its reach
    const pSh = joints(POSE.lean_pull()).sh, reach = (G, w) => {
      const c = [B.x + B.f * lerp(gSh[0], pSh[0], w) * B.s, B.y + lerp(gSh[1], pSh[1], w) * B.s], d = [G[0] - c[0], G[1] - c[1]], l = Math.hypot(d[0], d[1]);
      return l > Lr * 0.97 ? [c[0] + (d[0] * Lr * 0.97) / l, c[1] + (d[1] * Lr * 0.97) / l] : G;
    };
    const pE = reach(pEnd, 1), overY = H.over ?? B.y - 14 * B.s;
    // the body never sinks below where it started (held up in the air: it may come down to the rail top as it is drawn in)
    const floorR = (r) => [r[0], Math.min(r[1], H.air ? Math.max(H.from0[1], overY) : H.from0[1])];
    st.sBase = s0;
    if (u < HAUL.lock) { // the grip closes: the body turns to hang from it (drawn in to the hand when it was out of reach)
      const e = smooth(u / HAUL.lock); st.x = lerp(H.from0[0], rL[0], e); st.y = lerp(H.from0[1], rL[1], e);
      st.haulJ = blendJ(A._hj.J, J1, e); return;
    }
    const v = (u - HAUL.pull) / (HAUL.over - HAUL.pull);
    if (u < HAUL.pull) { // the pull: the held point rides from where it was up to the hauler's fist
      const e = smooth((u - HAUL.lock) / (HAUL.pull - HAUL.lock)), wB = smooth(clamp((u - HAUL.lock) / ((HAUL.pull - HAUL.lock) * 0.8), 0, 1));
      const G = reach([lerp(p0[0], pE[0], e), lerp(p0[1], pE[1], e)], wB), { J, r } = hangAt(G);
      st.x = r[0]; st.y = r[1]; st.haulJ = J; return;
    }
    const { J: Jh, r: R1 } = hangAt(pE);
    if (H.z != null) st.z = H.z; else if (CUR.actors[H.by].ride) st.z = B.z - 0.2;
    if (u < HAUL.over) { // over the rail: tipped forward, a knee hooked over; the trailing foot just clears the rail top
      const e = smooth(v), mid = Math.min(lerp(R1[1], to[1], 0.5), overY + 12 * hs0 - 2), arc = Math.max(0, lerp(R1[1], to[1], 0.5) - mid);
      st.x = lerp(R1[0], to[0], e); st.y = lerp(R1[1], to[1], e) - arc * Math.sin(Math.PI * e);
      st.sBase = lerp(s0, s1, e);
      const Jo = haulPoseJ("over", { ph });
      st.haulJ = blendJ(Jh, Jo, smooth(clamp(v / 0.45, 0, 1))); return;
    }
    // landing: into a crouch on the deck (a small dip), then held there (riding along with a toRel)
    const w = (u - HAUL.over) / (1 - HAUL.over), Jl = joints(poseOf(H.land || "crouch"));
    st.x = to[0]; st.y = to[1] + Math.sin(Math.PI * clamp(w * 1.3, 0, 1)) * 3 * s1 * (A.spec.height || 1); st.sBase = s1;
    st.haulJ = u >= 1 ? null : blendJ(haulPoseJ("over", { ph }), Jl, smooth(w));
    if (u >= 1) { st.pose = H.land || "crouch"; st.poseT = H.t0 + D - 9; }
  }
  // a haul grip stays ON the held point through the hauler's pose blends (the plain grip blends from a pose without it)
  function haulGripFix(A, st, J, t) {
    const G = st.grip, pts = gripTargets(A, st, G, t); if (!pts) return J;
    const u = smooth(seg(t, G.t0, G.t0 + (G.blend ?? 0.18))), o = { ...J, elbow: J.elbow.slice(), hand: J.hand.slice() };
    pts.forEach((p, i) => { if (!p) return; const q = [lerp(J.hand[i][0], p[0], u), lerp(J.hand[i][1], p[1], u)], [e, h] = H.ik(J.sh, q, 15, 14, "down"); o.elbow[i] = e; o.hand[i] = h; });
    return o;
  }
  // mount: a haul step → the hauler's (and the lifter's) steps; the hauler is placed before the hauled in the frame loop
  function expandHauls(S) {
    const first = [];
    for (const A of S.list) for (const q of A.do || []) {
      if (!q.haul) continue;
      const H = q.haul, D = H.dur ?? 1.4, B = S.actors[H.by], t = q.t;
      if (!B || B === A) continue;
      if (!first.includes(B)) first.push(B);
      if (H.auto === false) continue;
      const own = (B.do || []).some((r) => r.grip !== undefined && r.t >= t - 0.3 && r.t <= t + D);
      if (!own) {
        const back = poseBefore(B, t);
        B.do = [...(B.do || []), { t, grip: { actor: A.key, at: H.from === "collar" ? "neck" : "hand" + (H.grip ?? 1), hand: H.hand ?? 1, _haul: true }, pose: "lean_out_grab", blend: 0.2, _auto: true },
          { t: t + HAUL.lock * D, pose: "lean_pull", blend: (HAUL.pull - HAUL.lock) * D * 0.8, _auto: true }, { t: t + 0.8 * D, grip: null, _auto: true },
          { t: t + 0.86 * D, pose: H.after || (back === "lean_pull" || back === "lean_out_grab" ? "stand" : back), blend: 0.4, _auto: true }].sort((a, b) => a.t - b.t);
      }
      const Lf = H.lifter && S.actors[H.lifter];
      if (Lf && Lf !== A && Lf !== B) Lf.do = [...(Lf.do || []), { t, grip: { actor: A.key, at: "foot", hand: "both", spread: 3, _haul: true }, _auto: true }, { t: t + (HAUL.lock + 0.3 * (HAUL.pull - HAUL.lock)) * D, grip: null, _auto: true }].sort((a, b) => a.t - b.t);
    }
    if (first.length) S._haulOrder = [...first, ...S.list.filter((A) => !first.includes(A))];
  }
  // ===== GROUND FIGHT KIT (2026-11-07): blows at bodies on the floor, the dead coming up through the floor. guide/ground-fights.md
  // motion 7 = the automatic parts (a blow at a low target is placed by the head it hits; a long gun aimed at a body on the floor
  // leans into aim_ground). The new poses / steps work at every level (no shot built before used them).
  const M7 = () => { const c = window.H2_DATA && window.H2_DATA.cast; return !!(c && c.motion >= 7); };
  // motion 8 (2026-11-07, guide/fight-variety.md): fight variety — the blow varied by height and the last one, the fall by the
  // blow, timing / body / footwork life, finishers before a kill
  const M8 = () => { const c = window.H2_DATA && window.H2_DATA.cast; return !!(c && c.motion >= 8); };
  // motion 9 (2026-11-07, guide/fight-variety.md "Body blows"): a written shove at a dead one varies too (shield bash, shoulder
  // ram, push kick), with its own wind-up when the fight leaves time for one
  const M9 = () => { const c = window.H2_DATA && window.H2_DATA.cast; return !!(c && c.motion >= 9); };
  // motion 10 (2026-11-08, guide/fight-levels.md): COMBAT LEVELS — a living fighter fights at the level of its job (script
  // frontmatter `combat`, written into h2/cast.json → characters.<id>.combat by h2-init; a shot may override it with
  // stage.combat: { <actor key>: "SKILLED" | { level, gun } }, the arc days). ELITE = the fierce snap, few set-ups; SKILLED = a firm
  // blow (a held beat more), one kill in three set up; ORDINARY = a rough, wide blow that carries the body past the contact, one
  // kill in two set up — half of them a blow that falls short (a miss) —, rounds before the last one at a dead one miss, a big kick.
  const M10 = () => { const c = window.H2_DATA && window.H2_DATA.cast; return !!(c && c.motion >= 10); };
  // ---- H2-E032 engine pass 2 (2026-11-09): chopping tools blade-first (owner: "he holds the axe with the blade the wrong way
  // round"). At motion 10 the fire axe is drawn in the forearm frame the bar poses / fight matrix use (rig PROPS.fire_axe e32fwd:
  // handle on along the forearm, the edge on the leading side) and the cleaver's edge leads too. A written `rot` (posed for the
  // old across-the-fist drawing) keeps the HANDLE where the planner put it: −90 (the edge then faces the other way = forward).
  const E32_FWD = new Set(["fire_axe", "cleaver"]);
  function e32Fwd(prop, posed) {
    if (!prop || typeof prop !== "object" || !E32_FWD.has(prop.type) || prop.e32fwd != null || !M10()) return prop;
    const out = { ...prop, e32fwd: true };
    if (prop.type === "fire_axe" && posed && !prop.upright) out.rot = (prop.rot || 0) - 90;
    return out;
  }
  const LEVELS = {
    ELITE: { tempo: "fierce", fin: 0.12, miss: 0, recoil: 0.8, over: 0 },
    SKILLED: { tempo: "firm", fin: 0.33, miss: 0, recoil: 1, over: 0 },
    ORDINARY: { tempo: "rough", fin: 0.5, miss: 0.5, recoil: 1.7, over: 1 },
    SPECIAL: { tempo: "fierce", fin: 0.06, miss: 0, recoil: 0.6, over: 0 }, // H2-SP01: the machine hero (beyond ELITE)
  };
  // the fighting level of an actor in this shot (null: no level — below motion 10, the dead, animals, people without one)
  function combatOf(S, A) {
    if (!M10() || !A || !A.spec || A.spec.kind === "zombie" || A.spec.kind === "animal") return null;
    const norm = (v) => (typeof v === "string" ? { level: v } : v && typeof v === "object" ? v : null);
    const c = window.H2_DATA.cast || {}, ch = (c.characters || {})[String(A.who || A.key || "").split("@")[0]];
    const base = norm(ch && ch.combat), ov = norm(((S.shot.stage || {}).combat || {})[A.key]);
    const level = (ov && ov.level) || (base && base.level);
    if (!LEVELS[level]) return null;
    const gun = (ov && ov.gun) || (base && base.gun) || level;
    return { level, gun: LEVELS[gun] ? gun : level, ...LEVELS[level] };
  }
  // motion 10: each leveled fighter's blows take its level's tempo (a written "fierce" or none; "cinematic" / "firm" / "rough"
  // written by hand stay), and an ORDINARY shooter's rounds before the last one at the same dead one fly past its head
  function applyLevels(S) {
    if (!M10()) return;
    for (const A of S.list) {
      const L = combatOf(S, A); if (!L) continue;
      A._lv = L;
      for (const q of A.do || []) {
        if (q.strike && (q.strike.tempo === undefined || q.strike.tempo === "fierce")) q.strike = { ...q.strike, tempo: L.tempo };
        if (q.combo && (q.combo.tempo === undefined || q.combo.tempo === "fierce")) q.combo = { ...q.combo, tempo: L.tempo };
      }
    }
    for (const ob of S.objs) {
      const o = ob.o; if (o.type !== "gunfire" || !o.actor || o.weapon === "coax" || o._lvMiss) continue;
      const A = S.actors[o.actor], L = A && A._lv; if (!L || L.gun === "SKILLED") continue;
      if (o.turn === false && o.kick == null && LEVELS[L.gun].recoil !== 1) o.kick = 14 * LEVELS[L.gun].recoil; // the one-hand gun arm (CQB kit) kicks by the level too
      if (L.gun !== "ORDINARY") continue;
      const ts = shotTimes(o), tg = gunTargets(o), last = {};
      tg.forEach((g, i) => { if (typeof g === "string") last[g] = i; });
      const out = tg.map((g, i) => {
        if (typeof g !== "string" || last[g] === i) return g;
        const B = S.actors[g]; if (!B) return g;
        const T = ts[i], [bx, by] = posBefore(B, T), hb = (B.s || scaleAt(S.plate, by)) * (B.spec.height || 1), fb = faceBefore(B, T);
        let q; try { q = bodyPt(joints(poseOf(poseBefore(B, T))), "head"); } catch (e) { q = [0, -84]; }
        const side = vrnd(S, A, T, "gm") < 0.5 ? -1 : 1, off = 16 + 12 * vrnd(S, A, T, "gx"), up = 10 + 14 * vrnd(S, A, T, "gy");
        return [Math.round(bx + fb * q[0] * hb + side * off * hb), Math.round(by + q[1] * hb - up * hb)];
      });
      o.targets = out; o._lvMiss = true; o._missAt = out.map((g, i) => (g !== tg[i] ? i : -1)).filter((i) => i >= 0); delete o._tg; // reach-check skips these rounds
    }
  }
  // emerge: a dead one climbing up out of a hole / hatch / rubble at its stage spot (x, y = the lip). Step `emerge: true |
  // { dur?: 1.8, edge?: "straight" | "rubble"…, to?: pose after (z_stand) }`. Before the step it is hidden below the floor;
  // during it: the hands come up over the lip (0–25 %), grip it as the head and shoulders rise (25–55 %), it heaves the body
  // up and gets a knee onto the lip (55–80 %), then stands (80–100 %). The cut stays on the lip the whole time.
  const EM_D = [[0, 1.15], [0.25, 0.9], [0.55, 0.55], [0.8, 0.15], [1, 0]];
  // ===== WALL KIT (2026-11-07, guide/ground-fights.md "Wall"): step `wall_out: { at?: "<plates_meta holes name>" | [x, y]
  // (the hole's centre, stage px; default: chest height over the actor's spot), w?, h? (px; 44 x 56 figure units), dur? (2.2),
  // break? (true: the wall bursts open as it starts), low? (a vent at the floor: it crouches out; auto when the hole is low) }`.
  // The actor's x / y = where it lands. Before the step it is behind the wall (hidden); then front view, seen only through the
  // hole (a clip), coming toward the camera (scale 0.72 -> 1) out of the dark; at 50 % it drops out onto the floor (a high hole) or
  // rises from the crouch (a vent), lands in a squat and stands. Killed while in the hole: it sinks back into the dark.
  function wallGeom(S, A, W) {
    const hs = (A.s || scaleAt(S.plate, A.y)) * (A.spec.height || 1), pm = plateMeta(S.plate) || {}, nm = typeof W.at === "string" ? (pm.holes || {})[W.at] : null;
    const at = Array.isArray(W.at) ? W.at : Array.isArray(nm) ? nm : nm && nm.x != null ? [nm.x, nm.y] : null;
    const hx = at ? at[0] : A.x, hy = at ? at[1] : A.y - 62 * hs, w = W.w || (nm && nm.w) || 44 * hs, h = W.h || (nm && nm.h) || 56 * hs;
    return { hx, hy, w, h, hs, fx: A.x, fy: A.y, low: W.low ?? (A.y - hy) < 45 * hs, dur: W.dur ?? 2.2, t0: A._wo.t, brk: !!W.break, seed: hash(String(A.key) + "wh") };
  }
  function wallOutState(A, st, t) {
    const G = A._woG, p = (t - G.t0) / G.dur;
    if (p < 0) { st.hidden = true; return; }
    if (G.killT === undefined) { const k = (A.do || []).find((r) => r.hit && r.t >= G.t0 && (r.hit.weight === "kill" || r.hit.down)); G.killT = k ? k.t : null; }
    const kd = G.killT != null && G.killT <= t ? (G.killT - G.t0) / G.dur : null; // killed (the hit): when, as a fraction of the climb
    if (p >= 1 && kd == null) return;
    if (kd != null && kd >= (G.low ? 0.6 : 0.5)) return; // killed after it was out: an ordinary fall where it stands
    const q = kd != null ? kd : p, s0 = st.sNow, h = A.spec.height || 1;
    st.woP = q; st.woG = G;
    const inHole = G.low ? q < 0.6 : q < 0.5;
    // the clip opens from the hole's outline to the whole figure as it pulls itself out (a high hole: 40 → 58 %; a vent: 45 → 66 %)
    const [c0, c1] = G.low ? [0.45, 0.66] : [0.4, 0.58];
    if (q < c1) { st.woClip = true; st.woK = 0.96 + 4 * smooth(clamp((q - c0) / (c1 - c0), 0, 1)); }
    if (kd != null && inHole) { st.woClip = true; st.woK = lerp(st.woK ?? 0.96, 0.96, smooth(clamp((t - G.killT) / 0.2, 0, 1))); } // shot in the hole: it collapses back in, seen only through the hole
    if (inHole) {
      const sc = lerp(0.72, 1, smooth(clamp(q / (G.low ? 0.6 : 0.5), 0, 1)));
      st.sNow = s0 * sc; st.x = G.hx;
      st.y = G.low ? G.fy : G.hy + 60 * s0 * sc * h;
      st.alpha = (st.alpha ?? 1) * smooth(clamp(q / 0.16, 0, 1));
      if (kd != null) { const u = smooth(clamp((t - G.killT - 0.1) / 0.5, 0, 1)); st.y += 40 * s0 * h * u; st.alpha *= 1 - u; st.woDead = true; } // sinks back into the dark
      return;
    }
    if (!G.low && q < 0.78) { const u = clamp((q - 0.5) / 0.28, 0, 1); st.x = lerp(G.hx, G.fx, u); st.y = lerp(G.hy + 60 * s0 * h, G.fy, u * u); } // falls out onto the floor
    else { st.x = G.fx; st.y = G.fy; }
  }
  function wallOutJ(A, st) {
    const q = st.woP, G = st.woG, J = (n) => joints(POSE[n]()), B = (a, b, u) => blendJ(J(a), J(b), smooth(clamp(u, 0, 1)));
    if (st.woDead) return J("wo_fall");
    if (G.low) return q < 0.6 ? B("wo_crouch", "wo_pull", ((q - 0.35) / 0.25) * 0.3) : q < 0.85 ? B("wo_crouch", "wo_land", (q - 0.6) / 0.25) : B("wo_land", "z_front", (q - 0.85) / 0.15);
    if (q < 0.5) return q < 0.25 ? J("wo_claw") : B("wo_claw", "wo_pull", (q - 0.25) / 0.2);
    if (q < 0.78) return B("wo_pull", "wo_fall", (q - 0.5) / 0.12);
    return q < 0.88 ? B("wo_fall", "wo_land", (q - 0.78) / 0.05) : B("wo_land", "z_front", (q - 0.88) / 0.12);
  }
  // the hole as a ragged outline (stage px): the same shape for the hole drawing and the figure's clip
  function wallHolePts(G, k = 1) {
    const n = 14, pts = [];
    for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832, j = 0.82 + 0.3 * (((G.seed * (i + 3) * 9301 + 49297) % 233280) / 233280); pts.push([G.hx + Math.cos(a) * (G.w / 2) * j * k, G.hy + Math.sin(a) * (G.h / 2) * j * k]); }
    return pts;
  }
  function applyWallClip(A, cur, S) {
    const F = A.F;
    if (!cur.woClip) { if (F._woOn) { F.g.removeAttribute("clip-path"); F._woOn = false; } return; }
    if (!F._wo) { const id = `${S.shot.id}a${A.key}wo`.replace(/[^a-zA-Z0-9_-]/g, ""); const cp = el("clipPath", { id }, S.sinkDefs); F._wo = el("path", {}, cp); F._woId = id; }
    const s = cur.sNow * (A.spec.height || 1), f = cur.face === -1 ? -1 : 1;
    F._wo.setAttribute("d", "M" + wallHolePts(cur.woG, cur.woK ?? 0.96).map(([x, y]) => `${((x - cur.x) / (f * s)).toFixed(2)},${((y - cur.y) / s).toFixed(2)}`).join(" L") + " Z");
    if (!F._woOn) { F.g.setAttribute("clip-path", `url(#${F._woId})`); F._woOn = true; }
  }
  // H2-E028 (2026-11-08): how far (px) a dead one with an `emerge` step stands below its lip at T, for the blow / reach code —
  // `unit` = px per figure height at that site; `emerge.below` (a cutaway) caps it at the floor below and counts before the step too
  function emergeOff(B, T, unit) {
    const em = (B.do || []).find((r) => r.emerge); if (!em) return 0;
    const E = em.emerge === true ? {} : em.emerge, p = (T - em.t) / (E.dur ?? 1.8);
    if ((p < 0 && E.below == null) || p >= 1) return 0;
    const off = emergeDepth(Math.max(0, p)) * unit;
    return E.below != null ? Math.min(off, Math.max(0, E.below - B.y)) : off;
  }
  function emergeDepth(p) {
    if (p <= 0) return 1.15; if (p >= 1) return 0;
    let i = 0; while (i < EM_D.length - 2 && p > EM_D[i + 1][0]) i++;
    const [a, da] = EM_D[i], [b, db] = EM_D[i + 1];
    return lerp(da, db, smooth((p - a) / (b - a)));
  }
  function emergeJ(A, st) {
    const p = st.emP, d = st.emD, lip = -d * 100 * (A.spec.height || 1);
    const PA = { lean: 2, ht: -16, legs: [{ a: 4, k: 4 }, { a: -4, k: 6 }], arms: [{ a: 168, e: -6 }, { a: 156, e: -14 }] };
    const PB = { lean: 8, ht: -10, legs: [{ a: 4, k: 4 }, { a: -4, k: 6 }], arms: [{ ik: [15, lip], elbow: "up" }, { ik: [1, lip], elbow: "up" }] };
    const PC = { lean: 26, ht: 4, legs: [{ ik: [16, Math.min(0, lip + 1)], bend: "fwd" }, { a: -6, k: 10 }], arms: [{ ik: [18, lip], elbow: "back" }, { ik: [8, lip], elbow: "back" }] };
    let PD; try { PD = poseOf(st.emTo || "z_stand"); } catch (e) { PD = POSE.z_stand(); }
    const seg2 = (u0, u1) => smooth(clamp((p - u0) / (u1 - u0), 0, 1));
    if (p < 0.25) return joints(PA);
    if (p < 0.55) return blendJ(joints(PA), joints(PB), seg2(0.25, 0.4));
    if (p < 0.8) return blendJ(joints(PB), joints(PC), seg2(0.55, 0.7));
    return blendJ(joints(PC), joints(PD), seg2(0.8, 1));
  }
  // a target low enough that a blow at it is a blow at the floor (lying, crawling, sitting on the floor, half out of a hole)
  // ground-fight kit: a round into a body on the floor (the kit's floor poses, or any lying pose at motion 7) — the head knocked
  // DOWN, no slide, and it goes still where it lies (not thrown up into a standing fall)
  const GK_FLOOR = new Set(["z_prone", "z_prone_reach", "z_crawl", "z_supine_claw", "z_prone_dead", "z_lie_toward", "z_lie_toward_reach", "z_lie_away"]);
  function lyingHit(B, T, kill = true) {
    const pb = poseBefore(B, T); if (!(typeof pb === "string" && GK_FLOOR.has(pb)) && !M7()) return {};
    let P; try { P = poseOf(pb); } catch (e) { return {}; }
    if (P.squashY) return { lean: 0, ht: 0, push: 0, ...(kill ? { down: "still" } : {}) };
    if (!P.rot) return {};
    return { lean: P.rot > 0 ? 5 : 0, ht: P.rot > 0 ? 8 : 0, push: 0, ...(kill ? { down: P.rot > 0 ? "flat" : "flat_back" } : {}) };
  }
  function targetLow(B, T) { let P; try { P = poseOf(poseBefore(B, T)); } catch (e) { return false; } return !!P.rot || joints(P).head.c[1] > -40; }
  const ZLIFE = { // [sway amp, head loll amp, arm drift amp, base period s]
    z_stand: [2.4, 4, 6, 3.6], z_still: [1.3, 3, 2, 4.4], z_back: [2.2, 3, 4, 3.8], z_front: [2.2, 6, 5, 3.4],
    z_crouch_over: [1.4, 5, 3, 1.1], z_reach_up: [2.0, 3, 8, 2.6], z_front_up: [2.0, 4, 8, 2.6],
  };
  function zombieLife(pose, A, st, t) {
    if (!M3() || A.idle === false || A.spec.kind !== "zombie" || typeof st.pose !== "string") return pose;
    const Z = ZLIFE[st.pose];
    if (!Z || st.grip || st.hands || st.strug || st.att || st.down) return pose;
    const r = smooth(clamp((t - st.poseT - 0.5) / 0.8, 0, 1));
    if (r <= 0) return pose;
    const id = A.key || A.spec.id || "z", h = (hash(id) % 1000) / 1000, TAU = 2 * Math.PI, P = Z[3] * (0.85 + 0.3 * h);
    // uneven: two sines at unrelated periods, so no two of the dead sway in step and none sways like a metronome
    const sw = Math.sin(TAU * t / P + 6 * h) + 0.45 * Math.sin(TAU * t / (P * 0.43) + 2 * h);
    // twitches: one per window of 2.4–4.2 s, at a seeded moment inside it
    const L = 2.4 + 1.8 * h, k = Math.floor(t / L);
    let jerk = 0;
    for (const kk of [k - 1, k]) { const at = kk * L + ((hash(id + ":" + kk) % 1000) / 1000) * L * 0.8, tau = t - at; if (tau >= 0 && tau < 0.8) jerk += Math.exp(-tau * 6) * Math.sin(tau * 40); }
    const out = { ...pose, sway: (pose.sway || 0) + r * (Z[0] * sw + 1.6 * jerk), ht: (pose.ht || 0) + r * (Z[1] * Math.sin(TAU * t / (P * 1.7) + 4 * h) + 7 * jerk) };
    if (st.pose === "z_crouch_over") out.lean = (pose.lean || 0) + r * 2.2 * Math.max(0, Math.sin(TAU * t / P + h * 3)); // tearing at what it is bent over
    if (Array.isArray(pose.arms)) out.arms = pose.arms.map((a, i) => (a && a.a != null ? { ...a, a: a.a + r * Z[2] * Math.sin(TAU * t / (P * 0.8) + 3 * h + i * 2.1), e: (a.e || 0) + r * (Z[2] * 0.6 * Math.sin(TAU * t / (P * 0.55) + 5 * h + i * 1.3) + 6 * jerk) } : a));
    return out;
  }
  function poseOf(name, arg) {
    if (!name) return POSE.stand();
    if (typeof name === "object") return typeof name.base === "string" || typeof name.legs === "string" || typeof name.arms === "string" ? mixPose(name, arg) : name;
    const f = POSE[name] || (name.indexOf("~") > 0 && M33S.variant(name) ? POSE[name] : null); if (!f) throw new Error("H2 stage: unknown pose " + name); // motion 33 (ungated): a written "<blow>~d8 / ~u6 / ~s2" variant is made on first use
    return f(arg);
  }
  // pose mixer (2026-10-21): { base?, legs: "kneel", arms: "reach_forward", lean?, ht?, bob?, sway?, view? } — the legs (and
  // body height) of one pose with the arms of another; numbers override. base defaults to the legs pose.
  function mixPose(m, arg) {
    const legsP = typeof m.legs === "string" ? poseOf(m.legs) : null, armsP = typeof m.arms === "string" ? poseOf(m.arms) : null;
    const out = { ...(m.base ? poseOf(m.base, m.aim ?? arg) : legsP || POSE.stand()) }; // H2-E024: { base: "bow_draw", aim } passes the aim
    if (legsP) { out.legs = legsP.legs; out.bob = legsP.bob || 0; }
    if (armsP) out.arms = armsP.arms;
    for (const k of ["lean", "ht", "bob", "sway", "hipX", "yaw"]) if (typeof m[k] === "number") out[k] = m[k]; // yaw: H2-E031 pass 2 (rig back-view aim)
    if (typeof m.aim === "number" && !out.bow) out.aim = out.aimRot ? m.aim + out.aimRot : m.aim; // a gun mix pose takes its own aim (H2-E036 A: + the pose's `aimRot` — mg_prone lies rotated 90°)
    if (m.view) out.view = m.view;
    return out;
  }
  // state at time t: walks the steps in order (each step changes what it names, the rest persists)
  // FIGHTS (2026-10-21): the shot being rendered, so one actor can read another (attach / grip / impact / trail)
  let CUR = null;
  const JOLTS_MAX = 12;
  function actorState(A, t, plate, depth) {
    depth = depth || 0;
    const sAt = (y, x, gid) => A.s || scaleAt(plate, y, x, gid) * (A.scale || 1);
    const st = { x: A.x, y: A.y, face: A.face || 1, pose: A.pose || (A.spec.kind === "zombie" ? "z_stand" : "stand"), poseT: -9, prevPose: null, expr: A.expr || null, look: A.look || null, prop: A.prop || null, hidden: !!A.hidden, cyc: null, trem: A.tremble || 0, sweat: A.sweat || 0, say: null, alpha: 1, hands: A.hands || null, sink: A.sink ?? null, head: A.head ?? null, blink: A.blink ?? true, chat: null, propRot: (A.prop && A.prop.rot) || 0, propAnim: null, ground: A.ground || null, mul: 1, mulAnim: null, blend: 0.25, grip: null, gripOff: null, att: null, strug: null, tip: null, jolts: [], snap: null, freeArm: A.freeArm ?? null };
    if (A.armFront != null) st.armFront = A.armFront; // H2-E037 pass C
    const mulAt = (an, tt) => lerp(an.from, an.to, EASE[an.ease || "inOut"](clamp((tt - an.t0) / Math.max(0.01, an.dur), 0, 1)));
    const rotAt = (an, tt) => lerp(an.from, an.to, EASE[an.ease || "inOut"](clamp((tt - an.t0) / Math.max(0.01, an.dur), 0, 1)));
    let moving = null;
    // where the actor is at time tt while the current move runs (an attach that interrupts a move takes off from there)
    const hereAt = (tt) => { if (moving && tt < moving.t0 + moving.dur) { const e = easeFn(moving.ease)(clamp((tt - moving.t0) / moving.dur, 0, 1)); return [lerp(moving.from[0], moving.to[0], e), lerp(moving.from[1], moving.to[1], e)]; } return moving ? moving.to : [st.x, st.y]; };
    // attach: { to, dx, dy, blend } — this actor's feet ride on another actor's feet (+ offset px): pushed bodies move together
    const attPos = (att, tt) => {
      const B = CUR && CUR.actors[att.to];
      if (!B || B === A || depth > 2) return att.from;
      const bs = actorState(B, tt, plate, depth + 1), u = M13() && !((att.blend ?? 0.15) > 0) ? 1 : smooth(seg(tt, att.t0, att.t0 + (att.blend ?? 0.15))); // M13: `blend: 0` = at once (seg 0/0 gave NaN on the attach frame: E035 sh_s3_038 "you" missing at t 0)
      return [lerp(att.from[0], bs.x + (att.dx || 0), u), lerp(att.from[1], bs.y + (att.dy || 0), u)];
    };
    const tipAt = (tp, tt) => (tp ? lerp(tp.from, tp.to, EASE[tp.ease || "in"](clamp((tt - tp.t0) / Math.max(0.01, tp.dur), 0, 1))) : 0);
    if (H2_E029CQB && (A.prop2 != null || A.arm0 || A.arm1 || A.lookBack != null)) H2_E029CQB.initState(st, A); // H2-E029 CQB kit
    for (const s of A.do || []) {
      if (s.t > t) break;
      const f0 = st.face, e0 = st.expr; // motion 3: when the facing / the expression last changed (turns, blinks, takes)
      if (st.haul) { // H2-E030 E haul: landed (a later pose blends from the crouch); a new haul / go / attach takes off from where it is
        const He = st.haul, te = He.t0 + (He.dur ?? 1.4);
        if (s.t >= te && !He.landed) { He.landed = true; st.pose = He.land || "crouch"; st.poseT = te; }
        if (s.haul || s.go || s.attach !== undefined) { const tmp = { ...st }; haulPos(A, tmp, Math.min(s.t, te), plate, depth); st.x = tmp.x; st.y = tmp.y; st.face = tmp.face; if (tmp.sBase) st.mul = tmp.sBase / sAt(st.y, st.x, st.ground); if (tmp.z != null) st.z = tmp.z; st.haul = null; }
      }
      // leaving an attachment (attach: null, a new attach or a go): the feet stay where the partner had carried them
      if (st.att && (s.go || s.attach !== undefined)) { const p = attPos(st.att, s.t); st.x = p[0]; st.y = p[1]; st.att = null; }
      if (s.attach) { if (moving) { const p = hereAt(s.t); st.x = p[0]; st.y = p[1]; moving = null; } st.att = { ...s.attach, t0: s.t, from: [st.x, st.y] }; }
      if (s.haul) { // H2-E030 E: hauled up by another's hand / collar (haulPos)
        const air = !!st.att || !!s.haul.air;
        if (st.att) { const p = attPos(st.att, s.t); st.x = p[0]; st.y = p[1]; st.att = null; }
        if (moving) { const p = hereAt(s.t); st.x = p[0]; st.y = p[1]; moving = null; }
        st.haul = { ...s.haul, air, t0: s.t, from0: [st.x, st.y], s0: sAt(st.y, st.x, st.ground) * (st.mulAnim ? mulAt(st.mulAnim, s.t) : st.mul) };
      }
      if (s.grip !== undefined) { if (s.grip) { st.grip = { ...s.grip, t0: s.t }; st.gripOff = null; } else { if (st.grip) st.gripOff = { g: st.grip, t0: s.t }; st.grip = null; } }
      if (s.struggle !== undefined) st.strug = s.struggle ? { ...s.struggle, t0: s.t } : null;
      if (s.tip !== undefined) { const from = tipAt(st.tip, s.t); st.tip = s.tip == null ? null : typeof s.tip === "number" ? { from: s.tip, to: s.tip, t0: s.t, dur: 0.01 } : { from, to: s.tip.to ?? 0, t0: s.t, dur: s.tip.dur ?? 0.5, ease: s.tip.ease, pivot: s.tip.pivot }; }
      if (s.jolt) { st.jolts.push({ ...(typeof s.jolt === "number" ? { lean: s.jolt } : s.jolt), t0: s.t }); if (st.jolts.length > JOLTS_MAX) st.jolts.shift(); }
      if (s.snap !== undefined) st.snap = s.snap ? { ...s.snap, t0: s.t } : null;
      if (s.z !== undefined) st.z = s.z; // draw depth from now on (a body going over a rail comes in front of it); null = feet y
      if (s.pose) { st.prevPose = st.pose; st.prevArg = st.poseArg; st.prevJ = null; st.pose = s.pose; st.poseArg = s.arg; st.poseT = s.t; st.cyc = null; st.blend = s.blend ?? 0.25; st.flow = s.flow ?? A.flow ?? true; }
      if (s.expr !== undefined) st.expr = s.expr;
      if (s.look !== undefined) st.look = s.look;
      if (s.face !== undefined) st.face = s.face;
      if (s.freeArm !== undefined) st.freeArm = s.freeArm;
      if (s.armFront !== undefined) st.armFront = s.armFront; // H2-E037 pass C: an arm over the head (0 | 1 | "both" | false; null = the pose decides)
      if (s.prop !== undefined) { st.prop = s.prop; st.propRot = (s.prop && typeof s.prop === "object" && s.prop.rot) || 0; st.propAnim = null; }
      if (H2_E029CQB && (s.prop2 !== undefined || s.arm0 !== undefined || s.arm1 !== undefined || s.lookBack !== undefined || s.fall_off || s.tumble)) { if ((s.fall_off || s.tumble) && moving) { const p = hereAt(s.t); st.x = p[0]; st.y = p[1]; moving = null; } H2_E029CQB.step(st, s); } // H2-E029 CQB kit: hand 0's prop, arm layers, the head turned back, bodies over rails / down stairs
      // propTo: { rot, dur, ease } turns the held prop over time (a crook swung at an ankle, a key turned in a lock)
      if (s.propTo) { const from = st.propAnim ? rotAt(st.propAnim, s.t) : st.propRot; st.propAnim = { from, to: s.propTo.rot ?? from, t0: s.t, dur: s.propTo.dur ?? 0.3, ease: s.propTo.ease }; st.propRot = st.propAnim.to; }
      if (s.hide) st.hidden = true;
      if (s.show) st.hidden = false;
      if (s.tremble !== undefined) st.trem = s.tremble;
      if (s.sweat !== undefined) st.sweat = s.sweat; // H2-E010: a sweat drop on the brow (0..1: heat, fear, a limp uphill)
      if (s.hands !== undefined) st.hands = s.hands;
      if (s.head !== undefined) st.head = s.head; // head tilt in degrees (− = look up, + = down)
      if (s.chat) st.chat = [s.t, s.t + s.chat]; // mouth moves for `chat` seconds (reported / unquoted talk, no lip sync)
      if (s.blink !== undefined) st.blink = s.blink; // false = the eyes never close (a stare)
      if (s.sink !== undefined) st.sink = s.sink && typeof s.sink === "object" && s.sink.to != null ? { ...s.sink, at: s.t + (s.sink.at || 0) } : s.sink;
      if (s.say) st.say = [s.t, s.t + s.say];
      // H2-E026 fixes: `fade: { to, dur, from? }` fades between any two alphas; `fadeIn: dur` = from 0 to 1 (and shows the actor)
      if (s.fade !== undefined) st.fade = s.fade && typeof s.fade === "object" ? [s.t, s.fade.dur ?? 0.5, s.fade.to ?? 0, s.fade.from ?? (st.fade ? st.alpha : 1)] : [s.t, s.fade];
      if (s.fadeIn !== undefined) { st.fade = [s.t, s.fadeIn, 1, 0]; st.hidden = false; }
      if (s.cycle) st.cyc = { ...s.cycle, t0: s.t };
      // slide: { d (rig units), dir?: ±1 on screen (default: the way it faces), dur? (0.35) } — moved without stepping (a hit's push)
      if (s.slide) (st.slides ||= []).push({ ...s.slide, t0: s.t });
      // COMBAT: down (hit → fall → lying still; a move in progress stops where it was) and on (carried across the shoulders)
      if (s.down !== undefined) { if (s.down && moving) { const p = hereAt(s.t); st.x = p[0]; st.y = p[1]; moving = null; } st.down = s.down ? { ...(typeof s.down === "string" ? { style: s.down } : s.down), t0: s.t } : null; }
      // rise: true | { dur? (1.1) } — a body knocked down (down … alive: true) gets back up where it lies: lying → sitting /
      // on all fours → crouched → whatever pose / move comes next (2026-10-31: body blows fell the dead, only head blows kill)
      if (s.rise) { st.rise = { t0: s.t, dur: (s.rise && s.rise.dur) || 1.1, style: (st.down && st.down.style) || "back" }; st.down = null; }
      if (s.on !== undefined) st.on = s.on ? { ...s.on, t0: s.t } : null;
      if (s.ground !== undefined) st.ground = s.ground; // switch to another ground line (climbed onto the deck, into the pit)
      // resize: { scale: k (× the plate size) | s: px per unit (an absolute size now), dur, ease } — a figure that grows /
      // shrinks over time (walking toward a hand-scaled camera, stepping out onto a balcony)
      if (s.resize) { const cm = st.mulAnim ? mulAt(st.mulAnim, s.t) : st.mul, base = sAt(st.y, st.x, st.ground); const to = s.resize.s != null ? s.resize.s / base : s.resize.scale ?? cm; st.mulAnim = { from: cm, to, t0: s.t, dur: s.resize.dur ?? 0.6, ease: s.resize.ease }; st.mul = to; }
      if (s.go) {
        const g = s.go, gait = g.gait || "walk";
        // motion 25: what the actor was drawn walking in just before this go (a running move it interrupts, or one that ended < 0.25 s ago)
        let prev25 = null;
        if (M25()) {
          if (moving && s.t < moving.t0 + moving.dur + 1e-6) { const v = mvView25(moving); if (v) prev25 = { view: v, gait: moving.gait, ph: moving.depth ? (moving.ph0 || 0) + (s.t - moving.t0) * (DEPTH_CAD[moving.gait] ?? 0.9) : Math.hypot(hereAt(s.t)[0] - moving.from[0], hereAt(s.t)[1] - moving.from[1]) / strideAt(moving.gait, (moving.sFrom + moving.sTo) / 2) }; }
          else if (st.prevPose === "__gait" && st.prevGait && st.poseT <= s.t && s.t - st.poseT < 0.25 && !st.prevGait.own) { const pg = st.prevGait, v = pg.depth || (DEPTH_CAD[pg.gait] ? "side" : null); if (v) prev25 = { view: v, gait: pg.gait, ph: pg.depth ? pg.dph ?? pg.ph : pg.ph }; }
        }
        // a push already taken moves the start, not the goal (owner 2026-10-31: a zombie knocked back, back on its feet, ran in
        // again and stopped a push-length short of the blow): fold the slides so far into the position and drop them
        if (st.slides && st.slides.length) {
          const sn = (st.sBase ?? sAt(st.y, st.x, st.ground)) * st.mul * (A.spec.height || 1);
          if (moving) { const p = hereAt(s.t); st.x = p[0]; st.y = p[1]; moving = null; }
          const x2F = st.x; // 2F hook: slides `along` a sloped ground line
          for (const sl of st.slides) { const u = clamp((s.t - sl.t0) / (sl.dur ?? 0.35), 0, 1); st.x += (sl.dir ?? st.face) * (sl.d ?? 10) * sn * (1 - (1 - u) * (1 - u)); }
          H2_E033F.along(A, st, x2F, plate);
          st.slides = [];
        }
        // a go that starts before the last one ends takes off from where the actor is now (H2-E017: 102 overlapping moves
        // jumped back to the old start for a few frames — "giật nhảy" at 01:47 / 11:00 / 11:21)
        const wasMoving = !!moving && s.t < moving.t0 + moving.dur;
        if (moving) { const p = hereAt(s.t); st.x = p[0]; st.y = p[1]; moving = null; }
        const from = [st.x, st.y], to = g.to;
        const dist = Math.hypot(to[0] - from[0], to[1] - from[1]);
        const dur = g.dur || Math.max(0.2, dist / (g.speed || SPEED[gait] || 95));
        const g0 = st.ground, g1 = g.ground !== undefined ? g.ground : st.ground;
        // a bird flying off (gait "fly") keeps its take-off size unless the go names a landing ground
        const sFrom = sAt(from[1], from[0], g0), sTo = gait === "fly" && g.ground === undefined ? sFrom : sAt(to[1], to[0], g1);
        const arc = g.arc ?? (gait === "jump" ? 45 * (sFrom + sTo) / 2 : 0);
        // motion 3: a ground walk / run starts and stops over its first / last steps (not at full speed in one frame); a go that
        // continues another move (interrupts it, or a go / attach follows within 0.06 s of its end) keeps its speed at that end
        const depthV = depthView(A, g, gait, from, to, s.t, dur);
        // motion 25: a go that reverses along the depth brakes into the turn and starts again (ease in), and eases out into a next go
        // that reverses it; a turn from the previous walk's view into this one's
        const nv25 = prev25 && !g.cycle && !g.pose && DEPTH_CAD[gait] ? depthV || "side" : null, rev25 = !!(nv25 && depthV && OPP25[prev25.view] === depthV);
        const revNext25 = M25() && depthV && !g.cycle && !g.pose ? A.do.some((q) => { if (q === s || !q.go || !(q.t > s.t + dur - 0.3 && q.t <= s.t + dur + 0.06)) return false; const qg = q.go.gait || "walk", qd = q.go.dur || Math.max(0.2, Math.hypot(q.go.to[0] - to[0], q.go.to[1] - to[1]) / (q.go.speed || SPEED[qg] || 95)); return depthView(A, q.go, qg, to, q.go.to, q.t, qd) === OPP25[depthV]; }) : false;
        const ramp = !g.ease && !g.cycle && !g.pose && M3() && RAMP_GAITS[gait] && !fightNear(A, s.t, s.t + dur + 0.6) ? rampEase(dur, RAMP_GAITS[gait], rev25 || (!wasMoving && !A.do.some((q) => q !== s && q.go && q.t < s.t && q.t + (q.go.dur || 0) > s.t - 0.06)), revNext25 || !A.do.some((q) => q !== s && (q.go || q.attach) && q.t > s.t && q.t <= s.t + dur + 0.06)) : null;
        const fromStill = !wasMoving && !A.do.some((q) => q !== s && q.go && q.t < s.t && q.t + (q.go.dur || 0) > s.t - 0.06);
        moving = { depth: depthV, fromStill, startPose: st.pose, startArg: st.poseArg, t0: s.t, dur, from, to, gait, arc, ease: ramp || g.ease || (gait === "jump" ? "inOut" : "none"), pose: g.pose, cycle: g.cycle, rate: g.rate, cx: g.cx, dist, sFrom, sTo };
        if (nv25) {
          if (depthV && prev25.view === depthV && prev25.ph != null) moving.ph0 = prev25.ph; // the same depth view: the stride goes on
          else if (prev25.view !== nv25) moving.turn25 = { from: prev25.view, gait: prev25.gait, ph: prev25.ph || 0, dur: rev25 ? TURN25[gait] ?? 0.45 : 0.22, rev: rev25 };
        }
        st.ground = g1;
        if (g.face === undefined && Math.abs(to[0] - from[0]) > 2 && !g._k44) st.face = to[0] > from[0] ? 1 : -1; // motion 44: a marked short step keeps the facing (99o_motion44_steps.js)
        else if (g.face !== undefined) st.face = g.face;
        // finished — unless a later go / attach / down cuts in before the end (then that step takes off from mid-move)
        const cut = A.do.some((q) => q !== s && q.t > s.t && q.t < s.t + dur && q.t <= t && (q.go || q.attach || q.down));
        const moving0 = moving;
        if (t >= s.t + dur && !cut) { st.x = to[0]; st.y = to[1]; st.lastGait = gait; moving = null; st.poseT = s.t + dur; st.prevPose = "__gait"; st.prevGait = { depth: depthV, gait, dist, ph: dist / strideAt(gait, (sFrom + sTo) / 2) }; if (M25()) { st.prevGait.own = !!(g.cycle || g.pose); if (depthV) st.prevGait.dph = (moving0 && moving0.ph0 || 0) + dur * (DEPTH_CAD[gait] ?? 0.9); }
          // a jump lands in a short crouch, then blends into whatever pose comes next
          if (gait === "jump" && g.land !== false) { st.landUntil = s.t + dur + 0.22; st.prevPose = "land"; st.poseT = st.landUntil; }
          // H2-E014 rev 5 (owner 2026-10-28: a patient wheeled on a trolley stood up for 3–4 frames on arrival): a move made in a held
          // pose (go.pose — lying on a trolley, carried) ends in that pose, not blending from the walk cycle
          if (g.pose && !g.cycle) st.prevPose = g.pose; }
      }
      if (st.face !== f0) { st.faceT = s.t; st.prevFace = f0; }
      if (st.expr !== e0) { st.exprT = s.t; st.prevExpr = e0; }
    }
    if (moving) {
      const u = clamp((t - moving.t0) / moving.dur, 0, 1), e = easeFn(moving.ease)(u);
      st.x = lerp(moving.from[0], moving.to[0], e); st.y = lerp(moving.from[1], moving.to[1], e) - (moving.arc ? Math.sin(u * Math.PI) * moving.arc : 0);
      st.sBase = lerp(moving.sFrom, moving.sTo, e);
      st.moving = moving; st.moveDist = moving.dist * e; st.movePh = st.moveDist / strideAt(moving.gait, (moving.sFrom + st.sBase) / 2);
    }
    if (st.att && !moving) { const p = attPos(st.att, t); st.x = p[0]; st.y = p[1]; }
    if (st.haul) haulPos(A, st, t, plate, depth); // H2-E030 E: hauled up (position, size, joints)
    // struggle: { dur, amp (px), rate (Hz), lean? (deg), dir?: [dx, dy], phase? } — a locked pair swaying back and forth (an
    // attached partner rides along); irregular but deterministic, eased in and out over 0.2 s
    if (st.strug) {
      const G = st.strug, tau = t - G.t0, dur = G.dur ?? 2, r = G.rate ?? 1.6, ph = G.phase || 0;
      const env = tau < 0 || tau > dur ? 0 : smooth(seg(tau, 0, 0.2)) * (1 - smooth(seg(tau, dur - 0.2, dur)));
      const sig = (0.65 * Math.sin(6.283 * r * tau + ph) + 0.35 * Math.sin(6.283 * r * 1.63 * tau + ph + 1.1)) * env;
      const dir = G.dir || [1, 0], dl = Math.hypot(dir[0], dir[1]) || 1;
      st.x += (G.amp ?? 14) * sig * dir[0] / dl; st.y += (G.amp ?? 14) * sig * dir[1] / dl;
      st.strugLean = (G.lean || 0) * sig;
    }
    st.tipNow = tipAt(st.tip, t); st.tipPivot = st.tip && st.tip.pivot;
    if (st.fade && st.fade.length > 2) st.alpha = lerp(st.fade[3], st.fade[2], smooth(clamp((t - st.fade[0]) / Math.max(0.01, st.fade[1]), 0, 1)));
    else if (st.fade) st.alpha = t < st.fade[0] ? 1 : clamp(1 - (t - st.fade[0]) / Math.max(0.01, Math.abs(st.fade[1])), 0, 1);
    if (st.on && CUR && depth < 2) { // COMBAT: draped across a carrier's shoulders — the rider's hip rides on the carrier's shoulder line
      const B = CUR.actors[st.on.actor];
      if (B && B !== A) {
        const bs = actorState(B, t, plate, depth + 1), bJ = actorJoints(B, bs, t, depth + 1), bhs = bs.sNow * (B.spec.height || 1), q = bodyPt(bJ, st.on.at || "shoulders");
        st.sBase = bs.sNow; const hs = bs.sNow * (A.spec.height || 1);
        st.x = bs.x + bs.face * q[0] * bhs + (st.on.dx || 0); st.y = bs.y + q[1] * bhs + 46 * hs + (st.on.dy || 0) - 2 * hs; st.z = (bs.z ?? bs.y) + 0.5; st.moving = null;
      }
    }
    st.propRotNow = (st.propAnim ? rotAt(st.propAnim, t) : st.propRot) + (A.pours ? pourTilt(A, t, st.prop) : 0);
    // size now: the plate size at the feet (or the blended take-off → landing size while moving) × the resize multiplier
    st.sNow = (st.sBase ?? sAt(st.y, st.x, st.ground)) * (st.mulAnim ? mulAt(st.mulAnim, t) : st.mul);
    const x2F = st.x; // 2F hook: slides `along` a sloped ground line
    for (const sl of st.slides || []) { const u = clamp((t - sl.t0) / (sl.dur ?? 0.35), 0, 1); st.x += (sl.dir ?? st.face) * (sl.d ?? 10) * st.sNow * (A.spec.height || 1) * (1 - (1 - u) * (1 - u)); }
    H2_E033F.along(A, st, x2F, plate);
    if (H2_E029CQB && st.cqMove) H2_E029CQB.move(A, st, t, plate); // H2-E029 CQB kit: fall_off / tumble carry the body
    if (A._em === undefined) A._em = (A.do || []).find((q) => q.emerge) || null;
    if (A._em) { // ground-fight kit: coming up through the floor (the lip = the actor's stage spot)
      const E = A._em.emerge === true ? {} : A._em.emerge, p = (t - A._em.t) / (E.dur ?? 1.8);
      const killed = st.down && st.down.t0 >= A._em.t && st.down.t0 <= t;
      // H2-E028 (2026-11-08) `below: y` (stage px): a CUTAWAY — the floor under the hole is in view (a dollhouse section), so the
      // dead one stands on it (no clip: the plate's slab occluder hides the floor's thickness), reaching up through the hole until
      // the climb lifts it; killed half out it drops back onto that floor
      const h0 = A.spec.height || 1, dMax = E.below != null ? Math.max(0, (E.below - A.y) / (100 * h0 * h0 * st.sNow)) : null, cap = (d) => (dMax != null ? Math.min(d, dMax) : d);
      const sk = (d) => (dMax != null ? null : { depth: d, edge: E.edge || "straight" });
      // M13: the climb stops on the KILLING HIT (a round / blow, not the later fall): frozen there, it drops back from that depth at once
      // (killed before 80 %), else it falls from where it knelt on the lip — never climbing on or popping up to its full height first
      if (M13() && A._emH === undefined) { const dE = E.dur ?? 1.8, q = (A.do || []).find((r) => r.hit && r.t >= A._em.t && r.t < A._em.t + dE && r.hit.weight === "kill" && r.hit.down !== false && r.hit.getup == null); A._emH = q ? q.t : null; }
      const tH = M13() ? A._emH : null;
      if (tH != null && t >= tH) {
        const pH = clamp((tH - A._em.t) / (E.dur ?? 1.8), 0, 1), d0 = cap(emergeDepth(pH)), h = h0;
        const d = pH < 0.8 ? cap(d0 + (1.2 - d0) * smooth(clamp((t - tH - 0.05) / 0.5, 0, 1))) : d0;
        st.sink = sk(d); st.y += d * 100 * h * h * st.sNow;
        if (!st.down) { st.emP = pH; st.emD = d0; st.emTo = E.to; }
      } else
      if (killed && (st.down.t0 - A._em.t) / (E.dur ?? 1.8) < 0.8) { // killed half out: it drops back down the hole
        const d0 = cap(emergeDepth((st.down.t0 - A._em.t) / (E.dur ?? 1.8))), d = cap(d0 + (1.2 - d0) * smooth(clamp((t - st.down.t0 - 0.12) / 0.5, 0, 1))), h = h0;
        st.sink = sk(d); st.y += d * 100 * h * h * st.sNow;
      } else if (p < 1 && !killed) {
        const d = cap(emergeDepth(p)), h = h0;
        st.sink = sk(d); st.y += d * 100 * h * h * st.sNow;
        if (p >= 0) { st.emP = p; st.emD = d; st.emTo = E.to; } // (before the step: `below` = standing on the floor below, reaching up)
      }
    }
    if (A._woG) wallOutState(A, st, t); // wall kit: out of a hole in the wall / a vent
    return st;
  }
  // How a held prop is carried (H2-E002, owner 2026-10-18: a tray must stay level, a bucket must hang straight).
  // Opt-in per episode: cast.json → "carry": true (or { "<prop>": { …override } }). upright = the prop keeps screen-up
  // instead of turning with the forearm; arm = IK target for the holding hand (figure units, feet at 0, facing right);
  // both = the other hand joins it (a case held in front).
  const CARRY = {
    tray: { upright: true, arm: [15, -75] },
    plates: { upright: true, arm: [17, -60] },
    napkin_bottle: { upright: true, arm: [17, -60] }, napkin_jar: { upright: true, arm: [17, -60] }, stew_bowl: { upright: true, arm: [17, -62] },
    jar: { upright: true }, syrup: { upright: true }, syrup_jar: { upright: true }, teapot: { upright: true },
    bottle_case: { upright: true, arm: [16, -54], both: true },
    wine_glass: { upright: true },
    bottle: { upright: true }, ticket: { upright: true }, padlock: { upright: true }, radio: { upright: true },
    bucket: { upright: true }, bucket_full: { upright: true }, pot: { upright: true }, jerrycan: { upright: true }, fuel_can: { upright: true },
    hay_bale: { upright: true, arm: [16, -50], both: true }, food_tray: { upright: true, arm: [16, -58], both: true }, blanket: { upright: true, arm: [15, -52], both: true },
    chain: { upright: true }, key_ring: { upright: true },
    crook: { upright: true, arm: [11, -46] }, hazel_stick: { upright: true, arm: [11, -46] }, sack: { upright: true }, bin: { upright: true },
    shopping_bag: { upright: true }, cool_bag: { upright: true }, paint_tin: { upright: true }, satchel: { upright: true },
    // H2-E005 (construction worker): the disc cutter in both hands at hip height (arm2 = the other hand on its front bar);
    // hanging things straight down; the pry bar and the hand tools follow the forearm (no entry)
    disc_cutter: { upright: true, arm: [13, -50], arm2: [23.5, -61] },
    shoes_pair: { upright: true }, throw_bag: { upright: true }, lunch_box: { upright: true },
    // H2-E006 (ship captain): poles and the cello stand on the floor beside you (endpin / foot / grip reach the ground), the crutch
    // pad sits under the arm; the case and the ring hang straight; fire_axe, spanner, baton and cello_bow follow the forearm
    cello: { upright: true, arm: [11, -46] }, gaff_hook: { upright: true, arm: [11, -46] }, oar: { upright: true, arm: [11, -46] },
    crutch: { upright: true, arm: [7, -45] }, cello_case: { upright: true }, lifebuoy: { upright: true }, champagne: { upright: true },
    compass: { upright: true }, music_stand: { upright: true }, grand_piano: { upright: true },
    // H2-E008 (graphic designer): the candle, the jug and the cards stay screen-up; the helmet hangs by its brim
    candle: { upright: true }, jug: { upright: true }, hard_hat_lamp: { upright: true },
    // H2-E007 (paramedic): flowers, bags, cloth, the fluid bag stay screen-up; the crate in both hands; the mic stand follows the forearm
    roses: { upright: true }, kit_bag: { upright: true }, tablecloth: { upright: true }, oil_bottle: { upright: true }, iv_bag: { upright: true },
    crate: { upright: true, arm: [16, -54], both: true }, stretcher: { upright: true }, carry_chair: { upright: true },
    // H2-E009 (pilot): the cane stands on the floor, the bottle hangs, the box and cushion in both hands; guitar, golf club, orange megaphone follow the forearm
    walking_stick: { upright: true, arm: [9, -45] }, watch: { upright: true }, whisky: { upright: true }, box_tins: { upright: true, arm: [16, -54], both: true }, cushion: { upright: true, arm: [16, -54], both: true },
    card_water: { upright: true }, card_danger: { upright: true }, card_quiet: { upright: true }, card_come: { upright: true }, card_no: { upright: true },
    // H2-E010 (singer): the pass and the gloves stay screen-up, the laptop is carried flat in both hands; the gold mic, the rake,
    // the cable and the marker follow the forearm
    pass_card: { upright: true }, gloves: { upright: true }, honey_jar: { upright: true }, laptop: { upright: true, arm: [16, -52], both: true },
    // H2-E012 (police officer, prison): the shield is held up in front of the body, the cue stands on the floor like a staff,
    // the bags / lantern / packets hang or are held up; the spray, drip stand, spade and bat follow the forearm
    riot_shield: { upright: true, arm: [12, -56] }, snooker_cue: { upright: true, arm: [11, -46] },
    book_bag: { upright: true }, book_bag_held: { upright: true, arm: [16, -54], both: true }, noodle_stack: { upright: true, arm: [16, -54], both: true },
    lantern: { upright: true }, biscuits: { upright: true }, bowl: { upright: true },
    // H2-E016 (lawyer): the briefcase hangs by its handle, clipboard / ledger / bike lock are held up; the gavel follows the forearm
    briefcase: { upright: true }, clipboard: { upright: true }, bike_lock: { upright: true }, ledger: { upright: true },
    // H2-E017 (streamer): the phone gimbal is held up by its handle, the paper moth held up
    gimbal: { upright: true }, paper_moth: { upright: true }, iron: { upright: true }, selfie_stick: { upright: true }, light_sign: { upright: true },
    // H2-E013 (bus driver, school): the big round mirror and the cloth bundle are carried at the side, the hand on the top rim; the
    // inside mirror is held up above the head in both hands; the bread crate in both hands; the bench in both hands pointing
    // forward (`poses`: with pose shove / push the arms lock out and the bench rams ahead); the rest hang or are held up.
    // first_aid_box and mop follow the forearm (no entry).
    bus_mirror: { upright: true, arm: [6, -50] }, mirror_bundle: { upright: true, arm: [6, -50] },
    bus_mirror_small: { upright: true, arm: [16, -92], arm2: [10, -91] }, bread_crate: { upright: true, arm: [16, -54], both: true },
    bench: { upright: true, arm: [20, -58], arm2: [9, -56], poses: { shove: { arm: [31, -60], arm2: [21, -58] }, push: { arm: [30, -62], arm2: [20, -60] } } },
    stopwatch: { upright: true }, clicker: { upright: true }, steel_bottle: { upright: true }, padlock_bunch: { upright: true }, oat_bag: { upright: true },
    // H2-E023 (karate sensei, 2026-10-31): the car battery in both hands at the hips, the bike lamp held up; the staff places itself
    // (PROPS.staff: upright when carried, along the forearm in the staff_* poses) and the wine bottle follows the forearm (no entry)
    car_battery: { upright: true, arm: [15, -50], both: true }, bike_lamp: { upright: true },
    // H2-E018 v05 (teacher): the clear safety screen is held up in front of the chest (lab_point follows the forearm, no entry)
    safety_screen: { upright: true, arm: [12, -54] },
    // H2-E034 engine pass A: the swaddled baby cradled at the chest in both arms
    baby: { upright: true, arm: [12, -58], arm2: [3, -56] },
  };
  // POURS (H2-E014 rev 3, owner 2026-10-26: "the jug never tips but water comes out; the stream misses"): per container the
  // spout point in its own drawing units (origin = the hand; upright props drawn screen-up) and the default pour tilt (deg,
  // + = tips forward); per receiver the mouth point (origin = the prop object's x, y) and half its width
  const POUR = { jug: { spout: [9.4, -2.8], tilt: 72 }, teapot: { spout: [11.9, -4.3], tilt: 50 }, bottle_water: { spout: [0, -11.6], tilt: 118 },
    steel_bottle: { spout: [0, -11.6], tilt: 118 }, mug: { spout: [2.8, -6], tilt: 96 },
    jerrycan: { spout: [4.6, 0.4], tilt: 84 }, fuel_can: { spout: [4.2, -2.2], tilt: 88 } }; // debt pass 3: the cans pour too (tipped, the stream from the spout corner)
  const MOUTH = { mug: [0, -6, 2.4], bottle_water: [0, -10.6, 0.9], steel_bottle: [0, -10.6, 0.9] };
  // the extra tilt of an actor's held prop from the pours it makes: up over `rise` from `at`, back down from `until`
  function pourTilt(A, t, prop) {
    let v = 0;
    for (const o of A.pours || []) {
      const type = prop && typeof prop === "object" ? prop.type : prop, rise = o.rise ?? 0.55;
      const tilt = o.tilt ?? (POUR[o.prop || type] || {}).tilt ?? 70, a = o.at || 0, b = o.until ?? a + 2;
      v += tilt * smooth(seg(t, a, a + rise)) * (1 - smooth(seg(t, b, b + rise)));
    }
    return v;
  }
  // motion 25 fix (2026-11-21, H2-E038 re-staging at stage.motion 26: "the fork drawn low / off to the side while the hit flashes at the
  // head", reach-check 37–81 units short): a WEAPON the actor fights with in this shot never takes a carry rule — a strike / combo /
  // fend / pin / trip / takedown / clinch step anywhere in the shot (stuck rides on a strike), or the prop's own `fight: true`. Weapon = a
  // fight-matrix weapon (pitchfork, staff, bars, halligan, axe, bat, hedge_slasher, sword …) or one of the long carried tools below.
  // Only at motion ≥ 25 (older levels keep the cast `carry` behaviour exactly). The same as writing `carry: false` on that prop.
  const FIGHT25_TOOLS = new Set(["fork_hay", "crook", "hazel_stick", "gaff_hook", "oar", "snooker_cue", "walking_stick"]);
  const fights25 = (A) => {
    if (!A) return false;
    if (A._f25 === undefined) Object.defineProperty(A, "_f25", { value: (A.do || []).some((q) => q && (q.strike || q.combo || q.fend || q.pin || q.trip || q.takedown || q.clinch)), writable: true, configurable: true, enumerable: false });
    return A._f25;
  };
  function fightWeapon25(prop, A) {
    if (!prop || !M25()) return false;
    const type = typeof prop === "string" ? prop : prop.type, M = H.MATRIX;
    if (typeof prop === "object" && prop.fight === true) return true;
    if (!((M && M.WEAPON && M.WEAPON[type]) || FIGHT25_TOOLS.has(type))) return false;
    return fights25(A);
  }
  function carryRule(prop, A) {
    const cast = data().cast;
    if (!prop || !cast || (!cast.carry && !M25())) return null; // motion 25: the carry rules are on by default
    // H2-E013: a prop held another way opts out (prop `carry: false`; the bus mirror held up by its stalk, `grip: "stalk"`)
    if (typeof prop === "object" && (prop.carry === false || prop.grip === "stalk")) return null;
    if (A && fightWeapon25(prop, A)) return null; // motion 25 fix: the weapon he fights with keeps its fighting grip
    const type = typeof prop === "string" ? prop : prop.type, r = CARRY[type];
    const over = typeof cast.carry === "object" ? cast.carry[type] : null;
    return r || over ? { ...(r || {}), ...(over || {}) } : null;
  }
  // H2-E018 (owner 2026-11-08, "the rod cuts across his face"): a long rod held along the forearm (lab_point, 56.5 units past the
  // fist, its butt 9 behind it) never passes over its holder's head. A held pose whose forearm would put it there — guard's
  // upright fists, a hand at the ear / over the eyes, a ladder climb — holds that arm in the point guard instead (bar_ready's arm:
  // the fist at the chest, the rod forward and up at a head in front). Blow poses (`reachTip`) keep their own arcs; a body
  // lying / tipped (`rot`) or a floor blow is left alone. Only rod holders change (no other prop, no other episode).
  const ROD_LEN = { lab_point: 56.5 };
  function rodArms(pose, st) {
    if (!pose || pose.reachTip != null || pose.rot || pose.ground || pose.sw || pose.cqb) return pose;
    const ty = (p) => p && (typeof p === "string" ? p : p.type), hands = [];
    if (ROD_LEN[ty(st.prop)]) hands.push([typeof st.prop === "object" && st.prop.hand != null ? st.prop.hand : 1, ROD_LEN[ty(st.prop)]]);
    if (ROD_LEN[ty(st.prop2)]) hands.push([0, ROD_LEN[ty(st.prop2)]]);
    if (!hands.length) return pose;
    const J = joints(pose), hc = J.head.c;
    let arms = null;
    for (const [h, len] of hands) {
      const p = J.hand[h], e = J.elbow[h], l = Math.hypot(p[0] - e[0], p[1] - e[1]) || 1, d = [(p[0] - e[0]) / l, (p[1] - e[1]) / l];
      const a = [p[0] - d[0] * 9, p[1] - d[1] * 9], b = [p[0] + d[0] * len, p[1] + d[1] * len], vx = b[0] - a[0], vy = b[1] - a[1];
      const u = clamp(((hc[0] - a[0]) * vx + (hc[1] - a[1]) * vy) / (vx * vx + vy * vy || 1e-9), 0, 1);
      if (Math.hypot(hc[0] - a[0] - u * vx, hc[1] - a[1] - u * vy) > 13) continue; // head r 10 + 3 clear
      arms = arms || (pose.arms || [{ a: 8, e: 8 }, { a: -6, e: 10 }]).slice();
      arms[h] = { a: 30, e: 90 };
    }
    return arms ? { ...pose, arms } : pose;
  }
  function carryArms(pose, st, A) {
    pose = rodArms(gunArms(pose, st), st);
    if (H2_E029CQB && st.prop2 && (pose.aim != null || pose.gunHold)) pose = { ...pose, grip2: false }; // H2-E029 CQB kit: hand 0 holds its own prop — a gun pose plays one-handed
    const r = carryRule(st.prop, A);
    const dv25 = !!(pose.view && pose.view !== "side" && M25() && !st.hands && Array.isArray(pose.arms));
    if (dv25 && (!r || !r.arm) && st.prop && heavy25(st.prop)) { // motion 25: a heavy thing hanging from one hand, seen front / back — the arm hangs straight, the other goes out, the body leans away
      const hand = typeof st.prop === "object" && st.prop.hand != null ? st.prop.hand : 1, arms = pose.arms.slice();
      arms[hand] = { fk3: [2, 11, 4] }; if (!st.prop2) arms[1 - hand] = { fk3: [6, 27, 22] };
      return Object.assign({}, pose, { arms, sway: (pose.sway || 0) + (hand ? -3.2 : 3.2) });
    }
    if (!r || !r.arm || st.hands) return pose;
    if (pose.ground || (typeof st.pose === "string" && /^staff_ground/.test(st.pose))) return pose; // ground-fight kit: a carried thing used as the weapon (pitchfork) follows the blow
    const hand = typeof st.prop === "object" && st.prop.hand != null ? st.prop.hand : 1;
    const arms = (pose.arms || [{ a: 8, e: 8 }, { a: -6, e: 10 }]).slice();
    // H2-E013: `poses: { <pose name>: { arm, arm2? } }` = other hand targets while that pose is held (the bench rammed with shove)
    const pr = r.poses && typeof st.pose === "string" && !st.moving ? r.poses[st.pose] : null, arm = (pr && pr.arm) || r.arm, arm2 = pr ? pr.arm2 : r.arm2;
    arms[hand] = { ik: arm, elbow: "down" };
    if (arm2) arms[1 - hand] = { ik: arm2, elbow: "down" };
    else if (r.both) arms[1 - hand] = { ik: [arm[0] - 3, arm[1] + 1], elbow: "down" };
    if (dv25) { // motion 25: the side-view hold (forward, height) seen front / back = a hand in front of the body at that height, near the middle
      const two = !!(arm2 || r.both), T3 = (q, i) => ({ ik3: [(i ? 1 : -1) * (two ? 4 : 6), q[1], Math.max(4, q[0])] });
      arms[hand] = T3(arm, hand); if (arm2) arms[1 - hand] = T3(arm2, 1 - hand); else if (r.both) arms[1 - hand] = T3([arm[0] - 1, arm[1] + 1], 1 - hand);
    }
    return Object.assign({}, pose, { arms });
  }
  // a named point on a figure (its own units, facing right): chest, shoulders, neck, head, face, hip, back, knee, knee2,
  // ankle / heel / foot (the near foot), foot2, hand0, hand1 — or [x, y] units
  function bodyPt(J, at) {
    if (Array.isArray(at)) return at;
    const L3 = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
    switch (at) {
      case "shoulders": case "shoulder": return [J.sh[0] + 1.5, J.sh[1] + 1];
      case "neck": return J.neck;
      case "head": return J.head.c;
      case "face": return [J.head.c[0] + 8, J.head.c[1] + 1];
      case "hip": case "waist": return J.hip;
      case "back": { const p = L3(J.sh, J.hip, 0.3); return [p[0] - 3, p[1]]; }
      case "knee": return J.knee[0];
      case "knee2": return J.knee[1];
      case "ankle": case "heel": case "foot": return J.foot[0];
      case "foot2": return J.foot[1];
      case "hand0": return J.hand[0];
      case "hand1": case "hand": return J.hand[1];
      case "braid": return J.braidTip || [J.head.c[0] - 9, J.head.c[1] + 34]; // H2-E022 long_braid's tip (a zombie catches it)
      default: { const p = L3(J.sh, J.hip, 0.28); return [p[0] + 2.5, p[1]]; } // chest
    }
  }
  // the extra motion of a fight laid over any pose: tip (whole-body rotation about the feet), jolts (hit recoils), snap (teeth
  // snapping: sharp forward jerks of the head and body), the struggle's lean
  function fightMods(pose, st, t) {
    let lean = st.strugLean || 0, ht = 0, bob = 0;
    for (const j of st.jolts || []) {
      // `in` = the rise (s): 0.05 by default; a strike's hit snaps in on the contact frame (in ≈ 0.01, no ease)
      const tau = t - j.t0, d = j.dur ?? 0.4, ri = j.in ?? 0.05; if (tau < 0 || tau > d) continue;
      const k = tau < ri ? smooth(tau / ri) : Math.exp(-3.2 * (tau - ri) / Math.max(0.05, d - ri)) * (1 - smooth(seg(tau, d * 0.8, d)));
      lean += (j.lean ?? -14) * k; ht += (j.ht ?? 0) * k; bob += (j.bob ?? 0) * k;
    }
    if (st.snap) {
      const S = st.snap, tau = t - S.t0;
      if (tau >= 0 && tau <= (S.dur ?? 1.5)) { const v = Math.pow(Math.max(0, Math.sin(6.283 * (S.rate ?? 3) * tau)), 6), a = S.amp ?? 9; lean += a * v; ht += a * 0.8 * v; }
    }
    if (!lean && !ht && !bob && !st.tipNow) return pose;
    const out = { ...pose, lean: (pose.lean || 0) + lean, ht: (pose.ht || 0) + ht, bob: (pose.bob || 0) + bob };
    if (st.tipNow) { out.rot = (pose.rot || 0) + st.tipNow; out.pivot = pose.pivot || st.tipPivot || [0, 0]; }
    return out;
  }
  // grip: { actor, at: "chest"|"shoulders"|…|[x,y], hand: "both"|0|1, dx?, dy? (units), spread? (units between the two
  // hands), elbow?, blend? } — the hands land on another actor's body and stay there as both move (IK onto that point)
  function gripTargets(A, st, G, t) {
    // H2-E014: grip: { obj: "<object id>", hand? (default 1) } — the hand(s) follow a point the object exposes (`gripPt`: the
    // hand siren's crank knob), so the arm turns the crank
    if (G.obj) {
      const ob = CUR && CUR.objs.find((x) => x.o.id === G.obj), fn = ob && OBJ[ob.o.type].gripPt;
      if (!fn) return null;
      // a rider (apc hatch) has no plate scale of its own: use the seat scale (rideS)
      const p = fn(ob.o, t, CUR), hs = (st.rideS || st.sNow || 1) * (A.spec.height || 1), u = [(p[0] - st.x) / (st.face * hs) + (G.dx || 0), (p[1] - st.y) / hs + (G.dy || 0)];
      const h = G.hand ?? 1;
      if (h === "both") return [[u[0] - 1.2, u[1] + 1], u];
      return h === 0 ? [u, null] : [null, u];
    }
    const B = CUR && CUR.actors[G.actor];
    if (!B || B === A || !B.spec || B.spec.kind === "animal") return null;
    const bs = actorState(B, t, CUR.plate, 1);
    if (B.ride && B.cur && Number.isFinite(B.cur.x)) { bs.x = B.cur.x; bs.y = B.cur.y; bs.face = B.cur.face; if (B.cur.rideS) bs.sNow = B.cur.rideS; } // H2-E022: a rider's place is its seat (set in renderShot)
    if (!Number.isFinite(bs.x) || !Number.isFinite(bs.y)) return null;
    const bJ = actorJoints(B, bs, t, 1), bhs = bs.sNow * (B.spec.height || 1);
    const q = bodyPt(bJ, G.at || "chest"), px = bs.x + bs.face * q[0] * bhs, py = bs.y + q[1] * bhs;
    const hs = (st.rideS || st.sNow || 1) * (A.spec.height || 1), u = [(px - st.x) / (st.face * hs) + (G.dx || 0), (py - st.y) / hs + (G.dy || 0)];
    const sp = G.spread ?? 4, h = G.hand ?? "both";
    if (h === "both") return [[u[0] - 0.6, u[1] + sp / 2], [u[0], u[1] - sp / 2]];
    return h === 0 ? [u, null] : [null, u];
  }
  // ---- M15 (H2-E037 engine pass C; guide/everyday-acting.md "Motion 15: cycles on a seated / kneeling body"): a CYCLE (nod, pant,
  // scrub, shake_head, sob, beckon, fidget …) drawn standing used to stand a seated / kneeling / crouched figure up for its length.
  // When the held pose is low (its hips ≥ 10 units down: sit_chair, sit_floor, kneel, crouch …) and the cycle's own pose is not
  // (a standing cycle), the cycle moves only the upper body: legs, hip drop and hip x stay the held pose's; the cycle's head (ht /
  // yaw), arms and the SWING of its lean ride on the held lean (its forward lean capped at +25); arms given as reach points (ik)
  // move with the lowered shoulder; `pant` puts the hands on the held pose's knees. Cycle field `legs: "base"` = on at any motion
  // level, `legs: false` = off (the old stand-up) at motion 15.
  const SEAT_ARMS15 = { pant: "knees" };
  function seatCycle15(A, st, c, pose, ph) {
    let base; try { base = poseOf(st.pose, st.poseArg); } catch (e) { return pose; }
    if (CUR && CUR.m54 && base && base.view && base.view !== "side" && !pose.view && !pose.rot) pose = { ...pose, view: base.view }; // motion 54: a cycle (nod …) keeps a front / back held view
    if (!base || base.rot || base.squashY || pose.rot || (pose.view || "side") !== (base.view || "side")) return pose;
    if (c.legs !== "base" && !((base.bob || 0) >= 10 && (pose.bob || 0) < 10)) return pose;
    let ref; try { ref = CYCLE[c.name](0, c); } catch (e) { ref = pose; }
    const L0 = ref.lean || 0, lean = (base.lean || 0) + Math.min(Math.max(L0 - 2, 0), 25) + ((pose.lean || 0) - L0);
    const out = { ...pose, legs: base.legs, bob: base.bob || 0, lean };
    if (base.hipX != null) out.hipX = base.hipX; else delete out.hipX;
    const Jc = joints(pose), Jn = joints({ ...out, arms: undefined }), dx = Jn.sh[0] - Jc.sh[0], dy = Jn.sh[1] - Jc.sh[1];
    if (SEAT_ARMS15[c.name] === "knees") out.arms = [0, 1].map((i) => ({ ik: [Jn.knee[i][0] + (i ? 3 : 1), Jn.knee[i][1] - (i ? 3 : 2)], elbow: "down" }));
    else if (Array.isArray(pose.arms)) out.arms = pose.arms.map((a) => (a && a.ik ? { ...a, ik: [a.ik[0] + dx, a.ik[1] + dy] } : a));
    return out;
  }
  function runJointsUpto(A, st, t, depth, upto) {
    let J = actorJointsCore(A, st, t, depth);
    for (let i = 0; i < upto; i++) J = HOOKS.joints[i].fn(A, st, t, depth, J);
    return J;
  }
  function actorJoints(A, st, t, depth) { return runJointsUpto(A, st, t, depth, HOOKS.joints.length); }
  function actorJointsCore(A, st, t, depth) {
    if (st.down && t >= st.down.t0) { // COMBAT: the fall, from the body as it was the instant before the hit
      const D = st.down;
      // motion 7: struck again while down (sitting, on its back): the new fall starts where it lies, not standing
      if (!A._dj || A._dj.t0 !== D.t0) { const t0 = D.t0 - 0.001, s0 = actorState(A, t0, CUR ? CUR.plate : null, (depth || 0) + 1); if (!(M7() && s0.down && s0.down.alive && s0.down.t0 < D.t0)) s0.down = null; A._dj = { t0: D.t0, J: actorJoints(A, s0, t0, (depth || 0) + 1) }; }
      const tau = D.dur === 0 ? 99 : t - D.t0;
      st.exprDown = D.alive ? null : downExpr(D.shut ? 99 : tau, D.dur); // knocked down, not dead: the eyes stay open (H2-E029: `shut` = a body already dead is re-posed: eyes shut throughout)
      const dSty = H2_E033F.downStyle(A, D), r2F = H2_E033F.restOn(D); // 2F hook: the rest shape (`rest` / motion 11); else D.style || "fold"
      const Jd = downJ(dSty, tau, A._dj.J, D.dur || 0.9, D.skip13 && dSty === D.style ? D.skip13 : 0);
      if (CUR && stairsOn(D.stairs) && (r2F || (typeof D.slope !== "number" && !st.cqMove))) { if (!A._dj.end) A._dj.end = downJ(dSty, 99, A._dj.J, D.dur || 0.9); const R = (r2F ? H2_E033F.stairRest : stairRestFall)(Jd, A._dj.end, tau, D.dur, st.x, st.y, st.face || 1, (st.sNow || 1) * (A.spec.height || 1), CUR.plate, st.ground); if (R) return R; } // H2-E030 E: at rest ON the stair treads (2F: a numeric slope / a tumble end too, a steep flight across one tread)
      // H2-E026 fixes: down `slope` (screen deg of the ground line, + = falling to the right; true / "auto" = the plate ground
      // line's `line` under the feet) — the body tips onto the slope about its feet as it lands (a body on stair treads)
      if (D.slope != null && D.slope !== false) { const sl = D.slope === true || D.slope === "auto" ? groundSlope(CUR ? CUR.plate : null, st.x, st.y, st.ground) : D.slope; if (sl) { const w = D.dur === 0 ? 1 : smooth(clamp((tau - 0.35 * (D.dur || 0.9)) / (0.65 * (D.dur || 0.9)), 0, 1)); if (CUR && CUR.m37) { const a = clamp(sl, -24, 24) * w + (D.slopeAdd || 0) * w; return rotJ(Jd, Jd.hip || [0, 0], a); } return rotJ(Jd, [0, 0], (st.face || 1) * sl * w + (D.slopeAdd || 0) * w); } } // M37: along the line whichever way the body faces (face × slope tipped a left-facing body the other flight's way), ≤ 24° (a steep flight stood it on its head), about the hip
      if (A._m18 && !D.alive && OBJ.__m18A) { const J18 = OBJ.__m18A.actorRest(A, st, Jd, tau, D); if (J18) return J18; } // motion 18 pass A: a body that drops onto the heap lies ON it
      return Jd;
    }
    if (st.rise && t < st.rise.t0 + st.rise.dur && t >= st.rise.t0) {
      const R = st.rise, u = (t - R.t0) / R.dur, K = RISE[R.style] || RISE.fold;
      const J1 = actorJoints(A, { ...st, rise: null }, t, depth), keys = [...K.map((n) => joints(typeof n === "string" ? POSE[n]() : n)), J1];
      const at = [0, 0.38, 0.72, 1];
      let i = 0; while (i < at.length - 2 && u > at[i + 1]) i++;
      return blendJ(keys[i], keys[i + 1], smooth(clamp((u - at[i]) / (at[i + 1] - at[i]), 0, 1)));
    }
    if (st.haulJ && !(st.down && t >= st.down.t0)) return st.haulJ; // H2-E030 E: hauled up (haulPos)
    if (st.emP != null && !st.down) return emergeJ(A, st); // ground-fight kit: climbing up out of the floor
    if (st.woP != null && !(st.down && t >= st.down.t0)) return wallOutJ(A, st); // wall kit
    if (!depth && M3() && turning(A, st, t) && !(st.moving && (st.moving.depth || st.moving.turn25) && M25())) return joints(A.spec.kind === "zombie" ? POSE.z_front() : POSE.stand_front()); // motion 3 turn
    let pose;
    if (st.moving) {
      const g = GAIT[st.moving.gait] || GAIT.walk;
      const mc = st.moving.cycle;
      if (st.moving.gait === "jump" && !st.moving.pose && !mc) pose = POSE.jump_air(); else
      if (mc && !CYCLE[mc]) throw new Error("H2 stage: unknown cycle " + mc);
      pose = st.moving.pose ? poseOf(st.moving.pose)
        : mc ? CYCLE[mc](st.moving.rate ? (t - st.moving.t0) * st.moving.rate + (A.phase || 0) : st.movePh + (A.phase || 0), { x: st.moving.cx })
        : CYCLE[g.cyc](st.movePh + (A.phase || 0));
      if (!depth && M4() && !st.moving.pose && !mc) { // motion 4: toward / away from the camera; walking by mood / load
        if (st.moving.depth) pose = depthPose(A, st.moving.gait, st.moving.depth, (t - st.moving.t0) * (DEPTH_CAD[st.moving.gait] ?? 0.9) + (A.phase || 0) + (st.moving.ph0 || 0), st); // ph0, st: motion 25
        else if (DEPTH_CAD[st.moving.gait]) pose = moodGait(A, st, pose);
        if (M5() && !st.moving.depth) { const sl = slopeLean(st); if (sl) pose = { ...pose, lean: (pose.lean || 0) + sl }; } // motion 5: lean into a climb
      }
      if (!depth && G26) { const g26 = G26(A, st, t); if (g26) pose = g26; } // motion 26: guard stepping with a melee weapon inside a fight
    } else if (st.landUntil && t < st.landUntil && st.poseT <= st.landUntil) {
      pose = POSE.land();
    } else if (st.cyc) {
      const c = st.cyc, ph = (t - c.t0) * (c.rate || 1);
      pose = CYCLE[c.name](ph, c);
      if (c.legs === "base" || (A._m15 && c.legs !== false)) pose = seatCycle15(A, st, c, pose, ph); // M15: a seated / kneeling body keeps its legs
    } else {
      pose = poseOf(st.pose, st.poseArg);
      if (!pose.view || pose.view === "side") pose = breathe(pose, t, A.breatheAs || A.spec.id); // H2-E026 fixes: breatheAs = share another actor's breathing (a cross-fade twin)
      if (!depth) pose = zombieLife(idleLife(pose, A, st, t), A, st, t);
      if (A._m18 && OBJ.__m18A) pose = OBJ.__m18A.held(pose, A, st, t); // motion 18 pass A: a held upright pose breathes and shifts its weight (≈ 2–3 % of the height)
    }
    if (st.hands) pose = Object.assign({}, pose, { arms: st.hands.map((h, i) => (h ? { ik: h, elbow: "down" } : (pose.arms || [{ a: 8, e: 8 }, { a: -6, e: 10 }])[i])) }); // a null entry keeps that arm on the pose
    pose = carryArms(H2_E026SW ? H2_E026SW.lefty(A, pose) : pose, st, A); // H2-E026 sword kit: a lefty actor's sword poses
    pose = fightMods(pose, st, t);
    // a released grip eases the hands off over 0.22 s — unless a newer pose has begun (owner 2026-10-31: the hands still reached for
    // the head of a dead clinch partner on the floor while the next blow was thrown)
    const G = depth ? null : st.grip || (st.gripOff && t - st.gripOff.t0 < 0.22 && !(st.poseT > st.gripOff.t0) ? st.gripOff.g : null);
    if (G) {
      const pts = gripTargets(A, st, G, t);
      if (pts) {
        const base = joints(pose), u = st.grip ? smooth(seg(t, G.t0, G.t0 + (G.blend ?? 0.18))) : 1 - smooth(seg(t, st.gripOff.t0, st.gripOff.t0 + 0.22));
        const arms = (pose.arms || [{ a: 8, e: 8 }, { a: -6, e: 10 }]).slice();
        // IK targets live in the figure frame BEFORE a tip rotation: undo the tip so the hands stay on the point
        const r = -(pose.rot || 0) * D2R, pv = pose.pivot || [0, 0];
        const un = (p) => (pose.rot ? [pv[0] + (p[0] - pv[0]) * Math.cos(r) - (p[1] - pv[1]) * Math.sin(r), pv[1] + (p[0] - pv[0]) * Math.sin(r) + (p[1] - pv[1]) * Math.cos(r)] : p);
        pts.forEach((p, i) => { if (p) { const bh = un(base.hand[i]), q = un(p); arms[i] = { ik: [lerp(bh[0], q[0], u), lerp(bh[1], q[1], u)], elbow: G.elbow || "down" }; } });
        pose = { ...pose, arms };
      }
    }
    if (st.head != null) pose = { ...pose, ht: (pose.ht || 0) + st.head };
    if (st.trem) pose = tremble(pose, t, st.trem);
    if (!depth && M4()) { const fk = flinchK(A, st, t); if (fk > 0.01) { pose = { ...pose, ht: (pose.ht || 0) + 9 * fk, lean: (pose.lean || 0) - 2 * fk }; if (!st.prop && !st.moving && Array.isArray(pose.arms)) pose.arms = pose.arms.map((a) => (a && a.a != null ? { ...a, a: a.a + 8 * fk, e: (a.e || 0) + 26 * fk } : a)); } } // motion 4 flinch
    if (!depth && M3() && st.exprT != null && st.exprT >= 0.05 && TAKE[st.expr] && A.spec.kind !== "zombie" && !st.down) { // motion 3 take
      const tau = t - st.exprT;
      if (tau >= 0 && tau < 0.7) { const k = tau < 0.07 ? tau / 0.07 : Math.exp(-(tau - 0.07) * 7), T = TAKE[st.expr]; pose = { ...pose, ht: (pose.ht || 0) - T[0] * k, lean: (pose.lean || 0) - T[1] * k }; }
    }
    let J = joints(pose);
    if (!depth && st.moving && st.moving.turn25 && M25()) { // motion 25: the turn from the previous walk's view into this one
      const T = st.moving.turn25, tau = t - st.moving.t0;
      if (tau >= 0 && tau < T.dur) {
        const u = tau / T.dur, cad = DEPTH_CAD[T.gait] ?? 0.9, ph = T.ph + tau * cad * (T.rev ? 0.5 : 1) + (A.phase || 0);
        const prevP = T.from === "side" ? CYCLE[(GAIT[T.gait] || GAIT.walk).cyc](ph) : depthPose(A, T.gait, T.from, ph);
        const J0 = joints(fightMods(carryArms(prevP, st, A), st, t));
        if (T.rev) { const Jm = joints(fightMods(carryArms(plant25(A, st.moving.gait), st, A), st, t)); J = u < 0.5 ? blendJ(J0, Jm, smooth(u / 0.5)) : blendJ(Jm, J, smooth((u - 0.5) / 0.5)); }
        else J = blendJ(J0, J, smooth(u));
      }
    }
    // blend from the previous key pose over `blend` s (default 0.25; a pose step's `blend` sets it: 0.08 for a hit, 0.6 for a strain)
    const bt = t - st.poseT, bd = st.blend === 0 && CUR && CUR.m54 ? 0 : st.blend || 0.25; // motion 54: `blend: 0` = no blend (it read as 0.25)
    const depthStop = M4() && !depth && st.prevPose === "__gait" && st.prevGait && st.prevGait.depth && st.prevGait.gait !== "z_crawl" && !st.moving && !st.cyc && bt >= 0; // a depth crawl blends straight into its pose (below)
    const depthStand = () => (A.spec.kind === "zombie" ? (st.prevGait.depth === "back" ? POSE.z_back() : POSE.z_front()) : st.prevGait.depth === "back" ? POSE.stand_back() : POSE.stand_front());
    if (depthStop && M25() && st.prevGait.dph != null && bt < 0.35) J = blendJ(joints(carryArms(depthPose(A, st.prevGait.gait, st.prevGait.depth, st.prevGait.dph + (A.phase || 0)), st, A)), J, smooth(bt / 0.35)); // motion 25: from the last stride
    else if (depthStop && M5() && bt < 0.3) J = blendJ(joints(depthStand()), J, smooth(bt / 0.3)); // motion 5: turns out of the depth view
    else if (depthStop && bt < TURN_S) return joints(depthStand());
    if (!depthStop && !st.moving && !st.cyc && bt >= 0 && bt < bd && st.prevPose) {
      const prev = st.prevPose === "__gait" ? (st.prevGait.depth && st.prevGait.gait === "z_crawl" ? depthPose(A, "z_crawl", st.prevGait.depth, st.prevGait.ph) : CYCLE[(GAIT[st.prevGait.gait] || GAIT.walk).cyc](st.prevGait.ph)) : poseOf(st.prevPose, st.prevArg);
      const J0 = joints(fightMods(carryArms(H2_E026SW ? H2_E026SW.lefty(A, prev) : prev, st, A), st, t));
      J = blendJ(J0, J, st.flow === false || !M2() ? smooth(bt / bd) : flowU(bt / bd, bd, J0, J), M3() && bd >= 0.15 ? { steps: true } : undefined); // motion 3: feet step
    }
    // motion 4: a walk / run that starts from a still pose eases out of it over the first steps (a crouch, a kneel, a seat
    // straightens into the stride instead of popping upright in one frame); not around a blow
    if (!depth && M4() && st.moving && st.moving.fromStill && !st.moving.pose && !st.moving.cycle && DEPTH_CAD[st.moving.gait] && st.moving.startPose) {
      const mv = st.moving, tau = t - mv.t0;
      let sp0; try { sp0 = poseOf(mv.startPose, mv.startArg); } catch (e) { sp0 = null; }
      if (sp0 && !(sp0.view && sp0.view !== "side" && !mv.depth) && !sp0.rot) {
        const low = joints(sp0).hip[1] > -40, tin = low ? 0.42 : 0.2;
        if (tau >= 0 && tau < tin && !fightNear(A, mv.t0, mv.t0 + tin + 0.3)) J = blendJ(joints(carryArms(sp0, st, A)), J, smooth(tau / tin));
      }
    }
    if (H2_E029CQB && (st.cqbArm || A._cqbKick)) J = H2_E029CQB.layer(A, st, t, J, pose); // H2-E029 CQB kit: per-arm pose layers, the gun arm's kick
    if (!depth && st.grip && st.grip._haul && !st.down) J = haulGripFix(A, st, J, t); // H2-E030 E: the haul grip holds through pose blends
    if (!depth && M5() && !st.down && !st.on && !st.att) J = slopeFeet(A, st, J); // motion 5: feet on a slope / stairs
    if (A._pc && PC25) J = PC25.joints(A, st, t, J); // motion 25: a pair_carry bearer — the crouch of a lift / set-down, both hands on the load
    return J;
  }
