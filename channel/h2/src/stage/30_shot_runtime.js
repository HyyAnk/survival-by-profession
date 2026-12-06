  // ---------------------------------------------------------------- one shot
  // M13 (motion 13): an object's `region` written as a box [x0, y0, x1, y1] (4 numbers) is read as that rectangle's polygon — every
  // object that takes a `region` outline (mullions, plate_fade, plate_patch …) used to draw NaN paths from it (E036 sh_s4_014)
  function normRegions13(st) {
    for (const o of st.objects || []) if (o && Array.isArray(o.region) && o.region.length === 4 && o.region.every((v) => typeof v === "number" && Number.isFinite(v))) { const [x0, y0, x1, y1] = o.region; o.region = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]; }
  }
  // times may be written as "40%" of the shot (survives re-timing when the voice changes length)
  function pct(node, dur) {
    if (Array.isArray(node)) return node.map((v) => pct(v, dur));
    if (node && typeof node === "object") { const o = {}; for (const k in node) o[k] = pct(node[k], dur); return o; }
    if (typeof node === "string" && /^-?[\d.]+%$/.test(node)) return (parseFloat(node) / 100) * dur;
    return node;
  }
  // H2-E037 pass C4 (2026-11-19; guide/set-pieces.md "Cold open" — same stage, same fight): every SHOT-ID seed (motion-8 blow variants /
  // wind-ups / set-ups, rest shapes, crowd arrows / blades, the figures' blink / sweat / sink / idle offsets) reads seedId(shot) =
  // stage.vseed || shot.vseed || shot.id. A copy of another shot (cold-open / recap-import write `stage.vseed: "<source shot id>"`) draws
  // the source's fight frame for frame; DOM ids still use the shot id. No vseed = the shot id = unchanged.
  const seedId = (shot) => (shot ? String((shot.stage && shot.stage.vseed) || shot.vseed || shot.id) : "");
  function mountShot(root, shot, dur) {
    if (shot.stage && shot.stage.slowmo && !shot.stage.time) shot = { ...shot, stage: { ...shot.stage, time: SLOWMO28.time(shot.stage.slowmo, dur || 4) } }; // motion 28: slow motion = a stage-clock warp (any level, opt-in)
    shot = { ...shot, stage: pct(shot.stage, (shot.stage.time && shot.stage.time.dur) || dur || 4) }; // H2-E033 R: a warped stage's "%" = of its own clock
    const S = { shot, plate: shot.stage.plate, actors: {}, list: [], crowds: [], objs: [], shotDur: dur || 4, seed: seedId(shot) };
    const st = shot.stage;
    if (H.MATRIX) H.MATRIX._shot14 = !!(st && st.motion >= 14); // M14: a shot of its own at motion 14 (an older episode's re-staged fight)
    if (H.MATRIX) H.MATRIX._shot15 = !!(st && st.motion >= 15); // M15: the rig's motion-15 weapons (wrench) for a shot of its own at 15
    { // motion 32: the fire extinguisher kit — the matrix family `ext` (rig) + the plan's extinguisher handling normalised (EXT32S)
      const c32 = window.H2_DATA && window.H2_DATA.cast; S.m32 = !!((c32 && c32.motion >= 32) || (st && st.motion >= 32));
      if (H.MATRIX) H.MATRIX._shot32 = S.m32;
      S.m36 = !!((c32 && c32.motion >= 36) || (st && st.motion >= 36)); // motion 36: the extinguisher fixes + a blow at a body already down (DEAD36)
      if (S.m32) EXT32S.norm(st, S.m36);
      S.m33 = !!((c32 && c32.motion >= 33) || (st && st.motion >= 33)); if (H.MATRIX) H.MATRIX._shot33 = S.m33; // motion 33: fight accuracy (M33S)
      S.m34 = !!((c32 && c32.motion >= 34) || (st && st.motion >= 34)); // motion 34: living gunmen (GUN34, a mount pre hook)
      S.m35 = !!((c32 && c32.motion >= 35) || (st && st.motion >= 35)); // motion 35: hand to hand (HAND35, a mount pre hook)
      // motion 37 and up: ONE flag per level, S.m37 … S.m99 (infra pass 2026-11-24) — a new pass reads S.m<n> and adds nothing here;
      // what each level turns on: channel/h2/motion_levels.txt (take a number with pipeline/h2/motion-level.mjs reserve)
      for (let n = 37; n <= 99; n++) S["m" + n] = !!((c32 && c32.motion >= n) || (st && st.motion >= n));
      if (H.MATRIX) H.MATRIX._shot37 = S.m37;
    }
    S.m15 = M15cast() || !!(st && st.motion >= 15); // M15: decided here, kept on the shot (S.m15) and its actors (A._m15)
    S.m17 = M17cast() || !!(st && st.motion >= 17); // M17 fire pass: decided here, read by objects (o._stage.m17), burning actors and crowds
    S.m18 = M18cast() || !!(st && st.motion >= 18); // M18 action-detail pass (mass kills + fights, 2026-11-19): decided here, read via o._stage.m18 / crowd C._m18 / A._m18
    if (M13()) { STAGE_GROUNDS = st.grounds || null; normRegions13(st); } // M13: mount-time sizes (strikes, rounds, reach) on the shot's own grounds; region boxes
    const cam = root.querySelector(".h2cam"), svg = root.querySelector(".h2svg");
    S.cam = cam; S.svg = svg;
    if (st.tint) { const tn = root.querySelector(".h2tint"); if (tn) { tn.style.background = st.tint.color || "#06142a"; tn.style.opacity = st.tint.alpha ?? 0.35; S.tintEl = tn; const e = plateExt(S); if (e.some(Boolean)) { tn.style.left = `${-1920 * e[0]}px`; tn.style.top = `${-1080 * e[1]}px`; tn.style.width = `${1920 * (1 + e[0] + e[2])}px`; tn.style.height = `${1080 * (1 + e[1] + e[3])}px`; } } }
    // look "memory" (owner 2026-10-18): narration that comments, explains or remembers — NOT what is happening now —
    // must never look like the live story. Sepia, washed colour, dark vignette and a soft cream edge over the whole stage.
    if (st.look === "memory") {
      try {
        // stage.memoryFilter (H2-E037 weak-spot pass): a per-shot CSS filter instead of the default grade — e.g. a lighter sepia so a
        // clue colour (the orange wristbands) still reads; absent = the default grade, unchanged
        if (cam && cam.style) cam.style.filter = st.memoryFilter || "sepia(0.62) saturate(0.55) contrast(0.94) brightness(1.06)";
        const v = document.createElement("div");
        v.className = "h2memo";
        v.setAttribute("style", "position:absolute;left:0;top:0;width:1920px;height:1080px;pointer-events:none;box-shadow:inset 0 0 260px 90px rgba(40,24,8,0.78), inset 0 0 0 14px rgba(239,230,210,0.85);");
        cam.parentNode.appendChild(v);
      } catch (e) { /* validator DOM */ }
    }
    S.fgTint = [];
    const layer = (name) => el("g", { class: "h2-" + name }, svg);
    const back = layer("back"), crowdL = layer("crowd"), actL = layer("actors"), front = layer("front");
    S.back = back; S.actL = actL; S.front = front; S.flashEl = root.querySelector(".h2flash");
    try { const ws = root.querySelectorAll ? [...root.querySelectorAll(".h2flashwrap")] : []; S.flashEls = ws.map((w) => ({ el: w, img: w.querySelector("img"), f: (st.flash || [])[+w.getAttribute("data-k")] || {} })); } catch (e) { S.flashEls = []; }
    const holes = (st.actors || []).flatMap((a) => (a.do || []).filter((q) => q.emerge && q.emerge.hole).map((q) => ({ type: "floor_hole", actor: a.key || a.who.split("@")[0], at: q.t - 0.3, until: q.emerge.hole.until ?? 1e9, ...(typeof q.emerge.hole === "object" ? q.emerge.hole : {}) })));
    for (const a of st.actors || []) if ((a.do || []).some((q) => q.wall_out) && !(st.objects || []).some((o) => o.type === "wall_hole" && o.actor === (a.key || a.who.split("@")[0]))) holes.push({ type: "wall_hole", actor: a.key || a.who.split("@")[0] }); // wall kit
    (holes.length ? [...(st.objects || []), ...holes] : st.objects || []).forEach((o, k) => { const inActors = ["bike", "tractor", "vehicle", "hinge", "boat", "train", "mirror", "cablecar", "slidedoor", "handcart", "trolley", "robot_cam", "barrier", "fence", "shelf", "car_cabin"].includes(o.type) || o.layer === "actors"; const isFront = o.front ?? (o.type === "rope" || o.type === "water" || o.type === "pour" || o.type === "tap" || o.type === "sparks" || o.type === "impact" || o.type === "trail" || o.type === "glint" || o.type === "gunfire" || o.type === "bullet_hit" || o.type === "glass_burst" || o.type === "lightning"); const g = el("g", {}, isFront ? front : inActors ? null : back); o._stage = S; const ob = { o, g, E: OBJ[o.type].make(g, o, `${shot.id}o${k}`), sortable: inActors }; S.objs.push(ob); });
    for (const C of st.crowd || []) for (const W of C.kill ? (Array.isArray(C.kill) ? C.kill : [C.kill]) : []) if (W && W.arrow && W.arrow.fire && W.burn == null) W.burn = typeof W.arrow.fire === "object" ? W.arrow.fire : true; // archery 2026-11-23: a fire volley sets the wave alight
    (st.crowd || []).forEach((C, k) => S.crowds.push({ C, m: buildCrowd(crowdL, C, S.plate, k) }));
    if (S.m17) for (const cw of S.crowds) Object.defineProperty(cw.C, "_m17", { value: true, configurable: true }); // M17: burning members draw the mantle
    if (S.m18) for (const cw of S.crowds) Object.defineProperty(cw.C, "_m18", { value: true, configurable: true }); // M18: crowd kills / reactions of the action-detail pass
    // occluders: pieces of the plate itself (desk fronts, chairs, glass, a boat hull) cut by a polygon and sorted
    // with the actors by depth z (feet y): a figure whose feet are above z stands behind it. alpha < 1 = glass.
    // plates_meta[plate].fg = [{id, poly:[[x,y]…], z, alpha?, tint?}]; shot.stage.fg adds more, fgOff: ["id"] drops some.
    const off = new Set(st.fgOff || []);
    const fgs = ((plateMeta(S.plate).fg || []).filter((f) => !off.has(f.id))).concat(st.fg || []);
    const url = (data().plateUrl || "assets/img/h2/{id}.jpg").replace("{id}", S.plate);
    const defs = el("defs", {}, svg);
    S.fg = fgs.map((f, k) => {
      const id = `${shot.id.replace(/[^a-zA-Z0-9_-]/g, "")}fg${k}`;
      const cp = el("clipPath", { id }, defs);
      el("polygon", { points: f.poly.map((p) => p.join(",")).join(" ") }, cp);
      const g = el("g", { "clip-path": `url(#${id})`, opacity: f.alpha ?? 1 }, null);
      const img = el("image", { href: url, x: -7.5, y: 0, width: 1935, height: 1080, preserveAspectRatio: "none" }, g);
      if (f.tint) el("rect", { x: 0, y: 0, width: 1920, height: 1080, fill: f.tint, opacity: f.tintAlpha ?? 0.25 }, g);
      // the shot's own grade (night / memory tint) is an HTML layer under the svg: repeat it on the cut-out
      if (st.tint) S.fgTint.push(el("rect", { x: 0, y: 0, width: 1920, height: 1080, fill: st.tint.color || "#06142a", opacity: st.tint.alpha ?? 0.35 }, g));
      return { g, z: f.z, img, id: f.id, poly: f.poly };
    });
    const cast = data().cast, world = data().world;
    (st.actors || []).forEach((a, k) => {
      // A1 (engine pass 4, 2026-10-21): an anonymous person as a full actor — who: "generic" (+ seed) or "g<seed>" (the same
      // person as generic crowd member <seed>), with optional `dress: { hair, headwear, body, face, height }` (a grandfather in a
      // flat cap, a passer-by in a red coat). Only generic people take `dress`; the approved cast is never restyled in a shot.
      const gm = /^g(\d+)$/.exec(a.who || "");
      let spec;
      if (a.who === "generic" || gm) {
        spec = { ...generic(cast, gm ? +gm[1] : a.seed ?? 900 + k) };
        if (a.dress) for (const f of ["hair", "headwear", "body", "face", "height", "kind"]) if (a.dress[f] !== undefined) spec[f] = a.dress[f];
        spec.id = (a.key || a.who) + ":" + (gm ? gm[1] : a.seed ?? k);
      } else if (/^animal:/.test(a.who || "")) spec = { kind: "animal", species: String(a.who).slice(7).split("@")[0], ...(a.dress || {}), id: (a.key || a.who) + ":" + k }; // animals pass 1 (2026-11-23): an animal with no cast entry (`dress` = its look: color, headColor, mane, blaze, tack, height)
      else spec = resolve(cast, a.who, world, k);
      if (a.body_add || a.body_hide || (S.m55 && a.loadout)) spec = bodyEdit15(spec, a, S.m55); // H2-E037 pass C: one shot's own body items (add / hide), any motion level; H2-E045 pass E: actor `loadout` merged (m55)
      const key = a.key || a.who.split("@")[0];
      const F = figure(actL, spec, { tag: `:${S.seed}:${k}` });
      const A = { ...a, spec, F, key, phase: a.phase || 0 };
      if (S.m15) { Object.defineProperty(A, "_m15", { value: true }); Object.defineProperty(A, "_plate15", { value: S.plate }); } // M15
      { // ground-fight kit: `emerge.at` = a plates_meta holes / spots name (a hole / hatch painted in the plate): the actor stands on its lip
        const em = (A.do || []).find((q) => q.emerge && typeof q.emerge === "object" && typeof q.emerge.at === "string");
        if (em) { const pm = plateMeta(S.plate) || {}, h = (pm.holes || {})[em.emerge.at] || (pm.spots || {})[em.emerge.at]; const xy = Array.isArray(h) ? h : h && h.x != null ? [h.x, h.y] : null; if (xy) { A.x = xy[0]; A.y = xy[1]; } }
      }
      { const wo = (A.do || []).find((q) => q.wall_out); if (wo) { A._wo = wo; A._woG = wallGeom(S, A, wo.wall_out === true ? {} : wo.wall_out); } } // wall kit
      S.actors[key] = A; S.list.push(A);
      // follow / rope `actor` may name the variant id ("you@ear", "freya@rope"): alias it to the same actor (H2-E005)
      if (a.who && a.who !== key && !S.actors[a.who]) S.actors[a.who] = A;
    });
    // H2-E026: figures in a memory flash — stage.flash[k].actors = [{ who, x, y (the flash plate's coordinates), face?, pose? |
    // cycle?: { name, rate?, phase? }, view?, expr?, look?: [x, y], prop?, s? }] drawn on that flash's plate at its own ground
    // scale, moving with the flash camera, breathing and blinking (no steps). Flashes without `actors` are unchanged.
    (S.flashEls || []).forEach((fe, k) => {
      const FA = fe.f.actors; if (!FA || !FA.length || !fe.img) return;
      try {
        const sv = el("svg", { viewBox: "0 0 1920 1080", preserveAspectRatio: "none", width: 1935, height: 1080 });
        sv.setAttribute("style", "position:absolute;left:-7.5px;top:0;width:1935px;height:1080px;transform-origin:0 0;overflow:visible");
        fe.el.insertBefore(sv, fe.img.nextSibling);
        const G0 = plateMeta(fe.f.plate).ground || [[540, 160], [1080, 330]];
        fe.sv = sv;
        fe.figs = FA.map((a, j) => {
          const gm = /^g(\d+)$/.exec(a.who || "");
          const spec = a.who === "generic" || gm ? { ...generic(cast, gm ? +gm[1] : a.seed ?? 950 + j), id: "fl" + k + "_" + j } : resolve(cast, a.who, world, j);
          const s = a.s ?? Math.max(20, lerp(G0[0][1], G0[1][1], (a.y - G0[0][0]) / (G0[1][0] - G0[0][0] || 1))) / 100;
          return { a, spec, s, F: figure(sv, spec, { tag: `:${S.seed}:fl${k}:${j}` }) };
        });
      } catch (e) { fe.figs = null; }
    });
    if (M13()) for (const A of S.list) if (A.ride) { const ob = S.objs.find((x) => (x.o.type === "tractor" || x.o.type === "vehicle") && (A.ride === true || x.o.id === A.ride)); if (ob) Object.defineProperty(A, "_ride13", { value: { o: ob.o, plate: S.plate }, enumerable: false, configurable: true }); } // M13: riders aim from their seats
    HOOKS.runMount(S); // registered mount pre/post hooks across all engine passes
    if (H2_E024S) H2_E024S.addArchery(S); // H2-E024 archery: shoot steps, arrows → hits on their targets, stuck arrows, perches
    if (OBJ.__e38pre) OBJ.__e38pre(S); // H2-E038 pass A (opt-in): burn strikes → flame jets + target burns, pole holds, actor burns → steps
    if (OBJ.__e16pre) OBJ.__e16pre(S); // H2-E016 pass A (opt-in): a human strike with `miss` → no hit (+ a ring spark)
    expandHauls(S); // H2-E030 E: haul steps → the hauler's grip / lean_pull, the lifter's push
    expandFalls(S); // hero-down kit: `fall` steps → an alive fall onto the back / front, then the floor pose
    applyLevels(S); // motion 10 (combat levels): the level's tempo on every blow, an ORDINARY shooter's early rounds miss
    addFinishers(S); // motion 8 (fight variety): a body blow sets up some kills
    if (M14()) addSpaceKicks14(S); // M14: a kick that knocks a second dead one down (behind during a kill / the next one after it)
    if (M14()) for (const A of S.list) { let pT = -Infinity; for (const q of (A.do || []).filter((r) => r.strike).sort((a, b) => a.t - b.t)) { q.strike = kick14(S, A, q.t, q.strike, pT); pT = q.t; } } // M14: written kicks are knockdowns BEFORE the auto blows / stair pass read the target (knockAt)
    H2_E033F.pre(S); // 2F hook: tumbles that roll down a flight, strikes on a sloped ground (`slope_fix` / motion 11)
    if (S.m36) DEAD36.pre(S); // motion 36: a body killed earlier in the shot and struck again lies where it fell
    resolveAutoBlows(S); // fight matrix: strike `pose: "auto"` → the blow for the weapon in hand and the target's head height
    if (S.m33) M33S.place(S); // motion 33: a named weapon blow at a standing dead one is aimed and placed like `auto`
    if (S.m47 && INJ47) INJ47.afterAuto(S); // injury pass (motion 47, 99t_injury47.js): a kick / lunge picked for a fighter on a hurt leg → the written blow / a shove
    FIX18.afterAuto(S); // H2-E018 v13 fight fixes (99i, opt-in / exact): bayonet thrusts, fork fends, z_on_top targets, tiny goes, look_far walks
    if (H2_E026SW) H2_E026SW.pre(S); // H2-E026 sword kit: draw_sword / sheathe / blade_snap steps, sword smears
    if (H2_E029CQB) H2_E029CQB.pre(S); // H2-E029 CQB kit: knife / pistol draws, pump, dry fire, throw_over, drag, tumble knocks, blade strikes (hand, reach, turn)
    addStrikes(S); // COMBAT: strike / hit steps → wind-up, swing, hit-stop, recoil, fall, impact and camera
    FIX18.afterStrikes(S); // H2-E018 v13 (99i): a pin's hold follows the body from where the landed thrust left him
    FIX50.afterStrikes(S); // motion 50 (99zb_fix50.js): a long step-in right after a finished go is folded into that go
    if (H2_E026SW) H2_E026SW.post(S); // H2-E026 sword kit: blade-on-blade clashes (spark, recoil, replica fold, the snap), kill puffs
    if (H2_E029CQB) H2_E029CQB.post(S); // H2-E029 CQB kit: a dust puff on every blade kill
    if (M13()) killPuffs13(S); // M13: the dry dust puff on every melee kill (the kits' own puffs kept, never doubled)
    addRecoil(S); // COMBAT: gunfire kicks its shooter
    if (M5()) autoTrails(S); // motion 5: smears on fast hand moves outside fights
    // pours tip the held container of their actor (pourTilt in actorState)
    for (const ob of S.objs) if (ob.o.type === "pour" && ob.o.actor && S.actors[ob.o.actor]) (S.actors[ob.o.actor].pours ||= []).push(ob.o);
    if (H2_E024S && S._late38) H2_E024S.lateArchery(S); // archery 2026-11-23: a pull_arrow walks up to where the body really lies
    wear15(S); // H2-E037 pass C: `wear` steps / `body_off` (a worn item put back on, an item that starts off)
    if (OBJ.__sp01Bpost) OBJ.__sp01Bpost(S); // H2-SP01 pass B: robot cuts / falls / sparks (no-op without a security_robot actor)
    if (OBJ.__sp01Epost) OBJ.__sp01Epost(S); // H2-SP01 pass E: rounds on Nine spark (machine_hit), water_surge actor kills (no-op otherwise)
    return S;
  }
  // ---- H2-E037 engine pass C (2026-11-19; guide/cast-items.md "Wearing an item again"): step `wear: "<item>" | { item, prop?: false }`
  // = a body item (or headwear) of the figure is ON again from t (after a `slip_off`, or one that started off); actor `body_off:
  // ["<item>", …]` = worn items that start the shot OFF (the cast's rope coil, coiled and slung again later). A slip_off's dropped prop
  // is gone at the next `wear` of that item (`prop: false` on the wear keeps it). Actors without either: untouched.
  function b1Gone15(A, item, t) {
    const ev = A._b1ev15[item]; let on = !(A.body_off || []).includes(item), bt = -Infinity;
    if (t == null) return !on;
    for (const e of ev) if (e.t <= t && e.t >= bt) { bt = e.t; on = e.on; }
    return !on;
  }
  function wear15(S) {
    for (const A of S.list) {
      const wears = (A.do || []).filter((q) => q.wear), offs = A.body_off || [];
      if (!wears.length && !offs.length) continue;
      const itemOf = (q) => (typeof q.wear === "string" ? q.wear : q.wear.item);
      const items = new Set([...wears.map(itemOf), ...offs].filter(Boolean));
      A._b1ev15 = {};
      for (const item of items) {
        A._b1ev15[item] = [...(A.do || []).filter((q) => q.slip_off && (q.slip_off.item || "stethoscope") === item).map((q) => ({ t: q.t, on: false })), ...wears.filter((q) => itemOf(q) === item).map((q) => ({ t: q.t, on: true, keep: typeof q.wear === "object" && q.wear.prop === false }))].sort((a, b) => a.t - b.t);
        const F = A.F; if (!F) continue;
        const x = (F.acc || []).find((q) => q.a && q.a.type === item);
        if (x && !x._b1w) { const d0 = x.def; x._b1w = true; x.def = { ...d0, draw: (oo, J, a, st, F2) => { const gone = b1Gone15(A, item, st && st.t); x.g.setAttribute("opacity", gone ? 0 : 1); if (!gone) d0.draw(oo, J, a, st, F2); } }; }
        const hwI = !x && F.wear ? (A.spec.headwear || []).findIndex((w) => w.type === item) : -1;
        if (hwI >= 0 && !(F.acc || []).some((q) => q.a && q.a.type === "b1_hw_off" && q.a.i === hwI)) {
          const els = () => [F.wear[hwI], (F.wearBand || [])[hwI], ...(((F.wearPeak || [])[hwI]) ? [F.wearPeak[hwI].e, F.wearPeak[hwI].ln, F.wearPeak[hwI].hi] : []), ...(F.wearDeco || []).filter((d) => d.w === A.spec.headwear[hwI]).flatMap((d) => [d.sh, d.num])].filter(Boolean);
          F.acc.push({ a: { type: "b1_hw_off", i: hwI }, def: { make: () => ({}), draw: (oo, J, aa, st) => { const gone = b1Gone15(A, item, st && st.t); els().forEach((e) => e.setAttribute("opacity", gone ? 0 : 1)); } }, o: {}, g: el("g", {}, F.g) });
        }
        // the prop it dropped is picked up: gone at the next wear
        for (const ob of S.objs) { const sl = ob.o._slip15; if (!sl || sl.A !== A || sl.item !== item || ob.o.until != null) continue; const w = A._b1ev15[item].find((e) => e.on && e.t > sl.t); if (w && !w.keep) ob.o.until = w.t; }
      }
    }
  }
  // M13 (E036 2026-11-16): with no full-frame white on a kill, every melee kill gets the W01 dry dust puff on the struck point (a
  // bar / club / boot kill had only the white strokes); a kill that already has a puff there (the CQB / sword kits) keeps its own
  function killPuffs13(S) {
    const puffs = S.objs.filter((ob) => ob.o.type === "bullet_hit" && ob.o.actor);
    let n = 0;
    for (const A of S.list) for (const s of A.do || []) {
      const H = s.hit;
      if (!H || (H.kind || "melee") === "bullet" || (H.weight || "heavy") !== "kill" || H.impact === false || H.down === false || H.getup != null || (H.down && typeof H.down === "object" && H.down.alive)) continue;
      if (puffs.some((ob) => ob.o.actor === A.key && (Array.isArray(ob.o.at) ? ob.o.at : [ob.o.at || 0]).some((v) => Math.abs(v - s.t) < 0.05))) continue;
      const o = { type: "bullet_hit", actor: A.key, pt: H.pt || "head", at: [s.t], kind: "body", size: 0.8, _stage: S }, g = el("g", {}, S.front);
      S.objs.push({ o, g, E: OBJ.bullet_hit.make(g, o, `${S.shot.id}kp${n++}`), sortable: false });
    }
  }
  // tint now: { color, alpha } → optionally { to: { alpha, color, at, dur } } (lights going off / on in a shot)
  function tintAt(T, t) {
    if (!T) return null;
    const a0 = T.alpha ?? 0.35;
    if (!T.to) return { color: T.color || "#06142a", alpha: a0 };
    const u = smooth(seg(t, T.to.at || 0, (T.to.at || 0) + (T.to.dur ?? 0.15)));
    return { color: u >= 0.5 && T.to.color ? T.to.color : T.color || "#06142a", alpha: lerp(a0, T.to.alpha ?? a0, u) };
  }
  // partial occlusion (engine pass 5): `sink` hides a figure from the feet up — standing in maize or long grass, waist-deep
  // in bushes or water, half lost in a packed crowd. sink = depth (0..1 of the figure height) | { depth, edge: "straight"|
  // "grass"|"leaves"|"crowd"|"water", to?: depth, at?, dur? } on an actor (or a step `sink:`) or a crowd (all members).
  // The clip lives in the figure's own units, so it follows it as it walks, crouches or turns.
  function sinkPath(depth, edge, h, seed) {
    const top = -400, cut = -depth * 100 * h, W = 120, n = 22, r = rng(hash("sink" + seed));
    let d = `M${-W},${top} L${W},${top} L${W},${cut.toFixed(1)}`;
    for (let i = n; i >= 0; i--) {
      const x = -W + (2 * W * i) / n, j = r();
      const dy = edge === "grass" ? (i % 2 ? -9 - 7 * j : 2) : edge === "leaves" ? -5 * Math.abs(Math.sin(i * 1.3 + j)) - 2 * j : edge === "crowd" ? -6 * Math.sin((i / n) * Math.PI * 3 + j) : edge === "water" ? 1.6 * Math.sin(i * 0.9) : 0;
      d += ` L${x.toFixed(1)},${(cut + dy).toFixed(1)}`;
    }
    return d + " Z";
  }
  // ---- H2-E030 engine pass F (2026-11-08): SILHOUETTE. Actor `silhouette: true | { color?, from?, until?, fade? }` and a
  // `silhouette: true | false | { color?, fade? }` key on any `do` step (switch on / off with a short fade, default 0.3 s): the whole
  // figure — head, hair, headwear, face items (moustache, beard, glasses), body items, held props — becomes ONE flat dark shape
  // (default #14161a) with a thin ink outline round it and NO face features (a person against a lamp, a stranger kept
  // mysterious until the reveal). An SVG filter on the figure group (flatten every colour → the silhouette colour, keep alpha;
  // a dilated ink ring under it). Off by default: actors without the key are untouched.
  function silhouetteEvents(A) {
    const b = A.silhouette, steps = (A.do || []).filter((q) => q && q.silhouette !== undefined && typeof q.t === "number");
    if (!b && !steps.length) return null;
    const bo = b && typeof b === "object" ? b : {}, fd = bo.fade ?? 0.3, ev = [];
    const on0 = !!b && bo.from == null;
    if (b && bo.from != null) ev.push({ t: bo.from, on: true, fade: fd });
    if (b && bo.until != null) ev.push({ t: bo.until, on: false, fade: fd });
    for (const q of steps) { const v = q.silhouette, vo = v && typeof v === "object" ? v : {}; ev.push({ t: q.t, on: v !== false && v != null, fade: vo.fade ?? q.silFade ?? fd, color: vo.color }); }
    ev.sort((p, q) => p.t - q.t);
    return { on0, ev, color: bo.color || "#14161a" };
  }
  function silhouetteAt(E, t) {
    let from = E.on0 ? 1 : 0, to = from, t0 = -1e9, fd = 0, color = E.color;
    const val = (tt) => (fd > 0 ? from + (to - from) * clamp((tt - t0) / fd, 0, 1) : to);
    for (const e of E.ev) { if (e.t > t) break; from = val(e.t); to = e.on ? 1 : 0; t0 = e.t; fd = e.fade; if (e.color && e.on) color = e.color; }
    const k = val(t);
    return { k: k * k * (3 - 2 * k), color };
  }
  function applySilhouette(A, t, S) {
    if (A._silEv === undefined) A._silEv = silhouetteEvents(A);
    if (!A._silEv) return;
    const { k, color } = silhouetteAt(A._silEv, t), g = A.F.g;
    if (!A._sil) {
      if (k <= 0.001) return;
      const id = `${S.shot.id}sil${A.key}`.replace(/[^a-zA-Z0-9_-]/g, ""), defs = el("defs", {}, S.svg);
      const f = el("filter", { id, x: "-30%", y: "-15%", width: "160%", height: "130%", "color-interpolation-filters": "sRGB" }, defs);
      const cm = el("feColorMatrix", { in: "SourceGraphic", type: "matrix", values: "1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 1 0", result: "flat" }, f);
      el("feMorphology", { in: "SourceAlpha", operator: "dilate", radius: "0.6", result: "wide" }, f);
      const fl = el("feFlood", { "flood-color": INK, "flood-opacity": 0, result: "ink" }, f);
      el("feComposite", { in: "ink", in2: "wide", operator: "in", result: "ring" }, f);
      const m = el("feMerge", {}, f); el("feMergeNode", { in: "ring" }, m); el("feMergeNode", { in: "flat" }, m);
      A._sil = { id, cm, fl, prev: g.getAttribute ? g.getAttribute("filter") : null, set: false, key: "" };
    }
    const Z = A._sil;
    if (k <= 0.001) { if (Z.set) { if (Z.prev) g.setAttribute("filter", Z.prev); else if (g.removeAttribute) g.removeAttribute("filter"); else g.setAttribute("filter", ""); Z.set = false; } return; }
    const key = `${k.toFixed(3)}${color}`;
    if (key !== Z.key) {
      const v = parseInt(String(color).replace("#", "").padEnd(6, "0").slice(0, 6), 16), c = [(v >> 16) & 255, (v >> 8) & 255, v & 255].map((x) => ((x / 255) * k).toFixed(4)), a = (1 - k).toFixed(4);
      Z.cm.setAttribute("values", `${a} 0 0 0 ${c[0]}  0 ${a} 0 0 ${c[1]}  0 0 ${a} 0 ${c[2]}  0 0 0 1 0`);
      Z.fl.setAttribute("flood-opacity", k.toFixed(3));
      Z.key = key;
    }
    if (!Z.set) { g.setAttribute("filter", `url(#${Z.id})`); Z.set = true; }
  }
  function applySink(F, sk, t, defs, idBase) {
    if (!sk) { if (F._sink) { F.g.removeAttribute ? F.g.removeAttribute("clip-path") : F.g.setAttribute("clip-path", ""); F._sinkOn = false; } return; }
    const o = typeof sk === "number" ? { depth: sk } : sk;
    const depth = o.to != null ? lerp(o.depth ?? 0, o.to, smooth(seg(t, o.at || 0, (o.at || 0) + (o.dur ?? 1)))) : o.depth ?? 0.5;
    if (!F._sink) { const id = idBase + "sk"; const cp = el("clipPath", { id }, defs); F._sink = el("path", {}, cp); F._sinkId = id; }
    F._sink.setAttribute("d", sinkPath(depth, o.edge || "straight", F.spec.height || 1, F.id));
    if (!F._sinkOn) { F.g.setAttribute("clip-path", `url(#${F._sinkId})`); F._sinkOn = true; }
  }
  // lifeboat `lean` rider (in front of the hull): hidden below the gunwale (figure units) except ahead of the knees / feet,
  // where the arms reach down over the side
  function applyLean(A, cur, J, S) {
    const F = A.F;
    if (!F._lean) { const id = `${S.shot.id}a${A.key}ln`.replace(/[^a-zA-Z0-9_-]/g, ""); const cp = el("clipPath", { id }, S.sinkDefs); F._lean = el("path", {}, cp); F._leanId = id; }
    const xs = Math.max(J.hip[0], ...J.knee.map((q) => q[0]), ...J.toe.map((q) => q[0])) + 3, gy = cur.leanGy;
    if (cur.cutHoles) { // H2-E025: a plain cut at gy (a vehicle's `riderCut`: the tank's front-view hatches) + holes where a part of the vehicle is in front ([x, y, r] circle | [x0, y0, x1, y1] box, figure units)
      let d = `M-400,-600 L400,-600 L400,${gy.toFixed(1)} L-400,${gy.toFixed(1)} Z`;
      for (const h of cur.cutHoles) d += h.length === 3 ? ` M${(h[0] - h[2]).toFixed(1)},${h[1].toFixed(1)} a${h[2]},${h[2]} 0 1,0 ${2 * h[2]},0 a${h[2]},${h[2]} 0 1,0 ${-2 * h[2]},0 Z` : ` M${Math.min(h[0], h[2]).toFixed(1)},${h[1].toFixed(1)} L${Math.max(h[0], h[2]).toFixed(1)},${h[1].toFixed(1)} L${Math.max(h[0], h[2]).toFixed(1)},${h[3].toFixed(1)} L${Math.min(h[0], h[2]).toFixed(1)},${h[3].toFixed(1)} Z`;
      F._lean.setAttribute("d", d); F._lean.setAttribute("clip-rule", "evenodd");
    } else { F._lean.setAttribute("d", `M-400,-600 L400,-600 L400,400 L${xs.toFixed(1)},400 L${xs.toFixed(1)},${gy.toFixed(1)} L-400,${gy.toFixed(1)} Z`); F._lean.setAttribute("clip-rule", "nonzero"); }
    if (!F._leanOn) { F.g.setAttribute("clip-path", `url(#${F._leanId})`); F._leanOn = true; }
  }
  // owner 2026-11-01 (framing): the plate's painted margin (plates_meta.ext = [left, top, right, bottom] fractions of its size,
  // or one number for all four; none = [0, 0, 0, 0])
  const plateExt = (S) => { const m = ((data().plates || {})[S.plate] || {}).ext; return Array.isArray(m) ? m.map((v) => Math.max(0, +v || 0)) : m > 0 ? [m, m, m, m] : [0, 0, 0, 0]; };
  const zMinExt = (e) => Math.max(1 / (1 + e[0] + e[2]), 1 / (1 + e[1] + e[3]));
  // cam.frame — pick the shot SIZE, not a zoom number (bands: H2_SHOT_GUIDE §3 rule 9): { frame: "<actor>" | ["a", "b"],
  // size: "wide" | "full" | "medium" | "close" | 0..1 (the subject's standing height on screen ÷ frame height: 0.18 / 0.36 /
  // 0.52 / 0.75; "close" also needs stage.framing "close"), place?: "left" | "right"
  // | "centre" (the subject on a third; default: one subject on the third behind it so it looks into the open side, two →
  // centred between them), drift? (zoom change over the shot, default 0.03 = a slow push; 0 = still; − = pull out), dx?, dy? }
  // Framed from where the subjects stand at t = 0: feet at 82 % (wide) or 86 % (full) of the frame height, medium / close
  // keep 10 % headroom above the head. On an extended plate (plates_meta.ext) a wide frame may go below zoom 1.
  const FRAME_H = { wide: 0.18, full: 0.36, medium: 0.52, close: 0.75 };
  function frameCam(S, C) {
    const P = [].concat(C.frame).map((k) => S.actors[k]).filter(Boolean).map((A) => { const s = actorState(A, 0, S.plate); return { x: s.x, y: s.y, h: 100 * s.sNow * (A.spec.height || 1), face: s.face }; });
    if (!P.length) return [[960, 540, 1], [960, 540, 1]];
    const size = C.size || "full", H = typeof size === "number" ? size : FRAME_H[size] || 0.36, ext = plateExt(S);
    const h = Math.max(...P.map((p) => p.h)), x0 = Math.min(...P.map((p) => p.x - 0.3 * p.h)), x1 = Math.max(...P.map((p) => p.x + 0.3 * p.h));
    const feet = Math.max(...P.map((p) => p.y)), top = Math.min(...P.map((p) => p.y - p.h));
    let z = clamp((h / H) > 0 ? 1080 / (h / H) : 1, zMinExt(ext), 2.6);
    z = Math.max(zMinExt(ext), Math.min(z, (1920 * 0.8) / Math.max(1, x1 - x0)));
    const W = 1920 / z, Hf = 1080 / z, mid = (x0 + x1) / 2;
    const place = C.place || (P.length > 1 ? "centre" : P[0].face > 0 ? "left" : "right");
    const cx = (place === "left" ? mid + W / 6 : place === "right" ? mid - W / 6 : mid) + (C.dx || 0);
    const cy = (H > 0.45 ? top - 0.1 * Hf + Hf / 2 : feet - (H <= 0.25 ? 0.82 : 0.86) * Hf + Hf / 2) + (C.dy || 0);
    return [[cx, cy, z], [cx, cy, z * (1 + (C.drift ?? 0.03))]];
  }
  function renderShot(S, t, gt) {
    if (!S._Din && H2_SP01D && H2_SP01D.want(S.shot.stage)) return H2_SP01D.render(S, t, gt); // H2-SP01 engine pass D: looks glitch / memory_glitch / prologue / grey (opt-in)
    if (!S._Rin && (S.shot.stage.time || S.shot.stage.look === "recap" || S.shot.stage.look === "cold_open" || S.shot.stage.transition)) return H2R.render(S, t, gt); // H2-E033 R: stage.time + look recap (+ pass CO: look cold_open)
    const st = S.shot.stage;
    CUR = S;
    STAGE_GROUNDS = st.grounds || null;
    if (S._pre53) S._pre53(t); // motion 53 turn pass (99zk_turn53.js): this frame's living / dead spec, head fill, claw fingers of a turning actor
    if (S._plx === undefined) S._plx = PLX28.setup(S); // motion 28: plate parallax (browser + WebGL + a depth map; null otherwise)
    if (!S.sinkDefs) S.sinkDefs = el("defs", {}, S.svg);
    if (st.tint && st.tint.to) { const k = tintAt(st.tint, t); if (S.tintEl) { S.tintEl.style.opacity = k.alpha.toFixed(3); S.tintEl.style.background = k.color; } (S.fgTint || []).forEach((r) => { r.setAttribute("opacity", k.alpha.toFixed(3)); r.setAttribute("fill", k.color); }); }
    // actors (sorted by depth unless z given)
    for (const A of S._haulOrder || S.list) { // H2-E030 E: a hauler before the one it hauls (its seat this frame)
      // hit-stop: a struck pair runs on its own clock (frozen on the contact frame, then catching up) — aClock
      const ta = aClock(A, t);
      const cur = actorState(A, ta, S.plate);
      A.cur = cur;
      if (A.ride) { // riding the tractor: the seat carries the actor (seat "driver" sits, "back"/"back2" stand on the drawbar)
        const ob = S.objs.find((x) => (x.o.type === "tractor" || x.o.type === "vehicle") && (A.ride === true || x.o.id === A.ride));
        if (ob && (A.rideOn || [[0, 1e9]]).some(([a, b]) => t >= a && t < b)) {
          const o = ob.o, veh = o.type === "vehicle", [tx, ty] = tractorAt(o, t), ts = o.s || scaleAt(S.plate, ty, M13() ? tx : undefined), f = o.face || 1, sk = A.seat || "driver";
          const seats = veh ? (VEH[o.kind || "van"] || VEH.van).seats : { driver: [-20, -34], back: [-44, -14], back2: [-54, -14] }, seat = (veh && (VEH[o.kind || "van"] || VEH.van).seatFor && (VEH[o.kind || "van"] || VEH.van).seatFor(o, sk, t)) || seats[sk] || seats.driver; // H2-E022 seatFor: seats by variant (fighter / trainer); H2-E025 turn: t
          const MV = veh ? VEH[o.kind || "van"] || VEH.van : null;
          // H2-E013: the seat rides the body down (tyres let down / shredded) and into soft ground (`sink`)
          // H2-E014 rev 5: seatDx / seatDy (rig units) shift a rider along the cabin (the patient lying further forward on the stretcher)
          let sp = A.seatDx || A.seatDy ? [seat[0] + (A.seatDx || 0), seat[1] + (A.seatDy || 0)] : seat; const vt = veh ? vehTilt(VEH[o.kind || "van"] || VEH.van, o, t) : null, vtl = vt ? vt.a : 0;
          if (MV) { const dy = (MV.seatDy ? MV.seatDy(o, t) : 0) + (o.sink ? clamp(keyAt(o.sink, t, 0), 0, 1) * (MV.sinkDepth ?? Math.max(...MV.wheels.map((w) => w[1]), 20)) : 0); if (dy) sp = [sp[0], sp[1] + dy]; }
          if (vtl) { const pv = vt.pv, r = vtl * D2R, dx = sp[0] - pv[0], dy = sp[1] - pv[1]; sp = [pv[0] + dx * Math.cos(r) - dy * Math.sin(r), pv[1] + dx * Math.sin(r) + dy * Math.cos(r)]; cur.rideRot = f * vtl; }
          cur.x = tx + f * sp[0] * ts; cur.y = ty + sp[1] * ts; cur.face = f;
          const sits = sk === "driver" || sk === "passenger" || sk === "front" || /^s\d$/.test(sk);
          if (!A.do || !A.do.some((s) => s.pose && s.t <= t)) cur.pose = (MV && MV.seatPose && MV.seatPose[sk]) || (sits ? "sit_chair" : "stand");
          if (MV && MV.riderView && A.riderView !== false) { const rv = MV.riderView(o, sk, t); if (rv) cur.pose = rv; } // H2-E027 fix: head-on / tail-on car → the rider seen from the front / back
          if (M13() && sits && cur.pose) { const pb = typeof cur.pose === "string" ? cur.pose : cur.pose.base; if (typeof pb === "string" && AIM_POSES.has(pb) && !(typeof cur.pose === "object" && cur.pose.legs)) cur.pose = typeof cur.pose === "string" ? { base: pb, legs: "sit_chair", ...(cur.poseArg != null ? { aim: cur.poseArg } : {}) } : { ...cur.pose, legs: "sit_chair" }; } // M13: a seated rider aims sitting
          // tractor driver sits on top (in front); vehicle riders are inside, behind the body: seen through the glass
          // (H2-E008: seats listed in VEH[kind].front stand on an open deck, drawn in front of the body)
          // H2-E025: VEH[kind].riderCut(o, seat, t) → { y, holes?, pose? } (vehicle units): the rider is drawn in front, cut away below y
          // (the tank's front view: head-out in a hatch), holes = vehicle parts in front of him (the muzzle ring), pose = the seat's default
          const rcut = MV && MV.riderCut ? MV.riderCut(o, sk, t) : null;
          if (rcut) { const sx0 = seat[0] + (A.seatDx || 0), sy0 = seat[1] + (A.seatDy || 0), k = f / (cur.face || f); cur.leanGy = rcut.y - sy0; cur.cutHoles = (rcut.holes || []).map((h) => (h.length === 3 ? [(h[0] - sx0) * k, h[1] - sy0, h[2]] : [(h[0] - sx0) * k, h[1] - sy0, (h[2] - sx0) * k, h[3] - sy0])); if (rcut.pose && (!A.do || !A.do.some((s) => s.pose && s.t <= t))) cur.pose = rcut.pose; }
          const front = veh && (((VEH[o.kind || "van"] || VEH.van).front || []).includes(sk) || !!rcut);
          cur.rideS = ts; cur.z = (o.z ?? ty) + (veh ? (front ? 1 : -1) : sk === "driver" ? 1 : -1);
          if (o._v24 && V24) V24.rider(o, sk, A, cur, t, S); // motion 24: the seat in 3-D (block "motion 24 pass: 3-D vehicles")
        }
      }
      if (A.ride && typeof A.ride === "string") { // H2-E006 boats: the seat carries the actor, rocking with the hull, just behind it
        const ob = S.objs.find((x) => x.o.type === "boat" && x.o.id === A.ride);
        if (ob && (A.rideOn || [[0, 1e9]]).some(([a, b]) => t >= a && t < b)) {
          const bp = boatPose(ob.o, t, S), M = bp.M, s30 = M.seatAt ? M.seatAt(ob.o, A.seat, t, S, bp) : null, sa = s30 ? s30.sk : (M.alias && M.alias[A.seat]) || A.seat, sk = sa && M.seats[sa] ? sa : Object.keys(M.seats)[0], p = s30 ? s30.p : boatPt(bp, M.seats[sk]); // H2-E030 C: BOAT[kind].seatAt (houseboat "bow@1")
          cur.x = p[0]; cur.y = p[1]; cur.face = bp.f * (A.rideFace || ((M.faceAft || []).includes(sk) ? -1 : 1)); cur.rideS = bp.s; cur.rideRot = bp.rot + (s30 ? s30.rot : 0); cur.z = (ob.o.z ?? bp.wy) - 1;
          const posed = !!A.do && A.do.some((s) => s.pose && s.t <= t);
          if (!posed) cur.pose = (M.sit || []).includes(sk) ? "sit_chair" : "stand";
          if (!cur.hands && M.hands && M.hands[sk] && (A.rideFace || 1) === 1 && !(M.handsIdle && posed)) cur.hands = M.hands[sk];
          if (M.oars) { // lifeboat (2026-10-21): rowers row while the boat's `row` runs; the `lean` rider kneels at the gunwale
            cur.boatId = ob.o.id; cur.boatSeat = sk; cur.sNow = bp.s;
            const rw = M.oars.includes(sk) ? rowAt(ob.o, t) : null;
            if (rw && !cur.cyc) cur.cyc = { name: "row", t0: rw.t0, rate: rw.rate };
            if (sk === M.leanSeat) {
              // drawn IN FRONT of the hull, cut at the gunwale except where the arms come over the side (applyLean)
              const lp = (n) => (!n || n === "stand" || n === "reach_forward" ? "lean_out" : n === "pull" ? "lean_pull" : typeof n !== "string" || /^(lean_out|lean_pull|kneel|crouch|cower|hug_knees)$/.test(n) || !POSE[n] ? n : { legs: "kneel", arms: n, lean: clamp((POSE[n]().lean || 0) + 30, 0, 60) });
              cur.pose = lp(cur.pose); cur.prevPose = cur.prevPose === "__gait" ? cur.prevPose : lp(cur.prevPose);
              cur.z = (ob.o.z ?? bp.wy) + 0.5; cur.leanGy = (M.gun(M.seats[sk][0]) - M.seats[sk][1]) / (A.spec.height || 1);
            }
          }
          if (ob.o._b49 && B49) B49.rider(ob.o, A.seat, A, cur, t, S); // motion 49: the seat in 3-D (block "boats 3-D pass (motion 49)", 99w_boats49.js)
        }
      }
      if (A.ride && typeof A.ride === "string") { // H2-E011 trains: seat cab / rear_cab / door (side), cab / cab2 (front view)
        const ob = S.objs.find((x) => x.o.type === "train" && x.o.id === A.ride);
        if (ob && (A.rideOn || [[0, 1e9]]).some(([a, b]) => t >= a && t < b)) {
          const p = trainSeat(ob.E, ob.o, A.seat || "cab", t, S);
          cur.x = p.x; cur.y = p.y; cur.face = p.face * (A.rideFace || 1); cur.rideS = p.s; cur.z = p.z;
          if (!A.do || !A.do.some((s2) => s2.pose && s2.t <= t)) cur.pose = p.pose;
        }
      }
      if (A.ride && typeof A.ride === "string") { // H2-E022: any object with OBJ[type].seat (the cable car): in / in2 / door
        const ob = S.objs.find((x) => x.o.id === A.ride && OBJ[x.o.type] && OBJ[x.o.type].seat);
        if (ob && (A.rideOn || [[0, 1e9]]).some(([a, b]) => t >= a && t < b)) {
          const p = OBJ[ob.o.type].seat(ob.o, A.seat, t, S);
          cur.x = p.x; cur.y = p.y; cur.face = (p.face || 1) * (A.rideFace || 1); cur.rideS = p.s; cur.z = p.z; if (p.rot) cur.rideRot = p.rot; if (p.sink != null) cur.sink = p.sink; // H2-E037 pass B: an object seat may sink its rider (the airbag)
          if (OBJ[ob.o.type].seatCur) OBJ[ob.o.type].seatCur(ob.o, A, cur, t, S, p); else if (!A.do || !A.do.some((s2) => s2.pose && s2.t <= t)) cur.pose = p.pose || "stand"; // in-car scenes (2026-11-23): the cabin keeps a posed rider seated
        }
      }
      if (A._mt39 && H2_ANIM39) H2_ANIM39.ride(S, A, cur, t); // animals pass 1 (2026-11-23): on horseback (ride an animal / mount / dismount)
      if (A.ride && !(Number.isFinite(cur.x) && Number.isFinite(cur.y))) cur.hidden = true; // H2-E022: a rider outside its rideOn window has no place: off stage
      if (cur.hidden) { A.F.g.setAttribute("opacity", 0); continue; }
      if (A._silEv !== null) applySilhouette(A, t, S); // H2-E030 engine pass F: silhouette (off unless the actor / a step asks)
      if (A._perch && H2_E024S) H2_E024S.perchNow(A, cur, ta); // H2-E024: a bird standing on a falconer's glove
      applySink(A.F, cur.sink, t, S.sinkDefs, `${S.shot.id.replace(/[^a-zA-Z0-9_-]/g, "")}a${A.key}`.replace(/[^a-zA-Z0-9_-]/g, ""));
      if (A._woG) applyWallClip(A, cur, S); // wall kit: seen only through the hole
      const s = cur.rideS || cur.sNow;
      if (A.spec.kind === "animal") {
        const ap = animalPoseAt(A, cur, t, s);
        draw(A.F, { x: cur.x, y: cur.y, s, face: cur.face, pose: ap, t: t + (A.blinkOff || 0), alpha: cur.alpha ?? 1, ...(H2_ANIM39 ? H2_ANIM39.view(S, A, cur, t) : {}) }); // animals: front / back view (99j)
        const hs = s * (A.spec.height || 1), hp = A.F.headPt || [0, -30];
        A.J = { head: { c: hp } }; A.headPx = [cur.x + cur.face * hp[0] * hs, cur.y + hp[1] * hs]; A.handPx = [A.headPx, A.headPx];
        continue;
      }
      const J = actorJoints(A, cur, ta);
      if (cur.leanGy != null && !cur.sink) applyLean(A, cur, J, S); else if (A.F._leanOn && !cur.sink) { A.F.g.removeAttribute("clip-path"); A.F._leanOn = false; }
      const sayOn = cur.say && t >= cur.say[0] && t <= cur.say[1];
      let expr = cur.expr || null, exprOver = cur.look ? { gaze: cur.look } : null;
      // a talking mouth without the voice: `expr: "talk"` or a `chat` step flaps in a speech-like rhythm with small pauses
      const chatOn = (cur.chat && t >= cur.chat[0] && t <= cur.chat[1]) || (!sayOn && expr === "talk");
      const flap = () => clamp((0.45 + 0.35 * Math.sin(t * 12.5 + A.F.id.length) + 0.2 * Math.sin(t * 7.1 + 1)) * (Math.sin(t * 1.7 + 0.4) > -0.55 ? 1 : 0.08), 0, 1);
      const talk = sayOn ? (data().env ? Math.min(1, env(gt) * 1.6) : Math.max(0, Math.sin(t * 13) * 0.6 + Math.sin(t * 7.3) * 0.4)) : chatOn ? flap() : 0;
      if ((sayOn || chatOn) && (!expr || !(EXPR[expr] || {}).mouth)) exprOver = Object.assign({}, exprOver || {}, { mouth: "talk" });
      const sec = M3() ? secMotion(A, cur, ta, S) : undefined; // motion 3: secondary motion (hair, coat, scarf, backpack)
      let lookBack4 = false; // motion 4: the head turned back over the shoulder toward a talker / threat behind
      const vis = M5() && talk > 0.05 ? (M6() && sayOn && data().env && data().env.m ? visemeVoice(gt) : viseme(A, t)) : null; // motion 5: mouth shapes (motion 6: read from the voice)
      if (M3()) { // motion 3: a blink on every expression change; eyes on the talker / the threat
        if (cur.exprT != null && cur.exprT >= 0.05 && ta >= cur.exprT && ta < cur.exprT + 0.14) exprOver = Object.assign({}, exprOver || {}, { blinkNow: Math.sin(Math.PI * (ta - cur.exprT) / 0.14) });
        if (!cur.look && !sayOn && !(EXPR[expr] || {}).gaze && A.idle !== false) { const gz = autoGaze(S, A, cur, t); if (gz) { let g2 = gz; if (gz.back && M4() && lookBackOk(A, cur)) { lookBack4 = true; g2 = [1.0, gz[1]]; } exprOver = Object.assign({}, exprOver || {}, { gaze: g2 }); } } // the head turned back: the eyes look 'forward' out of it
        if (M4()) { const fk = flinchK(A, cur, ta); if (fk > 0.55) exprOver = Object.assign({}, exprOver || {}, { blinkNow: 1 }); } // squeezes the eyes shut on the bang
      }
      if (cur.lookBack27 && !lookBack4 && !cur.look) { lookBack4 = true; exprOver = Object.assign({}, exprOver || {}, { gaze: [1.0, 0.04] }); } // motion 27 fix: a rider looks back over the shoulder
      let lt28 = null; // motion 28: the head part-way through a turn (0 forward … 1 back) — drawn by the rig (st.lookTurn)
      if (M28() && !cur.look) {
        const s28 = stepTurn28(A, ta);
        if (s28 != null && s28 > 0 && s28 < 1) lt28 = s28;
        else if (cur.lookTurn27 != null && cur.lookTurn27 > 0 && cur.lookTurn27 < 1) lt28 = cur.lookTurn27;
        else if (M3() && M4() && !cur.tw27 && !sayOn && !(EXPR[expr] || {}).gaze) { const u = turn28(S, A, cur, t); if (u > 0 && u < 1) lt28 = u; }
        if (lt28 != null) { lookBack4 = false; exprOver = Object.assign({}, exprOver || {}, { gaze: [lt28 >= 0.5 ? 1.0 : -1.0, 0.04] }); }
      }
      if (cur.blink === false) exprOver = Object.assign({}, exprOver || {}, { noBlink: true });
      if (cur.exprDown) exprOver = Object.assign({}, exprOver || {}, cur.exprDown);
      if (A._m28 && m28Face) { const fo = m28Face(A, cur, ta, exprOver); if (fo) exprOver = fo; } // motion 28: the feeling's eyes (darts, blinks, looking down)
      let prop = cur.prop ? (typeof cur.prop === "string" ? { type: cur.prop, hand: 1 } : cur.prop) : null;
      if (H2_E026SW && prop && prop.type === "sword") prop = H2_E026SW.propFor(A, prop); // H2-E026 sword kit: a lefty actor's sword
      const cr = prop && carryRule(prop, A);
      const pm25 = !!(cr && (cr.both || cr.arm2) && J.view && J.view !== "side" && M25() && !cur.hands); // motion 25: a two-hand load seen front / back
      if (cr && cr.upright && prop.upright === undefined) prop = { ...prop, upright: true };
      if (prop && (cur.propRotNow || prop.rot)) prop = { ...prop, rot: cur.propRotNow };
      if (prop && E32_FWD.has(prop.type)) prop = e32Fwd(prop, (cur.prop && typeof cur.prop === "object" && cur.prop.rot != null) || !!cur.propAnim); // H2-E032 engine pass 2: axe / cleaver blade-first (motion 10)
      if (prop && prop.type === "pitchfork" && (cur.prop && cur.prop.upright === undefined) && /^staff_ground/.test(typeof cur.pose === "string" ? cur.pose : "")) prop = { ...prop, upright: false, rot: 180 + (prop.rot || 0) }; // ground-fight kit: a pitchfork thrust — tines on along the forearm
      if (H2_E029CQB) H2_E029CQB.drawState(A, cur); // H2-E029 CQB kit: prop2 / lookBack for the rig's draw()
      if (A.F.k32 && H.E032A) H.E032A.stepState(A, ta); // H2-E032 engine pass A: steps nvg / mags / grenades / watch → the rig's goggles, chest rig, watch
      draw(A.F, { ...(pm25 ? { propMid: true, propBehind: true } : {}), x: cur.x, y: cur.y, s, face: cur.face, joints: J, expr, exprOver, talk, t: ta + (A.blinkOff || 0), prop, alpha: cur.alpha, sweat: cur.sweat || 0, freeArm: cur.freeArm, ...(cur.armFront != null ? { armFront: cur.armFront } : {}), ...(sec ? { sec } : {}), ...(lookBack4 ? { lookBack: true } : {}), ...(lt28 != null ? { lookTurn: lt28 } : {}), ...(vis ? { mouthW: vis[0], mouthH: vis[1] } : {}), ...(A._m23 && m23Face ? m23Face(A, cur, ta, J, talk, exprOver, prop, sayOn || chatOn) : {}) }); // motion 23: breath mouth / sweat / fog / tool upright
      if (cur.rideRot) A.F.g.setAttribute("transform", A.F.g.getAttribute("transform").replace(" scale(", ` rotate(${cur.rideRot.toFixed(2)}) scale(`)); // rocking boat
      if (A._burn) OBJ.__e38fx(A, J, ta); // H2-E038 pass A: flames / soot / smoulder on a burning actor
      const hs = s * (A.spec.height || 1);
      A.J = J; A.headPx = [cur.x + cur.face * J.head.c[0] * hs, cur.y + J.head.c[1] * hs];
      A.hsNow = hs; // H2-SP01 pass E: the figure scale this frame (objects map rig points to px)
      A.handPx = J.hand.map((h) => [cur.x + cur.face * h[0] * hs, cur.y + h[1] * hs]);
      A.feetPx = [cur.x, cur.y];
    }
    if (!S.sorted) { S.sorted = true; }
    const actL = S.actL || S.svg.querySelector(".h2-actors");
    for (const c of S.crowds) { drawCrowd(c.C, c.m, t, S.plate); if (c.C.sink) { const sk0 = c.C.sink, K30 = M30E(S) && sk0.edge === "water" && c.C._kills; c.m.forEach((m, i) => { let sk = sk0; if (K30 && K30[i] && t > K30[i].t) { const Kk = K30[i], d0 = sk0.depth ?? 0.5; sk = { ...sk0, depth: d0, to: Math.max(d0, sk0.under ?? 1.3), at: Kk.t + 0.1, dur: Math.max(0.9, (Kk.dur ?? 0.8) * 1.6) }; } applySink(m.F, sk, t, S.sinkDefs, `${S.shot.id.replace(/[^a-zA-Z0-9_-]/g, "")}c${S.crowds.indexOf(c)}m${i}`); }); } } // motion 30: a dead one killed in water (`sink.edge: "water"`) goes UNDER (depth → `sink.under`, 1.3) as it falls
    // memory flashes (engine pass 5): stage.flash = [{ at, dur, plate, cam?: { from: [x,y,z], to: [x,y,z] }, look?: "memory" }]
    // — other plates cut in for a beat inside this shot (the builder places their images; plate-only, no figures)
    (S.flashEls || []).forEach(({ el: w, img, f }) => {
      // H2-E014 rev 6 (owner 2026-10-28: a 3-frame blink of the shot's own plate before the cut): a flash that ends within 0.5 s of
      // the shot end runs on to the cut
      const a = f.at || 0, d0 = f.dur ?? 1, d = a + d0 > S.shotDur - 0.5 ? S.shotDur - a + 1 : d0, on = t >= a && t < a + d;
      w.style.opacity = on ? Math.min(1, (t - a) / 0.06, (a + d - t) / 0.06).toFixed(3) : "0";
      if (on && img) { const C = f.cam || {}, A0 = C.from || [960, 540, 1], B0 = C.to || A0, u = smooth(clamp((t - a) / d, 0, 1)), z = Math.max(1, lerp(A0[2] || 1, B0[2] || 1, u)), x = clamp(lerp(A0[0], B0[0], u), 960 / z, 1920 - 960 / z), y = clamp(lerp(A0[1], B0[1], u), 540 / z, 1080 - 540 / z); img.style.transform = `translate(${(960 - x * z).toFixed(1)}px, ${(540 - y * z).toFixed(1)}px) scale(${z.toFixed(4)})`; }
    });
    // H2-E026: the memory flash's own figures (see mountShot) follow its camera
    (S.flashEls || []).forEach((fe) => {
      if (!fe.figs || !fe.sv) return;
      const a0 = fe.f.at || 0;
      if (t < a0 - 0.05) return;
      if (fe.img) fe.sv.style.transform = fe.img.style.transform;
      fe.figs.forEach(({ a, spec, s, F }, j) => {
        const tl = Math.max(0, t - a0), c = a.cycle ? (typeof a.cycle === "string" ? { name: a.cycle } : a.cycle) : null;
        let pose = c && CYCLE[c.name] ? CYCLE[c.name](tl * (c.rate || 1) + (c.phase ?? j * 0.37), { view: a.view }) : poseOf(a.pose || (a.view === "back" ? "stand_back" : a.view === "front" ? "stand_front" : "stand"));
        if (a.view && !pose.view) pose = { ...pose, view: a.view };
        if (a.pound && pose.arms) pose = { ...pose, arms: pose.arms.map((A, i) => (A && A.a != null ? { ...A, a: A.a + (a.pound === true ? 12 : a.pound) * Math.sin(tl * 9 + i * 2.1 + j * 1.3) } : A)) }; // fists hammering (raised arms rock)
        if (!pose.view || pose.view === "side") pose = breathe(pose, t, spec.id);
        const prop = e32Fwd(a.prop ? (typeof a.prop === "string" ? { type: a.prop, hand: 1 } : a.prop) : null, a.prop && a.prop.rot != null); // H2-E032 engine pass 2: e32Fwd = axe blade-first (motion 10)
        draw(F, { x: a.x, y: a.y, s, face: a.face || 1, pose, expr: a.expr || null, exprOver: a.look ? { gaze: a.look } : null, t: t + j * 0.71, prop });
      });
    });
    for (const ob of S.objs) { const o = ob.o, on = t >= (o.at ?? 0) - (o.lead ?? 0) && (o.until == null || t < o.until) && (!o.on || o.on.some(([a, b]) => t >= a && t < b)); OBJ[o.type].draw(ob.E, o, t, on, S); }
    const sortables = S.list.filter((A) => A.cur).map((A) => ({ g: A.F.g, z: A.cur.z ?? A.z ?? A.cur.y, px: A.cur.x, py: A.cur.y, gid: A.cur.ground || null, sPx: Number.isFinite(A.cur.rideS || A.cur.sNow) ? 100 * (A.cur.rideS || A.cur.sNow) : null })).concat(S.fg.map((f) => ({ g: f.g, z: f.z, fg: f })))
      .concat(S.crowds.filter((c) => c.C.layer !== "back").flatMap((c) => c.m.map((m) => ({ g: m.F.g, z: (c.C.z ?? m.cy ?? m.y), px: m.cx ?? m.x, py: m.cy ?? m.y, gid: c.C.ground || null })))).concat(S.objs.filter((ob) => ob.sortable).flatMap((ob) => { const z = ob.o.z ?? ob.o._z ?? ob.o.y ?? 0, px = ob.o.x, py = ob.o.y ?? z, gid = ob.o.ground || null; return (ob.E && ob.E.back ? [{ g: ob.g, z, px, py, gid }, { g: ob.E.back, z: z - 2, px, py, gid }] : [{ g: ob.g, z, px, py, gid }]).concat(((ob.E && ob.E.layers) || []).map((L) => ({ ...L, px: L.px ?? px, py: L.py ?? py, gid: L.gid ?? gid }))); })); // H2-E014: a vehicle's back layer (cabin interior) sorts behind its riders; motion 24: E.layers = parts sorted behind plate occluders
    sortables.sort((a, b) => a.z - b.z);
    const nodes = S._plx ? (() => { const X = S._plx; S._plxSort = []; return sortables.map((x) => { const w = PLX28.wrap(S, X, x.g); S._plxSort.push({ w, z: x.z, px: x.px, py: x.py, gid: x.gid, sPx: x.sPx, fg: x.fg }); return w; }); })() : sortables.map((x) => x.g);
    const ch = actL.children;
    const off = ch ? ch.length - nodes.length : -1;
    let same = off >= 0;
    if (same) for (let i = 0; i < nodes.length; i++) if (ch[off + i] !== nodes[i]) { same = false; break; }
    if (!same) {
      let clean = !!ch && ch.length <= nodes.length;
      if (clean && ch.length) { const set = new Set(nodes); for (let i = 0; i < ch.length; i++) if (!set.has(ch[i])) { clean = false; break; } }
      if (clean) for (let i = 0; i < nodes.length; i++) { const want = nodes[i]; if (ch[i] !== want) actL.insertBefore(want, ch[i] || null); }
      else for (let i = 0; i < nodes.length; i++) actL.appendChild(nodes[i]);
    }
    // camera
    let c = { x: 960, y: 540, z: 1 };
    const C = st.cam || {};
    if (C.follow && S.actors[C.follow]) { const A = S.actors[C.follow]; c = { x: A.cur.x + (C.fx || 0), y: C.fy ?? A.cur.y - 200, z: C.z || 1.5 }; }
    else if (C.keys && C.keys.length) { // FIGHTS: cam.keys = [[t, [x, y, z]], …] — a held frame, a push-in on the hit, a pull back
      const K = C.keys; let a = K[0], b = K[0];
      for (let i = 0; i < K.length; i++) if (t >= K[i][0]) { a = K[i]; b = K[i + 1] || K[i]; }
      const u = b === a ? 0 : EASE[C.ease || "inOut"](clamp((t - a[0]) / Math.max(0.01, b[0] - a[0]), 0, 1));
      c = { x: lerp(a[1][0], b[1][0], u), y: lerp(a[1][1], b[1][1], u), z: lerp(a[1][2] || 1, b[1][2] || 1, u) };
    }
    else if (C.frame) { const f = (S._frame ||= frameCam(S, C)), u = EASE[C.ease || "inOut"](S.dur ? clamp(t / S.dur, 0, 1) : 0); c = { x: lerp(f[0][0], f[1][0], u), y: lerp(f[0][1], f[1][1], u), z: lerp(f[0][2], f[1][2], u) }; }
    else if (C.from) { const u = EASE[C.ease || "none"](S.dur ? clamp(t / S.dur, 0, 1) : 0), a = C.from, b = C.to || C.from; c = { x: lerp(a[0], b[0], u), y: lerp(a[1], b[1], u), z: lerp(a[2] || 1, b[2] || 1, u) }; }
    const cB28 = S._plx ? PLX28.clampCam(S, c) : null; // motion 28 (2026-11-27 fix): the CLAMPED planned camera (before scope sway, slow-motion lean, fx) drives parallax so a cam past the plate edge never slides near layers while the picture stands still
    if (S.camMod) S.camMod(c, t); // H2-E029 B5: a scope's breathing sway / heartbeat / recoil moves the camera under the fixed scope
    if (S._smPush) c.z *= S._smPush; // motion 28: slow motion leans the camera in a touch (SLOWMO28)
    const cam31 = { roll: 0 };
    HOOKS.runCam(S, C, c, t, cam31); // registered camera hooks (none today: the M31 handheld drift was removed 2026-11-23)
    // fx.punch = [[t, dur, amount]] — a quick push-in on a hit that eases back (zoom × (1 + amount))
    for (const [a, d, amt] of (st.fx && st.fx.punch) || []) if (t >= a && t < a + d) { const tau = t - a, k = tau < 0.07 ? smooth(tau / 0.07) : 1 - smooth((tau - 0.07) / Math.max(0.01, d - 0.07)); c.z *= 1 + (amt ?? 0.08) * k; }
    for (const [a, d, amp] of (st.fx && st.fx.shake) || []) if (t >= a && t < a + d) { const k = 1 - (t - a) / d; c.x += Math.sin(t * 71) * amp * k; c.y += Math.cos(t * 53) * amp * k; }
    // fx.hitshake = [[t, amp px, dir (±1: the way the blow travels)]] — a strike's impact shake, hand-drawn style: a new offset
    // every 1/12 s, alternating sides, × 0.6 each step (6 steps ≈ 0.5 s); a small zoom bump keeps the plate edges out of frame
    let hx = 0, hy = 0;
    for (const [a, amp, dir] of (st.fx && st.fx.hitshake) || []) {
      const n = Math.floor((t - a) * 12); if (t < a || n > 5) continue;
      const k = Math.pow(0.6, n) * (n % 2 ? -1 : 1);
      hx += amp * k * (dir || 1); hy += amp * 0.35 * k * (n % 3 === 1 ? -1 : 1);
      c.z *= 1 + (2.4 * amp / 1080) * (n < 5 ? 1 : 1 - smooth(((t - a) * 12) - 5));
    }
    // owner 2026-11-01 (framing): an extended plate (plates_meta.ext, pipeline/h2/plate-extend.mjs) is painted further on its
    // sides, so the camera may pull back below zoom 1 and look past the old edges
    const ext = plateExt(S), z = Math.max(zMinExt(ext), c.z);
    const X0 = -1920 * ext[0] + 960 / z, X1 = 1920 * (1 + ext[2]) - 960 / z, Y0 = -1080 * ext[1] + 540 / z, Y1 = 1080 * (1 + ext[3]) - 540 / z;
    let x = clamp(c.x, X0, X1), y = clamp(c.y, Y0, Y1);
    if (hx || hy) { x = clamp(x - hx, X0, X1); y = clamp(y - hy, Y0, Y1); }
    // H2-E028 fix: cam.roll = deg (number or [[t, deg], …]) — the whole picture turns about the frame centre (a cab tilting); the
    // view zooms in just enough that no corner leaves the plate (uses the slack the framing already has)
    let rollT = "";
    const rd = (C.roll != null ? (typeof C.roll === "number" ? C.roll : keyAt(C.roll, t, 0)) : 0) + cam31.roll;
    if (rd) {
      const r = Math.abs(rd) * D2R, cs = Math.cos(r), sn = Math.sin(r), ax = Math.min(x - (-1920 * ext[0]), 1920 * (1 + ext[2]) - x), ay = Math.min(y - (-1080 * ext[1]), 1080 * (1 + ext[3]) - y);
      const k = Math.max(1, (960 * cs + 540 * sn) / (z * Math.max(1, ax)), (960 * sn + 540 * cs) / (z * Math.max(1, ay)));
      rollT = `translate(960px, 540px) rotate(${rd.toFixed(3)}deg) scale(${k.toFixed(4)}) translate(-960px, -540px) `;
    }
    S._camNow = { x, y, z };
    S.cam.style.transform = `${rollT}translate(${(960 - x * z).toFixed(2)}px, ${(540 - y * z).toFixed(2)}px) scale(${z.toFixed(4)})`;
    HOOKS.runFrame(S, t, z, cB28); // registered frame hooks (M29 lights → PLX28 parallax → M44 text clamp)
    for (const ob of S.objs) if (ob.o.hud) ob.g.setAttribute("transform", `translate(${(x - 960 / z).toFixed(2)},${(y - 540 / z).toFixed(2)}) scale(${(1 / z).toFixed(4)})`); // H2-E027 fix: `hud: true` = fixed on screen (a POV dashboard while the camera pushes in)
    const fl = S.flashEl !== undefined ? S.flashEl : (S.flashEl = S.cam.parentNode.querySelector(".h2flash"));
    if (fl) { let v = 0, col = "#fff"; for (const [a, d, cc, al] of (st.fx && st.fx.flash) || []) if (t >= a && t < a + d) { v = Math.max(v, (1 - (t - a) / d) * (al ?? 1)); col = cc || col; } fl.style.opacity = v.toFixed(3); fl.style.background = col; }
  }

  // segment: register every stage shot of a sub-composition on its timeline
  // shots = [{ sel:"#seg3-sh-x", t0 (local), dur, g0 (global start), shot }]
  // perf pass (2026-11-22): lazy mount + LRU unmount (at most 1 inactive shot kept mounted per segment). Before, every shot of
  // every segment (400–830 shots) mounted upfront into one Chrome DOM (~700k–1M+ SVG nodes + persistent 2K parallax canvases).
  function snapshotRoot(root) {
    if (!root || !root.querySelector) return null;
    const cam = root.querySelector(".h2cam"), host = cam && cam.parentNode;
    const plate = cam && cam.querySelector(".h2plate"), tint = root.querySelector(".h2tint"), flash = root.querySelector(".h2flash");
    return {
      cam, host, plate, tint, flash,
      camFilter: cam && cam.style ? cam.style.filter || "" : "",
      camTransform: cam && cam.style ? cam.style.transform || "" : "",
      hostFilter: host && host.style ? host.style.filter || "" : "",
      plateFilter: plate && plate.style ? plate.style.filter || "" : "",
      plateVis: plate && plate.style ? plate.style.visibility || "" : "",
      tintStyle: tint && tint.getAttribute ? tint.getAttribute("style") : null,
      flashStyle: flash && flash.getAttribute ? flash.getAttribute("style") : null,
      hostKids: host && host.children ? new Set(Array.from(host.children)) : null,
    };
  }
  function releaseHeavy(S) {
    if (!S) return;
    for (const ob of S.objs || []) {
      const E = ob.E;
      if (E && E.freePool) { if (E.slices && E.slices.length) E.freePool(E.slices); if (E.slices2 && E.slices2.length) E.freePool(E.slices2); }
      if (E && E.pjFree) E.pjFree();
    }
  }
  function unmountShot(m) {
    const S = m.S;
    if (!S) return;
    releaseHeavy(S);
    HOOKS.runUnmount(S);
    const svg = S.svg;
    if (svg) while (svg.firstChild) svg.removeChild(svg.firstChild);
    for (const fe of S.flashEls || []) {
      if (fe.sv && fe.sv.parentNode) fe.sv.parentNode.removeChild(fe.sv);
      if (fe.el && fe.el.style) fe.el.style.opacity = "0";
    }
    const sn = m.snap;
    if (sn) {
      if (sn.host && sn.hostKids && sn.host.children) {
        for (const ch of Array.from(sn.host.children)) if (!sn.hostKids.has(ch) && ch.parentNode === sn.host) sn.host.removeChild(ch);
      }
      if (sn.cam && sn.cam.querySelectorAll) {
        for (const cv of Array.from(sn.cam.querySelectorAll(".h2plx"))) { cv.width = 0; cv.height = 0; if (cv.parentNode) cv.parentNode.removeChild(cv); }
      }
      if (sn.cam && sn.cam.style) { sn.cam.style.filter = sn.camFilter; sn.cam.style.transform = sn.camTransform; }
      if (sn.host && sn.host.style) sn.host.style.filter = sn.hostFilter;
      if (sn.plate && sn.plate.style) { sn.plate.style.filter = sn.plateFilter; sn.plate.style.visibility = sn.plateVis; }
      if (sn.tint && sn.tint.setAttribute) { if (sn.tintStyle == null) sn.tint.removeAttribute("style"); else sn.tint.setAttribute("style", sn.tintStyle); }
      if (sn.flash && sn.flash.setAttribute) { if (sn.flashStyle == null) sn.flash.removeAttribute("style"); else sn.flash.setAttribute("style", sn.flashStyle); }
    }
    m.S = null;
    m.live = false;
  }
  function segment(tl, rootSel, shots) {
    const items = shots.map((x) => ({ ...x, root: document.querySelector(x.sel), snap: null, S: null, live: false, seq: 0 }));
    const proxy = { t: 0 }, total = items.length ? Math.max(...items.map((x) => x.t0 + x.dur)) : 0;
    const MAX_INACTIVE = 1;
    // look-ahead (2026-11-22): the next shot is mounted LEAD s before its cut, so the <image>s it creates (occluder cut-outs,
    // inserts, twins) have loaded before its first captured frame — the renderer's seek does not wait for image decode.
    // A mounted future shot is drawn by nothing until its cut (its clip is hidden), exactly as when every shot mounted at load.
    const LEAD = 1.0;
    let tick = 0;
    const render = (T) => {
      tick++;
      for (const m of items) {
        const act = T >= m.t0 - 0.001 && T < m.t0 + m.dur + 0.001;
        if (!act && !m.S && T < m.t0 && m.t0 - T <= LEAD) {
          if (!m.root) m.root = document.querySelector(m.sel);
          if (m.root) { m.snap = m.snap || snapshotRoot(m.root); m.S = mountShot(m.root, m.shot, m.dur); m.S.dur = m.dur; m.seq = tick; }
          continue;
        }
        if (act) {
          if (!m.root) m.root = document.querySelector(m.sel);
          if (!m.root) continue;
          if (!m.S) {
            if (!m.snap) m.snap = snapshotRoot(m.root);
            m.S = mountShot(m.root, m.shot, m.dur);
            m.S.dur = m.dur;
          }
          renderShot(m.S, T - m.t0, m.g0 + (T - m.t0));
          m.live = true;
          m.seq = tick;
        } else if (m.live) {
          releaseHeavy(m.S);
          m.live = false;
        }
      }
      const stale = items.filter((m) => m.S && !m.live && !(T < m.t0 && m.t0 - T <= LEAD)); // a look-ahead shot is not stale
      if (stale.length > MAX_INACTIVE) {
        stale.sort((a, b) => a.seq - b.seq);
        for (let i = 0; i < stale.length - MAX_INACTIVE; i++) unmountShot(stale[i]);
      }
    };
    tl.to(proxy, { t: total, duration: total, ease: "none", onUpdate: () => render(proxy.t) }, 0);
    render(0);
  }

  // debug (QA scripts): where a perspective train sits at time t — the side shown and the front's stage point
  function trainDebug(o, t) { const T = { cars: trainCars(o), geo: trackGeo(o) }, Q = trPersp(T, o, t), fp = Q.pt(0, 0, 0); return { sg: Q.sg, front: fp ? [fp[0], fp[1]] : null, u: trackU(o, t) }; }
