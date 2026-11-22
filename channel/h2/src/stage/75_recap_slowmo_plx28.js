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
      if (st.slowmo) S._smPush = smk > 0 ? 1 + SLOWMO28.push(st) * smk : 0;
      try { renderShot(S, st.time ? warp(st.time, tc) : tc, gt == null ? gt : gt - (t - tc)); } finally { S._Rin = false; S.dur = d0; }
      if (st.slowmo && SLOWMO28) try { SLOWMO28.look(S, smk); } catch (e) { /* validator DOM */ }
      if (C) try { if (cold) applyCold(S, C, t); else apply(S, C, t); } catch (e) { /* validator DOM */ }
    }
    return { warp, render, BAR, coldClock: (st, S, t) => { const C = conf(st); return C && C.kind === "cold" ? coldClock(C, S, t) : t; } };
  })();
  // ---- H2-E033 engine pass R END
  // ---- motion 28 (2026-11-21, owner: "make the videos more gripping") — SLOW MOTION on a key beat. Any motion level (opt-in field).
  // stage.slowmo = { at, dur? (0.6), rate? (0.3), ease? (0.15), push? (0.05), look? (true) } | [ … ] (≤ 2 per shot, apart)
  //   at / dur = STAGE seconds (the clock every step is written in) of the stretch played slowly: the shot clock reaches `at` with a
  //   ramp down of `ease` s, plays dur / rate shot seconds at `rate`, then ramps back up. The shot keeps its length (the voice): the
  //   stage clock ends dur × (1 / rate − 1) + ease × (1 − rate) s EARLIER — leave that much quiet tail in the plan (validate warns).
  //   Compiled at mount into stage.time { ramp, dur } (pass R's warp: walks, rounds, crowds, camera keys all slow as one piece).
  //   look: the picture leans in (`push` × zoom), contrast up, colour down a little, a soft dark vignette — all eased with the ramp.
  //   h2-merge re-times the shot's SFX `at` (written on the STAGE clock) through the warp and adds a whoosh in / a release out
  //   (`sfx: false` on the window = none). pipeline/h2/slowmo.mjs = the same maths for the tools. Guide: guide/camera-depth.md.
  const SLOWMO28 = (() => {
    const wins = (sm) => (Array.isArray(sm) ? sm : [sm]).filter((q) => q && Number.isFinite(+q.at)).map((q) => ({ at: +q.at, dur: Math.max(0.05, +(q.dur ?? 0.6)), rate: clamp(+(q.rate ?? 0.3), 0.08, 0.9), r: clamp(+(q.ease ?? 0.15), 0.04, 0.6), push: q.push ?? 0.05, look: q.look !== false })).sort((a, b) => a.at - b.at).slice(0, 2);
    function plan(sm) { // → [{ …win, t0 (shot s the ramp down starts), t1 (slow from), t2 (slow until), t3 (back to 1) }], lag
      const out = []; let lag = 0, last = 0;
      for (const q of wins(sm)) {
        const t1 = q.at + lag + (q.r * (1 - q.rate)) / 2, t0 = t1 - q.r;
        if (t0 < last - 1e-6) continue; // overlaps the window before: dropped (validate warns)
        const t2 = t1 + q.dur / q.rate, t3 = t2 + q.r;
        out.push({ ...q, t0: Math.max(0, t0), t1, t2, t3 }); last = t3;
        lag += q.r * (1 - q.rate) + q.dur * (1 / q.rate - 1);
      }
      return { W: out, lag };
    }
    function time(sm, dur) {
      const { W, lag } = plan(sm), K = [[0, 1]];
      for (const w of W) K.push([w.t0, 1], [w.t1, w.rate], [w.t2, w.rate], [w.t3, 1]);
      return { offset: 0, ramp: K, dur: Math.max(0.3, dur - lag), _m28: true };
    }
    function k(S, t) {
      const P = (S._sm28 ||= plan(S.shot.stage.slowmo)); let v = 0;
      for (const w of P.W) { if (!w.look) continue; const u = t < w.t0 || t > w.t3 ? 0 : t < w.t1 ? (t - w.t0) / Math.max(1e-3, w.t1 - w.t0) : t <= w.t2 ? 1 : 1 - (t - w.t2) / Math.max(1e-3, w.t3 - w.t2); v = Math.max(v, smooth(clamp(u, 0, 1))); }
      return v;
    }
    const push = (st) => { const w = wins(st.slowmo)[0]; return w ? +w.push || 0 : 0; };
    function look(S, kk) {
      const cam = S.cam; if (!cam || !cam.style || !cam.parentNode) return;
      if (S._smF0 === undefined) S._smF0 = cam.style.filter || "";
      if (!S._smV && kk > 0) { const v = document.createElement("div"); v.className = "h2smo"; v.setAttribute("style", "position:absolute;left:0;top:0;width:1920px;height:1080px;pointer-events:none;opacity:0;background:radial-gradient(ellipse 72% 76% at 50% 50%, rgba(0,0,0,0) 46%, rgba(6,10,16,0.72) 100%);"); cam.parentNode.appendChild(v); S._smV = v; }
      if (S._smV) S._smV.style.opacity = kk.toFixed(3);
      cam.style.filter = kk > 0.001 ? `${S._smF0 ? S._smF0 + " " : ""}contrast(${(1 + 0.14 * kk).toFixed(3)}) saturate(${(1 - 0.22 * kk).toFixed(3)})` : S._smF0;
    }
    return { time, plan, k, push, look };
  })();
  // ---- motion 28 PLATE PARALLAX (2026-11-21): the painted plate gets depth as the camera moves. Gate: cast / stage motion ≥ 28 AND
  // the plate has a depth map (pipeline/h2/plate-depth.mjs → h2/plates/<id>__kmap.png = figure height per pixel, calibrated to the
  // measured ground) AND the camera moves (from → to, frame, keys; not `follow`) AND every object of the shot is a free one
  // (gunfire, rounds, vehicles, smoke …: nothing drawn to match a painted feature — doors, screens, plate twins stay exact) AND no
  // look / flash. `stage.parallax`: false = off · true = on even with other objects · number = gain (0.45) · { gain?, focus? (y) }.
  // A truck / pan by Δ moves a thing at depth k (= its figure height ÷ the focus height − 1) by −gain·k·Δ more than the focus plane;
  // a push-in (zoom × m) spreads it by gain·k·(m − 1) about the frame centre — near things sweep past, far ones lag. The focus plane
  // (k = 0) sits at the actors' feet (median of their start y), so the people the shot is about never slide. Drawn in WebGL (a
  // canvas over the plate img, seek-safe: a pure function of the camera); occluders, actors, crowd members and sortable objects are
  // moved by the same rule at their foot line (one wrapper <g> each). No WebGL / no map / a load error: the shot renders as before.
  // Guide: guide/camera-depth.md; maps: pipeline/h2/plate-depth.mjs.
  const PLX28 = (() => {
    const FREE = new Set(["gunfire", "bullet_hit", "vehicle", "tractor", "bike", "precip", "prop", "smoke", "sparks", "embers", "path_fire", "bonfire", "fire", "glow", "fog_bank", "ringwaves", "explosion", "splash", "flies"]);
    const VS = "attribute vec2 a; varying vec2 v; void main(){ v = vec2(a.x * 0.5 + 0.5, 0.5 - a.y * 0.5); gl_Position = vec4(a, 0.0, 1.0); }";
    const FS = "precision highp float; uniform sampler2D uP; uniform sampler2D uK; uniform vec4 uBox; uniform vec2 uD; uniform vec2 uC; uniform float uM; uniform float uG; uniform float uSF; uniform float uL0; uniform float uL1; uniform float uLim; varying vec2 v;" +
      "float kAt(vec2 q){ vec2 uv = clamp((q - uBox.xy) / uBox.zw, 0.0, 1.0); float t = texture2D(uK, uv).r; return exp2(mix(uL0, uL1, t)) * 100.0 / uSF - 1.0; }" +
      "void main(){ vec2 p = uBox.xy + v * uBox.zw; vec2 q = p; vec2 lo = (p - uBox.xy) * 0.92; vec2 hi = (uBox.xy + uBox.zw - p) * 0.92; for (int i = 0; i < 4; i++) { float k = clamp(kAt(q), -0.9, 1.6); vec2 d = uG * k * (uM * (q - uC) - uD); d = clamp(d, vec2(-uLim), vec2(uLim)); d = clamp(d, -hi, lo); q = p - d; } gl_FragColor = texture2D(uP, clamp((q - uBox.xy) / uBox.zw, 0.0, 1.0)); }";
    function camAt(C, t, dur, S) { // the planned camera (no fx), as renderShot computes it
      if (C.keys && C.keys.length) { const K = C.keys; let a = K[0], b = K[0]; for (let i = 0; i < K.length; i++) if (t >= K[i][0]) { a = K[i]; b = K[i + 1] || K[i]; } const u = b === a ? 0 : EASE[C.ease || "inOut"](clamp((t - a[0]) / Math.max(0.01, b[0] - a[0]), 0, 1)); return { x: lerp(a[1][0], b[1][0], u), y: lerp(a[1][1], b[1][1], u), z: lerp(a[1][2] || 1, b[1][2] || 1, u) }; }
      if (C.frame) { const f = (S._frame ||= frameCam(S, C)), u = EASE[C.ease || "inOut"](dur ? clamp(t / dur, 0, 1) : 0); return { x: lerp(f[0][0], f[1][0], u), y: lerp(f[0][1], f[1][1], u), z: lerp(f[0][2], f[1][2], u) }; }
      if (C.from) { const u = EASE[C.ease || "none"](dur ? clamp(t / dur, 0, 1) : 0), a = C.from, b = C.to || C.from; return { x: lerp(a[0], b[0], u), y: lerp(a[1], b[1], u), z: lerp(a[2] || 1, b[2] || 1, u) }; }
      return { x: 960, y: 540, z: 1 };
    }
    function want(S) {
      const st = S.shot.stage || {}, P = st.parallax, c = window.H2_DATA && window.H2_DATA.cast;
      if (P === false || !((c && c.motion >= 28) || st.motion >= 28)) return null;
      const pm = plateMeta(S.plate) || {}; if (!pm.depth || !Array.isArray(pm.ground)) return null;
      const C = st.cam || {}; if (C.follow || (st.look && st.look !== "none") || (st.flash && st.flash.length)) return null;
      if (P !== true && !(P && P.force) && (st.objects || []).some((o) => !FREE.has(o.type))) return null;
      const dur = (st.time && st.time.dur) || S.shotDur || 4, c0 = camAt(C, 0, dur, S), c1 = camAt(C, dur, dur, S);
      if (Math.hypot(c1.x - c0.x, c1.y - c0.y) < 4 && Math.abs(c1.z / c0.z - 1) < 0.008 && !(C.keys && C.keys.length > 2)) return null;
      let maxZ = Math.max(c0.z, c1.z);
      if (C.keys && C.keys.length) for (const k of C.keys) maxZ = Math.max(maxZ, (k[1] && k[1][2]) || 1);
      const ys = (st.actors || []).filter((a) => Number.isFinite(a.y) && !a.ride && !a.hidden).map((a) => a.y).sort((p, q) => p - q);
      const fy = (P && Number.isFinite(P.focus)) ? P.focus : ys.length ? ys[Math.floor(ys.length / 2)] : Array.isArray(pm.walk) ? (pm.walk[1] + pm.walk[3]) / 2 : 860;
      let g = typeof P === "number" ? P : (P && P.gain) ?? 0.45;
      // the painted margin the move leaves at the frame edges (the plate image round the view, both ends of the move): a near thing
      // (k ≤ 1.6) is never pulled in from beyond the image — the gain drops until it fits (floor 0.2; the shader squeezes the rest)
      { const e = plateExt(S), bx = [-1920 * e[0], -1080 * e[1], 1920 * (1 + e[2]), 1080 * (1 + e[3])];
        const mg = Math.min(...[c0, c1].flatMap((c) => [c.x - 960 / c.z - bx[0], bx[2] - (c.x + 960 / c.z), c.y - 540 / c.z - bx[1], bx[3] - (c.y + 540 / c.z)]));
        const need = 1.6 * (Math.hypot(c1.x - c0.x, c1.y - c0.y) + Math.abs(c1.z / c0.z - 1) * 960);
        if (need > 1 && g * need > mg) g = Math.max(0.2, Math.min(g, mg / need)); }
      return { c0, maxZ, sF: 100 * scaleAt(S.plate, fy), g, d: pm.depth };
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
        return { ...W, cv, ctx, img, ki, ready: false, wraps: new Map(), on: false, lastSig: null };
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
    // the shift of a thing standing at foot line z: p → σ·p + τ
    function affine(S, X, z) { if (!X.on || !Number.isFinite(z)) return null; const k = (100 * scaleAt(S.plate, z)) / X.sF - 1, gk = X.g * k; return { s: 1 + gk * X.M, tx: -gk * (X.M * X.C[0] + X.D[0]), ty: -gk * (X.M * X.C[1] + X.D[1]) }; }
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
    // the shift of a thing pinned to plate point a (depth from the map), the shader's own rule and ±70 px limit, scaled about a
    function setAt(g, X, a, k) {
      const gk = X.g * k, s = 1 + gk * X.M;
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
      for (const it of S._plxSort || []) setW(it.w, affine(S, X, it.z));
      // non-sortable floor fires + actor-followed glows / ringwaves track their depth plane
      for (const ob of S.objs || []) {
        if (ob.sortable || !ob.g || ob.o.hud) continue;
        const o = ob.o;
        if ((o.type === "fire" || (o.type === "glow" && !o.follow)) && Number.isFinite(o.x) && Number.isFinite(o.y)) {
          const k = X.on ? mapK(X, o.x, o.y) : null;
          if (k != null) setAt(ob.g, X, [o.x, o.y], k);
          else setW(ob.g, o.type === "fire" ? affine(S, X, o.y) : null);
        } else if ((o.type === "glow" || o.type === "ringwaves") && o.follow) { const A = S.actors && S.actors[o.follow]; if (A && A.cur && Number.isFinite(A.cur.y)) setW(ob.g, affine(S, X, A.cur.y)); }
      }
    }
    function dispose(S) {
      const X = S && S._plx;
      if (!X) return;
      if (X.cv) { X.cv.width = 0; X.cv.height = 0; if (X.cv.parentNode) X.cv.parentNode.removeChild(X.cv); }
      if (X.img) X.img.style.visibility = "";
      if (X.wraps) X.wraps.clear();
      S._plx = null; S._plxSort = null;
    }
    const api = { setup, frame, wrap, dispose, FREE };
    HOOKS.onFrame("plx28_frame", (S, t, z, cB28) => { if (cB28) frame(S, cB28); }, 30);
    HOOKS.onUnmount("plx28_dispose", dispose, 10);
    return api;
  })();