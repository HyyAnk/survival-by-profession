  // ---- H2-E033 engine pass R (recap opening, 2026-11-11) — guide/set-pieces.md "Sequel opening", docs/series-sequel.md
  // A sequel opens on re-staged shots of the previous episode (pipeline/h2/recap-import.mjs writes these fields; hand-written works too):
  //   stage.time = { offset?: 0, speed?: 1, ramp?: [[t, speed], …], hold?: 0, dur? } — the shot's local clock t drives the stage clock
  //     offset + ∫ speed (ramp = speed keys at shot-local times, linear between, held outside; hold = seconds the clock waits at
  //     offset first, the still before the picture starts to move). Every motion (walks, gunfire, crowd kills, camera keys, flashes)
  //     reads the stage clock, so a window of an old shot plays slowed / ramped as one piece. dur = the stage clock's length (the
  //     source shot's length): camera from→to and "%" times run over it. Absent = exactly as before.
  //   stage.look = "recap" (+ stage.recap = { caption?: "DAY 7 · THE SPIRE ROOF", tag?: "PREVIOUSLY" | "", flicker?: true, grain?: 1,
  //     weave?: 1, bars?: true, wipe?: { at, dur?: 0.7 } }) — the previous episode, NOT a memory: saturation ≈ 45 %, cool shadows /
  //     amber highlights, film grain, gate weave, vignette, 2.39 letterbox, a one-frame flicker on the cut, caption bottom-left and the
  //     red tag top-right (IBM Plex Mono). wipe = the grade wipes off left → right, the letterbox opens (no cut).
  //   stage.transition = "recap_wipe" | { type: "recap_wipe", at?: 0, dur?: 0.7 } — a STORY shot on the same plate as the last recap
  //     shot opens in the recap grade and wipes it off (the shots meet with no visible cut; the bars open to 16:9).
  // Real (shot) time drives the look; the stage clock drives the picture.
  const H2R = (() => {
    const BAR = (1080 - 1920 / 2.39) / 2; // 138.3 px: 2.39:1 inside 16:9
    const GRAIN = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='256' height='256'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")";
    // ∫ speed from `from` to t over piecewise-linear keys K (held before the first / after the last)
    function integ(K, a, b) {
      if (b <= a) return 0;
      const sp = (u) => { if (u <= K[0][0]) return K[0][1]; for (let i = 1; i < K.length; i++) if (u <= K[i][0]) { const [t0, s0] = K[i - 1], [t1, s1] = K[i]; return s0 + (s1 - s0) * (u - t0) / Math.max(1e-6, t1 - t0); } return K[K.length - 1][1]; };
      const pts = [a, ...K.map((k) => k[0]).filter((u) => u > a && u < b), b];
      let s = 0; for (let i = 1; i < pts.length; i++) s += (sp(pts[i - 1]) + sp(pts[i])) * 0.5 * (pts[i] - pts[i - 1]); // exact: speed is linear on each piece
      return s;
    }
    function warp(T, t) {
      const off = +T.offset || 0, hold = +T.hold || 0;
      if (t <= hold) return off;
      if (Array.isArray(T.ramp) && T.ramp.length) return off + integ([...T.ramp].sort((p, q) => p[0] - q[0]), hold, t);
      return off + (t - hold) * (T.speed ?? 1);
    }
    function conf(st) {
      const tr = st.transition && (typeof st.transition === "string" ? { type: st.transition } : st.transition);
      // the 2.39 letterbox bar height (2026-11-22: the recap conf had lost its `bar` → mount threw → no recap look at all, regress m11_check)
      const rb = (r) => ({ bar: (1080 - 1920 / ((r || {}).aspect || 2.39)) / 2, ...(r || {}) });
      if (tr && tr.type === "recap_wipe") return { ...rb(st.recap), tag: (st.recap || {}).tag ?? "", caption: (st.recap || {}).caption ?? "", flicker: false, wipe: { at: tr.at ?? 0, dur: tr.dur ?? 0.7 } };
      if (st.look === "recap") return rb(st.recap);
      if (st.look === "cold_open") { const c = st.cold || {}; return { ...c, kind: "cold", bar: (1080 - 1920 / (c.aspect || 2.2)) / 2, out: c.out ? { hold: 0.3, ...(typeof c.out === "object" ? c.out : {}) } : null }; } // pass CO
      return null;
    }
    // ---- H2-E038 engine pass CO (cold open look, owner 2026-11-20): stage.look = "cold_open" (+ stage.cold = { in?: "open" | "slide" |
    //   false (first cold shot: the 2.39 letterbox opens out of black / slides in), out?: true | { freeze? (shot s, default shot length −
    //   1.1), hold? (0.3), rate? (× backwards; default: lands on the shot's first frame at the cut) } (last cold shot: the picture FREEZES — white flash, colour drains — then RUNS BACKWARDS
    //   with tracking lines and a ◀◀ mark until the cut to "N DAYS EARLIER"), aspect? (2.2: the letterbox; 2.39 hides the feet of a
    //   full / medium figure), grade? (1), grain? (1), weave? (0.6) }). The flash-forward reads as its own piece: letterbox the whole cold open, a punchier grade (contrast, teal shadows, hot highlights, heavy
    //   vignette, grain), the story's Day 0 opens back to 16:9 in the normal look. cold-open.mjs writes it; guide/set-pieces.md "Cold open".
    function coldClock(C, S, t) { // freeze + rewind on the SHOT clock, before the stage-time warp
      const O = C.out; if (!O) return t;
      const fz = O.freeze ?? Math.max(0.5, (S.shotDur || 4) - 1.1);
      if (t < fz) return t;
      if (t < fz + O.hold) return fz;
      const rate = O.rate ?? Math.min(8, Math.max(1.5, (0.95 * fz) / Math.max(0.2, (S.shotDur || 4) - fz - O.hold)));
      return Math.max(0, fz - (t - fz - O.hold) * rate);
    }
    function mountCold(S, C) {
      const host = S.cam && S.cam.parentNode; if (!host) return;
      const k = C.grade ?? 1, cam = S.cam;
      if (cam && cam.style && k > 0) cam.style.filter = `${cam.style.filter ? cam.style.filter + " " : ""}contrast(${(1 + 0.2 * k).toFixed(3)}) saturate(${(1 + 0.24 * k).toFixed(3)}) brightness(${(1 - 0.03 * k).toFixed(3)})`;
      const box = div(host, "left:0;top:0;width:1920px;height:1080px;overflow:hidden;", "h2co");
      const g = div(box, "left:0;top:0;width:1920px;height:1080px;");
      if (k > 0) {
        div(g, `left:0;top:0;width:1920px;height:1080px;background:#0c3a48;mix-blend-mode:lighten;opacity:${(0.34 * k).toFixed(3)};`); // teal shadows
        div(g, `left:0;top:0;width:1920px;height:1080px;background:#ffb36a;mix-blend-mode:soft-light;opacity:${(0.4 * k).toFixed(3)};`); // hot highlights
        div(g, `left:0;top:0;width:1920px;height:1080px;background:radial-gradient(ellipse 66% 70% at 50% 50%, rgba(0,0,0,0) 40%, rgba(3,5,7,${(0.8 * k).toFixed(3)}) 100%);`);
      }
      const grain = C.grain === 0 ? null : div(g, `left:0;top:0;width:1920px;height:1080px;background-image:${GRAIN};background-size:256px 256px;mix-blend-mode:overlay;opacity:${(0.17 * (C.grain ?? 1)).toFixed(3)};`);
      const drain = (C.out || C.rw) ? div(g, "left:0;top:0;width:1920px;height:1080px;background:#808080;mix-blend-mode:saturation;opacity:0;") : null;
      const flash = div(g, "left:0;top:0;width:1920px;height:1080px;background:#fff;opacity:0;");
      const RWM = C.out || C.rw; // pass CO b (owner 2026-11-20): reversed pieces of the rewind montage carry the same overlay
      const lines = RWM ? Array.from({ length: 9 }, () => div(g, "left:0;top:0;width:1920px;height:3px;background:#f4f8ff;opacity:0;")) : [];
      const bars = [div(box, `left:0;top:0;width:1920px;height:${C.bar.toFixed(1)}px;background:#000;`), div(box, `left:0;top:${(1080 - C.bar).toFixed(1)}px;width:1920px;height:${C.bar.toFixed(1)}px;background:#000;`)];
      const rw = (C.out || C.rw) ? div(box, `right:60px;top:${(C.bar + 22).toFixed(1)}px;font-family:'IBM Plex Mono',monospace;font-weight:700;font-size:44px;letter-spacing:-0.06em;color:#e8372b;text-shadow:0 2px 10px rgba(0,0,0,0.9);opacity:0;`) : null;
      if (rw) rw.textContent = "◀◀";
      S._COd = { box, grain, drain, flash, lines, bars, rw };
    }
    function applyCold(S, C, t) {
      const D = S._COd; if (!D) return;
      const f = Math.floor(t * 30 + 1e-6);
      // the letterbox: opens out of black (in: "open", default on the first cold shot) or slides in from the frame edge
      const inM = C.in === undefined ? null : C.in, a = inM ? smooth(clamp((t - 0.12) / 0.75, 0, 1)) : 1;
      const h = inM === "open" ? 540 - (540 - C.bar) * a : C.bar * a;
      D.bars[0].style.height = `${h.toFixed(1)}px`; D.bars[1].style.top = `${(1080 - h).toFixed(1)}px`; D.bars[1].style.height = `${h.toFixed(1)}px`;
      if (D.grain) D.grain.style.backgroundPosition = `${(f * 137) % 256}px ${(f * 71 + 29) % 256}px`;
      let fl = 0, jx = 0, jy = 0;
      if (C.out) {
        const O = C.out, fz = O.freeze ?? Math.max(0.5, (S.shotDur || 4) - 1.1), u = t - fz, rwd = u >= O.hold;
        if (u >= 0) {
          fl = u < 1 / 30 ? 0.55 : u < 2 / 30 ? 0.25 : 0; // the freeze: one hard white frame
          D.drain.style.opacity = (u < O.hold ? 0.75 * smooth(clamp(u / 0.18, 0, 1)) : 0.55).toFixed(3);
          if (rwd) { // running backwards: tracking lines, a shaky picture, the ◀◀ mark blinking
            const r = rng(hash("co:" + S.shot.id + ":" + f));
            D.lines.forEach((L, i) => { const on = r() < 0.7; L.style.opacity = on ? (0.12 + 0.4 * r()).toFixed(3) : "0"; if (on) { L.style.top = `${(C.bar + r() * (1080 - 2 * C.bar)).toFixed(1)}px`; L.style.height = `${(1 + r() * (i % 3 === 0 ? 14 : 4)).toFixed(1)}px`; } });
            jx = (r() - 0.5) * 6; jy = (r() - 0.5) * 3;
            D.rw.style.opacity = Math.floor((u - O.hold) * 4) % 2 === 0 ? "0.95" : "0.35";
            const end = (S.shotDur || 4) - t; if (end < 2 / 30 && !O.tail) fl = Math.max(fl, 0.4); // a last white frame into the card (tail: the montage goes on)
          } else { D.lines.forEach((L) => { L.style.opacity = "0"; }); D.rw.style.opacity = "0"; }
        } else { D.drain.style.opacity = "0"; D.lines.forEach((L) => { L.style.opacity = "0"; }); D.rw.style.opacity = "0"; }
      }
      if (C.rw && !C.out) { // pass CO b: a reversed piece of the rewind montage — rewinding from its first frame to its last
        const r = rng(hash("co:" + S.shot.id + ":" + f));
        D.drain.style.opacity = "0.55";
        D.lines.forEach((L, i) => { const on = r() < 0.7; L.style.opacity = on ? (0.12 + 0.4 * r()).toFixed(3) : "0"; if (on) { L.style.top = `${(C.bar + r() * (1080 - 2 * C.bar)).toFixed(1)}px`; L.style.height = `${(1 + r() * (i % 3 === 0 ? 14 : 4)).toFixed(1)}px`; } });
        jx = (r() - 0.5) * 6; jy = (r() - 0.5) * 3;
        D.rw.style.opacity = Math.floor(t * 4) % 2 === 0 ? "0.95" : "0.35";
        if (C.end && (S.shotDur || 4) - t < 2 / 30) fl = Math.max(fl, 0.4); // the montage's last frame: white into the card
      }
      D.flash.style.opacity = fl.toFixed(3);
      // gate weave (gentler than the recap) + the rewind shake
      const w = C.weave ?? 0.6;
      if (S.cam && S.cam.style && S.cam.style.transform && (w > 0 || jx || jy)) {
        const dx = w * (0.7 * Math.sin(t * 3.1) + 0.4 * Math.sin(t * 7.7 + 0.6)) + jx, dy = w * (1.0 * Math.sin(t * 2.3 + 1.1) + 0.5 * Math.sin(t * 5.9 + 2.2)) + jy;
        S.cam.style.transform = `translate(${dx.toFixed(2)}px, ${dy.toFixed(2)}px) ${S.cam.style.transform}`;
      }
    }
    const div = (parent, css, cls) => { const d = document.createElement("div"); d.setAttribute("style", "position:absolute;pointer-events:none;" + css); if (cls) d.className = cls; parent.appendChild(d); return d; };
    function mount(S, C) {
      const host = S.cam && S.cam.parentNode; if (!host) return;
      const box = div(host, "left:0;top:0;width:1920px;height:1080px;overflow:hidden;", "h2rc");
      const g = div(box, "left:0;top:0;width:1920px;height:1080px;");
      div(g, "left:0;top:0;width:1920px;height:1080px;background:#808080;mix-blend-mode:saturation;opacity:0.55;"); // ≈ 45 % saturation
      div(g, "left:0;top:0;width:1920px;height:1080px;background:#203a52;mix-blend-mode:lighten;opacity:0.42;"); // cool shadows
      div(g, "left:0;top:0;width:1920px;height:1080px;background:#f2c286;mix-blend-mode:darken;opacity:0.32;"); // amber highlights
      div(g, "left:0;top:0;width:1920px;height:1080px;background:radial-gradient(ellipse 70% 72% at 50% 50%, rgba(0,0,0,0) 46%, rgba(6,8,10,0.62) 100%);");
      const grain = C.grain === 0 ? null : div(g, `left:0;top:0;width:1920px;height:1080px;background-image:${GRAIN};background-size:256px 256px;mix-blend-mode:overlay;opacity:${(0.2 * (C.grain ?? 1)).toFixed(3)};`);
      const flick = div(g, "left:0;top:0;width:1920px;height:1080px;background:#fff;opacity:0;");
      const edge = C.wipe ? div(box, "left:0;top:0;width:3px;height:1080px;background:#f3e9d2;box-shadow:0 0 22px 6px rgba(243,233,210,0.55);opacity:0;") : null;
      const bars = C.bars === false ? [] : [div(box, `left:0;top:0;width:1920px;height:${C.bar.toFixed(1)}px;background:#000;`), div(box, `left:0;top:${(1080 - C.bar).toFixed(1)}px;width:1920px;height:${C.bar.toFixed(1)}px;background:#000;`)];
      const txt = "font-family:'IBM Plex Mono',monospace;font-weight:600;font-size:30px;white-space:nowrap;text-shadow:0 2px 8px rgba(0,0,0,0.85);";
      const cap = C.caption ? div(box, `left:58px;top:${(1080 - C.bar - 62).toFixed(1)}px;${txt}letter-spacing:0.12em;color:#e9dcc0;opacity:0.92;`) : null;
      if (cap) cap.textContent = String(C.caption);
      const tagT = C.tag ?? "PREVIOUSLY";
      const tag = tagT ? div(box, `right:58px;top:${(C.bar + 24).toFixed(1)}px;${txt}letter-spacing:0.18em;color:#d23a2e;opacity:0.95;`) : null;
      if (tag) tag.textContent = String(tagT);
      S._Rd = { box, g, grain, flick, edge, bars, cap, tag, layers: [...g.childNodes] };
    }
    function apply(S, C, t) {
      const D = S._Rd; if (!D) return;
      const W = C.wipe, w = W ? smooth(clamp((t - (W.at ?? 0)) / Math.max(0.05, W.dur ?? 0.7), 0, 1)) : 0;
      const clip = w > 0 ? `inset(0 0 0 ${(w * 100).toFixed(2)}%)` : ""; // per layer: a clipped container would isolate the blend layers
      for (const L of D.layers) L.style.clipPath = clip;
      if (D.edge) { D.edge.style.left = `${(w * 1920 - 1.5).toFixed(1)}px`; D.edge.style.opacity = (w > 0 && w < 1 ? Math.min(1, Math.sin(Math.PI * w) * 1.6) : 0).toFixed(3); }
      const wb = W ? smooth(clamp((t - (W.at ?? 0) - 0.08) / Math.max(0.05, W.dur ?? 0.7), 0, 1)) : 0; // the letterbox opens just behind the wipe
      if (D.bars[0]) { D.bars[0].style.transform = `translateY(${(-C.bar * wb).toFixed(1)}px)`; D.bars[1].style.transform = `translateY(${(C.bar * wb).toFixed(1)}px)`; }
      const fade = W ? clamp(1 - (t - (W.at ?? 0)) / 0.25, 0, 1) : 1; // caption + tag leave as the wipe starts
      if (D.cap) D.cap.style.opacity = (0.92 * fade * clamp(t / 0.18, 0, 1)).toFixed(3);
      if (D.tag) D.tag.style.opacity = (0.95 * fade).toFixed(3);
      const f = Math.floor(t * 30 + 1e-6);
      if (D.grain) D.grain.style.backgroundPosition = `${(f * 137) % 256}px ${(f * 71 + 29) % 256}px`;
      D.flick.style.opacity = C.flicker !== false && f === 0 ? "0.16" : "0";
      // gate weave: a slow sub-pixel drift of the picture (the bars cover the plate's top / bottom edge)
      const k = (C.weave ?? 1) * (1 - w);
      if (k > 0 && S.cam && S.cam.style && S.cam.style.transform) {
        const dx = k * (0.7 * Math.sin(t * 3.1) + 0.4 * Math.sin(t * 7.7 + 0.6)), dy = k * (1.0 * Math.sin(t * 2.3 + 1.1) + 0.5 * Math.sin(t * 5.9 + 2.2));
        S.cam.style.transform = `translate(${dx.toFixed(2)}px, ${dy.toFixed(2)}px) ${S.cam.style.transform}`;
      }
    }
    function render(S, t, gt) {
      const st = S.shot.stage;
      if (!S._Rm) { S._Rm = true; S._Rc = conf(st); if (S._Rc) try { if (S._Rc.kind === "cold") mountCold(S, S._Rc); else mount(S, S._Rc); } catch (e) { S._Rd = null; S._COd = null; /* validator DOM */ } }
      const C = S._Rc, cold = C && C.kind === "cold";
      const tc = cold ? coldClock(C, S, t) : t; // pass CO: the freeze / rewind holds or reverses the shot clock
      const d0 = S.dur;
      if (st.time && st.time.dur) S.dur = st.time.dur;
      S._Rin = true;
      const smk = st.slowmo && SLOWMO28 ? SLOWMO28.k(S, tc) : 0; // motion 28: how deep in slow motion this frame is (0 … 1)
      if (st.slowmo) S._smPush = SLOWMO28 ? SLOWMO28.zoom(S, st, tc, smk) : 0;
      try { renderShot(S, st.time ? warp(st.time, tc) : tc, gt == null ? gt : gt - (t - tc)); } finally { S._Rin = false; S.dur = d0; }
      if (st.slowmo && SLOWMO28) try { SLOWMO28.look(S, smk, tc); } catch (e) { /* validator DOM */ }
      if (C) try { if (cold) applyCold(S, C, t); else apply(S, C, t); } catch (e) { /* validator DOM */ }
    }
    return { warp, render, BAR, coldClock: (st, S, t) => { const C = conf(st); return C && C.kind === "cold" ? coldClock(C, S, t) : t; } };
  })();
  // ---- H2-E033 engine pass R END
  // ---- motion 28 (2026-11-21; 2026-12-05 speed-ramp curves) — SLOW MOTION & SPEED-RAMP COMBAT on a key beat. Any motion level (opt-in).
  // stage.slowmo = { at, curve?: "whip" | "dash" | "impact", dur? (0.6), rate? (0.3), ease? (0.15), burst? (1), burstDur? (0.5),
  //   burstIn? (0.07), brake?, snap? (1), snapDur? (0.3), snapIn? (0.08), outEase?, push? (0.05), pull?, look? (true), lines?, sfx? (true) } | [ … ] (≤ 2, apart)
  //   at / dur = STAGE seconds of the slow plateau (s(t1) === at, s(t2) === at + dur). With `curve` or `burst > 1` / `snap > 1`, time surges
  //   to `burst`× before `at`, slams the brakes over `brake` shot s into `rate`×, holds `dur` stage s in bullet-time, then whips out at `snap`×
  //   back to 1×. Compiled at mount into stage.time { ramp, dur }; pipeline/h2/slowmo.mjs shares the exact maths. Guide: guide/camera-depth.md.
  const SLOWMO28 = (() => {
    const CURVES = {
      whip:   { burst: 2.4, burstDur: 0.52, burstIn: 0.07, brake: 0.07, rate: 0.22, dur: 0.42, snap: 1.65, snapDur: 0.30, snapIn: 0.08, outEase: 0.10, push: 0.075, pull: 0.02, lines: true },
      dash:   { burst: 3.0, burstDur: 0.56, burstIn: 0.06, brake: 0.05, rate: 0.16, dur: 0.30, snap: 1.80, snapDur: 0.30, snapIn: 0.07, outEase: 0.10, push: 0.085, pull: 0.025, lines: true },
      blitz:  { burst: 2.8, burstDur: 1.50, startFast: true, brake: 0.06, rate: 0.22, dur: 0.48, snap: 1.85, snapDur: 0.38, snapIn: 0.07, outEase: 0.10, push: 0.085, pull: 0.025, lines: true },
      impact: { burst: 1.55, burstDur: 0.24, burstIn: 0.06, brake: 0.05, rate: 0.18, dur: 0.34, snap: 1.75, snapDur: 0.32, snapIn: 0.07, outEase: 0.10, push: 0.07, pull: 0.01, lines: false },
      launch: { burst: 2.5, burstDur: 0.65, burstIn: 0.08, brake: 0.08, rate: 0.25, dur: 0.72, snap: 1.85, snapDur: 0.45, snapIn: 0.08, outEase: 0.12, push: 0.08, pull: 0.025, lines: true },
    };
    const wins = (sm) => (Array.isArray(sm) ? sm : [sm]).filter((raw) => raw && Number.isFinite(+raw.at)).map((raw) => {
      const q = { ...(raw.curve && CURVES[raw.curve] ? CURVES[raw.curve] : {}), ...raw };
      const burst = clamp(+(q.burst ?? 1), 1, 4), snap = clamp(+(q.snap ?? 1), 1, 3), r = clamp(+(q.ease ?? 0.15), 0.04, 0.6);
      const startFast = !!(q.startFast && burst > 1.001);
      const hasRamp = burst > 1.001 || snap > 1.001 || q.brake != null || q.outEase != null || startFast;
      return {
        at: +q.at, dur: Math.max(0.05, +(q.dur ?? 0.6)), rate: clamp(+(q.rate ?? 0.3), 0.08, 0.9), r,
        burst, burstDur: Math.max(0.05, +(q.burstDur ?? 0.5)), burstIn: clamp(+(q.burstIn ?? 0.07), 0.03, 0.4), startFast,
        brake: q.brake != null ? clamp(+q.brake, 0.03, 0.6) : r,
        snap, snapDur: Math.max(0.05, +(q.snapDur ?? 0.3)), snapIn: clamp(+(q.snapIn ?? 0.08), 0.03, 0.4),
        outEase: q.outEase != null ? clamp(+q.outEase, 0.03, 0.6) : r,
        push: q.push ?? 0.05, pull: q.pull ?? (burst > 1.2 ? 0.018 : 0),
        look: q.look !== false, lines: !!(q.lines && burst > 1.2), hasRamp,
      };
    }).sort((a, b) => a.at - b.at).slice(0, 2);
    function plan(sm) { // → { W: [{ …win, tb0, tb1, t0, t1, t2, ts1, ts2, t3, K }], K, lag }
      const out = [], K = [[0, 1]]; let lag = 0, last = 0, sPrev = 0;
      const pushK = (arr, t, v) => { const p = arr[arr.length - 1]; if (!p || Math.abs(p[0] - t) > 1e-6 || Math.abs(p[1] - v) > 1e-6) arr.push([t, v]); };
      for (const q of wins(sm)) {
        if (!q.hasRamp) {
          const t1 = q.at + lag + (q.r * (1 - q.rate)) / 2, t0 = t1 - q.r;
          if (t0 < last - 1e-6) continue;
          const t2 = t1 + q.dur / q.rate, t3 = t2 + q.r, t0c = Math.max(0, t0);
          const wk = [[t0c, 1], [t1, q.rate], [t2, q.rate], [t3, 1]];
          out.push({ ...q, tb0: t0c, tb1: t0c, t0: t0c, t1, t2, ts1: t3, ts2: t3, t3, K: wk });
          K.push(...wk); last = t3;
          lag += q.r * (1 - q.rate) + q.dur * (1 / q.rate - 1);
          sPrev = t3 - lag;
          continue;
        }
        const avail = q.at - sPrev;
        if (avail < 0.02) continue;
        let bIn = q.burstIn, brk = q.brake, tb0, tb1, t0, t1, fast0 = false;
        if (q.startFast && sPrev === 0 && q.burst > 1.001) {
          fast0 = true;
          let sBrk = ((q.burst + q.rate) / 2) * brk, sHold = 0;
          if (sBrk > avail) { brk = avail / Math.max(1e-6, (q.burst + q.rate) / 2); sBrk = avail; }
          else sHold = avail - sBrk;
          tb0 = 0; tb1 = 0; t0 = sHold / q.burst; t1 = t0 + brk;
        } else if (q.burst > 1.001) {
          const sSpan = Math.min(q.burstDur, avail);
          let sIn = ((1 + q.burst) / 2) * bIn, sBrk = ((q.burst + q.rate) / 2) * brk, sHold = 0;
          if (sIn + sBrk > sSpan) { const f = sSpan / Math.max(1e-6, sIn + sBrk); bIn *= f; brk *= f; sIn *= f; sBrk *= f; }
          else sHold = sSpan - sIn - sBrk;
          const s0 = q.at - (sIn + sHold + sBrk);
          tb0 = Math.max(last, s0 + lag); tb1 = tb0 + bIn; t0 = tb1 + sHold / q.burst; t1 = t0 + brk;
        } else {
          let sBrk = ((1 + q.rate) / 2) * brk;
          if (sBrk > avail) { brk = avail / ((1 + q.rate) / 2); sBrk = avail; }
          const s0 = q.at - sBrk;
          t0 = Math.max(last, s0 + lag); tb0 = t0; tb1 = t0; t1 = t0 + brk;
        }
        const t2 = t1 + q.dur / q.rate;
        let ts1, ts2, t3, sEnd;
        if (q.snap > 1.001) {
          const dsIn = ((q.rate + q.snap) / 2) * q.snapIn, dsOut = ((q.snap + 1) / 2) * q.outEase;
          const sHold2 = Math.max(0, Math.max(dsIn + dsOut, q.snapDur) - dsIn - dsOut);
          ts1 = t2 + q.snapIn; ts2 = ts1 + sHold2 / q.snap; t3 = ts2 + q.outEase;
          sEnd = q.at + q.dur + dsIn + sHold2 + dsOut;
        } else {
          ts1 = t2 + q.outEase; ts2 = ts1; t3 = ts1;
          sEnd = q.at + q.dur + ((q.rate + 1) / 2) * q.outEase;
        }
        const wk = [];
        if (fast0) { K[0] = [0, q.burst]; pushK(wk, 0, q.burst); pushK(wk, t0, q.burst); }
        else { pushK(wk, tb0, 1); if (q.burst > 1.001) { pushK(wk, tb1, q.burst); pushK(wk, t0, q.burst); } }
        pushK(wk, t1, q.rate); pushK(wk, t2, q.rate);
        if (q.snap > 1.001) { pushK(wk, ts1, q.snap); pushK(wk, ts2, q.snap); }
        pushK(wk, t3, 1);
        out.push({ ...q, tb0, tb1, t0, t1, t2, ts1, ts2, t3, K: wk });
        for (const p of wk) pushK(K, p[0], p[1]);
        last = t3; sPrev = sEnd; lag = t3 - sEnd;
      }
      return { W: out, K, lag };
    }
    function time(sm, dur) {
      const { K, lag } = plan(sm);
      return { offset: 0, ramp: K, dur: Math.max(0.3, dur - lag), _m28: true };
    }
    function k(S, t) {
      const P = (S._sm28 ||= plan(S.shot.stage.slowmo)); let v = 0;
      for (const w of P.W) {
        if (!w.look) continue;
        const tOut = w.hasRamp ? w.ts1 : w.t3;
        const u = t < w.t0 || t > tOut ? 0 : t < w.t1 ? (t - w.t0) / Math.max(1e-3, w.t1 - w.t0) : t <= w.t2 ? 1 : 1 - (t - w.t2) / Math.max(1e-3, tOut - w.t2);
        v = Math.max(v, smooth(clamp(u, 0, 1)));
      }
      return v;
    }
    const push = (st) => { const w = wins(st.slowmo)[0]; return w ? +w.push || 0 : 0; };
    function zoom(S, st, t, smk) {
      const P = (S._sm28 ||= plan(st.slowmo));
      if (!P.W.some((w) => w.hasRamp)) return smk > 0 ? 1 + push(st) * smk : 0;
      let dz = 0;
      for (const w of P.W) {
        const tOut = w.hasRamp ? w.ts1 : w.t3;
        const uSm = t < w.t0 || t > tOut ? 0 : t < w.t1 ? (t - w.t0) / Math.max(1e-3, w.t1 - w.t0) : t <= w.t2 ? 1 : 1 - (t - w.t2) / Math.max(1e-3, tOut - w.t2);
        const uBk = w.burst > 1.001 && t >= w.tb0 && t <= w.t1 ? (t < w.tb1 ? (t - w.tb0) / Math.max(1e-3, w.tb1 - w.tb0) : t <= w.t0 ? 1 : 1 - (t - w.t0) / Math.max(1e-3, w.t1 - w.t0)) : 0;
        dz += (+w.push || 0) * smooth(clamp(uSm, 0, 1)) - (+w.pull || 0) * smooth(clamp(uBk, 0, 1));
      }
      return Math.abs(dz) > 1e-4 ? 1 + dz : 0;
    }
    function look(S, kk, t) {
      const cam = S.cam; if (!cam || !cam.style || !cam.parentNode) return;
      if (S._smF0 === undefined) S._smF0 = cam.style.filter || "";
      const P = (S._sm28 ||= plan(S.shot.stage.slowmo));
      if (!P.W.some((w) => w.hasRamp)) {
        if (!S._smV && kk > 0) { const v = document.createElement("div"); v.className = "h2smo"; v.setAttribute("style", "position:absolute;left:0;top:0;width:1920px;height:1080px;pointer-events:none;opacity:0;background:radial-gradient(ellipse 72% 76% at 50% 50%, rgba(0,0,0,0) 46%, rgba(6,10,16,0.72) 100%);"); cam.parentNode.appendChild(v); S._smV = v; }
        if (S._smV) S._smV.style.opacity = kk.toFixed(3);
        cam.style.filter = kk > 0.001 ? `${S._smF0 ? S._smF0 + " " : ""}contrast(${(1 + 0.14 * kk).toFixed(3)}) saturate(${(1 - 0.22 * kk).toFixed(3)})` : S._smF0;
        return;
      }
      let knee = 0, lns = 0;
      if (t != null) for (const w of P.W) {
        if (!w.look) continue;
        if (w.burst > 1.25 && t >= w.t0 && t <= w.t1 + 0.05) {
          const u = t <= w.t1 ? (t - w.t0) / Math.max(1e-3, w.t1 - w.t0) : 1 - (t - w.t1) / 0.05;
          knee = Math.max(knee, clamp(u, 0, 1));
        }
        if (w.lines && t >= w.tb0 && t <= w.t1) {
          const u = t < w.tb1 ? (t - w.tb0) / Math.max(1e-3, w.tb1 - w.tb0) : t <= w.t0 ? 1 : 1 - (t - w.t0) / Math.max(1e-3, w.t1 - w.t0);
          lns = Math.max(lns, clamp(u, 0, 1));
        }
      }
      if (!S._smV && kk > 0) { const v = document.createElement("div"); v.className = "h2smo"; v.setAttribute("style", "position:absolute;left:0;top:0;width:1920px;height:1080px;pointer-events:none;opacity:0;background:radial-gradient(ellipse 72% 76% at 50% 50%, rgba(0,0,0,0) 46%, rgba(6,10,16,0.72) 100%);"); cam.parentNode.appendChild(v); S._smV = v; }
      if (S._smV) S._smV.style.opacity = kk.toFixed(3);
      if (lns > 0.02) {
        if (!S._smL) {
          const ns = "http://www.w3.org/2000/svg", svg = document.createElementNS(ns, "svg");
          svg.setAttribute("viewBox", "0 0 1920 1080"); svg.setAttribute("class", "h2sml");
          svg.setAttribute("style", "position:absolute;left:0;top:0;width:1920px;height:1080px;pointer-events:none;opacity:0;");
          const polys = [];
          for (let i = 0; i < 22; i++) {
            const p = document.createElementNS(ns, "polygon");
            p.setAttribute("fill", i % 3 === 0 ? "#f5f8ff" : "#0d1117");
            svg.appendChild(p); polys.push(p);
          }
          cam.parentNode.appendChild(svg); S._smL = { svg, polys };
        }
        const f = Math.floor((t || 0) * 30 + 1e-6), r = rng(hash("sml:" + (S.shot && S.shot.id) + ":" + f));
        S._smL.svg.style.opacity = (0.55 * lns).toFixed(3);
        for (let i = 0; i < S._smL.polys.length; i++) {
          const ang = (i / S._smL.polys.length) * Math.PI * 2 + (r() - 0.5) * 0.22;
          const ca = Math.cos(ang), sa = Math.sin(ang), nx = -sa, ny = ca;
          const rIn = 540 + 210 * r(), rOut = 980 + 240 * r(), hw = 1.6 + 2.8 * r();
          const x0 = 960 + ca * rOut * 1.12, y0 = 560 + sa * rOut * 0.68;
          const x1 = 960 + ca * rIn * 1.12, y1 = 560 + sa * rIn * 0.68;
          S._smL.polys[i].setAttribute("points", `${(x0 + nx * hw).toFixed(1)},${(y0 + ny * hw).toFixed(1)} ${(x0 - nx * hw).toFixed(1)},${(y0 - ny * hw).toFixed(1)} ${x1.toFixed(1)},${y1.toFixed(1)}`);
          S._smL.polys[i].setAttribute("opacity", (i % 3 === 0 ? 0.72 : 0.58 * (0.5 + 0.5 * r())).toFixed(2));
        }
      } else if (S._smL) S._smL.svg.style.opacity = "0";
      const ct = 1 + 0.14 * kk + 0.10 * knee, stt = 1 - 0.22 * kk, br = 1 + 0.03 * knee;
      cam.style.filter = (kk > 0.001 || knee > 0.001) ? `${S._smF0 ? S._smF0 + " " : ""}contrast(${ct.toFixed(3)}) saturate(${stt.toFixed(3)})${knee > 0.005 ? ` brightness(${br.toFixed(3)})` : ""}` : S._smF0;
    }
    return { time, plan, k, push, zoom, look, CURVES };
  })();
  // ---- motion 28 PLATE PARALLAX (2026-11-21; 2026-11-27 safety + accuracy pass): the painted plate gets depth as the camera moves.
  // Gate: cast / stage motion ≥ 28 AND depth map (`plate-depth.mjs` → `<id>__kmap.png`) AND moving camera (clamped to the plate) AND
  // no `follow` / `look` / `flash` AND only FREE objects AND not a warp-prone plate / shot (stairs, painted bars / mesh / railings,
  // ladders / climbs — auto-off unless forced). Control:
  //   - `plates_meta[plate].parallax`: false = off for every shot on this plate · true = bypass plate-geometry auto-off · number = default gain · { gain?, focus?, force? }
  //   - `stage.parallax`: false = off · true = force on (even on stairs / bars / non-free objects) · number = gain · { gain?, focus?, force? }
  // Defaults: gain 0.45 outdoors, 0.28 indoors (`plates_meta.indoor === true`). Focus anchors on foreground living humans (70th pct
  // scale, never pulled away by far hordes); actors/crowds/objects use their own ground scale `(x, y, gid)` clamped to [-0.9, 1.6] and
  // ±70 px; `fg` cut-outs read their median depth directly from `__kmap.png` inside `f.poly` so near walls / bars never double.
  // Guide: guide/camera-depth.md; maps: pipeline/h2/plate-depth.mjs.
  const PLX28 = (() => {
    const FREE = new Set(["gunfire", "bullet_hit", "vehicle", "tractor", "bike", "precip", "prop", "smoke", "sparks", "embers", "path_fire", "bonfire", "fire", "glow", "fog_bank", "ringwaves", "explosion", "splash", "flies"]);
    const STAIR_ID = /(?:^|_)(stair|flight|tier\d|catwalk)/i;
    const SEE_KIND = /^(fence_chain|fence_bars|gate|barrier|ladder)$/;
    const BAR_FG = /(?:^|_)(bars?|grate|grille|rail(?:ing|s)?|cage|mesh|fence_?bars?|gate_?mesh)(?:$|_|\d)/i;
    const VS = "attribute vec2 a; varying vec2 v; void main(){ v = vec2(a.x * 0.5 + 0.5, 0.5 - a.y * 0.5); gl_Position = vec4(a, 0.0, 1.0); }";
    const FS = "precision highp float; uniform sampler2D uP; uniform sampler2D uK; uniform vec4 uBox; uniform vec2 uD; uniform vec2 uC; uniform float uM; uniform float uG; uniform float uSF; uniform float uL0; uniform float uL1; uniform float uLim; varying vec2 v;" +
      "float kAt(vec2 q){ vec2 uv = clamp((q - uBox.xy) / uBox.zw, 0.0, 1.0); float t = texture2D(uK, uv).r; return exp2(mix(uL0, uL1, t)) * 100.0 / uSF - 1.0; }" +
      "void main(){ vec2 p = uBox.xy + v * uBox.zw; vec2 q = p; vec2 lo = (p - uBox.xy) * 0.92; vec2 hi = (uBox.xy + uBox.zw - p) * 0.92; for (int i = 0; i < 4; i++) { float k = clamp(kAt(q), -0.9, 1.6); vec2 d = uG * k * (uM * (q - uC) - uD); d = clamp(d, vec2(-uLim), vec2(uLim)); d = clamp(d, -hi, lo); q = p - d; } gl_FragColor = texture2D(uP, clamp((q - uBox.xy) / uBox.zw, 0.0, 1.0)); }";
    function clampCam(S, c) {
      const ext = plateExt(S), z = Math.max(zMinExt(ext), (c && c.z) || 1);
      const X0 = -1920 * ext[0] + 960 / z, X1 = 1920 * (1 + ext[2]) - 960 / z;
      const Y0 = -1080 * ext[1] + 540 / z, Y1 = 1080 * (1 + ext[3]) - 540 / z;
      return { x: clamp(c.x, X0, X1), y: clamp(c.y, Y0, Y1), z };
    }
    function camAt(C, t, dur, S) { // the planned camera (no fx), as renderShot computes it
      if (C.keys && C.keys.length) { const K = C.keys; let a = K[0], b = K[0]; for (let i = 0; i < K.length; i++) if (t >= K[i][0]) { a = K[i]; b = K[i + 1] || K[i]; } const u = b === a ? 0 : EASE[C.ease || "inOut"](clamp((t - a[0]) / Math.max(0.01, b[0] - a[0]), 0, 1)); return { x: lerp(a[1][0], b[1][0], u), y: lerp(a[1][1], b[1][1], u), z: lerp(a[1][2] || 1, b[1][2] || 1, u) }; }
      if (C.frame) { const f = (S._frame ||= frameCam(S, C)), u = EASE[C.ease || "inOut"](dur ? clamp(t / dur, 0, 1) : 0); return { x: lerp(f[0][0], f[1][0], u), y: lerp(f[0][1], f[1][1], u), z: lerp(f[0][2], f[1][2], u) }; }
      if (C.from) { const u = EASE[C.ease || "none"](dur ? clamp(t / dur, 0, 1) : 0), a = C.from, b = C.to || C.from; return { x: lerp(a[0], b[0], u), y: lerp(a[1], b[1], u), z: lerp(a[2] || 1, b[2] || 1, u) }; }
      return { x: 960, y: 540, z: 1 };
    }
    function plateRisk(S, pm) {
      const st = S.shot.stage || {};
      const gs = (pm.grounds || []).concat(st.grounds || []);
      if (gs.some((g) => g && (g.steps > 0 || STAIR_ID.test(String(g.id || ""))))) return "stairs";
      const obsOf = (o) => (Array.isArray(o) ? o : o && typeof o === "object" ? Object.values(o) : []);
      const obs = obsOf(pm.obstacles).concat(obsOf(st.obstacles));
      if (obs.some((o) => o && (o.see_through === true || typeof o.see_through === "string" || (o.see_through !== false && SEE_KIND.test(String(o.kind || "")))))) return "bars_or_ladder";
      const fgs = S.fg || ((pm.fg || []).filter((f) => !(st.fgOff || []).includes(f.id)).concat(st.fg || []));
      if (fgs.some((f) => f && BAR_FG.test(String(f.id || "")))) return "bars_fg";
      const hasClimb = (list) => (list || []).some((a) => a && (a.do || []).some((q) => q && (q.climb || q.cross || (q.go && (/^climb/.test(String(q.go.gait || "")) || /^climb/.test(String(q.go.cycle || "")))))));
      if (hasClimb(st.actors) || hasClimb(S.list)) return "climb";
      return null;
    }
    function focusScale(S, pm, P, PM) {
      const fy = (P && Number.isFinite(P.focus)) ? P.focus : (PM && Number.isFinite(PM.focus)) ? PM.focus : null;
      if (fy != null) return 100 * scaleAt(S.plate, fy);
      const list = (S.list && S.list.length ? S.list : (S.shot.stage && S.shot.stage.actors) || []).filter((a) => a && Number.isFinite(a.y) && !a.ride && !a.hidden);
      const scOf = (a) => 100 * scaleAt(S.plate, a.y, a.x, a.ground || null);
      const humans = list.filter((a) => a.spec ? (a.spec.kind !== "zombie" && a.spec.kind !== "animal") : !/^z\d|^zombie|^animal:/.test(String(a.who || "")));
      const pool = (humans.length ? humans : list).map(scOf).filter(Number.isFinite).sort((p, q) => p - q);
      const midWalk = Array.isArray(pm.walk) ? 100 * scaleAt(S.plate, (pm.walk[1] + pm.walk[3]) / 2) : null;
      if (!pool.length) return midWalk || 100 * scaleAt(S.plate, 860);
      // 70th percentile anchors on the foreground group so far hordes / distant figures never pull focus away and double near walls
      const s = pool[Math.floor((pool.length - 1) * 0.7)];
      return midWalk ? Math.max(s, midWalk * 0.65) : s;
    }
    function want(S) {
      const off = (reason) => { S._plxInfo = { on: false, reason }; return null; };
      const st = S.shot.stage || {}, P = st.parallax, c = window.H2_DATA && window.H2_DATA.cast;
      if (P === false) return off("shot_off");
      if (!((c && c.motion >= 28) || st.motion >= 28)) return off("motion");
      const pm = plateMeta(S.plate) || {}, PM = pm.parallax;
      if (!pm.depth || !Array.isArray(pm.ground)) return off("no_map");
      const C = st.cam || {}; if (C.follow || (st.look && st.look !== "none") || (st.flash && st.flash.length)) return off("cam_or_look");
      const shotForce = P === true || !!(P && P.force);
      const plateForce = PM === true || !!(PM && PM.force);
      if (PM === false && !shotForce) return off("plate_off");
      if (!shotForce && !plateForce) { const rk = plateRisk(S, pm); if (rk) return off(rk); }
      if (!shotForce && (st.objects || []).some((o) => !FREE.has(o.type))) return off("non_free_obj");
      const dur = (st.time && st.time.dur) || S.shotDur || 4;
      const c0 = clampCam(S, camAt(C, 0, dur, S)), c1 = clampCam(S, camAt(C, dur, dur, S));
      let moved = Math.hypot(c1.x - c0.x, c1.y - c0.y) >= 4 || Math.abs(c1.z / c0.z - 1) >= 0.008;
      let maxZ = Math.max(c0.z, c1.z);
      if (C.keys && C.keys.length) for (const k of C.keys) {
        const ck = clampCam(S, { x: (k[1] && k[1][0]) ?? 960, y: (k[1] && k[1][1]) ?? 540, z: (k[1] && k[1][2]) || 1 });
        maxZ = Math.max(maxZ, ck.z);
        if (!moved && (Math.hypot(ck.x - c0.x, ck.y - c0.y) >= 4 || Math.abs(ck.z / c0.z - 1) >= 0.008)) moved = true;
      }
      if (!moved) return off("still_cam");
      const sF = focusScale(S, pm, P, PM);
      const baseG = typeof P === "number" ? P : (P && Number.isFinite(P.gain)) ? P.gain : typeof PM === "number" ? PM : (PM && Number.isFinite(PM.gain)) ? PM.gain : (pm.indoor === true ? 0.28 : 0.45);
      let g = Math.max(0, baseG);
      if (g < 0.005) return off("zero_gain");
      // the painted margin the move leaves at the frame edges (the plate image round the view, both ends of the move): a near thing
      // (k ≤ 1.6) is never pulled in from beyond the image — the gain drops until it fits (floor min(g, 0.2); the shader squeezes the rest)
      { const e = plateExt(S), bx = [-1920 * e[0], -1080 * e[1], 1920 * (1 + e[2]), 1080 * (1 + e[3])];
        const mg = Math.min(...[c0, c1].flatMap((cc) => [cc.x - 960 / cc.z - bx[0], bx[2] - (cc.x + 960 / cc.z), cc.y - 540 / cc.z - bx[1], bx[3] - (cc.y + 540 / cc.z)]));
        const need = 1.6 * (Math.hypot(c1.x - c0.x, c1.y - c0.y) + Math.abs(c1.z / c0.z - 1) * 960);
        if (need > 1 && g * need > mg) g = Math.max(Math.min(g, 0.2), Math.min(g, mg / need)); }
      S._plxInfo = { on: true, reason: "on", gain: g, sF };
      return { c0, maxZ, sF, g, d: pm.depth };
    }
    // ONE WebGL context for the whole page (Chrome keeps ≈ 16; an episode has dozens of moving shots): it draws into its own canvas,
    // each shot copies the result into its 2-D canvas; plate textures live in a small LRU (a lost context = the flat plate)
    const G = { cv: null, gl: null, U: null, tex: new Map(), dead: false };
    function glInit() {
      if (G.gl || G.dead) return !!G.gl;
      try {
        const cv = document.createElement("canvas"), gl = cv.getContext("webgl", { preserveDrawingBuffer: true, premultipliedAlpha: false, antialias: false, alpha: false });
        if (!gl) { G.dead = true; return false; }
        const sh = (type, src) => { const q = gl.createShader(type); gl.shaderSource(q, src); gl.compileShader(q); if (!gl.getShaderParameter(q, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(q)); return q; };
        const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
        if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
        gl.useProgram(pr);
        const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
        const loc = gl.getAttribLocation(pr, "a"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
        const U = {}; for (const n of ["uP", "uK", "uBox", "uD", "uC", "uM", "uG", "uSF", "uL0", "uL1", "uLim"]) U[n] = gl.getUniformLocation(pr, n);
        gl.uniform1i(U.uP, 0); gl.uniform1i(U.uK, 1);
        cv.addEventListener("webglcontextlost", () => { G.dead = true; G.gl = null; G.tex.clear(); });
        Object.assign(G, { cv, gl, U }); return true;
      } catch (e) { G.dead = true; return false; }
    }
    function texFor(key, img, ki) { // [plate texture, depth texture] for this plate image (LRU of 4)
      const gl = G.gl; let T = G.tex.get(key);
      if (!T) {
        const mk = (src) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); return t; };
        const p = mk(img), k = mk(ki);
        if (gl.getError() !== gl.NO_ERROR) { gl.deleteTexture(p); gl.deleteTexture(k); return null; } // check once on upload, never every frame
        T = { p, k }; G.tex.set(key, T);
        while (G.tex.size > 4) { const [k0, T0] = G.tex.entries().next().value; gl.deleteTexture(T0.p); gl.deleteTexture(T0.k); G.tex.delete(k0); }
      } else { G.tex.delete(key); G.tex.set(key, T); } // most recent last
      return T;
    }
    function setup(S) {
      try {
        if (typeof WebGLRenderingContext === "undefined" || !S.cam || !S.cam.querySelector) return null;
        const W = want(S); if (!W) return null;
        const img = S.cam.querySelector(".h2plate"); if (!img) return null;
        // the depth map: a static <img class="h2kmap"> that build.mjs / preview.mjs put next to the plate (the renderer waits for it
        // like any asset); none → no parallax (a map loaded late would switch the effect on mid-shot)
        const ki = S.cam.querySelector(".h2kmap"); if (!ki) return null;
        const cv = document.createElement("canvas"), ctx = cv.getContext("2d"); if (!ctx) return null;
        cv.className = "h2plx"; cv.setAttribute("data-layout-allow-overflow", ""); cv.setAttribute("style", (img.getAttribute("style") || "") + ";position:absolute;opacity:0;pointer-events:none;");
        if (!/left:/.test(img.getAttribute("style") || "")) { cv.style.left = "-7.5px"; cv.style.top = "0px"; cv.style.width = "1935px"; cv.style.height = "1080px"; }
        img.parentNode.insertBefore(cv, img.nextSibling);
        return { ...W, cv, ctx, img, ki, ready: false, wraps: new Map(), fgK: new Map(), on: false, lastSig: null };
      } catch (e) { return null; }
    }
    function ready(X) {
      if (X.dead || !glInit()) return false;
      const ok = (i) => i.complete && i.naturalWidth > 0; if (!ok(X.img) || !ok(X.ki)) return false;
      if (!X.ready) {
        const st = X.img.style, num = (v, d) => (v && /px$/.test(v) ? parseFloat(v) : d); // the box (stage px) from the img's own style
        X.box = [num(st.left, -7.5), num(st.top, 0), num(st.width, 1935), num(st.height, 1080)];
        // cap canvas to rendered pixel density (5% supersampling headroom) so 2K–3.5K plates don't waste fillrate/RAM at zoom ≤ 1.1
        const sc = Math.min(1, Math.max(0.5, (X.maxZ || 1) * 1.05) * Math.max(X.box[2] / Math.max(1, X.img.naturalWidth), X.box[3] / Math.max(1, X.img.naturalHeight)));
        X.cv.width = Math.max(1, Math.min(X.img.naturalWidth, Math.round(X.img.naturalWidth * sc)));
        X.cv.height = Math.max(1, Math.min(X.img.naturalHeight, Math.round(X.img.naturalHeight * sc)));
        X.key = X.img.getAttribute("src") || S_KEY(X); X.ready = true; X.lastSig = null;
      }
      return true;
    }
    const S_KEY = (X) => String(X.box);
    function affineK(X, k) { const gk = X.g * clamp(k, -0.9, 1.6); return { s: 1 + gk * X.M, tx: -gk * (X.M * X.C[0] + X.D[0]), ty: -gk * (X.M * X.C[1] + X.D[1]) }; }
    // the shift of a thing standing at (x, z) on ground gid (or known pixel height sPx): p → σ·p + τ, clamped to the shader's k range
    function affine(S, X, z, x, gid, sPx) { if (!X.on || (!Number.isFinite(z) && !Number.isFinite(sPx))) return null; const sc = Number.isFinite(sPx) ? sPx : 100 * scaleAt(S.plate, z, x, gid); return affineK(X, sc / X.sF - 1); }
    // the depth k the shader gives the plate at stage point (x, y), read from the same depth map on the CPU (one read per shot,
    // seek-safe). Fix 2026-11-22: a lamp `glow` / a `fire` sits ON a painted feature (window, roof, car) — the ground model of its
    // base line gave it the wrong depth and it slid off that feature during a move. null = the map cannot be read.
    function mapK(X, x, y) {
      if (X.kmS === undefined) {
        X.kmS = null;
        try {
          const ki = X.ki, w = Math.min(ki.naturalWidth, 512), h = Math.max(1, Math.round((w * ki.naturalHeight) / Math.max(1, ki.naturalWidth)));
          const c = document.createElement("canvas"); c.width = w; c.height = h; const cx = c.getContext("2d");
          cx.drawImage(ki, 0, 0, w, h); X.kmS = { w, h, d: cx.getImageData(0, 0, w, h).data };
        } catch (e) { X.kmS = null; }
      }
      const M = X.kmS; if (!M || !Number.isFinite(x) || !Number.isFinite(y)) return null;
      const u = clamp((x - X.box[0]) / X.box[2], 0, 1), v = clamp((y - X.box[1]) / X.box[3], 0, 1);
      const t = M.d[4 * (Math.min(M.h - 1, Math.round(v * (M.h - 1))) * M.w + Math.min(M.w - 1, Math.round(u * (M.w - 1))))] / 255;
      const L0 = X.d.L0 ?? -5, L1 = X.d.L1 ?? 3;
      return clamp((Math.pow(2, L0 + (L1 - L0) * t) * 100) / X.sF - 1, -0.9, 1.6);
    }
    function ptInPoly(px, py, poly) {
      let inside = false;
      for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1];
        if (((yi > py) !== (yj > py)) && (px < ((xj - xi) * (py - yi)) / (yj - yi) + xi)) inside = !inside;
      }
      return inside;
    }
    // 2026-11-27 fix (E039 27:43 doubling): an `fg` plate cut-out IS a piece of the painted plate, so sample its median depth directly
    // from `__kmap.png` over interior points of `f.poly` (cached once per shot) instead of extrapolating `scaleAt(f.z)` (which blows up
    // on sort-order hacks like z = 1081 / 2000 or disagrees with the depth AI)
    function fgDepthK(S, X, f) {
      if (X.fgK.has(f)) return X.fgK.get(f);
      const poly = f && Array.isArray(f.poly) && f.poly.length >= 3 ? f.poly : null;
      let res = null;
      if (poly) {
        let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, sx = 0, sy = 0;
        for (const p of poly) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); sx += p[0]; sy += p[1]; }
        const cx = sx / poly.length, cy = sy / poly.length;
        const ks = []; let mx = 0, my = 0, n = 0;
        for (const u of [0.15, 0.35, 0.5, 0.65, 0.85]) for (const v of [0.15, 0.35, 0.5, 0.65, 0.85]) {
          const px = x0 + (x1 - x0) * u, py = y0 + (y1 - y0) * v;
          if (!ptInPoly(px, py, poly)) continue;
          const k = mapK(X, px, py);
          if (k != null) { ks.push(k); mx += px; my += py; n++; }
        }
        if (!ks.length) { // ultra-thin sliver (e.g. 4 px bar): sample centroid + inset vertices
          const kc = mapK(X, cx, cy); if (kc != null) { ks.push(kc); mx += cx; my += cy; n++; }
          for (let i = 0; i < Math.min(poly.length, 6); i++) { const px = lerp(poly[i][0], cx, 0.2), py = lerp(poly[i][1], cy, 0.2), k = mapK(X, px, py); if (k != null) { ks.push(k); mx += px; my += py; n++; } }
        }
        if (ks.length) { ks.sort((a, b) => a - b); res = { a: [mx / n, my / n], k: ks[Math.floor(ks.length / 2)] }; }
        else res = { a: [cx, cy], k: clamp((100 * scaleAt(S.plate, clamp(f.z, 0, 1080), cx)) / X.sF - 1, -0.9, 1.6) };
      }
      X.fgK.set(f, res);
      return res;
    }
    // the shift of a thing pinned to plate point a (depth from the map), the shader's own rule and ±70 px limit, scaled about a
    function setAt(g, X, a, k) {
      const gk = X.g * clamp(k, -0.9, 1.6), s = 1 + gk * X.M;
      const dx = clamp(gk * (X.M * (a[0] - X.C[0]) - X.D[0]), -70, 70), dy = clamp(gk * (X.M * (a[1] - X.C[1]) - X.D[1]), -70, 70);
      setW(g, { s, tx: a[0] + dx - s * a[0], ty: a[1] + dy - s * a[1] });
    }
    function wrap(S, X, g) { let w = X.wraps.get(g); if (!w) { w = el("g", { class: "h2plxw" }, null); X.wraps.set(g, w); } if (g.parentNode !== w) w.appendChild(g); return w; }
    function setW(w, a) { if (!a || (Math.abs(a.s - 1) < 1e-5 && Math.abs(a.tx) < 0.01 && Math.abs(a.ty) < 0.01)) w.removeAttribute("transform"); else w.setAttribute("transform", `translate(${a.tx.toFixed(2)},${a.ty.toFixed(2)}) scale(${a.s.toFixed(5)})`); }
    function draw(X) {
      try {
        const gl = G.gl; if (!gl || gl.isContextLost()) return false;
        const sig = `${X.D[0].toFixed(2)},${X.D[1].toFixed(2)},${X.M.toFixed(5)},${X.C[0].toFixed(1)},${X.C[1].toFixed(1)}`;
        if (X.lastSig === sig) return true;
        if (G.cv.width !== X.cv.width || G.cv.height !== X.cv.height) { G.cv.width = X.cv.width; G.cv.height = X.cv.height; }
        gl.viewport(0, 0, G.cv.width, G.cv.height);
        const T = texFor(X.key, X.img, X.ki), U = G.U;
        if (!T) return false;
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, T.p); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, T.k);
        gl.uniform4f(U.uBox, ...X.box); gl.uniform1f(U.uL0, X.d.L0 ?? -5); gl.uniform1f(U.uL1, X.d.L1 ?? 3); gl.uniform1f(U.uSF, X.sF); gl.uniform1f(U.uG, X.g); gl.uniform1f(U.uLim, 70);
        gl.uniform2f(U.uD, X.D[0], X.D[1]); gl.uniform2f(U.uC, X.C[0], X.C[1]); gl.uniform1f(U.uM, X.M);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        X.ctx.drawImage(G.cv, 0, 0);
        X.lastSig = sig;
        return true;
      } catch (e) { X.dead = true; return false; } // a tainted image (file://) or a lost context: the plain plate
    }
    function frame(S, cB) {
      const X = S._plx; if (!X) return;
      X.D = [cB.x - X.c0.x, cB.y - X.c0.y]; X.M = cB.z / X.c0.z - 1; X.C = [cB.x, cB.y];
      X.on = ready(X) && draw(X);
      if (!X.on) { X.cv.style.opacity = "0"; X.img.style.visibility = ""; }
      else { X.cv.style.opacity = "1"; X.img.style.visibility = "hidden"; }
      for (const it of S._plxSort || []) {
        if (!X.on) { setW(it.w, null); continue; }
        if (it.fg) {
          const info = fgDepthK(S, X, it.fg);
          if (info) setAt(it.w, X, info.a, info.k);
          else setW(it.w, affine(S, X, clamp(it.z, 0, 1080)));
          continue;
        }
        const py = it.py ?? it.z;
        const sc = Number.isFinite(it.sPx) ? it.sPx : Number.isFinite(py) ? 100 * scaleAt(S.plate, py, it.px, it.gid) : null;
        if (sc == null) { setW(it.w, null); continue; }
        const k = clamp(sc / X.sF - 1, -0.9, 1.6);
        if (Number.isFinite(it.px) && Number.isFinite(py)) setAt(it.w, X, [it.px, py], k);
        else setW(it.w, affineK(X, k));
      }
      // non-sortable floor fires + actor-followed glows / ringwaves track their depth plane
      for (const ob of S.objs || []) {
        if (ob.sortable || !ob.g || ob.o.hud) continue;
        const o = ob.o;
        if ((o.type === "fire" || (o.type === "glow" && !o.follow)) && Number.isFinite(o.x) && Number.isFinite(o.y)) {
          const k = X.on ? mapK(X, o.x, o.y) : null;
          if (k != null) setAt(ob.g, X, [o.x, o.y], k);
          else setW(ob.g, o.type === "fire" ? affine(S, X, o.y, o.x, o.ground) : null);
        } else if ((o.type === "glow" || o.type === "ringwaves") && o.follow) {
          const A = S.actors && S.actors[o.follow];
          if (A && A.cur && Number.isFinite(A.cur.y)) {
            const sPx = Number.isFinite(A.cur.rideS || A.cur.sNow) ? 100 * (A.cur.rideS || A.cur.sNow) : null;
            if (X.on && Number.isFinite(A.cur.x)) setAt(ob.g, X, [A.cur.x, A.cur.y], clamp((sPx ?? 100 * scaleAt(S.plate, A.cur.y, A.cur.x, A.cur.ground)) / X.sF - 1, -0.9, 1.6));
            else setW(ob.g, affine(S, X, A.cur.y, A.cur.x, A.cur.ground, sPx));
          }
        }
      }
    }
    function dispose(S) {
      const X = S && S._plx;
      if (!X) return;
      if (X.cv) { X.cv.width = 0; X.cv.height = 0; if (X.cv.parentNode) X.cv.parentNode.removeChild(X.cv); }
      if (X.img) X.img.style.visibility = "";
      if (X.wraps) X.wraps.clear();
      if (X.fgK) X.fgK.clear();
      S._plx = null; S._plxSort = null;
    }
    const api = { setup, frame, wrap, dispose, FREE, want, clampCam, plateRisk };
    HOOKS.onFrame("plx28_frame", (S, t, z, cB28) => { if (cB28) frame(S, cB28); }, 30);
    HOOKS.onUnmount("plx28_dispose", dispose, 10);
    return api;
  })();