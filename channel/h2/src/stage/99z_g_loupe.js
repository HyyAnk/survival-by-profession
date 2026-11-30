  // ================================================================ ENGINE PASS G · THE LOUPE (2026-11-30, owner on H2-E037 41:19 — no motion level, opt-in by name)
  // Guide: pipeline/h2/guide/writing-text.md "Loupe — the zoom bubble (engine pass G)". "Zooming into the logbook is so blurry it can't be
  // read — show a bubble that zooms out of the book, really a redrawn page so the detail is sharp."
  //  · OBJ loupe (G1) — a magnifier bubble that POPS OUT of a small thing in the scene (`from`, stage px) and shows it REDRAWN big and sharp.
  //    The bubble lives in its own <svg> laid over the camera (outside `.h2cam`), so it is drawn at the frame's own resolution whatever the
  //    camera zoom (the camera's CSS scale never resamples it): x / y / w / h / r are FRAME px (1920 × 1080) by default; `space: "stage"`
  //    places and sizes it in stage px through the camera instead. `from` is followed through the camera every frame (onFrame hook `loupe`,
  //    after the camera is set), the tail / ring point at it. Content (all vector, the channel's single-stroke hand font of OBJ writing):
  //      page    { kind: "page", title?, lines: [] | text, hand?: "adult" | "child" | "print", ruled? (true), margin? (true), paper?, ink?,
  //                size? (letter px), write?: [t0, t1] | step? (s per line, from the pop), done?, marks? (OBJ writing marks) }
  //      logbook { kind: "logbook", left: { text, hand?, write? }, right: { … }, spreads?: [{ left, right }, …] (the next spreads),
  //                flip?: [t, …] (turns to the next spread), flipDur? (0.6), cover? ("#2c3e63"), hand? (both pages), size? }
  //      label   { kind: "label", text, hand? ("print"), bg? ("#f2c230"), ink?, border? }
  //      object  { kind: "object", objects: [{ type, … }] (any OBJ, drawn in stage px), box: [x0, y0, x1, y1] (the region shown), bg? }
  //    Options: at, until?, on?, pop? (0.35 s scale-out from `from`), out? (0.3), shape? "rounded" | "round" | "card", tail? "cone" (true)
  //    | "wedge" | false, ring? (true | stage px radius round `from`), tilt? (deg), shadow? (true), glint? (true on round / rounded).
  //    Warnings `S._lpwarn` (validate): letters under 16 px on screen, the bubble off the frame, a face under the bubble.
  //    Foley: H2Stage.LOUPE.events — "loupe-pop" at the pop, "paper-flip" at each flip, "loupe-write" while lines write on, "loupe-out".
  //  · G2 — a `logbook_open` with a time window (`until` / `on`: the fused Master Take writes `until`) hands that window to the page
  //    writing it makes (before, the pages of every shot of a take drew at once, stacked). A logbook_open without a window: unchanged.
  {
    if (OBJ.loupe) throw new Error("H2 stage: pass G object name taken: loupe");
    const LP = (window.H2Stage.LOUPE = window.H2Stage.LOUPE || {});
    const g1 = (v) => (Math.round(v * 10) / 10).toString(), g3 = (v) => (Math.round(v * 1000) / 1000).toString();
    const hidG = (o, k, v) => { Object.defineProperty(o, k, { value: v, configurable: true, enumerable: false, writable: true }); return v; };
    const sidG = (id) => String(id).replace(/[^a-zA-Z0-9_-]/g, "");
    const backOut = (u) => { const c1 = 1.4, c3 = c1 + 1, v = u - 1; return 1 + c3 * v * v * v + c1 * v * v; };
    const HAND = {
      adult: { ink: "#1d2430", jitter: 0.35, slant: 6, lead: 1.55, tool: "pen" },
      child: { ink: "#22314f", jitter: 1.25, slant: -3, lead: 1.45, tool: "pen" },
      print: { ink: "#141414", jitter: 0.12, slant: 0, lead: 1.45, tool: "marker" },
      marker: { ink: "#141414", jitter: 0.55, slant: 3, lead: 1.45, tool: "marker" },
    };
    const handOf = (h) => HAND[h] || HAND.adult;
    const DEF = { page: [640, 420], logbook: [900, 470], label: [560, 220], object: [600, 420] };

    // ---------------------------------------------------------------- text through OBJ writing (vector, one size per bubble)
    const textOf = (spec) => (spec == null ? "" : typeof spec === "string" ? spec : [spec.title, ...(spec.lines || [])].filter((x) => x != null && x !== "").join("\n") || String(spec.text ?? ""));
    const quadR = (R) => [[R[0], R[1]], [R[2], R[1]], [R[2], R[3]], [R[0], R[3]]];
    function wObj(R, text, hand, extra) {
      const H = handOf(hand);
      return { type: "writing", surface: "paper", bg: false, shadow: false, ruled: false, text, quad: quadR(R), tool: H.tool, ink: H.ink, jitter: H.jitter, slant: H.slant, lead: H.lead, align: "left", valign: "top", pad: 0.06, done: true, ...extra };
    }
    function fitSize(R, text, hand, cap, wrapOk) { // the biggest size (≤ cap) at which OBJ writing fits this text with NO line wrapped (dry layouts)
      if (!text) return 1e9;
      const paras = String(text).split("\n").length; let size = null;
      for (let k = 0; k < 40; k++) {
        const o = wObj(R, text, hand, size ? { size } : {}); try { OBJ.writing.make(el("g", {}, null), o, "lpfit"); } catch (e) { return 1e9; }
        const L = o._wr && o._wr.Lay; if (!L) return 1e9;
        if (size == null) { size = Math.min(L.size, cap ?? 1e9); if (wrapOk) return size; continue; }
        if (L.lines.length <= paras || size < 8) return size;
        size *= 0.93;
      }
      return size;
    }
    function mkText(parent, R, text, hand, size, extra, id) {
      if (!text) return null;
      const o = wObj(R, text, hand, { size, ...extra }), g = el("g", {}, parent);
      const E = OBJ.writing.make(g, o, id);
      return { o, E, g };
    }
    const writeWin = (spec, at, pop, nLines) => { // [t0, t1] of a write-on, or null (already written)
      if (!spec || spec.done) return null;
      if (Array.isArray(spec.write)) return spec.write;
      if (spec.step != null) { const t0 = at + pop + 0.1; return [t0, t0 + Math.max(0.3, nLines * spec.step)]; }
      return null;
    };
    // ruled lines under the written rows (from the writing's own layout: each row's baseline), repeated up and down over [x0, x1] × R
    function ruled(G, R, T, x0, x1, col) {
      const L = T && T.o._wr && T.o._wr.Lay; if (!L || !L.lines.length) return;
      const size = L.size, step = (T.o.lead || 1.5) * size, base = R[1] + L.lines[0].v1 + 0.14 * size; let d = "";
      for (let v = base - step * Math.floor((base - R[1] + 0.2 * size) / step); v < R[3] + 0.3 * size; v += step) if (v > R[1] - 0.2 * size) d += `M${g1(x0)},${g1(v)}L${g1(x1)},${g1(v)}`;
      if (d) el("path", { d, stroke: col || "#a9c0d6", "stroke-width": g1(Math.max(1.2, size * 0.05)), fill: "none" }, G);
    }

    // ---------------------------------------------------------------- the bubble's shape (local: centre 0,0)
    function shapeD(sh, w, h, ins) {
      const a = w / 2 - ins, b = h / 2 - ins;
      if (sh === "round") return `M${g1(-a)},0A${g1(a)},${g1(b)} 0 1,0 ${g1(a)},0A${g1(a)},${g1(b)} 0 1,0 ${g1(-a)},0Z`;
      const r = Math.max(0, (sh === "card" ? 12 : Math.min(w, h) * 0.13) - ins * 0.5);
      return `M${g1(-a + r)},${g1(-b)}H${g1(a - r)}Q${g1(a)},${g1(-b)} ${g1(a)},${g1(-b + r)}V${g1(b - r)}Q${g1(a)},${g1(b)} ${g1(a - r)},${g1(b)}H${g1(-a + r)}Q${g1(-a)},${g1(b)} ${g1(-a)},${g1(b - r)}V${g1(-b + r)}Q${g1(-a)},${g1(-b)} ${g1(-a + r)},${g1(-b)}Z`;
    }
    // the bubble's size + default place (frame px): x / y omitted → the upper side of the frame away from `from`
    function geomOf(o) {
      const C = o.content || {}, d = DEF[C.kind] || DEF.page, sh = o.shape || "rounded";
      let w = o.w, h = o.h;
      if (o.r != null) { w = h = 2 * o.r; }
      if (w == null && h == null) { w = d[0]; h = sh === "round" ? d[0] : d[1]; } else if (w == null) w = sh === "round" ? h : h * d[0] / d[1]; else if (h == null) h = sh === "round" ? w : w * d[1] / d[0];
      const F = Array.isArray(o.from) ? o.from : [960, 540];
      const x = o.x ?? (F[0] < 960 ? 1920 - 70 - w / 2 : 70 + w / 2), y = o.y ?? Math.max(60 + h / 2, Math.min(1080 - 60 - h / 2, F[1] > 540 ? 70 + h / 2 : 1080 - 70 - h / 2));
      return { w, h, x, y, sh };
    }

    // ---------------------------------------------------------------- content builders (local coords; clip = the bubble)
    function buildPage(G, o, gm, id, warn, S) {
      const C = o.content, W = gm.w, H = gm.h, pad = Math.min(W, H) * 0.09;
      const R = gm.sh === "round" ? [-W * 0.3, -H * 0.33, W * 0.36, H * 0.34] : [-W / 2 + pad * (C.margin === false ? 1 : 1.45), -H / 2 + pad * 0.8, W / 2 - pad, H / 2 - pad * 0.6]; // round: a box inscribed in the lens
      el("rect", { x: -W / 2, y: -H / 2, width: W, height: H, fill: C.paper || "#f4eedb" }, G);
      const text = textOf(C), H0 = handOf(C.hand), nL = text.split("\n").length;
      const size = C.size ?? fitSize(R, text, C.hand, H * 0.12);
      const lead = H0.lead;
      const RG = el("g", {}, G);
      if (C.margin !== false) el("path", { d: `M${g1(R[0] - pad * 0.35)},${g1(-H / 2)}L${g1(R[0] - pad * 0.35)},${g1(H / 2)}`, stroke: "#e39a9a", "stroke-width": 2.4 }, G);
      const ww = writeWin(C, o.at ?? 0, o.pop ?? 0.35, nL), marks = (C.marks || []).slice();
      if (C.title && C.underline !== false && !ww) marks.unshift({ kind: "underline", line: 0, at: "done" });
      const T = mkText(G, R, text, C.hand, size, { ink: C.ink || H0.ink, valign: C.valign || (gm.sh === "round" ? "middle" : "top"), ...(ww ? { done: false, write: ww } : {}), marks }, id + "p");
      if (C.ruled !== false) ruled(RG, R, T, -W / 2, W / 2, null);
      if (T && size < 16) warn(`letters ${size.toFixed(0)} px tall — under 16 px on screen (fewer words / a bigger bubble)`);
      return { texts: T ? [T] : [], writes: ww ? [ww] : [] };
    }
    function buildLogbook(G, o, gm, id, warn) {
      const C = o.content, W = gm.w, H = gm.h, sh = gm.sh;
      const m = sh === "round" ? Math.min(W, H) * 0.12 : Math.min(W, H) * 0.05;
      const B = [-W / 2 + m, -H / 2 + m * 1.1, W / 2 - m, H / 2 - m * 0.9];
      el("rect", { x: -W / 2, y: -H / 2, width: W, height: H, fill: C.desk || "#5a4632" }, G); // the desk / lap round the book
      el("rect", { x: g1(B[0] + 8), y: g1(B[1] + 10), width: g1(B[2] - B[0]), height: g1(B[3] - B[1]), rx: 10, fill: "#000", opacity: 0.3 }, G);
      el("rect", { x: g1(B[0]), y: g1(B[1]), width: g1(B[2] - B[0]), height: g1(B[3] - B[1]), rx: 10, fill: C.cover || "#2c3e63", stroke: INK, "stroke-width": 4 }, G);
      const c = Math.min(W, H) * 0.035, LR = [B[0] + c, B[1] + c, -3, B[3] - c], RR = [3, B[1] + c, B[2] - c, B[3] - c];
      // page edges stacked under the outer sides (the same art as logbook_open)
      for (let k = 3; k >= 1; k--) { el("rect", { x: g1(LR[0] - k * 2.4), y: g1(LR[1] + k * 2), width: g1(LR[2] - LR[0]), height: g1(LR[3] - LR[1]), fill: "#e4dcc4", stroke: "#b8ad90", "stroke-width": 1.2 }, G); el("rect", { x: g1(RR[0] + k * 2.4), y: g1(RR[1] + k * 2), width: g1(RR[2] - RR[0]), height: g1(RR[3] - RR[1]), fill: "#e4dcc4", stroke: "#b8ad90", "stroke-width": 1.2 }, G); }
      const spreads = [{ left: C.left, right: C.right }, ...(C.spreads || C.then || [])];
      const tR = (P) => [P[0] + (P[2] - P[0]) * 0.07, P[1] + (P[3] - P[1]) * 0.07, P[2] - (P[2] - P[0]) * 0.05, P[3] - (P[3] - P[1]) * 0.05];
      let size = C.size;
      if (size == null) { size = Math.min(...spreads.flatMap((sp) => [["left", LR], ["right", RR]].map(([k, P]) => fitSize(tR(P), textOf(sp[k]), (sp[k] && sp[k].hand) || C.hand, H * 0.085)))); if (!Number.isFinite(size) || size > 1e8) size = H * 0.07; } // one size on every page
      if (size < 16) warn(`letters ${size.toFixed(0)} px tall — under 16 px on screen (fewer words per page / a bigger bubble)`);
      const lead = handOf(C.hand).lead, PG = el("g", {}, G), pages = [], writes = [];
      spreads.forEach((sp, k) => {
        const row = {};
        for (const [side, P] of [["left", LR], ["right", RR]]) {
          const spec = sp[side] || {}, g = el("g", { opacity: 0 }, PG), hand = spec.hand || C.hand;
          el("rect", { x: g1(P[0]), y: g1(P[1]), width: g1(P[2] - P[0]), height: g1(P[3] - P[1]), fill: spec.paper || "#f1ead6", stroke: INK, "stroke-width": 2.2 }, g);
          const RG = el("g", {}, g);
          // the gutter: a soft shade along the spine
          const gx = side === "left" ? P[2] : P[0], gw = (P[2] - P[0]) * 0.1;
          el("rect", { x: g1(side === "left" ? gx - gw : gx), y: g1(P[1]), width: g1(gw), height: g1(P[3] - P[1]), fill: "#5a4a32", opacity: 0.16 }, g);
          const nL = textOf(spec).split("\n").length, ww = writeWin(spec, o.at ?? 0, o.pop ?? 0.35, nL);
          if (ww) writes.push(ww);
          const T = mkText(g, tR(P), textOf(spec), hand, size, { ink: spec.ink || handOf(hand).ink, ...(ww ? { done: false, write: ww } : {}) }, `${id}s${k}${side[0]}`);
          if (T) ruled(RG, [P[0], tR(P)[1], P[2], P[3] - (P[3] - P[1]) * 0.04], T, P[0] + 10, P[2] - 10, "#9fb8d0");
          else { let d = ""; for (let i = 1; i < 12; i++) { const v = P[1] + (P[3] - P[1]) * (0.1 + 0.86 * i / 12); d += `M${g1(P[0] + 10)},${g1(v)}L${g1(P[2] - 10)},${g1(v)}`; } el("path", { d, stroke: "#9fb8d0", "stroke-width": 1.4 }, RG); } // a blank page
          const shade = el("rect", { x: g1(P[0]), y: g1(P[1]), width: g1(P[2] - P[0]), height: g1(P[3] - P[1]), fill: "#3a2e1e", opacity: 0 }, g);
          row[side] = { g, T, shade };
        }
        pages.push(row);
      });
      // the spine over the pages
      el("path", { d: `M0,${g1(B[1] + 2)}L0,${g1(B[3] - 2)}`, stroke: INK, "stroke-width": 2.4 }, G);
      const flips = (Array.isArray(C.flip) ? C.flip : C.flip != null ? [C.flip] : []).slice(0, spreads.length - 1).sort((a, b) => a - b);
      return { pages, flips, flipDur: C.flipDur ?? 0.6, writes, texts: pages.flatMap((r) => [r.left.T, r.right.T]).filter(Boolean) };
    }
    function buildLabel(G, o, gm, id, warn) {
      const C = o.content, W = gm.w, H = gm.h;
      el("rect", { x: -W / 2, y: -H / 2, width: W, height: H, fill: C.bg || "#f2c230" }, G);
      if (C.border !== false) el("rect", { x: g1(-W / 2 + 14), y: g1(-H / 2 + 14), width: g1(W - 28), height: g1(H - 28), rx: 8, fill: "none", stroke: C.ink || INK, "stroke-width": 3 }, G);
      const R = [-W / 2 + 30, -H / 2 + 26, W / 2 - 30, H / 2 - 26], hand = C.hand || "print", text = textOf(C);
      const size = C.size ?? fitSize(R, text, hand, H * 0.3, true); // a label may wrap
      const T = mkText(G, R, text, hand, size, { align: "center", valign: "middle", ink: C.ink || handOf(hand).ink }, id + "l");
      if (T && size < 16) warn(`letters ${size.toFixed(0)} px tall — under 16 px on screen`);
      return { texts: T ? [T] : [], writes: [] };
    }
    function buildObject(G, o, gm, id, warn, S) {
      const C = o.content, W = gm.w, H = gm.h, bx = Array.isArray(C.box) && C.box.length === 4 ? C.box : null;
      el("rect", { x: -W / 2, y: -H / 2, width: W, height: H, fill: C.bg || "#d9dcd6" }, G);
      if (!bx) { warn("content.object needs box: [x0, y0, x1, y1] (the stage region to show)"); return { objs: [], texts: [], writes: [] }; }
      const k = Math.min(W / Math.max(1, bx[2] - bx[0]), H / Math.max(1, bx[3] - bx[1])), cx = (bx[0] + bx[2]) / 2, cy = (bx[1] + bx[3]) / 2;
      const IG = el("g", { transform: `scale(${g3(k)}) translate(${g1(-cx)},${g1(-cy)})` }, G);
      const SP = S ? Object.create(S) : {}; SP.front = IG; SP.back = IG; SP.actL = IG; // an object that re-parents itself to the stage layers stays in the bubble
      const objs = [];
      (C.objects || []).forEach((q, i) => {
        if (!q || !OBJ[q.type] || q.type === "loupe") { warn(`content.object: unknown object type "${q && q.type}"`); return; }
        const qo = JSON.parse(JSON.stringify(q)); delete qo.hud; delete qo.screen; qo.front = false; hidG(qo, "_stage", SP);
        const g = el("g", {}, IG); let E = null;
        try { E = OBJ[qo.type].make(g, qo, `${id}o${i}`); } catch (e) { warn(`content.object ${qo.type}: ${e && e.message}`); return; }
        if (g.parentNode !== IG) IG.appendChild(g);
        objs.push({ o: qo, E, g });
      });
      return { objs, SP, texts: [], writes: [] };
    }

    // ---------------------------------------------------------------- OBJ loupe
    OBJ.loupe = {
      make(g, o, id) {
        const S = o._stage, sid = sidG(id || "lp"), gm = geomOf(o), C = o.content || {};
        const warn = (m) => { const w = (S && (S._lpwarn = S._lpwarn || [])) || []; w.push(`loupe${o.id ? ` "${o.id}"` : ""}: ${m}`); };
        if (!Array.isArray(o.from) || o.from.length < 2) warn("needs from: [x, y] (the thing in the scene it zooms out of, stage px)");
        if (!DEF[C.kind]) warn(`unknown content.kind "${C.kind}" (page | logbook | label | object)`);
        if (o.space !== "stage") { const pad = 4; if (gm.x - gm.w / 2 < -pad || gm.x + gm.w / 2 > 1920 + pad || gm.y - gm.h / 2 < -pad || gm.y + gm.h / 2 > 1080 + pad) warn(`the bubble leaves the frame (x ${Math.round(gm.x)}, y ${Math.round(gm.y)}, ${Math.round(gm.w)} × ${Math.round(gm.h)} frame px)`); }
        // the host: an svg over the camera (crisp at any zoom); the validator's DOM stub / no camera → the object's own group
        let host = g;
        try {
          const par = S && S.cam && S.cam.parentNode;
          if (par) { host = el("svg", { viewBox: "0 0 1920 1080", width: 1920, height: 1080, class: "h2loupe" }, null); host.setAttribute("style", "position:absolute;left:0;top:0;width:1920px;height:1080px;pointer-events:none;overflow:visible" + (S.shot && S.shot.stage && S.shot.stage.look === "memory" ? ";filter:" + (S.shot.stage.memoryFilter || "sepia(0.62) saturate(0.55) contrast(0.94) brightness(1.06)") : "")); par.appendChild(host); }
        } catch (e) { host = g; }
        const root = el("g", { opacity: 0 }, host), defs = el("defs", {}, root);
        const E = { root, gm, sid, host, S, on: false, t: 0 };
        // tail + ring (screen space, under the bubble)
        E.cone = el("path", { d: "M0,0", fill: "#ffffff", "fill-opacity": 0.16, stroke: "none" }, root);
        E.coneL = el("path", { d: "M0,0", fill: "none", stroke: INK, "stroke-width": 3.2, "stroke-linecap": "round" }, root);
        E.ringO = el("circle", { r: 1, fill: "none", stroke: INK, "stroke-width": 4.5 }, root);
        E.ringI = el("circle", { r: 1, fill: "none", stroke: "#fffaf0", "stroke-width": 1.8 }, root);
        // the bubble
        E.B = el("g", {}, root);
        const sh = gm.sh, w = gm.w, h = gm.h, dOut = shapeD(sh, w, h, 0);
        if (o.shadow !== false) {
          const fid = sid + "lsh", F = el("filter", { id: fid, x: "-20%", y: "-20%", width: "140%", height: "140%" }, defs); el("feGaussianBlur", { stdDeviation: 9 }, F);
          el("path", { d: dOut, fill: "#000", opacity: 0.38, transform: "translate(10,14)", filter: `url(#${fid})` }, E.B);
        }
        const cid = sid + "lcp", cp = el("clipPath", { id: cid }, defs); el("path", { d: dOut }, cp);
        const CG = el("g", { "clip-path": `url(#${cid})` }, E.B);
        const B = C.kind === "logbook" ? buildLogbook(CG, o, gm, sid, warn) : C.kind === "label" ? buildLabel(CG, o, gm, sid, warn) : C.kind === "object" ? buildObject(CG, o, gm, sid, warn, S) : buildPage(CG, o, gm, sid, warn, S);
        E.C = B;
        // lens: a soft vignette + a glint (round / rounded), then the bold ink rim + a thin light inner line
        if (sh !== "card") {
          const vid = sid + "lvg", V = el("radialGradient", { id: vid, cx: "50%", cy: "50%", r: "62%" }, defs);
          el("stop", { offset: "0.72", "stop-color": "#000", "stop-opacity": 0 }, V); el("stop", { offset: "1", "stop-color": "#1a1208", "stop-opacity": 0.22 }, V);
          el("path", { d: dOut, fill: `url(#${vid})` }, E.B);
          if (o.glint !== false) { const a = w / 2 - 22, b = h / 2 - 22; el("path", { d: `M${g1(-a * 0.92)},${g1(-b * 0.28)}Q${g1(-a * 0.86)},${g1(-b * 0.86)} ${g1(-a * 0.3)},${g1(-b * 0.93)}`, fill: "none", stroke: "#ffffff", "stroke-width": 7, "stroke-linecap": "round", opacity: 0.5 }, E.B); }
        }
        el("path", { d: dOut, fill: "none", stroke: INK, "stroke-width": 8, "stroke-linejoin": "round" }, E.B);
        el("path", { d: shapeD(sh, w, h, 7.5), fill: "none", stroke: "#fffaf0", "stroke-width": 2.2, opacity: 0.85 }, E.B);
        hidG(o, "_lp", E);
        return E;
      },
      draw(E, o, t, on) { E.on = on; E.t = t; if (!on) E.root.setAttribute("opacity", 0); },
    };

    // the content at t (write-on, flips, the objects' own draw)
    function drawContent(E, o, t, S) {
      const B = E.C; if (!B) return;
      for (const T of B.texts || []) if (T) OBJ.writing.draw(T.E, T.o, t, true, S);
      for (const q of B.objs || []) { const on = t >= (q.o.at ?? -1e9) && (q.o.until == null || t < q.o.until); try { OBJ[q.o.type].draw(q.E, q.o, t, on, B.SP); } catch (e) { /* one object must not stop the bubble */ } }
      if (B.pages) {
        let k = 0, u = -1;
        for (const f of B.flips) { if (t >= f + B.flipDur) k++; else if (t >= f) { u = smooth((t - f) / B.flipDur); break; } }
        const P = B.pages, xf = (g, sx, lift) => g.setAttribute("transform", sx === 1 && !lift ? "" : `matrix(${g3(sx)},${g3(-0.07 * lift)},0,${g3(1 + 0.03 * lift)},0,${g1(-5 * lift)})`);
        P.forEach((r) => { r.left.g.setAttribute("opacity", 0); r.right.g.setAttribute("opacity", 0); r.left.shade.setAttribute("opacity", 0); r.right.shade.setAttribute("opacity", 0); xf(r.left.g, 1, 0); xf(r.right.g, 1, 0); });
        const cur = P[Math.min(k, P.length - 1)];
        if (u < 0 || k + 1 >= P.length) { cur.left.g.setAttribute("opacity", 1); cur.right.g.setAttribute("opacity", 1); return; }
        const nx = P[k + 1], lift = Math.sin(Math.PI * u), sx = Math.cos(Math.PI * u);
        cur.left.g.setAttribute("opacity", 1); nx.right.g.setAttribute("opacity", 1);
        nx.right.shade.setAttribute("opacity", g3(0.28 * Math.max(0, sx))); // the lifted leaf's shadow on the page it uncovers
        const leaf = u < 0.5 ? cur.right : nx.left, par = leaf.g.parentNode;
        if (par) par.appendChild(leaf.g); // the turning leaf over both pages
        leaf.g.setAttribute("opacity", 1); xf(leaf.g, Math.max(0.02, Math.abs(sx)), lift); leaf.shade.setAttribute("opacity", g3(0.32 * (1 - Math.abs(sx))));
        if (u >= 0.5) cur.left.shade.setAttribute("opacity", g3(0.22 * Math.abs(sx)));
      }
    }
    // camera → frame px for a stage point
    const toF = (S, p) => { const c = S._camNow || { x: 960, y: 540, z: 1 }; return [(p[0] - c.x) * c.z + 960, (p[1] - c.y) * c.z + 540]; };
    // external tangents of two circles (ring a, bubble b): the cone's two lines
    function cone(a, ra, b, rb) {
      const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy); if (d < 1e-3 || d <= Math.abs(rb - ra) + 1) return null;
      const ang = Math.atan2(dy, dx), al = Math.acos(clamp((ra - rb) / d, -1, 1)), out = [];
      for (const s of [1, -1]) { const th = ang + s * al; out.push([[a[0] + ra * Math.cos(th), a[1] + ra * Math.sin(th)], [b[0] + rb * Math.cos(th), b[1] + rb * Math.sin(th)]]); }
      return out;
    }
    HOOKS.onFrame("loupe", (S, t) => {
      for (const ob of S.objs) {
        const o = ob.o; if (o.type !== "loupe" || !ob.E || !ob.E.root) continue;
        const E = ob.E, gm = E.gm; if (!E.on) { E.root.setAttribute("opacity", 0); continue; }
        const at = o.at ?? 0, pop = Math.max(0.05, o.pop ?? 0.35), outD = Math.max(0.05, o.out ?? 0.3);
        const uIn = clamp((t - at) / pop, 0, 1), uOut = o.until != null ? clamp((o.until - t) / outD, 0, 1) : 1;
        const c = S._camNow || { x: 960, y: 540, z: 1 }, F = Array.isArray(o.from) ? toF(S, o.from) : [960, 540];
        const stg = o.space === "stage", Cc = stg ? toF(S, [gm.x, gm.y]) : [gm.x, gm.y], m = stg ? c.z : 1;
        const e = uOut < 1 ? smooth(uOut) : backOut(uIn), ep = Math.min(1, uOut < 1 ? smooth(uOut) : smooth(uIn));
        const sc = Math.max(0.04, 0.06 + 0.94 * e) * m, cx = lerp(F[0], Cc[0], ep), cy = lerp(F[1], Cc[1], ep);
        E.root.setAttribute("opacity", g3(clamp(Math.min(uIn * 4, uOut * 3), 0, 1)));
        E.B.setAttribute("transform", `translate(${g1(cx)},${g1(cy)}) rotate(${g1(o.tilt ?? (gm.sh === "card" ? -1.5 : 0))}) scale(${g3(sc)})`);
        // the ring round the thing + the cone / wedge to the bubble
        const rr = Math.max(12, (typeof o.ring === "number" ? o.ring : 24) * c.z), rk = clamp((t - at + 0.1) / 0.2, 0, 1) * uOut;
        for (const R of [E.ringO, E.ringI]) { R.setAttribute("cx", g1(F[0])); R.setAttribute("cy", g1(F[1])); R.setAttribute("r", g1(rr * (0.7 + 0.3 * rk))); R.setAttribute("opacity", o.ring === false ? 0 : g3(rk)); }
        const rb = Math.min(gm.w, gm.h) * 0.42 * sc, tail = o.tail === false ? null : o.tail || "cone";
        let d = "M0,0", dl = "M0,0"; const segs = [];
        if (tail === "wedge") { const ang = Math.atan2(F[1] - cy, F[0] - cx), n = [-Math.sin(ang), Math.cos(ang)], wb = rb * 0.32, p0 = [cx + n[0] * wb, cy + n[1] * wb], p1 = [cx - n[0] * wb, cy - n[1] * wb], tip = [F[0] - Math.cos(ang) * rr, F[1] - Math.sin(ang) * rr]; d = `M${g1(p0[0])},${g1(p0[1])}L${g1(tip[0])},${g1(tip[1])}L${g1(p1[0])},${g1(p1[1])}Z`; segs.push([p0, tip], [p1, tip]); dl = `M${g1(p0[0])},${g1(p0[1])}L${g1(tip[0])},${g1(tip[1])}L${g1(p1[0])},${g1(p1[1])}`; }
        else if (tail) { const L = cone(F, rr, [cx, cy], rb); if (L) { segs.push(L[0], L[1]); d = `M${g1(L[0][0][0])},${g1(L[0][0][1])}L${g1(L[0][1][0])},${g1(L[0][1][1])}L${g1(L[1][1][0])},${g1(L[1][1][1])}L${g1(L[1][0][0])},${g1(L[1][0][1])}Z`; dl = `M${g1(L[0][0][0])},${g1(L[0][0][1])}L${g1(L[0][1][0])},${g1(L[0][1][1])}M${g1(L[1][0][0])},${g1(L[1][0][1])}L${g1(L[1][1][0])},${g1(L[1][1][1])}`; } }
        E.cone.setAttribute("d", d); E.cone.setAttribute("fill", tail === "wedge" ? "#fffaf0" : "#ffffff"); E.cone.setAttribute("fill-opacity", tail === "wedge" ? 1 : 0.16);
        E.coneL.setAttribute("d", dl); E.coneL.setAttribute("opacity", g3(ep));
        drawContent(E, o, t, S);
        // a face under the open bubble (validate prints S._lpwarn after its render loop)
        if (uIn >= 1 && uOut >= 1) {
          const hw = (gm.w / 2) * m, hh = (gm.h / 2) * m;
          for (const A of S.list || []) {
            if (!A.headPx || A.isCrowd || (A.cur && A.cur.hidden)) continue;
            const H = toF(S, A.headPx), key = "face:" + A.key;
            const ws = E.warned || (E.warned = new Set());
            if (Math.abs(H[0] - cx) < hw + 6 && Math.abs(H[1] - cy) < hh + 6 && !ws.has(key)) { ws.add(key); (S._lpwarn = S._lpwarn || []).push(`loupe${o.id ? ` "${o.id}"` : ""}: covers ${A.key}'s face at ${t.toFixed(1)} s — move the bubble (x, y) or make it smaller`); }
            const hr = 24 * c.z * ((A.spec && A.spec.height) || 1); // the tail's lines across a face (a thin line over the eyes reads as a scratch)
            if (!ws.has("tail:" + A.key) && segs.some(([p, q]) => { const vx = q[0] - p[0], vy = q[1] - p[1], L2 = vx * vx + vy * vy || 1, u = clamp(((H[0] - p[0]) * vx + (H[1] - p[1]) * vy) / L2, 0, 1); return Math.hypot(p[0] + u * vx - H[0], p[1] + u * vy - H[1]) < hr; })) { ws.add("tail:" + A.key); (S._lpwarn = S._lpwarn || []).push(`loupe${o.id ? ` "${o.id}"` : ""}: its tail crosses ${A.key}'s face at ${t.toFixed(1)} s — move the bubble, or tail: false`); }
          }
        }
      }
    }, 92);

    // foley: a soft paper pop as it opens, a page turn per flip, pen scratching while lines write on, a soft slide as it closes
    LP.events = (S) => {
      const out = [];
      for (const ob of S.objs) {
        const o = ob.o; if (o.type !== "loupe") continue;
        const at = o.at ?? 0, x = Array.isArray(o.from) ? o.from[0] : 960, B = ob.E && ob.E.C;
        out.push({ T: at, g: "loupe-pop", x, vol: 0.5, why: "the zoom bubble pops out", key: `lp_${Math.round(at * 100)}_${o.id || ""}` });
        for (const f of (B && B.flips) || []) out.push({ T: f, g: "paper-flip", x, vol: 0.6, why: "a page turns in the bubble", key: `lpf_${Math.round(f * 100)}_${o.id || ""}` });
        for (const w of (B && B.writes) || []) out.push({ T: w[0], g: "loupe-write", x, vol: 0.4, why: "lines write on in the bubble", key: `lpw_${Math.round(w[0] * 100)}_${o.id || ""}` });
        if (o.until != null) out.push({ T: o.until - (o.out ?? 0.3), g: "loupe-out", x, vol: 0.35, why: "the zoom bubble closes", key: `lpo_${Math.round(o.until * 100)}_${o.id || ""}` });
      }
      return out;
    };
    // the loupe's measured text for the gates (text-fit): letters px, write windows, the bubble box in frame px
    LP.info = (S) => S.objs.filter((ob) => ob.o.type === "loupe" && ob.E && ob.E.gm).map((ob) => { const E = ob.E, B = E.C || {}; const sz = (B.texts || []).filter(Boolean).map((T) => T.o._wr && T.o._wr.Lay ? T.o._wr.Lay.size : 99); return { id: ob.o.id || null, at: ob.o.at ?? 0, until: ob.o.until ?? null, box: [E.gm.x - E.gm.w / 2, E.gm.y - E.gm.h / 2, E.gm.x + E.gm.w / 2, E.gm.y + E.gm.h / 2], space: ob.o.space || "frame", letters: sz.length ? Math.min(...sz) : null, writes: B.writes || [], flips: B.flips || [] }; });

    // ---------------------------------------------------------------- G3: the writing module's "under 16 px" warning names the fix
    // (a post hook: every pre hook — the writing module's check included — has run): "… — use a loupe from [x, y]: {ready JSON}"
    HOOKS.onMount("g_wr_loupe", {
      post(S) {
        const W = S._wrwarn; if (!W || !W.length) return;
        for (const ob of S.objs) {
          const o = ob.o; if (o.type !== "writing" || !o._wr || !o.text) continue;
          const head = `"${String(o.text).slice(0, 24)}": letters`, i = W.findIndex((m) => typeof m === "string" && m.startsWith(head) && m.includes("under 16 px") && !m.includes("loupe"));
          if (i < 0) continue;
          const Q = o._wr.SF.Q, c = [Math.round(Q.reduce((a, p) => a + p[0], 0) / 4), Math.round(Q.reduce((a, p) => a + p[1], 0) / 4)];
          const book = S.objs.find((x) => x.o.type === "logbook_open" && [x.o.left, x.o.right].some((P) => P && P.text === o.text));
          const content = book ? { kind: "logbook", left: { text: (book.o.left && book.o.left.text) || "", hand: (book.o.left && book.o.left.hand) || "adult" }, right: { text: (book.o.right && book.o.right.text) || "", hand: (book.o.right && book.o.right.hand) || "adult" } } : { kind: "page", text: o.text, margin: false };
          W[i] += ` — if the voice reads it, use a loupe from [${c[0]}, ${c[1]}]: ${JSON.stringify({ type: "loupe", from: c, at: Math.round(((o.at ?? 0) + 0.3) * 100) / 100, content })} (guide/writing-text.md "Loupe")`;
        }
      },
    });

    // ---------------------------------------------------------------- G2: a windowed logbook_open hands its window to its pages
    // (runs BEFORE pass B's own mount hook — pre hooks run last-registered first — and marks the logbook done, so pass B skips it)
    const lerpPG = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
    const bilG = (Q, u, v) => lerpPG(lerpPG(Q[0], Q[1], u), lerpPG(Q[3], Q[2], u), v);
    HOOKS.onMount("g_logbook_window", {
      pre(S) {
        if (!OBJ.logbook_open || !OBJ.writing) return;
        let n = 0;
        for (const ob of S.objs.slice()) {
          const o = ob.o; if (o.type !== "logbook_open" || o._lb37 || !Array.isArray(o.quad) || o.quad.length < 4) continue;
          if (o.until == null && !Array.isArray(o.on)) continue; // no window: pass B draws it exactly as before
          hidG(o, "_lb37", true);
          const Q = o.quad, P = { left: [bilG(Q, 0.02, 0.04), bilG(Q, 0.48, 0.02), bilG(Q, 0.48, 0.97), bilG(Q, 0.02, 0.96)], right: [bilG(Q, 0.52, 0.02), bilG(Q, 0.98, 0.04), bilG(Q, 0.98, 0.96), bilG(Q, 0.52, 0.97)] };
          for (const side of ["left", "right"]) {
            const W = o[side]; if (!W || !W.text) continue;
            const A = P[side], child = W.hand === "child", inset = [bilG(A, 0.08, 0.1), bilG(A, 0.94, 0.1), bilG(A, 0.94, 0.95), bilG(A, 0.08, 0.95)];
            const wo = { type: "writing", surface: "paper", bg: false, shadow: false, ruled: false, text: W.text, quad: inset, tool: "pen", ink: W.ink || (child ? "#22314f" : "#1d2430"), jitter: W.jitter ?? (child ? 1.25 : 0.35), slant: W.slant ?? (child ? -3 : 6), lead: child ? 1.45 : 1.55, done: W.done ?? (W.write == null), at: o.at, front: o.front, z: o.z, _stage: S };
            // OBJ writing's `lead` is its line spacing, which the object loop also reads as a pre-roll (t >= at - lead): start it at the
            // logbook's own `at`, not 1.5 s before (in a take that showed the next shot's pages over this one's)
            if (o.at != null) wo.at = o.at + wo.lead; if (o.until != null) wo.until = o.until; if (Array.isArray(o.on)) wo.on = o.on;
            if (W.write != null) wo.write = W.write; if (W.size != null) wo.size = W.size; if (W.writer) wo.writer = W.writer;
            const g = el("g", {}, o.front ? S.front : S.back);
            S.objs.push({ o: wo, g, E: OBJ.writing.make(g, wo, (S.shot.id || "s") + "lbg" + n + side), sortable: false });
          }
          n++;
        }
      },
    });
  }
  // ---- ENGINE PASS G · the loupe END
