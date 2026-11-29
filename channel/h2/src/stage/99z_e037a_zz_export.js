  // ================================================================ H2-E037 pass A — export (foley / tools): H2Stage.E037A
  // events(S) → [{ T (stage s), g (foley kit group), why, x?, dur? }] for pipeline/h2/foley.mjs; CODE37 = the shared signal code (pass B too).
  window.H2Stage.E037A = {
    events(S) { const out = []; for (const f of [E37A.liftEvents, E37A.baleEvents, E37A.lightEvents, E37A.floodEvents, E37A.bitsEvents]) if (f) try { out.push(...f(S)); } catch (e) { /* a broken opt-in field must not stop foley */ } return out; },
    CODE: CODE37, X: E37A,
  };
  window.H2Stage.CODE37 = CODE37;
