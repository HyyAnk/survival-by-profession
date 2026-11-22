// Motion layer for picture shots (owner 2026-10-17, learned from the "100 days in a hospital" reference): code-drawn
// motion and marks ON the painted picture, each one timed to the story and, by default, to a sound.
//
//   shot.transition = { type: "dissolve" | "flicker" | "flash", dur }      how this shot arrives over the previous one
//       dissolve: the previous picture fades into this one (state change on a locked plate: lights go out, fire spreads)
//       flicker:  the previous picture stutters bright/dark, then this one fades in (power cut)
//       flash:    a white flash, then this picture (engine roars to life)
//   shot.motion = [ { type, at, ... } ]      whole-picture / anchored motion (x, y in 0..1 of the frame)
//       shake   { at, dur=0.6, amp=12 }                           camera jolt (slam, bolt, impact)            sfx impact-low
//       rings   { x, y, at, dur=1.6, count=3, color }             sound-wave arcs spreading from a source
//       puffs   { x, y, dx=0.6, dy=-1, at, dur=2.5, rate=3, size } steam / smoke puffs bursting from a point  sfx pipe-spray
//       flicker { at, dur=0.8 }                                    lights stutter on the picture              sfx lamp-flicker
//       glow    { x, y, r=0.12, color, at, dur, pulse=0.6 }        a pulsing light (alarm lamp, torch)
//       tint    { color: "red"|"sepia"|"night"|"warm", at, dur, pulse }   colour wash (alarm, memory, power cut)
//       flash   { at }                                             white flash                                 sfx hit-cinematic
//   shot.marks = [ { type, at, ... } ]       annotations; image marks follow the camera, screen marks stay put
//       image:  box { x, y, w, h, color }  ·  circle { x, y, r }  ·  check / cross { x, y }
//               label { x, y, text, tx, ty }  (leader line from the label at tx,ty to the point x,y)
//               arrow { path: [[x,y],…], dur }  (marching chevrons along a path: where a crowd is heading)
//       screen: tag { text, pos: "bl"|"tl"|"tr"|"br" }  (place / object name)
//               counter { icon, from, to, pos }  (icon + number ticking: "🧟 12 → 140")
//               popup { label, icon, value, from, segs: { on, total, was } }  (supply card over the picture)
//               gauge { label, from, to }  (dial, needle 0..1)
//               countdown { from, to, label }  (ring timer)
//               meter { label, from, to, threshold, dur, jitter }  (audio level meter + noise-gate lamp)
//               chat { pos, live, badge ("HOP": offline mesh app instead of ● LIVE), title, viewers: { from, to }, messages: [{ user, text, at, hi: true|"warn" }] }  (stream chat)
//   Every item may set `sfx: "<name>"` or `sfx: false`; `vol`.
import { escapeHtml } from "./overlays.mjs";

const W = 1920, H = 1080;
const C = { yellow: "#FFD23F", red: "#E0312B", green: "#2FA84F", white: "#FFFFFF", ink: "#141414", paper: "#F4EEDF" };
const col = (c, d) => C[c] || c || d;
const px = (v, full) => (Math.abs(v) <= 1.5 ? v * full : v); // 0..1 → px (plain px also accepted)
const T = (v) => (+v).toFixed(3);
const rnd = (n) => (((Math.sin(n * 12.9898 + 78.233) * 43758.5453) % 1) + 1) % 1;

export const MOTION_CSS = `
.shot .sk { position: absolute; left: 0; top: 0; width: ${W}px; height: ${H}px; }
.shot .cam { position: absolute; left: 0; top: 0; width: ${W}px; height: ${H}px; will-change: transform; }
.shot .cam img.kb, .shot .cam img.under { position: absolute; left: 0; top: 0; width: ${W}px; height: ${H}px; object-fit: cover; }
.mv-svg { position: absolute; left: 0; top: 0; width: ${W}px; height: ${H}px; overflow: visible; pointer-events: none; }
.mv-puff { position: absolute; border-radius: 50%; background: radial-gradient(circle, rgba(255,255,255,0.95) 0%, rgba(240,240,240,0.75) 45%, rgba(230,230,230,0) 72%); opacity: 0; }
.mv-glow { position: absolute; border-radius: 50%; opacity: 0; mix-blend-mode: screen; }
.mv-wash { position: absolute; left: 0; top: 0; width: ${W}px; height: ${H}px; opacity: 0; pointer-events: none; }
.mv-flash { position: absolute; left: 0; top: 0; width: ${W}px; height: ${H}px; background: #fff; opacity: 0; }
.mk-pop { position: absolute; width: 74px; height: 74px; margin: -37px 0 0 -37px; border-radius: 50%; border: 5px solid #fff; box-shadow: 0 4px 10px rgba(0,0,0,0.45); display: flex; align-items: center; justify-content: center; }
.mk-pop svg { width: 44px; height: 44px; }
.mk-label { position: absolute; transform: translate(-50%, -50%); padding: 8px 18px; background: #fff; border: 4px solid ${C.ink}; border-radius: 10px; box-shadow: 4px 5px 0 rgba(0,0,0,0.55);
  font-family: "Inter", sans-serif; font-weight: 900; font-size: 30px; letter-spacing: 0.04em; color: ${C.ink}; text-transform: uppercase; white-space: nowrap; }
.mk-tag { position: absolute; padding: 10px 22px; background: #fff; border: 4px solid ${C.ink}; border-radius: 8px; box-shadow: 5px 6px 0 rgba(0,0,0,0.55);
  font-family: "Inter", sans-serif; font-weight: 900; font-size: 34px; letter-spacing: 0.08em; color: ${C.ink}; text-transform: uppercase; white-space: nowrap; }
.mk-counter { position: absolute; display: flex; align-items: center; gap: 14px; }
.mk-counter .ic { width: 86px; height: 86px; border-radius: 50%; background: #fff; border: 5px solid ${C.ink}; overflow: hidden; display: flex; align-items: center; justify-content: center; box-shadow: 4px 5px 0 rgba(0,0,0,0.5); }
.mk-counter .ic img { width: 76px; height: 76px; object-fit: contain; }
.mk-counter .n { font-family: "Inter", sans-serif; font-weight: 900; font-size: 92px; line-height: 1; color: #fff; -webkit-text-stroke: 5px ${C.ink}; paint-order: stroke fill; text-shadow: 5px 6px 0 rgba(0,0,0,0.55); }
.mk-popup { position: absolute; left: 70px; bottom: 90px; display: flex; align-items: center; gap: 26px; padding: 22px 34px; background: ${C.paper}; border: 5px solid ${C.ink}; border-radius: 14px; box-shadow: 8px 9px 0 rgba(0,0,0,0.55); }
.mk-popup img { width: 110px; height: 110px; object-fit: contain; mix-blend-mode: multiply; }
.mk-popup .lab { font-family: "IBM Plex Mono", monospace; font-weight: 700; font-size: 30px; letter-spacing: 0.16em; color: #6E6A62; text-transform: uppercase; }
.mk-popup .segs { display: flex; gap: 7px; margin-top: 10px; }
.mk-popup .seg { width: 26px; height: 40px; border-radius: 5px; border: 3px solid ${C.ink}; background: transparent; }
.mk-popup .seg.on { background: #D9452B; } .mk-popup .seg.gone { background: #D9452B; }
.mk-popup .val { font-family: "Inter", sans-serif; font-weight: 900; font-size: 64px; line-height: 1; color: ${C.ink}; white-space: nowrap; margin-left: 10px; position: relative; }
.mk-popup .was { position: absolute; left: 0; top: 0; color: #8C857A; white-space: nowrap; }
.mk-popup .was i { position: absolute; left: -4px; right: -4px; top: 52%; height: 7px; background: ${C.red}; transform-origin: left center; }
.mk-gauge { position: absolute; right: 80px; bottom: 90px; width: 400px; height: 300px; background: ${C.paper}; border: 5px solid ${C.ink}; border-radius: 16px; box-shadow: 8px 9px 0 rgba(0,0,0,0.55); }
.mk-gauge .lab { position: absolute; left: 0; right: 0; bottom: 14px; text-align: center; font-family: "IBM Plex Mono", monospace; font-weight: 700; font-size: 28px; letter-spacing: 0.16em; color: ${C.ink}; }
.mk-chat { position: absolute; width: 640px; background: rgba(250,248,242,0.97); border: 5px solid ${C.ink}; border-radius: 16px; box-shadow: 8px 9px 0 rgba(0,0,0,0.55); overflow: hidden; }
.mk-chat .hd { display: flex; align-items: center; gap: 16px; padding: 12px 20px; background: ${C.ink}; color: #fff; font-family: "Inter", sans-serif; font-weight: 900; font-size: 28px; letter-spacing: 0.06em; }
.mk-chat .live { padding: 3px 12px; background: ${C.red}; border-radius: 6px; font-size: 24px; }
.mk-chat .live.off { background: #6E6A62; }
.mk-chat .live.hop { background: #1F7A99; }
.mk-chat .eye { display: flex; align-items: center; gap: 8px; margin-left: auto; }
.mk-chat .eye svg { width: 34px; height: 34px; }
.mk-chat .eye .v { position: relative; min-width: 60px; }
.mk-chat .body { padding: 10px 20px 14px; display: flex; flex-direction: column; gap: 8px; }
.mk-chat .msg { font-family: "Inter", sans-serif; font-size: 29px; line-height: 1.25; color: ${C.ink}; padding: 6px 10px; border-radius: 8px; opacity: 0; }
.mk-chat .msg b { font-weight: 900; margin-right: 10px; }
.mk-chat .msg.hi { background: #DCEFF5; border-left: 7px solid #1F7A99; }
.mk-chat .msg.warn { background: #FBE3DF; border-left: 7px solid ${C.red}; }
.mk-meter { position: absolute; right: 80px; bottom: 90px; width: 620px; padding: 18px 26px 16px; background: ${C.paper}; border: 5px solid ${C.ink}; border-radius: 16px; box-shadow: 8px 9px 0 rgba(0,0,0,0.55); font-family: "IBM Plex Mono", monospace; color: ${C.ink}; }
.mk-meter .top { display: flex; align-items: center; justify-content: space-between; margin-bottom: 14px; }
.mk-meter .lab { font-weight: 700; font-size: 28px; letter-spacing: 0.16em; }
.mk-meter .st { position: relative; width: 210px; height: 44px; }
.mk-meter .st span { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; gap: 10px; border-radius: 22px; font-family: "Inter", sans-serif; font-weight: 900; font-size: 22px; letter-spacing: 0.08em; }
.mk-meter .st .cl { background: #D8D2C4; color: #6E6A62; border: 3px solid #9C968A; }
.mk-meter .st .op { background: ${C.red}; color: #fff; border: 3px solid ${C.ink}; box-shadow: 0 0 18px rgba(224,49,43,0.75); }
.mk-meter .st i { width: 14px; height: 14px; border-radius: 50%; background: currentColor; }
.mk-meter .bar { position: relative; height: 54px; display: flex; gap: 4px; padding: 6px; background: #1C1C1C; border-radius: 8px; }
.mk-meter .bar b { flex: 1; border-radius: 3px; }
.mk-meter .cover { position: absolute; top: 6px; bottom: 6px; right: 6px; background: #2A2A2A; border-radius: 3px; }
.mk-meter .th { position: absolute; top: -8px; bottom: -3px; width: 6px; margin-left: -3px; background: #fff; border: 2px solid ${C.ink}; border-radius: 3px; }
.mk-meter .db { position: relative; height: 26px; margin-top: 8px; font-size: 18px; font-weight: 700; color: #6E6A62; }
.mk-meter .db span { position: absolute; transform: translateX(-50%); }
.mk-meter .db .thd { color: ${C.ink}; letter-spacing: 0.08em; }
.mk-batt { position: absolute; right: 80px; bottom: 90px; padding: 18px 26px 18px; background: ${C.paper}; border: 5px solid ${C.ink}; border-radius: 16px; box-shadow: 8px 9px 0 rgba(0,0,0,0.55); font-family: "IBM Plex Mono", monospace; color: ${C.ink}; }
.mk-batt .lab { font-weight: 700; font-size: 26px; letter-spacing: 0.16em; margin-bottom: 12px; }
.mk-batt .row { display: flex; align-items: center; gap: 22px; }
.mk-batt .cells { display: flex; flex-direction: column; gap: 10px; }
.mk-batt .cell { position: relative; width: 250px; height: 74px; border: 6px solid ${C.ink}; border-radius: 12px; padding: 6px; display: flex; gap: 5px; background: #fff; }
.mk-batt .cell::after { content: ""; position: absolute; right: -18px; top: 18px; width: 10px; height: 26px; background: ${C.ink}; border-radius: 0 5px 5px 0; }
.mk-batt .cell b { flex: 1; border-radius: 4px; background: ${C.green}; }
.mk-batt .cell .cv { position: absolute; top: 6px; bottom: 6px; right: 6px; background: #fff; }
.mk-batt .pct { position: relative; width: 170px; height: 90px; font-family: "Inter", sans-serif; font-weight: 900; font-size: 72px; line-height: 90px; text-align: center; }
.mk-batt .pct span { position: absolute; inset: 0; }
.mk-batt .flat { color: ${C.red}; font-size: 54px; letter-spacing: 0.04em; }
.mk-timer { position: absolute; right: 56px; top: 132px; display: flex; align-items: center; gap: 22px; padding: 18px 28px 18px 20px; background: rgba(14,14,16,0.86); border: 3px solid rgba(255,255,255,0.14); border-radius: 22px; box-shadow: 0 10px 30px rgba(0,0,0,0.55); opacity: 0; }
.mk-timer.alert { border-color: rgba(224,49,43,0.9); box-shadow: 0 0 34px rgba(224,49,43,0.55), 0 10px 30px rgba(0,0,0,0.55); }
.mk-timer svg { width: 112px; height: 112px; flex: none; }
.mk-timer .info { display: flex; flex-direction: column; gap: 4px; }
.mk-timer .lab { font-family: "IBM Plex Mono", monospace; font-weight: 700; font-size: 22px; letter-spacing: 0.22em; color: rgba(255,255,255,0.72); }
.mk-timer .clock { display: flex; align-items: baseline; font-family: "IBM Plex Mono", monospace; font-weight: 700; font-size: 78px; line-height: 1; color: #fff; }
.mk-timer .d { position: relative; width: 0.62em; height: 1em; }
.mk-timer .d span { position: absolute; left: 0; top: 0; width: 100%; text-align: center; opacity: 0; }
.mk-timer .colon { position: relative; width: 0.36em; height: 1em; }
.mk-timer .colon::before, .mk-timer .colon::after { content: ""; position: absolute; left: 50%; width: 0.12em; height: 0.12em; margin-left: -0.06em; border-radius: 50%; background: currentColor; }
.mk-timer .colon::before { top: 0.28em; } .mk-timer .colon::after { top: 0.62em; }
.mk-timer .on { position: absolute; right: 26px; bottom: 16px; padding: 2px 12px; background: ${C.green}; color: #fff; border-radius: 6px; font-family: "Inter", sans-serif; font-weight: 900; font-size: 22px; letter-spacing: 0.1em; opacity: 0; }
.mk-tbar { position: absolute; left: 50%; bottom: 38px; width: 1060px; margin-left: -530px; opacity: 0; font-family: "IBM Plex Mono", monospace; }
.mk-tbar .top { display: flex; align-items: baseline; justify-content: space-between; margin-bottom: 9px; text-shadow: 0 2px 6px rgba(0,0,0,0.85); }
.mk-tbar .lab { position: relative; font-weight: 700; font-size: 19px; letter-spacing: 0.24em; color: rgba(255,255,255,0.86); }
.mk-tbar .lab span { position: absolute; left: 0; top: 0; white-space: nowrap; }
.mk-tbar .lab .warn { color: #FF5A4E; opacity: 0; }
.mk-tbar .end { font-weight: 700; font-size: 16px; letter-spacing: 0.2em; color: rgba(255,255,255,0.55); }
.mk-tbar .track { position: relative; height: 6px; border-radius: 3px; background: rgba(255,255,255,0.22); box-shadow: 0 1px 6px rgba(0,0,0,0.7); }
.mk-tbar .glow { position: absolute; inset: -6px; border-radius: 9px; box-shadow: 0 0 18px 4px rgba(224,49,43,0.85); opacity: 0; }
.mk-tbar .tfill { position: absolute; left: 0; top: 0; bottom: 0; width: 100%; border-radius: 3px; background: ${C.yellow}; transform-origin: 0 50%; transform: scaleX(0); }
.mk-tbar .knob { position: absolute; top: 50%; left: 0; width: 14px; height: 14px; margin: -7px 0 0 -7px; border-radius: 50%; background: #fff; box-shadow: 0 0 10px 2px rgba(255,210,63,0.9); }
.mk-tbar .tick { position: absolute; top: -4px; width: 2px; height: 14px; margin-left: -1px; background: rgba(255,255,255,0.55); }
.mk-tbar .tl { position: absolute; top: 14px; transform: translateX(-50%); font-size: 14px; font-weight: 700; letter-spacing: 0.08em; color: rgba(255,255,255,0.6); text-shadow: 0 1px 4px rgba(0,0,0,0.9); }
.mk-tbar .shine { position: absolute; top: -3px; bottom: -3px; left: 0; width: 160px; border-radius: 6px; background: linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,240,180,0.95) 50%, rgba(255,255,255,0) 100%); opacity: 0; }
.mk-tbar .burst { position: absolute; top: 50%; left: 0; width: 14px; height: 14px; margin: -7px 0 0 -7px; border-radius: 50%; border: 3px solid ${C.yellow}; opacity: 0; }
.mk-tbar .track-in { position: absolute; inset: 0; transform-origin: 0 50%; }
.mk-tbar .on { position: absolute; right: -6px; top: -36px; padding: 1px 10px; border-radius: 5px; background: ${C.green}; color: #fff; font-family: "Inter", sans-serif; font-weight: 900; font-size: 17px; letter-spacing: 0.1em; opacity: 0; }
.mk-count { position: absolute; width: 230px; height: 230px; }
.mk-count .num { position: absolute; left: 0; top: 0; width: 230px; height: 230px; display: flex; flex-direction: column; align-items: center; justify-content: center; font-family: "Inter", sans-serif; font-weight: 900; color: #fff; }
.mk-count .num b { font-size: 108px; line-height: 0.9; -webkit-text-stroke: 4px ${C.ink}; paint-order: stroke fill; }
.mk-count .num small { font-size: 22px; letter-spacing: 0.18em; }
.mk-count .lim { position: absolute; left: 50%; top: -34px; transform: translateX(-50%); padding: 4px 14px; background: ${C.red}; color: #fff; border-radius: 8px; font-family: "Inter", sans-serif; font-weight: 900; font-size: 20px; letter-spacing: 0.06em; white-space: nowrap; }
`;

const CHECK = `<svg viewBox="0 0 24 24"><path d="M4 12.5l5 5L20 6.5" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const CROSS = `<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/></svg>`;
const DEFAULT_SFX = { shake: "impact-low", puffs: "pipe-spray", flicker: "lamp-flicker", flash: "hit-cinematic", box: "marker-squeak", circle: "marker-squeak", check: "pop", cross: "error", label: "click-soft", tag: "click-soft", counter: "tick", popup: "paper-slide", gauge: "tick", countdown: "stopwatch-tick" };
const WASH = { red: "rgba(200,20,30,0.38)", sepia: "rgba(150,110,60,0.42)", night: "rgba(10,20,60,0.55)", warm: "rgba(255,170,60,0.28)" };

/**
 * Build the motion layer of one picture shot.
 * ctx = { sid, t (local start), dur, prevImg, icon(key) → url|"", hasSfx(name) }
 * Returns { camInner, skInner, after (html above .sk), js: [], sfx: [{ name, at, vol, dur }], wrap: bool }
 */
// auto-contrast (owner 2026-10-17): a white arrow / ring / leader on a bright part of the picture is unreadable, so marks
// without an explicit colour turn red (lines: dark ink) where the picture under them is bright. ctx.lum(x, y) → 0..1.
const BRIGHT = 0.62;
function brightAt(ctx, pts) {
  if (!ctx.lum || !pts.length) return false;
  const v = pts.map(([x, y]) => ctx.lum(x, y)).filter((n) => n != null);
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length > BRIGHT : false;
}
function along(pts, n = 6) {
  // sample points along a polyline (0..1 coords)
  const out = [];
  for (let i = 1; i < pts.length; i++) for (let k = 0; k <= n; k++) out.push([pts[i - 1][0] + ((pts[i][0] - pts[i - 1][0]) * k) / n, pts[i - 1][1] + ((pts[i][1] - pts[i - 1][1]) * k) / n]);
  return out;
}

/** Dial gauge used by marks and diagrams: card 400×300, arc red→yellow→green, E/F ends, ticks, a needle at "from" that
 *  swings to "to" (0..1). Returns { svg, tween(at, dur) }. */
export function gaugeSvg(id, { from = 0.5, to = from, label = "", text = "" } = {}) {
  const cx = 200, cy = 175, r = 128;
  const clamp = (v) => Math.max(0, Math.min(1, v));
  const ang = (v) => -120 + 240 * clamp(v);
  const pt = (deg, rr) => [cx + rr * Math.sin((deg * Math.PI) / 180), cy - rr * Math.cos((deg * Math.PI) / 180)];
  const arc = (a0, a1, c) => {
    const [x0, y0] = pt(a0, r), [x1, y1] = pt(a1, r);
    return `<path d="M${x0.toFixed(1)} ${y0.toFixed(1)} A${r} ${r} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)}" stroke="${c}" stroke-width="26" fill="none"/>`;
  };
  const ticks = Array.from({ length: 9 }, (_, i) => {
    const d = -120 + 30 * i, [x0, y0] = pt(d, r - 22), [x1, y1] = pt(d, r - (i % 2 ? 32 : 40));
    return `<line x1="${x0.toFixed(1)}" y1="${y0.toFixed(1)}" x2="${x1.toFixed(1)}" y2="${y1.toFixed(1)}" stroke="${C.ink}" stroke-width="${i % 2 ? 3 : 5}" stroke-linecap="round"/>`;
  }).join("");
  const [ex, ey] = pt(-120, r + 26), [fx, fy] = pt(120, r + 26);
  const lab = String(label || "");
  const fs = Math.max(16, Math.min(28, Math.floor(340 / (0.62 * Math.max(1, lab.length)))));
  const svg = `<svg viewBox="0 0 400 300" width="400" height="300">${arc(-120, -40, C.red)}${arc(-40, 40, C.yellow)}${arc(40, 120, C.green)}${ticks}<text x="${ex.toFixed(0)}" y="${(ey + 8).toFixed(0)}" text-anchor="middle" font-family="Inter, sans-serif" font-weight="900" font-size="24" fill="${C.ink}">E</text><text x="${fx.toFixed(0)}" y="${(fy + 8).toFixed(0)}" text-anchor="middle" font-family="Inter, sans-serif" font-weight="900" font-size="24" fill="${C.ink}">F</text><g id="${id}-nd" transform="rotate(${ang(from).toFixed(1)} ${cx} ${cy})"><polygon points="${cx - 7},${cy} ${cx},${cy - r + 30} ${cx + 7},${cy}" fill="${C.red}" stroke="${C.ink}" stroke-width="3" stroke-linejoin="round"/></g><circle cx="${cx}" cy="${cy}" r="15" fill="${C.ink}"/>${text ? `<text x="${cx}" y="${cy + 62}" text-anchor="middle" font-family="Inter, sans-serif" font-weight="900" font-size="34" fill="${C.ink}">${escapeHtml(text)}</text>` : ""}<text x="${cx}" y="${text ? 288 : 270}" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-weight="700" font-size="${fs}" letter-spacing="3" fill="${C.ink}">${escapeHtml(lab.toUpperCase())}</text></svg>`;
  const tween = (at, dur) => `tl.fromTo("#${id}-nd", { attr: { transform: "rotate(${ang(from).toFixed(1)} ${cx} ${cy})" } }, { attr: { transform: "rotate(${ang(to).toFixed(1)} ${cx} ${cy})" }, duration: ${(+dur).toFixed(3)}, ease: "back.out(1.6)" }, ${(+at).toFixed(3)});`;
  return { svg, tween };
}

export function motionLayer(s, ctx) {
  const { sid, t, dur } = ctx;
  const js = [], sfx = [], cam = [], sk = [];
  const at = (v) => t + Math.max(0, Math.min(dur - 0.05, +v || 0));
  const cue = (item, name, when, vol = 0.8, d) => {
    const n = item.sfx === false ? null : item.sfx || name;
    if (n) sfx.push({ name: n, at: when, vol: item.vol ?? vol, dur: d });
  };
  let under = "";
  let tr = s.transition ? (typeof s.transition === "string" ? { type: s.transition } : s.transition) : null;
  if (tr && tr.type !== "flash" && !ctx.prevImg) tr = null; // nothing to dissolve from (first picture of a segment)

  // ---- transition: the previous picture under this one ----
  if (tr) {
    const d = Math.min(dur * 0.8, tr.dur ?? (tr.type === "flicker" ? 1.4 : tr.type === "flash" ? 0.5 : 0.9));
    if (tr.type !== "flash") under = `<img class="under" src="${ctx.prevImg}" alt="" data-layout-allow-overflow>`;
    if (tr.type === "dissolve") {
      js.push(`tl.fromTo("#${sid} .cam img.kb", { opacity: 0 }, { opacity: 1, duration: ${T(d)}, ease: "sine.inOut" }, ${T(t)});`);
    } else if (tr.type === "flicker") {
      // the old state stutters (bright / dim) for ~60 %, then the new state fades in
      const f = d * 0.6;
      const steps = [1, 0.45, 1, 0.3, 0.9, 0.2, 0.7].map((b, i) => `{ filter: "brightness(${b})", duration: ${T(f / 7)} }`).join(", ");
      js.push(`tl.set("#${sid} .cam img.kb", { opacity: 0 }, ${T(t)});`);
      js.push(`tl.to("#${sid} .cam img.under", { keyframes: [${steps}], ease: "steps(1)" }, ${T(t)});`);
      js.push(`tl.to("#${sid} .cam img.kb", { opacity: 1, duration: ${T(d - f)}, ease: "sine.inOut" }, ${T(t + f)});`);
      cue(tr, "lamp-flicker", t, 0.8);
    } else if (tr.type === "flash") {
      sk.push(`<div class="mv-flash" id="${sid}-trf"></div>`);
      js.push(`tl.fromTo("#${sid}-trf", { opacity: 1 }, { opacity: 0, duration: ${T(d)}, ease: "power2.out" }, ${T(t)});`);
    }
  }

  // ---- motion ----
  const svgCam = [];
  (s.motion || []).forEach((m, k) => {
    const a = at(m.at), mid = `${sid}-m${k}`;
    const x = px(m.x ?? 0.5, W), y = px(m.y ?? 0.5, H);
    switch (m.type) {
      case "shake": {
        const d = m.dur ?? 0.6, amp = m.amp ?? 12, n = Math.max(4, Math.round(d / 0.05));
        const kf = Array.from({ length: n }, (_, i) => {
          const f = amp * (1 - i / n);
          return `{ x: ${((rnd(k * 31 + i) - 0.5) * 2 * f).toFixed(1)}, y: ${((rnd(k * 17 + i + 5) - 0.5) * 2 * f).toFixed(1)}, duration: ${T(d / n)} }`;
        });
        js.push(`tl.to("#${sid} .sk", { keyframes: [${kf.join(", ")}, { x: 0, y: 0, duration: 0.05 }] }, ${T(a)});`);
        cue(m, DEFAULT_SFX.shake, a, 0.9);
        break;
      }
      case "rings": {
        const rr = m.r ?? 0.33, cx0 = m.x ?? 0.5, cy0 = m.y ?? 0.5;
        const n = m.count ?? 3, d = m.dur ?? 1.6, c = m.color ? col(m.color) : brightAt(ctx, [[cx0, cy0], [cx0 + rr * 0.5, cy0], [cx0 - rr * 0.5, cy0], [cx0, cy0 - rr * 0.5]]) ? C.red : "#ffffff";
        for (let i = 0; i < n; i++) {
          svgCam.push(`<circle id="${mid}-${i}" cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="40" fill="none" stroke="${c}" stroke-width="5" opacity="0"/>`);
          js.push(`tl.fromTo("#${mid}-${i}", { attr: { r: 40 }, opacity: 0.95 }, { immediateRender: false, attr: { r: ${Math.round(px(m.r ?? 0.33, W))} }, opacity: 0, duration: ${T(d)}, ease: "power1.out" }, ${T(a + (i * d) / (n + 1))});`);
        }
        if (m.repeat) {
          for (let r = 1; r <= m.repeat; r++)
            for (let i = 0; i < n; i++) js.push(`tl.fromTo("#${mid}-${i}", { attr: { r: 40 }, opacity: 0.95 }, { immediateRender: false, attr: { r: ${Math.round(px(m.r ?? 0.33, W))} }, opacity: 0, duration: ${T(d)}, ease: "power1.out" }, ${T(Math.min(t + dur - d, a + r * d + (i * d) / (n + 1)))});`);
        }
        if (m.sfx) cue(m, null, a, 0.8);
        break;
      }
      case "puffs": {
        const d = Math.min(m.dur ?? 2.5, t + dur - a), rate = m.rate ?? 3, n = Math.max(2, Math.round(d * rate));
        const size = px(m.size ?? 0.05, W), dx = m.dx ?? 0.6, dy = m.dy ?? -1;
        for (let i = 0; i < n; i++) {
          const id = `${mid}-${i}`, s0 = size * (0.7 + rnd(k * 7 + i) * 0.5);
          cam.push(`<div class="mv-puff" id="${id}" style="left:${(x - s0 / 2).toFixed(0)}px;top:${(y - s0 / 2).toFixed(0)}px;width:${s0.toFixed(0)}px;height:${s0.toFixed(0)}px"></div>`);
          const travel = size * (2.2 + rnd(i + 3) * 1.5), life = 0.9 + rnd(i + 9) * 0.5;
          js.push(`tl.fromTo("#${id}", { opacity: 0.95, scale: 0.35, x: 0, y: 0 }, { immediateRender: false, opacity: 0, scale: ${(2.2 + rnd(i) * 0.8).toFixed(2)}, x: ${(dx * travel + (rnd(i + 1) - 0.5) * size).toFixed(0)}, y: ${(dy * travel).toFixed(0)}, duration: ${T(life)}, ease: "power2.out" }, ${T(a + (i * d) / n)});`);
        }
        cue(m, DEFAULT_SFX.puffs, a, 0.7, d);
        break;
      }
      case "flicker": {
        const d = m.dur ?? 0.8, n = 8;
        const kf = Array.from({ length: n }, (_, i) => `{ filter: "brightness(${i % 2 ? (0.25 + rnd(i) * 0.3).toFixed(2) : 1})", duration: ${T(d / n)} }`).join(", ");
        js.push(`tl.to("#${sid} .cam", { keyframes: [${kf}, { filter: "brightness(${m.end ?? 1})", duration: 0.05 }], ease: "steps(1)" }, ${T(a)});`);
        cue(m, DEFAULT_SFX.flicker, a, 0.8);
        break;
      }
      case "glow": {
        const r = px(m.r ?? 0.12, W), c = col(m.color, "rgba(255,60,40,0.9)");
        cam.push(`<div class="mv-glow" id="${mid}" style="left:${(x - r).toFixed(0)}px;top:${(y - r).toFixed(0)}px;width:${(2 * r).toFixed(0)}px;height:${(2 * r).toFixed(0)}px;background:radial-gradient(circle, ${c} 0%, rgba(0,0,0,0) 70%)"></div>`);
        const d = Math.min(m.dur ?? dur, t + dur - a), p = m.pulse ?? 0.6;
        js.push(`tl.to("#${mid}", { opacity: 0.9, duration: ${T(p / 2)}, yoyo: true, repeat: ${Math.max(1, Math.floor(d / (p / 2)) - 1)}, ease: "sine.inOut" }, ${T(a)});`);
        break;
      }
      case "tint": {
        const c = WASH[m.color] || m.color || WASH.red;
        sk.push(`<div class="mv-wash" id="${mid}" style="background:${c};mix-blend-mode:${m.color === "sepia" ? "color" : "multiply"}"></div>`);
        const d = Math.min(m.dur ?? dur, t + dur - a);
        if (m.pulse) js.push(`tl.fromTo("#${mid}", { opacity: 0 }, { opacity: 1, duration: ${T(m.pulse / 2)}, yoyo: true, repeat: ${Math.max(1, Math.floor(d / (m.pulse / 2)) - 1)}, ease: "sine.inOut" }, ${T(a)});`);
        else js.push(`tl.fromTo("#${mid}", { opacity: 0 }, { opacity: 1, duration: 0.35 }, ${T(a)});`);
        break;
      }
      case "flash": {
        sk.push(`<div class="mv-flash" id="${mid}"></div>`);
        js.push(`tl.fromTo("#${mid}", { opacity: 0.95 }, { opacity: 0, duration: 0.45, ease: "power2.out" }, ${T(a)});`);
        cue(m, DEFAULT_SFX.flash, a, 0.6);
        break;
      }
    }
  });

  // ---- marks ----
  (s.marks || []).forEach((m, k) => {
    const a = at(m.at ?? 0.4), mid = `${sid}-k${k}`;
    const x = px(m.x ?? 0.5, W), y = px(m.y ?? 0.5, H);
    switch (m.type) {
      case "box": {
        const bw = m.w ?? 0.2, bh = m.h ?? 0.15, bx = m.x ?? 0.5, by = m.y ?? 0.5;
        const w = px(bw, W), h = px(bh, H), c = m.color ? col(m.color) : brightAt(ctx, [[bx - bw / 2, by], [bx + bw / 2, by], [bx, by - bh / 2], [bx, by + bh / 2]]) ? C.red : C.yellow, len = 2 * (w + h);
        svgCam.push(`<rect id="${mid}" x="${(x - w / 2).toFixed(0)}" y="${(y - h / 2).toFixed(0)}" width="${w.toFixed(0)}" height="${h.toFixed(0)}" rx="14" fill="${m.fill ? c + "2E" : "none"}" stroke="${c}" stroke-width="9" stroke-dasharray="${len.toFixed(0)}" stroke-dashoffset="${len.toFixed(0)}"/>`);
        js.push(`tl.to("#${mid}", { strokeDashoffset: 0, duration: 0.45, ease: "power2.out" }, ${T(a)});`);
        if (m.label) {
          cam.push(`<div class="mk-tag" id="${mid}-l" style="left:${(x - w / 2).toFixed(0)}px;top:${(y - h / 2 - 66).toFixed(0)}px;background:${c};font-size:28px;padding:6px 14px">${escapeHtml(m.label)}</div>`);
          js.push(`tl.fromTo("#${mid}-l", { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.25 }, ${T(a + 0.35)});`);
        }
        cue(m, DEFAULT_SFX.box, a, 0.5);
        break;
      }
      case "circle": {
        const r = px(m.r ?? 0.07, W), c = col(m.color, C.red), len = 2 * Math.PI * r * 1.05;
        svgCam.push(`<ellipse id="${mid}" cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" rx="${r.toFixed(0)}" ry="${(r * (m.squash ?? 0.85)).toFixed(0)}" fill="none" stroke="${c}" stroke-width="9" stroke-linecap="round" stroke-dasharray="${len.toFixed(0)}" stroke-dashoffset="${len.toFixed(0)}" transform="rotate(-8 ${x.toFixed(0)} ${y.toFixed(0)})"/>`);
        js.push(`tl.to("#${mid}", { strokeDashoffset: 0, duration: 0.5, ease: "power2.inOut" }, ${T(a)});`);
        cue(m, DEFAULT_SFX.circle, a, 0.5);
        break;
      }
      case "check":
      case "cross": {
        const good = m.type === "check";
        cam.push(`<div class="mk-pop" id="${mid}" style="left:${x.toFixed(0)}px;top:${y.toFixed(0)}px;background:${good ? C.green : C.red}">${good ? CHECK : CROSS}</div>`);
        js.push(`tl.fromTo("#${mid}", { scale: 0, rotation: -25 }, { scale: 1, rotation: 0, duration: 0.32, ease: "back.out(2.6)" }, ${T(a)});`);
        cue(m, DEFAULT_SFX[m.type], a, 0.6);
        break;
      }
      case "label": {
        // keep the label box inside the frame (≈ 19 px per character + padding at 30 px Inter Black)
        const halfW = (String(m.text).length * 19 + 50) / 2;
        const tx = Math.max(halfW + 20, Math.min(W - halfW - 20, px(m.tx ?? (m.x ?? 0.5) + 0.12, W))), ty = Math.max(50, Math.min(H - 50, px(m.ty ?? (m.y ?? 0.5) - 0.12, H)));
        const lc = brightAt(ctx, along([[tx / W, ty / H], [m.x ?? 0.5, m.y ?? 0.5]])) ? C.ink : "#fff";
        svgCam.push(`<line id="${mid}-ln" x1="${tx.toFixed(0)}" y1="${ty.toFixed(0)}" x2="${x.toFixed(0)}" y2="${y.toFixed(0)}" stroke="${lc}" stroke-width="5" stroke-linecap="round" opacity="0"/><circle id="${mid}-dt" cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="9" fill="#fff" stroke="${C.ink}" stroke-width="3" opacity="0"/>`);
        cam.push(`<div class="mk-label" id="${mid}" style="left:${tx.toFixed(0)}px;top:${ty.toFixed(0)}px">${escapeHtml(m.text)}</div>`);
        js.push(`tl.fromTo("#${mid}", { scale: 0.6, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.25, ease: "back.out(2)" }, ${T(a)});`);
        js.push(`tl.to("#${mid}-ln, #${mid}-dt", { opacity: 1, duration: 0.2 }, ${T(a + 0.15)});`);
        cue(m, DEFAULT_SFX.label, a, 0.4);
        break;
      }
      case "arrow": {
        const pts = (m.path || []).map(([px0, py0]) => [px(px0, W), px(py0, H)]);
        if (pts.length < 2) break;
        const dpath = pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(0)} ${p[1].toFixed(0)}`).join(" ");
        const c = m.color ? col(m.color) : brightAt(ctx, along(m.path)) ? C.red : "#ffffff";
        const [p1, p2] = [pts[pts.length - 2], pts[pts.length - 1]];
        const ang = (Math.atan2(p2[1] - p1[1], p2[0] - p1[0]) * 180) / Math.PI;
        svgCam.push(`<path id="${mid}" d="${dpath}" fill="none" stroke="${c}" stroke-width="10" stroke-linecap="round" stroke-dasharray="26 34" opacity="0"/><path id="${mid}-h" d="M-26 -22 L6 0 L-26 22" fill="none" stroke="${c}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" opacity="0" transform="translate(${p2[0].toFixed(0)} ${p2[1].toFixed(0)}) rotate(${ang.toFixed(1)})"/>`);
        const d = Math.min(m.dur ?? dur, t + dur - a);
        js.push(`tl.to("#${mid}, #${mid}-h", { opacity: 0.9, duration: 0.25 }, ${T(a)});`);
        js.push(`tl.fromTo("#${mid}", { strokeDashoffset: 0 }, { strokeDashoffset: ${-Math.round(60 * d * 2.2)}, duration: ${T(d)}, ease: "none" }, ${T(a)});`);
        break;
      }
      case "tag": {
        const pos = m.pos || "bl";
        const style = { bl: "left:70px;bottom:110px", tl: "left:70px;top:150px", tr: "right:70px;top:150px", br: "right:70px;bottom:110px" }[pos] || "left:70px;bottom:110px";
        sk.push(`<div class="mk-tag" id="${mid}" style="${style}">${escapeHtml(m.text)}</div>`);
        js.push(`tl.fromTo("#${mid}", { opacity: 0, x: ${pos.endsWith("r") ? 40 : -40} }, { opacity: 1, x: 0, duration: 0.3, ease: "power3.out" }, ${T(a)});`);
        cue(m, DEFAULT_SFX.tag, a, 0.35);
        break;
      }
      case "counter": {
        const pos = m.pos || "tl";
        const style = { tl: "left:60px;top:140px", tr: "right:60px;top:140px", bl: "left:60px;bottom:110px", br: "right:60px;bottom:110px" }[pos];
        const ic = m.icon ? ctx.icon(m.icon) : "";
        const from = Math.round(m.from ?? m.to ?? 0), to = Math.round(m.to ?? from);
        // seek-safe count: the in-between numbers are stacked spans switched on with tl.set (no onUpdate)
        const steps = Math.min(12, Math.abs(to - from));
        const vals = steps ? Array.from({ length: steps + 1 }, (_, i) => Math.round(from + ((to - from) * i) / steps)) : [from];
        const nums = vals.map((v, i) => `<span id="${mid}-v${i}" style="${i ? "display:none" : ""}">${v}</span>`).join("");
        sk.push(`<div class="mk-counter" id="${mid}" style="${style}">${ic ? `<div class="ic"><img src="${ic}" alt=""></div>` : ""}<div class="n">${nums}</div></div>`);
        js.push(`tl.fromTo("#${mid}", { scale: 0.5, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.3, ease: "back.out(2)" }, ${T(a)});`);
        if (steps) {
          const d = Math.min(m.dur ?? 1.2, t + dur - a - 0.4);
          for (let i = 1; i <= steps; i++) {
            const when = a + 0.3 + d * Math.pow(i / steps, 0.7);
            js.push(`tl.set("#${mid}-v${i - 1}", { display: "none" }, ${T(when)}); tl.set("#${mid}-v${i}", { display: "inline" }, ${T(when)});`);
            if (i % Math.ceil(steps / 8) === 0) cue(m, DEFAULT_SFX.counter, when, 0.4);
          }
          js.push(`tl.fromTo("#${mid} .n", { scale: 1.25 }, { scale: 1, duration: 0.25, ease: "back.out(3)" }, ${T(a + 0.3 + d)});`);
        }
        break;
      }
      case "popup": {
        const ic = m.icon ? ctx.icon(m.icon) : "";
        const segs = m.segs;
        const segHtml = segs ? `<div class="segs">${Array.from({ length: segs.total }, (_, i) => `<i class="seg${i < (segs.was ?? segs.on) ? " on" : ""}" id="${mid}-s${i}"></i>`).join("")}</div>` : "";
        const was = m.from != null ? `<span class="was" id="${mid}-w">${escapeHtml(String(m.from))}<i id="${mid}-x"></i></span>` : "";
        sk.push(`<div class="mk-popup" id="${mid}" style="${m.pos === "br" ? "left:auto;right:70px" : ""}">${ic ? `<img src="${ic}" alt="">` : ""}<div><div class="lab">${escapeHtml(m.label || "")}</div>${segHtml}</div><div class="val">${was}<span id="${mid}-v">${escapeHtml(String(m.value ?? ""))}</span></div></div>`);
        js.push(`tl.fromTo("#${mid}", { y: 160, opacity: 0 }, { y: 0, opacity: 1, duration: 0.4, ease: "back.out(1.4)" }, ${T(a)});`);
        if (was) {
          js.push(`tl.set("#${mid}-v", { opacity: 0 }, ${T(a)});`);
          js.push(`tl.fromTo("#${mid}-x", { scaleX: 0 }, { scaleX: 1, duration: 0.25, ease: "power2.out" }, ${T(a + 0.7)});`);
          js.push(`tl.to("#${mid}-w", { y: -46, opacity: 0, duration: 0.3 }, ${T(a + 1.05)});`);
          js.push(`tl.fromTo("#${mid}-v", { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: 0.3, ease: "back.out(2)" }, ${T(a + 1.15)});`);
        }
        if (segs && segs.was != null && segs.was !== segs.on) {
          const lo = Math.min(segs.on, segs.was), hi = Math.max(segs.on, segs.was);
          const ids = Array.from({ length: hi - lo }, (_, i) => `#${mid}-s${lo + i}`).join(", ");
          if (segs.on < segs.was) js.push(`tl.to("${ids}", { backgroundColor: "rgba(0,0,0,0)", duration: 0.12, stagger: 0.1 }, ${T(a + 0.75)});`);
          else js.push(`tl.fromTo("${ids}", { backgroundColor: "rgba(0,0,0,0)" }, { backgroundColor: "#2FA84F", duration: 0.12, stagger: 0.1 }, ${T(a + 0.75)});`);
        }
        cue(m, DEFAULT_SFX.popup, a, 0.6);
        if (was) cue(m, "tick", a + 1.15, 0.5);
        break;
      }
      case "gauge": {
        // owner 2026-10-17: the needle must visibly sit at "from" and swing to "to" (the first version lost it). The needle
        // turns through the SVG transform attribute (rotate(deg cx cy)) — exact in seek/render, no CSS transform-origin.
        const g = gaugeSvg(mid, m);
        sk.push(`<div class="mk-gauge" id="${mid}" style="${m.pos === "bl" ? "right:auto;left:80px" : m.pos === "tr" ? "bottom:auto;top:150px" : m.pos === "tl" ? "right:auto;left:80px;bottom:auto;top:150px" : ""}">${g.svg}</div>`);
        js.push(`tl.fromTo("#${mid}", { y: 160, opacity: 0 }, { y: 0, opacity: 1, duration: 0.4, ease: "back.out(1.4)" }, ${T(a)});`);
        js.push(g.tween(a + 0.45, m.dur ?? 1.2));
        cue(m, DEFAULT_SFX.gauge, a + 0.45, 0.5);
        break;
      }
      case "battery": {
        // battery level (owner 2026-10-18: a fuel-style dial read wrong for batteries). `count` battery outlines drain
        // from → to (0..1) together; segments turn green → yellow → red, a big % ticks down, "FLAT" blinks at 0.
        // { label, from, to, count=1, dur=1.6, pos }
        const IN = 226, n = Math.max(1, Math.min(4, m.count ?? 1));
        const from = Math.max(0, Math.min(1, m.from ?? 1)), to = Math.max(0, Math.min(1, m.to ?? 0));
        const colorAt = (lv) => (lv > 0.5 ? C.green : lv > 0.2 ? C.yellow : C.red);
        const cell = (i) => `<div class="cell">${"<b></b>".repeat(5)}<div class="cv" id="${mid}-c${i}" style="width:${((1 - from) * IN).toFixed(0)}px"></div></div>`;
        const steps = 12, d = m.dur ?? 1.6, t0 = a + 0.45;
        const lvAt = (i) => from + (to - from) * (i / steps);
        const pcts = Array.from({ length: steps + 1 }, (_, i) => `<span id="${mid}-p${i}" style="${i ? "display:none;" : ""}color:${colorAt(lvAt(i))}">${Math.round(lvAt(i) * 100)}%</span>`).join("");
        const flat = to <= 0.001 ? `<span class="flat" id="${mid}-f" style="display:none">FLAT</span>` : "";
        const posCss = { bl: "right:auto;left:80px", tr: "bottom:auto;top:150px", tl: "right:auto;left:80px;bottom:auto;top:150px" }[m.pos] || "";
        sk.push(`<div class="mk-batt" id="${mid}" style="${posCss}"><div class="lab">${escapeHtml(String(m.label || "BATTERY").toUpperCase())}</div><div class="row"><div class="cells">${Array.from({ length: n }, (_, i) => cell(i)).join("")}</div><div class="pct">${pcts}${flat}</div></div></div>`);
        js.push(`tl.fromTo("#${mid}", { y: 160, opacity: 0 }, { y: 0, opacity: 1, duration: 0.4, ease: "back.out(1.4)" }, ${T(a)});`);
        js.push(`tl.set("#${mid} .cell b", { backgroundColor: "${colorAt(from)}" }, ${T(a)});`);
        for (let i = 1; i <= steps; i++) {
          const when = t0 + (d * i) / steps, lv = lvAt(i);
          for (let c = 0; c < n; c++) js.push(`tl.set("#${mid}-c${c}", { width: ${((1 - lv) * IN).toFixed(0)} }, ${T(when)});`);
          js.push(`tl.set("#${mid} .cell b", { backgroundColor: "${colorAt(lv)}" }, ${T(when)}); tl.set("#${mid}-p${i - 1}", { display: "none" }, ${T(when)}); tl.set("#${mid}-p${i}", { display: "block" }, ${T(when)});`);
        }
        if (flat) {
          const ft = t0 + d + 0.15;
          js.push(`tl.set("#${mid}-p${steps}", { display: "none" }, ${T(ft)}); tl.set("#${mid}-f", { display: "block" }, ${T(ft)});`);
          for (let k3 = 0, tt = ft + 0.35; tt < t + dur - 0.1 && k3 < 8; k3++, tt += 0.35) js.push(`tl.set("#${mid}-f", { opacity: ${k3 % 2 ? 1 : 0.15} }, ${T(tt)});`);
        }
        cue(m, m.sfx === undefined ? "power-down" : null, t0 + d, 0.5);
        break;
      }
      case "meter": {
        // audio level meter (owner 2026-10-18: a fuel-style E/F dial read wrong for a noise gate). Segmented bar green →
        // yellow → red, a THRESHOLD marker, a GATE CLOSED / OPEN lamp that lights while the level is over the threshold.
        // { label, from, to, threshold=0.55, dur=0.6, jitter=0.05 (keeps bouncing round "to"), pos }  levels 0..1
        const IN = 556, NSEG = 24, th = m.threshold ?? 0.55;
        const from = Math.max(0, Math.min(1, m.from ?? 0.1)), to = Math.max(0, Math.min(1, m.to ?? from));
        const segs = Array.from({ length: NSEG }, (_, i) => { const p = (i + 0.5) / NSEG; return `<b style="background:${p < 0.6 ? C.green : p < 0.85 ? C.yellow : C.red}"></b>`; }).join("");
        const dbs = [["-60", 0], ["-40", 0.3], ["-20", 0.6], ["-10", 0.8], ["0", 1]].filter(([, p]) => Math.abs(p - th) > 0.14).map(([t0, p]) => `<span style="left:${(6 + p * IN).toFixed(0)}px">${t0}</span>`).join("") + `<span class="thd" style="left:${(6 + th * IN).toFixed(0)}px">▲ THRESHOLD</span>`;
        const posCss = { bl: "right:auto;left:80px", tr: "bottom:auto;top:150px", tl: "right:auto;left:80px;bottom:auto;top:150px" }[m.pos] || "";
        sk.push(`<div class="mk-meter" id="${mid}" style="${posCss}"><div class="top"><span class="lab">${escapeHtml(String(m.label || "NOISE GATE").toUpperCase())}</span><span class="st"><span class="cl" id="${mid}-c" style="opacity:${from >= th ? 0 : 1}"><i></i>GATE CLOSED</span><span class="op" id="${mid}-o" style="opacity:${from >= th ? 1 : 0}"><i></i>GATE OPEN</span></span></div><div class="bar">${segs}<div class="cover" id="${mid}-v" style="width:${((1 - from) * IN).toFixed(0)}px"></div><div class="th" style="left:${(6 + th * IN).toFixed(0)}px"></div></div><div class="db">${dbs}</div></div>`);
        js.push(`tl.fromTo("#${mid}", { y: 160, opacity: 0 }, { y: 0, opacity: 1, duration: 0.4, ease: "back.out(1.4)" }, ${T(a)});`);
        // seek-safe level steps (tl.set on the cover width every 70 ms): rise from → to (small overshoot), then jitter
        const t0 = a + 0.45, rise = m.dur ?? 0.6, endT = t + dur - 0.05, jit = m.jitter ?? 0.05;
        let open = from >= th, k2 = 0;
        for (let tt = t0; tt < endT; tt += 0.07, k2++) {
          const u = Math.min(1, (tt - t0) / rise);
          let lv = u < 1 ? from + (to - from) * (1 - Math.pow(1 - u, 3)) * (1 + 0.08 * Math.sin(u * Math.PI)) : to + (rnd(k * 97 + k2) - 0.5) * 2 * jit;
          lv = Math.max(0.02, Math.min(1, lv));
          js.push(`tl.set("#${mid}-v", { width: ${((1 - lv) * IN).toFixed(0)} }, ${T(tt)});`);
          const nowOpen = lv >= th;
          if (nowOpen !== open) {
            js.push(`tl.set("#${mid}-o", { opacity: ${nowOpen ? 1 : 0} }, ${T(tt)}); tl.set("#${mid}-c", { opacity: ${nowOpen ? 0 : 1} }, ${T(tt)});`);
            open = nowOpen;
          }
        }
        if (m.sfx) cue(m, null, t0, 0.5);
        break;
      }
      case "chat": {
        // live-stream chat panel (H1-E002 streamer, 2026-10-18): header LIVE · 👁 viewers (from → to), then each message
        // slides in at its own `at` (seconds from the shot start). msg = { user, text, at, hi?: true | "warn", color? }
        const pos = m.pos || "br";
        const style = { br: "right:60px;bottom:100px", bl: "left:60px;bottom:100px", tr: "right:60px;top:140px", tl: "left:60px;top:140px" }[pos] || "right:60px;bottom:100px";
        const vf = m.viewers ? Math.round(m.viewers.from ?? m.viewers.to ?? 0) : null, vt = m.viewers ? Math.round(m.viewers.to ?? vf) : null;
        const fmt = (n) => (n >= 10000 ? `${(n / 1000).toFixed(n % 1000 ? 1 : 0)}K` : n.toLocaleString("en-US"));
        const steps = m.viewers ? Math.min(10, Math.abs(vt - vf)) : 0;
        const vals = steps ? Array.from({ length: steps + 1 }, (_, i) => Math.round(vf + ((vt - vf) * i) / steps)) : vf != null ? [vf] : [];
        const EYE = `<svg viewBox="0 0 24 24"><path d="M1.5 12S5.5 5 12 5s10.5 7 10.5 7-4 7-10.5 7S1.5 12 1.5 12z" fill="none" stroke="#fff" stroke-width="2.4"/><circle cx="12" cy="12" r="3.4" fill="#fff"/></svg>`;
        const eye = vals.length ? `<span class="eye">${EYE}<span class="v">${vals.map((v, i) => `<span id="${mid}-v${i}" style="${i ? "display:none" : ""}">${fmt(v)}</span>`).join("")}</span></span>` : "";
        const UC = ["#7A3FB8", "#1F7A99", "#B8562B", "#2F8A4A", "#9C2F6B"];
        const ucol = (u) => UC[[...String(u)].reduce((a, ch) => a + ch.charCodeAt(0), 0) % UC.length];
        const msgs = (m.messages || []).map((g, i) => {
          const cls = g.hi === "warn" ? " warn" : g.hi ? " hi" : "";
          return `<div class="msg${cls}" id="${mid}-m${i}"><b style="color:${g.color || ucol(g.user || "")}">${escapeHtml(g.user || "")}</b>${escapeHtml(g.text || "")}</div>`;
        }).join("");
        // owner rule "never an empty box": the message area stays collapsed (header bar only) until the first message lands
        const firstAt = (m.messages || []).length ? Math.max(at(m.messages[0].at ?? (m.at ?? 0.4) + 0.6), a + 0.3) : null;
        sk.push(`<div class="mk-chat" id="${mid}" style="${style}"><div class="hd"><span class="live${m.badge ? " hop" : m.live === false ? " off" : ""}">${m.badge ? escapeHtml(m.badge) : m.live === false ? "OFFLINE" : "● LIVE"}</span>${m.title ? `<span>${escapeHtml(m.title)}</span>` : ""}${eye}</div>${msgs ? `<div class="body" id="${mid}-b" style="display:none">${msgs}</div>` : ""}</div>`);
        js.push(`tl.fromTo("#${mid}", { y: 140, opacity: 0 }, { y: 0, opacity: 1, duration: 0.4, ease: "back.out(1.4)" }, ${T(a)});`);
        if (firstAt != null) js.push(`tl.set("#${mid}-b", { display: "flex" }, ${T(firstAt)});`);
        if (steps) {
          const d = Math.min(m.viewers.dur ?? 1.4, t + dur - a - 0.5);
          for (let i = 1; i <= steps; i++) {
            const when = a + 0.4 + d * Math.pow(i / steps, 0.7);
            js.push(`tl.set("#${mid}-v${i - 1}", { display: "none" }, ${T(when)}); tl.set("#${mid}-v${i}", { display: "inline" }, ${T(when)});`);
          }
          cue(m, DEFAULT_SFX.counter, a + 0.4, 0.35);
        }
        (m.messages || []).forEach((g, i) => {
          const when = at(g.at ?? (m.at ?? 0.4) + 0.6 + i * 1.1);
          js.push(`tl.fromTo("#${mid}-m${i}", { opacity: 0, x: 30 }, { opacity: 1, x: 0, duration: 0.28, ease: "power2.out" }, ${T(Math.max(when, a + 0.3))});`);
          if (m.sfx !== false) sfx.push({ name: g.sfx || "click-soft", at: Math.max(when, a + 0.3), vol: g.vol ?? 0.35 });
        });
        break;
      }
      case "countdown": {
        const from = m.from ?? 10, to = m.to ?? 0, step = from > to ? -1 : 1, n = Math.abs(to - from);
        const per = Math.min(1, (t + dur - a - 0.3) / Math.max(1, n));
        const R = 92, len = 2 * Math.PI * R;
        const style = m.x != null ? `left:${(x - 115).toFixed(0)}px;top:${(y - 115).toFixed(0)}px` : "left:845px;top:300px";
        const nums = Array.from({ length: n + 1 }, (_, i) => `<div class="num" id="${mid}-n${i}" style="opacity:${i ? 0 : 1}"><b>${from + step * i}</b><small>${escapeHtml(m.unit || "SECONDS")}</small></div>`).join("");
        sk.push(`<div class="mk-count" id="${mid}" style="${style}"><svg viewBox="0 0 230 230" width="230" height="230"><circle cx="115" cy="115" r="104" fill="rgba(20,20,20,0.82)"/><circle cx="115" cy="115" r="${R}" fill="none" stroke="rgba(255,255,255,0.18)" stroke-width="14"/><circle id="${mid}-ring" cx="115" cy="115" r="${R}" fill="none" stroke="${C.red}" stroke-width="14" stroke-linecap="round" stroke-dasharray="${len.toFixed(1)}" stroke-dashoffset="0" transform="rotate(-90 115 115)"/></svg>${nums}${m.label ? `<div class="lim">${escapeHtml(m.label)}</div>` : ""}</div>`);
        js.push(`tl.fromTo("#${mid}", { scale: 0.6, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.3, ease: "back.out(2)" }, ${T(a)});`);
        js.push(`tl.fromTo("#${mid}-ring", { strokeDashoffset: 0 }, { strokeDashoffset: ${(len * (step < 0 ? 1 : -1)).toFixed(1)}, duration: ${T(per * n)}, ease: "none" }, ${T(a + 0.3)});`);
        for (let i = 1; i <= n; i++) {
          js.push(`tl.set("#${mid}-n${i - 1}", { opacity: 0 }, ${T(a + 0.3 + i * per)}); tl.fromTo("#${mid}-n${i}", { opacity: 0, scale: 1.4 }, { opacity: 1, scale: 1, duration: 0.15 }, ${T(a + 0.3 + i * per)});`);
          cue(m, DEFAULT_SFX.countdown, a + 0.3 + i * per, 0.45);
        }
        break;
      }
    }
  });

  // leader lines, rings and frames sit UNDER the label boxes and pops (a line must never cross its own label)
  if (svgCam.length) cam.unshift(`<svg class="mv-svg" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">${svgCam.join("")}</svg>`);
  return { under, camInner: cam.join(""), skInner: sk.join(""), js, sfx };
}

/**
 * Continuous countdown across shots (owner 2026-10-19: a per-shot "N MINUTES" ring that blinks in and out across a
 * 25 s scene is wrong — a timer scene needs ONE clock on screen the whole time, running smoothly in mm:ss).
 * shots.json → timers: [{ id, label, keys: [{ line, at?, value (seconds left) }], hold? }] → build.mjs passes segment-local
 * key times. The story clock is interpolated linearly between keys (story time runs faster than screen time); digits
 * switch with tl.set every `step` s (seek-safe, no onUpdate); the ring drains with tweens between keys; < 60 s left =
 * red alert pulse; at 0 an "ON" chip, then it fades out after `hold` s. `hide` = [[a, b], …] windows (full-frame cards).
 */
export function timerLayer(id, { label = "TIMER", keys = [], hold = 1.6, hide = [], step = 0.2, alertBelow = 60, onText = "ON" }) {
  const K = [...keys].sort((a, b) => a.t - b.t);
  if (K.length < 2) return { html: "", js: [] };
  const t0 = K[0].t, tEnd = K[K.length - 1].t, total = K[0].v;
  const valAt = (t) => {
    if (t <= t0) return K[0].v;
    for (let i = 1; i < K.length; i++) if (t <= K[i].t) return K[i - 1].v + ((K[i].v - K[i - 1].v) * (t - K[i - 1].t)) / Math.max(0.001, K[i].t - K[i - 1].t);
    return K[K.length - 1].v;
  };
  const R = 46, LEN = 2 * Math.PI * R;
  const digits = (v) => {
    const s = Math.max(0, Math.ceil(v - 1e-6)), m = Math.floor(s / 60), r = s % 60;
    return [Math.floor(m / 10) % 10, m % 10, Math.floor(r / 10), r % 10];
  };
  const dHtml = (p) => `<span class="d">${Array.from({ length: 10 }, (_, k) => `<span id="${id}-d${p}-${k}">${k}</span>`).join("")}</span>`;
  const html = `<div id="${id}" class="clip mk-timer" data-start="${T(Math.max(0, t0 - 0.2))}" data-duration="${T(tEnd - t0 + hold + 0.8)}" data-track-index="6">
  <svg viewBox="0 0 112 112"><circle cx="56" cy="56" r="${R}" fill="none" stroke="rgba(255,255,255,0.15)" stroke-width="10"/><circle id="${id}-ring" cx="56" cy="56" r="${R}" fill="none" stroke="${C.yellow}" stroke-width="10" stroke-linecap="round" stroke-dasharray="${LEN.toFixed(1)}" stroke-dashoffset="0" transform="rotate(-90 56 56)"/><circle id="${id}-dot" cx="56" cy="56" r="9" fill="${C.yellow}"/></svg>
  <div class="info"><div class="lab">${escapeHtml(String(label).toUpperCase())}</div><div class="clock">${dHtml(0)}${dHtml(1)}<span class="colon"></span>${dHtml(2)}${dHtml(3)}</div></div>
  <div class="on" id="${id}-on">${escapeHtml(onText)}</div>
</div>`;
  const js = [];
  const off = (v) => (LEN * (1 - Math.max(0, Math.min(1, v / total)))).toFixed(1);
  js.push(`tl.fromTo("#${id}", { opacity: 0, y: -20 }, { opacity: 1, y: 0, duration: 0.45, ease: "power2.out" }, ${T(t0)});`);
  // ring drains key to key (linear, like the clock)
  for (let i = 1; i < K.length; i++) js.push(`tl.fromTo("#${id}-ring", { attr: { "stroke-dashoffset": ${off(K[i - 1].v)} } }, { attr: { "stroke-dashoffset": ${off(K[i].v)} }, duration: ${T(K[i].t - K[i - 1].t)}, ease: "none", immediateRender: false }, ${T(K[i - 1].t)});`);
  // digits: initial state + a switch whenever a digit changes
  let cur = digits(valAt(t0));
  cur.forEach((d, p) => js.push(`tl.set("#${id}-d${p}-${d}", { opacity: 1 }, ${T(t0)});`));
  let alert = valAt(t0) < alertBelow;
  if (alert) js.push(`tl.set("#${id}", { attr: { class: "clip mk-timer alert" } }, ${T(t0)}); tl.set("#${id}-ring, #${id}-dot", { attr: { stroke: "${C.red}", fill: "${C.red}" } }, ${T(t0)});`);
  for (let i = 1; t0 + i * step < tEnd - 1e-6; i++) {
    const t = t0 + i * step;
    const nd = digits(valAt(Math.min(t, tEnd)));
    nd.forEach((d, p) => {
      if (d !== cur[p]) js.push(`tl.set("#${id}-d${p}-${cur[p]}", { opacity: 0 }, ${T(t)}); tl.set("#${id}-d${p}-${d}", { opacity: 1 }, ${T(t)});`);
    });
    cur = nd;
    if (!alert && valAt(t) < alertBelow) {
      alert = true;
      js.push(`tl.set("#${id}", { attr: { class: "clip mk-timer alert" } }, ${T(t)}); tl.set("#${id}-ring", { attr: { stroke: "${C.red}" } }, ${T(t)}); tl.set("#${id}-dot", { attr: { fill: "${C.red}" } }, ${T(t)});`);
      js.push(`tl.fromTo("#${id} .clock", { scale: 1 }, { scale: 1.06, duration: 0.25, yoyo: true, repeat: ${Math.max(1, Math.floor((tEnd - t) / 0.25) - 1)}, ease: "sine.inOut" }, ${T(t)});`);
    }
  }
  // land exactly on 00:00 at the last key (the step loop can stop a hair short)
  const zd = digits(K[K.length - 1].v);
  zd.forEach((d, p) => {
    if (d !== cur[p]) js.push(`tl.set("#${id}-d${p}-${cur[p]}", { opacity: 0 }, ${T(tEnd)}); tl.set("#${id}-d${p}-${d}", { opacity: 1 }, ${T(tEnd)});`);
  });
  // zero: ON chip, then fade out
  js.push(`tl.fromTo("#${id}-on", { opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1, duration: 0.25, ease: "back.out(2.5)" }, ${T(tEnd)});`);
  js.push(`tl.to("#${id}", { opacity: 0, y: -16, duration: 0.6, ease: "power2.in" }, ${T(tEnd + hold)});`);
  // full-frame cards in between: step aside, come back
  for (const [a, b] of hide) {
    if (b <= t0 || a >= tEnd) continue;
    js.push(`tl.to("#${id}", { opacity: 0, duration: 0.2 }, ${T(Math.max(t0 + 0.5, a - 0.05))}); tl.to("#${id}", { opacity: 1, duration: 0.3 }, ${T(b)});`);
  }
  return { html, js };
}

/**
 * Thin progress bar for a timer that runs across shots (owner 2026-10-19: the big mm:ss clock pulled the eye; a slim
 * bar at the bottom with fixed milestones, filling smoothly with no jumping digits, a stronger warning near the end).
 * Same input as timerLayer. The fill = elapsed share of the story clock, interpolated linearly between the keys (tweens,
 * seek-safe). Ticks every `tickEvery` story seconds with small minute labels; < alertBelow s left → red fill, glow pulse,
 * label "LAST MINUTE"; at 0 a flash + "ON", then it fades after `hold`. `hide` windows = full-frame cards.
 */
export function timerBar(id, { label = "TIMER", keys = [], hold = 1.6, hide = [], alertBelow = 60, onText = "ON", tickEvery = 300, warnText = "LAST MINUTE" }) {
  const K = [...keys].sort((a, b) => a.t - b.t);
  if (K.length < 2) return { html: "", js: [] };
  const t0 = K[0].t, tEnd = K[K.length - 1].t, total = K[0].v;
  const pct = (v) => (100 * (1 - Math.max(0, Math.min(total, v)) / total)).toFixed(2);
  const ticks = [];
  for (let v = total; v >= -1e-6; v -= tickEvery) ticks.push(Math.max(0, v));
  if (ticks[ticks.length - 1] > 0) ticks.push(0);
  const mins = (v) => (v === 0 ? "0" : `${Math.round(v / 60)}`);
  const tickHtml = ticks.map((v, i) => `${i > 0 && i < ticks.length - 1 ? `<i class="tick" id="${id}-tk${i}" style="left:${pct(v)}%"></i>` : ""}<span class="tl" id="${id}-tn${i}" style="left:${pct(v)}%">${mins(v)}</span>`).join("");
  const html = `<div id="${id}" class="clip mk-tbar" data-start="${T(Math.max(0, t0 - 0.2))}" data-duration="${T(tEnd - t0 + hold + 0.8)}" data-track-index="6">
  <div class="top"><span class="lab"><span id="${id}-l1">${escapeHtml(String(label).toUpperCase())}</span><span class="warn" id="${id}-l2">${escapeHtml(warnText)}</span>&nbsp;</span><span class="end" id="${id}-e">MIN LEFT</span></div>
  <div class="track" id="${id}-t"><div class="glow" id="${id}-g"></div><div class="tfill" id="${id}-f"></div>${tickHtml}<div class="shine" id="${id}-sh"></div><div class="burst" id="${id}-b"></div><div class="knob" id="${id}-k"></div><div class="on" id="${id}-on">${escapeHtml(onText)}</div></div>
</div>`;
  const js = [];
  // entrance = "timer armed" (owner 2026-10-19: the viewer must notice the timer start): the track draws in left→right,
  // milestones pop in one by one, the label slides in, the knob drops in with a ring burst, a light sweeps the bar + a ping
  const e0 = t0 - 0.15;
  js.push(`tl.fromTo("#${id}", { opacity: 0 }, { opacity: 1, duration: 0.15 }, ${T(e0)});`);
  js.push(`tl.fromTo("#${id}-t", { scaleX: 0 }, { scaleX: 1, duration: 0.55, ease: "power3.out", transformOrigin: "0% 50%" }, ${T(e0)});`);
  js.push(`tl.fromTo("#${id} .lab", { x: -40, opacity: 0 }, { x: 0, opacity: 1, duration: 0.5, ease: "power3.out" }, ${T(e0 + 0.1)});`);
  js.push(`tl.fromTo("#${id} .end", { opacity: 0 }, { opacity: 1, duration: 0.4 }, ${T(e0 + 0.35)});`);
  ticks.forEach((v, i) => {
    const at = e0 + 0.2 + i * 0.09;
    if (i > 0 && i < ticks.length - 1) js.push(`tl.fromTo("#${id}-tk${i}", { scaleY: 0 }, { scaleY: 1, duration: 0.25, ease: "back.out(3)" }, ${T(at)});`);
    js.push(`tl.fromTo("#${id}-tn${i}", { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.25, ease: "power2.out" }, ${T(at)});`);
  });
  js.push(`tl.set("#${id}-k", { scale: 0 }, ${T(e0)});`);
  js.push(`tl.fromTo("#${id}-k", { scale: 0 }, { scale: 1, duration: 0.45, ease: "back.out(4)", immediateRender: false }, ${T(e0 + 0.5)});`);
  js.push(`tl.fromTo("#${id}-b", { scale: 1, opacity: 0.95 }, { scale: 5, opacity: 0, duration: 0.7, ease: "power2.out", immediateRender: false }, ${T(e0 + 0.55)});`);
  js.push(`tl.fromTo("#${id}-sh", { x: -160, opacity: 1 }, { x: 1060, opacity: 1, duration: 0.9, ease: "power1.inOut", immediateRender: false }, ${T(e0 + 0.6)}); tl.set("#${id}-sh", { opacity: 0 }, ${T(e0 + 1.5)});`);
  const sfx = [{ name: "ping", at: e0 + 0.55, vol: 0.5 }];
  for (let i = 1; i < K.length; i++) {
    const a = pct(K[i - 1].v), b = pct(K[i].v), d = T(K[i].t - K[i - 1].t), at = T(K[i - 1].t);
    // transforms only (seek-by-frame capture: width/left snap to whole pixels and stutter)
    js.push(`tl.fromTo("#${id}-f", { scaleX: ${(a / 100).toFixed(4)} }, { scaleX: ${(b / 100).toFixed(4)}, duration: ${d}, ease: "none", immediateRender: ${i === 1} }, ${at});`);
    js.push(`tl.fromTo("#${id}-k", { x: ${(a * 10.6).toFixed(2)} }, { x: ${(b * 10.6).toFixed(2)}, duration: ${d}, ease: "none", immediateRender: ${i === 1} }, ${at});`);
  }
  // when does the story clock cross the alert threshold?
  let tWarn = null;
  for (let i = 1; i < K.length && tWarn == null; i++) {
    const a = K[i - 1], b = K[i];
    if (a.v >= alertBelow && b.v < alertBelow) tWarn = a.t + ((a.v - alertBelow) / Math.max(1e-6, a.v - b.v)) * (b.t - a.t);
    else if (a.v < alertBelow) tWarn = a.t;
  }
  if (tWarn != null && tWarn < tEnd) {
    const w = T(tWarn), reps = Math.max(1, Math.floor((tEnd - tWarn) / 0.45) - 1);
    js.push(`tl.to("#${id}-f", { backgroundColor: "${C.red}", duration: 0.3 }, ${w});`);
    js.push(`tl.to("#${id}-k", { boxShadow: "0 0 14px 4px rgba(224,49,43,0.95)", duration: 0.3 }, ${w});`);
    js.push(`tl.to("#${id}-l1", { opacity: 0, duration: 0.2 }, ${w}); tl.to("#${id}-l2", { opacity: 1, duration: 0.2 }, ${w});`);
    js.push(`tl.fromTo("#${id}-g", { opacity: 0 }, { opacity: 1, duration: 0.45, yoyo: true, repeat: ${reps}, ease: "sine.inOut" }, ${w});`);
    js.push(`tl.fromTo("#${id}-k", { scale: 1 }, { scale: 1.6, duration: 0.45, yoyo: true, repeat: ${reps}, ease: "sine.inOut" }, ${w});`);
  }
  // zero: flash, ON chip, fade out
  js.push(`tl.to("#${id}-g", { opacity: 0, duration: 0.15 }, ${T(tEnd)});`);
  js.push(`tl.fromTo("#${id}-f", { backgroundColor: "#ffffff" }, { backgroundColor: "${C.green}", duration: 0.6, ease: "power2.out", immediateRender: false }, ${T(tEnd)});`);
  js.push(`tl.to("#${id}-e", { opacity: 0, duration: 0.15 }, ${T(tEnd - 0.1)});`);
  js.push(`tl.to("#${id}-l2", { opacity: 0, duration: 0.2 }, ${T(tEnd)}); tl.to("#${id}-l1", { opacity: 1, duration: 0.2 }, ${T(tEnd)});`);
  js.push(`tl.fromTo("#${id}-on", { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.25, ease: "back.out(2.5)" }, ${T(tEnd + 0.05)});`);
  js.push(`tl.to("#${id}", { opacity: 0, y: 10, duration: 0.6, ease: "power2.in" }, ${T(tEnd + hold)});`);
  for (const [a, b] of hide) {
    if (b <= t0 || a >= tEnd) continue;
    js.push(`tl.to("#${id}", { opacity: 0, duration: 0.2 }, ${T(Math.max(t0 + 0.5, a - 0.05))}); tl.to("#${id}", { opacity: 1, duration: 0.3 }, ${T(b)});`);
  }
  return { html, js, sfx };
}
