  // ---- motion 31 pass: ATMOSPHERIC DEPTH TINT (stage, 2026-11-22; the handheld drift was removed 2026-11-23) — gated:
  // cast / stage motion ≥ 31, or opt-in at any motion level via `stage.atmos`.
  //  1. ATMOSPHERIC DEPTH TINT (`stage.atmos`): softens far actors & crowd members toward the plate's ambient air colour. How far =
  //     DEPTH in the plate (2026-11-23): the figure's ground scale ÷ the plate's near foot line (`ground`'s bigger size) — none at
  //     ≥ 0.7, full at ≤ 0.2 — so a wide shot no longer tints its foreground cast (they are < 230 px on screen there). A stage that
  //     writes `near` / `far` (px) or a plate with no `ground` keeps the old screen-height rule (230 px → 50 px), via 3 shared single-primitive <feColorMatrix> filters (alpha = 1, zero ghosting, zero
  //     conflict with thermal / silhouette / M29 rim lights). `stage.atmos: false` = off; string = hex colour; `{ color?, strength?,
  //     near?, far? }` = tuned.
  //  2. (REMOVED 2026-11-23, owner: "camera rung và nghiêng trong chiến đấu ... không hợp lý, bỏ") — the organic handheld micro-drift +
  //     micro-roll (`cam.handheld`) is gone: no shot shakes or tilts from it any more, at any motion level; a written `cam.handheld`
  //     (H2-E040's parts) is ignored. Camera shake stays only where a plan writes it (fx.shake / hitshake on collapses, cam.roll).
  let H2_M31 = null;
  {
    const M31 = (S) => { const c = window.H2_DATA && window.H2_DATA.cast, st = S && S.shot && S.shot.stage; return !!((c && c.motion >= 31) || (st && st.motion >= 31)); };
    const hexRGB = (c) => { const m = /^#?([0-9a-f]{6})$/i.exec(String(c || "").trim()); if (!m) return null; const v = parseInt(m[1], 16); return [v >> 16, (v >> 8) & 255, v & 255]; };
    function atmosColor(S, raw) {
      if (typeof raw === "string") { const rgb = hexRGB(raw); if (rgb) return { rgb, defStr: 0.34 }; }
      if (raw && typeof raw === "object" && raw.color) { const rgb = hexRGB(raw.color); if (rgb) return { rgb, defStr: 0.34 }; }
      const st = S.shot.stage || {};
      const fog = S.objs.find((ob) => ob.o && ob.o.type === "fog_bank" && ob.o.color);
      if (fog) { const rgb = hexRGB(fog.o.color); if (rgb) return { rgb, defStr: 0.38 }; }
      const pl = String(S.plate || "").toLowerCase(), lt = String(st.light || "").toLowerCase();
      const night = lt === "night" || lt === "dark" || /(night|dark|_off\b)/.test(pl);
      const dusk = !night && (lt === "dusk" || lt === "dawn" || lt === "evening" || /(dusk|dawn|evening)/.test(pl));
      const fire = S.objs.some((ob) => ob.o && (ob.o.type === "bonfire" || ob.o.type === "fire" || ob.o.type === "path_fire"));
      let base = night ? [46, 59, 78] : dusk ? [106, 102, 114] : [157, 170, 184];
      let defStr = night ? 0.28 : dusk ? 0.32 : 0.36;
      if (fire) base = night ? [86, 65, 56] : dusk ? [126, 98, 84] : [150, 138, 125];
      if (st.tint && st.tint.color) {
        const tr = hexRGB(st.tint.color);
        if (tr) base = base.map((v, i) => Math.round(v * 0.55 + tr[i] * 0.45));
      }
      return { rgb: base, defStr };
    }
    function atmosCfg(S) {
      if (S._at31 !== undefined) return S._at31;
      const st = S.shot.stage || {}, raw = st.atmos;
      if (raw === false || st.look === "thermal") return (S._at31 = null);
      if (raw === undefined && !M31(S)) return (S._at31 = null);
      const { rgb, defStr } = atmosColor(S, raw);
      const o = raw && typeof raw === "object" ? raw : {};
      const str = clamp(typeof raw === "number" ? raw : (o.strength ?? defStr), 0, 0.72);
      if (str < 0.02) return (S._at31 = null);
      const near = o.near ?? 230, far = o.far ?? 50;
      const pg = ((data().plates || {})[S.plate] || {}).ground;
      const sRef = o.near == null && o.far == null && Array.isArray(pg) && pg.length >= 2 ? Math.max(...pg.map((q) => +q[1] || 0)) / 100 : 0;
      const D = S.sinkDefs || (S.sinkDefs = el("defs", {}, S.svg));
      const uid = String((S.root && S.root.id) || S.shot.id || "s").replace(/[^a-zA-Z0-9_-]/g, "");
      const ids = [""];
      const [ar, ag, ab] = rgb.map((v) => v / 255);
      for (const [idx, frac] of [[1, 0.38], [2, 0.68], [3, 1.0]]) {
        const k = str * frac, c = 1 - k, id = `at31_${uid}_${idx}`;
        const f = el("filter", { id, x: "-15%", y: "-10%", width: "130%", height: "120%", "color-interpolation-filters": "sRGB" }, D);
        const m = [
          c.toFixed(4), 0, 0, (k * ar).toFixed(4), 0,
          0, c.toFixed(4), 0, (k * ag).toFixed(4), 0,
          0, 0, c.toFixed(4), (k * ab).toFixed(4), 0,
          0, 0, 0, 1, 0,
        ].join(" ");
        el("feColorMatrix", { type: "matrix", values: m }, f);
        ids.push(`url(#${id})`);
      }
      return (S._at31 = { ids, near, far, sRef });
    }
    function atmos31(S, z) {
      const A = atmosCfg(S);
      if (!A) return;
      const apply = (F) => {
        if (!F || !F.g || !F._xy || F.g.getAttribute("opacity") === "0") return;
        const cur = F.g.getAttribute("filter") || "";
        if (cur && !/^url\(#at31_/.test(cur)) return;
        const u = A.sRef > 0 ? clamp((0.7 - F._xy[3] / A.sRef) / 0.5, 0, 1) // depth in the plate (zoom-free)
          : clamp((A.near - 100 * F._xy[3] * z) / Math.max(1, A.near - A.far), 0, 1); // screen height (px)
        const b = u < 0.2 ? 0 : u < 0.5 ? 1 : u < 0.8 ? 2 : 3;
        const want = A.ids[b];
        if (want === cur) return;
        if (want) F.g.setAttribute("filter", want);
        else F.g.removeAttribute("filter");
      };
      for (const ac of S.list) if (ac.F && ac.cur && !ac.cur.hidden) apply(ac.F);
      for (const cw of S.crowds) for (const m of cw.m || []) if (m && m.F) apply(m.F);
    }
    H2_M31 = { atmos: atmos31 };
    HOOKS.onFrame("m31_atmos", (S, t, z) => atmos31(S, z), 20);
  }
  window.H2Stage = { FIRE, DOWN, STRIKE, segment, mountShot, renderShot, scaleAt, OBJ, BIKE, TRACTOR, VEH, BOAT, TRAIN, CARRY, trainDebug, warp: H2R.warp, shotTimes, fireKind, hooks: HOOKS }; // warp: H2-E037 pass C4 (tools map a warped stage's clock); shotTimes / fireKind: pipeline/h2/foley.mjs (auto foley, 2026-11-22)