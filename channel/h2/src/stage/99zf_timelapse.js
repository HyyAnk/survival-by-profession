  // ================================================================ TIME-LAPSE "DAYS PASS" (2026-11-28, no motion level) — guide/timelapse.md
  // Ngày 12, 13, 14… in ONE locked-off shot: the light runs through the day over and over (the plate's own light variants cross-fading —
  // dawn, day, dusk, night — or a tint cycle when there is only one plate), a patch of sun slides across the floor, a chalk tally on the
  // wall gains a mark every dawn, and the cast run their day in fast motion (each day the same chores at the same spots, asleep at night).
  // Opt-in: `stage.timelapse`; a shot without it draws exactly as before.
  //   stage.timelapse = { days?: n | [from, to] (3), start?: "dawn" | "day" | "dusk" | "night" ("dawn": where the clock is at t = 0),
  //     plates?: { day, night, dusk?, dawn? } (light variants of the shot's plate — the same camera, `base` in plates.json), tint? (true when
  //     no plates: a colour cycle over the one plate), sun?: { poly: [[x, y], …] (the patch at mid-morning), shift: [dx, dy] (how far it
  //     slides over the day), color? ("#ffe2a8"), k? (0.35) }, tally?: { x, y (the first mark's top), h? (px, 36), gap? (px, 11), start?
  //     (marks already there, 0), color? ("#ece7da") }, dusk? (0.3: the orange of dusk / dawn) }
  //   actor `routine: [{ spot | to: [x, y], pose?, cycle?: { name, rate? }, prop?, face?, expr? }, …]` (the day's chores, in order, every day),
  //     `night?: { spot | to, pose? ("lie_side"), face? }` (where it sleeps), `fast?` (0.3 s: a move between chores)
  //   H2Stage.TLAPSE: phase / summary / warn (validate `timelapse:`).
  {
    const f1t = (v) => (Math.round(v * 10) / 10).toString(), f3t = (v) => (Math.round(v * 1000) / 1000).toString();
    const isObjT = (v) => !!v && typeof v === "object" && !Array.isArray(v);
    const hidT = (o, k, v) => { Object.defineProperty(o, k, { value: v, configurable: true, enumerable: false, writable: true }); return v; };
    const smT = (u) => { const x = clamp(u, 0, 1); return x * x * (3 - 2 * x); };
    const START = { dawn: 0, day: 0.12, dusk: 0.62, night: 0.76 };
    // the day's clock p ∈ [0, 1): 0 first light … 0.1 full day … 0.62 sun going … 0.74 night … 0.97 dark before dawn
    const dayK = (p) => (p < 0.1 ? smT(p / 0.1) : p < 0.6 ? 1 : p < 0.74 ? 1 - smT((p - 0.6) / 0.14) : 0);
    const duskK = (p) => Math.max(0, 1 - Math.abs(p - 0.66) / 0.08, 1 - Math.abs(p - 0.03) / 0.06) * 1;
    function cfgOf(S) {
      if (S._tlCfg !== undefined) return S._tlCfg;
      const c = S.shot && S.shot.stage ? S.shot.stage.timelapse : null;
      return hidT(S, "_tlCfg", isObjT(c) ? c : c === true ? {} : null);
    }
    const nDays = (C) => (Array.isArray(C.days) ? Math.max(1, (C.days[1] | 0) - (C.days[0] | 0) + 1) : Math.max(1, (C.days ?? 3) | 0));
    // the clock at t: { day (0-based), p }
    function phase(S, t) {
      const C = cfgOf(S); if (!C) return null;
      const D = S.shotDur || 4, n = nDays(C), v = (START[C.start] ?? 0) + (n * clamp(t, 0, D)) / D;
      return { day: Math.min(n - 1, Math.floor(v)), p: v - Math.floor(v), v };
    }
    // the time t at which the clock reads v (days since the start of day 0)
    const tAt = (S, v) => { const C = cfgOf(S), D = S.shotDur || 4; return ((v - (START[C.start] ?? 0)) * D) / nDays(C); };
    const spotXY = (S, a) => { if (!a) return null; if (Array.isArray(a.to)) return a.to; const p = (plateMeta(S.plate).spots || {})[a.spot]; return Array.isArray(p) ? p : null; };

    // ---------------------------------------------------------------- mount: the cast's days → ordinary steps
    HOOKS.onMount("timelapse", {
      pre(S) {
        const C = cfgOf(S); if (!C) return;
        const warn = hidT(S, "_tlwarn", []), n = nDays(C), D = S.shotDur || 4, pl = data().plates || {};
        for (const k of ["day", "night", "dusk", "dawn"]) if (C.plates && C.plates[k] && !pl[C.plates[k]]) warn.push(`plates.${k}: "${C.plates[k]}" is not a plate of this episode`);
        if (D / n < 1.2) warn.push(`${n} days in ${D.toFixed(1)} s: under 1.2 s a day reads as flicker — fewer days or a longer shot`);
        for (const A of S.list) {
          const R = Array.isArray(A.routine) ? A.routine : null; if (!R || !R.length) continue;
          const add = [], fast = A.fast ?? 0.3, night = isObjT(A.night) ? A.night : null, nightXY = spotXY(S, night);
          let x = A.x, y = A.y;
          const goTo = (t, xy, face) => { if (!xy) return; const d = Math.hypot(xy[0] - x, xy[1] - y); if (d < 4) { if (face) add.push({ t, face }); return; } add.push({ t: +t.toFixed(3), go: { to: [xy[0], xy[1]], gait: "walk", dur: fast, ...(face ? { face } : {}) } }); x = xy[0]; y = xy[1]; };
          for (let d = 0; d < n + 1; d++) {
            // the day: chores spread from full light to the dusk
            const a = Math.max(0, tAt(S, d + 0.08)), b = tAt(S, d + 0.62);
            if (b > 0 && a < D) {
              const slot = (b - a) / R.length;
              R.forEach((c, i) => {
                const t0 = a + i * slot; if (t0 < 0 || t0 >= D) return;
                const xy = spotXY(S, c); if (!xy && (c.spot || c.to)) warn.push(`${A.key}: routine spot "${c.spot}" not in plates_meta spots`);
                goTo(t0, xy, c.face);
                const t1 = +(t0 + (xy ? fast : 0) + 0.02).toFixed(3);
                add.push({ t: t1, pose: c.pose || "stand", blend: 0.12, ...(c.prop !== undefined ? { prop: c.prop } : {}), ...(c.expr ? { expr: c.expr } : {}) });
                if (c.cycle) add.push({ t: t1, cycle: { ...(typeof c.cycle === "string" ? { name: c.cycle } : c.cycle), dur: Math.max(0.2, slot - fast - 0.05) } });
              });
            }
            // the night: to bed, asleep until the next first light
            const nt = tAt(S, d + 0.72);
            if (nightXY && nt > 0 && nt < D) { goTo(nt, nightXY, night.face); add.push({ t: +(nt + fast + 0.02).toFixed(3), pose: night.pose || "lie_side", blend: 0.18, prop: null, expr: "sleep" in (EXPR || {}) ? "sleep" : null }); }
            const wt = tAt(S, d + 1.01);
            if (nightXY && wt > 0 && wt < D) add.push({ t: +wt.toFixed(3), pose: "stand", blend: 0.15, expr: null });
          }
          if (add.length) A.do = [...(A.do || []), ...add].filter((q) => q.t >= 0 && q.t < D).sort((p, q) => p.t - q.t);
        }
      },
    });

    // ---------------------------------------------------------------- the light, the sun patch, the tally (frame hook)
    const urlOf = (id) => (data().plateUrl || "assets/img/h2/{id}.jpg").replace("{id}", id);
    function imgFor(id, host) {
      const m = ((data().plates || {})[id] || {}).ext, e = Array.isArray(m) ? m.map((v) => Math.max(0, +v || 0)) : m > 0 ? [m, m, m, m] : [0, 0, 0, 0];
      const big = e.some(Boolean);
      return el("image", { href: big ? urlOf(id + "__ext") : urlOf(id), x: f1t(-7.5 - 1935 * e[0]), y: f1t(-1080 * e[1]), width: f1t(1935 * (1 + e[0] + e[2])), height: f1t(1080 * (1 + e[1] + e[3])), preserveAspectRatio: "none", opacity: 0 }, host);
    }
    function layerOf(S, C) {
      if (S._tl) return S._tl;
      const L = { imgs: [], tints: [], fgImgs: [] };
      const back = S.back, first = back.firstChild, g = el("g", { class: "h2-timelapse" }, null);
      back.insertBefore(g, first);
      const P = C.plates || {};
      // bottom → top: night, dusk, dawn, day (each fades over the ones below)
      for (const k of ["night", "dusk", "dawn", "day"]) if (P[k]) { const im = imgFor(P[k], g); L.imgs.push({ k, im }); for (const f of S.fg || []) L.fgImgs.push({ k, im: imgFor(P[k], f.g) }); }
      const tint = (host) => el("rect", { x: -4000, y: -3000, width: 9920, height: 7080, fill: "#0a1a3a", opacity: 0 }, host);
      L.tint = tint(g); for (const f of S.fg || []) L.tints.push(tint(f.g));
      if (C.sun && Array.isArray(C.sun.poly)) { const d0 = el("defs", {}, g), id = String(S.shot.id).replace(/[^a-zA-Z0-9_-]/g, "") + "tlb", fl = el("filter", { id, x: "-20%", y: "-20%", width: "140%", height: "140%" }, d0); el("feGaussianBlur", { stdDeviation: C.sun.soft ?? 10 }, fl); L.sun = el("polygon", { points: C.sun.poly.map((q) => q.join(",")).join(" "), fill: C.sun.color || "#ffe2a8", opacity: 0, filter: `url(#${id})`, style: "mix-blend-mode:screen" }, g); }
      if (C.tally) { // the marks there before the shot + one at each first light inside it
        L.tally = el("g", {}, g); L.marks = [];
        const st0 = C.tally.start ?? 0, D = S.shotDur || 4, T = [];
        for (let d = 0; d <= nDays(C) + 1; d++) { const ta = tAt(S, d + 0.03); if (ta >= 0 && ta < D) T.push(ta); }
        for (let i = 0; i < st0 + T.length; i++) L.marks.push({ ta: i < st0 ? -1 : T[i - st0], e: el("path", { d: markPath(C, i), stroke: C.tally.color || "#ece7da", "stroke-width": 2.6, "stroke-linecap": "round", fill: "none", opacity: 0 }, L.tally) });
      }
      return hidT(S, "_tl", L);
    }
    // a tally of n marks: groups of five (four strokes, the fifth across), each drawn on over 0.25 s
    function markPath(C, i) {
      const T = C.tally, h = T.h ?? 36, gap = T.gap ?? 11, grp = Math.floor(i / 5), k = i % 5, x0 = T.x + grp * (4 * gap + gap * 1.6), jit = ((i * 7919) % 13) / 13 - 0.5;
      if (k < 4) { const x = x0 + k * gap + jit * 2; return `M${f1t(x)},${f1t(T.y + jit * 2)} l${f1t(jit * 2)},${f1t(h)}`; }
      return `M${f1t(x0 - gap * 0.5)},${f1t(T.y + h * 0.75)} L${f1t(x0 + 3 * gap + gap * 0.5)},${f1t(T.y + h * 0.2)}`;
    }
    function frameT(S, t) {
      const C = cfgOf(S); if (!C) return;
      const L = layerOf(S, C), ph = phase(S, t), p = ph.p, day = dayK(p), dusk = duskK(p) * (C.dusk ?? 0.3);
      const P = C.plates || {}, op = { night: 1, dusk: P.dusk ? dusk / (C.dusk ?? 0.3) : 0, dawn: P.dawn ? (p < 0.12 ? dusk / (C.dusk ?? 0.3) : 0) : 0, day };
      for (const { k, im } of L.imgs) im.setAttribute("opacity", f3t(clamp(op[k], 0, 1)));
      for (const { k, im } of L.fgImgs) im.setAttribute("opacity", f3t(clamp(op[k], 0, 1)));
      // the tint: a cycle over one plate (no variants), or only the dusk colour over the variants
      let col = "#0a1a3a", a = 0;
      if (!P.day && !P.night) { a = 0.5 * (1 - day); if (dusk > a * 0.6) { col = "#c9622a"; a = Math.max(a, dusk); } }
      else if (dusk > 0.01 && !P.dusk) { col = "#c9622a"; a = dusk * 0.8; }
      for (const r of [L.tint, ...L.tints]) { r.setAttribute("fill", col); r.setAttribute("opacity", f3t(a)); }
      if (L.sun) { const sp = clamp((p - 0.1) / 0.5, 0, 1), sh = C.sun.shift || [0, 0]; L.sun.setAttribute("transform", `translate(${f1t(sh[0] * (sp - 0.5))},${f1t(sh[1] * (sp - 0.5))})`); L.sun.setAttribute("opacity", f3t((C.sun.k ?? 0.35) * day * Math.sin(Math.PI * clamp((p - 0.04) / 0.62, 0, 1)))); }
      if (L.tally) for (const m of L.marks) { const u = m.ta < 0 ? 1 : clamp((t - m.ta) / 0.25, 0, 1); m.e.setAttribute("opacity", u > 0 ? 0.9 : 0); m.e.setAttribute("stroke-dasharray", "60"); m.e.setAttribute("stroke-dashoffset", f1t(60 * (1 - u))); }
    }
    HOOKS.onFrame("timelapse", (S, t) => { if (!cfgOf(S)) return; try { frameT(S, t); } catch (e) { /* validator DOM */ } }, 3);
    window.H2Stage.TLAPSE = {
      phase, dayK, cfg: cfgOf,
      plates(stage) { const C = stage && isObjT(stage.timelapse) ? stage.timelapse : null; return C && C.plates ? Object.values(C.plates).filter(Boolean) : []; },
      summary(S) { const C = cfgOf(S); if (!C) return null; return { days: nDays(C), plates: C.plates || null, tally: !!C.tally, routines: S.list.filter((A) => Array.isArray(A.routine)).map((A) => A.key), warn: S._tlwarn || [] }; },
    };
  }
