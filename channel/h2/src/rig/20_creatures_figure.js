  // ---------------------------------------------------------------- animals (H2-E005, 2026-10-20)
  // Four-legged stick animals in the channel look: bold black outline and legs, one solid body colour (+ the species'
  // own markings), dot eyes that blink. Same units as people (a person = 100 tall), always facing RIGHT (mirrored for
  // left), side view. spec = { kind: "animal", species: "collie"|"sheep"|"cow"|"bullock", wrap?: { leg, color } }.
  // pose = a name (stand, graze, alert, lie, sit, crouch, look_back) or { legs:[fn,ff,hn,hf] {a,k}, neck (deg up from
  // forward, − = down), tilt, tail, lie } and the gait cycles in ANIMAL_CYCLE (walk, trot, run, limp, sneak).
  let H2_E038 = null; // H2-E038 engine pass A (cattle extras: bawling mouth, bell, wire) — set in its block
  let H2_A41 = null; // animals packages 2 + 3 (2026-11-23): idle life, three-quarter view, new species hooks — set in 98b_animals41.js
  let H2_FB39 = null; // animals weak-spot pass (2026-11-23): front / back views of any four-legged animal — set in 98_animals39.js
  const SPECIES = {
    sheep: { legU: 9, legL: 9.5, bl: 30, bh: 19, lw: 2.5, body: "#f4f1e8", head: "#1c1c1c", neckLen: 9, neckW: 7.5, fluffy: true, stride: 30 },
    collie: { legU: 8, legL: 8.6, bl: 27, bh: 11, lw: 2.3, body: "#1b1b1b", head: "#1b1b1b", neckLen: 8.4, neckW: 5.6, stride: 34 },
    cow: { legU: 19, legL: 19, bl: 58, bh: 31, lw: 3.1, body: "#f6f4ee", head: "#1d1d1d", neckLen: 13, neckW: 12, patches: true, stride: 62 },
    bullock: { legU: 17, legL: 17.5, bl: 54, bh: 29, lw: 3, body: "#232323", head: "#232323", neckLen: 12, neckW: 12, stride: 58 },
  };
  const LEGS = ["fn", "ff", "hn", "hf"];
  const APOSE = {
    stand: () => ({ legs: [{ a: 3, k: 0 }, { a: -3, k: 0 }, { a: 3, k: 0 }, { a: -4, k: 0 }], neck: 34 }),
    alert: () => ({ legs: [{ a: 4, k: 0 }, { a: -2, k: 0 }, { a: 2, k: 0 }, { a: -5, k: 0 }], neck: 52, tail: 0.4 }),
    graze: () => ({ legs: [{ a: 6, k: 0 }, { a: -2, k: 0 }, { a: 2, k: 0 }, { a: -5, k: 0 }], neck: -62, tilt: 3 }),
    look_back: () => ({ legs: [{ a: 3, k: 0 }, { a: -3, k: 0 }, { a: 3, k: 0 }, { a: -4, k: 0 }], neck: 40, turn: true }),
    crouch: () => ({ legs: [{ a: 46, k: 84 }, { a: 40, k: 78 }, { a: -18, k: -46 }, { a: -22, k: -50 }], neck: 6, tilt: 2, tail: -0.3 }),
    sit: () => ({ legs: [{ a: 0, k: 0 }, { a: 0, k: 0 }, { a: 0, k: 0 }, { a: 0, k: 0 }], neck: 36, tilt: -24, sit: true }),
    lie: () => ({ legs: [{ a: 96, k: 150 }, { a: 90, k: 150 }, { a: 84, k: 160 }, { a: 76, k: 160 }], neck: 30, lie: true }),
    // carried / lowered on a strap: hanging in the air, legs dangling, head up (stage it with offWalk + a rope)
    dangle: () => ({ legs: [{ a: 14, k: 16 }, { a: 6, k: 10 }, { a: -2, k: -14 }, { a: -10, k: -18 }], neck: 22, tilt: 6, tail: -0.5 }),
    lie_head_down: () => ({ legs: [{ a: 96, k: 150 }, { a: 90, k: 150 }, { a: 84, k: 160 }, { a: 76, k: 160 }], neck: -18, lie: true }),
  };
  const ANIMAL_CYCLE = {
    // four-beat walk: hind near, fore near, hind far, fore far
    walk(ph) { const th = ph * 2 * Math.PI, L = (off) => ({ a: 17 * Math.sin(th + off), k: 34 * Math.max(0, Math.sin(th + off + 1.3)) }); return { legs: [L(Math.PI / 2), L(Math.PI * 1.5), L(0), L(Math.PI)], neck: 30 + 3 * Math.sin(th * 2), tail: 0.15 * Math.sin(th) }; },
    // trot: diagonal pairs move together
    trot(ph) { const th = ph * 2 * Math.PI, L = (off) => ({ a: 24 * Math.sin(th + off), k: 52 * Math.max(0, Math.sin(th + off + 1.2)) }); return { legs: [L(0), L(Math.PI), L(Math.PI), L(0)], neck: 36, bob: 1.2 * Math.abs(Math.sin(th)), tail: 0.3 }; },
    // run (a gallop): fore pair then hind pair, the body rocks
    run(ph) { const th = ph * 2 * Math.PI, L = (off, s) => ({ a: 36 * Math.sin(th + off) * s, k: 70 * Math.max(0, Math.sin(th + off + 1.1)) }); return { legs: [L(0, 1), L(0.5, 1), L(Math.PI, 1), L(Math.PI + 0.5, 1)], neck: 22 + 8 * Math.sin(th), tilt: 7 * Math.sin(th + 1), tail: 0.6 }; },
    // limp: the near foreleg held up off the ground
    limp(ph) { const p = ANIMAL_CYCLE.walk(ph); p.legs[0] = { a: 16, k: 70 }; p.tilt = 2 + 2.4 * Math.max(0, Math.sin(ph * 4 * Math.PI)); p.neck = 18; p.tail = -0.4; return p; },
    // climb: scrambling up a ladder, body tipped up, forepaws reaching for the rungs above, hind legs pushing below
    // (move with go: { to, gait: "climb" } or go.cycle "climb"; the lowest hind foot is the actor's y)
    climb(ph) { const th = ph * 2 * Math.PI, F = (off) => ({ a: 168 + 22 * Math.sin(th + off), k: 40 + 25 * Math.max(0, Math.sin(th + off + 1.2)) }), Hl = (off) => ({ a: 58 + 14 * Math.sin(th + off), k: 30 + 20 * Math.max(0, Math.sin(th + off + 1.2)) }); return { legs: [F(0), F(Math.PI), Hl(Math.PI), Hl(0)], neck: 8, tilt: -55, tail: -0.4 }; },
    // sneak: a collie working sheep, low and slow, eyes fixed ahead
    sneak(ph) { const p = ANIMAL_CYCLE.walk(ph), c = APOSE.crouch(); p.legs = p.legs.map((l, i) => ({ a: c.legs[i].a + l.a * 0.6, k: c.legs[i].k + l.k * 0.5 })); p.neck = 4; p.tail = -0.3; return p; },
  };
  function animalFigure(svg, spec, opts) {
    const sp = Object.assign({}, SPECIES[spec.species] || SPECIES.sheep, spec.look || {});
    const g = el("g", { class: "h2-fig h2-animal" }, svg), id = spec.id + ((opts && opts.tag) || "");
    const lw = sp.lw, body = spec.color || sp.body, headC = spec.headColor || sp.head;
    const F = { spec, g, id, animal: true, sp, view: "side", prop: null };
    if (sp.bird) return birdFigure(F, spec, sp, g);
    F.shadow = el("ellipse", { cx: 0, cy: 0.5, rx: sp.bl * 0.62, ry: 2.6, fill: "#000", opacity: 0.2 }, g);
    const leg = () => el("path", { fill: "none", stroke: INK, "stroke-width": lw, "stroke-linecap": "round", "stroke-linejoin": "round" }, g);
    F.farLegs = [leg(), leg()];
    F.tail = el("path", { fill: "none", stroke: INK, "stroke-width": spec.species === "collie" ? 4.6 : sp.terrier ? lw * 1.5 : lw * 0.8, "stroke-linecap": "round", "stroke-linejoin": "round" }, g);
    F.tailTip = el("path", { fill: "none", stroke: spec.species === "collie" ? "#f4f1e8" : INK, "stroke-width": spec.species === "collie" ? 3 : 2.6, "stroke-linecap": "round" }, g);
    F.neck = thick(g, body, sp.neckW + 2.6, sp.neckW);
    F.body = el("path", { fill: body, stroke: INK, "stroke-width": 2, "stroke-linejoin": "round" }, g);
    if (sp.saddle) { // H2-E011 terrier: a darker saddle over the back, clipped to the body outline
      const cid = "asd" + hash(id).toString(36);
      F.clip = el("path", {}, el("clipPath", { id: cid }, el("defs", {}, g)));
      F.saddle = el("path", { fill: sp.saddle, "clip-path": `url(#${cid})` }, g);
      F.bodyLine = el("path", { fill: "none", stroke: INK, "stroke-width": 2, "stroke-linejoin": "round" }, g);
    }
    if (sp.patches) {
      const cid = "acp" + hash(id).toString(36);
      const cp = el("clipPath", { id: cid }, el("defs", {}, g));
      F.clip = el("path", {}, cp);
      F.patchG = el("g", { "clip-path": `url(#${cid})` }, g);
      const r = rng(hash(id + ":patch"));
      F.patches = Array.from({ length: 4 }, (_, k) => ({ e: el("path", { fill: "#1d1d1d" }, F.patchG), u: -0.45 + k * 0.3 + (r() - 0.5) * 0.12, v: (r() - 0.5) * 0.6, rx: 0.12 + r() * 0.08, ry: 0.28 + r() * 0.18 }));
      F.bodyLine = el("path", { fill: "none", stroke: INK, "stroke-width": 2, "stroke-linejoin": "round" }, g);
    }
    if (spec.species === "collie") F.collar = el("path", { fill: "#f4f1e8", stroke: INK, "stroke-width": 1.1, "stroke-linejoin": "round" }, g);
    if (spec.species === "cow") F.udder = el("path", { fill: "#e8b9b0", stroke: INK, "stroke-width": 1, "stroke-linejoin": "round" }, g);
    F.nearLegs = [leg(), leg()];
    F.wrap = spec.wrap ? el("path", { fill: "none", stroke: spec.wrap.color || "#f4f1e8", "stroke-width": lw + 2.2, "stroke-linecap": "butt" }, g) : null;
    F.wrapInk = spec.wrap && spec.wrap.wire ? el("path", { fill: "none", stroke: "#9aa1a6", "stroke-width": 0.8, "stroke-dasharray": "1.2 0.8" }, g) : null;
    F.feet = el("path", { fill: "none", stroke: spec.species === "collie" ? "#f4f1e8" : INK, "stroke-width": spec.species === "collie" ? 1.6 : lw + 0.8, "stroke-linecap": "round" }, g);
    F.head = el("g", {}, g);
    buildAnimalHead(F, spec.species, headC, sp);
    if (H2_E038) H2_E038.make(F, spec, sp); // H2-E038 pass A (cattle: bawl mouth, bell, wire)
    return F;
  }
  function buildAnimalHead(F, species, col, sp) {
    const h = F.head, ink = { stroke: INK, "stroke-width": 1.3, "stroke-linejoin": "round" };
    F.ears = [];
    const eye = () => { const e = el("g", {}, h); el("circle", { r: 1.25, fill: "#f4f1e8", stroke: INK, "stroke-width": 0.5 }, e); const p = el("ellipse", { rx: 0.65, ry: 0.85, fill: INK }, e); return { e, p }; };
    if (sp.head2) return sp.head2(F, h, col, eye); // H2-E019: a species with its own head drawing (rat)
    if (species === "sheep") {
      F.ears.push(el("path", { d: "M-2,-2.6 C-5.6,-4.6 -8.4,-4 -8.6,-2.6 C-7.6,-1.4 -4.6,-1.2 -1.6,-1.2 Z", fill: col, ...ink }, h));
      el("path", { d: "M-3.6,-1.4 C-4.4,-5.4 -1,-6.6 2.4,-5.6 C6.6,-4.6 9.4,-1 9.6,2.2 C9.8,4.6 8,5.6 6.2,5.2 C3,4.4 -1.6,3.6 -3,1.6 Z", fill: col, ...ink }, h);
      el("path", { d: "M-4.4,-2.4 C-5.6,-5.8 -2.6,-8.4 0.6,-7.6 C2.6,-8.8 5,-7.6 4.6,-5.2 C2.2,-4.8 -1.6,-4 -4.4,-2.4 Z", fill: F.sp.body, stroke: INK, "stroke-width": 1, "stroke-linejoin": "round" }, h);
      F.eye = eye(); F.eye.e.setAttribute("transform", "translate(2.4,-2.2)");
    } else if (sp.terrier) {
      const T = terrierHead(h, col, sp.saddle || col);
      F.jaw = T.jaw; F.mouthIn = T.mouthIn; F.eye = { e: T.eye.e, p: T.eye.p };
    } else if (species === "collie") {
      F.ears.push(el("path", { d: "M-1.6,-3.4 L-0.6,-9.4 L2.4,-6.4 Z", fill: col, ...ink }, h));
      el("path", { d: "M-4.4,0.6 C-5,-3.8 -2,-5.6 1.2,-5.2 C3.6,-4.8 5,-3.4 6.4,-1.8 L10.4,-0.4 C11.2,0.4 10.6,1.6 9.4,1.6 L3.6,2.4 C0.6,3.4 -3.6,3.6 -4.4,0.6 Z", fill: col, ...ink }, h);
      el("path", { d: "M2.6,-4.8 C3.8,-3.6 5.4,-2 6.4,-1.6 L10.2,-0.2 C10.8,0.6 10.4,1.4 9.4,1.5 L4.4,2.1 C3.6,0 2.8,-2.4 2.6,-4.8 Z", fill: "#f4f1e8", stroke: "none" }, h);
      el("circle", { cx: 10.4, cy: 0.2, r: 0.9, fill: INK }, h);
      F.eye = eye(); F.eye.e.setAttribute("transform", "translate(1.8,-2) scale(0.95)");
    } else {
      // cattle: long face, ears out sideways, pale muzzle (cow: white blaze down the face)
      const big = sp.headScale || 1.45;
      const g2 = el("g", { transform: `scale(${big})` }, h);
      F.ears.push(el("path", { d: "M-1.6,-3 C-5.6,-5.4 -8.6,-4.2 -8.4,-2.6 C-7,-1.4 -4,-1.6 -1.4,-1.6 Z", fill: col, ...ink }, g2));
      el("path", { d: "M-3.6,-3.4 C-2.6,-6 1.6,-6 3.4,-4.6 C5.8,-2.6 8.2,1 8.8,3.6 C9.2,5.8 7.6,7 5.6,6.6 C2.6,6 -1.4,3.4 -3.2,0.6 C-3.8,-0.6 -4,-2 -3.6,-3.4 Z", fill: col, ...ink }, g2);
      if (species === "cow") el("path", { d: "M0.2,-5.2 C1.6,-5 3,-3.6 4.6,-1.6 C5.8,0 6.6,1.6 7,3 C5.6,2.4 4,1 2.6,-0.8 C1.6,-2.2 0.6,-3.6 0.2,-5.2 Z", fill: "#f6f4ee", stroke: "none" }, g2);
      el("path", { d: "M6,2.2 C8,2 9.4,3.4 9,5.2 C8.6,6.8 6.8,7 5.6,6.6 C4.4,6 4.6,2.6 6,2.2 Z", fill: species === "cow" ? "#e8b9b0" : "#6b6b6b", ...ink, "stroke-width": 1 }, g2);
      F.eye = eye(); g2.appendChild(F.eye.e); F.eye.e.setAttribute("transform", "translate(1.6,-2.4) scale(0.8)");
    }
  }
  function animalPose(pose) {
    if (!pose) return APOSE.stand();
    if (typeof pose === "string") return (APOSE[pose] || APOSE.stand)();
    if (!pose.legs || pose.legs.length !== 4) return APOSE.stand();
    return pose;
  }
  function drawAnimal(F, st) {
    if (F.bird) return drawBird(F, st);
    if (H2_FB39 && (st.view === "front" || st.view === "back")) return H2_FB39.draw(F, st); // seen head-on / from behind (98_animals39.js)
    if (H2_FB39 && F._fb39on) H2_FB39.off(F);
    const sp = F.sp, t = st.t || 0;
    let ap = animalPose(st.pose);
    if (H2_A41 && (st.life41 || st.q41)) ap = H2_A41.pre(F, st, ap); // animals 41: idle life (gaze, tail, ears) on a copy of the pose
    const f = st.face === -1 ? -1 : 1, s = (st.s || 1) * (F.spec.height || 1);
    F.g.setAttribute("transform", `translate(${n2(st.x)},${n2(st.y)}) scale(${n2(f * s)},${n2(s)})`);
    if (st.alpha != null) F.g.setAttribute("opacity", n2(st.alpha));
    const legLen = sp.legU + sp.legL, tilt = (ap.tilt || 0) * D2R;
    const cy = ap.lie ? -sp.bh / 2 + 0.8 : -legLen - sp.bh * 0.2;
    const C = [0, cy];
    const R = (p) => rotP(p, C, tilt);
    const jx = { f: sp.bl / 2 - sp.bl * 0.15, h: -sp.bl / 2 + sp.bl * 0.15 };
    const jt = { fn: R([jx.f, cy + sp.bh * 0.2]), ff: R([jx.f - 1.6, cy + sp.bh * 0.2]), hn: R([jx.h, cy + sp.bh * 0.2]), hf: R([jx.h - 1.6, cy + sp.bh * 0.2]) };
    const feet = {}, knees = {};
    LEGS.forEach((k, i) => {
      const L = ap.legs[i] || { a: 0, k: 0 }, hind = k[0] === "h";
      const a = (L.a + (hind ? 9 : 0)) * D2R, b = (L.a - (L.k || 0) * (hind ? -0.55 : 1) + (hind ? -10 : 0)) * D2R;
      const kn = add(jt[k], polar(sp.legU, a + tilt)), ft = add(kn, polar(sp.legL, b + tilt));
      knees[k] = kn; feet[k] = ft;
    });
    // keep the lowest planted foot on the ground (no floating, no sinking)
    let low = -1e9; LEGS.forEach((k) => (low = Math.max(low, feet[k][1])));
    let dy = ap.lie ? 0 : -low;
    if (ap.lie) {
      // lying: hind legs tucked out of sight, forelegs folded (or stretched along the ground for a collie)
      const fwd = F.spec.species === "collie" || sp.lieStretch ? legLen * 0.75 : legLen * 0.32, j = jt.fn, j2 = jt.ff;
      knees.fn = [j[0] + fwd * 0.5, -1.4]; feet.fn = [j[0] + fwd, -1.2]; knees.ff = [j2[0] + fwd * 0.45, -1.6]; feet.ff = [j2[0] + fwd * 0.9, -1.4];
      knees.hn = feet.hn = jt.hn; knees.hf = feet.hf = jt.hf;
      if (ap.dead) { for (const k of ["fn", "ff"]) { const j3 = jt[k]; knees[k] = [j3[0] + legLen * 0.48, j3[1] + 2]; feet[k] = [j3[0] + legLen * 0.95, -1.2]; } for (const k of ["hn", "hf"]) { const j3 = jt[k]; knees[k] = [j3[0] - legLen * 0.42, j3[1] + 2.4]; feet[k] = [j3[0] - legLen * 0.9, -1.2]; } } // H2-E024
    } else if (ap.sit) {
      // sitting: the rump on the ground, forelegs straight down, hind legs folded beside the rump
      const rb = R([C[0] - sp.bl * 0.42, C[1] + sp.bh * 0.5]); dy = -rb[1];
      for (const k of ["fn", "ff"]) { feet[k] = [jt[k][0] + 1, -dy]; knees[k] = lerpP(jt[k], feet[k], 0.5); }
      for (const k of ["hn", "hf"]) { feet[k] = [jt[k][0] + sp.legU * 1.1, -dy - 0.6]; knees[k] = [jt[k][0] + sp.legU * 0.9, -dy - sp.legU * 0.55]; }
    }
    const S = (p) => [p[0], p[1] + dy];
    const legD = (k) => (knees[k] === jt[k] ? "" : `M${P(S(jt[k]))} L${P(S(knees[k]))} L${P(S(feet[k]))}`);
    F.farLegs[0].setAttribute("d", legD("ff")); F.farLegs[1].setAttribute("d", legD("hf"));
    F.nearLegs[0].setAttribute("d", legD("fn")); F.nearLegs[1].setAttribute("d", legD("hn"));
    F.feet.setAttribute("d", F.spec.species === "collie" ? LEGS.map((k) => `M${P(S(lerpP(knees[k], feet[k], 0.72)))} L${P(S(feet[k]))}`).join(" ") : sp.fluffy ? "" : LEGS.map((k) => { const p = S(feet[k]); return `M${n2(p[0] - 0.6)},${n2(p[1] - 0.6)} L${n2(p[0] + 1.2)},${n2(p[1] - 0.6)}`; }).join(" "));
    if (F.wrap) { const k = F.spec.wrap.leg || "fn", p1 = S(lerpP(knees[k], feet[k], 0.25)), p2 = S(lerpP(knees[k], feet[k], 0.68)); F.wrap.setAttribute("d", `M${P(p1)} L${P(p2)}`); if (F.wrapInk) F.wrapInk.setAttribute("d", `M${P(p1)} L${P(p2)}`); }
    // body
    const c = S(C), w = sp.bl / 2, hh = sp.bh / 2;
    let bd;
    if (sp.fluffy) {
      const n = 13; bd = "";
      for (let i = 0; i <= n; i++) { const an = (i / n) * 2 * Math.PI, p = S(R([C[0] + Math.cos(an) * (w + 1.4), C[1] + Math.sin(an) * (hh + 0.6)])); bd += i === 0 ? `M${P(p)}` : ` A2.6,2.6 0 0 1 ${P(p)}`; }
      bd += " Z";
    } else {
      const q = (x, y) => P(S(R([C[0] + x, C[1] + y])));
      const sag = F.spec.species === "cow" ? 2.4 : F.spec.species === "bullock" ? 1.6 : 0.6, waist = F.spec.species === "collie" ? -1.6 : sp.waist || 0;
      bd = `M${q(-w, -hh * 0.5)} C${q(-w * 0.9, -hh * 1.05)} ${q(-w * 0.4, -hh)} ${q(0, -hh * 0.98)} C${q(w * 0.4, -hh * 0.96)} ${q(w * 0.92, -hh * 1.1)} ${q(w, -hh * 0.35)}`
        + ` C${q(w * 1.08, hh * 0.3)} ${q(w * 0.9, hh * 0.96)} ${q(w * 0.6, hh)} C${q(w * 0.2, hh + sag + waist * -0.2)} ${q(-w * 0.2, hh + sag + waist)} ${q(-w * 0.62, hh * 0.9)}`
        + ` C${q(-w * 1.02, hh * 0.8)} ${q(-w * 1.06, 0)} ${q(-w, -hh * 0.5)} Z`;
    }
    F.body.setAttribute("d", bd);
    if (F.saddle) { const q = (x, y) => P(S(R([C[0] + x * w, C[1] + y * hh]))); F.clip.setAttribute("d", bd); F.bodyLine.setAttribute("d", bd); F.saddle.setAttribute("d", `M${q(-0.8, -1.5)} L${q(0.52, -1.5)} C${q(0.58, -0.5)} ${q(0.36, 0.02)} ${q(0.06, 0.04)} C${q(-0.3, 0.12)} ${q(-0.72, -0.06)} ${q(-0.9, -0.5)} Z`); }
    if (F.patches) { F.clip.setAttribute("d", bd); F.bodyLine.setAttribute("d", bd); F.patches.forEach((p) => { const pc = S(R([C[0] + p.u * sp.bl, C[1] + p.v * sp.bh])); p.e.setAttribute("d", ell(pc[0], pc[1], p.rx * sp.bl, p.ry * sp.bh)); }); }
    if (F.udder) { const u0 = S(R([C[0] - w * 0.38, C[1] + hh * 0.9])); F.udder.setAttribute("d", ap.lie ? "" : `M${n2(u0[0] - 3.4)},${n2(u0[1] - 0.6)} C${n2(u0[0] - 3.4)},${n2(u0[1] + 4.6)} ${n2(u0[0] + 3.4)},${n2(u0[1] + 4.6)} ${n2(u0[0] + 3.4)},${n2(u0[1] - 0.6)} Z`); }
    // tail
    const tb = S(R([C[0] - w + 0.6, C[1] - hh * 0.55])), tsw = (ap.tail || 0) + 0.12 * Math.sin(t * 2.3 + hash(F.id) % 7);
    if (F.spec.species === "collie") {
      const tm = add(tb, [-6, 6 - tsw * 8]), te = add(tb, [-7 + tsw * 4, 13 - tsw * 12]);
      F.tail.setAttribute("d", `M${P(tb)} Q${P(tm)} ${P(te)}`); F.tailTip.setAttribute("d", `M${P(lerpP(tm, te, 0.62))} L${P(te)}`);
    } else if (F.spec.species === "sheep") { F.tail.setAttribute("d", ""); F.tailTip.setAttribute("d", ""); }
    else if (sp.tail2) sp.tail2(F, tb, tsw, t, 0); // H2-E019: a species' own tail (the rat's, trailing on the ground)
    else if (sp.terrier) { const te = add(tb, [-2 - tsw * 2.4, -6.4 + Math.abs(tsw) * 0.8]); F.tail.setAttribute("d", `M${P(add(tb, [0.6, 0.6]))} Q${P(add(tb, [-1.8, -2.4]))} ${P(te)}`); F.tailTip.setAttribute("d", ""); }
    else { const te = add(tb, [-2.4 - tsw * 3, sp.legU + 4]); F.tail.setAttribute("d", `M${P(tb)} Q${P(add(tb, [-3.2, 6]))} ${P(te)}`); F.tailTip.setAttribute("d", `M${P(add(te, [0, -1.6]))} L${P(add(te, [0.2, 1.6]))}`); }
    // neck + head
    const nb = S(R([C[0] + w * 0.72, C[1] - hh * 0.35])), na = ((ap.neck ?? 34) + 2 * Math.sin(t * 1.7 + hash(F.id) % 5)) * D2R - tilt;
    const nl = sp.neckLen * (ap.lie ? 0.85 : 1);
    const hc = [nb[0] + nl * Math.cos(na), nb[1] - nl * Math.sin(na)];
    setD(F.neck, `M${P(nb)} L${P(hc)}`);
    const hr = Math.max(-70, Math.min(40, -((ap.neck ?? 34) - 20) * 0.75));
    F.head.setAttribute("transform", `translate(${P(hc)}) rotate(${n2(hr)})${ap.turn ? " scale(-1,1)" : ""}`);
    if (F.jaw) { const m = clamp01(ap.mouth ?? ap.beak ?? 0); F.jaw.setAttribute("transform", `rotate(${n2((F.jawMax ?? 44) * m)} ${F.jawPv || "2.6 0.8"})`); F.mouthIn.setAttribute("opacity", m > 0.05 ? 1 : 0); } // terrier bark
    if (F.collar) { const a1 = lerpP(nb, hc, 0.08), d = sub(hc, nb), L = Math.hypot(d[0], d[1]) || 1, nn = [-d[1] / L, d[0] / L], wq = sp.neckW / 2 + 1.2; F.collar.setAttribute("d", `M${P(add(a1, mul(nn, wq)))} L${P(add(lerpP(nb, hc, 0.5), mul(nn, wq)))} L${P(add(lerpP(nb, hc, 0.5), mul(nn, -wq)))} L${P(add(a1, mul(nn, -wq - 1.4)))} C${P(add(add(a1, mul(nn, -wq - 2)), [-1, 4]))} ${P(add(a1, [-3, 5.4]))} ${P(add(a1, [-4.4, 3.4]))} Z`); }
    // blink: the eye shuts for a moment
    const bl = blink(F.id, t);
    if (F.eye) { F.eye.p.setAttribute("ry", n2(0.85 * (1 - (ap.dead && !ap.open ? 1 : bl) * 0.9))); F.eye.e.firstChild.setAttribute("opacity", n2(1 - bl)); } // ap.open: alive on its side (lie_side)
    F.shadow.setAttribute("cx", n2(c[0])); F.shadow.setAttribute("opacity", st.noShadow ? 0 : 0.2);
    if (F.e38) H2_E038.draw(F, ap, nb, hc, knees, feet, S, t); // H2-E038 pass A
    F.headPt = hc;
    if (H2_A41) H2_A41.post(F, st, ap, nb, hc); // animals 41: the collar point (state only); ear flicks + the three-quarter transform when asked
    return null;
  }

  // ---------------------------------------------------------------- birds (H2-E005 construction worker, 2026-10-21)
  // Two-legged animals (SPECIES[…].bird): same units / facing / scale as the four-legged ones, own poses and cycles.
  // peacock: blue body and neck, a long closed green train (eyespots) trailing on the ground behind, small fan crest, stick legs.
  // pose = a name (stand alert call peck perch flap fly look_back; graze → peck, lie / sit → perch) or { legs:[{a,k}×2] (thigh
  // angle from straight down, + = forward; k bends the shank back), neck (deg up from forward, world), tilt (+ = nose down),
  // wing (deg: 0 folded … 90 straight up, − = down), tail (train angle below the back-horizontal; omitted = rests on the
  // ground), beak (0..1 open), head (deg, + = beak down), perch (sitting: belly on the line), fly (airborne), hop, turn }
  SPECIES.peacock = { bird: true, legU: 6, legL: 10, bl: 20, bh: 11, lw: 1.8, body: "#1d5fb0", head: "#1d5fb0", train: "#2e8f5e", wing: "#2b6f86", neckLen: 14, neckW: 3, trainLen: 46, stride: 15 };
  const BIRD_LEGS = { stand: [{ a: 22, k: 38 }, { a: 16, k: 32 }], tuck: [{ a: -60, k: 35 }, { a: -66, k: 32 }] };
  const BIRD_POSE = {
    stand: () => ({ legs: BIRD_LEGS.stand, neck: 74, tilt: -10 }),
    alert: () => ({ legs: [{ a: 20, k: 34 }, { a: 14, k: 28 }], neck: 86, tilt: -16, head: -6 }),
    // the shriek: neck stretched up, beak wide open (cycle "call" opens and shuts it)
    call: () => ({ legs: [{ a: 20, k: 34 }, { a: 14, k: 28 }], neck: 88, tilt: -18, head: -26, beak: 1 }),
    peck: () => ({ legs: [{ a: 30, k: 52 }, { a: 20, k: 38 }], neck: -66, tilt: 26 }),
    look_back: () => ({ legs: BIRD_LEGS.stand, neck: 78, tilt: -10, turn: true }),
    // sitting on a roof ridge / a tank edge: belly on the actor's y, legs tucked, the train hanging down behind
    perch: () => ({ legs: BIRD_LEGS.tuck, neck: 76, tilt: -8, tail: 64, perch: true }),
    flap: () => ({ legs: BIRD_LEGS.stand, neck: 62, tilt: -18, wing: 100, tail: 10 }),
    fly: () => BIRD_CYCLE.fly(0.15),
  };
  Object.assign(BIRD_POSE, { graze: BIRD_POSE.peck, lie: BIRD_POSE.perch, lie_head_down: BIRD_POSE.perch, sit: BIRD_POSE.perch, crouch: BIRD_POSE.peck, dangle: BIRD_POSE.flap });
  const BIRD_CYCLE = {
    walk(ph) { const th = ph * 2 * Math.PI, L = (off) => ({ a: 18 + 18 * Math.sin(th + off), k: 34 + 30 * Math.max(0, Math.sin(th + off + 1.3)) }); return { legs: [L(0), L(Math.PI)], neck: 72 + 6 * Math.sin(th * 2), tilt: -8 }; },
    run(ph) { const th = ph * 2 * Math.PI, L = (off) => ({ a: 18 + 32 * Math.sin(th + off), k: 40 + 52 * Math.max(0, Math.sin(th + off + 1.1)) }); return { legs: [L(0), L(Math.PI)], neck: 42, tilt: 6, wing: 14 + 6 * Math.sin(th * 2), tail: 12 }; },
    // flying: wings beat between high up and below the body, legs trailing back, the train streaming behind (go gait "fly")
    fly(ph) { const th = ph * 2 * Math.PI; return { legs: BIRD_LEGS.tuck, neck: 14, head: 4, tilt: 4 - 3 * Math.sin(th), wing: 28 + 68 * Math.sin(th), tail: 6 + 3 * Math.sin(th + 1), fly: true, rise: 1.6 * Math.cos(th) }; },
    // flapping on the spot (before take-off, on a ridge): wings beating, little hops
    flap(ph) { const th = ph * 2 * Math.PI; return { legs: BIRD_LEGS.stand, neck: 62, tilt: -18, wing: 54 + 50 * Math.sin(th), tail: 10, hop: 2.4 * Math.max(0, Math.sin(th)) }; },
    call(ph) { const th = ph * 2 * Math.PI, p = BIRD_POSE.call(); p.beak = Math.sin(th) > -0.3 ? 1 : 0.1; p.neck = 86 + 4 * Math.sin(th); return p; },
  };
  BIRD_CYCLE.trot = BIRD_CYCLE.run; BIRD_CYCLE.sneak = BIRD_CYCLE.walk; BIRD_CYCLE.limp = BIRD_CYCLE.walk; BIRD_CYCLE.climb = BIRD_CYCLE.flap;
  function birdPose(pose) {
    if (!pose) return BIRD_POSE.stand();
    if (typeof pose === "string") return (BIRD_POSE[pose] || BIRD_POSE.stand)();
    if (!pose.legs || pose.legs.length !== 2) return BIRD_POSE.stand();
    return pose;
  }
  // the right pose / cycle tables for a species (stage.js): { sp, pose(p), cycle(name, strict) }
  function animalKit(species) {
    const sp = SPECIES[species] || SPECIES.sheep, b = !!sp.bird, C = b ? BIRD_CYCLE : ANIMAL_CYCLE;
    return { sp, bird: b, pose: b ? birdPose : animalPose, cycle: (name, strict) => C[name] || (strict ? null : C.walk) };
  }
  function birdFigure(F, spec, sp, g) {
    const body = spec.color || sp.body, ink = { stroke: INK, "stroke-linejoin": "round" };
    F.bird = true;
    F.shadow = el("ellipse", { cx: 0, cy: 0.5, rx: 13, ry: 2.2, fill: "#000", opacity: 0.2 }, g);
    const leg = () => el("path", { fill: "none", stroke: INK, "stroke-width": sp.lw, "stroke-linecap": "round", "stroke-linejoin": "round" }, g);
    F.farWing = el("path", { fill: sp.wingFar || "#1f5266", ...ink, "stroke-width": 1.1 }, g);
    F.farLeg = leg();
    F.train = el("path", { fill: sp.train, ...ink, "stroke-width": 1.3 }, g);
    F.rachis = el("path", { fill: "none", stroke: sp.spots === false ? "none" : "#5fb486", "stroke-width": 0.6, "stroke-linecap": "round" }, g);
    F.spots = (sp.spots === false ? [] : [0.36, 0.52, 0.66, 0.79, 0.91]).map(() => ({ o: el("circle", { r: 1.6, fill: "#d9a93a" }, g), i: el("circle", { r: 0.8, fill: "#16397a" }, g) }));
    F.neck = thick(g, body, sp.neckW + 2.2, sp.neckW);
    F.body = el("path", { fill: body, ...ink, "stroke-width": 1.6 }, g);
    F.nearLeg = leg();
    F.feet = el("path", { fill: "none", stroke: INK, "stroke-width": 1.3, "stroke-linecap": "round" }, g);
    F.wing = el("path", { fill: sp.wing, ...ink, "stroke-width": 1.1 }, g);
    F.head = el("g", {}, g);
    const h = el("g", {}, F.head);
    F.crest = el("g", {}, h);
    if (sp.crest !== false) [[-2.6, -7.2], [-1.2, -8], [0.4, -8], [1.8, -7.2]].forEach(([x, y]) => { el("path", { d: `M0,-2.4 L${x},${y}`, stroke: INK, "stroke-width": 0.55, "stroke-linecap": "round" }, F.crest); el("ellipse", { cx: x, cy: y - 0.4, rx: 0.75, ry: 0.95, fill: body, stroke: INK, "stroke-width": 0.45 }, F.crest); });
    F.beakLo = el("path", { d: "M2.5,0.5 L5.2,1 L2.4,1.7 Z", fill: "#cdb98f", ...ink, "stroke-width": 0.5 }, h);
    F.beakUp = el("path", { d: "M2.5,-1 L5.8,0.4 L2.6,0.8 Z", fill: "#cdb98f", ...ink, "stroke-width": 0.5 }, h);
    el("ellipse", { cx: 0, cy: 0, rx: 3.1, ry: 2.8, fill: sp.headFill || body, ...ink, "stroke-width": 1.1 }, h);
    if (sp.facePatch !== false) el("path", { d: "M-0.6,-0.5 C0.2,-1.7 2,-1.7 2.7,-0.6 C2,0.5 0.4,0.7 -0.6,-0.5 Z", fill: "#f4f1e8" }, h);
    F.eye = { p: el("ellipse", { cx: 1, cy: -0.55, rx: 0.62, ry: 0.7, fill: INK }, h) };
    if (sp.beak2) sp.beak2(F, h); // H2-E019: a bird's own beak / face (rook)
    return F;
  }
  function drawBird(F, st) {
    const sp = F.sp, ap = birdPose(st.pose), t = st.t || 0;
    const f = st.face === -1 ? -1 : 1, s = (st.s || 1) * (F.spec.height || 1);
    F.g.setAttribute("transform", `translate(${n2(st.x)},${n2(st.y)}) scale(${n2(f * s)},${n2(s)})`);
    if (st.alpha != null) F.g.setAttribute("opacity", n2(st.alpha));
    const tilt = (ap.tilt || 0) * D2R, cy = -(sp.legU + sp.legL) - sp.bh * 0.3, C = [0, cy], R = (p) => rotP(p, C, tilt);
    const hip = (i) => R([C[0] - 1 - i * 1.4, C[1] + sp.bh * 0.32]);
    const legs = [0, 1].map((i) => { const L = ap.legs[i] || { a: 0, k: 0 }, h = hip(i), k = add(h, polar(sp.legU, L.a * D2R)), ft = add(k, polar(sp.legL, (L.a - (L.k || 0)) * D2R)); return { h, k, ft }; });
    // ground: the lowest foot stands on the line (perched: the belly sits on it; flying: the actor's y = where the feet were)
    let dy = -Math.max(legs[0].ft[1], legs[1].ft[1]);
    if (ap.perch) dy = -R([C[0], C[1] + sp.bh / 2])[1] + 0.6;
    if (ap.fly) dy = (ap.rise || 0);
    dy -= ap.hop || 0;
    const S = (p) => [p[0], p[1] + dy];
    const legD = (L) => `M${P(S(L.h))} L${P(S(L.k))} L${P(S(L.ft))}`;
    F.farLeg.setAttribute("d", ap.perch ? "" : legD(legs[1])); F.nearLeg.setAttribute("d", ap.perch ? "" : legD(legs[0]));
    F.feet.setAttribute("d", ap.perch || ap.fly ? "" : legs.map((L) => { const p = S(L.ft); return `M${n2(p[0] - 1.4)},${n2(p[1])} L${n2(p[0] + 3)},${n2(p[1])}`; }).join(" "));
    // body: a teardrop, round breast forward, tapering to the rump
    const w = sp.bl / 2, hh = sp.bh / 2, q = (x, y) => P(S(R([C[0] + x, C[1] + y])));
    F.body.setAttribute("d", `M${q(w, 0)} C${q(w, -hh * 1.1)} ${q(w * 0.2, -hh * 1.25)} ${q(-w * 0.4, -hh)} C${q(-w * 0.8, -hh * 0.8)} ${q(-w * 1.1, -hh * 0.35)} ${q(-w * 1.1, 0)} C${q(-w * 1.1, hh * 0.4)} ${q(-w * 0.6, hh)} ${q(0, hh)} C${q(w * 0.6, hh)} ${q(w, hh * 0.7)} ${q(w, 0)} Z`);
    // train: a long tapering leaf from the rump; rests on the ground unless `tail` sets its angle
    const B = S(R([C[0] - w * 0.84, C[1] - hh * 0.1])), Lt = sp.trainLen;
    let ang;
    if (ap.tail != null) ang = (ap.tail + 1.2 * Math.sin(t * 1.3 + hash(F.id) % 5)) * D2R;
    else if (sp.tailAng != null) ang = (sp.tailAng + 4 * Math.sin(t * 1.6 + hash(F.id) % 5)) * D2R; // animals 41: a hen's tail held up
    else { const hgt = Math.max(0, -B[1]); ang = Math.asin(Math.min(0.95, hgt / Lt)); }
    const T = [B[0] - Lt * Math.cos(ang), B[1] + Lt * Math.sin(ang)];
    const dv = sub(T, B), Ld = Math.hypot(dv[0], dv[1]) || 1, nrm = [dv[1] / Ld, -dv[0] / Ld]; // nrm points up for a backward train
    const sag = ap.tail != null ? 2.4 : -2.2, Q = add(lerpP(B, T, 0.5), mul(nrm, sag));
    const at = (u) => add(add(mul(B, (1 - u) * (1 - u)), mul(Q, 2 * (1 - u) * u)), mul(T, u * u));
    const wid = (u) => (1.6 + 3.6 * Math.sin(Math.PI * Math.pow(u, 0.75)) * (1 - 0.35 * u)) * (sp.trainW || 1);
    const N = 14, up = [], dn = [];
    for (let i = 0; i <= N; i++) { const u = i / N, p = at(u), p2 = at(Math.min(1, u + 0.02)), d2 = sub(p2, at(Math.max(0, u - 0.02))), l2 = Math.hypot(d2[0], d2[1]) || 1, nn = [d2[1] / l2, -d2[0] / l2], wv = wid(u); up.push(add(p, mul(nn, wv))); dn.push(add(p, mul(nn, -wv))); }
    const tip = add(T, mul(dv, 2.2 / Ld));
    F.train.setAttribute("d", `M${up.map(P).join(" L")} Q${P(tip)} ${P(dn[N])} L${dn.slice().reverse().map(P).join(" L")} Z`);
    F.rachis.setAttribute("d", `M${P(at(0.08))} Q${P(Q)} ${P(at(0.94))}`);
    F.spots.forEach((sp2, k) => { const u = [0.36, 0.52, 0.66, 0.79, 0.91][k], p = at(u), r = 0.75 + 0.55 * u; sp2.o.setAttribute("cx", n2(p[0])); sp2.o.setAttribute("cy", n2(p[1])); sp2.o.setAttribute("r", n2(r * 1.6)); sp2.i.setAttribute("cx", n2(p[0])); sp2.i.setAttribute("cy", n2(p[1])); sp2.i.setAttribute("r", n2(r * 0.8)); });
    // wings: one shape pivoting at the shoulder — folded (0) it lies along the body, beating it swings up and down
    const Wp = S(R([C[0] + w * 0.4, C[1] - hh * 0.55])), wa = ap.wing || 0;
    const open = Math.abs(wa) > 12 || !!ap.fly, wingD = (dx, dyy, deg) => { const c = add(Wp, [dx, dyy]), a = (deg + (ap.tilt || 0)) * D2R, pt = (x, y) => P(add(c, rotP([x, y], [0, 0], a)));
      return open ? `M${pt(0, -2.2)} C${pt(-6, -5.6)} ${pt(-14, -6.6)} ${pt(-20, -5)} L${pt(-23.6, -3.8)} L${pt(-20.8, -2)} L${pt(-24, -0.4)} L${pt(-20.8, 1.2)} L${pt(-23, 3)} L${pt(-19.6, 3.6)} L${pt(-20.6, 5.4)} C${pt(-14, 6.4)} ${pt(-6, 5.6)} ${pt(0, 3.2)} Z`
        : `M${pt(0, -1.6)} C${pt(-6, -3.8)} ${pt(-13, -3.8)} ${pt(-19, -1.2)} L${pt(-17.4, 0.2)} L${pt(-19.2, 1.4)} L${pt(-16.8, 2)} L${pt(-17.8, 3.2)} C${pt(-12, 4.2)} ${pt(-5, 3.6)} ${pt(0, 2.2)} Z`; };
    F.wing.setAttribute("d", wingD(0, 0, wa));
    F.farWing.setAttribute("d", open ? wingD(1.6, -1, wa + 24) : "");
    // neck + head
    const nb = S(R([C[0] + w * 0.72, C[1] - hh * 0.55])), na = ((ap.neck ?? 74) + 1.5 * Math.sin(t * 1.7 + hash(F.id) % 5)) * D2R, nl = sp.neckLen;
    const hc = [nb[0] + nl * Math.cos(na), nb[1] - nl * Math.sin(na)];
    const ctl = add(lerpP(nb, hc, 0.5), mul([-Math.sin(na), -Math.cos(na)], 2));
    setD(F.neck, `M${P(nb)} Q${P(ctl)} ${P(hc)}`);
    const hr = ap.head != null ? ap.head : Math.max(-10, Math.min(78, -((ap.neck ?? 74) - 40) * 0.7));
    F.head.setAttribute("transform", `translate(${P(hc)}) rotate(${n2(hr)})${ap.turn ? " scale(-1,1)" : ""}`);
    const bk = clamp01(ap.beak || 0);
    F.beakUp.setAttribute("transform", `rotate(${n2(-24 * bk)} 2.5 0)`); F.beakLo.setAttribute("transform", `rotate(${n2(30 * bk)} 2.5 0.8)`);
    const bl = blink(F.id, t); F.eye.p.setAttribute("ry", n2(0.7 * (1 - bl * 0.9)));
    const feetX = (S(legs[0].ft)[0] + S(legs[1].ft)[0]) / 2;
    F.shadow.setAttribute("cx", n2(feetX - 6)); F.shadow.setAttribute("opacity", st.noShadow || ap.fly || ap.perch ? 0 : 0.2);
    F.headPt = hc;
    return null;
  }


  // ---------------------------------------------------------------- expressions
  const EXPR = {
    neutral: { eyes: "dot" }, alert: { eyes: "dot", gaze: [0.8, -0.2] }, scared: { eyes: "wide" }, terrified: { eyes: "wide", mouth: "open" },
    worried: { eyes: "tired", gaze: [0.4, 0.4] }, sad: { eyes: "tired", gaze: [0, 0.8] }, crying: { eyes: "closed", tear: 1 }, happy: { eyes: "happy" },
    relieved: { eyes: "happy", gaze: [0, -0.2] }, determined: { eyes: "squint" }, tired: { eyes: "tired" }, sleeping: { eyes: "closed", zz: 1 }, eyes_closed: { eyes: "closed" },
    shout: { eyes: "squint", mouth: "open" }, talk: { eyes: "dot", mouth: "talk", talk: 0.7 }, zombie: { eyes: "blank", mouth: "zombie" },
  };
  // deterministic blink: 0 open … 1 shut
  function blink(id, t) { const h = hash(id), per = 3.1 + (h % 1000) / 1000 * 2.4, off = ((h >>> 10) % 1000) / 1000 * per, u = (t + off) % per; return u < 0.14 ? Math.sin((u / 0.14) * Math.PI) : 0; }

  // ---------------------------------------------------------------- figure
  // tiny 7-segment digits for badges: "9" → stroke path centred at (cx, cy), height h, width squashed by k
  const SEG = { 0: "abcdef", 1: "bc", 2: "abged", 3: "abgcd", 4: "fgbc", 5: "afgcd", 6: "afgedc", 7: "abc", 8: "abcdefg", 9: "abcdfg" };
  function digitsPath(str, cx, cy, h, k) {
    const w = h * 0.55 * k, gap = h * 0.18 * k, n = str.length, tot = n * w + (n - 1) * gap;
    let d = "";
    [...str].forEach((ch, i) => {
      const x0 = cx - tot / 2 + i * (w + gap), y0 = cy - h / 2, ym = cy, y1 = cy + h / 2, x1 = x0 + w;
      const segs = { a: [x0, y0, x1, y0], b: [x1, y0, x1, ym], c: [x1, ym, x1, y1], d: [x0, y1, x1, y1], e: [x0, ym, x0, y1], f: [x0, y0, x0, ym], g: [x0, ym, x1, ym] };
      for (const sg of SEG[ch] || "") { const [a, b, c, e] = segs[sg]; d += `M${n2(a)},${n2(b)} L${n2(c)},${n2(e)} `; }
    });
    return d.trim();
  }
  function figure(svg, spec, opts) {
    opts = opts || {};
    if (spec.kind === "animal") return animalFigure(svg, spec, opts);
    const g = el("g", { class: "h2-fig" }, svg);
    const F = { spec, g, id: spec.id + (opts.tag || ""), view: null, prop: null };
    const lw = spec.line || 2.6;
    const zombie = spec.kind === "zombie";
    F.shadow = el("ellipse", { cx: 0, cy: 0.5, rx: 10, ry: 2.4, fill: "#000", opacity: 0.2 }, g);
    F.underG = el("g", {}, g);
    F.under = el("path", { fill: spec.hair?.color || INK, stroke: INK, "stroke-width": 1.3, "stroke-linejoin": "round" }, F.underG);
    // H2-E014: hair `streak` (a lock of another colour, e.g. a white streak: hair { style, color, streak: "#f2f0ea" }) — the
    // style's `streak: { side, front, back, under: { side, front, back } }` filled shapes, over the hair / over the under mass
    F.underStreak = el("path", { fill: spec.hair?.streak || "none", stroke: "none" }, F.underG);
    // H2-E022: strand lines on the under mass (long_braid's plait pinches in side view)
    F.underLines = el("path", { fill: "none", stroke: INK, "stroke-width": 0.75, "stroke-linecap": "round", "stroke-linejoin": "round", opacity: 0.45 }, F.underG);
    F.halo = spec.halo ? el("path", { fill: "none", stroke: spec.halo, "stroke-width": lw + 2.6, "stroke-linecap": "round", "stroke-linejoin": "round", opacity: 0.6 }, g) : null;
    F.body = el("path", { fill: "none", stroke: INK, "stroke-width": lw, "stroke-linecap": "round", "stroke-linejoin": "round" }, g);
    F.fingers = zombie ? el("path", { fill: "none", stroke: INK, "stroke-width": 1.1, "stroke-linecap": "round" }, g) : null;
    F.acc = (spec.body || []).map((a) => { const gg = el("g", {}, g); return { a, def: BODY[a.type], o: BODY[a.type].make(F, a, gg), g: gg }; });
    F.hands = [el("circle", { r: 1.7, fill: INK }, g), el("circle", { r: 1.7, fill: INK }, g)];
    // H2-E028: body items with `lockArm(J, entry)` (arm_sling) pin one arm whatever the pose / cycle says (a copy of J: shared joints stay untouched)
    { const locks = F.acc.filter((x) => x.def.lockArm); if (locks.length) F.armLock = (J0) => { const K = { ...J0, elbow: [...J0.elbow], hand: [...J0.hand] }; locks.forEach((x) => x.def.lockArm(K, x.a, F)); return K; }; } // H2-SP01 A: lockArm also gets the figure (what it holds)
    F.acc.filter((x) => x.def.over).forEach((x) => g.appendChild(x.g));
    F.acc.filter((x) => x.def.behind).forEach((x) => g.insertBefore(x.g, F.halo || F.body)); // COMBAT: a slung rifle sits behind the body line
    // freeArm (H2-E014 rev 7): one arm redrawn over the body items — an arm ripped out from under a blanket / strap
    F.armTop = el("path", { fill: "none", stroke: INK, "stroke-width": lw, "stroke-linecap": "round", "stroke-linejoin": "round" }, g);
    F.armTopHand = el("circle", { r: 1.7, fill: INK, opacity: 0 }, g);
    F.propG = el("g", {}, g);
    F.head = el("g", {}, g);
    F.headC = el("circle", { r: L.head, fill: spec.head?.fill || "#ffffff", stroke: INK, "stroke-width": 2.2 }, F.head);
    F.face = el("g", {}, F.head);
    F.eyes = [0, 1].map(() => { const e = el("g", {}, F.face); return { g: e, shape: el("path", {}, e), pupil: el("ellipse", { rx: 0.95, ry: 1.3, fill: INK }, e) }; });
    // on a beard the dark mouth needs a skin-coloured opening round it to read (engine pass 5, 2026-10-21); every facewear
    // drawn under the face (`under`: beard, moustache) gives its own margin `patch: [dx, dy]` round the mouth (the largest wins)
    const patches = (spec.face || []).map((w) => FACEWEAR[w.type]?.patch).filter(Boolean);
    F.mouthPatch = patches.length ? [Math.max(...patches.map((p) => p[0])), Math.max(...patches.map((p) => p[1]))] : null;
    F.mouthBg = F.mouthPatch ? el("path", { fill: spec.head?.fill || "#ffffff", stroke: "none" }, F.face) : null;
    F.mouthDy = Math.max(0, ...(spec.face || []).map((w) => FACEWEAR[w.type]?.mouthDy || 0)); // a moustache lowers the mouth a little
    F.mouth = el("path", { fill: INK }, F.face);
    F.tears = el("path", { fill: "#9fd3f0", stroke: INK, "stroke-width": 0.6 }, F.face);
    F.sweat = el("path", { d: "M0,-3 C1.6,-0.6 2.2,0.8 2.2,1.6 A2.2,2.2 0 1 1 -2.2,1.6 C-2.2,0.8 -1.6,-0.6 0,-3 Z", fill: "#9fd3f0", stroke: INK, "stroke-width": 0.7, opacity: 0 }, F.head);
    const hairStroke = HAIR[spec.hair?.style || "bald"]?.stroke;
    F.hair = el("path", { fill: hairStroke ? "none" : spec.hair?.color || INK, stroke: hairStroke ? spec.hair?.color || INK : INK, "stroke-width": hairStroke ? 1.1 : 1.4, "stroke-linejoin": "round", "stroke-linecap": "round" }, F.head);
    // H2-E026 fix (back view only): the lower back of the head filled with the hair colour (no outline, inside the head ring), so
    // the white crescent under a short hair hem no longer reads as a grin from behind; empty in side / front views
    F.hairNape = hairStroke ? null : el("path", { fill: spec.hair?.color || INK, stroke: "none" }, F.head);
    F.hairStreak = el("path", { fill: spec.hair?.streak || "none", stroke: "none" }, F.head);
    F.hairLines = el("path", { fill: "none", stroke: INK, "stroke-width": 0.75, "stroke-linecap": "round", "stroke-linejoin": "round", opacity: 0.45 }, F.head);
    // H2-E014: a style's `gloss: { side, front, back }` = soft white sheen strokes (glossy hair, the lighter faded sides of a fade)
    F.hairGloss = el("path", { fill: "none", stroke: "#ffffff", "stroke-width": 0.8, "stroke-linecap": "round", "stroke-linejoin": "round", opacity: 0.3 }, F.head);
    // H2-E030 engine pass A: a style's `curls: { side|front|back: [{ d, p }] }` = loose curls drawn OVER the head (temple ringlets),
    // one path each, swinging about its root p (motion 3). Created only for such a style (other figures are unchanged)
    { const hcl = HAIR[spec.hair?.style || "bald"]?.curls; if (hcl) F.hairCurls = Array.from({ length: Math.max(...["side", "front", "back"].map((v) => (hcl[v] || []).length)) }, () => el("path", { fill: spec.hair?.color || INK, stroke: INK, "stroke-width": 0.9, "stroke-linejoin": "round" }, F.head)); }
    // sweat (H2-E010 rev 2): up to three small beads that form on the brow / temple, swell, run down the side of the face and
    // fade — each on its own clock, offset per figure; drawn over the hair fringe. The old single drop element stays hidden.
    F.sweatDrops = [0, 1, 2].map(() => ({ d: el("path", { d: "M0,-2.3 C0.85,-1 1.4,0 1.4,0.85 A1.4,1.4 0 1 1 -1.4,0.85 C-1.4,0 -0.85,-1 0,-2.3 Z", fill: "#cdeefc", stroke: "#3f86ad", "stroke-width": 0.45, "stroke-linejoin": "round", opacity: 0 }, F.head), hl: el("ellipse", { rx: 0.35, ry: 0.5, fill: "#ffffff", opacity: 0 }, F.head) }));
    // headwear decorations (fire helmet shield) and badge digits, drawn over the headwear
    F.wearDeco = [];
    F.wearPost = () => (spec.headwear || []).forEach((w) => {
      const dd = HEADWEAR[w.type].deco;
      if (!dd || !(w.shield || w.badge)) return; // look rule 5.9: plain by default, no shield/badge
      F.wearDeco.push({ w, dd, sh: el("path", { fill: w.shield || "#f3efe4", stroke: INK, "stroke-width": 1, "stroke-linejoin": "round" }, F.head), num: w.badge ? el("path", { fill: "none", stroke: w.badgeColor || INK, "stroke-width": 0.75, "stroke-linecap": "round", "stroke-linejoin": "round" }, F.head) : null });
    });
    // H2-E013: a headwear entry may set `fillRule` ("nonzero" for overlapping parts: aviator lenses) and `opacity` (a translucent
    // hairnet; the cast entry's own `opacity` wins)
    F.wear = (spec.headwear || []).map((w) => { const hw = HEADWEAR[w.type], p = el("path", { fill: w.type === "headtorch" ? "#2c3034" : w.color || hw.fill || "#666", stroke: INK, "stroke-width": w.type === "headtorch" ? 1.2 : hw.strokeW ?? 1.3, "stroke-linejoin": "round", "fill-rule": hw.fillRule || "evenodd" }, F.head); if (hw.opacity != null || w.opacity != null) p.setAttribute("fill-opacity", w.opacity ?? hw.opacity); return p; });
    // two-colour hats (H2-E006 captain_cap): the `band` path (band + peak) sits right over its own crown, under later headwear.
    // H2-E013: its colour = the entry's `band`, else the entry field named by `bandKey` (aviators: `lens`), else `bandFill`
    // ("same" = the headwear's own colour, opaque: the hairnet's elastic edge), else near-black
    F.wearBand = (spec.headwear || []).map((w, i) => { const hw = HEADWEAR[w.type]; if (!hw.band) return null; const bf = w.band || (hw.bandKey && w[hw.bandKey]) || (hw.bandFill === "same" ? w.color || hw.fill : hw.bandFill) || "#1c1c1e"; return F.head.insertBefore(el("path", { fill: bf, stroke: INK, "stroke-width": hw.bandW ?? 1.2, "stroke-linejoin": "round" }), F.wear[i + 1] || null); });
    // a third colour (H2-E011 conductor_cap): the `peak` path (glossy black by default, `peak` = its colour) + a `peakHi` shine stroke.
    // H2-E013: `peakFill` (default colour), thin stroke `lines` (hairnet mesh, helmet chin strap: `lineColor` / `lineW` / `lineOpacity`,
    // the cast entry's `lineColor` wins) and a `peakHi` without a peak (`hiColor`, `hiW`: the aviators' lens glint)
    F.wearPeak = (spec.headwear || []).map((w, i) => {
      const hw = HEADWEAR[w.type], ref = F.wear[i + 1] || null;
      if (!hw.peak && !hw.peakHi && !hw.lines) return null;
      const ins = (e) => F.head.insertBefore(e, ref);
      return {
        e: hw.peak ? ins(el("path", { fill: w.peak || hw.peakFill || "#18181a", stroke: INK, "stroke-width": 1.2, "stroke-linejoin": "round" })) : null,
        ln: hw.lines ? ins(el("path", { fill: "none", stroke: w.lineColor || hw.lineColor || INK, "stroke-width": hw.lineW || 0.5, opacity: hw.lineOpacity ?? 0.85, "stroke-linecap": "round", "stroke-linejoin": "round" })) : null,
        hi: hw.peakHi ? ins(el("path", { fill: "none", stroke: hw.hiColor || "#8a8a92", "stroke-width": hw.hiW || 0.6, "stroke-linecap": "round" })) : null,
      };
    });
    F.wearPost();
    (spec.headwear || []).forEach((w, i) => { const hw = HEADWEAR[w.type]; if (hw && hw.init) hw.init(F, w, i); }); // H2-E032 A: headwear init hooks (combat_helmet night goggles); per-frame work goes to F.hooks
    F.facewear =(spec.face || []).map((w) => el("path", { fill: w.type === "mask" ? w.color || "#cfe6f2" : FACEWEAR[w.type]?.fill ? w.color || FACEWEAR[w.type].fill : "none", stroke: FACEWEAR[w.type]?.strokeW === 0 ? "none" : INK, "stroke-width": FACEWEAR[w.type]?.strokeW ?? 0.9, "stroke-linejoin": "round" }, F.head));
    // a beard / moustache (`under`) sits under the face (eyes, talking mouth) — other facewear (glasses, mask) stays on top
    F.facewear.forEach((p, i) => { if (FACEWEAR[spec.face[i].type]?.under) F.head.insertBefore(p, F.face); });
    // H2-E019: facewear hooks — `strokeW` (outline width, 0 = none), init(path, entry, F) once here, frame(…) every frame in draw()
    F.facewear.forEach((p, i) => { const fw = FACEWEAR[spec.face[i].type]; if (fw && fw.init) fw.init(p, spec.face[i], F); });
    F.zz = el("path", { fill: "none", stroke: "#f3efe4", "stroke-width": 1.2, "stroke-linecap": "round", "stroke-linejoin": "round", opacity: 0 }, g);
    if (opts.prop) setProp(F, opts.prop);
    return F;
  }
  function setProp(F, prop) {
    // same prop again: keep its drawing, take the new hand / rot / scale / upright (a crook that swings, a key turned)
    // (a drawing option such as the hammer's `wrapped` cloth redraws it)
    // (H2-E014: the umbrella's `open` and the water drum's `back` redraw too)
    // (H2-E017: the gimbal phone`s `off` = dark screen redraws too)
    // (H2-E022: the crossbow's `empty` (bolt shot, string released) and the flight helmet's `up` (visor raised) redraw too)
    if (F.prop && F.prop.type === (prop && prop.type) && ["wrapped", "open", "back", "off", "empty", "up", "cracked", "lying", "hooked", "e32fwd", "broken", "worn", "wrap"].every((k) => !!F.prop[k] === !!prop[k]) && (F.prop.wood || "") === (prop.wood || "") /* H2-E031 A: a bat breaking / another wood / the fox head taken off redraws */ && (F.prop.screen || "") === (prop.screen || "") && (F.prop.kind || "") === (prop.kind || "") && (F.prop.badge_light || "") === (prop.badge_light || "") /* H2-E033 O: the guard pistol LED */ && (F.prop.span ?? null) === (prop.span ?? null) && !!F.prop.latched === !!prop.latched /* archery 2026-11-23: the crossbow being spanned */) { Object.assign(F.prop, prop, { g: F.prop.g }); return; }
    if (F.prop && F.prop.g.__front && F.prop.g.__front.parentNode) F.prop.g.__front.parentNode.removeChild(F.prop.g.__front); // H2-E024: a bow's front layer (string, nocked arrow) sits outside propG
    while (F.propG.firstChild) F.propG.removeChild(F.propG.firstChild);
    F.prop = prop ? { ...prop, g: el("g", {}, F.propG) } : null;
    if (F.prop) PROPS[prop.type](F.prop.g, prop);
  }
  function setView(F, view) {
    if (F.view === view) return;
    F.view = view;
    const s = F.spec, h = HAIR[s.hair?.style || "bald"] || HAIR.bald;
    const napeOff = view === "back" && s.hairNape === false; // H2-E028 fix: `hairNape: false` = no hair seen from behind (short hair under a hard hat): the head stays white
    F.hair.setAttribute("d", napeOff ? "" : h[view] || "");
    if (F.hairNape) F.hairNape.setAttribute("d", view === "back" && h.back && s.hairNape !== false && !["bald", "comb_over", "wispy"].includes(s.hair?.style) ? /* H2-E028 fix: cast `hairNape: false` keeps the back of the head white (a hard hat over short hair) */ "M-8.13,-4 A9.05,9.05 0 1,0 8.13,-4 Z" : "");
    F.hairLines.setAttribute("d", napeOff ? "" : (h.lines && h.lines[view]) || "");
    F.hairGloss.setAttribute("d", (h.gloss && h.gloss[view]) || "");
    if (F.hairCurls) { const cl = (h.curls && h.curls[view]) || []; F.hairCurls.forEach((p, i) => p.setAttribute("d", napeOff ? "" : (cl[i] && cl[i].d) || "")); } // H2-E030 A: temple curls
    F.hairStreak.setAttribute("d", (s.hair?.streak && h.streak && h.streak[view]) || "");
    F.underStreak.setAttribute("d", (s.hair?.streak && h.streak && h.streak.under && h.streak.under[view]) || "");
    F.underLines.setAttribute("d", (h.underLines && h.underLines[view]) || "");
    F.under.setAttribute("d", (h.under && h.under[view]) || ((s.headwear || []).map((w) => HEADWEAR[w.type].under?.[view] || "").join(" ")));
    if ((s.headwear || []).some((w) => HEADWEAR[w.type].under)) F.under.setAttribute("fill", (s.headwear.find((w) => HEADWEAR[w.type].under) || {}).color || INK);
    // H2-E013: `byHair: { <hair style>: { side, front, back, band?, lines? … } }` = another cut of the same headwear over that hair
    // (the hairnet over a top bun); any part it leaves out comes from the headwear itself
    // H2-E022: `opts: { <flag>: { …parts } }` = another state of the same headwear chosen by a truthy entry field (flight_helmet
    // `up: true` = the visor raised on the brow)
    const hwOf = (i) => { const w = s.headwear[i], hw = HEADWEAR[w.type], bh = hw.byHair && hw.byHair[s.hair?.style || "bald"], op = hw.opts ? Object.keys(hw.opts).filter((k) => w[k]).map((k) => hw.opts[k]) : []; return bh || op.length ? Object.assign({}, hw, bh || {}, ...op) : hw; };
    F.wear.forEach((p, i) => p.setAttribute("d", hwOf(i)[view] || ""));
    (F.wearBand || []).forEach((p, i) => p && p.setAttribute("d", hwOf(i).band[view] || ""));
    (F.wearPeak || []).forEach((p, i) => { if (!p) return; const hw = hwOf(i); if (p.e) p.e.setAttribute("d", hw.peak[view] || ""); if (p.ln) p.ln.setAttribute("d", (hw.lines && hw.lines[view]) || ""); if (p.hi) p.hi.setAttribute("d", (hw.peakHi && hw.peakHi[view]) || ""); });
    F.wearDeco.forEach((x) => {
      x.sh.setAttribute("d", x.dd[view] || "");
      const b = x.dd.badge?.[view];
      if (x.num) x.num.setAttribute("d", b ? digitsPath(String(x.w.badge), b[0], b[1], 3.4 * b[2], b[2]) : "");
    });
    F.facewear.forEach((p, i) => { const fw = FACEWEAR[s.face[i].type], src = s.face[i].thin && fw.thin ? fw.thin : s.face[i].handlebar && fw.handlebar ? fw.handlebar : fw; p.setAttribute("d", src[view] || ""); });
    F.face.setAttribute("opacity", view === "back" ? 0 : 1);
  }

  // eye shape for one state at (cx, cy); returns {d, fill, stroke, pupil}
  function eyeShape(st, cx, cy, far, closedness) {
    const k = far ? 0.88 : 1;
    if (closedness > 0.55 && ["dot", "wide", "squint", "tired"].includes(st)) st = "closed";
    switch (st) {
      case "wide": return { d: ell(cx, cy, 2.5 * k, 3), fill: "#fff", stroke: 0.8, pupil: true };
      case "closed": return { d: `M${n2(cx - 1.7 * k)},${n2(cy + 0.2)} Q${n2(cx)},${n2(cy + 1.3)} ${n2(cx + 1.7 * k)},${n2(cy + 0.2)}`, fill: "none", stroke: 1.1 };
      case "happy": return { d: `M${n2(cx - 1.8 * k)},${n2(cy + 0.8)} Q${n2(cx)},${n2(cy - 1.5)} ${n2(cx + 1.8 * k)},${n2(cy + 0.8)}`, fill: "none", stroke: 1.1 };
      case "tired": return { d: `M${n2(cx - 1.45 * k)},${n2(cy - 0.2)} A${n2(1.45 * k)},1.7 0 0 0 ${n2(cx + 1.45 * k)},${n2(cy - 0.2)} Z`, fill: INK, stroke: 0 };
      case "squint": return { d: ell(cx, cy, 1.6 * k, 0.85), fill: INK, stroke: 0 };
      case "blank": return { d: ell(cx, cy, (far ? 2.1 : 2.4), (far ? 2.1 : 2.4)), fill: "#f4f6f2", stroke: 0.9 };
      default: return { d: ell(cx, cy, 1.3 * k, 1.8 * (1 - 0.8 * clamp01(closedness * 1.8))), fill: INK, stroke: 0 };
    }
  }

  // draw(F, {x, y, s, face:+1/-1, pose|joints, expr, t, prop, alpha})
  // secondary motion of hanging hair (motion 3, 2026-11-07): st.sec from stage.js (s = lag/stream deg, b = footfall bounce deg,
  // w = stride swish deg for front/back views). Swing amount per style (a ponytail swings fully, long hair worn down a little);
  // the pivot = where the style's `under` path starts (the tie). Side view: gravity pulls the hanging part back toward
  // straight down when the head pitches (a bow, a crouch), fading out for a body lying down. ±40° at most.
  const HAIR_SWING = { ponytail: 1, high_ponytail: 1, low_ponytail: 0.9, long_braid: 0.8, long_plait: 0.8, dutch_plait: 0.8, twin_braids: 0.7,
    long_straggly: 0.5, long_dreads: 0.5, long_wavy: 0.45, long_straight: 0.45, mullet: 0.35 };
  const HAIR_PIVOT = {};
  // carried hanging below the hand by a handle / strap (motion 3 swing; a prop's `swing: false` keeps it still)
  const PROP_HANG = new Set(["cool_bag", "paint_tin", "satchel", "jerrycan", "fuel_can", "shopping_bag", "bucket", "bucket_full", "bottle_case", "hand_bell",
    "lunch_box", "cello_case", "kit_bag", "book_bag_held", "lantern", "signal_lamp", "oat_bag", "doctor_bag", "briefcase", "ammo_can", "sports_bag", "bin_bag",
    "champagne_bucket", "iron_keys", "watch", "evidence_bag", "throw_bag", "sack"]);
  function hairSwing(F, view, J, sec) {
    const style = F.spec.hair?.style, h = HAIR[style];
    if (!h || !h.under || !h.under[view]) return null;
    const amp = HAIR_SWING[style] ?? 0.4, key = style + ":" + view;
    if (!HAIR_PIVOT[key]) { const m = /M\s*(-?[\d.]+)[ ,]+(-?[\d.]+)/.exec(h.under[view]); HAIR_PIVOT[key] = m ? (view === "side" ? [+m[1], +m[2]] : [0, +m[2]]) : [0, -4]; }
    let ang;
    if (view === "side") {
      const ha = J.head.ang, fade = 1 - clamp01((Math.abs(ha) - 55) / 35);
      ang = amp * ((sec.s || 0) + (sec.b || 0)) - (0.45 + 0.4 * clamp01((Math.abs(ha) - 20) / 40)) * ha * fade; // gravity grows with the bend
    } else ang = amp * (sec.w || 0) * (view === "back" ? 1 : -1);
    ang = Math.max(-40, Math.min(40, ang));
    return Math.abs(ang) < 0.05 ? null : { ang, p: HAIR_PIVOT[key] };
  }
  let H2_E016A = null; // H2-E016 engine pass A (the two-hand hold) — set in its block
  function draw(F, st) {
    if (F.animal) return drawAnimal(F, st);
    const view = (st.pose && st.pose.view) || (st.joints && st.joints.view) || "side";
    setView(F, view);
    let J = st.joints || joints(st.pose);
    if (F.armLock && st.prop !== undefined) setProp(F, st.prop); // H2-SP01 A: a lockArm may read what the figure holds — set it first
    if (F.armLock) J = F.armLock(J); // H2-E028: a body item that holds an arm (arm_sling) overrides the pose / cycle for that arm
    if (H2_E016A) J = H2_E016A.pre(F, J, st); // H2-E016 pass A: the two-hand hold (coupling pin, flanged mace, track bar) — inert for every other prop
    F.J = J;
    const f = st.face === -1 ? -1 : 1, s = (st.s || 1) * (F.spec.height || 1);
    F.g.setAttribute("transform", `translate(${n2(st.x)},${n2(st.y)}) scale(${n2(f * s)},${n2(s)})`);
    F._xy = [st.x, st.y, f, s]; // motion 29: where / how big it was drawn this frame (the M29 light reads it; no DOM change)
    if (st.alpha != null) F.g.setAttribute("opacity", n2(st.alpha));
    let d = `M${P(J.hip)} L${P(J.neck)}`;
    for (let i = 0; i < 2; i++) d += ` M${P(J.hip)} L${P(J.knee[i])} L${P(J.foot[i])} L${P(J.toe[i])}`;
    for (let i = 0; i < 2; i++) d += ` M${P(J.sh)} L${P(J.elbow[i])} L${P(J.hand[i])}`;
    F.body.setAttribute("d", d);
    if (F.halo) F.halo.setAttribute("d", d);
    F.hands.forEach((h, i) => { h.setAttribute("cx", n2(J.hand[i][0])); h.setAttribute("cy", n2(J.hand[i][1])); });
    if (F.armTop && st.freeArm === "both") { // H2-E026 fixes: both arms over the body items (clapping in front of a dress)
      F.armTop.setAttribute("d", [0, 1].map((i) => `M${P(J.sh)} L${P(J.elbow[i])} L${P(J.hand[i])} M${P(J.hand[i])} l0,0`).join(" ")); F.armTopHand.setAttribute("cx", n2(J.hand[1][0])); F.armTopHand.setAttribute("cy", n2(J.hand[1][1])); F.armTopHand.setAttribute("opacity", 1);
    } else if (F.armTop) { const fa = st.freeArm; if (fa === 0 || fa === 1) { F.armTop.setAttribute("d", `M${P(J.sh)} L${P(J.elbow[fa])} L${P(J.hand[fa])}`); F.armTopHand.setAttribute("cx", n2(J.hand[fa][0])); F.armTopHand.setAttribute("cy", n2(J.hand[fa][1])); F.armTopHand.setAttribute("opacity", 1); } else { F.armTop.setAttribute("d", ""); F.armTopHand.setAttribute("opacity", 0); } }
    const minY = Math.min(J.foot[0][1], J.foot[1][1], J.hip[1] + 4);
    F.shadow.setAttribute("cx", n2((J.foot[0][0] + J.foot[1][0]) / 2)); F.shadow.setAttribute("opacity", st.noShadow || J.air ? 0 : n2(0.2 * clamp01(1 - Math.max(0, -minY - 2) / 30)));
    if (F._shRot) { F.shadow.removeAttribute("transform"); F._shRot = false; } // heapfix 2026-11-20 (stage lieShadow18)
    if (J.squash) { // ground-fight kit: a body lying along the depth — its shadow runs the length of it on the floor (head → feet)
      const ys = [J.head.c[1], ...J.foot.map((q) => q[1])], y0 = Math.min(...ys), y1 = Math.max(...ys);
      F.shadow.setAttribute("cx", n2(J.head.c[0])); F.shadow.setAttribute("cy", n2((y0 + y1) / 2 + 2)); F.shadow.setAttribute("rx", 12); F.shadow.setAttribute("ry", n2((y1 - y0) / 2 + 5)); F.shadow.setAttribute("opacity", st.noShadow ? 0 : 0.3); F._shSq = true;
    } else if (F._shSq) { F.shadow.setAttribute("cy", 0.5); F.shadow.setAttribute("rx", 10); F.shadow.setAttribute("ry", 2.4); F._shSq = false; }
    if (F.fingers) {
      let fd = "";
      for (let i = 0; i < 2; i++) { const h = J.hand[i], e = J.elbow[i], ang = Math.atan2(h[1] - e[1], h[0] - e[0]); for (const k of [-0.45, 0, 0.45]) fd += ` M${P(h)} l${n2(5 * Math.cos(ang + k))},${n2(5 * Math.sin(ang + k) + 1.4)}`; }
      F.fingers.setAttribute("d", fd);
    }
    if (st.prop !== undefined) setProp(F, st.prop); // COMBAT: before the body items (a slung rifle hides while one is in hand)
    if (st.prop2 !== undefined) cqbSetProp2(F, st.prop2); else if (F.cqbSt && F.cqbSt.prop2 !== undefined) cqbSetProp2(F, F.cqbSt.prop2); // H2-E029 CQB kit: what hand 0 holds (before the body items: a sheath handle / the holster empties)
    F.acc.forEach((x) => x.def.draw(x.o, J, x.a, st, F)); // st/F: animated items (H2-E006 `wet` drips use st.t)
    F.head.setAttribute("transform", `translate(${P(J.head.c)}) rotate(${n2(J.head.ang)})`);
    const cqbLB = cqbLookBack(J, st, F); if (cqbLB) F.head.setAttribute("transform", cqbHeadT(J, cqbLB)); // H2-E029 CQB kit: the head turned back over the shoulder
    if (H2_A2DRAW) H2_A2DRAW(F, J, st, view); // H2-E031 pass 2A: head yaw (shake_head) — touches nothing on a figure that never shook its head
    // H2-E028 fix: lying on the back / side (pose rot ±90 → head ≈ ±90°) the hat followed the head exactly, so its dome merged
    // into the white head circle and read as a bare head. Lying, the hat tips back off the brow (rotated toward the back of the
    // skull, nudged out) so dome + brim read as a hat. Upright heads (|sin| ≤ 0.94, i.e. within ±70°) are untouched.
    const lieHat = (spec0 => spec0 && spec0.length && Math.abs(Math.sin(J.head.ang * D2R)) > 0.94)(F.spec.headwear) ? "rotate(-18) translate(0.8,-1.8)" : "";
    if (F.lieHat !== lieHat) {
      F.lieHat = lieHat;
      [...F.wear, ...(F.wearBand || []), ...(F.wearPeak || []).flatMap((p) => (p ? [p.e, p.ln, p.hi] : [])), ...F.wearDeco.map((x) => x.sh)].forEach((e) => { if (e) { if (lieHat) e.setAttribute("transform", lieHat); else e.removeAttribute("transform"); } });
    }
    if (F.hooks) F.hooks.forEach((fn) => fn(view, J, st, f)); // H2-E032 A: per-frame head-item hooks (night goggles, eyepatch); none on older figures
    F.wearDeco.forEach((x) => { const b = x.num && x.dd.badge?.[F.view]; if (b) x.num.setAttribute("transform", (lieHat ? lieHat + " " : "") + (f < 0 ? `translate(${n2(2 * b[0])},0) scale(-1,1)` : "")); });
    const hsw = st.sec ? hairSwing(F, view, J, st.sec) : null; // motion 3: the hanging hair swings about where it is tied
    F.underG.setAttribute("transform", `translate(${P(J.head.c)}) rotate(${n2(J.head.ang)})` + (hsw ? ` rotate(${n2(hsw.ang)},${n2(hsw.p[0])},${n2(hsw.p[1])})` : ""));
    if (cqbLB) F.underG.setAttribute("transform", cqbHeadT(J, cqbLB)); // H2-E029 CQB kit
    // motion 28 (2026-11-21): the head TURNS back instead of flipping — st.lookTurn = u (0 forward … 1 looking back, given by the stage
    // only while it is between). The face slides across the head to the front-on middle (u 0.5: both eyes, mouth centred), the head
    // drawing (hair, headwear) changes side there, and the face slides on out to the back profile; a tilt (lookBack: deg) grows with u.
    if (st.lookTurn != null && st.lookTurn > 0 && st.lookTurn < 1 && view === "side") {
      const u = st.lookTurn, back = u >= 0.5, w = back ? 2 * (1 - u) : 2 * u, tl = typeof cqbLB === "number" ? cqbLB * u : 0;
      const ht = `translate(${P(J.head.c)}) rotate(${n2(back ? J.head.ang * (1 - u) - tl : J.head.ang)})${back ? " scale(-1,1)" : ""}`;
      F.head.setAttribute("transform", ht); F.underG.setAttribute("transform", ht);
      F.face.setAttribute("transform", `translate(${n2(-3.7 * w)},${n2(-0.25 * w)})`); F._lt28 = true;
    } else if (F._lt28) { F._lt28 = false; if (!F._yawOn) F.face.removeAttribute("transform"); }
    if (F.hairCurls) { // H2-E030 A: the loose curls swing about their roots (motion 3: lag, footfall bounce, swish; gravity on a bow)
      const hs = HAIR[F.spec.hair?.style] || {}, cl = (hs.curls && hs.curls[view]) || [];
      let ca = 0;
      if (st.sec) {
        const amp = hs.curlAmp ?? 0.6, sec = st.sec;
        if (view === "side") { const ha = J.head.ang, fade = 1 - clamp01((Math.abs(ha) - 55) / 35); ca = amp * ((sec.s || 0) + (sec.b || 0)) - (0.45 + 0.4 * clamp01((Math.abs(ha) - 20) / 40)) * ha * fade; }
        else ca = amp * (sec.w || 0) * (view === "back" ? 1 : -1);
        ca = Math.max(-40, Math.min(40, ca));
      }
      F.hairCurls.forEach((p, i) => { const c = cl[i]; if (c && Math.abs(ca) >= 0.05) p.setAttribute("transform", `rotate(${n2(ca)},${n2(c.p[0])},${n2(c.p[1])})`); else p.removeAttribute("transform"); });
    }
    // H2-E022: a style with `tip: { side, front, back }` (long_braid) exposes where its hanging end is, in figure units (a hand can
    // catch it: stage grip `at: "braid"`)
    { const ht = (HAIR[F.spec.hair?.style] || {}).tip; if (ht && ht[view]) { const q = hsw ? rotP(ht[view], hsw.p, hsw.ang * D2R) : ht[view], a = J.head.ang * D2R; J.braidTip = [J.head.c[0] + q[0] * Math.cos(a) - q[1] * Math.sin(a), J.head.c[1] + q[0] * Math.sin(a) + q[1] * Math.cos(a)]; } }
    // face
    const ex = Object.assign({}, EXPR[st.expr] || EXPR[F.spec.kind === "zombie" ? "zombie" : "neutral"], st.exprOver || {});
    const gz = ex.gaze || [0, 0], bl = ex.noBlink ? 0 : Math.max(blink(F.id, st.t || 0), ex.blinkNow || 0); // blinkNow (motion 3): a forced blink (an expression change)
    const cxs = view === "front" ? [-3.2, 3.2] : [1.0, 6.2], cy = -0.4 + gz[1];
    F.eyes.forEach((E, i) => {
      const cx = cxs[i] + gz[0], es = eyeShape(ex.eyes || "dot", cx, cy, view === "side" && i === 1, bl);
      E.shape.setAttribute("d", es.d); E.shape.setAttribute("fill", es.fill); E.shape.setAttribute("stroke", es.stroke ? INK : "none"); E.shape.setAttribute("stroke-width", es.stroke || 0); E.shape.setAttribute("stroke-linecap", "round");
      E.pupil.setAttribute("opacity", es.pupil ? 1 : 0); E.pupil.setAttribute("cx", n2(cx + gz[0] * 0.5)); E.pupil.setAttribute("cy", n2(cy + gz[1] * 0.5));
    });
    if (F.spec.face) F.facewear.forEach((p, i) => { const fw = FACEWEAR[F.spec.face[i].type]; if (fw && fw.frame) fw.frame(p, F.spec.face[i], F, view, ex, gz); }); // H2-E019: brows follow the eyes
    const mx = view === "front" ? 0 : 3.8, my = 5.4 + (F.mouthDy || 0);
    const m = ex.mouth || "none", amt = m === "talk" ? clamp01(st.talk != null ? st.talk : ex.talk || 0) : 1;
    if (F.mouthBg) { const on = !(m === "none" || (m === "talk" && amt < 0.05)), big = m === "open" || m === "zombie", [px, py] = F.mouthPatch; F.mouthBg.setAttribute("d", on ? ell(m === "zombie" ? (view === "front" ? 0 : 4) : mx, m === "zombie" ? 4.8 + (F.mouthDy || 0) : my, (big ? 1.8 : 1.15) + px, (big ? 2.2 : 0.35 + 1.25 * amt) + py) : ""); }
    if (m === "none" || (m === "talk" && amt < 0.05)) F.mouth.setAttribute("d", "");
    else if (m === "zombie") { F.mouth.setAttribute("d", ell(view === "front" ? 0 : 4, 4.8 + (F.mouthDy || 0), 1.7, 1.2)); F.mouth.setAttribute("fill", "#5a2b2b"); F.mouth.setAttribute("stroke", INK); F.mouth.setAttribute("stroke-width", 0.6); }
    else if (m === "smirk") { const sx = view === "front" ? 0 : 4.1, sy = 5.3 + (F.mouthDy || 0); F.mouth.setAttribute("d", `M${n2(sx - 2.3)},${n2(sy + 0.5)} Q${n2(sx + 0.6)},${n2(sy + 1.1)} ${n2(sx + 3.0)},${n2(sy - 1.5)}`); F.mouth.setAttribute("fill", "none"); F.mouth.setAttribute("stroke", INK); F.mouth.setAttribute("stroke-width", 1.55); F.mouth.setAttribute("stroke-linecap", "round"); }
    else { const big = m === "open", mk = big ? ex.mouthK || 1 : 1; const vw = !big && m === "talk" ? st.mouthW || 1 : 1, vh = !big && m === "talk" ? st.mouthH || 1 : 1; F.mouth.setAttribute("d", ell(mx, my + (mk - 1) * 1.2, (big ? 1.8 : 1.15) * mk * vw, (big ? 2.2 : 0.35 + 1.25 * amt) * mk * vh)); F.mouth.setAttribute("fill", INK); F.mouth.setAttribute("stroke", "none"); } // H2-E023 (2026-10-31): EXPR `mouthK` = a bigger open mouth (kiai)
    const tear = ex.tear || 0;
    if (tear > 0) { const ph = ((st.t || 0) * 0.9) % 1, ty = cy + 2 + 6 * ph; F.tears.setAttribute("d", `M${n2(cxs[0] - 0.3)},${n2(ty)} q1.2,1.8 0,3 q-1.2,-1.2 0,-3 Z`); F.tears.setAttribute("opacity", n2(tear * (1 - ph))); } else F.tears.setAttribute("d", "");
    const sw = ex.sweat || st.sweat || 0;
    F.sweat.setAttribute("opacity", 0);
    {
      // bead paths in head units (face to +x in side view): [start, end] — brow above the eye, temple, cheek edge
      const P2 = view === "side" ? [[[7.6, -4.6], [9.6, 1.8]], [[3.2, -5.4], [4.2, 0.6]], [[9.7, -1.2], [10.2, 4.6]]]
        : view === "front" ? [[[-6.6, -4.4], [-8.6, 2.4]], [[6.8, -4.8], [8.8, 2]], [[-1.6, -6.4], [-1.2, -2.6]]] : [];
      const n = sw <= 0 ? 0 : sw < 0.45 ? 1 : sw < 0.8 ? 2 : 3, off = (hash(F.id) % 97) / 97, T = st.t || 0;
      F.sweatDrops.forEach((D, i) => {
        const path = P2[i];
        if (!path || i >= n) { D.d.setAttribute("opacity", 0); D.hl.setAttribute("opacity", 0); return; }
        const per = 2.1 + 0.5 * i, ph = (((T + off * per + i * 0.83) / per) % 1 + 1) % 1;
        // 0–0.18 the bead forms and swells, 0.18–0.8 it runs down (accelerating), 0.8–1 it fades off the jaw
        const grow = Math.min(1, ph / 0.18), run = ph < 0.18 ? 0 : Math.pow((Math.min(ph, 0.8) - 0.18) / 0.62, 1.6), fade = ph > 0.8 ? 1 - (ph - 0.8) / 0.2 : 1;
        const x = path[0][0] + (path[1][0] - path[0][0]) * run, y = path[0][1] + (path[1][1] - path[0][1]) * run, sc = 0.45 + 0.5 * grow;
        const a = n2(Math.min(1, 0.35 + sw) * fade * (0.5 + 0.5 * grow));
        D.d.setAttribute("transform", `translate(${n2(x)},${n2(y)}) scale(${n2(sc)},${n2(sc * (1 + 0.25 * run))})`); D.d.setAttribute("opacity", a);
        D.hl.setAttribute("cx", n2(x - 0.45 * sc)); D.hl.setAttribute("cy", n2(y + 0.5 * sc)); D.hl.setAttribute("opacity", n2(a * 0.9)); D.hl.setAttribute("transform", "");
      });
    }
    const zz = ex.zz || 0;
    if (zz > 0) { const ph = ((st.t || 0) * 0.5) % 1, c = add(J.head.c, [6 + 4 * ph, -14 - 10 * ph]), z = 2.4 + ph; F.zz.setAttribute("d", `M${n2(c[0])},${n2(c[1])} l${n2(z)},0 l${n2(-z)},${n2(z)} l${n2(z)},0`); F.zz.setAttribute("opacity", n2(zz * (1 - ph))); } else F.zz.setAttribute("opacity", 0);
    // prop
    if (st.prop !== undefined) setProp(F, st.prop);
    if (F.prop && F.prop.hand === "mouth") {
      // held in the teeth (a torch while both hands climb): at the mouth, turning with the head
      const a = J.head.ang * D2R, mo = [view === "front" ? 0 : 7.5, 5.6], mp = add(J.head.c, [mo[0] * Math.cos(a) - mo[1] * Math.sin(a), mo[0] * Math.sin(a) + mo[1] * Math.cos(a)]);
      F.prop.g.setAttribute("transform", "translate(" + P(mp) + ") rotate(" + n2(J.head.ang + (F.prop.rot || 0)) + ") scale(" + n2(F.prop.scale || 1) + ")");
    } else if (F.prop && !(F.prop.g.__place && F.prop.g.__place(J, st, F.prop))) {
      const i = F.prop.hand ?? 1, e = J.elbow[i], h = st.propMid && view !== "side" ? lerpP(J.hand[0], J.hand[1], 0.5) : J.hand[i]; // motion 25: a two-hand load seen front / back sits between the hands
      const up = F.prop.upright ?? PROP_UPRIGHT.has(F.prop.type);
      let ang = (up ? 0 : Math.atan2(h[1] - e[1], h[0] - e[0]) / D2R - 90) + (F.prop.rot || 0);
      // motion 3: a thing carried hanging by its handle (bag, bucket, lantern …) swings under the hand like a pendulum
      if (up && st.sec && PROP_HANG.has(F.prop.type) && F.prop.swing !== false) ang += Math.max(-25, Math.min(25, view === "side" ? 0.8 * ((st.sec.s || 0) + 1.3 * (st.sec.b || 0)) : 0.5 * (st.sec.w || 0)));
      F.prop.g.setAttribute("transform", `translate(${P(h)}) rotate(${n2(ang)}) scale(${n2(F.prop.scale || 1)})`);
    }
    if (F.prop && F.prop.g.__tick) F.prop.g.__tick(st.t || 0);
    { const want = !!(st.propBehind && view === "back" && F.body && F.propG.parentNode === F.body.parentNode); // motion 25: a load carried in front, seen from behind, is behind the body
      if (want !== !!F._pb25) { if (want) F.body.parentNode.insertBefore(F.propG, F.halo || F.body); else if (F.propG.parentNode) F.propG.parentNode.insertBefore(F.propG, F.head); F._pb25 = want; } }
    if (F.prop2) cqbPlace2(F, J, st); // H2-E029 CQB kit: hand 0's prop
    // writing on a held prop (pass_card) stays readable when the figure faces left (the figure group is mirrored)
    if (F.prop && F.prop.g.__unmirror) { const um = F.prop.g.__unmirror; if (Array.isArray(um)) um.forEach((u) => u.setAttribute("transform", f === -1 ? "scale(-1,1)" : "")); else um.setAttribute("transform", f === -1 ? "scale(-1,1)" : ""); }
    // H2-E037 pass C: an arm drawn IN FRONT of the head (finger to the lips, a hand over the mouth / eyes): pose field `armFront: 0 | 1`
    // (+ `finger: [dx, dy]`, the index finger from that hand) or the actor's `armFront` (step / actor field: 0 | 1 | "both" | false).
    // The layer is made on first use only (figures that never use it keep their DOM).
    { const af = st.armFront !== undefined ? st.armFront : J.front;
      if (af === 0 || af === 1 || af === "both") {
        if (!F.armFront) { const lw = F.spec.line || 2.6; F.armFront = el("path", { fill: "none", stroke: INK, "stroke-width": lw, "stroke-linecap": "round", "stroke-linejoin": "round" }, F.g); F.armFrontFinger = el("path", { fill: "none", stroke: INK, "stroke-width": 1.5, "stroke-linecap": "round" }, F.g); F.armFrontHands = [el("circle", { r: 1.7, fill: INK }, F.g), el("circle", { r: 1.7, fill: INK }, F.g)]; }
        const ii = af === "both" ? [0, 1] : [af];
        F.armFront.setAttribute("d", ii.map((i) => `M${P(J.sh)} L${P(J.elbow[i])} L${P(J.hand[i])}`).join(" "));
        F.armFrontHands.forEach((h, i) => { const on = ii.includes(i); h.setAttribute("opacity", on ? 1 : 0); if (on) { h.setAttribute("cx", n2(J.hand[i][0])); h.setAttribute("cy", n2(J.hand[i][1])); } });
        const fi = typeof J.front === "number" ? J.front : ii[ii.length - 1];
        F.armFrontFinger.setAttribute("d", J.finger && ii.includes(fi) ? `M${P(J.hand[fi])} l${n2(J.finger[0])},${n2(J.finger[1])}` : "");
      } else if (F.armFront) { F.armFront.setAttribute("d", ""); F.armFrontFinger.setAttribute("d", ""); F.armFrontHands.forEach((h) => h.setAttribute("opacity", 0)); }
    }
    return J;
  }

  // ---------------------------------------------------------------- pose library
  const POSE = {
    crawl: () => CYCLE.crawl(0.25),
    pole_slide: () => CYCLE.pole_slide(0),
    climb_hold: () => CYCLE.climb_back(0.25),
    stand: () => ({ lean: 2, legs: [{ a: 5, k: 2 }, { a: -4, k: 1 }], arms: [{ a: 8, e: 8 }, { a: -6, e: 10 }] }),
    stand_front: () => ({ view: "front", legs: [{ a: 7, k: 0 }, { a: 7, k: 0 }], arms: [{ a: 14, e: -4 }, { a: 14, e: -4 }] }),
    stand_back: () => ({ view: "back", legs: [{ a: 7, k: 0 }, { a: 7, k: 0 }], arms: [{ a: 14, e: -4 }, { a: 14, e: -4 }] }),
    alert: () => ({ lean: 4, legs: [{ a: 10, k: 5 }, { a: -9, k: 3 }], arms: [{ a: 22, e: 24 }, { a: 6, e: 28 }] }),
    point: () => ({ lean: 4, legs: [{ a: 8, k: 2 }, { a: -6, k: 1 }], arms: [{ a: -4, e: 10 }, { a: 84, e: 2 }] }),
    raise_hand: () => ({ lean: 0, legs: [{ a: 5, k: 2 }, { a: -4, k: 1 }], arms: [{ a: 6, e: 8 }, { a: 148, e: -4 }] }),
    hands_on_head: () => ({ lean: -2, legs: [{ a: 7, k: 2 }, { a: -6, k: 1 }], arms: [{ ik: [-9, -90], elbow: "back" }, { ik: [10, -90], elbow: "fwd" }] }),
    hold_phone: () => ({ lean: 4, ht: 16, legs: [{ a: 5, k: 2 }, { a: -4, k: 1 }], arms: [{ a: 6, e: 10 }, { a: 18, e: 112 }] }),
    carry_front: () => ({ lean: -2, legs: [{ a: 5, k: 2 }, { a: -4, k: 1 }], arms: [{ a: 30, e: 62 }, { a: 38, e: 58 }] }),
    reach_forward: () => ({ lean: 12, legs: [{ a: 16, k: 8 }, { a: -12, k: 2 }], arms: [{ a: 74, e: 0 }, { a: 82, e: 0 }] }),
    push: () => ({ lean: 16, legs: [{ a: 18, k: 12 }, { a: -22, k: 2 }], arms: [{ a: 80, e: -6 }, { a: 88, e: -8 }] }),
    pull: () => ({ lean: -16, legs: [{ a: 24, k: 4 }, { a: -8, k: 16 }], arms: [{ a: 64, e: -6 }, { a: 70, e: -4 }] }),
    // crouch / kneel arms relaxed (fights pass 2026-10-21: the old arms stuck straight out like a zombie): hands rest by the knee
    crouch: () => ({ lean: 22, bob: 16, legs: [{ ik: [8, 0] }, { ik: [-5, 0] }], arms: [{ ik: [14, -26], elbow: "down" }, { ik: [18, -29], elbow: "down" }] }),
    kneel: () => ({ lean: 10, bob: 20, legs: [{ ik: [13, 0], bend: "up" }, { ik: [-15, 0], bend: "down" }], arms: [{ ik: [12, -25], elbow: "down" }, { ik: [16, -27], elbow: "down" }] }),
    // H2-E006 lifeboat `lean` seat: kneeling on both knees at the gunwale, leaning out over the side, both arms reaching down the hull
    // (lean_out) / hauling up to the chest (lean_pull)
    lean_out: () => ({ lean: 62, bob: 20, ht: 14, legs: [{ ik: [-12, 0], bend: "down" }, { ik: [-16, 0], bend: "down" }], arms: [{ ik: [27, -9], elbow: "back" }, { ik: [30, -7], elbow: "back" }] }),
    lean_pull: () => ({ lean: 14, bob: 20, ht: 4, legs: [{ ik: [-12, 0], bend: "down" }, { ik: [-16, 0], bend: "down" }], arms: [{ ik: [21, -34], elbow: "down" }, { ik: [23, -36], elbow: "down" }] }),
    sit_chair: () => ({ lean: -2, bob: 20, legs: [{ ik: [21, 0], bend: "up" }, { ik: [19, 0], bend: "up" }], arms: [{ a: 30, e: 36 }, { a: 34, e: 30 }] }),
    sit_floor: () => ({ lean: -4, bob: 41, legs: [{ ik: [36, -1], bend: "up" }, { ik: [30, -1], bend: "up" }], arms: [{ a: -22, e: -6 }, { a: 24, e: 30 }] }),
    hug_knees: () => ({ lean: 14, bob: 40, legs: [{ ik: [14, -1], bend: "up" }, { ik: [12, -1], bend: "up" }], arms: [{ ik: [17, -20] }, { ik: [19, -22] }] }),
    lie_back: () => ({ lean: 0, rot: -90, pivot: [0, 0], lift: -2, legs: [{ a: 2, k: 0 }, { a: -2, k: 0 }], arms: [{ a: 10, e: 4 }, { a: -10, e: 4 }] }),
    lie_side: () => ({ lean: 6, rot: -90, pivot: [0, 0], lift: -2, legs: [{ a: 20, k: 30 }, { a: 10, k: 34 }], arms: [{ a: 60, e: 30 }, { a: 40, e: 50 }] }),
    cower: () => ({ lean: 30, bob: 18, ht: 14, legs: [{ ik: [6, 0] }, { ik: [-6, 0] }], arms: [{ a: 150, e: 110 }, { a: 140, e: 120 }] }),
    arms_crossed: () => ({ lean: 4, ht: 8, legs: [{ a: 4, k: 2 }, { a: -3, k: 1 }], arms: [{ ik: [5, -61] }, { ik: [7, -63] }] }),
    hands_to_face: () => ({ lean: 8, ht: 14, legs: [{ a: 4, k: 2 }, { a: -3, k: 1 }], arms: [{ ik: [9, -83] }, { ik: [11, -81] }] }),
    write_board: () => ({ lean: 4, legs: [{ a: 6, k: 2 }, { a: -5, k: 1 }], arms: [{ a: 8, e: 10 }, { a: 128, e: -20 }] }),
    throw_wind: () => ({ lean: -8, legs: [{ a: 20, k: 4 }, { a: -16, k: 4 }], arms: [{ a: 30, e: 20 }, { a: -150, e: 40 }] }),
    throw_release: () => ({ lean: 18, legs: [{ a: 22, k: 10 }, { a: -24, k: 2 }], arms: [{ a: -20, e: 10 }, { a: 100, e: -6 }] }),
    // engine pass 2026-10-21 (after H2-E005): a front kick (near leg swung forward high) and a low two-handed forward hook/jab
    // engine pass 3: airborne tuck for a jump / drop (go: {gait: "jump"}) and the landing crouch
    jump_air: () => ({ lean: 8, bob: 6, legs: [{ a: 34, k: 62 }, { a: 4, k: 48 }], arms: [{ a: 120, e: 20 }, { a: 140, e: 16 }] }),
    land: () => ({ lean: 24, bob: 22, legs: [{ ik: [10, 0] }, { ik: [-6, 0] }], arms: [{ a: 60, e: 20 }, { a: 74, e: 14 }] }),
    kick: () => ({ lean: -10, legs: [{ a: 72, k: 4 }, { a: -6, k: 6 }], arms: [{ a: -34, e: 24 }, { a: 44, e: 36 }] }),
    hook_low: () => ({ lean: 22, legs: [{ a: 18, k: 14 }, { a: -20, k: 4 }], arms: [{ a: 62, e: 6 }, { a: 70, e: 4 }] }),
    slap_down: () => ({ lean: 20, legs: [{ a: 14, k: 8 }, { a: -14, k: 2 }], arms: [{ a: -10, e: 10 }, { a: 52, e: 6 }] }),
    // H2-E005 (construction worker): the pry bar held in both hands. bar_brace = braced stance, the bar upright in front of the
    // chest (prop { type: "pry_bar", upright: true }: pressed against a chest / a door); bar_hook = low lunge, the bar angled
    // down ahead so the claw reaches ankle height (prop { type: "pry_bar", upright: true, rot: -40 }: hooking a heel)
    bar_brace: () => ({ lean: 10, legs: [{ a: 16, k: 10 }, { a: -18, k: 2 }], arms: [{ ik: [24, -54], elbow: "down" }, { ik: [24, -74], elbow: "down" }] }),
    bar_hook: () => ({ lean: 36, bob: 14, ht: 10, legs: [{ ik: [18, 0] }, { ik: [-16, 0] }], arms: [{ ik: [16.2, -36.9], elbow: "down" }, { ik: [22, -30], elbow: "down" }] }),
    // FIGHT poses (H2-E005 fights pass, 2026-10-21) — combine with the stage steps grip / attach / struggle / tip / jolt / snap
    // (H2_SHOT_GUIDE "Fights"). Attacker: lunge (body thrown forward, arms out for the shoulders) · grapple (hands on, legs
    // braced; use grip for the exact contact) · shove (both arms locked out, back leg driving). Defender: bar_drive (bar upright
    // in both fists at the chest, legs driving forward: "drive him back") · bar_strain (forced back: knees bent, leaning into
    // it, the bar pulled in close to your own chest) · resist (no bar: leaning into a push, knees bent, heels sliding).
    // Hits: hit_chest (taking a blow / a body: chest caved, arms up, knees buckling) · stagger (reeling back, arms flung out)
    // · fall_back (mid-fall backwards, legs swept forward) · fold (knees giving way, folding forward onto the floor).
    // Swings (hand tools follow the forearm): swing_wind (tool raised back over the shoulder) → swing_low (follow-through
    // low and forward: the knees) → swing_through (carried on past, across the body).
    lunge: () => ({ lean: 34, bob: 7, ht: 12, legs: [{ a: 40, k: 34 }, { a: -32, k: 2 }], arms: [{ a: 84, e: -4 }, { a: 94, e: -10 }] }),
    grapple: () => ({ lean: 22, bob: 3, ht: 6, legs: [{ a: 22, k: 22 }, { a: -28, k: 4 }], arms: [{ a: 78, e: 14 }, { a: 86, e: 8 }] }),
    shove: () => ({ lean: 26, bob: 4, legs: [{ a: 30, k: 30 }, { a: -36, k: 0 }], arms: [{ a: 86, e: 0 }, { a: 92, e: -2 }] }),
    bar_drive: () => ({ lean: 24, bob: 6, ht: 4, legs: [{ a: 30, k: 32 }, { a: -38, k: 2 }], arms: [{ ik: [27, -50], elbow: "down" }, { ik: [26, -72], elbow: "down" }] }),
    bar_strain: () => ({ lean: 3, bob: 9, ht: -8, legs: [{ a: 4, k: 34 }, { a: -30, k: 22 }], arms: [{ ik: [19, -50], elbow: "down" }, { ik: [18, -71], elbow: "down" }] }),
    resist: () => ({ lean: 24, bob: 8, legs: [{ a: 12, k: 36 }, { a: -30, k: 18 }], arms: [{ a: 70, e: 30 }, { a: 76, e: 26 }] }),
    hit_chest: () => ({ lean: -16, bob: 6, ht: -12, legs: [{ a: 20, k: 30 }, { a: -14, k: 20 }], arms: [{ a: 58, e: 62 }, { a: 44, e: 76 }] }),
    stagger: () => ({ lean: -20, bob: 3, ht: -10, legs: [{ a: 28, k: 8 }, { a: -30, k: 22 }], arms: [{ a: -64, e: 26 }, { a: 128, e: -16 }] }),
    fall_back: () => ({ lean: -42, bob: 12, ht: -14, legs: [{ a: 46, k: 12 }, { a: 22, k: 34 }], arms: [{ a: 150, e: 16 }, { a: -118, e: 24 }] }),
    fold: () => ({ lean: 46, bob: 24, ht: 18, legs: [{ ik: [12, 0], bend: "fwd" }, { ik: [-4, 0], bend: "fwd" }], arms: [{ a: 40, e: -4 }, { a: 52, e: -8 }] }),
    swing_wind: () => ({ lean: -8, legs: [{ a: 22, k: 10 }, { a: -24, k: 6 }], arms: [{ ik: [-6, -88], elbow: "back" }, { ik: [-2, -92], elbow: "back" }] }),
    swing_low: () => ({ lean: 30, bob: 12, ht: 8, legs: [{ a: 34, k: 38 }, { a: -34, k: 4 }], arms: [{ ik: [26, -40], elbow: "down" }, { ik: [29, -44], elbow: "down" }] }),
    swing_through: () => ({ lean: 26, bob: 10, ht: 6, legs: [{ a: 30, k: 34 }, { a: -32, k: 4 }], arms: [{ ik: [6, -28], elbow: "down" }, { ik: [9, -30], elbow: "down" }] }),
    // hanging under a horizontal rope (Tyrolean): the actor's y = the ROPE line; hands on the rope ahead, ankles hooked over it
    // behind, body slung below (move along it with go: { to, gait: "traverse" }; offWalk, a fixed s on a high line)
    hang_rope: () => CYCLE.traverse(0.05),
    // riding the e-bike (bike origin 12 units ahead of the hip, drawn 8 px higher): hands on the grips, feet on the pedals
    ride: () => ({ lean: 16, bob: -8, legs: [{ ik: [7, -25] }, { ik: [18, -15] }], arms: [{ ik: [28.5, -59], elbow: "down" }, { ik: [29.5, -59], elbow: "down" }] }),
    ride_foot_down: () => ({ lean: 12, bob: -8, legs: [{ ik: [7, -25] }, { ik: [16, 0] }], arms: [{ ik: [28.5, -59], elbow: "down" }, { ik: [29.5, -59], elbow: "down" }] }),
    // zombies
    z_stand: () => ({ lean: 18, ht: 7, legs: [{ a: 9, k: 6 }, { a: -7, k: 3 }], arms: [{ a: 76, e: -8 }, { a: 68, e: -12 }] }),
    // H2-E010 (singer): `sing` = the near hand holds a mic at the mouth (prop mic_gold, no `rot`: the grille sits at the
    // lips), the far arm a little out, chest up; `sing_out` = both arms flung wide and high, head back (singing with no mic);
    // `carry_back` = leaning forward with both hands hooked behind the back (someone carried piggyback — the rider takes
    // `ride_back` and an `attach` on the carrier: dx ≈ −0.12 × the figure's px height, dy ≈ −0.42 × it)
    sing: () => ({ lean: -4, ht: -5, legs: [{ a: 6, k: 3 }, { a: -5, k: 1 }], arms: [{ a: -22, e: 26 }, { ik: [11, -69], elbow: "down" }] }),
    sing_reach: () => ({ lean: -5, ht: -7, legs: [{ a: 9, k: 3 }, { a: -6, k: 1 }], arms: [{ a: 104, e: -12 }, { ik: [11, -69], elbow: "down" }] }), // mic at the mouth, the free hand reaching out to the crowd
    sing_out: () => ({ lean: -8, ht: -14, legs: [{ a: 8, k: 2 }, { a: -7, k: 1 }], arms: [{ a: -128, e: -8 }, { a: 132, e: -6 }] }),
    carry_back: () => ({ lean: 20, ht: 4, legs: [{ a: 12, k: 16 }, { a: -9, k: 10 }], arms: [{ a: -24, e: -46 }, { a: -18, e: -40 }] }),
    ride_back: () => ({ lean: 14, ht: 6, legs: [{ a: 72, k: 86 }, { a: 62, k: 90 }], arms: [{ a: 92, e: 34 }, { a: 84, e: 38 }] }),
    ride_back_climb: () => ({ view: "back", lean: 4, ht: -4, legs: [{ ik: [-14, -22] }, { ik: [14, -22] }], arms: [{ ik: [-10, -76] }, { ik: [10, -76] }] }),
    reach_down: () => ({ lean: 36, bob: 8, ht: 18, legs: [{ a: 10, k: 18 }, { a: -12, k: 12 }], arms: [{ a: 42, e: 8 }, { a: 50, e: 12 }] }),
    // H2-E010: the dead standing still (no longer hearing): arms hanging by the sides, a slight slump, head low
    z_still: () => ({ lean: 9, ht: 12, legs: [{ a: 6, k: 4 }, { a: -5, k: 2 }], arms: [{ a: 7, e: 7 }, { a: -3, e: 9 }] }),
    z_back: () => ({ view: "back", ht: 4, legs: [{ a: 7, k: 0 }, { a: 7, k: 0 }], arms: [{ a: 24, e: -14 }, { a: 24, e: -14 }] }),
    z_front: () => ({ view: "front", legs: [{ a: 7, k: 0 }, { a: 6, k: 2 }], arms: [{ a: 40, e: 30 }, { a: 44, e: 26 }] }),
    z_crouch_over: () => ({ lean: 54, bob: 18, ht: 20, legs: [{ ik: [10, 0] }, { ik: [-6, 0] }], arms: [{ a: 20, e: 10 }, { a: 30, e: 4 }] }),
    z_bang: () => ({ lean: 10, ht: 4, legs: [{ a: 12, k: 6 }, { a: -10, k: 2 }], arms: [{ a: 100, e: -30 }, { a: 120, e: -40 }] }),
  };

  // cycles: phase in turns (1 = one full stride); return a pose
  const CYCLE = {
    walk(ph, o) {
      o = o || {}; const th = ph * 2 * Math.PI, sw = o.swing ?? 20, kn = o.knee ?? 26, ar = o.arm ?? 16;
      return { lean: o.lean ?? 5, bob: -1.4 * Math.abs(Math.cos(th)), legs: [0, Math.PI].map((off) => ({ a: sw * Math.sin(th + off), k: kn * Math.max(0, Math.sin(th + off + 1.3)) })), arms: [0, Math.PI].map((off) => ({ a: -ar * Math.sin(th + off) + 4, e: 14 })) };
    },
    // H2-E022: a human limp — the hurt leg (0) swings short and stiff, the body dips and sways while it bears weight, the
    // good leg takes the long step; one arm out for balance
    limp(ph, o) {
      o = o || {}; const th = ph * 2 * Math.PI, st = Math.max(0, Math.sin(th));
      return { lean: o.lean ?? 8, sway: 3 * Math.sin(th), bob: -1.2 * Math.abs(Math.cos(th)) + 3.2 * st, ht: 1.5 * st,
        legs: [{ a: 11 * Math.sin(th) + 2, k: 6 * Math.max(0, Math.sin(th + 1.3)) }, { a: 22 * Math.sin(th + Math.PI), k: 30 * Math.max(0, Math.sin(th + Math.PI + 1.3)) }],
        arms: [{ a: 18 + 10 * st, e: 22 }, { a: -10 * Math.sin(th) + 6, e: 16 }] };
    },
    run(ph, o) {
      o = o || {}; const th = ph * 2 * Math.PI;
      return { lean: o.lean ?? 16, bob: -3.4 * Math.abs(Math.sin(th)) + 1.6, legs: [0, Math.PI].map((off) => ({ a: 38 * Math.sin(th + off) + 6, k: 66 * Math.max(0, Math.sin(th + off + 1.1)) + 8 })), arms: [0, Math.PI].map((off) => ({ a: -40 * Math.sin(th + off) + 10, e: 84 })) };
    },
    sneak(ph, o) {
      const th = ph * 2 * Math.PI;
      return { lean: 18, bob: 9 - 1 * Math.abs(Math.cos(th)), ht: 4, legs: [0, Math.PI].map((off) => ({ a: 14 * Math.sin(th + off) + 18, k: 34 + 16 * Math.max(0, Math.sin(th + off + 1.3)) })), arms: [{ a: 40, e: 40 }, { a: 30, e: 50 }] };
    },
    shamble(ph, o) {
      const th = ph * 2 * Math.PI;
      return { lean: 20 + 3 * Math.sin(th * 2), sway: 4 * Math.sin(th), ht: 8 + 4 * Math.sin(th + 1), bob: -1 * Math.abs(Math.cos(th)), legs: [0, Math.PI].map((off) => ({ a: 16 * Math.sin(th + off), k: 12 * Math.max(0, Math.sin(th + off + 1.3)) })), arms: [{ a: 74 + 6 * Math.sin(th), e: -8 }, { a: 68 - 6 * Math.sin(th), e: -12 }] };
    },
    sprint(ph, o) {
      const th = ph * 2 * Math.PI;
      return { lean: 30, ht: 10, bob: -4 * Math.abs(Math.sin(th)) + 2, legs: [0, Math.PI].map((off) => ({ a: 44 * Math.sin(th + off) + 10, k: 70 * Math.max(0, Math.sin(th + off + 1.1)) + 10 })), arms: [{ a: 84 + 14 * Math.sin(th), e: -10 }, { a: 76 - 14 * Math.sin(th), e: -14 }] };
    },
    climb(ph, o) { // facing the ladder (side view), hands alternate up the rungs at x = o.x
      const th = ph * 2 * Math.PI, x = (o && o.x) ?? 12;
      return { lean: 2, legs: [0, Math.PI].map((off) => ({ ik: [x - 6, -4 - 16 * (0.5 + 0.5 * Math.sin(th + off))], bend: "fwd" })), arms: [0, Math.PI].map((off) => ({ ik: [x - 1, -84 - 16 * (0.5 + 0.5 * Math.sin(th + off + Math.PI))], elbow: "back" })) };
    },
    paddle(ph, o) { // kneeling on a board, arms dipping alternately
      const th = ph * 2 * Math.PI;
      return { lean: 26, bob: 22, legs: [{ ik: [-16, 0], bend: "down" }, { ik: [-14, 0], bend: "down" }], arms: [0, Math.PI].map((off) => ({ a: 70 + 34 * Math.sin(th + off), e: -4 })) };
    },
    // H2-E001 (2026-10-17)
    crawl(ph) { // on hands and knees, low under smoke, facing right; knees and hands alternate
      const th = ph * 2 * Math.PI;
      return { lean: 74, bob: 24, ht: -34, legs: [0, Math.PI].map((off) => ({ ik: [-19 + 5 * Math.sin(th + off), -1.5 - 2.5 * Math.max(0, Math.sin(th + off + 1.4))], bend: "down" })), arms: [0, Math.PI].map((off) => ({ ik: [27 + 6 * Math.sin(th + off + Math.PI), -0.5 - 3 * Math.max(0, Math.sin(th + off + Math.PI + 1.4))], elbow: "back" })) };
    },
    climb_back(ph) { // seen from behind on a face-on ladder: hands and feet alternate up the rungs
      const th = ph * 2 * Math.PI, u = (off) => 0.5 + 0.5 * Math.sin(th + off);
      return { view: "back", legs: [{ ik: [-6, -2 - 16 * u(0)] }, { ik: [6, -2 - 16 * u(Math.PI)] }], arms: [{ ik: [-8, -84 - 16 * u(Math.PI)] }, { ik: [8, -84 - 16 * u(0)] }] };
    },
    pole_slide() { // gripping a pole above the head, knees bent around it (move with go: { gait: "slide" })
      return { lean: -2, bob: 2, ht: -6, legs: [{ a: 22, k: 46 }, { a: 8, k: 38 }], arms: [{ ik: [7, -104], elbow: "back" }, { ik: [7, -84], elbow: "back" }] };
    },
    // H2-E005: hand over hand along a horizontal rope (origin = the rope line, see POSE.hang_rope). Each hand grips for 60 % of the
    // cycle (slides back as the body moves on) and swings forward under the rope to re-grip; one cycle = 20 units of rope.
    traverse(ph) {
      const g = 0.6, D = 20, xf = 35, sw = Math.sin(ph * 2 * Math.PI);
      const hand = (i) => { const p = (((ph + i * 0.5) % 1) + 1) % 1; if (p < g) return [xf - (p / g) * g * D, 0]; const u = (p - g) / (1 - g); return [xf - g * D + g * D * smooth(u), 3.2 * Math.sin(Math.PI * u)]; };
      return { lean: 94 + 1.2 * sw, bob: 70 + 0.8 * sw, ht: -44, air: true, legs: [{ ik: [-21, -1.2], bend: "down" }, { ik: [-26, -1.2], bend: "down" }], arms: [{ ik: hand(0), elbow: "back" }, { ik: hand(1), elbow: "back" }] };
    },
    // H2-E006: seated rowing, an oar in both fists, facing the stern. Drive (0–0.45): hands pulled from the reach back to the
    // chest, body swinging back; recovery: hands pressed down (blade out of the water), pushed forward low, raised at the catch
    row(ph) {
      const p = ((ph % 1) + 1) % 1, D = 0.45;
      let x, y, lean;
      if (p < D) { const u = smooth(p / D); x = lerp(27, 6, u); y = -49 - 2 * Math.sin(Math.PI * u); lean = lerp(22, -12, u); }
      else { const u = smooth((p - D) / (1 - D)); x = lerp(6, 27, u); y = -49 + 6 * Math.sin(Math.PI * Math.min(1, u * 1.15)); lean = lerp(-12, 22, u); }
      return { lean, bob: 20, ht: -lean * 0.3, legs: [{ ik: [21, 0], bend: "up" }, { ik: [19, 0], bend: "up" }], arms: [{ ik: [x - 1.5, y + 1], elbow: "down" }, { ik: [x, y], elbow: "down" }] };
    },
    wave(ph) { const th = ph * 2 * Math.PI; return { lean: 0, legs: [{ a: 5, k: 2 }, { a: -4, k: 1 }], arms: [{ a: 6, e: 8 }, { a: 150 + 14 * Math.sin(th), e: 10 + 20 * Math.sin(th) }] }; },
  };
  function tremble(pose, t, amt) {
    amt = amt ?? 1; const j = (k) => amt * Math.sin(t * 61 + k * 2.3) * 1.6;
    return Object.assign({}, pose, { sway: (pose.sway || 0) + j(1) * 0.6, ht: (pose.ht || 0) + j(2), arms: (pose.arms || DEF_ARMS).map((a, i) => (a.ik ? a : { ...a, a: a.a + j(3 + i), e: (a.e || 0) + j(5 + i) })) });
  }
  function breathe(pose, t, id) { const h = hash(id || "x") % 628 / 100; return Object.assign({}, pose, { bob: (pose.bob || 0) + 0.45 * Math.sin(t * 1.9 + h), ht: (pose.ht || 0) + 1.2 * Math.sin(t * 0.7 + h) }); }

  // ---------------------------------------------------------------- cast resolution
  // ref = "you" | "you@headtorch" | a world variant id ("z_cap"); returns a full spec with id
  // H2-E033 pass 2C: the second+ variant of "id@a+b": item lists merge per slot (type + hand), [] clears; other fields replace
  function mergeVariantC(spec, v) {
    const out = {}, slot = (q) => (q && q.type) + "|" + (q && q.hand != null ? q.hand : "");
    for (const k of Object.keys(v)) {
      if (["headwear", "body", "face"].includes(k) && Array.isArray(v[k]) && v[k].length && Array.isArray(spec[k])) {
        const L = spec[k].slice();
        for (const q of v[k]) { const i = L.findIndex((p) => slot(p) === slot(q)); if (i >= 0) L[i] = q; else L.push(q); }
        out[k] = L;
      } else out[k] = v[k];
    }
    return out;
  }
  function resolve(cast, ref, world, seed) {
    const [id, vr] = String(ref).split("@");
    let base = (cast && cast.characters && cast.characters[id]) || (world && world.variants && world.variants[id]);
    if (!base) throw new Error("H2: unknown character " + ref);
    let spec = Object.assign({ id }, base);
    if (vr) { // H2-E033 pass 2C: "id@a+b" combines variants in order — later wins per field; item lists (headwear / body / face) merge per item slot (type + hand: a later item replaces the same slot, an empty list clears it)
      vr.split("+").forEach((vn, i) => { const v = base.variants && base.variants[vn]; if (!v) throw new Error("H2: unknown variant " + ref); spec = Object.assign({}, spec, i ? mergeVariantC(spec, v) : v); });
      spec.id = id + "@" + vr;
    }
    if (spec.kind === "zombie" && !(spec.head && spec.head.fill) && world) { const fills = world.head_fills, r = rng(hash(spec.id + ":" + (seed || 0))); spec.head = { fill: fills[Math.floor(r() * fills.length)] }; }
    return spec;
  }
  function generic(cast, seed) {
    const g0 = cast.generic_humans, r = rng(hash("generic:" + seed)), pick = (a) => a[Math.floor(r() * a.length)];
    // H2-E035 (opt-in): `looks: [{ hair: [[style, colour]…], body: [[type, colour, extra?]…], headwear?: [[…]…] }]` couples hair with
    // clothes (men in suits, women in dresses) — one look is picked, then hair / body / headwear from inside it. Without `looks`
    // the old independent picks (and their random sequence) are unchanged.
    const g = g0.looks && g0.looks.length ? Object.assign({ headwear: [["", ""]] }, pick(g0.looks)) : g0;
    const [hs, hc] = pick(g.hair), [ws, wc, wx] = pick(g.headwear || [["", ""]]), [bs, bc, bx] = pick(g.body); // optional 3rd = extra fields (H2-E007: gowns = { length: "coat" })
    const spec = { id: "g" + seed, kind: "human", height: 0.9 + r() * 0.16, hair: { style: hs || "bald", color: hc } };
    if (ws) spec.headwear = [Object.assign({ type: ws, color: wc }, wx || {})];
    if (bs) spec.body = [Object.assign({ type: bs, color: bc }, bx || {})];
    return spec;
  }
