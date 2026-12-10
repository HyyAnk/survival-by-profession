/**
 * H3 post-processing & screen looks (opt-in, deterministic, seek-safe):
 *   - look: "memory" (gap #18): sepia / washed color, dark warm vignette, soft cream border
 *   - look: "recap" (series-sequel-h3): ~45% saturation, cool shadows, amber highlights, vignette,
 *     30fps film grain, gate weave, 1-frame cut flicker, 2.39 letterbox, caption bottom-left, red tag top-right
 *   - transition: "recap_wipe": opens in recap look and wipes left -> right into the live scene
 *   - time warp: { offset, speed, ramp, hold, dur } maps real shot/place time -> stage simulation time
 */

const BAR_DEFAULT_ASPECT = 2.39;
const GRAIN_SVG =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='256' height='256'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")";

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (x) => {
  const k = clamp(x, 0, 1);
  return k * k * (3 - 2 * k);
};

function integ(K, a, b) {
  if (b <= a) return 0;
  const sp = (u) => {
    if (u <= K[0][0]) return K[0][1];
    for (let i = 1; i < K.length; i++) {
      if (u <= K[i][0]) {
        const [t0, s0] = K[i - 1];
        const [t1, s1] = K[i];
        return s0 + ((s1 - s0) * (u - t0)) / Math.max(1e-6, t1 - t0);
      }
    }
    return K[K.length - 1][1];
  };
  const pts = [a, ...K.map((k) => k[0]).filter((u) => u > a && u < b), b];
  let s = 0;
  for (let i = 1; i < pts.length; i++) {
    s += (sp(pts[i - 1]) + sp(pts[i])) * 0.5 * (pts[i] - pts[i - 1]);
  }
  return s;
}

/** Deterministic clock warp (matches H2 H2R.warp): real place time t -> stage clock time. */
export function warpStageTime(timeSpec, t) {
  if (!timeSpec) return t;
  const off = +timeSpec.offset || 0;
  const hold = +timeSpec.hold || 0;
  if (t <= hold) return off;
  if (Array.isArray(timeSpec.ramp) && timeSpec.ramp.length) {
    return off + integ([...timeSpec.ramp].sort((p, q) => p[0] - q[0]), hold, t);
  }
  return off + (t - hold) * (timeSpec.speed ?? 1);
}

function normTransition(tr) {
  if (!tr) return null;
  return typeof tr === "string" ? { type: tr } : tr;
}

function resolveActiveLook(sceneSpec, activeCam, t) {
  // Priority: explicit sceneSpec.looks[] window -> active camera shot -> scene-level look / transition
  const win = (sceneSpec.looks || []).find((w) => w && t >= (w.t0 ?? 0) && t < (w.t1 ?? Infinity));
  const camLook = activeCam?.look || null;
  const camTr = normTransition(activeCam?.transition);
  const sceneTr = normTransition(sceneSpec.transition);

  if (win) {
    return {
      look: win.look,
      memory: win.memory || (win.look === "memory" ? win : null),
      recap: win.recap || (win.look === "recap" ? win : null),
      wipe: normTransition(win.transition)?.type === "recap_wipe" ? normTransition(win.transition) : win.wipe || null,
      tLocal: t - (win.t0 ?? 0),
    };
  }
  if (camTr?.type === "recap_wipe") {
    return {
      look: "recap",
      recap: { ...(sceneSpec.recap || {}), ...(activeCam.recap || {}), tag: activeCam.recap?.tag ?? "", caption: activeCam.recap?.caption ?? "", flicker: false },
      wipe: { at: camTr.at ?? 0, dur: camTr.dur ?? 0.7 },
      tLocal: t - (activeCam.t0 ?? 0),
    };
  }
  if (camLook === "memory" || camLook === "recap") {
    return {
      look: camLook,
      memory: activeCam.memory || sceneSpec.memory || null,
      recap: activeCam.recap || sceneSpec.recap || null,
      wipe: null,
      tLocal: t - (activeCam.t0 ?? 0),
    };
  }
  if (sceneTr?.type === "recap_wipe") {
    const at = sceneTr.at ?? 0;
    const dur = sceneTr.dur ?? 0.7;
    if (t <= at + dur + 0.35) {
      return {
        look: "recap",
        recap: { ...(sceneSpec.recap || {}), tag: sceneSpec.recap?.tag ?? "PREVIOUSLY", caption: sceneSpec.recap?.caption ?? "", flicker: false },
        wipe: { at, dur },
        tLocal: t,
      };
    }
    return null;
  }
  if (sceneSpec.look === "memory" || sceneSpec.look === "recap") {
    return {
      look: sceneSpec.look,
      memory: sceneSpec.memory || null,
      recap: sceneSpec.recap || null,
      wipe: sceneSpec.recap?.wipe || null,
      tLocal: t,
    };
  }
  return null;
}

function anyLookUsed(sceneSpec) {
  if (sceneSpec.look === "memory" || sceneSpec.look === "recap") return true;
  if (normTransition(sceneSpec.transition)?.type === "recap_wipe") return true;
  if ((sceneSpec.looks || []).some((w) => w?.look === "memory" || w?.look === "recap")) return true;
  for (const s of sceneSpec.camera?.shots || []) {
    if (s?.look === "memory" || s?.look === "recap") return true;
    if (normTransition(s?.transition)?.type === "recap_wipe") return true;
  }
  return false;
}

function div(parent, css, cls) {
  const d = document.createElement("div");
  d.setAttribute("style", "position:absolute;pointer-events:none;" + css);
  if (cls) d.className = cls;
  parent.appendChild(d);
  return d;
}

export function createLookController(canvas, sceneSpec) {
  if (!canvas || !canvas.parentNode || typeof document === "undefined" || !anyLookUsed(sceneSpec)) {
    return { apply() {}, dispose() {} };
  }

  const host = canvas.parentNode;
  // IMPORTANT: no z-index, opacity < 1, transform, or isolation on `root` or `recapGrade` so
  // mix-blend-mode blends directly with the sibling <canvas> pixels underneath.
  const root = div(host, "left:0;top:0;width:1920px;height:1080px;overflow:hidden;display:none;", "h3-look");

  // --- Memory overlay ---
  const memBox = div(
    root,
    "left:0;top:0;width:1920px;height:1080px;display:none;box-shadow:inset 0 0 260px 90px rgba(40,24,8,0.78), inset 0 0 0 14px rgba(239,230,210,0.85);",
    "h3-look-mem"
  );

  // --- Recap / recap_wipe overlay ---
  const rcBox = div(root, "left:0;top:0;width:1920px;height:1080px;overflow:hidden;display:none;", "h3-look-rc");
  const rcGrade = div(rcBox, "left:0;top:0;width:1920px;height:1080px;");
  const rcSat = div(rcGrade, "left:0;top:0;width:1920px;height:1080px;background:#808080;mix-blend-mode:saturation;opacity:0.55;");
  const rcCool = div(rcGrade, "left:0;top:0;width:1920px;height:1080px;background:#203a52;mix-blend-mode:lighten;opacity:0.42;");
  const rcAmber = div(rcGrade, "left:0;top:0;width:1920px;height:1080px;background:#f2c286;mix-blend-mode:darken;opacity:0.32;");
  const rcVig = div(
    rcGrade,
    "left:0;top:0;width:1920px;height:1080px;background:radial-gradient(ellipse 70% 72% at 50% 50%, rgba(0,0,0,0) 46%, rgba(6,8,10,0.62) 100%);"
  );
  const rcGrain = div(
    rcGrade,
    `left:0;top:0;width:1920px;height:1080px;background-image:${GRAIN_SVG};background-size:256px 256px;mix-blend-mode:overlay;opacity:0.2;`
  );
  const rcFlick = div(rcGrade, "left:0;top:0;width:1920px;height:1080px;background:#fff;opacity:0;");
  const rcLayers = [rcSat, rcCool, rcAmber, rcVig, rcGrain, rcFlick];

  const rcEdge = div(
    rcBox,
    "left:0;top:0;width:3px;height:1080px;background:#f3e9d2;box-shadow:0 0 22px 6px rgba(243,233,210,0.55);opacity:0;"
  );
  const rcBarTop = div(rcBox, "left:0;top:0;width:1920px;height:138.3px;background:#000;");
  const rcBarBot = div(rcBox, "left:0;top:941.7px;width:1920px;height:138.3px;background:#000;");
  const txtCss = "font-family:'IBM Plex Mono','Consolas',monospace;font-weight:600;font-size:30px;white-space:nowrap;text-shadow:0 2px 8px rgba(0,0,0,0.85);";
  const rcCap = div(rcBox, `left:58px;top:879.7px;${txtCss}letter-spacing:0.12em;color:#e9dcc0;opacity:0;`);
  const rcTag = div(rcBox, `right:58px;top:162.3px;${txtCss}letter-spacing:0.18em;color:#d23a2e;opacity:0;`);

  let prevFilter = "";
  let prevTransform = "";

  function resetCanvas() {
    if (prevFilter) {
      canvas.style.filter = "";
      prevFilter = "";
    }
    if (prevTransform) {
      canvas.style.transform = "";
      prevTransform = "";
    }
  }

  function apply(t, activeCam) {
    const spec = resolveActiveLook(sceneSpec, activeCam, t);
    if (!spec) {
      root.style.display = "none";
      memBox.style.display = "none";
      rcBox.style.display = "none";
      resetCanvas();
      return;
    }

    root.style.display = "block";
    if (spec.look === "memory") {
      rcBox.style.display = "none";
      memBox.style.display = "block";
      const m = spec.memory || {};
      const flt = m.filter || m.memoryFilter || "sepia(0.62) saturate(0.55) contrast(0.94) brightness(1.06)";
      if (prevFilter !== flt) {
        canvas.style.filter = flt;
        prevFilter = flt;
      }
      if (prevTransform) {
        canvas.style.transform = "";
        prevTransform = "";
      }
      return;
    }

    // Recap or recap_wipe
    memBox.style.display = "none";
    rcBox.style.display = "block";
    if (prevFilter) {
      canvas.style.filter = "";
      prevFilter = "";
    }

    const C = spec.recap || {};
    const barH = (1080 - 1920 / (C.aspect || BAR_DEFAULT_ASPECT)) / 2;
    const W = spec.wipe;
    const w = W ? smooth(clamp((spec.tLocal - (W.at ?? 0)) / Math.max(0.05, W.dur ?? 0.7), 0, 1)) : 0;
    const clip = w > 0 ? `inset(0 0 0 ${(w * 100).toFixed(2)}%)` : "";
    for (const L of rcLayers) L.style.clipPath = clip;

    rcGrain.style.display = C.grain === 0 ? "none" : "block";
    if (C.grain !== 0) {
      rcGrain.style.opacity = (0.2 * (C.grain ?? 1)).toFixed(3);
      const f = Math.floor(spec.tLocal * 30 + 1e-6);
      rcGrain.style.backgroundPosition = `${(f * 137) % 256}px ${(f * 71 + 29) % 256}px`;
      rcFlick.style.opacity = C.flicker !== false && f === 0 ? "0.16" : "0";
    } else {
      rcFlick.style.opacity = "0";
    }

    if (W) {
      rcEdge.style.left = `${(w * 1920 - 1.5).toFixed(1)}px`;
      rcEdge.style.opacity = w > 0 && w < 1 ? Math.min(1, Math.sin(Math.PI * w) * 1.6).toFixed(3) : "0";
    } else {
      rcEdge.style.opacity = "0";
    }

    const showBars = C.bars !== false;
    rcBarTop.style.display = showBars ? "block" : "none";
    rcBarBot.style.display = showBars ? "block" : "none";
    if (showBars) {
      const wb = W ? smooth(clamp((spec.tLocal - (W.at ?? 0) - 0.08) / Math.max(0.05, W.dur ?? 0.7), 0, 1)) : 0;
      rcBarTop.style.height = `${barH.toFixed(1)}px`;
      rcBarBot.style.top = `${(1080 - barH).toFixed(1)}px`;
      rcBarBot.style.height = `${barH.toFixed(1)}px`;
      rcBarTop.style.transform = `translateY(${(-barH * wb).toFixed(1)}px)`;
      rcBarBot.style.transform = `translateY(${(barH * wb).toFixed(1)}px)`;
    }

    const fade = W ? clamp(1 - (spec.tLocal - (W.at ?? 0)) / 0.25, 0, 1) : 1;
    if (C.caption) {
      rcCap.style.display = "block";
      rcCap.style.top = `${(1080 - barH - 62).toFixed(1)}px`;
      rcCap.textContent = String(C.caption);
      rcCap.style.opacity = (0.92 * fade * clamp(spec.tLocal / 0.18, 0, 1)).toFixed(3);
    } else {
      rcCap.style.display = "none";
    }

    const tagText = C.tag === undefined ? "PREVIOUSLY" : C.tag;
    if (tagText) {
      rcTag.style.display = "block";
      rcTag.style.top = `${(barH + 24).toFixed(1)}px`;
      rcTag.textContent = String(tagText);
      rcTag.style.opacity = (0.95 * fade).toFixed(3);
    } else {
      rcTag.style.display = "none";
    }

    const k = (C.weave ?? 1) * (1 - w);
    if (k > 0.001) {
      const dx = k * (0.7 * Math.sin(spec.tLocal * 3.1) + 0.4 * Math.sin(spec.tLocal * 7.7 + 0.6));
      const dy = k * (1.0 * Math.sin(spec.tLocal * 2.3 + 1.1) + 0.5 * Math.sin(spec.tLocal * 5.9 + 2.2));
      const tf = `scale(1.006) translate(${dx.toFixed(2)}px, ${dy.toFixed(2)}px)`;
      if (prevTransform !== tf) {
        canvas.style.transform = tf;
        prevTransform = tf;
      }
    } else if (prevTransform) {
      canvas.style.transform = "";
      prevTransform = "";
    }
  }

  function dispose() {
    resetCanvas();
    if (root.parentNode) root.parentNode.removeChild(root);
  }

  return { apply, dispose };
}
