  // ================================================================ SCAVENGE KIT (2026-11-28, no motion level) — guide/scavenge.md
  // Lục tìm, kiểm kê, đóng gói: shelves / crates / bags with REAL things in them that thin out as a hand takes them one by one, the hand
  // travelling to each thing (a crouch for the bottom shelf, an arm up for the top one, side steps along a long shelf), into a backpack /
  // a bag / onto a table in a row, junk flung aside in a hurry, things knocked off the shelf, a hand counting along a row. Opt-in: OBJ
  // `stash` + steps `rummage` / `unpack` / `count_items`; a shot without them draws exactly as before.
  //   OBJ stash { id, x, y (the FLOOR line it stands on: the scale), kind?: "painted" (default: things on painted surfaces) | "shelf" (a
  //     drawn metal shelving unit) | "crate" | "box" | "duffel" | "backpack" | "table" (a drawn folding table), w? (m), shelves?: [[x0, y, x1],
  //     …] (painted mode: each shelf's / table top's FRONT edge in plate px, things stand on it), items?: ["can*6", "bottle*2", "med_kit", …],
  //     mix? (shuffle), seed?, layer? ("actors" for drawn floor kinds = sorted with the figures by y; "back" for painted), at?, until? }
  //   item kinds: can, tin, bottle, jug, jar, box, med_kit, pills, battery, rice_bag, ammo_box, rope, torch, radio, matches, noodles, cloth, tool
  //   step rummage { stash, take?: n | ["can", "bottle*2"] | "all" (2), into?: "back" (default: the actor wears a backpack) | "hand" (the last
  //     thing stays in the hand) | "<stash id>" (a bag / crate / box: in; a table / painted surface: laid in a row), pace?: "calm" | "rush",
  //     toss?: n (junk pulled out and flung aside first), spill?: n (things knocked off the shelf while grabbing), hand?: 0 | 1, dur? (fit all
  //     takes into it), walk? (true: side steps along a long shelf) }
  //   step unpack { from?: "back" | "<stash id>", to: "<stash id>", items?: ["can*3"] | n, pace?, hand?, dur? } — things out of the pack /
  //     a bag, laid on the table one by one in a row (the counting scene)
  //   step count_items { stash, dur? (0.4 s a thing), n? } — the hand moves along the row, a small dip over each thing
  //   H2Stage.SCAV: events (foley.mjs) / summary / warn (validate `scav:`).
  {
    const D2Rs = Math.PI / 180;
    const f1s = (v) => (Math.round(v * 10) / 10).toString(), f3s = (v) => (Math.round(v * 1000) / 1000).toString();
    const isObjS = (v) => !!v && typeof v === "object" && !Array.isArray(v);
    const hidS = (o, k, v) => { Object.defineProperty(o, k, { value: v, configurable: true, enumerable: false, writable: true }); return v; };
    const sidS = (S) => String((S.shot && S.shot.id) || "x").replace(/[^a-zA-Z0-9_-]/g, "");
    const guardS = (k) => { if (OBJ[k]) throw new Error("H2 stage: scavenge object name taken: " + k); };
    const rndS = (seed) => { let h = hash(String(seed)) || 1; return () => { h = Math.imul(h ^ (h >>> 15), 2246822507) ^ Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; }; };
    const ppmS = (S, x, y) => (scaleAt(S.plate, y, x) * 100) / 1.75;
    const smS = (u) => { const x = clamp(u, 0, 1); return x * x * (3 - 2 * x); };
    const withCurS = (S, fn) => { const pc = CUR; CUR = S; try { return fn(); } finally { CUR = pc; } };

    // ---------------------------------------------------------------- the things (metres, origin = bottom centre, y up = negative)
    // each kind: w, h (m), mat (foley: metal | plastic | glass | soft | paper), pal (solid colours), parts(c, k) → [[d, fill], …]
    const R = (x, y, w, h) => `M${x},${y} h${w} v${h} h${-w} Z`;
    const RR = (x, y, w, h, r) => `M${x + r},${y} h${w - 2 * r} q${r},0 ${r},${r} v${h - 2 * r} q0,${r} ${-r},${r} h${-(w - 2 * r)} q${-r},0 ${-r},${-r} v${-(h - 2 * r)} q0,${-r} ${r},${-r} Z`;
    const KINDS = {
      can: { w: 0.075, h: 0.11, mat: "metal", pal: ["#c0392b", "#d68a1f", "#2e7d5b", "#2f5f9e", "#8e3b8e"], parts: (c) => [[RR(-0.0375, -0.11, 0.075, 0.11, 0.008), "#c9ccce"], [R(-0.0375, -0.095, 0.075, 0.075), c]] },
      tin: { w: 0.1, h: 0.065, mat: "metal", pal: ["#b8463a", "#3f7f4f", "#c9a23a", "#5a6fa8"], parts: (c) => [[RR(-0.05, -0.065, 0.1, 0.065, 0.01), "#c9ccce"], [R(-0.05, -0.05, 0.1, 0.035), c]] },
      bottle: { w: 0.07, h: 0.25, mat: "plastic", pal: ["#9fd0ea", "#b9e2f0"], parts: (c) => [[`M-0.035,0 v-0.17 q0,-0.03 0.02,-0.04 v-0.025 h0.03 v0.025 q0.02,0.01 0.02,0.04 v0.17 Z`, c], [R(-0.012, -0.25, 0.024, 0.016), "#2f6db0"], [R(-0.035, -0.12, 0.07, 0.04), "#e9f4fb"]] },
      jug: { w: 0.14, h: 0.28, mat: "plastic", pal: ["#e8eef0", "#cfe6f3"], parts: (c) => [[`M-0.07,0 v-0.2 q0,-0.04 0.035,-0.05 h0.07 q0.035,0.01 0.035,0.05 v0.2 Z`, c], [R(-0.02, -0.28, 0.04, 0.03), "#3a78c2"], [`M0.035,-0.24 q0.05,0 0.05,0.06 v0.04 h-0.02 v-0.04 q0,-0.035 -0.03,-0.035 Z`, c]] },
      jar: { w: 0.09, h: 0.12, mat: "glass", pal: ["#d9a441", "#b5562f", "#c33b52", "#6f8f3a"], parts: (c) => [[RR(-0.045, -0.1, 0.09, 0.1, 0.012), c], [R(-0.04, -0.12, 0.08, 0.022), "#d4d4cc"]] },
      box: { w: 0.14, h: 0.22, mat: "paper", pal: ["#e2b33c", "#d9573b", "#4f8fc9", "#7bb14f", "#f0e1b4"], parts: (c) => [[R(-0.07, -0.22, 0.14, 0.22), c], [R(-0.05, -0.17, 0.1, 0.07), "#fbf3df"]] },
      med_kit: { w: 0.22, h: 0.14, mat: "plastic", pal: ["#f4f4f0"], parts: (c) => [[RR(-0.11, -0.14, 0.22, 0.14, 0.015), c], [`M-0.015,-0.11 h0.03 v0.025 h0.025 v0.03 h-0.025 v0.025 h-0.03 v-0.025 h-0.025 v-0.03 h0.025 Z`, "#d7262f"], [R(-0.03, -0.155, 0.06, 0.015), "#9a9a94"]] },
      pills: { w: 0.045, h: 0.075, mat: "plastic", pal: ["#e88a2d", "#f1c04a"], parts: (c) => [[R(-0.0225, -0.06, 0.045, 0.06), c], [R(-0.025, -0.075, 0.05, 0.016), "#f6f6f2"]] },
      battery: { w: 0.03, h: 0.06, mat: "metal", pal: ["#202326"], parts: (c) => [[R(-0.015, -0.055, 0.03, 0.055), c], [R(-0.015, -0.055, 0.03, 0.014), "#d6a632"], [R(-0.005, -0.06, 0.01, 0.005), "#c9ccce"]] },
      rice_bag: { w: 0.24, h: 0.3, mat: "soft", pal: ["#efe6cf", "#e6d3a6"], parts: (c) => [[`M-0.12,0 q-0.01,-0.15 0.01,-0.27 l0.03,-0.03 h0.16 l0.03,0.03 q0.02,0.12 0.01,0.27 Z`, c], [R(-0.07, -0.18, 0.14, 0.06), "#c9452f"]] },
      ammo_box: { w: 0.19, h: 0.11, mat: "metal", pal: ["#5f6b3a", "#4f5a30"], parts: (c) => [[R(-0.095, -0.1, 0.19, 0.1), c], [R(-0.03, -0.115, 0.06, 0.015), "#2c3018"]] },
      rope: { w: 0.26, h: 0.08, mat: "soft", pal: ["#c7a46a", "#d8c18e"], parts: (c) => [[`M-0.13,-0.04 a0.13,0.04 0 1,0 0.26,0 a0.13,0.04 0 1,0 -0.26,0 Z`, c], [`M-0.08,-0.04 a0.08,0.022 0 1,0 0.16,0 a0.08,0.022 0 1,0 -0.16,0 Z`, "#a8864f"]] },
      torch: { w: 0.22, h: 0.045, mat: "metal", pal: ["#2c3034", "#c23b2b"], parts: (c) => [[R(-0.11, -0.035, 0.16, 0.03), c], [R(0.05, -0.045, 0.06, 0.045), c], [R(0.105, -0.04, 0.008, 0.035), "#fff2c4"]] },
      radio: { w: 0.12, h: 0.2, mat: "plastic", pal: ["#2b2f33", "#3d4a3a"], parts: (c) => [[RR(-0.06, -0.16, 0.12, 0.16, 0.012), c], [R(-0.04, -0.13, 0.08, 0.04), "#9fb7a2"], [R(0.03, -0.2, 0.01, 0.045), "#141414"]] },
      matches: { w: 0.06, h: 0.02, mat: "paper", pal: ["#d2443a", "#e2b33c"], parts: (c) => [[R(-0.03, -0.02, 0.06, 0.02), c]] },
      noodles: { w: 0.09, h: 0.1, mat: "paper", pal: ["#f2f0ea", "#f4d35e"], parts: (c) => [[`M-0.045,-0.1 h0.09 l-0.01,0.1 h-0.07 Z`, c], [R(-0.042, -0.07, 0.084, 0.025), "#d9433a"]] },
      cloth: { w: 0.2, h: 0.07, mat: "soft", pal: ["#4f6d8f", "#8f4f4f", "#6f7f5f", "#c9b48a"], parts: (c) => [[`M-0.1,0 q-0.01,-0.05 0.02,-0.07 h0.16 q0.03,0.02 0.02,0.07 Z`, c]] },
      tool: { w: 0.22, h: 0.04, mat: "metal", pal: ["#9aa2a8", "#c23b2b"], parts: (c) => [[R(-0.11, -0.03, 0.12, 0.02), "#9aa2a8"], [R(0.01, -0.04, 0.1, 0.035), c]] },
    };
    const parseItems = (L) => { const out = []; for (const e of Array.isArray(L) ? L : []) { const m = /^([a-z_]+)(?:\*(\d+))?$/.exec(String(isObjS(e) ? e.kind : e)); if (!m || !KINDS[m[1]]) continue; for (let i = 0; i < +(isObjS(e) ? e.n ?? 1 : m[2] || 1); i++) out.push(m[1]); } return out; };

    // ---------------------------------------------------------------- containers drawn by the kit (metres; origin = the floor point x, y)
    const CONT = {
      shelf: { w: 1.2, h: 1.8, boards: [0.12, 0.58, 1.04, 1.5], inside: false },
      table: { w: 1.2, h: 0.74, boards: [0.74], inside: false },
      crate: { w: 0.7, h: 0.42, boards: [0.39, 0.34], inside: true, rim: 0.42 }, // two rows heaped just under the rim: the tops show over it
      box: { w: 0.55, h: 0.38, boards: [0.35, 0.3], inside: true, rim: 0.38 },
      duffel: { w: 0.8, h: 0.3, boards: [0.06], inside: true, rim: 0.24, bag: true },
      backpack: { w: 0.38, h: 0.52, boards: [0.1], inside: true, rim: 0.46, bag: true },
    };
    const isBag = (o) => !!(CONT[o.kind] && CONT[o.kind].inside);

    function geomOf(S, o) {
      if (o._scG) return o._scG;
      const ppm = ppmS(S, o.x, o.y), C = CONT[o.kind];
      let lines;
      if (C) { const w = (o.w ?? C.w) * ppm, pad = C.inside ? 0.07 * ppm : 0.04 * ppm; lines = C.boards.map((b) => [o.x - w / 2 + pad, o.y - b * ppm, o.x + w / 2 - pad]); }
      else lines = (o.shelves || []).filter((l) => Array.isArray(l) && l.length >= 3).map((l) => [Math.min(l[0], l[2]), l[1], Math.max(l[0], l[2])]);
      return hidS(o, "_scG", { ppm, lines, C, w: C ? (o.w ?? C.w) * ppm : 0 });
    }

    // ---------------------------------------------------------------- OBJ stash
    guardS("stash");
    OBJ.stash = {
      make(g, o, id) {
        const E = { G: el("g", {}, g), id };
        E.back = el("g", {}, E.G); E.items = el("g", {}, E.G); E.front = el("g", {}, E.G);
        return E;
      },
      draw(E, o, t, on, S) {
        S = S || o._stage; const G = geomOf(S, o);
        E.G.setAttribute("opacity", on ? 1 : 0); if (!on) return;
        if (!E.built) { E.built = true; buildCont(E, o, G); }
        if (G.C && G.C.bag) { const n = (o._scIn || []).filter((T) => T <= t).length, k = 1 + Math.min(0.35, 0.05 * n); E.front.setAttribute("transform", `translate(${f1s(o.x)},${f1s(o.y)}) scale(1,${f3s(k)}) translate(${f1s(-o.x)},${f1s(-o.y)})`); E.back.setAttribute("transform", E.front.getAttribute("transform")); }
        for (const it of o._scItems || []) drawItem(S, o, E, it, t);
      },
    };
    function buildCont(E, o, G) {
      const C = G.C; if (!C) return;
      const p = G.ppm, x = o.x, y = o.y, w = G.w, h = C.h * p, sw = Math.max(1.2, Math.min(2.6, 0.012 * p)), col = o.color;
      const P = (d, fill, host, extra) => el("path", { d, fill, stroke: INK, "stroke-width": f1s(sw), "stroke-linejoin": "round", ...(extra || {}) }, host);
      if (o.kind === "shelf" || o.kind === "table") {
        const c = col || (o.kind === "shelf" ? "#8d969c" : "#b48a5e"), dk = o.kind === "shelf" ? "#5f676d" : "#7a5a3a";
        if (o.kind === "shelf") { P(R(x - w / 2, y - h, 0.05 * p, h), dk, E.back); P(R(x + w / 2 - 0.05 * p, y - h, 0.05 * p, h), dk, E.back); el("path", { d: R(x - w / 2 + 0.05 * p, y - h, w - 0.1 * p, h - 0.02 * p), fill: "#3a3f43", opacity: 0.35 }, E.back); }
        else { P(R(x - w / 2 + 0.04 * p, y - h, 0.035 * p, h), dk, E.back); P(R(x + w / 2 - 0.075 * p, y - h, 0.035 * p, h), dk, E.back); }
        for (const b of C.boards) P(R(x - w / 2, y - b * p, w, 0.035 * p), c, E.front);
        return;
      }
      const rim = C.rim * p, c = col || { crate: "#b98a52", box: "#c9a46e", duffel: "#3f5368", backpack: "#7a4b3a" }[o.kind];
      const dk = shadeHex(c, 0.62);
      if (o.kind === "crate" || o.kind === "box") {
        P(`M${f1s(x - w / 2 + 0.05 * p)},${f1s(y - rim - 0.07 * p)} h${f1s(w - 0.1 * p)} v${f1s(0.1 * p)} h${f1s(-(w - 0.1 * p))} Z`, dk, E.back); // the far rim, seen over the front
        P(R(x - w / 2, y - rim, w, rim), c, E.front);
        if (o.kind === "crate") for (let k = 1; k < 3; k++) el("path", { d: `M${f1s(x - w / 2)},${f1s(y - (rim * k) / 3)} h${f1s(w)}`, stroke: dk, "stroke-width": f1s(sw * 0.7) }, E.front);
        else { P(`M${f1s(x - w / 2)},${f1s(y - rim)} l${f1s(-0.12 * p)},${f1s(-0.14 * p)} l${f1s(0.2 * p)},${f1s(0.02 * p)} Z`, c, E.front); P(`M${f1s(x + w / 2)},${f1s(y - rim)} l${f1s(0.12 * p)},${f1s(-0.14 * p)} l${f1s(-0.2 * p)},${f1s(0.02 * p)} Z`, c, E.front); }
        return;
      }
      if (o.kind === "duffel") {
        P(`M${f1s(x - w / 2)},${f1s(y)} q${f1s(-0.04 * p)},${f1s(-0.3 * p)} ${f1s(0.12 * p)},${f1s(-0.3 * p)} h${f1s(w - 0.24 * p)} q${f1s(0.16 * p)},0 ${f1s(0.12 * p)},${f1s(0.3 * p)} Z`, dk, E.back);
        P(`M${f1s(x - w / 2)},${f1s(y)} q${f1s(-0.03 * p)},${f1s(-0.2 * p)} ${f1s(0.1 * p)},${f1s(-0.22 * p)} q${f1s(w / 2 - 0.1 * p)},${f1s(0.05 * p)} ${f1s(w - 0.2 * p)},0 q${f1s(0.13 * p)},${f1s(0.02 * p)} ${f1s(0.1 * p)},${f1s(0.22 * p)} Z`, c, E.front);
        P(R(x - 0.06 * p, y - 0.27 * p, 0.12 * p, 0.035 * p), dk, E.front);
        return;
      }
      if (o.kind === "backpack") {
        P(RR(x - w / 2, y - h, w, h, 0.07 * p), dk, E.back);
        P(`M${f1s(x - w / 2)},${f1s(y - rim)} h${f1s(w)} v${f1s(rim - 0.05 * p)} q0,${f1s(0.05 * p)} ${f1s(-0.05 * p)},${f1s(0.05 * p)} h${f1s(-(w - 0.1 * p))} q${f1s(-0.05 * p)},0 ${f1s(-0.05 * p)},${f1s(-0.05 * p)} Z`, c, E.front);
        P(R(x - w * 0.3, y - rim * 0.55, w * 0.6, rim * 0.32), shadeHex(c, 0.85), E.front);
        P(`M${f1s(x - w / 2)},${f1s(y - rim)} l${f1s(w * 0.1)},${f1s(-0.13 * p)} h${f1s(w * 0.8)} l${f1s(w * 0.1)},${f1s(0.13 * p)} Z`, c, E.front); // the flap thrown back
      }
    }
    // a thing's <g> (built once) and its place this frame
    function itemG(S, o, E, it) {
      if (it.g) return it.g;
      const K = KINDS[it.kind], g = el("g", {}, E.items);
      for (const [d, fill] of K.parts(it.col)) el("path", { d, fill, stroke: INK, "stroke-width": 1.3, "vector-effect": "non-scaling-stroke", "stroke-linejoin": "round" }, g);
      it.g = g; return g;
    }
    function host(S, E, it, front) { const want = front ? (S.front || E.items) : E.items; if (it.g.parentNode !== want) want.appendChild(it.g); }
    function handPx(S, ev) { const A = S.actors[ev.actor]; if (!A || !A.handPx) return null; const h = A.handPx[ev.hand ?? 1]; return h ? [h[0], h[1] + 0.03 * (it0ppm(S, A))] : null; }
    const it0ppm = (S, A) => (A.cur ? ppmS(S, A.cur.x, A.cur.y) : 100);
    function drawItem(S, o, E, it, t) {
      const g = itemG(S, o, E, it);
      // where is it at t: home (or its laid place) → in a hand → in / laid / tossed / held
      let st = it.home && !it.hidden ? { at: it.home, rot: it.rot || 0, vis: true } : { vis: false };
      let front = false;
      for (const ev of it.ev) {
        if (ev.t > t) break;
        if (ev.type === "grab") { st = { hand: ev, vis: true }; front = true; }
        else if (ev.type === "into") { const u = (t - ev.t) / 0.14; st = u < 1 && ev.at ? { at: ev.at, vis: true, k: 1 - smS(u) } : { vis: false }; front = u < 1; } // into the backpack (no point): gone behind the shoulder
        else if (ev.type === "place") { st = { at: ev.at, rot: 0, vis: true }; front = false; }
        else if (ev.type === "fall") { const D = ev.dur, u = clamp((t - ev.t) / D, 0, 1), x = lerp(ev.from[0], ev.to[0], u), arc = ev.arc ?? 0, y = lerp(ev.from[1], ev.to[1], u * u) - arc * 4 * u * (1 - u), bounce = u >= 1 ? Math.max(0, Math.sin(Math.min(1, (t - ev.t - D) / 0.22) * Math.PI)) * 0.04 * it.ppm * Math.max(0, 1 - (t - ev.t - D) / 0.22) : 0; st = { at: [x, y - bounce], rot: lerp(0, ev.rot, smS(u)), vis: true }; front = false; }
      }
      if (!st.vis) { g.setAttribute("opacity", 0); return; }
      let at = st.at, rot = st.rot || 0;
      if (st.hand) { const h = handPx(S, st.hand); if (!h) { g.setAttribute("opacity", 0); return; } at = [h[0], h[1] + KINDS[it.kind].h * it.ppm * 0.45]; rot = 0; }
      host(S, E, it, front);
      const k = st.k ?? 1, sc = it.ppm * k;
      g.setAttribute("opacity", 1);
      g.setAttribute("transform", `translate(${f1s(at[0])},${f1s(at[1])}) rotate(${f1s(rot)}) scale(${f3s(sc)})`);
    }

    // ---------------------------------------------------------------- mount: lay the things out, expand the steps
    function layout(S, o, warn) {
      if (o._scItems) return o._scItems;
      const G = geomOf(S, o), r = rndS((o.seed ?? 0) + ":" + (o.id || "st")), list = parseItems(o.items || []);
      if (o.mix) for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
      const items = [], cur = G.lines.map((l) => l[0]);
      let li = 0;
      for (const kind of list) {
        const K = KINDS[kind], w = K.w * G.ppm * 1.08 + 0.01 * G.ppm;
        while (li < G.lines.length && cur[li] + w > G.lines[li][2]) li++;
        if (li >= G.lines.length) { warn.push(`stash ${o.id}: no room for ${kind} (${list.length} things on ${G.lines.length} shelf line(s))`); break; }
        const x = cur[li] + w / 2 + (r() - 0.5) * 0.01 * G.ppm; cur[li] += w;
        items.push({ kind, home: [x, G.lines[li][1]], line: li, ppm: G.ppm, col: K.pal[Math.floor(r() * K.pal.length)], ev: [], rot: 0, hidden: !!(G.C && G.C.bag) });
      }
      hidS(o, "_scFree", cur.slice());
      return hidS(o, "_scItems", items);
    }
    // a free spot on a surface stash (a table / shelf): left → right on its first line with room
    function slotOn(S, o, kind) {
      const G = geomOf(S, o), K = KINDS[kind], w = K.w * G.ppm * 1.15 + 0.012 * G.ppm, F = o._scFree || hidS(o, "_scFree", G.lines.map((l) => l[0]));
      for (let i = 0; i < G.lines.length; i++) if (F[i] + w <= G.lines[i][2]) { const x = F[i] + w / 2; F[i] += w; return [x, G.lines[i][1]]; }
      return null;
    }
    function takeList(spec, avail, n0) {
      if (spec === "all") return avail.slice();
      if (typeof spec === "number" || spec == null) return avail.slice(0, spec ?? n0);
      const want = parseItems(spec), out = [], pool = avail.slice();
      for (const k of want) { const i = pool.findIndex((it) => it.kind === k); if (i >= 0) out.push(pool.splice(i, 1)[0]); }
      return out;
    }
    const PACE = { calm: { r: 0.42, c: 0.45, g: 0.16, walk: 1.1 }, rush: { r: 0.24, c: 0.26, g: 0.04, walk: 2.4 } };
    const bodyPose = (hM) => (hM < 0.62 ? "crouch" : hM < 1.0 ? "reach_down" : null); // the thing's middle above the floor (m)

    HOOKS.onMount("scavenge", {
      pre(S) {
        const stashes = S.objs.filter((ob) => ob.o.type === "stash").map((ob) => ob.o);
        const uses = S.list.some((A) => (A.do || []).some((q) => q && (q.rummage || q.unpack || q.count_items)));
        if (!stashes.length && !uses) return;
        const warn = hidS(S, "_scwarn", []), events = hidS(S, "_scEv", []);
        for (const ob of S.objs) { const o = ob.o; if (o.type !== "stash") continue; if (CONT[o.kind] && o.layer !== "back" && !ob.sortable) { if (ob.g.parentNode) ob.g.parentNode.removeChild(ob.g); ob.sortable = true; } layout(S, o, warn); }
        const byId = (id) => stashes.find((o) => o.id === id) || null;
        for (const A of S.list) {
          const L = A.do || []; if (!L.some((q) => q && (q.rummage || q.unpack || q.count_items))) continue;
          const add = [], segs = hidS(A, "_scH", []);
          for (const q of L.slice().sort((a, b) => a.t - b.t)) {
            const W = q.rummage || q.unpack || q.count_items; if (!W || typeof q.t !== "number") continue;
            const mode = q.rummage ? "rummage" : q.unpack ? "unpack" : "count";
            const cfg = isObjS(W) ? W : { stash: W };
            const P = PACE[cfg.pace === "rush" ? "rush" : "calm"];
            const st0 = withCurS(S, () => actorState(A, q.t, S.plate));
            const hand = cfg.hand ?? (st0.prop && !(isObjS(st0.prop) && st0.prop.hand === 0) ? 0 : 1);
            let x = st0.x, y = st0.y, face = st0.face || 1, T = q.t;
            const ppm = ppmS(S, x, y), reach = 0.38 * ppm, basePose = typeof st0.pose === "string" ? st0.pose : "stand";
            const src = mode === "unpack" ? (cfg.from && cfg.from !== "back" ? byId(cfg.from) : null) : byId(cfg.stash);
            const dstId = mode === "unpack" ? cfg.to : cfg.into, dst = dstId && dstId !== "back" && dstId !== "hand" ? byId(dstId) : null;
            if (mode !== "unpack" && !src) { warn.push(`${A.key}: ${mode} — no stash "${cfg.stash}"`); continue; }
            if (mode === "unpack" && !dst) { warn.push(`${A.key}: unpack — no stash "${cfg.to}" to lay things on`); continue; }
            if (dstId && dstId !== "back" && dstId !== "hand" && !dst) warn.push(`${A.key}: ${mode} into "${dstId}" — no such stash (into the backpack instead)`);
            // the things this step handles, in hand order
            let jobs = [];
            if (mode === "count") {
              // what lies on it at T: never taken, or laid there before T
              const posAt = (it) => { let p = it.home && !it.hidden ? it.home : null; for (const e of it.ev) { if (e.t > T) break; if (e.type === "grab" || e.type === "into" || e.type === "fall") p = null; if (e.type === "place") p = e.at; } return p; };
              const items = src._scItems.map((it) => ({ it, p: posAt(it) })).filter((x) => x.p).sort((a, b) => a.p[0] - b.p[0]).slice(0, cfg.n ?? 99);
              jobs = items.map(({ it, p }) => ({ it, count: true, at: p }));
            } else if (mode === "unpack" && !src) {
              const kinds = typeof cfg.items === "number" ? Array.from({ length: cfg.items }, (_, i) => ["can", "tin", "bottle", "box"][i % 4]) : parseItems(cfg.items || ["can*3"]);
              jobs = kinds.map((kind, i) => { const K = KINDS[kind], it = { kind, home: null, ppm: geomOf(S, dst).ppm, col: K.pal[hash(kind + dst.id + i) % K.pal.length], ev: [], rot: 0, fromBack: true }; dst._scItems.push(it); return { it }; });
            } else {
              const avail = src._scItems.filter((it) => it.home && !it.ev.some((e) => e.type === "grab"));
              const toss = Math.max(0, cfg.toss | 0);
              const take = takeList(mode === "unpack" ? cfg.items ?? avail.length : cfg.take, avail, 2);
              const junk = avail.filter((it) => !take.includes(it)).slice(0, toss);
              // nearest first, then on along the shelf: no walking back and forth
              const sx = st0.x, byX = (a, b) => Math.abs(a.home[0] - sx) - Math.abs(b.home[0] - sx);
              jobs = [...junk.sort(byX).map((it) => ({ it, toss: true })), ...take.sort(byX).map((it) => ({ it }))];
              if (!take.length) warn.push(`${A.key}: ${mode} — nothing to take in "${src.id}"`);
            }
            if (!jobs.length) continue;
            // timing: fit into dur when written
            const per = mode === "count" ? (cfg.each ?? 0.4) : P.r + P.c + P.g;
            const scale = cfg.dur ? clamp(cfg.dur / (jobs.length * per + 0.3), 0.45, 2.2) : 1;
            const r = (mode === "count" ? per * 0.6 : P.r) * scale, c = (mode === "count" ? per * 0.4 : P.c) * scale, gap = P.g * scale;
            const rnd = rndS(A.key + ":" + q.t);
            let spill = Math.max(0, cfg.spill | 0), lastPose = null, prevTo = null;
            const backPt = { rig: [-12, -74] }; // the backpack's mouth behind the shoulder
            for (let j = 0; j < jobs.length; j++) {
              const { it } = jobs[j];
              const Kh = KINDS[it.kind].h * it.ppm, base = jobs[j].at || it.home, from = mode === "unpack" && !src ? backPt : { px: [base[0], base[1] - Kh * (mode === "count" ? 1.6 : 0.5)] };
              // stand so the thing is within reach: a side step along a long shelf (walk: false = never)
              const tgtX = from.px ? from.px[0] : x + face * reach;
              // a crate / box / bag on the floor: stand beside it, never in it (its near edge + 0.06 m)
              const edge = src && CONT[src.kind] && src.kind !== "shelf" && src.kind !== "table" ? Math.abs(tgtX - (src.x - Math.sign(src.x - x || face) * geomOf(S, src).w / 2)) + 0.06 * ppm : 0;
              const reachJ = Math.max(reach, edge);
              if (from.px && cfg.walk !== false && Math.abs(tgtX - (x + face * reachJ)) > 0.32 * ppm) {
                const nf = Math.sign(tgtX - x) || face, wx = tgtX - nf * reachJ, d = Math.abs(wx - x), dur = clamp(d / (P.walk * ppm), 0.3, 1.6);
                add.push({ t: +T.toFixed(3), go: { to: [+wx.toFixed(1), y], gait: cfg.pace === "rush" ? "run" : "walk", dur: +dur.toFixed(3), face: nf } });
                if (prevTo) segs.push({ a: T, b: T + Math.min(0.25, dur), from: prevTo, to: null, h: hand }); prevTo = null;
                x = wx; face = nf; T += dur;
              } else if (from.px && Math.sign(from.px[0] - x) && Math.sign(from.px[0] - x) !== face && Math.abs(from.px[0] - x) > 0.1 * ppm) { face = -face; add.push({ t: +T.toFixed(3), face }); }
              // the body for the thing's height
              const hM = from.px ? (y - from.px[1]) / ppm : 1.2, bp = bodyPose(hM);
              if (bp !== lastPose) { add.push({ t: +(T - 0.04).toFixed(3), pose: bp || basePose, blend: 0.22 * Math.min(1, scale) + 0.06 }); lastPose = bp; }
              const tg = T + r, te = tg + c;
              // the hand: to the thing, then to where it goes
              segs.push({ a: T, b: tg, from: prevTo, to: from, h: hand });
              let to;
              if (jobs[j].count) { to = { px: [base[0], base[1] - Kh * 1.2] }; segs.push({ a: tg, b: te, from, to, h: hand }); prevTo = to; T = te; continue; }
              it.ev.push({ t: tg, type: "grab", actor: A.key, hand });
              events.push({ T: tg, g: it.kind, mat: KINDS[it.kind].mat, kind: "grab", actor: A.key, x: from.px ? from.px[0] : x });
              if (jobs[j].toss) {
                const fx = x - face * (0.5 + 0.7 * rnd()) * ppm, fy = y + (rnd() - 0.3) * 0.12 * ppm, rel = tg + c * 0.55;
                to = { rig: [-4, -66] };
                const hsA = (A.s || scaleAt(S.plate, y, x)) * (A.spec.height || 1), rp = [x + face * -4 * hsA, y - 66 * hsA + KINDS[it.kind].h * it.ppm * 0.45];
                it.ev.push({ t: rel, type: "fall", from: rp, to: [fx, fy], dur: 0.42, arc: 0.45 * ppm, rot: 70 + 200 * rnd() });
                events.push({ T: rel + 0.42, g: it.kind, mat: KINDS[it.kind].mat, kind: "land", actor: A.key, x: fx });
                segs.push({ a: tg, b: rel, from, to, h: hand, fling: true });
                prevTo = to; T = rel + gap; continue;
              }
              if (dst && isBag(dst)) {
                const G = geomOf(S, dst), mouth = [dst.x + (rnd() - 0.5) * 0.25 * G.w, dst.y - (CONT[dst.kind].rim + 0.02) * G.ppm];
                if (Math.abs(mouth[0] - x) > 1.0 * ppm) { // the bag is too far to reach: a short underarm throw into it
                  const hsA = (A.s || scaleAt(S.plate, y, x)) * (A.spec.height || 1), side = Math.sign(mouth[0] - x) === face ? 1 : -1, rp = [x + face * side * 14 * hsA, y - 55 * hsA + KINDS[it.kind].h * it.ppm * 0.45], rel = tg + c * 0.6, fl = clamp(Math.abs(mouth[0] - rp[0]) / (5 * ppm), 0.35, 0.8);
                  to = { rig: [side * 14, -55] };
                  it.ev.push({ t: rel, type: "fall", from: rp, to: mouth, dur: fl, arc: 0.35 * ppm, rot: 160 * (rnd() - 0.5) }, { t: rel + fl, type: "into", at: mouth });
                  (dst._scIn || hidS(dst, "_scIn", [])).push(rel + fl); events.push({ T: rel + fl, g: it.kind, mat: "soft", kind: "into", actor: A.key, x: mouth[0] });
                  segs.push({ a: tg, b: rel, from, to, h: hand, fling: side < 0 });
                  prevTo = to; T = rel + gap; continue;
                }
                to = { px: mouth }; it.ev.push({ t: te, type: "into", at: mouth }); (dst._scIn || hidS(dst, "_scIn", [])).push(te); events.push({ T: te, g: it.kind, mat: "soft", kind: "into", actor: A.key, x: mouth[0] });
              }
              else if (dst) { const sp = slotOn(S, dst, it.kind); if (!sp) { warn.push(`${A.key}: no room left on "${dst.id}" for ${it.kind}`); to = backPt; it.ev.push({ t: te, type: "into", at: null }); } else { to = { px: [sp[0], sp[1] - KINDS[it.kind].h * it.ppm * 0.45] }; it.ev.push({ t: te, type: "place", at: sp }); events.push({ T: te, g: it.kind, mat: KINDS[it.kind].mat, kind: "place", actor: A.key, x: sp[0] }); } }
              else if (dstId === "hand" && j === jobs.length - 1) { to = null; }
              else { to = backPt; it.ev.push({ t: te, type: "into", at: null }); events.push({ T: te, g: it.kind, mat: "soft", kind: "into", actor: A.key, x }); }
              segs.push({ a: tg, b: te, from, to, h: hand });
              // a neighbour knocked off the shelf in a hurry
              if (spill > 0 && src && rnd() < 0.6) {
                const nb = src._scItems.filter((o2) => o2 !== it && o2.home && o2.line === it.line && !o2.ev.length && Math.abs(o2.home[0] - it.home[0]) < 0.4 * it.ppm)[0];
                if (nb) { spill--; const fx = nb.home[0] + face * (0.1 + 0.3 * rnd()) * ppm, fy = src.y + (0.05 + 0.1 * rnd()) * ppm; nb.ev.push({ t: tg + 0.05, type: "fall", from: nb.home.slice(), to: [fx, fy], dur: Math.max(0.2, Math.sqrt(Math.max(0.05, (fy - nb.home[1]) / ppm) / 4.9)), arc: 0, rot: 80 + 30 * rnd() }); events.push({ T: tg + 0.05 + 0.35, g: nb.kind, mat: KINDS[nb.kind].mat, kind: "land", x: fx }); }
              }
              prevTo = to; T = te + gap;
            }
            // the hand back to the pose, the body back up
            if (prevTo) segs.push({ a: T, b: T + 0.3, from: prevTo, to: null, h: hand });
            if (lastPose) add.push({ t: +(T + 0.02).toFixed(3), pose: basePose, blend: 0.3 });
            if (dstId === "hand") { const last = jobs[jobs.length - 1]; if (last && !last.count && !last.toss) hidS(A, "_scHeld", { it: last.it, t: T }); }
          }
          if (add.length) A.do = [...(A.do || []), ...add].sort((a, b) => a.t - b.t);
        }
        for (const o of stashes) for (const it of o._scItems || []) it.ev.sort((a, b) => a.t - b.t);
      },
    });
    // the reaching hand (side view; front / back views keep the pose): 2-bone IK from the shoulder to the target, blended in and out
    function ik2(sh, T, L1, L2) {
      const dx = T[0] - sh[0], dy = T[1] - sh[1], d0 = Math.hypot(dx, dy) || 1e-3, d = clamp(d0, Math.abs(L1 - L2) + 0.5, (L1 + L2) * 0.985), a = Math.atan2(dy, dx);
      const cb = clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1), B = Math.acos(cb);
      const e1 = [sh[0] + Math.cos(a + B) * L1, sh[1] + Math.sin(a + B) * L1], e2 = [sh[0] + Math.cos(a - B) * L1, sh[1] + Math.sin(a - B) * L1];
      const e = e1[1] >= e2[1] ? e1 : e2, hd = [sh[0] + Math.cos(a) * d, sh[1] + Math.sin(a) * d];
      return [e, hd];
    }
    HOOKS.onJoints("scavenge", (A, st, t, depth, J) => {
      const L = A && A._scH; if (!L || !L.length || !J || !st || !Array.isArray(J.hand) || !J.sh || (J.view && J.view !== "side")) return J;
      let s = null; for (const g of L) if (t >= g.a && t <= g.b + 1e-6) { s = g; break; }
      if (!s) return J;
      const h = s.h, hs = (st.rideS || st.sNow || 1) * (A.spec.height || 1), f = st.face || 1; if (!Number.isFinite(st.x) || !(hs > 0)) return J;
      const e0 = J.elbow[h], h0 = J.hand[h]; if (!e0 || !h0) return J;
      const rig = (P) => (!P ? h0 : P.rig ? P.rig : [(P.px[0] - st.x) / (f * hs), (P.px[1] - st.y) / hs]);
      const u = smS((t - s.a) / Math.max(0.01, s.b - s.a));
      let T = [lerp(rig(s.from)[0], rig(s.to)[0], u), lerp(rig(s.from)[1], rig(s.to)[1], u)];
      if (s.fling) T = [T[0] - 6 * Math.sin(Math.PI * u), T[1] - 10 * Math.sin(Math.PI * u)]; // the arm swings up and back to fling
      const L1 = Math.hypot(e0[0] - J.sh[0], e0[1] - J.sh[1]), L2 = Math.hypot(h0[0] - e0[0], h0[1] - e0[1]);
      const [e, hd] = ik2(J.sh, T, L1, L2), elbow = J.elbow.slice(), hand = J.hand.slice(); elbow[h] = e; hand[h] = hd;
      return { ...J, elbow, hand };
    });
    window.H2Stage.SCAV = {
      kinds: Object.keys(KINDS),
      // foley: { T (stage time), g (sound group), why, key, x, actor }
      events(S) {
        const out = [];
        for (const e of S._scEv || []) {
          const g = e.kind === "into" ? "cp-cloth" : e.kind === "place" ? "wood-place" : e.kind === "land" ? (e.mat === "metal" ? "sl-clatter-can" : e.mat === "glass" ? "sl-bottle-smash" : "cp-plastic") : e.mat === "metal" ? "wood-pick" : "cp-plastic";
          out.push({ T: e.T, g, vol: e.kind === "grab" ? 0.45 : e.kind === "land" ? 0.8 : 0.6, why: `scavenge ${e.kind} ${e.g}`, key: `sc_${e.kind}_${e.g}_${e.T.toFixed(2)}`, x: e.x, actor: e.actor });
        }
        return out;
      },
      summary(S) { const st = S.objs.filter((ob) => ob.o.type === "stash").map((ob) => ({ id: ob.o.id, n: (ob.o._scItems || []).length, taken: (ob.o._scItems || []).filter((it) => it.ev.some((e) => e.type === "grab")).length })); return { stashes: st, events: (S._scEv || []).length, warn: S._scwarn || [] }; },
    };
  }
