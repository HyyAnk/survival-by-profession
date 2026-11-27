// H2 — MASTER TAKE (owner 2026-11-27): one continuous same-plate scene authored as ONE H2Stage spanning multiple consecutive shots.
// Instead of authoring N separate ~4 s stages and patching cuts with carry.mjs (which resets gait phase, eases stop-start, drifts
// coordinates and drops zombies), a part file or fight fragment puts the full scene timeline on the first shot:
//   { id: "sh_s2_040", take: ["sh_s2_040", "sh_s2_041", ..., "sh_s2_047"], stage: { plate, cam: { keys }, actors, objects }, sfx? }
// Follower shots may be omitted or written as light stubs { id: "sh_s2_045", takeOf: "sh_s2_040", sfx?, fx?, focus?, motion?, marks?, foley? }.
//
// Pipeline contract:
//   1. expandTakes(shots, byId)  — expands every master shot into per-shot entries with stage.vseed = masterId,
//      stage.time = { offset, dur }, stage.take = { master, idx, count, offset, dur, ids }, and splits master sfx cues into each shot's
//      local [0, sDur) window. Every existing per-shot tool (foley, stills, framing, preview, shots.json) works unchanged.
//   2. collapseTakes(shots)      — for whole-stage analyzers (validate, fight-read, action-detail, fight-tempo, reach-check, threat-check,
//      nan-scan), collapses each expanded take back to ONE shot entry covering [start, start + dur] on the natural 0..dur stage clock
//      (skipping idx > 0) so checks run once across the continuous scene without false cross-cut or truncation artifacts.
//   3. masterStageForRender(st)  — strips the identity time window { offset: 0, dur } on idx === 0 so build.mjs mounts ONE single
//      <div class="h2shot"> DOM node spanning the entire take duration with zero remount seam.

const clone = (v) => (v == null ? v : JSON.parse(JSON.stringify(v)));
const r3 = (v) => Math.round(v * 1000) / 1000;

export function isTakeFollower(s) {
  return !!(s && s.stage && s.stage.take && s.stage.take.idx > 0);
}

export function isTakeMaster(s) {
  return !!(s && s.stage && s.stage.take && s.stage.take.idx === 0);
}

export function sameTake(a, b) {
  return !!(a && b && a.stage && b.stage && a.stage.take && b.stage.take && a.stage.take.master === b.stage.take.master);
}

/**
 * Expand master-take shots (`take: [id0, id1, ...]`) and merge any follower stubs (`takeOf: id0`)
 * into full per-shot objects with `stage.time = { offset, dur }`, `stage.vseed`, and `stage.take`.
 * Shots without `take` / `takeOf` pass through untouched.
 */
export function expandTakes(shots, byId = {}) {
  if (!Array.isArray(shots) || !shots.length) return shots || [];
  const stubs = new Map();
  for (const s of shots) {
    if (s && s.takeOf && !s.stage) stubs.set(s.id, s);
  }
  const claimed = new Set();
  const out = [];
  for (const s of shots) {
    if (!s) continue;
    if (s.takeOf && !s.stage) continue; // merged into its master below (or kept if orphan)
    if (Array.isArray(s.take) && s.take.length > 1 && s.stage) {
      const ids = s.take;
      const metas = ids.map((id) => byId[id] || (id === s.id ? s : null));
      if (metas.some((m) => !m || m.start == null || m.end == null)) {
        out.push(s);
        continue;
      }
      const t0 = metas[0].start;
      const t1 = metas[metas.length - 1].end;
      const totalDur = Math.max(0.5, r3(t1 - t0));
      const masterSfx = Array.isArray(s.sfx) ? s.sfx : [];
      const baseStage = clone(s.stage);
      delete baseStage.take;
      if (!baseStage.vseed) baseStage.vseed = s.id;

      // Split master-level SFX cues by stage-clock timestamp `at` into the matching follower shot's local [0, sDur) window.
      const buckets = ids.map(() => []);
      for (const raw of masterSfx) {
        const c = typeof raw === "string" ? { name: raw, at: 0 } : { ...raw };
        const at = typeof c.at === "string" && /^-?[\d.]+%$/.test(c.at)
          ? (parseFloat(c.at) / 100) * totalDur
          : (typeof c.at === "number" ? c.at : 0);
        let bi = ids.length - 1;
        for (let k = 0; k < ids.length; k++) {
          const w0 = metas[k].start - t0;
          const w1 = metas[k].end - t0;
          if (at < w1 - 1e-4 || k === ids.length - 1) { bi = k; break; }
          if (at >= w0 - 1e-4 && at < w1) { bi = k; break; }
        }
        const off = metas[bi].start - t0;
        buckets[bi].push({ ...c, at: Math.max(0, r3(at - off)) });
      }

      for (let k = 0; k < ids.length; k++) {
        const id = ids[k];
        const m = metas[k];
        const stub = k > 0 ? (stubs.get(id) || {}) : {};
        claimed.add(id);
        const offset = Math.max(0, r3(m.start - t0));
        const st = clone(baseStage);
        st.time = { ...(baseStage.time || {}), offset, dur: totalDur };
        st.take = { master: s.id, idx: k, count: ids.length, offset, dur: totalDur, ids: [...ids] };

        const mergedSfx = [...buckets[k], ...(Array.isArray(stub.sfx) ? stub.sfx : [])];
        const entry = {
          ...(byId[id] || {}),
          ...(k === 0 ? s : stub),
          id,
          stage: st,
        };
        delete entry.take;
        delete entry.takeOf;
        if (mergedSfx.length) entry.sfx = mergedSfx;
        else if (k === 0 && s.sfx) delete entry.sfx;
        out.push(entry);
      }
      continue;
    }
    out.push(s);
  }
  // Keep any orphan stubs (e.g. partial --shots filter without the master) untouched
  for (const s of shots) {
    if (s && s.takeOf && !s.stage && !claimed.has(s.id)) out.push(s);
  }
  return out;
}

/**
 * Collapse expanded Master Take shots back to ONE continuous shot per take (at idx === 0, end = start + take.dur,
 * natural stage clock 0..take.dur with `stage.time` stripped) so whole-stage analyzers check the entire take once.
 */
export function collapseTakes(shots) {
  if (!Array.isArray(shots) || !shots.length) return shots || [];
  const out = [];
  const seenMasters = new Map(); // master id → the collapsed entry
  for (const s of shots) {
    const tk = s && s.stage && s.stage.take;
    if (!tk || !tk.master) {
      out.push(s);
      continue;
    }
    if (seenMasters.has(tk.master)) {
      // round 3: every shot of the take is listed on the collapsed entry, so a gate can name the shot a problem falls in (takeIdAt)
      seenMasters.get(tk.master).takeShots.push({ id: s.id, off: tk.offset || 0, start: s.start, end: s.end, clause: s.clause || s.narration || "" });
      continue;
    }
    const st = { ...s.stage };
    // Strip the take window `time` if it's purely the take's { offset, dur } (no speed/ramp/hold)
    if (st.time && st.time.speed == null && !st.time.ramp && !st.time.hold) delete st.time;
    const t0 = (s.start ?? 0) - (tk.offset || 0);
    const e = { ...s, start: r3(t0), end: r3(t0 + tk.dur), dur: tk.dur, stage: st, takeShots: [{ id: s.id, off: tk.offset || 0, start: s.start, end: s.end, clause: s.clause || s.narration || "" }] };
    seenMasters.set(tk.master, e);
    out.push(e);
  }
  for (const e of seenMasters.values()) { e.takeShots.sort((a, b) => a.off - b.off); e.takeClause = e.takeShots.map((x) => x.clause).filter(Boolean).join(" "); }
  return out;
}

/**
 * round 3 (2026-11-27): the id of the shot of a collapsed take that stage time `t` falls in (the shot's own id outside a take).
 * Gates that check a collapsed take report a problem against the shot the viewer sees it in.
 */
export function takeIdAt(s, t) {
  const L = s && s.takeShots;
  if (!L || !L.length || !Number.isFinite(+t)) return s && s.id;
  let id = L[0].id;
  for (const x of L) if (+t >= x.off - 1e-4) id = x.id;
  return id;
}

/**
 * round 3 (2026-11-27): the gates' one entry point — part-file shots merged over shots.json (hand-authored `take` arrays expanded with
 * the plan's timing), then every take collapsed to ONE shot on its own 0..dur clock. Shots without a take pass through untouched.
 * `byId` = shots.json entries by id (start / end of the follower shots a hand-authored take names).
 */
export function takeView(shots, byId = {}) {
  return collapseTakes(expandTakes(shots || [], byId));
}

/**
 * Strip the identity `stage.time = { offset: 0, dur }` on a merged master take `<div class="h2shot">` in build.mjs
 * so `renderShot` runs directly on native continuous time `0..dur` with zero warp overhead or remount seam.
 */
export function masterStageForRender(st) {
  if (!st || !st.take || st.take.idx !== 0) return st;
  const out = { ...st };
  if (out.time && !out.time.offset && out.time.speed == null && !out.time.ramp && !out.time.hold) {
    delete out.time;
  }
  return out;
}
