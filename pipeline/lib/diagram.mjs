// Code-drawn explainer diagram (owner 2026-10-17, from the "100 days" reference at 02:59: a building cross-section that
// draws itself, the moon arcs over into the sun, ✓ pops floor by floor). One per [JOB:*] beat: a full-frame cream page
// over the shots of that line, the FILE NOTE tab (the line's fact) still on top. Pure SVG/HTML + GSAP, seek-safe.
//
// plan.diagrams["<line id>"] = { title, els: [ { type, at, ... } ] }   coordinates in px of 1920×1080 (or 0..1)
//   text    { x, y, text, size=46, weight=900, color, anchor: start|middle|end, font: inter|mono|gothic }
//   rect    { x, y, w, h, fill, stroke, sw=6, r=12, grow: "x"|"y" }     (grow = fill in from the left / bottom)
//   line    { x1, y1, x2, y2, color, sw=7, head: true, dash }          (draws itself; head = arrowhead)
//   path    { d, color, sw=7, fill }                                    (draws itself)
//   circle  { cx, cy, r, fill, stroke, sw }
//   icon    { key, x, y, w=160, h=160 }                                 (images/icons/<key>.jpg from shots.json → icons)
//   check / cross { x, y, size=70 }
//   chip    { x, y, text, color }                                       (small label pill)
//   bar     { x, y, w, h, from=0, to=1, color, track }                  (level that fills / drains)
//   gauge   { cx, cy, r=150, from, to, label }                          (needle swings)
//   chart   { x, y, w, h, values: [..], min, max, band: [lo, hi], marker: { i, label, color }, xlabels: [..] }
//   counter { x, y, from, to, size=120, suffix, color }                 (number ticks, seek-safe)
//   mover   { shape: sun|moon|plane|dot|icon, key, path: [[x,y],…], size=70, dur }   (travels along a path)
//   every el: at (s from the page start; default = a gentle stagger), sfx (name | false)
import { escapeHtml } from "./overlays.mjs";
import { gaugeSvg } from "./motion.mjs";

const W = 1920, H = 1080;
const INK = "#1E1E1E", MUTED = "#6E6A62", RED = "#D9452B", GREEN = "#2FA84F", YEL = "#F2B705", BLUE = "#3B82C4";
const NAMED = { ink: INK, muted: MUTED, red: RED, green: GREEN, yellow: YEL, blue: BLUE, white: "#FFFFFF", grey: "#B9B2A4" };
const c = (v, d) => NAMED[v] || v || d;
const P = (v, full) => (v == null ? v : Math.abs(v) <= 1.5 ? v * full : v);
const T = (v) => (+v).toFixed(3);
const FONT = { inter: '"Inter", sans-serif', mono: '"IBM Plex Mono", monospace', gothic: '"League Gothic", sans-serif' };

export const DIAGRAM_CSS = `
.dg { position: absolute; left: 0; top: 0; width: ${W}px; height: ${H}px; background: #F2EEE3; overflow: hidden; z-index: 30; }
.dg .ttl { position: absolute; left: 120px; right: 760px; top: 170px; text-align: left; font-family: "Inter", sans-serif; font-weight: 900; font-size: 64px; letter-spacing: 0.04em; color: ${INK}; text-transform: uppercase; }
.dg svg.dgs { position: absolute; left: 0; top: 0; width: ${W}px; height: ${H}px; overflow: visible; }
.dg .ic { position: absolute; object-fit: contain; mix-blend-mode: multiply; }
.dg .pop { position: absolute; border-radius: 50%; display: flex; align-items: center; justify-content: center; border: 5px solid #fff; box-shadow: 0 4px 10px rgba(0,0,0,0.3); }
.dg .chip { position: absolute; transform: translate(-50%, -50%); padding: 6px 18px; border: 4px solid ${INK}; border-radius: 10px; background: #fff; font-family: "Inter", sans-serif; font-weight: 900; font-size: 28px; letter-spacing: 0.05em; color: ${INK}; text-transform: uppercase; white-space: nowrap; }
.dg .cnt { position: absolute; transform: translate(-50%, -50%); font-family: "Inter", sans-serif; font-weight: 900; line-height: 1; white-space: nowrap; }
.dg .mv { position: absolute; }
.dg .art { position: absolute; overflow: hidden; }
.dg .art img { width: 100%; height: 100%; object-fit: contain; }
.dg .co { position: absolute; transform: translate(-50%, -50%); padding: 10px 20px 12px; background: #fff; border: 4px solid ${INK}; border-radius: 12px; box-shadow: 5px 6px 0 rgba(0,0,0,0.28); text-align: left; white-space: nowrap; }
.dg .co b { display: block; font-family: "Inter", sans-serif; font-weight: 900; font-size: 30px; letter-spacing: 0.04em; color: ${INK}; text-transform: uppercase; }
.dg .co small { display: block; margin-top: 4px; font-family: "IBM Plex Mono", monospace; font-weight: 600; font-size: 20px; color: ${MUTED}; }
/* layout "file": the diagram is a page of the case file on the world's desk, its FILE NOTE written on the page */
.dg.file { background: transparent; }
.dg.file .dim { position: absolute; left: 0; top: 0; width: ${W}px; height: ${H}px; background: rgba(8,8,10,0.55); }
.dg.file .pg { position: absolute; left: 0; top: 0; width: ${W}px; height: ${H}px; transform-origin: 50% 50%; }
.dg.file .desk { position: absolute; left: 0; top: 0; width: ${W}px; height: ${H}px; object-fit: cover; filter: brightness(0.8); }
.dg.file .sheet { position: absolute; left: 70px; top: 50px; width: 1780px; height: 980px; background: #F2EBD9; box-shadow: 0 30px 60px rgba(0,0,0,0.6); overflow: hidden; }
.dg.file .sheet .tex { position: absolute; left: 0; top: 0; width: 100%; height: 100%; object-fit: cover; opacity: 0.3; mix-blend-mode: multiply; }
.dg.file .hdr { position: absolute; left: 0; right: 0; top: 0; height: 92px; background: #E3C98E; border-bottom: 4px solid ${INK}; display: flex; align-items: center; gap: 26px; padding: 0 44px; font-family: "IBM Plex Mono", monospace; font-weight: 700; font-size: 30px; letter-spacing: 0.22em; color: ${INK}; }
.dg.file .hdr .no { margin-left: auto; color: #8a1c1c; }
.dg.file .pclip { position: absolute; top: 26px; width: 54px; height: 130px; border: 8px solid #8C8C8C; border-radius: 28px; box-sizing: border-box; }
.dg.file .fact { position: absolute; width: 560px; }
.dg.file .fact .k { font-family: "IBM Plex Mono", monospace; font-weight: 700; font-size: 24px; letter-spacing: 0.24em; color: ${RED}; }
.dg.file .fact .h { font-family: "Inter", sans-serif; font-weight: 900; font-size: 52px; line-height: 1.08; color: ${INK}; margin-top: 12px; text-transform: uppercase; }
.dg.file .fact .d { font-family: "IBM Plex Mono", monospace; font-weight: 600; font-size: 32px; line-height: 1.4; color: #3E3A34; margin-top: 22px; }
.dg.file .fact .dl { border-bottom: 2px dotted #B5AA94; padding: 8px 0; }
.dg.file .stampv { position: absolute; padding: 8px 30px 2px; border: 9px solid ${RED}; border-radius: 10px; color: ${RED}; font-family: "League Gothic", sans-serif; font-size: 96px; line-height: 1; letter-spacing: 0.05em; mix-blend-mode: multiply; opacity: 0; white-space: nowrap; }
`;

const SHAPES = {
  sun: (s) => `<svg width="${s}" height="${s}" viewBox="0 0 100 100"><g stroke="${YEL}" stroke-width="7" stroke-linecap="round">${Array.from({ length: 8 }, (_, i) => { const a = (i * Math.PI) / 4; return `<line x1="${50 + Math.cos(a) * 34}" y1="${50 + Math.sin(a) * 34}" x2="${50 + Math.cos(a) * 46}" y2="${50 + Math.sin(a) * 46}"/>`; }).join("")}</g><circle cx="50" cy="50" r="24" fill="${YEL}" stroke="${INK}" stroke-width="5"/></svg>`,
  moon: (s) => `<svg width="${s}" height="${s}" viewBox="0 0 100 100"><path d="M62 12 A40 40 0 1 0 88 66 A32 32 0 1 1 62 12 Z" fill="#F4E3A1" stroke="${INK}" stroke-width="5"/></svg>`,
  plane: (s) => `<svg width="${s}" height="${s}" viewBox="0 0 100 100"><path d="M8 52 L44 46 L62 14 L72 14 L62 46 L84 44 L92 34 L98 34 L94 52 L98 70 L92 70 L84 60 L62 58 L72 88 L62 88 L44 58 L8 54 Z" fill="#FFFFFF" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/></svg>`,
  dot: (s) => `<svg width="${s}" height="${s}" viewBox="0 0 100 100"><circle cx="50" cy="50" r="30" fill="${RED}" stroke="${INK}" stroke-width="6"/></svg>`,
};
const CHECK = `<svg viewBox="0 0 24 24" width="60%" height="60%"><path d="M4 12.5l5 5L20 6.5" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const CROSS = `<svg viewBox="0 0 24 24" width="60%" height="60%"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/></svg>`;

/** spec = { title, els }, t = local start, dur; icon(key) → url. Returns { html, js, sfx: [{name, at, vol}] } */
export function diagramCard(id, spec, t, dur, icon = () => "", art = () => "", kit = {}) {
  const svg = [], htm = [], back = [], js = [], sfx = [];
  const els = spec.els || [];
  let auto = 0.45;
  const when = (e) => {
    const a = e.at != null ? +e.at : (auto += 0.28);
    return t + Math.max(0.1, Math.min(dur - 0.4, a));
  };
  const cue = (e, name, a, vol = 0.5) => {
    const n = e.sfx === false ? null : e.sfx || name;
    if (n) sfx.push({ name: n, at: a, vol });
  };
  const draw = (sel, len, a, d = 0.5) => js.push(`tl.fromTo("${sel}", { strokeDashoffset: ${len.toFixed(0)} }, { strokeDashoffset: 0, duration: ${T(d)}, ease: "power2.inOut" }, ${T(a)});`);
  const fade = (sel, a) => js.push(`tl.fromTo("${sel}", { opacity: 0 }, { opacity: 1, duration: 0.3 }, ${T(a)});`);

  els.forEach((e, k) => {
    const eid = `${id}-e${k}`;
    const a = when(e);
    switch (e.type) {
      case "art": {
        // a detailed AI illustration (pipeline/diagram-art.mjs → images/diagrams/<key>.jpg), revealed by a soft wipe
        const src = art(e.key);
        if (!src) break;
        const x = P(e.x ?? 0, W), y = P(e.y ?? 0, H), w = P(e.w ?? W, W), h = P(e.h ?? (P(e.w ?? W, W) * 9) / 16, H);
        back.push(`<div class="art" id="${eid}" style="left:${x.toFixed(0)}px;top:${y.toFixed(0)}px;width:${w.toFixed(0)}px;height:${h.toFixed(0)}px"><img src="${src}" alt=""></div>`);
        js.push(`tl.fromTo("#${eid}", { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: ${T(e.dur ?? 0.9)}, ease: "power2.inOut" }, ${T(a)});`);
        break;
      }
      case "callout": {
        // label box + leader line + red dot on the illustration: { x, y (point), tx, ty (label centre), text, sub }
        const x = P(e.x, W), y = P(e.y, H), tx = P(e.tx, W), ty = P(e.ty, H);
        const len = Math.hypot(tx - x, ty - y);
        svg.push(`<line id="${eid}-ln" x1="${tx}" y1="${ty}" x2="${x}" y2="${y}" stroke="${INK}" stroke-width="4" stroke-dasharray="${len.toFixed(0)}" stroke-dashoffset="${len.toFixed(0)}"/><circle id="${eid}-dt" cx="${x}" cy="${y}" r="11" fill="${c(e.color, RED)}" stroke="${INK}" stroke-width="4" opacity="0" style="transform-box: fill-box; transform-origin: 50% 50%"/>`);
        htm.push(`<div class="co" id="${eid}" style="left:${tx.toFixed(0)}px;top:${ty.toFixed(0)}px;opacity:0"><b>${escapeHtml(e.text)}</b>${e.sub ? `<small>${escapeHtml(e.sub)}</small>` : ""}</div>`);
        js.push(`tl.fromTo("#${eid}-dt", { opacity: 0, scale: 0 }, { opacity: 1, scale: 1, duration: 0.2, ease: "back.out(3)" }, ${T(a)});`);
        draw(`#${eid}-ln`, len, a + 0.1, 0.3);
        js.push(`tl.fromTo("#${eid}", { opacity: 0, scale: 0.7 }, { opacity: 1, scale: 1, duration: 0.25, ease: "back.out(2)" }, ${T(a + 0.35)});`);
        cue(e, "click-soft", a + 0.35, 0.35);
        break;
      }
      case "rings": {
        const x = P(e.x, W), y = P(e.y, H), n = e.count ?? 3, d = e.dur ?? 1.4, R = P(e.r ?? 0.12, W);
        for (let i = 0; i < n; i++) {
          svg.push(`<circle id="${eid}-${i}" cx="${x}" cy="${y}" r="20" fill="none" stroke="${c(e.color, RED)}" stroke-width="6" opacity="0"/>`);
          for (let r = 0; r <= (e.repeat ?? 1); r++) js.push(`tl.fromTo("#${eid}-${i}", { attr: { r: 20 }, opacity: 0.9 }, { immediateRender: false, attr: { r: ${R.toFixed(0)} }, opacity: 0, duration: ${T(d)}, ease: "power1.out" }, ${T(a + r * d + (i * d) / (n + 1))});`);
        }
        break;
      }
      case "text": {
        const x = P(e.x, W), y = P(e.y, H);
        svg.push(`<text id="${eid}" x="${x}" y="${y}" text-anchor="${e.anchor || "middle"}" font-family='${FONT[e.font] || FONT.inter}' font-weight="${e.weight || 900}" font-size="${e.size || 46}" fill="${c(e.color, INK)}" opacity="0">${escapeHtml(e.text)}</text>`);
        js.push(`tl.fromTo("#${eid}", { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.3, ease: "power2.out" }, ${T(a)});`);
        break;
      }
      case "rect": {
        const x = P(e.x, W), y = P(e.y, H), w = P(e.w, W), h = P(e.h, H);
        svg.push(`<rect id="${eid}" x="${x}" y="${y}" width="${w}" height="${h}" rx="${e.r ?? 12}" fill="${c(e.fill, "none")}" stroke="${c(e.stroke, INK)}" stroke-width="${e.sw ?? 6}" opacity="0" style="transform-box: fill-box; transform-origin: ${e.grow === "y" ? "50% 100%" : "0% 50%"}"/>`);
        if (e.grow) js.push(`tl.fromTo("#${eid}", { opacity: 1, ${e.grow === "y" ? "scaleY" : "scaleX"}: 0 }, { ${e.grow === "y" ? "scaleY" : "scaleX"}: 1, duration: 0.5, ease: "power2.out" }, ${T(a)});`);
        else fade(`#${eid}`, a);
        break;
      }
      case "line": {
        const x1 = P(e.x1, W), y1 = P(e.y1, H), x2 = P(e.x2, W), y2 = P(e.y2, H);
        const len = Math.hypot(x2 - x1, y2 - y1), col = c(e.color, INK), sw = e.sw ?? 7;
        svg.push(`<line id="${eid}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${col}" stroke-width="${sw}" stroke-linecap="round" ${e.dash ? `stroke-dasharray="${e.dash}"` : `stroke-dasharray="${len.toFixed(0)}" stroke-dashoffset="${len.toFixed(0)}"`}/>`);
        if (e.dash) fade(`#${eid}`, a);
        else draw(`#${eid}`, len, a);
        if (e.head) {
          const ang = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
          svg.push(`<path id="${eid}-h" d="M-24 -18 L4 0 L-24 18" fill="none" stroke="${col}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" opacity="0" transform="translate(${x2} ${y2}) rotate(${ang.toFixed(1)})"/>`);
          fade(`#${eid}-h`, a + 0.45);
        }
        break;
      }
      case "path": {
        const len = e.len || 3000;
        svg.push(`<path id="${eid}" d="${e.d}" fill="${c(e.fill, "none")}" stroke="${c(e.color, INK)}" stroke-width="${e.sw ?? 7}" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="${len}" stroke-dashoffset="${len}"/>`);
        draw(`#${eid}`, len, a, e.dur ?? 0.8);
        break;
      }
      case "circle": {
        svg.push(`<circle id="${eid}" cx="${P(e.cx, W)}" cy="${P(e.cy, H)}" r="${P(e.r ?? 40, W)}" fill="${c(e.fill, "none")}" stroke="${c(e.stroke, INK)}" stroke-width="${e.sw ?? 6}" opacity="0" style="transform-box: fill-box; transform-origin: 50% 50%"/>`);
        js.push(`tl.fromTo("#${eid}", { opacity: 0, scale: 0.4 }, { opacity: 1, scale: 1, duration: 0.35, ease: "back.out(2)" }, ${T(a)});`);
        break;
      }
      case "icon": {
        const src = icon(e.key);
        if (!src) break;
        const w = P(e.w ?? 160, W), h = P(e.h ?? e.w ?? 160, H);
        htm.push(`<img class="ic" id="${eid}" src="${src}" alt="" style="left:${(P(e.x, W) - w / 2).toFixed(0)}px;top:${(P(e.y, H) - h / 2).toFixed(0)}px;width:${w.toFixed(0)}px;height:${h.toFixed(0)}px;opacity:0">`);
        js.push(`tl.fromTo("#${eid}", { opacity: 0, scale: 0.5 }, { opacity: 1, scale: 1, duration: 0.35, ease: "back.out(2)" }, ${T(a)});`);
        cue(e, "pop", a, 0.35);
        break;
      }
      case "check":
      case "cross": {
        const s = e.size ?? 70;
        htm.push(`<div class="pop" id="${eid}" style="left:${(P(e.x, W) - s / 2).toFixed(0)}px;top:${(P(e.y, H) - s / 2).toFixed(0)}px;width:${s}px;height:${s}px;background:${e.type === "check" ? GREEN : RED};transform:scale(0)">${e.type === "check" ? CHECK : CROSS}</div>`);
        js.push(`tl.fromTo("#${eid}", { scale: 0, rotation: -25 }, { scale: 1, rotation: 0, duration: 0.3, ease: "back.out(2.6)" }, ${T(a)});`);
        cue(e, e.type === "check" ? "pop" : "error", a, 0.55);
        break;
      }
      case "chip": {
        htm.push(`<div class="chip" id="${eid}" style="left:${P(e.x, W).toFixed(0)}px;top:${P(e.y, H).toFixed(0)}px;${e.color ? `background:${c(e.color)};color:#fff;border-color:${INK}` : ""};opacity:0">${escapeHtml(e.text)}</div>`);
        js.push(`tl.fromTo("#${eid}", { opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1, duration: 0.25, ease: "back.out(2)" }, ${T(a)});`);
        cue(e, "click-soft", a, 0.35);
        break;
      }
      case "bar": {
        const x = P(e.x, W), y = P(e.y, H), w = P(e.w ?? 600, W), h = P(e.h ?? 60, H);
        const from = Math.max(0, Math.min(1, e.from ?? 0)), to = Math.max(0, Math.min(1, e.to ?? 1));
        svg.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" fill="${c(e.track, "#E4DDCC")}" stroke="${INK}" stroke-width="5"/>`);
        svg.push(`<rect id="${eid}" x="${x + 6}" y="${y + 6}" width="${w - 12}" height="${h - 12}" rx="${(h - 12) / 2}" fill="${c(e.color, YEL)}" style="transform-box: fill-box; transform-origin: 0% 50%; transform: scaleX(${from})"/>`);
        js.push(`tl.fromTo("#${eid}", { scaleX: ${from} }, { scaleX: ${to}, duration: ${T(e.dur ?? 1.0)}, ease: "power2.inOut" }, ${T(a)});`);
        break;
      }
      case "gauge": {
        const g = gaugeSvg(eid, e);
        htm.push(`<div id="${eid}" style="position:absolute;left:${(P(e.cx, W) - 200).toFixed(0)}px;top:${(P(e.cy, H) - 175).toFixed(0)}px;width:400px;height:300px;opacity:0">${g.svg}</div>`);
        fade(`#${eid}`, a);
        js.push(g.tween(a + 0.3, e.dur ?? 1.2));
        cue(e, "tick", a + 0.3, 0.45);
        break;
      }
      case "chart": {
        const x = P(e.x, W), y = P(e.y, H), w = P(e.w ?? 1200, W), h = P(e.h ?? 500, H);
        const vals = e.values || [];
        const lo = e.min ?? Math.min(...vals, ...(e.band || [])), hi = e.max ?? Math.max(...vals, ...(e.band || []));
        const X = (i) => x + (vals.length > 1 ? (i * w) / (vals.length - 1) : w / 2), Y = (v) => y + h - ((v - lo) / Math.max(1e-6, hi - lo)) * h;
        svg.push(`<g id="${eid}-ax" opacity="0"><line x1="${x}" y1="${y}" x2="${x}" y2="${y + h}" stroke="${INK}" stroke-width="5"/><line x1="${x}" y1="${y + h}" x2="${x + w}" y2="${y + h}" stroke="${INK}" stroke-width="5"/>${e.band ? `<rect x="${x}" y="${Y(e.band[1])}" width="${w}" height="${Y(e.band[0]) - Y(e.band[1])}" fill="rgba(47,168,79,0.18)" stroke="${GREEN}" stroke-width="3" stroke-dasharray="12 10"/>` : ""}${(e.xlabels || []).map((l, i) => `<text x="${X(i)}" y="${y + h + 44}" text-anchor="middle" font-family='${FONT.mono}' font-weight="700" font-size="26" fill="${MUTED}">${escapeHtml(l)}</text>`).join("")}</g>`);
        fade(`#${eid}-ax`, a);
        const d = vals.map((v, i) => `${i ? "L" : "M"}${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join(" ");
        const len = vals.reduce((s, v, i) => (i ? s + Math.hypot(X(i) - X(i - 1), Y(v) - Y(vals[i - 1])) : 0), 0) + 10;
        svg.push(`<path id="${eid}" d="${d}" fill="none" stroke="${c(e.color, BLUE)}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="${len.toFixed(0)}" stroke-dashoffset="${len.toFixed(0)}"/>`);
        draw(`#${eid}`, len, a + 0.3, e.dur ?? 1.4);
        if (e.marker) {
          const i = e.marker.i ?? vals.length - 1, mx = X(i), my = Y(vals[i]);
          svg.push(`<g id="${eid}-mk" opacity="0"><line x1="${mx}" y1="${my}" x2="${mx}" y2="${y - 10}" stroke="${c(e.marker.color, RED)}" stroke-width="6"/><circle cx="${mx}" cy="${my}" r="12" fill="${c(e.marker.color, RED)}"/></g>`);
          htm.push(`<div class="chip" id="${eid}-ml" style="left:${mx.toFixed(0)}px;top:${(y - 40).toFixed(0)}px;background:${c(e.marker.color, RED)};color:#fff;opacity:0">${escapeHtml(e.marker.label || "")}</div>`);
          const am = a + 0.3 + (e.dur ?? 1.4) * (i / Math.max(1, vals.length - 1)) + 0.1;
          fade(`#${eid}-mk`, am);
          js.push(`tl.fromTo("#${eid}-ml", { opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1, duration: 0.25, ease: "back.out(2)" }, ${T(am)});`);
          cue(e.marker, "pop", am, 0.5);
        }
        break;
      }
      case "counter": {
        const from = Math.round(e.from ?? 0), to = Math.round(e.to ?? from), steps = Math.min(12, Math.abs(to - from));
        const vals = steps ? Array.from({ length: steps + 1 }, (_, i) => Math.round(from + ((to - from) * i) / steps)) : [from];
        htm.push(`<div class="cnt" id="${eid}" style="left:${P(e.x, W).toFixed(0)}px;top:${P(e.y, H).toFixed(0)}px;font-size:${e.size || 120}px;color:${c(e.color, INK)};opacity:0">${vals.map((v, i) => `<span id="${eid}-v${i}" style="${i ? "display:none" : ""}">${v}</span>`).join("")}${e.suffix ? `<small style="font-size:0.38em;margin-left:12px">${escapeHtml(e.suffix)}</small>` : ""}</div>`);
        fade(`#${eid}`, a);
        const d = e.dur ?? 1.0;
        for (let i = 1; i <= steps; i++) js.push(`tl.set("#${eid}-v${i - 1}", { display: "none" }, ${T(a + 0.2 + (d * i) / steps)}); tl.set("#${eid}-v${i}", { display: "inline" }, ${T(a + 0.2 + (d * i) / steps)});`);
        if (steps) cue(e, "tick", a + 0.2, 0.45);
        break;
      }
      case "mover": {
        const pts = (e.path || []).map(([x, y]) => [P(x, W), P(y, H)]);
        if (pts.length < 2) break;
        const s = e.size ?? 70;
        const flip = e.flip ? `<div style="width:100%;height:100%;transform:scaleX(-1)">` : "";
        const inner0 = e.shape === "icon" ? `<img src="${icon(e.key)}" alt="" style="width:${s}px;height:${s}px;object-fit:contain;mix-blend-mode:multiply">` : (SHAPES[e.shape] || SHAPES.dot)(s);
        const inner = flip ? `${flip}${inner0}</div>` : inner0;
        htm.push(`<div class="mv" id="${eid}" style="left:${(pts[0][0] - s / 2).toFixed(0)}px;top:${(pts[0][1] - s / 2).toFixed(0)}px;width:${s}px;height:${s}px;opacity:0">${inner}</div>`);
        const d = Math.min(e.dur ?? 2.0, dur - (a - t) - 0.3);
        const seg = d / (pts.length - 1);
        const kf = pts.slice(1).map(([x, y]) => `{ x: ${(x - pts[0][0]).toFixed(0)}, y: ${(y - pts[0][1]).toFixed(0)}, duration: ${T(seg)} }`).join(", ");
        fade(`#${eid}`, a);
        js.push(`tl.to("#${eid}", { keyframes: [${kf}], ease: "none" }, ${T(a + 0.1)});`);
        if (e.swap) {
          // e.g. the moon turns into the sun at the end of its arc
          const s2 = (SHAPES[e.swap] || SHAPES.sun)(s);
          htm.push(`<div class="mv" id="${eid}-b" style="left:${(pts[pts.length - 1][0] - s / 2).toFixed(0)}px;top:${(pts[pts.length - 1][1] - s / 2).toFixed(0)}px;width:${s}px;height:${s}px;opacity:0">${s2}</div>`);
          js.push(`tl.to("#${eid}", { opacity: 0, duration: 0.25 }, ${T(a + 0.1 + d - 0.1)}); tl.fromTo("#${eid}-b", { opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1, duration: 0.3, ease: "back.out(2)" }, ${T(a + 0.1 + d - 0.1)});`);
        }
        break;
      }
    }
  });

  const file = spec.layout === "file";
  let head = "", tail = "";
  if (file) {
    // case-file page: desk, sheet, manila header strip "FILE NOTE · <JOB> · No. N", paper clip, the fact column, a stamp
    const f = spec.fact || {};
    const det = (f.detail || []).map((l, i) => `<div class="dl" id="${id}-d${i}">${escapeHtml(l)}</div>`).join("");
    // the shot stays underneath (dimmed); the page is drawn at 86 % and slides up over it, then away again
    head = `<div class="dim" id="${id}-dim"></div><div class="pg" id="${id}-pg"><div class="sheet" id="${id}-sh">${kit.inside ? `<img class="tex" src="${kit.inside}" alt="">` : ""}<div class="hdr"><span>${escapeHtml(spec.job || "")}</span><span class="no">No. ${escapeHtml(String(spec.no ?? ""))}</span></div></div>`;
    tail = `<div class="pclip" style="left:930px"></div><div class="fact" style="left:1250px;top:210px"><div class="k">THE FACT</div><div class="h" id="${id}-fh">${escapeHtml(f.title || "")}</div><div class="d">${det}</div></div>${f.stamp !== false ? `<div class="stampv" id="${id}-st" style="left:1300px;top:820px">${escapeHtml(f.stamp || "VERIFIED")}</div>` : ""}</div>`;
    const a0 = t + (f.at ?? 0.6);
    const step = Math.max(0.45, Math.min(1.3, (dur - 2.6) / Math.max(1, (f.detail || []).length + 1)));
    js.push(`tl.fromTo("#${id}-dim", { opacity: 0 }, { opacity: 1, duration: 0.3 }, ${T(t)});`);
    js.push(`tl.fromTo("#${id}-pg", { y: 820, rotation: -3, scale: 0.86 }, { y: 0, rotation: -0.6, scale: 0.86, duration: 0.45, ease: "power3.out" }, ${T(t)});`);
    js.push(`tl.to("#${id}-pg", { y: 900, rotation: 2, duration: 0.35, ease: "power2.in" }, ${T(t + dur - 0.35)});`);
    js.push(`tl.to("#${id}-dim", { opacity: 0, duration: 0.3 }, ${T(t + dur - 0.3)});`);
    js.push(`tl.fromTo("#${id}-fh", { opacity: 0, x: 30 }, { opacity: 1, x: 0, duration: 0.35, ease: "power3.out" }, ${T(a0)});`);
    (f.detail || []).forEach((_, i) => js.push(`tl.fromTo("#${id}-d${i}", { opacity: 0, x: 20 }, { opacity: 1, x: 0, duration: 0.3, ease: "power2.out" }, ${T(a0 + step * (i + 1))});`));
    if (f.stamp !== false) {
      const sa = Math.min(t + dur - 0.9, a0 + step * ((f.detail || []).length + 1) + 0.2);
      js.push(`tl.fromTo("#${id}-st", { scale: 2.4, rotation: -16, opacity: 0 }, { scale: 1, rotation: -7, opacity: 0.92, duration: 0.16, ease: "power4.in" }, ${T(sa)});`);
      js.push(`tl.to("#${id}-sh", { keyframes: [{ x: 7, duration: 0.04 }, { x: -5, duration: 0.05 }, { x: 0, duration: 0.05 }] }, ${T(sa + 0.16)});`);
      sfx.push({ name: "stamp-real", at: sa - 0.02, vol: 0.9 });
    }
  }
  const html = `<div id="${id}" class="clip dg${file ? " file" : ""}" data-start="${T(t)}" data-duration="${T(dur)}" data-track-index="2">${head}${spec.title ? `<div class="ttl" id="${id}-ttl">${escapeHtml(spec.title)}</div>` : ""}${file ? "" : back.join("")}${file ? "" : `<svg class="dgs" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">${svg.join("")}</svg>${htm.join("")}`}${file ? tail.replace(/<\/div>$/, `${back.join("")}<svg class="dgs" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">${svg.join("")}</svg>${htm.join("")}</div>`) : tail}</div>`;
  if (!file) js.unshift(`tl.fromTo("#${id}", { opacity: 0 }, { opacity: 1, duration: 0.22 }, ${T(t)});`);
  if (spec.title) js.splice(1, 0, `tl.fromTo("#${id}-ttl", { y: -30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.35, ease: "power3.out" }, ${T(t + 0.1)});`);
  if (!file) js.push(`tl.to("#${id}", { opacity: 0, duration: 0.22 }, ${T(t + dur - 0.22)});`);
  sfx.unshift({ name: "paper-slide", at: t + 0.02, vol: 0.6 });
  return { html, js: js.join("\n"), sfx };
}
