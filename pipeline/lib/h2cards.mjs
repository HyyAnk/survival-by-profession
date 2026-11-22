// H2 full-frame cards. FILE NOTE page = owner-chosen design A (2026-10-17): a case-file page on the world's desk,
// an illustration print taped on the left with handwritten red callouts, a kicker + League Gothic title + three
// icon rows on the right, a red rubber stamp that slams down at the end. Times are segment-local seconds.
import { escapeHtml } from "./overlays.mjs";

const RED = "#C8102E", INK = "#1E1E1E";
const ICON = {
  snow: `<path d="M27,4 V50 M7,15 L47,39 M47,15 L7,39" stroke="#2f6fa6" stroke-width="5" stroke-linecap="round"/>`,
  cal: `<rect x="6" y="10" width="42" height="38" rx="5" fill="none" stroke="${RED}" stroke-width="5"/><path d="M6,21 H48 M17,4 V14 M37,4 V14" stroke="${RED}" stroke-width="5" stroke-linecap="round"/>`,
  sun: `<circle cx="27" cy="27" r="11" fill="none" stroke="#e2873a" stroke-width="5"/><path d="M27,3 V10 M27,44 V51 M3,27 H10 M44,27 H51" stroke="#e2873a" stroke-width="5" stroke-linecap="round"/><path d="M8,8 L46,46" stroke="#141414" stroke-width="5" stroke-linecap="round"/>`,
  drop: `<path d="M27,5 C36,18 43,27 43,35 A16,16 0 1 1 11,35 C11,27 18,18 27,5 Z" fill="none" stroke="#2f6fa6" stroke-width="5"/>`,
  clock: `<circle cx="27" cy="27" r="21" fill="none" stroke="${INK}" stroke-width="5"/><path d="M27,14 V27 L36,33" stroke="${RED}" stroke-width="5" stroke-linecap="round"/>`,
  cup: `<path d="M9,16 H39 V36 A12,12 0 0 1 27,48 H21 A12,12 0 0 1 9,36 Z M39,22 H45 A6,6 0 0 1 45,34 H39" fill="none" stroke="${INK}" stroke-width="5"/><path d="M18,4 C15,8 21,10 18,13 M28,4 C25,8 31,10 28,13" stroke="#8a8a8a" stroke-width="3" fill="none"/>`,
  hand: `<path d="M16,48 C10,40 8,30 9,22 C9,18 15,18 16,22 L17,28 L17,9 C17,5 23,5 23,9 L23,24 L24,6 C24,2 30,2 30,6 L30,24 L32,9 C32,5 38,5 38,9 L37,27 L40,20 C42,16 47,18 46,22 L41,38 C39,45 34,48 28,48 Z" fill="none" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`,
  check: `<path d="M8,28 L22,42 L47,12" fill="none" stroke="#2f8f4f" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`,
  warn: `<path d="M27,5 L50,47 H4 Z" fill="none" stroke="${RED}" stroke-width="5" stroke-linejoin="round"/><path d="M27,20 V33 M27,39 V41" stroke="${RED}" stroke-width="5" stroke-linecap="round"/>`,
  glass: `<path d="M8,40 L20,8 L34,14 L46,44 L26,36 Z" fill="#cfe9ef" stroke="#3c7f8f" stroke-width="4" stroke-linejoin="round"/><path d="M6,50 L48,50" stroke="#3c7f8f" stroke-width="4"/>`,
  teeth: `<path d="M5,22 C5,10 49,10 49,22 L44,26 L40,22 L35,27 L31,22 L27,27 L23,22 L19,27 L14,22 L10,26 Z" fill="#fff" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path d="M5,40 L12,34 L18,42 L24,34 L30,42 L36,34 L42,42 L49,36" fill="none" stroke="${RED}" stroke-width="4"/>`,
  thermo: `<rect x="20" y="4" width="14" height="34" rx="7" fill="none" stroke="${INK}" stroke-width="4"/><circle cx="27" cy="42" r="9" fill="${RED}" stroke="${INK}" stroke-width="4"/><path d="M27,16 V38" stroke="${RED}" stroke-width="5"/>`,
  sugar: `<rect x="6" y="24" width="18" height="18" fill="#fff" stroke="${INK}" stroke-width="4"/><rect x="28" y="24" width="18" height="18" fill="#fff" stroke="${INK}" stroke-width="4"/><rect x="17" y="6" width="18" height="18" fill="#fff" stroke="${INK}" stroke-width="4"/>`,
  bottle: `<path d="M22,4 H32 V12 C40,16 40,22 40,26 V48 H14 V26 C14,22 14,16 22,12 Z" fill="#d6ecf7" stroke="#2f6fa6" stroke-width="4" stroke-linejoin="round"/>`,
  bucket: `<path d="M8,18 H46 L41,48 H13 Z" fill="none" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path d="M8,18 C8,4 46,4 46,18" fill="none" stroke="${INK}" stroke-width="3"/><path d="M11,26 H43" stroke="#2f6fa6" stroke-width="4"/>`,
  eye: `<path d="M3,27 C14,10 40,10 51,27 C40,44 14,44 3,27 Z" fill="none" stroke="${INK}" stroke-width="4"/><circle cx="27" cy="27" r="8" fill="${INK}"/>`,
  door: `<rect x="12" y="4" width="30" height="46" rx="2" fill="none" stroke="${INK}" stroke-width="4"/><circle cx="35" cy="28" r="3" fill="${INK}"/>`,
  arrows: `<path d="M6,18 H40 M32,10 L42,18 L32,26 M48,38 H14 M22,30 L12,38 L22,46" fill="none" stroke="#2f6fa6" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`,
};

export const H2CARDS_CSS = `
.fnp { position: absolute; inset: 0; overflow: hidden; z-index: 40; }
.fnp .desk { position: absolute; inset: -10px; background-size: cover; background-position: center; filter: brightness(.72); }
.fnp .sheet { position: absolute; left: 150px; top: 70px; width: 1620px; height: 940px; background-size: cover; background-color: #e9dcc0; box-shadow: 0 30px 60px rgba(0,0,0,.6); }
.fnp .tab { position: absolute; left: 90px; top: -40px; background: #E3C98E; padding: 10px 26px 14px; font: 700 26px "IBM Plex Mono", monospace; letter-spacing: .14em; color: #141414; border-radius: 10px 10px 0 0; }
.fnp .print { position: absolute; left: 80px; top: 90px; width: 780px; height: 585px; background: #f6f1e6; padding: 18px; box-shadow: 0 8px 18px rgba(0,0,0,.35); }
.fnp .print img { display: block; width: 100%; height: 100%; object-fit: cover; }
.fnp .tape { position: absolute; width: 150px; height: 42px; background: rgba(235,225,190,.86); top: -16px; }
.fnp .callout { position: absolute; font-family: "H2Hand", cursive; font-weight: 700; color: ${RED}; font-size: 42px; white-space: nowrap; }
.fnp .right { position: absolute; left: 930px; top: 96px; width: 620px; }
.fnp .kick { font: 700 24px "IBM Plex Mono", monospace; letter-spacing: .3em; color: ${RED}; }
.fnp h1 { font-family: "League Gothic", sans-serif; font-weight: 400; font-size: 116px; line-height: .92; color: ${INK}; margin: 14px 0 26px; }
.fnp .row { display: flex; gap: 18px; align-items: center; border-top: 2px dashed #b9a57a; padding: 18px 0; font: 500 29px/1.3 "IBM Plex Mono", monospace; color: ${INK}; }
.fnp .ico { flex: none; width: 54px; height: 54px; }
.fnp .stamp { position: absolute; left: 560px; top: 712px; border: 7px solid ${RED}; color: ${RED}; padding: 6px 26px 4px; font-family: "League Gothic", sans-serif; font-size: 92px; line-height: 1; border-radius: 10px; text-align: center; }
.fnp .stamp small { display: block; font: 700 20px "IBM Plex Mono", monospace; letter-spacing: .2em; margin-top: 2px; }
`;

/** fn = filenotes.json page; kit = { desk, inside } image urls; ill = illustration url */
export function fileNotePage(id, fn, t, dur, kit, ill) {
  const T = (v) => v.toFixed(3);
  const rows = (fn.rows || []).slice(0, 3);
  const rowStep = Math.max(0.45, Math.min(1.1, (dur - 2.8) / Math.max(1, rows.length)));
  const stampAt = Math.min(t + dur - 0.9, t + 1.1 + rows.length * rowStep + 0.4);
  const call = (fn.callouts || []).slice(0, 2).map(([txt, u, v, rot], i) => {
    // callouts sit on the print: u, v = 0..1 of the print box (v 0.12 = top band, 0.88 = bottom band)
    const x = 80 + 18 + u * 744, y = 90 + 18 + v * 549 - 30;
    return `<div class="callout c${i}" style="left:${x.toFixed(0)}px;top:${y.toFixed(0)}px;transform:rotate(${rot || -3}deg)">${escapeHtml(txt)}</div>`;
  }).join("");
  const html = `<div id="${id}" class="clip fnp" data-start="${T(t)}" data-duration="${T(dur)}" data-track-index="4">
  <div class="desk" style="background-image:url(${kit.desk})"></div>
  <div class="sheet" style="background-image:url(${kit.inside})">
    <div class="tab">No. ${escapeHtml(fn.n || "")}</div>
    <div class="print"><div class="tape" style="left:40px;transform:rotate(-8deg)"></div><div class="tape" style="right:40px;transform:rotate(7deg)"></div><img src="${ill}" alt="" /></div>
    ${call}
    <div class="right"><div class="kick">${escapeHtml(fn.kicker || "WHAT THE DOCTOR KNOWS")}</div><h1>${escapeHtml(fn.title)}</h1>
      ${rows.map(([ic, txt], i) => `<div class="row r${i}"><svg class="ico" viewBox="0 0 54 54">${ICON[ic] || ICON.check}</svg><span>${escapeHtml(txt)}</span></div>`).join("")}
    </div>
    <div class="stamp">${escapeHtml(fn.stamp?.[0] || "")}<small>${escapeHtml(fn.stamp?.[1] || "")}</small></div>
  </div>
</div>`;
  const js = [
    `tl.fromTo("#${id} .desk", { opacity: 0 }, { opacity: 1, duration: 0.25, ease: "none" }, ${T(t)});`,
    `tl.fromTo("#${id} .sheet", { y: 120, rotation: -4, opacity: 0 }, { y: 0, rotation: -1, opacity: 1, duration: 0.4, ease: "power3.out" }, ${T(t)});`,
    `tl.fromTo("#${id} .print", { scale: 1.12, rotation: -6, opacity: 0 }, { scale: 1, rotation: -2.5, opacity: 1, duration: 0.35, ease: "back.out(1.4)" }, ${T(t + 0.3)});`,
    `tl.fromTo("#${id} h1", { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: 0.5, ease: "power2.out" }, ${T(t + 0.5)});`,
    `tl.fromTo("#${id} .kick", { opacity: 0 }, { opacity: 1, duration: 0.25 }, ${T(t + 0.45)});`,
    ...rows.map((_, i) => `tl.fromTo("#${id} .r${i}", { opacity: 0, x: 30 }, { opacity: 1, x: 0, duration: 0.3, ease: "power2.out" }, ${T(t + 1.0 + i * rowStep)});`),
    ...(fn.callouts || []).slice(0, 2).map((_, i) => `tl.fromTo("#${id} .c${i}", { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: 0.55, ease: "none" }, ${T(t + 1.25 + i * 0.5)});`),
    `tl.fromTo("#${id} .stamp", { scale: 1.9, rotation: -16, opacity: 0, filter: "blur(4px)" }, { scale: 1, rotation: -8, opacity: 0.9, filter: "blur(0px)", duration: 0.22, ease: "power4.in" }, ${T(stampAt)});`,
    `tl.to("#${id} .sheet", { x: 4, duration: 0.05, yoyo: true, repeat: 3 }, ${T(stampAt + 0.22)});`,
    `tl.to("#${id}", { opacity: 0, duration: 0.3, ease: "power2.in" }, ${T(t + dur - 0.3)});`,
  ].join("\n");
  return { html, js, stampAt, rowTimes: rows.map((_, i) => t + 1.0 + i * rowStep) };
}
