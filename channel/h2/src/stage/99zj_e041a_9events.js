  // ================================================================ H2-E041 ENGINE PASS A · events export (2026-12-01, no motion level)
  // H2Stage.E041A.events(S) → every foley event of the pass (meal carts, turbulence, the cabin kit, the smoke-crawl steps): { T, g, x, vol,
  // why, key? }; pipeline/h2/foley.mjs hears them (groups in pipeline/foley-kit.mjs). Only the pass's own object types / steps / blocks make
  // events, so an older shot hears nothing new.
  {
    const E41 = (window.H2Stage.__E41A = window.H2Stage.__E41A || { fns: [] });
    window.H2Stage.E041A = {
      events(S) { const out = []; for (const f of E41.fns) { try { out.push(...(f(S) || [])); } catch (e) { /* a broken collector must not stop the foley */ } } return out.sort((a, b) => a.T - b.T); },
      cart: E41.cart, turb: E41.turb,
    };
  }
  // ---- H2-E041 pass A · events export END
