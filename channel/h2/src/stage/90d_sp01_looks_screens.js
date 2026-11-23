  // ---- H2-SP01 engine pass D (looks, GP-Altron screens, the time ring, 2026-11-19) — guide/set-pieces.md "H2-SP01 looks, screens and the
  // time ring (engine pass D)". OPT-IN: a shot changes only with stage.look "glitch" | "memory_glitch" | "prologue" | "grey" (or the fields
  // stage.glitch / stage.grey / stage.fadeBlack), the screen / tablet_ui app "altron", the cams field `archive`, the objects altron_kiosk /
  // time_ring, or a machine (BODY security_robot / machine_shell, an sp01 drone, robot / drone wrecks) under look "thermal".
  //   Looks: a frame-fixed overlay (HTML + svg) on the shot's host + a CSS grade on the camera; the glitch tears through an SVG filter on
  //   the host (horizontal bands shifted sideways by a y-only noise, RGB split), freezes / stutters hold the STAGE clock (the whole picture
  //   holds), `lost` = the picture collapses to a line, a dot, black. Everything is a pure function of the shot time (seeded by the shot id).
  let H2_SP01D = null;
  {
    const f1 = (v) => (Number.isFinite(v) ? v : 0).toFixed(1), f2 = (v) => (Number.isFinite(v) ? v : 0).toFixed(2), f3 = (v) => (Number.isFinite(v) ? v : 0).toFixed(3);
    const SHD = (H.SP01 && H.SP01.SH) || { fill: "#eef3f6", seam: "#7fd3ff", glow: "#9fe6ff", ring: "#2f9fd6" };
    const INKD = "#141414", MONOD = "IBM Plex Mono, Consolas, monospace";
    const sid = (s) => String(s).replace(/[^a-zA-Z0-9_-]/g, "");
    const HIDD = (o, k, v) => { Object.defineProperty(o, k, { value: v, writable: true, configurable: true, enumerable: false }); return v; };
    const segD = (t, a, b) => clamp((t - a) / Math.max(1e-6, b - a), 0, 1);
    const stepKD = (k, t, d0) => { if (k == null) return d0; if (!Array.isArray(k)) return k; let v = d0; for (const q of k) if (t >= q[0]) v = q[1]; return v; };
    const isHtml = (n) => { try { return !!(n && n.namespaceURI === "http://www.w3.org/1999/xhtml" && typeof document !== "undefined" && document.createElement); } catch (e) { return false; } };
    const divD = (parent, css, cls) => { const d = document.createElement("div"); d.setAttribute("style", "position:absolute;left:0;top:0;width:1920px;height:1080px;pointer-events:none;" + css); if (cls) d.className = cls; parent.appendChild(d); return d; };
    const LOOKS = new Set(["glitch", "memory_glitch", "prologue", "grey"]);
    const want = (st) => !!st && (LOOKS.has(st.look) || !!st.glitch || !!st.grey || !!st.fadeBlack);
    // ---------------------------------------------------------------- the look's settings
    const GL = {
      glitch: { amount: 1, base: 0.1, tears: 2.4, freeze: 1.1, split: 4, noise: 0.55, scan: 0.12, flicker: 0.5, blocks: 1, color: 1, grade: "cold", tearPx: 120 },
      memory_glitch: { amount: 0.4, base: 0, tears: 0.55, freeze: 0.22, split: 1.6, noise: 0.3, scan: 0.06, flicker: 0.12, blocks: 0.25, color: 0.4, grade: "memory", tearPx: 60 },
      custom: { amount: 0.6, base: 0.04, tears: 1.2, freeze: 0.5, split: 3, noise: 0.45, scan: 0.1, flicker: 0.3, blocks: 0.6, color: 0.7, grade: null, tearPx: 90 },
    };
    function conf(st) {
      const L = st.look;
      const g0 = L === "glitch" ? GL.glitch : L === "memory_glitch" ? GL.memory_glitch : null;
      const gl = st.glitch ? { ...(g0 || GL.custom), ...(st.glitch === true ? {} : st.glitch) } : g0 ? { ...g0 } : null;
      let grade = null;
      if (L === "prologue") grade = { kind: "prologue", ...(st.prologue || {}) };
      else if (L === "grey" || st.grey) grade = { kind: "grey", ...(st.grey && typeof st.grey === "object" ? st.grey : {}) };
      else if (gl && gl.grade) grade = { kind: gl.grade };
      return { gl, grade, fade: Array.isArray(st.fadeBlack) ? st.fadeBlack : null };
    }
    // the glitch schedule (bursts of tearing, frozen frames, stutter) decided once per shot
    function schedule(S, gl) {
      const r = rng(hash("sp01D:" + seedId(S.shot) + ":" + (gl.seed ?? 0))), D = Math.max(0.5, S.shotDur || 4), A = gl.amount ?? 1;
      const bursts = (gl.bursts || []).map(([a, d, k]) => ({ a, d: d ?? 0.2, k: k ?? 1 }));
      if (gl.tears > 0) { let x = (0.05 + r() * 0.5) / gl.tears; while (x < D) { const d = 0.05 + r() * (0.12 + 0.14 * A); bursts.push({ a: x, d, k: 0.45 + 0.55 * r(), f: 0.004 + r() * 0.02 }); x += d + (0.12 + r() * 1.6) / gl.tears; } }
      const holds = (gl.holds || []).map(([a, d]) => [a, d ?? 0.2]);
      if (gl.freeze > 0) { let x = (0.2 + r() * 0.7) / gl.freeze; while (x < D) { const d = (0.07 + r() * 0.2) * (0.6 + 0.6 * A); holds.push([x, d]); x += d + (0.25 + r() * 1.5) / gl.freeze; } }
      const stut = (gl.stutter || []).map(([a, b, fps]) => [a, b, fps || 10]);
      const lost = gl.lost == null ? null : typeof gl.lost === "number" ? { at: gl.lost } : { ...gl.lost };
      if (lost) { bursts.push({ a: lost.at, d: 0.3, k: 1.25, f: 0.012 }); holds.push([lost.at + 0.06, 0.14]); }
      for (const b of bursts) if (b.f == null) b.f = 0.006 + r() * 0.016;
      return { bursts, holds, stut, lost };
    }
    function heldT(D, t) {
      if (D.lost && t >= D.lost.at + 0.28) return D.lost.at + 0.06;
      for (const [a, d] of D.holds) if (t >= a && t < a + d) return a;
      for (const [a, b, fps] of D.stut) if (t >= a && t < b) return a + Math.floor((t - a) * fps + 1e-6) / fps;
      return t;
    }
    // ---------------------------------------------------------------- mount: the overlay + the filters
    function mountD(S, C) {
      const host = S.cam && S.cam.parentNode; if (!isHtml(host)) return; // nested feeds / validator: only the clock is held
      const st = S.shot.stage, id = sid(S.shot.id) + "D" + Math.floor(rng(hash("sp01Dm" + S.shot.id))() * 1e6), O = { host, id };
      S._Dd = O;
      // the grade: a CSS filter on the camera (plate + figures + effects) + blend layers over it
      const G = C.grade, cam = S.cam;
      if (G && G.kind === "cold") { cam.style.filter = "grayscale(0.55) saturate(0.7) brightness(1.1) contrast(1.12)"; O.tint = divD(host, "background:#cfeaff;mix-blend-mode:color;opacity:0.22;"); O.edge = divD(host, "box-shadow:inset 0 0 300px 70px rgba(236,246,255,0.55), inset 0 0 120px 10px rgba(10,16,22,0.35);"); }
      if (G && G.kind === "memory") { cam.style.filter = st.memoryFilter || "saturate(0.22) brightness(1.06) contrast(0.95)"; O.tint = divD(host, "background:#bcdcff;mix-blend-mode:color;opacity:0.26;"); O.edge = divD(host, "box-shadow:inset 0 0 260px 80px rgba(214,232,248,0.62), inset 0 0 0 12px rgba(228,241,252,0.78), inset 0 0 0 15px rgba(127,211,255,0.35);"); }
      if (G && G.kind === "prologue") {
        cam.style.filter = `saturate(${G.sat ?? 0.42}) brightness(${G.bright ?? 0.78}) contrast(1.12)`;
        O.tint = divD(host, `background:${G.tint || "#6c8094"};mix-blend-mode:color;opacity:${G.tintAlpha ?? 0.34};`);
        O.cool = divD(host, "background:#1a2733;mix-blend-mode:lighten;opacity:0.35;"); // cold lifted shadows (ash-grey)
        O.edge = divD(host, `background:radial-gradient(ellipse 72% 70% at 50% 48%, rgba(0,0,0,0) 44%, rgba(5,8,11,${G.vignette ?? 0.72}) 100%);`);
      }
      if (G && G.kind === "grey") {
        O.greyLift = divD(host, `background:rgb(${Math.round(255 * (G.lift ?? 0.12))},${Math.round(255 * (G.lift ?? 0.12))},${Math.round(255 * (G.lift ?? 0.12))});mix-blend-mode:lighten;opacity:0;`);
        O.edge = divD(host, "background:radial-gradient(ellipse 75% 75% at 50% 50%, rgba(0,0,0,0) 55%, rgba(8,8,8,0.42) 100%);opacity:0;");
        O.cam0 = cam.style.filter || "";
      }
      // the svg overlay: grain, scanlines, colour tear bands, blocks, flicker, the lost line, black bars, fade
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("viewBox", "0 0 1920 1080"); svg.setAttribute("width", "1920"); svg.setAttribute("height", "1080");
      svg.setAttribute("style", "position:absolute;left:0;top:0;width:1920px;height:1080px;pointer-events:none;overflow:hidden");
      host.appendChild(svg); O.svg = svg;
      const defs = el("defs", {}, svg), gl = C.gl;
      if (gl) {
        // the tear filter on the host: y-only noise → discrete bands → sideways displacement → RGB split
        const f = el("filter", { id: id + "tear", x: "-4%", y: "0%", width: "108%", height: "100%", "color-interpolation-filters": "sRGB" }, defs);
        O.turb = el("feTurbulence", { type: "fractalNoise", baseFrequency: "0 0.01", numOctaves: 1, seed: 1, result: "n" }, f);
        const ct = el("feComponentTransfer", { in: "n", result: "b" }, f);
        O.fr = el("feFuncR", { type: "discrete", tableValues: "0.5" }, ct); el("feFuncG", { type: "discrete", tableValues: "0.5" }, ct); el("feFuncB", { type: "discrete", tableValues: "0.5" }, ct); el("feFuncA", { type: "discrete", tableValues: "1" }, ct);
        O.disp = el("feDisplacementMap", { in: "SourceGraphic", in2: "b", scale: 0, xChannelSelector: "R", yChannelSelector: "G", result: "d" }, f);
        el("feColorMatrix", { in: "d", type: "matrix", values: "1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0", result: "r" }, f);
        O.offR = el("feOffset", { in: "r", dx: 0, dy: 0, result: "ro" }, f);
        el("feColorMatrix", { in: "d", type: "matrix", values: "0 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 1 0", result: "gb" }, f);
        O.offB = el("feOffset", { in: "gb", dx: 0, dy: 0, result: "go" }, f);
        el("feBlend", { in: "ro", in2: "go", mode: "screen" }, f);
        O.host0 = host.style.filter || "";
        O.D = schedule(S, gl);
      }
      if (gl || (G && G.kind === "grey" && G.noise)) {
        const gf = el("filter", { id: id + "gr", x: 0, y: 0, width: "100%", height: "100%" }, defs);
        O.gturb = el("feTurbulence", { type: "fractalNoise", baseFrequency: 0.85, numOctaves: 1, seed: 1, result: "n" }, gf);
        el("feColorMatrix", { in: "n", type: "matrix", values: "0 0 0 0 0.92  0 0 0 0 0.95  0 0 0 0 1  0 0 0 2.8 -1.45" }, gf);
        O.grain = el("rect", { x: 0, y: 0, width: 1920, height: 1080, filter: `url(#${id}gr)`, opacity: 0 }, svg);
      }
      if (gl && gl.scan > 0) { let d = ""; for (let y = 0; y < 1080; y += 4) d += `M0,${y}h1920v1.6h-1920z`; O.scan = el("path", { d, fill: "#000", opacity: f3(gl.scan) }, svg); }
      if (gl) {
        O.bands = Array.from({ length: 4 }, () => el("rect", { x: 0, width: 1920, fill: "#7fe9ff", opacity: 0, style: "mix-blend-mode:screen" }, svg));
        O.blocks = Array.from({ length: 12 }, () => el("rect", { opacity: 0 }, svg));
        O.white = el("rect", { x: 0, y: 0, width: 1920, height: 1080, fill: "#f4fbff", opacity: 0 }, svg);
        O.dim = el("rect", { x: 0, y: 0, width: 1920, height: 1080, fill: "#000", opacity: 0 }, svg);
      }
      if (G && G.kind === "prologue" && ((G.dust ?? 18) > 0 || G.ash > 0)) {
        const r = rng(hash("sp01Dash" + S.shot.id)), n = (G.dust ?? 18) + (G.ash || 0);
        O.motes = Array.from({ length: n }, (_, i) => { const ash = i >= (G.dust ?? 18); return { ash, x0: r() * 1920, y0: r() * 1120, sp: ash ? 30 + r() * 50 : 6 + r() * 12, sw: 8 + r() * 26, ph: r() * 6.28, r: ash ? 1.6 + r() * 2.6 : 1 + r() * 1.8, e: el("circle", { r: 1, fill: ash ? "#cdd2d6" : "#e8edf0", opacity: f3(ash ? 0.35 + r() * 0.35 : 0.12 + r() * 0.22) }, svg) }; });
      }
      if (gl && gl.lost != null) {
        const sf = el("filter", { id: id + "sn", x: 0, y: 0, width: "100%", height: "100%" }, defs);
        O.sturb = el("feTurbulence", { type: "fractalNoise", baseFrequency: "0.9 0.35", numOctaves: 2, seed: 1, result: "n" }, sf);
        el("feColorMatrix", { in: "n", type: "matrix", values: "0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0 1", result: "a" }, sf);
        el("feColorMatrix", { in: "n", type: "saturate", values: "0", result: "g" }, sf);
        el("feComponentTransfer", { in: "g" }, sf).append(el("feFuncR", { type: "linear", slope: 2.6, intercept: -0.8 }), el("feFuncG", { type: "linear", slope: 2.6, intercept: -0.8 }), el("feFuncB", { type: "linear", slope: 2.7, intercept: -0.75 }));
        O.snow = el("rect", { x: 0, y: 0, width: 1920, height: 1080, filter: `url(#${id}sn)`, opacity: 0 }, svg);
        O.barT = el("rect", { x: 0, y: 0, width: 1920, height: 0, fill: "#000" }, svg); O.barB = el("rect", { x: 0, y: 1080, width: 1920, height: 0, fill: "#000" }, svg);
        O.black = el("rect", { x: 0, y: 0, width: 1920, height: 1080, fill: "#000", opacity: 0 }, svg);
        const lf = el("filter", { id: id + "lg", x: "-20%", y: "-800%", width: "140%", height: "1700%" }, defs); el("feGaussianBlur", { stdDeviation: 7 }, lf);
        O.lineG = el("rect", { x: 0, y: 534, width: 1920, height: 12, fill: SHD.glow, opacity: 0, filter: `url(#${id}lg)` }, svg);
        O.line = el("rect", { x: 0, y: 538, width: 1920, height: 4, fill: "#ffffff", opacity: 0 }, svg);
      }
      if (C.fade || (G && G.kind === "grey" && G.blink)) O.fade = el("rect", { x: 0, y: 0, width: 1920, height: 1080, fill: "#000", opacity: 0 }, svg);
    }
    // ---------------------------------------------------------------- per frame
    function applyD(S, C, t) {
      const O = S._Dd; if (!O) return;
      const gl = C.gl, G = C.grade, f = Math.floor(t * 30 + 1e-6), rr = rng(hash(O.id + ":" + f));
      let K = 0, burst = null;
      if (gl) {
        for (const b of O.D.bursts) if (t >= b.a && t < b.a + b.d) { const k = b.k * (0.55 + 0.45 * rr()); if (k > K) { K = k; burst = b; } }
        K = Math.min(1.3, K * (gl.amount ?? 1) + (gl.base || 0) * (0.5 + 0.5 * rr()));
      }
      const L = gl && O.D.lost, la = L ? t - L.at : -1;
      const coll = L && la >= 0.28 ? (la < 0.46 ? 1 - EASE.in(segD(la, 0.28, 0.46)) * 0.994 : 0.006) : 1; // picture height left (1 = whole)
      const gone = L && la >= 0.46;
      if (gl) {
        // the tear + split filter on the host
        const tear = coll < 1 ? 0 : K, split = coll < 1 ? 0 : (gl.split || 0) * (1 + 3 * K);
        if (tear > 0.015 || split > 0.4) {
          const N = 20, m = Math.round(clamp(tear, 0, 1.3) * 6) + (tear > 0.015 ? 1 : 0), vals = Array(N).fill(0.5);
          for (let i = 0; i < m; i++) { const j = 4 + Math.floor(rr() * (N - 8)); vals[j] = 0.5 + (rr() < 0.5 ? -1 : 1) * (0.18 + 0.32 * rr()); }
          O.fr.setAttribute("tableValues", vals.map((v) => v.toFixed(3)).join(" "));
          O.turb.setAttribute("seed", String(burst ? 1 + (f % 997) : 1 + (Math.floor(f / 5) % 997)));
          O.turb.setAttribute("baseFrequency", `0 ${(burst ? burst.f : 0.008).toFixed(4)}`);
          O.disp.setAttribute("scale", f1(tear * (gl.tearPx ?? 100)));
          O.offR.setAttribute("dx", f2(split)); O.offB.setAttribute("dx", f2(-split * 0.6)); O.offR.setAttribute("dy", f2(K > 0.6 ? (rr() - 0.5) * 3 : 0));
          O.host.style.filter = `${O.host0 ? O.host0 + " " : ""}url(#${O.id}tear)`;
        } else O.host.style.filter = O.host0;
        // grain, scanlines, colour tear bands, blocks, flicker
        if (O.grain) { O.gturb.setAttribute("seed", String(1 + (f % 991))); O.grain.setAttribute("opacity", f3(gone ? 0 : la >= 0 && la < 0.3 ? 0.9 : (gl.noise || 0) * (0.18 + 0.3 * K))); }
        if (O.scan) O.scan.setAttribute("opacity", f3(gone || coll < 1 ? 0 : gl.scan));
        O.bands.forEach((b, i) => { const on = K > 0.3 && coll >= 1 && rr() < 0.75 * (gl.color ?? 1); b.setAttribute("opacity", on ? f3((0.12 + 0.3 * rr()) * Math.min(1, K)) : 0); if (on) { b.setAttribute("y", f1(rr() * 1080)); b.setAttribute("height", f1(2 + rr() * 16)); b.setAttribute("fill", ["#7fe9ff", "#ff5ad1", "#9fe6ff", "#ffffff"][i % 4]); } });
        const nb = coll < 1 ? 0 : Math.round(K * (gl.blocks ?? 1) * 8);
        O.blocks.forEach((b, i) => { if (i >= nb) { b.setAttribute("opacity", 0); return; } const w = 30 + rr() * 360, h = 4 + rr() * 24; b.setAttribute("x", f1(rr() * (1920 - w))); b.setAttribute("y", f1(rr() * 1080)); b.setAttribute("width", f1(w)); b.setAttribute("height", f1(h)); b.setAttribute("fill", ["#9fe6ff", "#ff4fd8", "#ffffff", "#0b0f12", "#7fd3ff", "#d8f6ff"][Math.floor(rr() * 6)]); b.setAttribute("opacity", f3(0.35 + 0.5 * rr())); });
        const fl = gl.flicker || 0;
        O.white.setAttribute("opacity", f3(gone ? 0 : burst && f === Math.floor(burst.a * 30 + 1e-6) && K > 0.6 && rr() < 0.6 * fl + 0.2 ? 0.25 + 0.35 * rr() : la >= 0.28 && la < 0.46 ? 0.35 : 0));
        O.dim.setAttribute("opacity", f3(gone ? 0 : rr() < fl * 0.18 ? 0.1 + 0.3 * rr() : 0));
        // signal lost: static burst → collapse to a line → the line to a dot → black
        if (O.black) {
          const band = 540 * coll;
          O.barT.setAttribute("height", f1(coll < 1 ? 540 - band : 0)); O.barB.setAttribute("y", f1(540 + band)); O.barB.setAttribute("height", f1(coll < 1 ? 540 - band + 2 : 0));
          const w = la < 0.46 ? 1920 : 1920 * Math.pow(1 - EASE.in(segD(la, 0.46, 0.7)), 1.6) + 6, lo = la < 0.36 ? 0 : la < 0.7 ? 1 : 1 - segD(la, 0.7, 0.9);
          for (const e of [O.line, O.lineG]) { e.setAttribute("x", f1(960 - w / 2)); e.setAttribute("width", f1(w)); e.setAttribute("opacity", f3(lo)); }
          O.black.setAttribute("opacity", gone ? 1 : 0);
          const sn = la >= 0 && la < 0.3 ? (la < 0.04 ? 0.5 : 0.62 + 0.25 * rr()) : 0; O.snow.setAttribute("opacity", f3(sn)); if (sn > 0) O.sturb.setAttribute("seed", String(1 + (f % 997)));
          if (coll < 1 && S.cam && S.cam.style && S.cam.style.transform) S.cam.style.transform = `translate(0px, ${f2(540 * (1 - coll))}px) scale(1, ${coll.toFixed(4)}) ${S.cam.style.transform}`;
        }
      }
      if (O.motes) for (const m of O.motes) { const y = m.ash ? (m.y0 + m.sp * t) % 1120 - 20 : (((m.y0 - m.sp * t) % 1120) + 1120) % 1120 - 20, x = m.x0 + m.sw * Math.sin(t * (m.ash ? 0.9 : 0.4) + m.ph); m.e.setAttribute("cx", f1(x)); m.e.setAttribute("cy", f1(y)); m.e.setAttribute("r", f1(m.r)); }
      if (G && G.kind === "grey") {
        const a = G.at ?? 0, d = G.dur ?? 0, k = d > 0 ? smooth(segD(t, a, a + d)) : t >= a ? 1 : 0;
        try { S.cam.style.filter = k > 0.001 ? `${O.cam0 ? O.cam0 + " " : ""}grayscale(${f3(k)}) contrast(${f3(1 - 0.1 * k)}) brightness(${f3(1 - 0.03 * k)})` : O.cam0; } catch (e) { /* */ }
        O.greyLift.style.opacity = f3(k); O.edge.style.opacity = f3(k);
        if (O.grain) { O.gturb.setAttribute("seed", String(1 + (f % 991))); O.grain.setAttribute("opacity", f3(k * 0.14 * G.noise)); }
      }
      if (O.fade) {
        let v = C.fade ? clamp(keyAt(C.fade, t, 0), 0, 1) : 0;
        if (G && G.kind === "grey" && G.blink) { const b = typeof G.blink === "number" ? G.blink : G.at ?? 0; if (t >= b && t < b + 0.1) v = Math.max(v, 0.85); else if (t >= b + 0.1 && t < b + 0.2) v = Math.max(v, 0.3); }
        O.fade.setAttribute("opacity", f3(v));
      }
    }
    function render(S, t, gt) {
      const st = S.shot.stage;
      if (!S._Dm) { S._Dm = true; S._Dc = conf(st); try { mountD(S, S._Dc); } catch (e) { S._Dd = null; } if (S._Dc.gl && !S._Dd) S._Dsch = schedule(S, S._Dc.gl); }
      const C = S._Dc, D = (S._Dd && S._Dd.D) || S._Dsch;
      const tt = C.gl && D ? heldT(D, t) : t;
      S._Din = true;
      try { renderShot(S, tt, gt == null ? gt : gt - (t - tt)); } finally { S._Din = false; }
      try { applyD(S, C, t); } catch (e) { /* validator DOM */ }
    }

    // ---------------------------------------------------------------- GP-Altron: the white ring on a screen (app "altron")
    // { app: "altron", at? (power on: a white flash, the ring opens), field?: "white" | "dark", text?: "WELCOME. YOU ARE ON TIME." |
    //   [[t, "text"], …] ("\n" = a line break), textAt?, cps? (22 letters / s), talk?: [[t0, t1], …] (the ring pulses with the voice),
    //   spin? (deg / s, 16), size? (1), crack?: t | { at, x?, y? (0..1 of the screen) } (a fist: cracks, white flash, flicker, dark),
    //   phases?: [[t, "off" | "on" | "glitch" | "dead"], …] }
    const APPS = OBJ.__tabApps || (Object.defineProperty(OBJ, "__tabApps", { value: {}, enumerable: false }), OBJ.__tabApps);
    const talkEnv = (o, t) => {
      let e = 0;
      for (const [a, b] of o.talk || []) if (t >= a && t < b) { const syl = rng(hash("alt" + Math.floor(t * 9)))(); e = Math.max(e, Math.min(1, (b - t) / 0.08, (t - a) / 0.08) * (0.45 + 0.55 * Math.abs(Math.sin(t * 19.5 + syl * 2)) * (0.55 + 0.45 * syl))); }
      return e;
    };
    const crackOf = (o) => (o.crack == null ? null : typeof o.crack === "number" ? { at: o.crack } : o.crack);
    function altState(o, t) {
      const at = o.power ?? o.at ?? 0, ck = crackOf(o);
      let ph = t < at ? "off" : "on";
      for (const [pt, p] of o.phases || []) if (t >= pt) ph = p;
      if (ck && t >= ck.at) ph = t < ck.at + 0.55 ? "crack" : "dead";
      const env = ph === "on" || ph === "glitch" ? talkEnv(o, t) : 0;
      return { ph, env, on: ph === "on" || ph === "glitch" || ph === "crack", k: smooth(segD(t, at, at + 0.5)), ck };
    }
    function splitText(s, max = 22) { s = String(s || ""); if (s.includes("\n")) return s.split("\n").slice(0, 3); if (s.length <= max) return [s]; const mid = s.length / 2; let best = -1; for (let i = 0; i < s.length; i++) if (s[i] === " " && (best < 0 || Math.abs(i - mid) < Math.abs(best - mid))) best = i; const dot = s.indexOf(". "); if (dot > 4 && dot < s.length - 5 && Math.abs(dot + 1 - mid) < s.length * 0.3) best = dot + 1; return best < 0 ? [s] : [s.slice(0, best).trim(), s.slice(best + 1).trim()]; }
    APPS.altron = {
      make(G, W, H, o, id) {
        const E = { W, H, id: sid(id) + "al" }, dark = o.field === "dark", hasText = o.text != null;
        const defs = el("defs", {}, G);
        const rg = el("radialGradient", { id: E.id + "bg", cx: "50%", cy: hasText ? "40%" : "50%", r: "75%" }, defs);
        (dark ? [[0, "#16222c"], [0.55, "#0b1218"], [1, "#05080b"]] : [[0, "#e6edf1"], [0.5, "#cdd7de"], [1, "#94a4b0"]]).forEach(([of, c]) => el("stop", { offset: of, "stop-color": c }, rg));
        const bl = el("filter", { id: E.id + "bl", x: "-60%", y: "-60%", width: "220%", height: "220%" }, defs);
        E.blur = el("feGaussianBlur", { stdDeviation: 10 }, bl);
        el("rect", { x: 0, y: 0, width: W, height: H, fill: `url(#${E.id}bg)` }, G);
        const big = !!o.big; E.big = big; E.cx = W / 2; E.cy = hasText ? H * (big ? 0.33 : 0.4) : H * 0.5; E.R = Math.min(W, H) * (hasText ? (big ? 0.17 : 0.22) : 0.27) * (o.size ?? 1);
        E.all = el("g", {}, G);
        const R = E.R;
        E.blur.setAttribute("stdDeviation", f1(R * 0.16));
        E.halo = el("circle", { cx: E.cx, cy: E.cy, r: R, fill: "none", stroke: dark ? "#d8f4ff" : "#c9f0ff", "stroke-width": f1(R * 0.34), filter: `url(#${E.id}bl)`, opacity: 0.7 }, E.all);
        E.core = el("circle", { cx: E.cx, cy: E.cy, r: f1(R * 0.82), fill: "#ffffff", opacity: dark ? 0.04 : 0.35 }, E.all);
        E.rip = [0, 1, 2].map(() => el("circle", { cx: E.cx, cy: E.cy, r: R, fill: "none", stroke: dark ? "#ffffff" : "#8fd9f5", "stroke-width": f1(Math.max(1.5, R * 0.03)), opacity: 0 }, E.all));
        E.ticks = el("circle", { cx: E.cx, cy: E.cy, r: f1(R * 1.34), fill: "none", stroke: dark ? "#6f8c9c" : "#93b3c3", "stroke-width": f1(Math.max(1.2, R * 0.035)), "stroke-dasharray": `${f1(R * 0.02)} ${f1(R * 0.12)}`, opacity: 0.8 }, E.all);
        E.arcs = el("circle", { cx: E.cx, cy: E.cy, r: f1(R * 1.17), fill: "none", stroke: dark ? "#cfefff" : "#a9dcef", "stroke-width": f1(Math.max(1.5, R * 0.05)), "stroke-linecap": "round", "stroke-dasharray": `${f1(R * 1.3)} ${f1(R * 1.15)} ${f1(R * 0.5)} ${f1(R * 2.4)}`, opacity: 0.85 }, E.all);
        E.edgeO = el("circle", { cx: E.cx, cy: E.cy, r: f1(R * 1.09), fill: "none", stroke: dark ? "#2f9fd6" : SHD.seam, "stroke-width": f1(Math.max(1, R * 0.022)), opacity: 0.9 }, E.all);
        E.edgeI = el("circle", { cx: E.cx, cy: E.cy, r: f1(R * 0.91), fill: "none", stroke: dark ? "#2f9fd6" : SHD.seam, "stroke-width": f1(Math.max(1, R * 0.022)), opacity: 0.9 }, E.all);
        const C2 = 2 * Math.PI * R;
        E.splitR = el("circle", { cx: E.cx, cy: E.cy, r: R, fill: "none", stroke: "#ff4a6a", "stroke-width": f1(R * 0.15), opacity: 0 }, E.all);
        E.splitB = el("circle", { cx: E.cx, cy: E.cy, r: R, fill: "none", stroke: "#4ae6ff", "stroke-width": f1(R * 0.15), opacity: 0 }, E.all);
        E.ring = el("circle", { cx: E.cx, cy: E.cy, r: R, fill: "none", stroke: "#ffffff", "stroke-width": f1(R * 0.15), "stroke-dasharray": `${f1(C2 * 0.47)} ${f1(C2 * 0.03)}`, transform: `rotate(0 ${f1(E.cx)} ${f1(E.cy)})` }, E.all);
        E.dot = el("circle", { r: f1(R * 0.07), fill: "#ffffff", opacity: 0.95 }, E.all);
        E.dotG = el("circle", { r: f1(R * 0.16), fill: dark ? "#ffffff" : SHD.glow, opacity: 0.5, filter: `url(#${E.id}bl)` }, E.all);
        // the words under the ring (typed in, a blinking block cursor)
        E.lines = []; E.textY = E.cy + R * (big ? 1.62 : 1.72);
        const fsz = H * (W / H > 1.3 ? (big ? 0.13 : 0.09) : big ? 0.075 : 0.06) * (o.textSize ?? 1);
        E.fs = fsz;
        for (let i = 0; i < 3; i++) E.lines.push(el("text", { x: 0, y: 0, "font-family": MONOD, "font-weight": 700, "font-size": f1(fsz), fill: dark ? "#eef6fb" : "#1b2731", "letter-spacing": "0.04em" }, E.all));
        E.cur = el("rect", { width: f1(fsz * 0.55), height: f1(fsz * 0.9), fill: dark ? "#eef6fb" : "#1b2731", opacity: 0 }, E.all);
        // glitch bars, the crack, the dark glass, the white flash
        E.gbars = Array.from({ length: 5 }, (_, i) => el("rect", { x: 0, width: W, fill: ["#ffffff", "#7fe9ff", "#0b0f12", "#ff5ad1", "#dfe8ee"][i], opacity: 0 }, G));
        E.dark = el("rect", { x: 0, y: 0, width: W, height: H, fill: "#06090c", opacity: 1 }, G);
        E.glint = el("path", { d: `M${f1(W * 0.62)},0 L${f1(W * 0.78)},0 L${f1(W * 0.42)},${f1(H)} L${f1(W * 0.26)},${f1(H)} Z`, fill: "#ffffff", opacity: 0.05 }, G);
        const ck = crackOf(o);
        if (ck) {
          const cx = W * (ck.x ?? 0.46), cy = H * (ck.y ?? 0.42), r = rng(hash("altcrack" + id)), D2 = Math.max(W, H);
          let d = "";
          for (let k = 0; k < 11; k++) { let a = (k / 11) * 6.283 + r() * 0.4, x = cx, y = cy; d += `M${f1(x)},${f1(y)} `; const n = 3 + Math.floor(r() * 3); for (let j = 0; j < n; j++) { const L = (0.06 + r() * 0.16) * D2; a += (r() - 0.5) * 0.6; x += Math.cos(a) * L; y += Math.sin(a) * L; d += `L${f1(x)},${f1(y)} `; if (r() < 0.35) { const a2 = a + (r() < 0.5 ? -1 : 1) * (0.5 + r() * 0.6), L2 = L * (0.3 + r() * 0.4); d += `M${f1(x)},${f1(y)} L${f1(x + Math.cos(a2) * L2)},${f1(y + Math.sin(a2) * L2)} M${f1(x)},${f1(y)} `; } } }
          for (const rad of [0.05, 0.1, 0.17]) { const rr2 = rad * D2; let a0 = r() * 6.283; for (let q = 0; q < 5; q++) { const a1 = a0 + 0.45 + r() * 0.5; d += `M${f1(cx + Math.cos(a0) * rr2)},${f1(cy + Math.sin(a0) * rr2)} L${f1(cx + Math.cos(a1) * rr2 * (0.9 + r() * 0.2))},${f1(cy + Math.sin(a1) * rr2 * (0.9 + r() * 0.2))} `; a0 = a1 + 0.3 + r() * 0.5; } }
          E.crackU = el("path", { d, fill: "none", stroke: "#1a2229", "stroke-width": f1(Math.max(2, W * 0.008)), "stroke-linecap": "round", "stroke-linejoin": "round", opacity: 0 }, G);
          E.crack = el("path", { d, fill: "none", stroke: "#f2f8fb", "stroke-width": f1(Math.max(1, W * 0.0035)), "stroke-linecap": "round", "stroke-linejoin": "round", opacity: 0, "stroke-dasharray": "4000", "stroke-dashoffset": "4000" }, G);
          E.crackU.setAttribute("stroke-dasharray", "4000"); E.crackU.setAttribute("stroke-dashoffset", "4000");
          E.hole = el("circle", { cx: f1(cx), cy: f1(cy), r: f1(D2 * 0.03), fill: "#0b0f12", stroke: "#e6eef2", "stroke-width": f1(Math.max(1, W * 0.004)), opacity: 0 }, G);
          E.stuck = el("rect", { x: 0, y: f1(H * (0.25 + r() * 0.5)), width: W, height: f1(Math.max(1.5, H * 0.008)), fill: "#56e0ff", opacity: 0 }, G);
        }
        E.flash = el("rect", { x: 0, y: 0, width: W, height: H, fill: "#ffffff", opacity: 0 }, G);
        return E;
      },
      draw(E, o, t, on) {
        const s = altState(o, t), R0 = E.R, dark = o.field === "dark";
        const at = o.power ?? o.at ?? 0, ck = s.ck;
        const live = s.ph === "on" || s.ph === "glitch" || (s.ph === "crack" && t < ck.at + 0.06);
        // power on: flash white, the ring grows open
        const pop = EASE.out(segD(t, at + 0.08, at + 0.6)), env = s.env, breathe = 0.5 + 0.5 * Math.sin(t * 2.0);
        const R = R0 * (0.72 + 0.28 * pop) * (1 + 0.04 * env);
        let flick = 1;
        if (s.ph === "crack") { const u = t - ck.at, pat = [1, 0.25, 1, 0.1, 0.8, 0.05, 0.5, 0, 0.35, 0, 0.15, 0, 0, 0, 0, 0, 0]; flick = pat[Math.min(pat.length - 1, Math.floor(u * 30))]; }
        if (s.ph === "glitch") flick = rng(hash(E.id + Math.floor(t * 30)))() < 0.3 ? 0.35 : 1;
        E.all.setAttribute("opacity", f3(s.on ? pop * flick : 0));
        const sp = (o.spin ?? 16) * t;
        E.ring.setAttribute("r", f1(R)); E.ring.setAttribute("stroke-width", f1(R0 * 0.15 * (1 + 0.3 * env))); E.ring.setAttribute("transform", `rotate(${f1(sp)} ${f1(E.cx)} ${f1(E.cy)})`);
        E.halo.setAttribute("r", f1(R)); E.halo.setAttribute("opacity", f3(clamp(0.45 + 0.12 * breathe + 0.5 * env, 0, 1)));
        E.arcs.setAttribute("transform", `rotate(${f1(-sp * 0.7)} ${f1(E.cx)} ${f1(E.cy)})`); E.ticks.setAttribute("transform", `rotate(${f1(sp * 0.35)} ${f1(E.cx)} ${f1(E.cy)})`);
        E.edgeO.setAttribute("r", f1(R * 1.09)); E.edgeI.setAttribute("r", f1(R * 0.91));
        const da = (sp * 3.2 + 90) * D2R, dX = f1(E.cx + Math.cos(da) * R), dY = f1(E.cy + Math.sin(da) * R); for (const e of [E.dot, E.dotG]) { e.setAttribute("cx", dX); e.setAttribute("cy", dY); }
        E.rip.forEach((c, i) => { const u = ((t * 1.25 + i / 3) % 1); c.setAttribute("r", f1(R * (1.05 + 0.85 * u))); c.setAttribute("opacity", f3(env > 0.02 ? (1 - u) * 0.75 * Math.min(1, env * 1.6) : 0)); });
        const gs = s.ph === "glitch" ? (rng(hash(E.id + "g" + Math.floor(t * 30)))() - 0.5) * R0 * 0.25 : 0;
        for (const [e, sg] of [[E.splitR, 1], [E.splitB, -1]]) { e.setAttribute("r", f1(R)); e.setAttribute("cx", f1(E.cx + sg * (gs + (s.ph === "glitch" ? R0 * 0.05 : 0)))); e.setAttribute("opacity", s.ph === "glitch" ? 0.55 : 0); }
        // the words: [[t, text]] or one text from textAt
        const tl = Array.isArray(o.text) ? o.text.filter((q) => t >= q[0]).pop() : o.text != null && t >= (o.textAt ?? at + 0.9) ? [o.textAt ?? at + 0.9, o.text] : null;
        const shown = tl && live || (tl && s.ph === "crack") ? tl : null;
        const ls = shown ? splitText(shown[1], E.big ? 14 : 22) : [], n = shown ? Math.max(0, Math.floor((t - shown[0]) * (o.cps ?? 22))) : 0;
        const mx = Math.max(1, ...ls.map((x) => x.length)), fs = Math.min(E.fs, (E.W * 0.9) / (mx * 0.6)), lh = fs * 1.3, y0 = Math.min(E.textY, E.H - lh * ls.length - fs * 0.2) + fs * 0.35;
        let left = n, curX = 0, curY = 0, curOn = false;
        E.lines.forEach((e, i) => {
          const s1 = ls[i] || "", k = Math.max(0, Math.min(s1.length, left)); left -= s1.length;
          e.textContent = s1.slice(0, k); e.setAttribute("font-size", f1(fs));
          const x0 = E.W / 2 - (s1.length * 0.6 * fs) / 2; e.setAttribute("x", f1(x0)); e.setAttribute("y", f1(y0 + i * lh));
          if (s1 && k < s1.length && !curOn) { curOn = true; curX = x0 + k * 0.6 * fs; curY = y0 + i * lh; }
          if (s1 && i === ls.length - 1 && k >= s1.length && !curOn) { curOn = true; curX = x0 + k * 0.6 * fs + fs * 0.1; curY = y0 + i * lh; }
        });
        E.cur.setAttribute("x", f1(curX)); E.cur.setAttribute("y", f1(curY - fs * 0.78)); E.cur.setAttribute("width", f1(fs * 0.55)); E.cur.setAttribute("height", f1(fs * 0.9));
        E.cur.setAttribute("opacity", curOn && live && (n < mx * ls.length + 1 ? 1 : (t * 1.6) % 1 < 0.55 ? 1 : 0) ? 1 : 0);
        // glitch bars
        E.gbars.forEach((b, i) => { const r = rng(hash(E.id + "b" + i + Math.floor(t * 30))); const v = s.ph === "glitch" && r() < 0.6 || (s.ph === "crack" && t - ck.at < 0.3 && r() < 0.7); b.setAttribute("opacity", v ? f3(0.25 + 0.5 * r()) : 0); if (v) { b.setAttribute("y", f1(r() * E.H)); b.setAttribute("height", f1(2 + r() * E.H * 0.06)); } });
        // dark glass (off / dead), the crack, the flash
        E.dark.setAttribute("opacity", f3(s.ph === "off" ? 1 : s.ph === "dead" ? 0.97 : s.ph === "crack" ? 1 - flick * 0.8 : 1 - smooth(segD(t, at, at + 0.06))));
        E.glint.setAttribute("opacity", s.ph === "off" || s.ph === "dead" ? 0.06 : 0.02);
        if (E.crack) {
          const u = ck && t >= ck.at ? segD(t, ck.at, ck.at + 0.07) : 0, off = f1(4000 * (1 - u));
          E.crack.setAttribute("stroke-dashoffset", off); E.crackU.setAttribute("stroke-dashoffset", off);
          E.crack.setAttribute("opacity", u > 0 ? (s.ph === "dead" ? 0.55 : 0.95) : 0); E.crackU.setAttribute("opacity", u > 0 && !dark ? (s.ph === "dead" ? 0.15 : 0.7) : 0);
          E.hole.setAttribute("opacity", u > 0 ? 0.9 : 0); E.stuck.setAttribute("opacity", s.ph === "dead" ? 0.35 + 0.15 * Math.sin(t * 7) : 0);
        }
        const fon = t >= at && t < at + 0.32 ? (1 - segD(t, at + 0.06, at + 0.32)) * 0.9 : 0, fck = ck && t >= ck.at && t < ck.at + 0.12 ? 0.85 * (1 - segD(t, ck.at, ck.at + 0.12)) : 0;
        E.flash.setAttribute("opacity", f3(Math.max(fon, fck)));
        E.state = s;
      },
      // the light the screen throws (0..1) — the screen's halo, a kiosk's spill
      light(o, t) { const s = altState(o, t); if (s.ph === "off" || s.ph === "dead") return 0; if (s.ph === "crack") return t - s.ck.at < 0.3 ? 0.5 : 0; return s.k * (0.55 + 0.45 * s.env) * (o.field === "dark" ? 0.6 : 1); },
    };
    // screen { app: "altron" }: the halo round the screen pulses with the voice and dies with the screen (other screens untouched)
    if (OBJ.screen && !OBJ.screen.__d) {
      const sd0 = OBJ.screen.draw;
      OBJ.screen.draw = (E, o, t, on, S) => { sd0(E, o, t, on, S); if (o.app === "altron" && E && E.glow && o.glow !== false) E.glow.setAttribute("opacity", on ? f3(0.06 + 0.22 * APPS.altron.light(o, t)) : 0); };
      Object.defineProperty(OBJ.screen, "__d", { value: true, enumerable: false });
    }

    // ---------------------------------------------------------------- altron_kiosk: a white machine with GP-Altron's screen
    // { type: "altron_kiosk", kind: "pay" (car-park pay station, x, y = its foot) | "atm" (cash machine in a wall, x, y = the floor below it)
    //   | "post" (bus-stop info screen on a pole) | "doorbell" (a video doorbell, x, y = its centre), s?, face?, sign? (pay: the blue P),
    //   eye?: [[t0, t1]] (the lens glows: it is watching), shake?, + the app's fields (at, field, text, talk, spin, crack, phases) }
    const KIOSK = {
      pay: { scr: [-12.5, -84, 25, 17.5], h: 96 }, atm: { scr: [-11, -106, 22, 14.5], h: 120 }, post: { scr: [-9.5, -122, 19, 32], h: 128 }, doorbell: { scr: null, h: 8 },
    };
    const adoptD = (E, o, S) => { if (E._ad || !S) return; E._ad = true; if (o.layer === "back" || o.front) return; const ob = S.objs.find((x) => x.E === E); if (ob) ob.sortable = true; };
    OBJ.altron_kiosk = {
      make(g, o, id) {
        const S = o._stage, kind = KIOSK[o.kind] ? o.kind : "pay", K = KIOSK[kind], E = { kind, id: sid(id) + "ki" };
        E.G = el("g", {}, g); E.B = el("g", {}, E.G);
        const B = E.B, wf = SHD.fill, ink = { stroke: INKD, "stroke-width": 1.1, "stroke-linejoin": "round" };
        const defs = el("defs", {}, E.G), bl = el("filter", { id: E.id + "b", x: "-80%", y: "-80%", width: "260%", height: "260%" }, defs); el("feGaussianBlur", { stdDeviation: 2.2 }, bl);
        E.spill = el("ellipse", { cx: 0, cy: 0, rx: 46, ry: 9, fill: "#e8f8ff", opacity: 0, filter: `url(#${E.id}b)` }, B);
        if (kind === "pay") {
          el("path", { d: "M-18,0 L18,0 L19.5,-4 L-19.5,-4 Z", fill: "#3a4148", ...ink }, B); // plinth
          el("path", { d: "M17,-4 L21,-6 L21,-91 L17,-90 Z", fill: "#c7d1d8", ...ink }, B); // side face
          el("path", { d: "M-17,-4 L17,-4 L17,-90 Q17,-93 14,-93 L-14,-93 Q-17,-93 -17,-90 Z", fill: wf, ...ink }, B);
          el("path", { d: "M-19,-90 L19,-90 L22,-93 L22,-97 L-16,-97 L-19,-94 Z", fill: "#dfe6eb", ...ink }, B); // cap
          el("rect", { x: -14.5, y: -86, width: 29, height: 21.5, rx: 2, fill: "#2b3238", ...ink }, B); // screen bezel
          el("rect", { x: -9, y: -61, width: 18, height: 1.6, rx: 0.8, fill: "#1b2025" }, B); // card slot
          for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) el("rect", { x: -9 + j * 4.2, y: -56 + i * 3.6, width: 3.2, height: 2.6, rx: 0.5, fill: "#cfd8de", stroke: "#6b7780", "stroke-width": 0.4 }, B);
          for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) el("circle", { cx: 6 + j * 1.6, cy: -55 + i * 1.6, r: 0.45, fill: "#5d6870" }, B); // speaker
          el("rect", { x: -10, y: -36, width: 20, height: 4, rx: 1.4, fill: "#1b2025", ...ink }, B); // ticket slot
          el("rect", { x: -6, y: -24, width: 12, height: 7, rx: 1.2, fill: "#d6dee4", ...ink }, B); // coin cup
          el("path", { d: "M-17,-64 L17,-64", stroke: SHD.seam, "stroke-width": 0.8, opacity: 0.8 }, B);
          if (o.sign !== false) { el("path", { d: "M0,-97 L0,-104", stroke: "#3a4148", "stroke-width": 1.4 }, B); el("rect", { x: -5.5, y: -115, width: 11, height: 11, rx: 1.4, fill: "#1f5fae", ...ink }, B); const tx = el("text", { x: 0, y: -106.3, "text-anchor": "middle", "font-family": "Inter, Arial, sans-serif", "font-weight": 800, "font-size": 8.6, fill: "#ffffff" }, B); tx.textContent = "P"; }
          E.lens = [0, -88.3];
        } else if (kind === "atm") {
          el("rect", { x: -22, y: -126, width: 44, height: 70, rx: 1.5, fill: "#aab4bb", ...ink }, B); // steel fascia in the wall
          el("rect", { x: -19, y: -123, width: 38, height: 64, rx: 1, fill: "#c3ccd2", stroke: "#6b7780", "stroke-width": 0.6 }, B);
          el("path", { d: "M-15,-111 L15,-111 L17,-115 L-17,-115 Z", fill: "#8d979e", ...ink }, B); // hood
          el("rect", { x: -13, y: -108, width: 26, height: 18.5, rx: 1.5, fill: "#2b3238", ...ink }, B);
          for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) el("rect", { x: -9 + j * 4.2, y: -86 + i * 3.4, width: 3.2, height: 2.5, rx: 0.5, fill: "#e6ebee", stroke: "#6b7780", "stroke-width": 0.4 }, B);
          el("rect", { x: 7, y: -84, width: 8, height: 2, rx: 0.8, fill: "#1b2025" }, B); el("rect", { x: 6, y: -80, width: 10, height: 6, rx: 1, fill: "#2b8a3e", opacity: 0.0 }, B);
          el("rect", { x: -12, y: -68, width: 24, height: 2.2, rx: 1, fill: "#1b2025" }, B); // cash slot
          E.lens = [0, -117.5];
        } else if (kind === "post") {
          el("rect", { x: -1.8, y: -84, width: 3.6, height: 84, fill: "#3a4148", ...ink }, B);
          el("rect", { x: -4, y: -1.5, width: 8, height: 1.5, fill: "#2a3036" }, B);
          el("rect", { x: -12, y: -126, width: 24, height: 44, rx: 2, fill: "#2f363c", ...ink }, B);
          el("rect", { x: -11, y: -125, width: 22, height: 2.2, fill: SHD.fill, opacity: 0.6 }, B);
          E.lens = [0, -124.2];
        } else { // doorbell
          el("rect", { x: -3.2, y: -6.5, width: 6.4, height: 13, rx: 2.8, fill: "#2b3238", ...ink }, B);
          el("circle", { cx: 0, cy: 2.6, r: 1.9, fill: "#1b2025", stroke: "#8fa0aa", "stroke-width": 0.5 }, B);
          E.lens = [0, -2.8];
          E.bellRing = el("circle", { cx: 0, cy: 2.6, r: 2.25, fill: "none", stroke: "#ffffff", "stroke-width": 0.9, opacity: 0 }, B);
          E.bellGlow = el("circle", { cx: 0, cy: 2.6, r: 3.4, fill: "none", stroke: SHD.glow, "stroke-width": 2.4, opacity: 0, filter: `url(#${E.id}b)` }, B);
        }
        // the lens (its eye): a dark pupil, a pale-blue ring light when it watches
        E.lensR = el("circle", { cx: E.lens[0], cy: E.lens[1], r: kind === "doorbell" ? 1.3 : 1.25, fill: "#0b0f12", stroke: "#56636c", "stroke-width": 0.4 }, B);
        E.lensG = el("circle", { cx: E.lens[0], cy: E.lens[1], r: kind === "doorbell" ? 1.9 : 1.8, fill: "none", stroke: SHD.glow, "stroke-width": 0.7, opacity: 0 }, B);
        if (K.scr) {
          const [sx, sy, sw, sh] = K.scr, W = 400, Hh = (W * sh) / sw, cid = E.id + "c";
          const sg = el("g", { transform: `translate(${sx},${sy}) scale(${(sw / W).toFixed(5)})` }, B), cp = el("clipPath", { id: cid }, el("defs", {}, sg)); el("rect", { x: 0, y: 0, width: W, height: Hh, rx: 6 }, cp);
          E.scrHalo = el("rect", { x: sx - 3, y: sy - 3, width: sw + 6, height: sh + 6, rx: 3, fill: "#f2fbff", opacity: 0, filter: `url(#${E.id}b)` }, B);
          B.insertBefore(E.scrHalo, sg);
          E.A = APPS.altron.make(el("g", { "clip-path": `url(#${cid})` }, sg), W, Hh, o.big === false ? o : { ...o, big: true }, E.id);
          el("rect", { x: sx, y: sy, width: sw, height: sh, rx: 0.8, fill: "none", stroke: "#11161a", "stroke-width": 0.8 }, B);
          E.scr = [sx, sy, sw, sh];
          // shards that drop when the fist goes in
          const ck = crackOf(o);
          if (ck) { const r = rng(hash("shard" + id)); E.shards = Array.from({ length: 7 }, () => ({ x: sx + sw * (0.25 + 0.5 * r()), y: sy + sh * (0.3 + 0.5 * r()), vx: (r() - 0.5) * 30, vy: -8 - r() * 14, rot: r() * 360, vr: (r() - 0.5) * 900, sz: 0.8 + r() * 1.6, e: el("path", { d: "M0,-1 L1.1,0.8 L-0.9,0.6 Z", fill: "#dff4ff", stroke: "#5d6a72", "stroke-width": 0.25, opacity: 0 }, B) })); }
        }
        return E;
      },
      draw(E, o, t, on, S) {
        if (S) adoptD(E, o, S);
        const x = o.x ?? 960, y = o.y ?? 900, s = o.s ?? o.scale ?? (S ? scaleAt(S.plate, y, x) : 1), f = o.face ?? 1;
        const ck = crackOf(o);
        let dx = 0; if (ck && t >= ck.at && t < ck.at + 0.3) dx = Math.sin((t - ck.at) * 70) * 1.2 * (1 - (t - ck.at) / 0.3) * (o.shake ?? 1);
        for (const [a, d, amp] of o.shakes || []) if (t >= a && t < a + d) dx += Math.sin((t - a) * 60) * (amp ?? 1) * (1 - (t - a) / d);
        E.G.setAttribute("transform", `translate(${f1(x)},${f1(y)}) scale(${f3(s * f)},${f3(s)}) translate(${f2(dx)},0)`);
        E.G.setAttribute("opacity", on ? 1 : 0);
        if (!on) return;
        o._z = o.z ?? y;
        const lt = E.A ? APPS.altron.light(o, t) : 0;
        if (E.A) APPS.altron.draw(E.A, o.big === false ? o : (E._o2 && E._o2.src === o ? E._o2.v : (E._o2 = { src: o, v: { ...o, big: true } }).v), t, on, S);
        const watch = o.eye ? (o.eye === true ? true : o.eye.some(([a, b]) => t >= a && t < b)) : lt > 0.05;
        E.lensG.setAttribute("opacity", watch ? f3(0.55 + 0.35 * Math.sin(t * 3.1)) : 0);
        if (E.scrHalo) E.scrHalo.setAttribute("opacity", f3(0.55 * lt));
        if (E.spill) { const sp = E.kind === "doorbell" ? 0 : lt; E.spill.setAttribute("opacity", f3(0.35 * sp)); E.spill.setAttribute("cy", E.kind === "atm" ? -40 : 0); }
        if (E.bellRing) { const st = altState(o, t), v = st.on ? 0.6 + 0.4 * st.env + 0.15 * Math.sin(t * 2) : 0; E.bellRing.setAttribute("opacity", f3(v)); E.bellGlow.setAttribute("opacity", f3(v * 0.8)); }
        if (E.shards) { const gy = E.kind === "pay" || E.kind === "post" ? -0.5 : 30; for (const q of E.shards) { const u = t - ck.at; if (u < 0) { q.e.setAttribute("opacity", 0); continue; } const yy = Math.min(gy, q.y + q.vy * u + 160 * u * u), xx = q.x + q.vx * Math.min(u, (gy - q.y) / 60 + 0.4), rot = q.rot + (yy < gy ? q.vr * u : q.vr * 0.4); q.e.setAttribute("transform", `translate(${f2(xx)},${f2(yy)}) rotate(${f1(rot)}) scale(${f2(q.sz)})`); q.e.setAttribute("opacity", 0.95); } }
      },
    };

    // ---------------------------------------------------------------- cams `archive`: the security archive playing back on a terminal
    // screen / tablet_ui { app: "cams", archive: { date?: "DAY 0", rate?: n | [[t, n], …] (the clock's speed: 1 = real time, 21600 =
    //   a day in 4 s, step keys), bar?: true (the playback timeline + playhead), from?, to? (s of footage the bar spans) }, title,
    //   clock: "20:52:00", feeds: [{ label, cam, scene | shot }] } — LIVE becomes ▶ PLAYBACK (▶▶ 64× while it races), the clock = date +
    //   the integrated time, on the top bar and on every tile.
    if (APPS.cams && !APPS.cams.__d) {
      const c0 = APPS.cams;
      const integ = (rate, t) => { if (rate == null) return t; if (typeof rate === "number") return t * rate; const K = [...rate].sort((a, b) => a[0] - b[0]); let s = 0, prev = 0, r = 1; for (const [kt, kr] of K) { if (kt >= t) break; s += (Math.max(0, kt) - prev) * r; prev = Math.max(0, kt); r = kr; } return s + (t - prev) * r; };
      const clk = (base, sec) => { const m = /^(\d+):(\d+)(?::(\d+))?$/.exec(base || "00:00:00") || [0, 0, 0, 0]; let v = (+m[1]) * 3600 + (+m[2]) * 60 + (+(m[3] || 0)) + Math.floor(sec); const d = Math.floor(v / 86400); v = ((v % 86400) + 86400) % 86400; const p = (q) => String(q).padStart(2, "0"); return { txt: `${p(Math.floor(v / 3600))}:${p(Math.floor(v / 60) % 60)}:${p(v % 60)}`, d }; };
      APPS.cams = {
        make(G, W, H, o, id) {
          const E = c0.make(G, W, H, o, id);
          if (o.archive && E && E.live) {
            const A = o.archive, fs = W / 1000;
            E.live.setAttribute("fill", "#ffb43a"); E._arLive = E.live.nextSibling || null;
            if (E._arLive) { E._arLive.setAttribute("fill", "#ffb43a"); E._arLive.setAttribute("x", f1(W - 330 * fs)); E.live.setAttribute("cx", f1(W - 344 * fs)); }
            if (A.bar !== false) { const by = H - 12 * fs; E._arBar = el("rect", { x: f1(20 * fs), y: f1(by), width: f1(W - 40 * fs), height: f1(4 * fs), rx: f1(2 * fs), fill: "#2a3640" }, G); E._arFill = el("rect", { x: f1(20 * fs), y: f1(by), width: 0, height: f1(4 * fs), rx: f1(2 * fs), fill: "#ffb43a" }, G); E._arHead = el("circle", { cx: f1(20 * fs), cy: f1(by + 2 * fs), r: f1(7 * fs), fill: "#ffd78a", stroke: "#0a0f13", "stroke-width": f1(2 * fs) }, G); E._arW = W - 40 * fs; E._arX = 20 * fs; }
          }
          return E;
        },
        draw(E, o, t, on, S) {
          c0.draw(E, o, t, on, S);
          if (!o.archive || !E || !E.live || !on) return;
          const A = o.archive, sec = integ(A.rate, t), C = clk(o.clock || "20:52:00", sec), rt = typeof A.rate === "number" ? A.rate : stepKD(A.rate, t, 1);
          const day = A.date != null ? String(A.date).replace(/(\d+)\s*$/, (m0, n) => String(+n + C.d)) : null;
          const text = `${day ? day + "  " : ""}${C.txt}`;
          if (E.clock) E.clock.textContent = text;
          for (const c of E.cells || []) if (c.L && c.L.ts) c.L.ts.textContent = text;
          if (E._arLive) E._arLive.textContent = rt > 1.5 ? `▶▶ ${rt >= 3600 ? Math.round(rt / 3600) + " H/S" : rt >= 120 ? Math.round(rt / 60) + " MIN/S" : "×" + Math.round(rt)}` : "▶ PLAYBACK";
          E.live.setAttribute("opacity", rt > 1.5 ? ((t * 4) % 1 < 0.5 ? 1 : 0.4) : 1);
          if (E._arBar) { const span = Math.max(1, (A.to ?? Math.max(60, sec + 30)) - (A.from ?? 0)), u = clamp((sec - (A.from ?? 0)) / span, 0, 1); E._arFill.setAttribute("width", f1(E._arW * u)); E._arHead.setAttribute("cx", f1(E._arX + E._arW * u)); }
        },
      };
      Object.defineProperty(APPS.cams, "__d", { value: true, enumerable: false });
    }

    // ---------------------------------------------------------------- time_ring: the 2051 time ring round its steel table
    // { type: "time_ring", x, y (floor point under the ring's centre), s?, face?, view?: "front" | "three" | "side" | yaw° (0 = the table
    //   axis at the camera) | "pov" (lying on the table: the ring's band arching across the top of the frame; x, y = its centre in px,
    //   R? (px, 1150), band? (px, 190)), tilt? (0.22: how much the camera looks down), table?: true, cables?: true, hum? (1: the idle pulse),
    //   blaze?: t | { at, dur? (1.6), flood?: true, hold?: true } (the ring flares, rays, the light floods the frame white), z?, layer? }
    // Size: ring Ø ≈ 150 units (a figure is 100) — taller than a man; the table top at 50. A figure lying on the table sorts between the
    // ring's far half (E.back) and its near half.
    OBJ.time_ring = {
      make(g, o, id) {
        const S = o._stage, E = { id: sid(id) + "tr", pov: o.view === "pov" };
        const defs = el("defs", {}, g);
        for (const [k, sd] of [["b1", 3], ["b2", 9], ["b3", 22]]) { const fl = el("filter", { id: E.id + k, x: "-50%", y: "-50%", width: "200%", height: "200%" }, defs); el("feGaussianBlur", { stdDeviation: sd }, fl); }
        const rg = el("radialGradient", { id: E.id + "dk", cx: "50%", cy: "50%", r: "50%" }, defs); [[0, "#ffffff", 0.95], [0.55, "#e9f9ff", 0.6], [1, "#bfefff", 0]].forEach(([of, c, a]) => el("stop", { offset: of, "stop-color": c, "stop-opacity": a }, rg));
        const fg = el("radialGradient", { id: E.id + "fl", cx: "50%", cy: "50%", r: "50%" }, defs); [[0, "#ffffff", 1], [0.6, "#f4fcff", 1], [1, "#f4fcff", 0]].forEach(([of, c, a]) => el("stop", { offset: of, "stop-color": c, "stop-opacity": a }, fg));
        const host0 = E.pov && S && S.front && o.layer !== "back" ? S.front : g; // POV: over the plate's occluders
        E.back = el("g", {}, host0); E.front = el("g", {}, host0);
        const P = (parent, a) => el("path", { "stroke-linejoin": "round", "stroke-linecap": "round", ...a }, parent);
        // back group: wall halo, floor glow, cables, plinth, the far half of the ring, the table, the light disc
        E.halo = el("circle", { r: 1, fill: `url(#${E.id}dk)`, opacity: 0 }, E.back);
        E.floor = el("ellipse", { rx: 1, ry: 1, fill: "#dff6ff", opacity: 0, filter: `url(#${E.id}b2)` }, E.back);
        E.cables = P(E.back, { fill: "none", stroke: "#15191c", "stroke-width": 3 });
        E.plinth = P(E.back, { fill: "#2e353b", stroke: INKD, "stroke-width": 1.4 });
        E.bloomF = P(E.back, { fill: "#ffffff", stroke: "none", opacity: 0, filter: `url(#${E.id}b3)` });
        E.farBack = P(E.back, { fill: "#d5dde3", stroke: INKD, "stroke-width": 1.2 }); E.farWall = P(E.back, { fill: "#a9b6bf", stroke: INKD, "stroke-width": 0.8 }); E.farFace = P(E.back, { fill: SHD.fill, stroke: INKD, "stroke-width": 1.6 }); E.farSeam = P(E.back, { fill: "none", stroke: "#6f7c86", "stroke-width": 0.9, opacity: 0.7 });
        E.disc = el("ellipse", { rx: 1, ry: 1, fill: `url(#${E.id}dk)`, opacity: 0 }, E.back);
        E.farGlow = P(E.back, { fill: "none", stroke: "#ffffff", "stroke-width": 2, opacity: 1 }); E.farGlowB = P(E.back, { fill: "none", stroke: SHD.glow, "stroke-width": 8, opacity: 0.6, filter: `url(#${E.id}b1)` });
        E.tableG = el("g", {}, E.back);
        E.legs = P(E.tableG, { fill: "none", stroke: "#3c454c", "stroke-width": 3 });
        E.shelf = P(E.tableG, { fill: "#66727b", stroke: INKD, "stroke-width": 1 });
        E.sides = P(E.tableG, { fill: "#5e6a73", stroke: INKD, "stroke-width": 1.2 });
        E.top = P(E.tableG, { fill: "#a4b0b9", stroke: INKD, "stroke-width": 1.6 });
        E.topHi = P(E.tableG, { fill: "none", stroke: "#eef3f6", "stroke-width": 1.2, opacity: 0.85 });
        E.topLit = P(E.tableG, { fill: "#e9f8ff", stroke: "none", opacity: 0 });
        // front group: the near half of the ring, its inner glow, the lights, the rays
        E.bloomN = P(E.front, { fill: "#ffffff", stroke: "none", opacity: 0, filter: `url(#${E.id}b3)` });
        E.nearWall = P(E.front, { fill: "#c3cdd4", stroke: INKD, "stroke-width": 0.8 }); E.nearFace = P(E.front, { fill: SHD.fill, stroke: INKD, "stroke-width": 1.8 }); E.nearSeam = P(E.front, { fill: "none", stroke: "#6f7c86", "stroke-width": 0.9, opacity: 0.7 });
        E.glowB = P(E.front, { fill: "none", stroke: SHD.glow, "stroke-width": 10, opacity: 0.7, filter: `url(#${E.id}b1)` });
        E.glow = P(E.front, { fill: "none", stroke: "#ffffff", "stroke-width": 2.6, opacity: 1 });
        E.lights = Array.from({ length: 10 }, () => el("circle", { r: 1, fill: SHD.glow, opacity: 0.8 }, E.front));
        E.orbs = Array.from({ length: 6 }, () => el("circle", { r: 1, fill: "#ffffff", opacity: 0 }, E.front));
        E.raysG = el("g", { opacity: 0, filter: `url(#${E.id}b1)` }, E.front);
        E.rays = Array.from({ length: 18 }, () => el("path", { fill: "#ffffff", opacity: 0.8 }, E.raysG));
        // the flood: over everything (the stage's front layer), and a frame-fixed white on the shot's host (pure white, no grade)
        E.floodG = el("g", { opacity: 0 }, (S && S.front) || g);
        E.flood = el("circle", { r: 1, fill: `url(#${E.id}fl)` }, E.floodG);
        E.floodAll = el("rect", { x: -6000, y: -6000, width: 14000, height: 14000, fill: "#f6fcff", opacity: 0 }, E.floodG);
        try { const host = S && S.cam && S.cam.parentNode; if (isHtml(host)) { const d = document.createElement("div"); d.setAttribute("style", "position:absolute;left:0;top:0;width:1920px;height:1080px;pointer-events:none;background:#f8fdff;opacity:0;z-index:20;"); host.appendChild(d); E.hostWhite = d; } } catch (e) { /* validator */ }
        return E;
      },
      draw(E, o, t, on, S) {
        if (S && !E.pov) adoptD(E, o, S);
        E.back.setAttribute("opacity", on ? 1 : 0); E.front.setAttribute("opacity", on ? 1 : 0);
        if (!on) { E.floodG.setAttribute("opacity", 0); if (E.hostWhite) E.hostWhite.style.opacity = "0"; return; }
        const bz = o.blaze == null ? null : typeof o.blaze === "number" ? { at: o.blaze } : o.blaze, bd = bz ? bz.dur ?? 1.6 : 1;
        const flare = bz ? smooth(segD(t, bz.at, bz.at + bd * 0.5)) : 0, flood = bz && bz.flood !== false ? EASE.in(segD(t, bz.at + bd * 0.4, bz.at + bd)) : 0;
        const hum = (o.hum ?? 1) * (0.5 + 0.5 * Math.sin(t * 2 * Math.PI * 0.8)), lit = clamp(0.6 + 0.3 * hum + 1.6 * flare, 0, 3);
        const x = o.x ?? 960, y = o.y ?? 900;
        let s, cx, cy, ring;
        const pd = (pts) => pts.map((p, i) => `${i ? "L" : "M"}${f1(p[0])},${f1(p[1])}`).join(" ");
        if (E.pov) {
          // lying on the table: the ring's inner surface arching across the top of the frame (an annulus segment, centre below the frame)
          const R = o.R ?? 1150, bw = o.band ?? 190; cx = o.x ?? 960; cy = o.y ?? 1500; s = 1;
          const arc = (r, a0, a1, n = 64) => Array.from({ length: n + 1 }, (_, i) => { const a = lerp(a0, a1, i / n); return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
          const A0 = -Math.PI * 1.02, A1 = Math.PI * 0.02, outer = arc(R + bw, A0, A1), inner = arc(R, A0, A1);
          const band = `${pd(outer)} ${pd(inner.slice().reverse()).replace(/^M/, "L")} Z`; E.nearFace.setAttribute("d", band);
          E.nearWall.setAttribute("d", "");
          let sm = ""; for (let k = 1; k < 16; k++) { const a = lerp(A0, A1, k / 16); sm += `M${f1(cx + R * Math.cos(a))},${f1(cy + R * Math.sin(a))} L${f1(cx + (R + bw) * Math.cos(a))},${f1(cy + (R + bw) * Math.sin(a))} `; }
          E.nearSeam.setAttribute("d", sm);
          E.glow.setAttribute("d", pd(inner)); E.glowB.setAttribute("d", pd(inner));
          E.glow.setAttribute("stroke-width", f1(9 + 14 * flare)); E.glowB.setAttribute("stroke-width", f1(46 + 90 * flare)); E.glowB.setAttribute("opacity", f3(clamp(0.55 + 0.25 * lit, 0, 1)));
          E.bloomN.setAttribute("d", band); E.bloomN.setAttribute("opacity", f3(clamp(0.3 + 0.1 * hum + 0.6 * flare, 0, 1)));
          for (const e of [E.farBack, E.farWall, E.farFace, E.farSeam, E.farGlow, E.farGlowB, E.plinth, E.cables, E.tableG, E.floor, E.bloomF, E.raysG]) e.setAttribute("opacity", 0);
          E.halo.setAttribute("cx", f1(cx)); E.halo.setAttribute("cy", f1(cy - R)); E.halo.setAttribute("r", f1(R * 0.9)); E.halo.setAttribute("opacity", f3(clamp(0.2 * lit, 0, 1)));
          E.disc.setAttribute("opacity", 0);
          E.lights.forEach((c, i) => { const a = lerp(A0, A1, (i + 0.5) / E.lights.length); c.setAttribute("cx", f1(cx + (R + bw * 0.8) * Math.cos(a))); c.setAttribute("cy", f1(cy + (R + bw * 0.8) * Math.sin(a))); c.setAttribute("r", 5); c.setAttribute("opacity", f3(0.4 + 0.5 * ((Math.sin(t * 2.2 + i * 1.3) + 1) / 2))); });
          E.orbs.forEach((c, i) => { const u = ((t * 0.09 + i / 6) % 1), a = lerp(A0, A1, u); c.setAttribute("cx", f1(cx + (R + 4) * Math.cos(a))); c.setAttribute("cy", f1(cy + (R + 4) * Math.sin(a))); c.setAttribute("r", 5); c.setAttribute("opacity", f3(0.85 * (o.hum ?? 1) * (1 - flare))); });
          ring = { cx, cy: cy - R, R: R * 0.4 };
        } else {
          s = o.s ?? o.scale ?? (S ? scaleAt(S.plate, y, x) : 1);
          const f = o.face ?? 1, yawD = o.view === "side" ? 90 : o.view === "three" ? 48 : typeof o.view === "number" ? o.view : 0, yaw = yawD * D2R, tilt = o.tilt ?? 0.22, ps = o.persp ?? 0.0018;
          const sy = Math.sin(yaw), cyw = Math.cos(yaw);
          // a = along the table axis (+ toward the camera at yaw 0), c = across, h = height (units); a light perspective on depth
          const Pt = (a, c, h) => { const d = a * cyw - c * sy, k = 1 / (1 - clamp(d * ps, -0.6, 0.6)); return [x + f * s * k * (a * sy + c * cyw), y + s * k * (tilt * d - h)]; };
          const Rr = 68, bw = 13, dep = 16, CH = 75, rin = Rr - bw / 2, rout = Rr + bw / 2;
          const ringPts = (r, a, th0, th1, n = 40) => Array.from({ length: n + 1 }, (_, i) => { const th = lerp(th0, th1, i / n); return Pt(a, r * Math.cos(th), CH + r * Math.sin(th)); });
          const ann = (a, th0, th1) => `${pd(ringPts(rout, a, th0, th1))} ${pd(ringPts(rin, a, th1, th0)).replace(/^M/, "L")} Z`;
          const wall = (r, th0, th1) => `${pd(ringPts(r, dep / 2, th0, th1))} ${pd(ringPts(r, -dep / 2, th1, th0)).replace(/^M/, "L")} Z`;
          // near half: c < 0 when the ring turns (depth = −c·sin(yaw) > 0); at yaw ≈ 0 the whole ring sits behind a figure on the table
          const split = Math.abs(yawD) > 20;
          const halfA = [Math.PI / 2, Math.PI * 1.5], halfB = [-Math.PI / 2, Math.PI / 2]; // halfA: c < 0 (θ in 90°…270°)
          const near = split ? (sy > 0 ? halfA : halfB) : null, far = split ? (sy > 0 ? halfB : halfA) : [0, Math.PI * 2];
          E.farBack.setAttribute("d", ann(-dep / 2, far[0], far[1])); E.farWall.setAttribute("d", `${wall(rout, far[0], far[1])} ${wall(rin, far[0], far[1])}`); E.farFace.setAttribute("d", ann(dep / 2, far[0], far[1]));
          const seams = (th0, th1) => { let sm = ""; const full = th1 - th0 >= 2 * Math.PI - 1e-6; for (let k = 0; k < 12; k++) { let th = (k / 12) * Math.PI * 2 + 0.13; if (!full) { while (th < th0) th += 2 * Math.PI; if (th > th1) continue; } const p = Pt(dep / 2, rin * Math.cos(th), CH + rin * Math.sin(th)), q = Pt(dep / 2, rout * Math.cos(th), CH + rout * Math.sin(th)); sm += `M${f1(p[0])},${f1(p[1])} L${f1(q[0])},${f1(q[1])} `; } return sm; };
          E.farSeam.setAttribute("d", seams(far[0], far[1]));
          if (near) { E.nearWall.setAttribute("d", `${wall(rout, near[0], near[1])} ${wall(rin, near[0], near[1])}`); E.nearFace.setAttribute("d", ann(dep / 2, near[0], near[1])); E.nearSeam.setAttribute("d", seams(near[0], near[1])); }
          else { E.nearWall.setAttribute("d", ""); E.nearFace.setAttribute("d", ""); E.nearSeam.setAttribute("d", ""); }
          // the light: a soft white bloom round the whole ring, the inner glow edge (front face) + its far part
          E.bloomF.setAttribute("d", ann(dep / 2, far[0], far[1])); E.bloomN.setAttribute("d", near ? ann(dep / 2, near[0], near[1]) : "");
          for (const e of [E.bloomF, E.bloomN]) e.setAttribute("opacity", f3(clamp(0.22 + 0.18 * hum + 0.6 * flare, 0, 1)));
          const gl = (th) => pd(ringPts(rin + 0.6, dep / 2, th[0], th[1], 48));
          E.farGlow.setAttribute("d", gl(far)); E.farGlowB.setAttribute("d", gl(far));
          E.glow.setAttribute("d", near ? gl(near) : ""); E.glowB.setAttribute("d", near ? gl(near) : "");
          for (const e of [E.glow, E.farGlow]) e.setAttribute("stroke-width", f1(s * (1.6 + 2 * flare)));
          for (const e of [E.glowB, E.farGlowB]) { e.setAttribute("stroke-width", f1(s * (6 + 10 * flare))); e.setAttribute("opacity", f3(clamp(0.45 + 0.3 * lit, 0, 1))); }
          // plinth + cables
          const pl = [Pt(-dep, -32, 0), Pt(-dep, 32, 0), Pt(dep, 32, 0), Pt(dep, -32, 0)], plT = [Pt(-dep, -32, 5), Pt(-dep, 32, 5), Pt(dep, 32, 5), Pt(dep, -32, 5)];
          E.plinth.setAttribute("d", `${pd(plT)} Z ${pd([plT[3], plT[2], pl[2], pl[3]])} Z ${pd([plT[2], plT[1], pl[1], pl[2]])} Z`);
          if (o.cables !== false) { const c0 = Pt(-dep * 0.6, 30, 1), c1 = Pt(-30, 70, 0), c2 = Pt(-60, 110, 0), d0 = Pt(-dep * 0.6, -26, 1), d1 = Pt(-50, -60, 0), d2 = Pt(-110, -80, 0); E.cables.setAttribute("d", `M${f1(c0[0])},${f1(c0[1])} Q${f1(c1[0])},${f1(c1[1])} ${f1(c2[0])},${f1(c2[1])} M${f1(d0[0])},${f1(d0[1])} Q${f1(d1[0])},${f1(d1[1])} ${f1(d2[0])},${f1(d2[1])}`); E.cables.setAttribute("stroke-width", f1(2.2 * s)); } else E.cables.setAttribute("d", "");
          // the steel table: a slab (top + the faces turned to the camera), four legs, a low shelf
          if (o.table !== false) {
            const L2 = 60, W2 = 22, h = 50, th = 4, T = (hh) => [Pt(-L2, -W2, hh), Pt(-L2, W2, hh), Pt(L2, W2, hh), Pt(L2, -W2, hh)], Tt = T(h), Tb = T(h - th);
            const face = (i, j) => `${pd([Tt[i], Tt[j], Tb[j], Tb[i]])} Z`;
            let sd = ""; if (cyw > 0.02) sd += face(2, 3); if (cyw < -0.02) sd += face(0, 1); if (sy > 0.02) sd += face(3, 0); if (sy < -0.02) sd += face(1, 2);
            E.top.setAttribute("d", `${pd(Tt)} Z`); E.sides.setAttribute("d", sd);
            let lg = ""; for (const [a, c] of [[-L2 + 5, -W2 + 3], [-L2 + 5, W2 - 3], [L2 - 5, W2 - 3], [L2 - 5, -W2 + 3]]) { const p = Pt(a, c, h - th), q = Pt(a, c, 0); lg += `M${f1(p[0])},${f1(p[1])} L${f1(q[0])},${f1(q[1])} `; }
            E.legs.setAttribute("d", lg); E.legs.setAttribute("stroke-width", f1(2.6 * s));
            E.shelf.setAttribute("d", `${pd([Pt(-L2 + 5, -W2 + 3, 14), Pt(-L2 + 5, W2 - 3, 14), Pt(L2 - 5, W2 - 3, 14), Pt(L2 - 5, -W2 + 3, 14)])} Z`);
            E.topHi.setAttribute("d", pd([Pt(-L2 + 4, -W2 + 3, h), Pt(L2 - 4, -W2 + 3, h)]));
            E.topLit.setAttribute("d", `${pd([Pt(-14, -W2, h), Pt(-14, W2, h), Pt(14, W2, h), Pt(14, -W2, h)])} Z`); E.topLit.setAttribute("opacity", f3(clamp(0.18 * lit, 0, 0.9)));
            E.tableG.setAttribute("opacity", 1);
          } else E.tableG.setAttribute("opacity", 0);
          // glows: the wall halo, the floor pool, the light disc inside the ring
          const C0 = Pt(0, 0, CH); cx = C0[0]; cy = C0[1];
          E.halo.setAttribute("cx", f1(cx)); E.halo.setAttribute("cy", f1(cy)); E.halo.setAttribute("r", f1(Rr * s * (2.2 + 1.2 * flare))); E.halo.setAttribute("opacity", f3(clamp(0.3 * lit, 0, 1)));
          const F0 = Pt(0, 0, 0); E.floor.setAttribute("cx", f1(F0[0])); E.floor.setAttribute("cy", f1(F0[1])); E.floor.setAttribute("rx", f1(Rr * s * 1.6)); E.floor.setAttribute("ry", f1(Rr * s * 0.36)); E.floor.setAttribute("opacity", f3(clamp(0.32 * lit, 0, 0.95)));
          E.disc.setAttribute("cx", f1(cx)); E.disc.setAttribute("cy", f1(cy)); E.disc.setAttribute("rx", f1(rin * s * Math.max(0.08, Math.abs(cyw)))); E.disc.setAttribute("ry", f1(rin * s)); E.disc.setAttribute("opacity", f3(clamp(0.1 + 0.08 * hum + 0.95 * flare, 0, 1)));
          // status lights on the front face, light orbs running round the inner edge
          E.lights.forEach((c, i) => { const th2 = (i / E.lights.length) * Math.PI * 2 + 0.3, p = Pt(dep / 2, Rr * Math.cos(th2), CH + Rr * Math.sin(th2)), nearOk = !split || (Math.cos(th2) < 0) === (sy > 0); c.setAttribute("cx", f1(p[0])); c.setAttribute("cy", f1(p[1])); c.setAttribute("r", f1(1.1 * s)); c.setAttribute("opacity", nearOk ? f3(0.35 + 0.55 * ((Math.sin(t * 2.2 + i * 1.7) + 1) / 2)) : 0); });
          E.orbs.forEach((c, i) => { const th2 = -(t * 0.9 + (i / 6) * Math.PI * 2), p = Pt(dep / 2, (rin + 0.5) * Math.cos(th2), CH + (rin + 0.5) * Math.sin(th2)); c.setAttribute("cx", f1(p[0])); c.setAttribute("cy", f1(p[1])); c.setAttribute("r", f1(1.4 * s)); c.setAttribute("opacity", f3(0.9 * (o.hum ?? 1) * (1 - flare))); });
          ring = { cx, cy, R: Rr * s };
          o._z = o.z ?? y + 1;
        }
        // blaze: rays turning out of the ring, then the light floods the frame white
        E.raysG.setAttribute("opacity", E.pov ? 0 : f3(flare * (1 - 0.3 * flood)));
        if (flare > 0.001 && !E.pov) E.rays.forEach((r, i) => { const a = (i / E.rays.length) * Math.PI * 2 + t * 0.35 + (i % 2) * 0.1, w = 0.05 + 0.04 * ((i * 37) % 5) / 5, L = ring.R * (1.6 + 2.6 * flare) * (0.7 + 0.3 * ((i * 53) % 7) / 7), r0 = ring.R * 0.95;
          r.setAttribute("d", `M${f1(ring.cx + Math.cos(a - w) * r0)},${f1(ring.cy + Math.sin(a - w) * r0)} L${f1(ring.cx + Math.cos(a) * (r0 + L))},${f1(ring.cy + Math.sin(a) * (r0 + L))} L${f1(ring.cx + Math.cos(a + w) * r0)},${f1(ring.cy + Math.sin(a + w) * r0)} Z`); });
        const out = bz && bz.hold === false ? 1 - segD(t, bz.at + bd, bz.at + bd + 0.6) : 1;
        E.floodG.setAttribute("opacity", flood > 0 ? f3(out) : 0);
        const white = flood > 0 ? EASE.in(segD(flood, 0.45, 1)) * out : 0;
        if (flood > 0) { E.flood.setAttribute("cx", f1(ring.cx)); E.flood.setAttribute("cy", f1(ring.cy)); E.flood.setAttribute("r", f1(ring.R * (1 + 30 * flood))); E.flood.setAttribute("opacity", f3(Math.min(1, flood * 2.2))); E.floodAll.setAttribute("opacity", f3(white)); }
        if (E.hostWhite) E.hostWhite.style.opacity = f3(white);
      },
    };

    // ---------------------------------------------------------------- heat sight on machines: robots, Nine's shell, drones read cold
    // look "thermal" (H2_E025.mount): the living glow white, the dead flat grey; machines were "hot" (living) or untouched (drones):
    // now a machine reads darker than the dead (Day 10: "your shell runs cold, colder than the air"). `thermal: "machine"` forces it on
    // anything (actor / crowd / object); `thermal: "hot"` keeps a machine hot (a burning robot).
    const isMachineSpec = (sp) => !!(sp && (sp.body || []).some((b) => b && (b.type === "security_robot" || b.type === "machine_shell" || b.type === "machine_face")));
    const MACH_OBJ = (o) => (o.type === "drone" && (o.model === "sp01" || o._sw)) || /^(drone_swarm|drone_wrecks|drone_belly|robot_wreck|robot_wrecks|robot_bay)$/.test(o.type);
    function thermalD(S) {
      const st = S.shot.stage, look = st.look === "thermal";
      const need = (look && (S.list.some((A) => A.thermal == null && isMachineSpec(A.spec)) || S.objs.some((ob) => ob.o.thermal == null && MACH_OBJ(ob.o)))) || (st.actors || []).some((a) => a.thermal === "machine") || (st.objects || []).some((o) => o.thermal === "machine") || (st.crowd || []).some((c) => c.thermal === "machine");
      if (!need) return;
      const id = S.shot.id.replace(/[^a-zA-Z0-9_-]/g, "") + "th", defs = el("defs", {}, S.svg);
      const f = el("filter", { id: id + "machine", x: "-10%", y: "-10%", width: "120%", height: "120%", "color-interpolation-filters": "sRGB" }, defs);
      el("feColorMatrix", { type: "matrix", values: "0.05 0.17 0.017 0 0.055  0.05 0.17 0.017 0 0.06  0.05 0.17 0.017 0 0.07  0 0 0 0.96 0" }, f);
      const url = `url(#${id}machine)`;
      for (const A of S.list) if (A.thermal === "machine" || (look && A.thermal == null && isMachineSpec(A.spec))) A.F.g.setAttribute("filter", url);
      for (const c of S.crowds) if (c.C.thermal === "machine") c.m.forEach((mm) => mm.F.g.setAttribute("filter", url));
      for (const ob of S.objs) if (ob.o.thermal === "machine" || (look && ob.o.thermal == null && MACH_OBJ(ob.o))) { if (ob.g) ob.g.setAttribute("filter", url); }
    }
    HOOKS.onMount("sp01_d_thermal", { post: thermalD });

    H2_SP01D = { want, render, conf, isMachineSpec };
  }
  // ---- H2-SP01 engine pass D END (stage)