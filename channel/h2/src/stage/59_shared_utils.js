
  // ---- small helpers shared by the set-piece modules (debt pass 3, 2026-11-23: they were copied word for word into 60b and 60c)
  const H2S_UTIL = {
    // a value or a keyframe track at t: true / false = 1 / 0, a number as is, [[t, v], …] eased
    kv: (v, t, d0) => (v == null ? d0 : v === true ? 1 : v === false ? 0 : typeof v === "number" ? v : keyAt(v, t, d0)),
    tlist: (v) => (v == null ? [] : Array.isArray(v) ? v : [v]),
    // an object's figure scale: its own `s`, else the plate's scale at its foot line × its `scale`
    sOf: (o, S, y) => o.s || scaleAt(S.plate, y ?? o.y) * (o.scale || 1),
    // an object that sorts with the figures from its first draw on (unless it lies in the back layer)
    adopt(E, o, S) { if (E._ad || !S) return; E._ad = true; if (o.layer === "back") return; const ob = S.objs.find((x) => x.E === E); if (ob) ob.sortable = true; },
    toFront(g, o) { const S = o._stage; if (S && S.front && g.parentNode !== S.front) S.front.appendChild(g); },
  };
