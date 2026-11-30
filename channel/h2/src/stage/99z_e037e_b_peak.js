  // ================================================================ H2-E037 ENGINE PASS E · the arc flash set piece, part 2: silhouettes, the peak, the aftermath (2026-11-30, no motion level)
  // Guide: pipeline/h2/guide/set-pieces.md "H2-E037 pass E: the arc flash set piece". Opt-in by name only: NEW stage key `silhouette`,
  // NEW `arc_flash` keys `backlit / ring / star / glass / shadows / rays`, NEW object type `yard_burn`. A shot without them draws as before.
  //   stage.silhouette (E3) = true | { keys?: [[t, k], …] (by hand) | auto (default: follows every arc_flash's light and every arc_chain
  //     × its `silhouette` (0.55)), max? (1), ink? ("#06070b"), rim? ("#f2f7ff"), rimW? (px, 1.6), glow? (px, 2.6), crowd? (true), actors?
  //     (true), objects? (["dead_sea", "body_pile", "smoke", "explosion"]), plate?: false | { at? (0.21: the luminance that splits black /
  //     white) }, black?: [fg ids] (backlit structures that turn black: window frame, mullions), clip?: [[x, y], …] (crowd members outside
  //     it are hidden while it is up) } — while the light is up every figure (each `h2-fig`, never a layer) turns to a flat black silhouette
  //     with a thin bright rim; the plate, its fg cut-outs and objects sorted with the figures turn into a backlit ink drawing (one CSS
  //     filter: bright → white, dark steel / ink lines → black; occlusion kept), then it all fades back. arc_flash `backlit: true` = on.
  //   arc_flash { …, backlit?: true (the white goes BEHIND the figures: the plate / room washes white, the figures stay black in front;
  //     the window flare too), ring?: true | { speed? (px/s, 1500), flat? (0.3: the ground ellipse), gy? (ground y, default y), dust? (true),
  //     dome? (true: the air shock — a bright arc with a dark trailing band), max? (px, 2600) }, star?: true | { n? (8), len? (× size, 3.2) },
  //     glass?: { panes?: [[tl, tr, br, bl], …] (default: the window split in three), bow? (true), crack?: [[x, y, len?], …] (cracks at
  //     the boom), at? (default at + 0.2: the shock reaches the glass) }, shadows?: true | { len? (2.4 × height), alpha? (0.85), from?: [x, y]
  //     (the light point; default the flash x, y), actors?: [keys] }, rays?: true | { k? (0.55), len? (2.4), floor?: [[x, y] ×4] } } — E4.
  //   OBJ yard_burn (E5) { fires: [[x, y (ground), w? (160), h? (2.2 × w)], …] (transformers burning: tall oil fires), at? (0), grow? (s,
  //     0: already burning), smoke? (true: heavy columns lit orange from below), embers? (true), hot?: "rails" | [[[x, y], …], …] (steel
  //     glowing red-hot, cooling), cool? (s, 10: red-hot → dark), grade? (0.32: a warm firelight lift over the whole frame, flickering),
  //     reach? (× w, 6: the light on the bodies / the darkness pools), wind? (px, 140), seed? }
  {
    const fB = (v) => (Math.round(v * 10) / 10).toString(), f3B = (v) => (Math.round(v * 1000) / 1000).toString();
    const hidB = (o, k, v) => { Object.defineProperty(o, k, { value: v, configurable: true, enumerable: false, writable: true }); return v; };
    const guardB = (k) => { if (OBJ[k]) throw new Error("H2 stage: E037E object name taken: " + k); };
    const smB = (u) => { const x = clamp(u, 0, 1); return x * x * (3 - 2 * x); };
    const rB = (s) => (hash(String(s)) % 100003) / 100003;
    const sidB2 = (id) => String(id).replace(/[^a-zA-Z0-9_-]/g, "");
    const kB = (k, t, d0) => { if (typeof k === "number") return k; if (!k || !k.length) return d0; if (t <= k[0][0]) return k[0][1]; for (let i = 0; i < k.length - 1; i++) if (t < k[i + 1][0]) return lerp(k[i][1], k[i + 1][1], smB((t - k[i][0]) / (k[i + 1][0] - k[i][0] || 1))); return k[k.length - 1][1]; };
    const polyB = (q) => "M" + q.map((p) => fB(p[0]) + "," + fB(p[1])).join("L") + "Z";
    const lineB = (P) => P.map((p, i) => (i ? "L" : "M") + fB(p[0]) + "," + fB(p[1])).join("");
    const E37E = (window.H2Stage.E037E = window.H2Stage.E037E || {}), EVE = E37E._ev || (E37E._ev = []);
    // the arc flash's light level (the same curve as pass B's arc_flash)
    const flashK = (o, t) => { const a = o.at ?? 1, h = o.hold ?? 0.4, f = o.fade ?? 2.4, u = t - a; if (u < 0) return 0; if (u < 0.05) return u / 0.05; if (u < h) return 1; const v = (u - h) / f; return v >= 1 ? 0 : Math.pow(1 - v, 2.2); };
    E37E.flashK = flashK;
    const radialB = (defs, id, stops, user) => { const g = el("radialGradient", user ? { id, gradientUnits: "userSpaceOnUse", ...user } : { id }, defs); stops.forEach(([u, c, a]) => el("stop", { offset: u, "stop-color": c, "stop-opacity": a }, g)); return `url(#${id})`; };
    const clipOf = (E, defs, id, q) => { if (!Array.isArray(q) || q.length < 3) return; const cp = el("clipPath", { id }, defs); el("path", { d: polyB(q) }, cp); E.G.setAttribute("clip-path", `url(#${id})`); };

    // ---------------------------------------------------------------- E3. stage.silhouette
    const silCfg = (S) => {
      const st = (S.shot && S.shot.stage) || {}; let c = st.silhouette;
      if (c == null || c === false) { if (!S.objs.some((q) => q.o.type === "arc_flash" && q.o.backlit)) return null; c = true; }
      if (c === true) c = {}; else if (typeof c === "number") c = { max: c };
      return c;
    };
    // [figures, plate]: the arc flash drives both; the arcs of a chain darken the figures (`silhouette`) and flicker the plate less
    const silLevel2 = (S, c, t) => {
      if (c.keys) { const v = clamp(kB(c.keys, t, 0), 0, 1) * (c.max ?? 1); return [v, v]; }
      let v = 0, p = 0;
      for (const q of S.objs) {
        const o = q.o;
        if (o.type === "arc_flash") { const f = clamp(1.35 * Math.sqrt(flashK(o, t)), 0, 1); v = Math.max(v, f); p = Math.max(p, f); }
        else if (o.type === "arc_chain" && E37E.chainLevel) { const L = E37E.chainLevel(o, t) * (o.silhouette ?? 0.55); v = Math.max(v, L); p = Math.max(p, L * 0.6); }
      }
      return [clamp(v, 0, 1) * (c.max ?? 1), clamp(p, 0, 1) * (c.max ?? 1)];
    };
    const silLevel = (S, c, t) => silLevel2(S, c, t)[0];
    // Per FIGURE (fix 2026-11-30, coordinator): the filter goes on each figure in the crowd / actors layers — never on the layer — so
    // objects sorted with the actors (a breaker's cover, a vehicle) and the plate's fg cut-outs are not blackened into grey boxes; those take
    // the plate's own ink look instead (the same CSS filter as the plate <img>), so they stay seamless with it and keep their occlusion.
    const filterSil = (D, id, c, rim) => {
      const f = el("filter", { id, x: "-35%", y: "-20%", width: "170%", height: "140%", "color-interpolation-filters": "sRGB" }, D);
      const cm = el("feColorMatrix", { in: "SourceGraphic", type: "matrix", values: "1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 1 0", result: "body" }, f);
      if (!rim) return { cm, fl: null };
      el("feMorphology", { in: "SourceAlpha", operator: "dilate", radius: c.rimW ?? 1.6, result: "dil" }, f);
      el("feComposite", { in: "dil", in2: "SourceAlpha", operator: "out", result: "ring" }, f);
      const fl = el("feFlood", { "flood-color": c.rim || "#f2f7ff", "flood-opacity": 0, result: "fl" }, f);
      el("feComposite", { in: "fl", in2: "ring", operator: "in", result: "rim" }, f);
      el("feGaussianBlur", { in: "rim", stdDeviation: c.glow ?? 2.6, result: "rimG" }, f);
      const mg = el("feMerge", {}, f); for (const k of ["rimG", "rim", "body"]) el("feMergeNode", { in: k }, mg);
      return { cm, fl };
    };
    function silMount(S, c) {
      const svg = S.svg; if (!svg) return null;
      const D = S.sinkDefs || (S.sinkDefs = el("defs", {}, svg)), id = "sil37e_" + sidB2(S.shot.id || "s");
      const A = filterSil(D, id, c, true), B = filterSil(D, id + "k", c, false); // B: black only, under an actor's own motion-29 rim filter
      const kids = [...(svg.children || [])], L = [];
      if (c.crowd !== false) { const g = kids.find((e) => e.getAttribute && e.getAttribute("class") === "h2-crowd"); if (g) L.push(g); }
      if (c.actors !== false) { const g = kids.find((e) => e.getAttribute && e.getAttribute("class") === "h2-actors"); if (g) L.push(g); }
      // figure-like objects (big groups drawn in the back layer): one filter on the object's group (userSpace region)
      const fo = el("filter", { id: id + "o", filterUnits: "userSpaceOnUse", x: -2400, y: -1600, width: 6720, height: 4280, "color-interpolation-filters": "sRGB" }, D);
      const cmO = el("feColorMatrix", { in: "SourceGraphic", type: "matrix", values: "1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 1 0" }, fo);
      const types = c.objects || ["dead_sea", "body_pile", "smoke", "explosion"], O = [];
      for (const q of S.objs) if (types.includes(q.o.type) && q.g) O.push(q.g);
      // fg cut-outs: by id; `black: [ids]` = a backlit structure that turns black (the window frame, mullions), the rest take the ink look
      const FGI = new Map(); for (const q of S.fg || []) if (q.g) FGI.set(q.g, q.id);
      const black = new Set(c.black || []);
      const P = [];
      if (c.plate !== false) { try { const cam = S.cam; if (cam && cam.querySelectorAll) for (const im of cam.querySelectorAll(".h2plate")) P.push(im); } catch (e) { /* validator */ } }
      // plate twins drawn as objects (plate_fade / plate_patch) are the plate too: same look, or the fg cut-outs (which carry the twin) mismatch
      if (c.plate !== false) for (const q of S.objs) if ((q.o.type === "plate_fade" || q.o.type === "plate_patch") && q.g) P.push(q.g);
      // clip: crowd members whose feet are outside this outline are hidden while it is up (the dead seen through a window stay in the window)
      const clipQ = Array.isArray(c.clip) && c.clip.length >= 3 ? c.clip : null;
      const ink = c.ink || "#06070b", hx = (i) => parseInt(ink.slice(1 + 2 * i, 3 + 2 * i), 16) / 255;
      return { id, A, B, cmO, L, O, FGI, black, P, clipQ, ink: [hx(0), hx(1), hx(2)], on: false, touched: new Set(), hid: new Set() };
    }
    const isFig = (e) => { const c = e.getAttribute && e.getAttribute("class"); return !!c && /(^| )h2-fig( |$)/.test(c); };
    const inQ = (P, x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi || 1e-9) + xi) c = !c; } return c; };
    const silOff = (M) => {
      for (const e of M.touched) {
        const fa = e.getAttribute("filter"); if (fa === `url(#${M.id})` || fa === `url(#${M.id}k)`) e.removeAttribute("filter");
        if (e._sil37eK) { for (const ch of e._sil37eK) ch.removeAttribute("filter"); e._sil37eK = null; }
        if (e.style && e._sil37eCss) { e.style.filter = ""; e._sil37eCss = false; }
      }
      M.touched.clear();
      for (const g of M.O) g.removeAttribute("filter");
      for (const g of M.hid) if (g.style) g.style.visibility = ""; M.hid.clear();
      for (const e of M.P) { if (e.style) e.style.filter = ""; }
      M.on = false;
    };
    HOOKS.onFrame("e037e_silhouette", (S, t) => {
      if (S._sil37e === undefined) { const c = silCfg(S); S._sil37e = c ? { c, M: null } : null; }
      const Z = S._sil37e; if (!Z) return;
      if (!Z.M) { try { Z.M = silMount(S, Z.c); } catch (e) { Z.M = null; } if (!Z.M) { S._sil37e = null; return; } }
      const M = Z.M, [k, kp] = silLevel2(S, Z.c, t);
      if (k < 0.01 && kp < 0.01) { if (M.on) silOff(M); return; }
      const s = 1 - k, [r, g, b] = M.ink, vals = `${f3B(s)} 0 0 0 ${f3B(k * r)}  0 ${f3B(s)} 0 0 ${f3B(k * g)}  0 0 ${f3B(s)} 0 ${f3B(k * b)}  0 0 0 1 0`;
      M.A.cm.setAttribute("values", vals); M.B.cm.setAttribute("values", vals); M.cmO.setAttribute("values", vals);
      M.A.fl.setAttribute("flood-opacity", f3B(Math.min(1, 1.2 * k)));
      M.on = true;
      for (const gg of M.O) gg.setAttribute("filter", `url(#${M.id}o)`);
      const q = kp * kp, thr = (Z.c.plate && Z.c.plate.at) || 0.21;
      const css = Z.c.plate === false || kp < 0.01 ? "" : `grayscale(${f3B(Math.min(1, kp * 1.7))}) brightness(${f3B(1 + (0.5 / thr - 1) * q)}) contrast(${f3B(1 + 15 * q)})`;
      const cssBlack = `brightness(${f3B(1 - 0.97 * k)})`;
      for (const Lr of M.L) for (const e of [...Lr.children]) {
        if (isFig(e)) {
          M.touched.add(e);
          const fa = e.getAttribute("filter");
          if (!fa || fa === `url(#${M.id})`) { if (e._sil37eK) { for (const ch of e._sil37eK) ch.removeAttribute("filter"); e._sil37eK = null; } e.setAttribute("filter", `url(#${M.id})`); }
          else if (!e._sil37eK) { e._sil37eK = [...e.children].filter((ch) => ch.tagName !== "defs" && !ch.getAttribute("filter")); for (const ch of e._sil37eK) ch.setAttribute("filter", `url(#${M.id}k)`); }
        } else if (e.style && e.tagName !== "defs") { // an object or a plate cut-out sorted with the figures: the plate's look
          M.touched.add(e); const fid = M.FGI.get(e); e.style.filter = fid != null && M.black.has(fid) ? cssBlack : css; e._sil37eCss = true;
        }
      }
      if (M.clipQ) for (const cw of S.crowds || []) for (const m of cw.m || []) { const F = m && m.F; if (!F || !F.g || !F._xy) continue; const out = !inQ(M.clipQ, F._xy[0], F._xy[1]); if (out && F.g.style) { F.g.style.visibility = "hidden"; M.hid.add(F.g); } else if (M.hid.has(F.g)) { F.g.style.visibility = ""; M.hid.delete(F.g); } }
      for (const e of M.P) if (e.style) e.style.filter = css;
    }, 20);
    E37E.silLevel = (S, t) => { const c = silCfg(S); return c ? silLevel(S, c, t) : 0; };
    // backlit: pass B's frame white (moved behind the figures at mount) holds only at the peak and drains fast, so the backlit ink world shows
    {
      const HU = OBJ.__af37_hud;
      if (HU && HU.draw) OBJ.__af37_hud = { ...HU, draw(E, o, t, on) {
        const F = o._af; if (!F || !F.backlit) return HU.draw(E, o, t, on);
        E.G.setAttribute("opacity", on ? 1 : 0); if (!on || !E.white) return;
        const k = flashK(F, t), w = F.whiteout === false ? 0 : smB((k - 0.5) / 0.45) * (Array.isArray(F.window) ? 0.94 : 1);
        E.white.setAttribute("opacity", f3B(w)); if (E.tint) E.tint.setAttribute("opacity", f3B(0.18 * smB(k / 0.5) * (1 - w)));
      } };
    }

    // ---------------------------------------------------------------- E4. the peak: ring, star, glass, shadows, rays (arc_flash companions)
    guardB("__pk37e_ring");
    OBJ.__pk37e_ring = {
      make(g, o, id) {
        const E = { G: el("g", {}, g), id: sidB2(id) + "rg" }, defs = el("defs", {}, E.G), F = o._af;
        clipOf(E, defs, E.id + "c", F && F.window);
        E.bl = (() => { const f = el("filter", { id: E.id + "b", x: "-20%", y: "-20%", width: "140%", height: "140%" }, defs); el("feGaussianBlur", { stdDeviation: 5 }, f); return `url(#${E.id}b)`; })();
        E.band = el("path", { fill: "none", stroke: "#22283a", opacity: 0 }, E.G); // the dark refraction band behind the front
        E.glow = el("path", { fill: "none", stroke: "#dff0ff", opacity: 0, filter: E.bl }, E.G);
        E.line = el("path", { fill: "none", stroke: "#ffffff", opacity: 0 }, E.G);
        E.dust = el("path", { fill: "#cbbfae", stroke: "#8f8577", "stroke-width": 1, opacity: 0 }, E.G);
        return E;
      },
      draw(E, o, t) {
        const F = o._af, R0 = o._ring; if (!F || !R0) return;
        const u = t - (F.at ?? 1) - 0.03, sp = R0.speed ?? 1500, mx = R0.max ?? 2600, R = u * sp;
        if (u < 0 || R > mx) { E.G.setAttribute("opacity", 0); return; } E.G.setAttribute("opacity", 1);
        const fl = R0.flat ?? 0.3, cx = F.x, gy = R0.gy ?? F.y, fade = Math.pow(1 - R / mx, 1.1), half = o._half; // half: "back" (y < gy) | "front"
        const arc = (rx, ry, y0, lower) => { const a0 = lower ? 0 : Math.PI, P = []; for (let i = 0; i <= 28; i++) { const a = a0 + (i / 28) * Math.PI; P.push([cx + Math.cos(a) * rx, y0 + Math.sin(a) * ry]); } return P; };
        let d = "", db = "";
        if (half === "back") {
          d += lineB(arc(R, R * fl, gy, false)); db += lineB(arc(R * 0.9, R * 0.9 * fl, gy, false));
          if (R0.dome !== false) { d += lineB(arc(R * 0.92, R * 0.62, gy, false)); db += lineB(arc(R * 0.82, R * 0.55, gy, false)); }
        } else { d += lineB(arc(R, R * fl, gy, true)); db += lineB(arc(R * 0.9, R * 0.9 * fl, gy, true)); }
        const w = 3 + R * 0.012;
        E.line.setAttribute("d", d); E.line.setAttribute("stroke-width", fB(w)); E.line.setAttribute("opacity", f3B(0.95 * fade));
        E.glow.setAttribute("d", d); E.glow.setAttribute("stroke-width", fB(w * 5)); E.glow.setAttribute("opacity", f3B(0.6 * fade));
        E.band.setAttribute("d", db); E.band.setAttribute("stroke-width", fB(w * 4)); E.band.setAttribute("opacity", f3B(0.22 * fade));
        // the dust kicked up along the ground ring
        let dd = "";
        if (R0.dust !== false) for (let i = 0; i < 36; i++) {
          const a = (i / 36) * 6.283 + rB("rd" + i) * 0.15, s = Math.sin(a); if ((half === "back") !== (s < 0)) continue;
          const rr = R * (0.9 - 0.08 * rB("rr" + i)), x = cx + Math.cos(a) * rr, y = gy + s * rr * fl, r = (8 + R * 0.035) * (0.6 + 0.8 * rB("rs" + i)) * (0.6 + 0.4 * fade);
          dd += `M${fB(x - r)},${fB(y)}a${fB(r)},${fB(r * 0.75)} 0 1,0 ${fB(2 * r)},0a${fB(r)},${fB(r * 0.75)} 0 1,0 ${fB(-2 * r)},0`;
        }
        E.dust.setAttribute("d", dd); E.dust.setAttribute("opacity", dd ? f3B(0.75 * fade) : 0);
      },
    };
    guardB("__pk37e_star");
    OBJ.__pk37e_star = {
      make(g, o, id) {
        const E = { G: el("g", {}, g), id: sidB2(id) + "st" }, defs = el("defs", {}, E.G), F = o._af;
        clipOf(E, defs, E.id + "c", F && F.window);
        E.gr = radialB(defs, E.id + "g", [[0, "#ffffff", 1], [0.4, "#eef7ff", 0.8], [1, "#bfe0ff", 0]]);
        E.rays = el("path", { fill: E.gr, opacity: 0 }, E.G);
        E.core = el("circle", { r: 1, fill: E.gr, opacity: 0 }, E.G);
        return E;
      },
      draw(E, o, t) {
        const F = o._af, Q = o._star; if (!F || !Q) return;
        const k = flashK(F, t); if (k < 0.01) { E.G.setAttribute("opacity", 0); return; } E.G.setAttribute("opacity", 1);
        const sz = F.size ?? 420, n = Q.n ?? 8, L0 = sz * (Q.len ?? 3.2) * (0.6 + 0.4 * k), rot = (t - (F.at ?? 1)) * 6;
        let d = "";
        for (let i = 0; i < n; i++) { const a = (rot + (i * 360) / n) * Math.PI / 180, L = L0 * (i % 2 ? 0.45 : 1) * (i % 4 === 0 ? 1.25 : 1), w = sz * (i % 2 ? 0.05 : 0.08); const ca = Math.cos(a), sa = Math.sin(a); d += `M${fB(F.x - sa * w)},${fB(F.y + ca * w)}L${fB(F.x + ca * L)},${fB(F.y + sa * L)}L${fB(F.x + sa * w)},${fB(F.y - ca * w)}Z`; }
        E.rays.setAttribute("d", d); E.rays.setAttribute("opacity", f3B(Math.pow(k, 1.2)));
        E.core.setAttribute("cx", fB(F.x)); E.core.setAttribute("cy", fB(F.y)); E.core.setAttribute("r", fB(sz * 0.7)); E.core.setAttribute("opacity", f3B(k));
      },
    };
    const panesOf = (F, G) => {
      if (Array.isArray(G.panes) && G.panes.length) return G.panes;
      const q = F.window; if (!Array.isArray(q) || q.length < 4) return [];
      const L = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)], out = [];
      for (let i = 0; i < 3; i++) { const u0 = i / 3 + 0.01, u1 = (i + 1) / 3 - 0.01; out.push([L(q[0], q[1], u0), L(q[0], q[1], u1), L(q[3], q[2], u1), L(q[3], q[2], u0)]); }
      return out;
    };
    guardB("__pk37e_glass");
    OBJ.__pk37e_glass = {
      make(g, o) { const E = { G: el("g", {}, g) }; E.fill = el("path", { fill: "#ffffff", opacity: 0 }, E.G); E.sheen = el("path", { fill: "none", stroke: "#ffffff", "stroke-width": 3, "stroke-linecap": "round", opacity: 0 }, E.G); E.edge = el("path", { fill: "none", stroke: "#ffffff", "stroke-width": 2, opacity: 0 }, E.G); return E; },
      draw(E, o, t) {
        const F = o._af, G = o._glass; if (!F || !G || G.bow === false) return;
        const t0 = G.at ?? (F.at ?? 1) + 0.2, u = t - t0; if (u < 0 || u > 2.2) { E.G.setAttribute("opacity", 0); return; } E.G.setAttribute("opacity", 1);
        const amp = Math.exp(-u / 0.45) * Math.cos(u * 17), P = panesOf(F, G);
        let df = "", ds = "", de = "";
        for (const q of P) {
          const w = Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]), h = Math.hypot(q[3][0] - q[0][0], q[3][1] - q[0][1]), b = Math.min(w, h) * 0.09 * amp;
          const c = [(q[0][0] + q[2][0]) / 2, (q[0][1] + q[2][1]) / 2];
          // the pane bulging toward the room: a lens of light + two bowed highlight lines
          df += `M${fB(q[0][0])},${fB(q[0][1])}Q${fB(c[0])},${fB(q[0][1] + b * 3)} ${fB(q[1][0])},${fB(q[1][1])}Q${fB(c[0] + b * 3)},${fB(c[1])} ${fB(q[2][0])},${fB(q[2][1])}Q${fB(c[0])},${fB(q[2][1] - b * 3)} ${fB(q[3][0])},${fB(q[3][1])}Q${fB(c[0] - b * 3)},${fB(c[1])} ${fB(q[0][0])},${fB(q[0][1])}Z`;
          for (const v of [0.3, 0.62]) { const a = [lerp(q[0][0], q[3][0], v) + w * 0.12, lerp(q[0][1], q[3][1], v)], bb = [lerp(q[1][0], q[2][0], v) - w * 0.12, lerp(q[1][1], q[2][1], v)]; ds += `M${fB(a[0])},${fB(a[1])}Q${fB((a[0] + bb[0]) / 2)},${fB((a[1] + bb[1]) / 2 + b * 4)} ${fB(bb[0])},${fB(bb[1])}`; }
          de += polyB(q);
        }
        const m = Math.abs(amp);
        E.fill.setAttribute("d", df); E.fill.setAttribute("opacity", f3B(0.22 * m));
        E.sheen.setAttribute("d", ds); E.sheen.setAttribute("opacity", f3B(Math.min(0.9, 0.3 + 0.7 * m)));
        E.edge.setAttribute("d", de); E.edge.setAttribute("opacity", f3B(0.55 * m));
      },
    };
    guardB("__pk37e_shadows");
    OBJ.__pk37e_shadows = {
      make(g, o, id) {
        const E = { G: el("g", {}, g), id: sidB2(id) + "sh", U: {} }, defs = el("defs", {}, E.G);
        const f = el("filter", { id: E.id + "f", filterUnits: "userSpaceOnUse", x: -2400, y: -1600, width: 6720, height: 4280 }, defs);
        el("feFlood", { "flood-color": "#05060a", result: "k" }, f); el("feComposite", { in: "k", in2: "SourceAlpha", operator: "in", result: "s" }, f); el("feGaussianBlur", { in: "s", stdDeviation: 1.2 }, f);
        E.f = `url(#${E.id}f)`; E.uG = el("g", { filter: E.f }, E.G);
        return E;
      },
      draw(E, o, t, on, S0) {
        const F = o._af, Q = o._sh, S = S0 || o._stage; if (!F || !Q || !S) return;
        const k = Math.min(1, 1.3 * Math.sqrt(flashK(F, t))); if (k < 0.01) { E.G.setAttribute("opacity", 0); return; }
        E.G.setAttribute("opacity", f3B((Q.alpha ?? 0.85) * k));
        const Lp = Q.from || [F.x, F.y], len = Q.len ?? 2.4;
        for (const A of S.list) {
          if (Q.actors && !Q.actors.includes(A.key)) continue;
          const Fg = A.F; if (!Fg || !Fg.g || !A.cur || A.cur.hidden || !Fg._xy) { if (E.U[A.key]) E.U[A.key].setAttribute("opacity", 0); continue; }
          if (!Fg.g.getAttribute("id")) Fg.g.setAttribute("id", sidB2(`sh37e_${S.shot.id}_${A.key}`));
          let U = E.U[A.key]; if (!U) { U = E.U[A.key] = el("use", { href: "#" + Fg.g.getAttribute("id") }, E.uG); }
          const [fx, fy] = Fg._xy; let dx = fx - Lp[0], dy = fy - Lp[1]; const dl = Math.hypot(dx, dy) || 1; dx /= dl; dy /= dl;
          if (dy < 0.15) { dy = 0.15; } // on the floor: never thrown up the wall behind the light
          const c = -dx * len, d = -dy * len;
          U.setAttribute("transform", `matrix(1 0 ${f3B(c)} ${f3B(d)} ${fB(-c * fy)} ${fB(fy - d * fy)})`); U.setAttribute("opacity", 1);
        }
      },
    };
    guardB("__pk37e_rays");
    OBJ.__pk37e_rays = {
      make(g, o, id) {
        const E = { G: el("g", {}, g), id: sidB2(id) + "ry" }, defs = el("defs", {}, E.G), F = o._af;
        const lg = el("linearGradient", { id: E.id + "g", x1: 0, y1: 0, x2: 0, y2: 1 }, defs); [[0, 0.85], [0.5, 0.35], [1, 0]].forEach(([u, a]) => el("stop", { offset: u, "stop-color": "#f4f9ff", "stop-opacity": a }, lg));
        E.patch = el("path", { fill: `url(#${E.id}g)`, opacity: 0, style: "mix-blend-mode:screen" }, E.G);
        E.shaft = el("path", { fill: `url(#${E.id}g)`, opacity: 0, style: "mix-blend-mode:screen" }, E.G);
        return E;
      },
      draw(E, o, t) {
        const F = o._af, Q = o._rays, q = F && F.window; if (!F || !Q || !Array.isArray(q) || q.length < 4) return;
        const k = flashK(F, t); if (k < 0.01) { E.G.setAttribute("opacity", 0); return; } E.G.setAttribute("opacity", 1);
        const Lp = Q.from || [F.x, F.y], f = Q.len ?? 2.4, X = (p, s) => [Lp[0] + (p[0] - Lp[0]) * s, Lp[1] + (p[1] - Lp[1]) * s];
        // the window's light thrown onto the floor toward the camera
        const fl = Q.floor || [q[3], q[2], X(q[2], f), X(q[3], f)];
        E.patch.setAttribute("d", polyB(fl)); E.patch.setAttribute("opacity", f3B((Q.k ?? 0.55) * k));
        let d = ""; for (let i = 0; i < 6; i++) { const u = (i + 0.5) / 6, a = [lerp(q[0][0], q[1][0], u), lerp(q[0][1], q[3][1], 0.5)], w = (q[1][0] - q[0][0]) * 0.035, b = X(a, f * 1.15); d += `M${fB(a[0] - w)},${fB(a[1])}L${fB(a[0] + w)},${fB(a[1])}L${fB(b[0] + w * f)},${fB(b[1])}L${fB(b[0] - w * f)},${fB(b[1])}Z`; }
        E.shaft.setAttribute("d", d); E.shaft.setAttribute("opacity", f3B(0.35 * (Q.k ?? 0.55) * k));
      },
    };

    // ---------------------------------------------------------------- E5. yard_burn
    guardB("yard_burn");
    const hotLines = (S, o) => { if (o.hot === "rails") { const R = (plateMeta(S.plate) || {}).rails || {}; return Object.values(R).map((r) => r && r.line).filter((l) => Array.isArray(l) && l.length >= 2); } return Array.isArray(o.hot) ? o.hot : []; };
    OBJ.yard_burn = {
      make(g, o, id) {
        const E = { G: el("g", {}, g), id: sidB2(id) + "yb" }, defs = el("defs", {}, E.G);
        const f = el("filter", { id: E.id + "b", x: "-30%", y: "-30%", width: "160%", height: "160%" }, defs); el("feGaussianBlur", { stdDeviation: 5 }, f);
        E.bl = `url(#${E.id}b)`;
        E.pool = radialB(defs, E.id + "p", [[0, "#ffc070", 0.75], [0.4, "#ff8a3a", 0.35], [1, "#ff6a1a", 0]]);
        E.pools = (o.fires || []).map((p) => el("ellipse", { cx: p[0], cy: p[1], fill: E.pool, opacity: 0, style: "mix-blend-mode:screen" }, E.G));
        E.hg = el("path", { fill: "none", stroke: "#ff5a1a", "stroke-linecap": "round", "stroke-linejoin": "round", opacity: 0, filter: E.bl }, E.G);
        E.hc = el("path", { fill: "none", stroke: "#ffb060", "stroke-linecap": "round", "stroke-linejoin": "round", opacity: 0 }, E.G);
        return E;
      },
      draw(E, o, t, on, S0) {
        const S = S0 || o._stage, a = o.at ?? 0; E.G.setAttribute("opacity", t >= a ? 1 : 0); if (t < a) return;
        const fl = (i) => 0.82 + 0.1 * Math.sin(t * 9.3 + i * 2.1) + 0.08 * Math.sin(t * 23.1 + i);
        const gk = o.grow ? smB((t - a) / o.grow) : 1;
        E.pools.forEach((e, i) => { const p = o.fires[i], w = (p[2] ?? 160); e.setAttribute("rx", fB(w * 2.2)); e.setAttribute("ry", fB(w * 0.55)); e.setAttribute("opacity", f3B(0.85 * fl(i) * gk)); });
        const H = S ? hotLines(S, o) : [];
        if (H.length) {
          const u = (t - a) / (o.cool ?? 10), h = clamp(1 - u, 0, 1), d = H.map((P) => P.map((p, i) => (i ? "L" : "M") + fB(p[0]) + "," + fB(p[1])).join("")).join("");
          E.hg.setAttribute("d", d); E.hg.setAttribute("stroke-width", fB(14)); E.hg.setAttribute("opacity", f3B(0.75 * h));
          E.hc.setAttribute("d", d); E.hc.setAttribute("stroke-width", fB(4.5)); E.hc.setAttribute("opacity", f3B(Math.min(1, 0.25 + h)));
          E.hc.setAttribute("stroke", h > 0.66 ? "#ffd27a" : h > 0.4 ? "#ff8a3a" : h > 0.15 ? "#d4401c" : "#5a2418");
        }
      },
      light29(o, t) { if (t < (o.at ?? 0)) return null; return (o.fires || []).slice(0, 6).map((p, i) => { const w = p[2] ?? 160; return { x: p[0], y: p[1] - (p[3] ?? w * 2.2) * 0.35, c: "#ff9a4a", r: w * (o.reach ?? 2.4), k: 1.25 * (0.85 + 0.15 * Math.sin(t * 9.3 + i * 2.1)) }; }); },
    };
    // the underglow on the smoke columns + the warm grade over the frame (companions, drawn after the smoke)
    guardB("__yb37e_glow");
    OBJ.__yb37e_glow = {
      make(g, o, id) {
        const E = { G: el("g", {}, g), id: sidB2(id) + "yg" }, defs = el("defs", {}, E.G);
        E.gr = radialB(defs, E.id + "g", [[0, "#ff9a4a", 0.7], [0.5, "#ff7a2a", 0.3], [1, "#ff5a1a", 0]]);
        return E;
      },
      draw(E, o, t) {
        const Y = o._yb; if (!Y) return; const a = Y.at ?? 0;
        if (!E.cols) E.cols = (Y.smoke === false ? [] : Y.fires || []).map(() => el("ellipse", { fill: E.gr, opacity: 0, style: "mix-blend-mode:screen" }, E.G)); E.G.setAttribute("opacity", t >= a ? 1 : 0); if (t < a) return;
        E.cols.forEach((e, i) => { const p = Y.fires[i], w = p[2] ?? 160, h = p[3] ?? w * 2.2; e.setAttribute("cx", fB(p[0] + 20)); e.setAttribute("cy", fB(p[1] - h * 1.25)); e.setAttribute("rx", fB(w * 0.95)); e.setAttribute("ry", fB(h * 0.85)); e.setAttribute("opacity", f3B(0.8 * (0.85 + 0.15 * Math.sin(t * 7 + i)))); });
      },
    };
    guardB("__yb37e_grade");
    OBJ.__yb37e_grade = {
      make(g, o, id) {
        const Y = o._yb || {}, F = Y.fires || [], xs = F.map((p) => p[0]), ys = F.map((p) => p[1]), w0 = Math.max(160, ...F.map((p) => p[2] ?? 160));
        const cx = xs.length ? (Math.min(...xs) + Math.max(...xs)) / 2 : 960, cy = ys.length ? (Math.min(...ys) + Math.max(...ys)) / 2 - w0 * 0.6 : 600, rx = xs.length ? (Math.max(...xs) - Math.min(...xs)) / 2 + w0 * 3 : 1200;
        const defs = el("defs", {}, g), gid = sidB2(id) + "gr", gr = radialB(defs, gid, [[0, "#ff8a3a", 1], [0.45, "#ff7a2a", 0.6], [1, "#ff6a1a", 0]]);
        // warm: the lit ground multiplied orange (a day-painted burnt twin would show cold white snow in the light pools); then the screen lift
        const wm = radialB(defs, gid + "w", [[0, "#ff9a50", 1], [0.55, "#ffb070", 0.7], [1, "#ffffff", 0]]);
        const w = (Y.warm ?? 0.55) > 0 ? el("ellipse", { cx: fB(cx), cy: fB(cy + w0 * 0.6), rx: fB(rx * 0.9), ry: fB(rx * 0.5), fill: wm, opacity: 0, style: "mix-blend-mode:multiply" }, g) : null;
        return { w, r: el("ellipse", { cx: fB(cx), cy: fB(cy), rx: fB(rx), ry: fB(rx * 0.62), fill: gr, opacity: 0, style: "mix-blend-mode:screen" }, g) };
      },
      draw(E, o, t) {
        const Y = o._yb; if (!Y) return; const a = Y.at ?? 0; if (t < a) { E.r.setAttribute("opacity", 0); if (E.w) E.w.setAttribute("opacity", 0); return; }
        const fl = 0.86 + 0.08 * Math.sin(t * 8.1) + 0.06 * Math.sin(t * 19.7);
        E.r.setAttribute("opacity", f3B((Y.grade ?? 0.32) * fl)); if (E.w) E.w.setAttribute("opacity", f3B((Y.warm ?? 0.55) * (0.9 + 0.1 * fl)));
      },
    };

    // ---------------------------------------------------------------- mount
    HOOKS.onMount("e037e_peak", {
      pre(S) {
        const mkC = (layer, type, extra, hid) => { const q = { type, ...extra, _stage: S }; if (hid) for (const k in hid) hidB(q, k, hid[k]); const g = el("g", {}, layer); S.objs.push({ o: q, g, E: OBJ[type].make(g, q, sidB2((S.shot.id || "s") + type + S.objs.length)), sortable: false }); return q; };
        for (const ob of S.objs.slice()) {
          const o = ob.o;
          if (o.type === "arc_flash" && !o._pk37e) {
            hidB(o, "_pk37e", true);
            const C = (k, v) => (v === true ? {} : v);
            if (o.rays && Array.isArray(o.window)) { mkC(S.back, "__pk37e_rays", {}, { _af: o, _rays: C(0, o.rays) }); }
            if (o.star) { mkC(S.back, "__pk37e_star", {}, { _af: o, _star: C(0, o.star), _over37e: true }); }
            if (o.ring) { const R = C(0, o.ring), inside = Array.isArray(o.window) || R.front === false; for (const half of ["back", "front"]) { mkC(half === "back" || inside ? S.back : S.front, "__pk37e_ring", {}, { _af: o, _ring: R, _half: half }); } }
            if (o.shadows) { mkC(S.back, "__pk37e_shadows", {}, { _af: o, _sh: C(0, o.shadows), _over37e: true }); }
            if (o.glass && Array.isArray(o.window)) {
              const G = C(0, o.glass), t0 = G.at ?? (o.at ?? 1) + 0.2;
              mkC(S.back, "__pk37e_glass", {}, { _af: o, _glass: G, _over37e: true });
              (Array.isArray(G.crack) ? G.crack : []).forEach((c, i) => { const cq = mkC(S.back, "glass_crack", { x: c[0], y: c[1], len: c[2] ?? 220, seed: 37 + i * 11, color: "#d8e4ec", w: 1.4, at: t0, grow: [[t0 + i * 0.04, 0], [t0 + i * 0.04 + 0.12, 1]] }, { _over37e: true }); });
            }
          }
          if (o.type === "yard_burn" && !o._yb37e) {
            hidB(o, "_yb37e", true);
            const a = o.at ?? 0;
            (o.fires || []).forEach((p, i) => {
              const w = p[2] ?? 160, h = p[3] ?? w * 2.2;
              mkC(S.back, "fire", { x: p[0], y: p[1], w, h, n: 5, at: a, grow: o.grow || undefined, glow: true });
              if (o.smoke !== false) mkC(S.back, "smoke", { x: p[0], y: p[1] - h * 0.7, w: w * 0.9, h: h * 3.4, n: 7, drift: o.wind ?? 140, at: a - 6, color: "#1d1d21", alpha: 0.62 });
            });
            mkC(S.back, "__yb37e_glow", {}, { _yb: o });
            if (o.embers !== false && (o.fires || []).length) { const xs = o.fires.map((p) => p[0]), ys = o.fires.map((p) => p[1]), w0 = Math.max(...o.fires.map((p) => p[2] ?? 160)); mkC(S.back, "embers", { area: [Math.min(...xs) - w0, Math.min(...ys) - w0 * 2.2, Math.max(...xs) + w0, Math.max(...ys) - w0 * 0.4], n: 70, wind: (o.wind ?? 140) * 0.5, life: 3.4, size: 3, at: a - 4 }); }
            if ((o.grade ?? 0.32) > 0) mkC(S.front, "__yb37e_grade", {}, { _yb: o });
          }
        }
      },
      // backlit: the white (and the window flare) go behind the figures; the shadows / cracks / star stay over that white
      post(S) {
        if (!S.objs.some((q) => q.o.type === "arc_flash" && q.o.backlit)) return;
        for (const q of S.objs) if ((q.o.type === "__af37_hud" || q.o.type === "__af37_win") && q.o._af && q.o._af.backlit && q.g) { try { S.back.appendChild(q.g); } catch (e) { /* validator */ } }
        for (const q of S.objs) if (q.o._over37e && q.g) { try { S.back.appendChild(q.g); } catch (e) { /* validator */ } }
      },
    });

    // ---------------------------------------------------------------- foley
    EVE.push((S) => {
      const out = [];
      for (const ob of S.objs) {
        const o = ob.o;
        if (o.type === "arc_flash") {
          const a = o.at ?? 1;
          if (o.ring) out.push({ T: a + 0.12, g: "shock-thump", x: o.x, vol: 1, why: "the shockwave", key: `pk37er_${Math.round(a * 100)}` });
          if (o.glass && Array.isArray(o.glass.crack) && o.glass.crack.length) out.push({ T: o.glass.at ?? a + 0.2, g: "cp-glass-crack", x: o.glass.crack[0][0], vol: 0.85, why: "the window glass cracks", key: `pk37eg_${Math.round(a * 100)}` });
        } else if (o.type === "yard_burn") {
          const a = o.at ?? 0, x = o.fires && o.fires[0] ? o.fires[0][0] : 960;
          out.push({ T: Math.max(0, a), g: "fire-roar", x, vol: 0.8, why: "the transformers burn", key: `yb37ef_${Math.round(a * 100)}` });
          if (o.hot) out.push({ T: Math.max(0, a) + 1.2, g: "metal-cool-tick", x, vol: 0.45, why: "hot steel ticking as it cools", key: `yb37et_${Math.round(a * 100)}` });
        }
      }
      return out;
    });
  }
  // ---- H2-E037 engine pass E · part 2 END
