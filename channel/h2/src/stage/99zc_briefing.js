  // ================================================================ BRIEFING KIT (2026-11-28, owner E040 18:20: long talk-only scenes get a motion
  // graphic of what is said). OBJ `briefing` = the generic successor of E040's `tactical_card` (that one keeps its E040 wording; never extend
  // it): every word and number comes from the JSON, nothing is written into the engine. Opt-in by type, no motion level. Guide
  // pipeline/h2/guide/briefing.md; gate: director-check TALK.
  //   { type: "briefing", mode, title, at?, until?, x?, y? (top-left on SCREEN, 1920 × 1080; default the upper right), w? (640), h? (by mode), scale? (1.2),
  //     accent? (colour), anim? (s the build takes, 2.4), footer?, hud? (true: fixed on the screen, outside the camera; false: in the plate) }
  //   mode "bars"      bars: [{ label, value, color?, note? }], max?, unit?, mark?: { value, label }   — bars grow one after another, the
  //                    number counts up; `mark` = a dashed limit line (the breach line, the fuel needed)
  //   mode "trend"     points: [v, …] | [[label, v], …], unit?, limit?: { value, label }, from?, to? (the end labels)  — the line draws left
  //                    to right with a dot at its head and the current value; past the limit it turns red
  //   mode "compare"   left: { title, lines: [..], tone: "bad" | "good" | "warn" | "#hex" }, right: { … }, rightAt? (s, 0.6),
  //                    pick?: "left" | "right", pickAt? (s) — two options side by side; the picked one glows, the other dims
  //   mode "progress"  headline, sub?, from? (0..1, 0.1), value (0..1), labels?: [start, end], ticks? (n), footer?  — a bar fills
  //   mode "radar"     center (label), groups: [{ n, label, color?, dir: "in" | "out" | "orbit", at? (s) }]  — pulse rings, dots that
  //                    converge / leave / circle the centre, a legend per group
  //   mode "route"     nodes: [{ id, label, at: [u, v] (0..1 in the map) }], path: [id, …], hazards?: [{ at: [u, v], label }],
  //                    blocked?: [[idA, idB], …]  — the route draws node to node with a marker on its head; hazards blink; blocked
  //                    legs are crossed out
  //   mode "checklist" items: [{ text, state: "done" | "fail" | "todo", at? (s) }]  — items come in and tick / cross / stay open
  {
    const f1 = (v) => (Math.round(v * 10) / 10).toString();
    const sm = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
    const MONO = "'IBM Plex Mono', monospace", SANS = "'Inter', sans-serif";
    const TONE = { bad: "#ff5c4d", good: "#56f5a8", warn: "#ffcf48", info: "#6cc4ff" };
    const tone = (v, d) => (v && TONE[v]) || (typeof v === "string" && /^#/.test(v) ? v : d);
    const HDEF = { bars: 0, trend: 380, compare: 400, progress: 260, radar: 430, route: 420, checklist: 0 };
    const txt = (p, x, y, s, o) => { const e = el("text", { x: f1(x), y: f1(y), fill: o.fill || "#f2f6fa", "font-family": o.mono === false ? SANS : MONO, "font-weight": o.bold === false ? 500 : 700, "font-size": o.size || 22, ...(o.anchor ? { "text-anchor": o.anchor } : {}) }, p); e.textContent = String(s == null ? "" : s); return e; };
    const fmtV = (v, unit) => { const r = Math.abs(v) >= 100 ? Math.round(v) : Math.round(v * 10) / 10; return `${r.toLocaleString ? r.toLocaleString("en-US") : r}${unit ? " " + unit : ""}`; };
    const ptsOf = (o) => (o.points || []).map((p, i) => (Array.isArray(p) ? { label: p[0], v: +p[1] } : { label: (o.labels || [])[i], v: +p })).filter((p) => Number.isFinite(p.v));

    OBJ.briefing = {
      make(g, o) {
        const S = o._stage, mode = o.mode || "bars";
        if (o.hud !== false) { o.hud = true; if (S && S.front) try { S.front.appendChild(g); } catch (e) { /* validator */ } }
        const W = o.w ?? 640, items = mode === "bars" ? (o.bars || []).length : mode === "checklist" ? (o.items || []).length : 0;
        const H = o.h ?? (mode === "bars" ? 96 + (o.mark ? 18 : 0) + Math.max(1, items) * 62 + (o.footer ? 34 : 0) : mode === "progress" ? 204 + (o.sub ? 0 : -30) + (o.labels ? 40 : 8) + (o.footer ? 46 : 14) : mode === "checklist" ? 84 + Math.max(1, items) * 52 + (o.footer ? 34 : 0) : HDEF[mode] || 380);
        const acc = tone(o.accent, "#ffcf48");
        const E = { G: el("g", {}, g), W, H, mode, acc };
        el("rect", { x: 8, y: 10, width: W, height: H, rx: 10, fill: "#000", "fill-opacity": 0.4 }, E.G);
        el("rect", { x: 0, y: 0, width: W, height: H, rx: 9, fill: "#0e151d", "fill-opacity": 0.93, stroke: acc, "stroke-width": 2.6 }, E.G);
        el("rect", { x: 0, y: 0, width: W, height: 52, rx: 9, fill: "#182430" }, E.G);
        el("line", { x1: 0, y1: 52, x2: W, y2: 52, stroke: acc, "stroke-width": 1.6, "stroke-opacity": 0.7 }, E.G);
        E.dot = el("circle", { cx: 24, cy: 26, r: 6, fill: acc }, E.G);
        txt(E.G, 42, 34, o.title || "BRIEFING", { size: 22 });
        const top = 70 + (mode === "bars" && o.mark ? 18 : 0) - (mode === "progress" && !o.sub ? 30 : 0), bot = H - (o.footer ? 46 : 14);
        if (o.footer) E.foot = txt(E.G, 24, H - 16, o.footer, { size: 19, fill: acc });
        if (mode === "bars") {
          const B = o.bars || [], max = o.max ?? Math.max(1e-6, ...B.map((b) => +b.value || 0), o.mark ? +o.mark.value : 0), x0 = 24, bw = W - 48;
          E.max = max; E.rows = B.map((b, i) => { const y = top + i * 62; txt(E.G, x0, y + 18, b.label, { size: 19, mono: false, fill: "#d8e2ea" });
            el("rect", { x: x0, y: f1(y + 26), width: f1(bw), height: 22, rx: 4, fill: "#1a2733" }, E.G);
            const r = el("rect", { x: x0, y: f1(y + 26), width: 0, height: 22, rx: 4, fill: tone(b.color, acc) }, E.G), v = txt(E.G, x0 + bw, y + 18, "", { size: 19, anchor: "end", fill: tone(b.color, acc) });
            return { r, v, val: +b.value || 0, x0, bw, note: b.note }; });
          if (o.mark && Number.isFinite(+o.mark.value)) { const mx = x0 + bw * Math.min(1, +o.mark.value / max); el("line", { x1: f1(mx), y1: top - 4, x2: f1(mx), y2: f1(top + B.length * 62 - 8), stroke: "#ff5c4d", "stroke-width": 2.4, "stroke-dasharray": "7 5" }, E.G); txt(E.G, mx, top - 10, o.mark.label || "", { size: 15, anchor: mx > W - 140 ? "end" : "middle", fill: "#ff8a7d" }); }
        } else if (mode === "trend") {
          const P = ptsOf(o), lim = o.limit && Number.isFinite(+o.limit.value) ? +o.limit.value : null, vs = P.map((p) => p.v).concat(lim != null ? [lim] : []);
          const lo = Math.min(0, ...vs), hi = Math.max(1e-6, ...vs) * 1.08, gx = 30, gy = top + 14, gw = W - 60, gh = bot - gy - 44;
          E.P = P.map((p, i) => [gx + (P.length > 1 ? (i / (P.length - 1)) * gw : 0), gy + gh * (1 - (p.v - lo) / (hi - lo || 1)), p.v]);
          el("line", { x1: gx, y1: f1(gy + gh), x2: gx + gw, y2: f1(gy + gh), stroke: "#6c7f92", "stroke-width": 2 }, E.G);
          if (lim != null) { const ly = gy + gh * (1 - (lim - lo) / (hi - lo || 1)); E.limY = ly; el("line", { x1: gx, y1: f1(ly), x2: gx + gw, y2: f1(ly), stroke: "#ff5c4d", "stroke-width": 2, "stroke-dasharray": "8 6" }, E.G); txt(E.G, gx + 4, ly - 8, o.limit.label || "", { size: 15, fill: "#ff8a7d" }); }
          const ends = [o.from ?? (P[0] && P[0].label), o.to ?? (P.length && P[P.length - 1].label)];
          if (ends[0] != null) txt(E.G, gx, gy + gh + 26, ends[0], { size: 16, fill: "#9fb3c4" });
          if (ends[1] != null) txt(E.G, gx + gw, gy + gh + 26, ends[1], { size: 16, fill: "#9fb3c4", anchor: "end" });
          E.line = el("polyline", { fill: "none", stroke: acc, "stroke-width": 4, "stroke-linecap": "round", "stroke-linejoin": "round" }, E.G);
          E.head = el("circle", { r: 7, fill: acc, stroke: "#0e151d", "stroke-width": 2 }, E.G);
          E.read = txt(E.G, W - 24, top + 4, "", { size: 24, anchor: "end", fill: acc });
        } else if (mode === "compare") {
          const hw = (W - 60) / 2, y0 = top, bh = bot - y0;
          const side = (C, x, k) => { const c = tone(C.tone, k ? "#ffcf48" : "#ff5c4d"), G = el("g", {}, E.G);
            const box = el("rect", { x: f1(x), y: y0, width: f1(hw), height: f1(bh), rx: 7, fill: "#141d26", stroke: c, "stroke-width": 2.4 }, G);
            txt(G, x + 14, y0 + 34, C.title || "", { size: 21, fill: c });
            (C.lines || []).slice(0, 6).forEach((ln, i) => txt(G, x + 14, y0 + 74 + i * 36, "• " + ln, { size: i ? 17 : 18, mono: false, bold: !i, fill: i ? "#d8e2ea" : "#fff" }));
            return { G, box }; };
          E.L = side(o.left || {}, 20, 0); E.R = side(o.right || {}, 40 + hw, 1);
        } else if (mode === "progress") {
          txt(E.G, 24, top + 40, o.headline || "", { size: 34, fill: acc });
          if (o.sub) txt(E.G, 24, top + 76, o.sub, { size: 19, fill: "#d4e3ee", bold: false });
          const bx = 24, by = top + 100, bw = W - 48, bh = 34;
          el("rect", { x: bx, y: by, width: bw, height: bh, rx: 5, fill: "#1a2733", stroke: "#476075", "stroke-width": 1.6 }, E.G);
          E.prog = el("rect", { x: bx + 3, y: by + 3, width: 0, height: bh - 6, rx: 4, fill: acc }, E.G); E.bw = bw - 6;
          const nt = o.ticks | 0; for (let i = 1; i < nt; i++) el("line", { x1: f1(bx + (bw * i) / nt), y1: by, x2: f1(bx + (bw * i) / nt), y2: by + bh, stroke: "#0e151d", "stroke-width": 2 }, E.G);
          if (o.labels) { txt(E.G, bx, by + bh + 26, o.labels[0] ?? "", { size: 16, fill: "#9fb3c4" }); txt(E.G, bx + bw, by + bh + 26, o.labels[1] ?? "", { size: 16, fill: "#9fb3c4", anchor: "end" }); }
        } else if (mode === "radar") {
          const cx = W / 2, cy = (top + bot) / 2 - 16, R = Math.min(W * 0.38, (bot - top) * 0.42);
          Object.assign(E, { cx, cy, R });
          for (const f of [0.35, 0.68, 1]) el("circle", { cx: f1(cx), cy: f1(cy), r: f1(R * f), fill: "none", stroke: "#31495c", "stroke-width": 1.2, "stroke-dasharray": "4 4" }, E.G);
          E.rings = [0, 1, 2].map(() => el("circle", { cx: f1(cx), cy: f1(cy), r: 10, fill: "none", stroke: acc, "stroke-width": 2 }, E.G));
          el("rect", { x: f1(cx - 11), y: f1(cy - 11), width: 22, height: 22, rx: 3, fill: acc, stroke: "#0a0e12", "stroke-width": 2 }, E.G);
          txt(E.G, cx + 18, cy + 6, o.center || "", { size: 17, fill: acc });
          const cols = ["#ff5c4d", "#56f5a8", "#6cc4ff", "#ffcf48"];
          E.groups = (o.groups || []).slice(0, 4).map((gp, k) => { const c = tone(gp.color, cols[k % 4]), n = Math.min(40, gp.n ?? 12);
            const dots = Array.from({ length: n }, (_, i) => ({ e: el("circle", { r: 5, fill: c, stroke: "#0a0e12", "stroke-width": 1 }, E.G), a: (i / n) * Math.PI * 2 + k * 0.7, r0: 0.7 + ((i * 37) % 29) / 100, sp: 0.12 + (i % 4) * 0.035 }));
            const lx = 24 + k * ((W - 48) / Math.max(1, Math.min(4, (o.groups || []).length))), leg = el("g", {}, E.G); el("circle", { cx: f1(lx + 6), cy: f1(H - 26), r: 6, fill: c }, leg); txt(leg, lx + 18, H - 20, gp.label || "", { size: 15, fill: c });
            return { dots, dir: gp.dir || "in", at: gp.at ?? 0, leg }; });
        } else if (mode === "route") {
          const mx = 30, my = top + 6, mw = W - 60, mh = bot - my - 10, at = (u) => [mx + u[0] * mw, my + u[1] * mh];
          el("rect", { x: mx, y: my, width: mw, height: mh, rx: 6, fill: "#101b24", stroke: "#2a3f50", "stroke-width": 1.4 }, E.G);
          for (let i = 1; i < 6; i++) { el("line", { x1: f1(mx + (mw * i) / 6), y1: my, x2: f1(mx + (mw * i) / 6), y2: my + mh, stroke: "#1c2b37", "stroke-width": 1 }, E.G); if (i < 4) el("line", { x1: mx, y1: f1(my + (mh * i) / 4), x2: mx + mw, y2: f1(my + (mh * i) / 4), stroke: "#1c2b37", "stroke-width": 1 }, E.G); }
          const N = {}; for (const n of o.nodes || []) if (n && n.id != null && Array.isArray(n.at)) N[n.id] = { ...n, p: at(n.at) };
          const blocked = new Set((o.blocked || []).map((b) => b.join(">")));
          E.legs = []; const path = (o.path || []).filter((id) => N[id]);
          for (let i = 1; i < path.length; i++) { const a = N[path[i - 1]].p, b = N[path[i]].p, bl = blocked.has(path[i - 1] + ">" + path[i]) || blocked.has(path[i] + ">" + path[i - 1]);
            el("line", { x1: f1(a[0]), y1: f1(a[1]), x2: f1(b[0]), y2: f1(b[1]), stroke: "#2f4556", "stroke-width": 3, "stroke-dasharray": "6 6" }, E.G);
            E.legs.push({ a, b, bl, e: el("line", { x1: f1(a[0]), y1: f1(a[1]), x2: f1(a[0]), y2: f1(a[1]), stroke: bl ? "#ff5c4d" : acc, "stroke-width": 5, "stroke-linecap": "round" }, E.G),
              x: bl ? el("path", { d: `M${f1((a[0] + b[0]) / 2 - 12)},${f1((a[1] + b[1]) / 2 - 12)} l24,24 m0,-24 l-24,24`, stroke: "#ff5c4d", "stroke-width": 4, fill: "none", opacity: 0 }, E.G) : null }); }
          E.hz = (o.hazards || []).filter((h) => Array.isArray(h.at)).map((h) => { const p = at(h.at), G = el("g", {}, E.G); el("path", { d: `M${f1(p[0])},${f1(p[1] - 13)} l12,22 h-24 Z`, fill: "#ff5c4d", stroke: "#0a0e12", "stroke-width": 1.5 }, G); txt(G, p[0], p[1] + 30, h.label || "", { size: 14, anchor: "middle", fill: "#ff8a7d" }); return G; });
          for (const id of Object.keys(N)) { const n = N[id]; el("circle", { cx: f1(n.p[0]), cy: f1(n.p[1]), r: 8, fill: "#0e151d", stroke: "#d8e2ea", "stroke-width": 2.4 }, E.G); txt(E.G, n.p[0], n.p[1] - 16, n.label ?? id, { size: 15, anchor: n.p[0] > mx + mw * 0.85 ? "end" : n.p[0] < mx + mw * 0.15 ? "start" : "middle", fill: "#e6eef4" }); }
          E.mark = el("circle", { r: 9, fill: acc, stroke: "#0a0e12", "stroke-width": 2 }, E.G);
        } else if (mode === "checklist") {
          E.items = (o.items || []).map((it, i) => { const y = top + 8 + i * 52, G = el("g", {}, E.G), c = it.state === "done" ? "#56f5a8" : it.state === "fail" ? "#ff5c4d" : "#9fb3c4";
            el("rect", { x: 24, y: f1(y), width: 30, height: 30, rx: 5, fill: "#1a2733", stroke: c, "stroke-width": 2.4 }, G);
            const mk = it.state === "done" ? el("path", { d: `M31,${f1(y + 15)} l6,7 l11,-14`, fill: "none", stroke: c, "stroke-width": 4, "stroke-linecap": "round", "stroke-linejoin": "round", opacity: 0 }, G)
              : it.state === "fail" ? el("path", { d: `M31,${f1(y + 7)} l16,16 m0,-16 l-16,16`, fill: "none", stroke: c, "stroke-width": 4, "stroke-linecap": "round", opacity: 0 }, G) : null;
            txt(G, 68, y + 23, it.text || "", { size: 20, mono: false, bold: it.state !== "todo", fill: it.state === "fail" ? "#ffb3aa" : "#eef4f8" });
            return { G, mk, at: it.at }; });
        }
        return E;
      },
      draw(E, o, t, on) {
        if (!on) { E.G.setAttribute("opacity", 0); return; }
        const t0 = o.at ?? 0, dt = Math.max(0, t - t0), A = o.anim ?? 2.4, fi = sm(dt / 0.35), fo = o.until != null ? 1 - sm((t - (o.until - 0.3)) / 0.3) : 1;
        E.G.setAttribute("opacity", f1(clamp(fi * fo, 0, 1) * 100) / 100);
        const k = o.scale ?? 1.2; // the card is drawn at 640 wide; × 1.2 reads well on a 1080p frame
        E.G.setAttribute("transform", `translate(${f1(o.x ?? 1920 - 40 - E.W * k)},${f1((o.y ?? 70) + (1 - fi) * 18)}) scale(${k})`);
        E.dot.setAttribute("opacity", Math.sin(t * 7) > -0.2 ? "1" : "0.3");
        const p = sm(dt / A);
        if (E.mode === "bars") E.rows.forEach((r, i) => { const n = E.rows.length, u = sm((dt / A) * n - i * 0.85); r.r.setAttribute("width", f1(r.bw * Math.min(1, r.val / E.max) * u)); r.v.textContent = u > 0.02 ? fmtV(r.val * u, o.unit) : ""; });
        else if (E.mode === "trend" && E.P.length) {
          const k = p * (E.P.length - 1), i = Math.floor(k), f = k - i, a = E.P[i], b = E.P[Math.min(E.P.length - 1, i + 1)], hd = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f], v = a[2] + (b[2] - a[2]) * f;
          E.line.setAttribute("points", E.P.slice(0, i + 1).map((q) => f1(q[0]) + "," + f1(q[1])).concat([f1(hd[0]) + "," + f1(hd[1])]).join(" "));
          const over = E.limY != null && hd[1] <= E.limY + 0.5, c = over ? "#ff5c4d" : E.acc;
          E.line.setAttribute("stroke", c); E.head.setAttribute("cx", f1(hd[0])); E.head.setAttribute("cy", f1(hd[1])); E.head.setAttribute("fill", c);
          E.read.textContent = fmtV(v, o.unit); E.read.setAttribute("fill", c);
        } else if (E.mode === "compare") {
          const ra = o.rightAt ?? 0.6; E.L.G.setAttribute("opacity", f1(sm(dt / 0.35))); E.R.G.setAttribute("opacity", f1(sm((dt - ra) / 0.4)));
          if (o.pick) { const u = sm((dt - (o.pickAt ?? ra + 1.2)) / 0.4), win = o.pick === "left" ? E.L : E.R, lose = o.pick === "left" ? E.R : E.L;
            win.box.setAttribute("stroke-width", f1(2.4 + 3 * u)); if (u > 0) lose.G.setAttribute("opacity", f1(1 - 0.6 * u)); }
        } else if (E.mode === "progress") { const a = o.from ?? 0.1, b = o.value ?? 1; E.prog.setAttribute("width", f1(E.bw * clamp(a + (b - a) * p, 0, 1))); }
        else if (E.mode === "radar") {
          E.rings.forEach((r, i) => { const u = (t * 0.55 + i / 3) % 1; r.setAttribute("r", f1(12 + u * E.R * 0.96)); r.setAttribute("stroke-opacity", f1((1 - u) * 0.78)); });
          for (const gp of E.groups) { const show = dt >= gp.at; gp.leg.setAttribute("opacity", show ? "1" : "0.25");
            for (const d of gp.dots) { d.e.setAttribute("opacity", show ? "0.95" : "0"); if (!show) continue; const u = ((dt - gp.at) * d.sp) % 0.8;
              const rr = gp.dir === "out" ? E.R * (0.12 + u) : gp.dir === "orbit" ? E.R * d.r0 * 0.8 : Math.max(18, E.R * d.r0 * (1 - u * 0.75)), ang = d.a + (gp.dir === "orbit" ? (dt - gp.at) * 0.6 : 0);
              d.e.setAttribute("cx", f1(E.cx + Math.cos(ang) * Math.min(E.R, rr))); d.e.setAttribute("cy", f1(E.cy + Math.sin(ang) * Math.min(E.R, rr))); } }
        } else if (E.mode === "route") {
          const n = E.legs.length, k = p * n; let hd = null;
          E.legs.forEach((L, i) => { const u = clamp(k - i, 0, 1), x = L.a[0] + (L.b[0] - L.a[0]) * u, y = L.a[1] + (L.b[1] - L.a[1]) * u; L.e.setAttribute("x2", f1(x)); L.e.setAttribute("y2", f1(y)); if (u > 0) hd = [x, y]; if (L.x) L.x.setAttribute("opacity", u >= 1 ? "1" : "0"); });
          if (hd) { E.mark.setAttribute("cx", f1(hd[0])); E.mark.setAttribute("cy", f1(hd[1])); E.mark.setAttribute("opacity", "1"); } else E.mark.setAttribute("opacity", "0");
          E.hz.forEach((G) => G.setAttribute("opacity", Math.sin(t * 6) > -0.4 ? "1" : "0.45"));
        } else if (E.mode === "checklist") E.items.forEach((it, i) => { const ta = it.at ?? (i * A) / Math.max(1, E.items.length), u = sm((dt - ta) / 0.3); it.G.setAttribute("opacity", f1(u)); if (it.mk) it.mk.setAttribute("opacity", f1(sm((dt - ta - 0.35) / 0.25))); });
      },
    };
  }
