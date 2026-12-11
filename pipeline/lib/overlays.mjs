// Channel overlay design system (HTML + CSS + GSAP builders). One look for every episode:
// paper-white Situation Bar, League Gothic chapter slams, manila FILE NOTE tab, lesson strip, scorecard.
// Fonts are HyperFrames-bundled (League Gothic, IBM Plex Mono) → deterministic offline renders.

export const PALETTE = {
  paper: "#F4EEDF",
  ink: "#141414",
  red: "#C8102E",
  manila: "#E3C98E",
  shadow: "rgba(0,0,0,0.85)",
  card: "#F2EEE3",
  cardInk: "#1E1E1E",
  cardMuted: "#6E6A62",
};

export const SEGMENT_CSS = `
#root { position: absolute; inset: 0; overflow: hidden; background: #000; }
.shot { position: absolute; inset: 0; overflow: hidden; background: #000; }
.shot .kb { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; will-change: transform; }
.split { display: flex; gap: 10px; background: ${PALETTE.ink}; }
.split .panel { position: relative; flex: 1; overflow: hidden; }
.split .panel img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.inset-ring { position: absolute; right: 90px; top: 110px; width: 430px; height: 430px; border-radius: 50%; overflow: hidden;
  border: 9px solid ${PALETTE.ink}; box-shadow: 0 0 0 6px ${PALETTE.paper}, 10px 14px 0 6px rgba(0,0,0,0.55); background: #000; }
.inset-ring img { width: 100%; height: 100%; object-fit: cover; }

.sitbar-wrap { position: absolute; left: 56px; top: 50px; z-index: 40; }
.sitbar { display: inline-flex; align-items: center; gap: 16px; padding: 14px 26px 14px 20px; background: ${PALETTE.paper};
  border: 4px solid ${PALETTE.ink}; box-shadow: 7px 7px 0 ${PALETTE.shadow};
  font-family: "IBM Plex Mono", monospace; font-weight: 700; font-size: 34px; letter-spacing: 0.04em; color: ${PALETTE.ink}; text-transform: uppercase; white-space: nowrap; }
.sitbar .dot { display: block; width: 18px; height: 18px; background: ${PALETTE.red}; }
.sitbar .ch { display: inline-block; white-space: pre; }

.chapter-wrap { position: absolute; inset: 0; }
.chapter-wrap .shade { position: absolute; inset: 0; background: radial-gradient(ellipse at center, rgba(0,0,0,0.25) 0%, rgba(0,0,0,0.72) 100%); }
.chapter { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px; }
.chapter .kicker { font-family: "IBM Plex Mono", monospace; font-weight: 700; font-size: 30px; letter-spacing: 0.32em; color: ${PALETTE.paper};
  background: ${PALETTE.red}; padding: 6px 18px; }
.chapter .big { font-family: "League Gothic", sans-serif; font-size: 300px; line-height: 0.95; color: ${PALETTE.paper}; letter-spacing: 0.02em;
  -webkit-text-stroke: 6px ${PALETTE.ink}; paint-order: stroke fill; text-shadow: 12px 12px 0 ${PALETTE.shadow}; }

.fn-wrap { position: absolute; right: 56px; top: 50px; z-index: 40; }
.fn { display: flex; align-items: center; gap: 12px; background: ${PALETTE.manila}; border: 4px solid ${PALETTE.ink}; box-shadow: 7px 7px 0 ${PALETTE.shadow};
  padding: 10px 22px; font-family: "IBM Plex Mono", monospace; font-weight: 700; font-size: 30px; letter-spacing: 0.12em; color: ${PALETTE.ink}; }
.fn .lab { font-size: 18px; letter-spacing: 0.2em; opacity: 0.7; }
.fn .fact { font-size: 32px; letter-spacing: 0.04em; max-width: 640px; line-height: 1.15; }
.fn .clipicon { flex: none; width: 14px; height: 44px; border: 4px solid ${PALETTE.ink}; border-radius: 8px; }

.fnc-wrap { position: absolute; right: 50px; top: 40px; z-index: 40; }
.fnc { position: relative; width: 700px; }
.fnc .tab { display: inline-block; margin-left: 26px; padding: 8px 22px 10px; background: ${PALETTE.manila}; border: 4px solid ${PALETTE.ink}; border-bottom: 0; border-radius: 10px 10px 0 0;
  font-family: "IBM Plex Mono", monospace; font-weight: 700; font-size: 20px; letter-spacing: 0.22em; color: ${PALETTE.ink}; position: relative; top: 4px; }
.fnc .pg { position: relative; display: flex; gap: 22px; align-items: center; padding: 22px 26px 66px; background: #F1E9D6; border: 4px solid ${PALETTE.ink}; box-shadow: 8px 9px 0 ${PALETTE.shadow}; overflow: hidden; min-height: 150px; }
.fnc .pg .tex { position: absolute; left: 0; top: 0; width: 100%; height: 100%; object-fit: cover; opacity: 0.32; mix-blend-mode: multiply; }
.fnc .sk { position: relative; flex: 0 0 170px; height: 130px; background: #FBF7EC; border: 3px solid #3E3A34; box-shadow: 3px 4px 0 rgba(0,0,0,0.25); transform: rotate(-3deg); overflow: hidden; }
.fnc .sk img { width: 100%; height: 100%; object-fit: cover; mix-blend-mode: multiply; filter: sepia(0.25) contrast(1.05); }
.fnc .tx { position: relative; flex: 1; }
.fnc .h { font-family: "Inter", sans-serif; font-weight: 900; font-size: 34px; line-height: 1.1; color: ${PALETTE.ink}; text-transform: uppercase; }
.fnc .d { margin-top: 8px; padding-top: 6px; border-top: 2px dotted #A89D86; font-family: "IBM Plex Mono", monospace; font-weight: 600; font-size: 21px; line-height: 1.35; color: #3E3A34; }
.fnc .st { position: absolute; right: 20px; bottom: 12px; padding: 2px 14px 0; border: 5px solid ${PALETTE.red}; border-radius: 7px; color: ${PALETTE.red}; font-family: "League Gothic", sans-serif; font-size: 40px; line-height: 1; letter-spacing: 0.06em; mix-blend-mode: multiply; opacity: 0; }
.fnc .cl { position: absolute; left: 44px; top: 36px; width: 28px; height: 74px; border: 6px solid #8C8C8C; border-radius: 16px; box-sizing: border-box; }
.mhud { position: absolute; inset: 0; z-index: 38; pointer-events: none; }
.mhud .cn { position: absolute; width: 70px; height: 70px; border-color: #9fe6ff; border-style: solid; opacity: 0.85; filter: drop-shadow(0 0 6px rgba(127,211,255,0.8)); }
.mhud .cn.tl { left: 36px; top: 36px; border-width: 4px 0 0 4px; } .mhud .cn.tr { right: 36px; top: 36px; border-width: 4px 4px 0 0; }
.mhud .cn.bl { left: 36px; bottom: 36px; border-width: 0 0 4px 4px; } .mhud .cn.br { right: 36px; bottom: 36px; border-width: 0 4px 4px 0; }
.mhud .pnl { position: absolute; right: 70px; top: 70px; min-width: 430px; font-family: "IBM Plex Mono", monospace; font-weight: 700; color: #bff0ff; text-shadow: 0 0 8px rgba(127,211,255,0.9), 0 2px 3px rgba(0,0,0,0.75); text-align: right; }
.mhud.left .pnl { right: auto; left: 70px; text-align: left; top: 150px; }
.mhud .hd { font-size: 22px; letter-spacing: 0.32em; opacity: 0.85; margin-bottom: 8px; }
.mhud .pw { font-size: 40px; letter-spacing: 0.06em; display: flex; align-items: center; gap: 16px; justify-content: flex-end; }
.mhud.left .pw { justify-content: flex-start; }
.mhud .pw .v { position: relative; display: inline-block; min-width: 3.4em; height: 1.2em; } .mhud .pw .v span { position: absolute; right: 0; top: 0; opacity: 0; }
.mhud .pw .bar { width: 190px; height: 20px; border: 3px solid #9fe6ff; box-shadow: 0 0 8px rgba(127,211,255,0.8); position: relative; } .mhud .pw .bar i { position: absolute; left: 2px; top: 2px; bottom: 2px; background: #9fe6ff; }
.mhud .ln { font-size: 28px; line-height: 1.38; white-space: nowrap; } .mhud .ln.w { color: #ff8a6a; text-shadow: 0 0 8px rgba(255,90,60,0.9), 0 2px 3px rgba(0,0,0,0.75); }
.mhud .ln .c { display: inline-block; white-space: pre; opacity: 0; }
.mhud .cnt { font-size: 26px; letter-spacing: 0.12em; margin-top: 6px; } .mhud .cnt b { font-size: 46px; position: relative; display: inline-block; min-width: 3.6em; height: 1.2em; vertical-align: bottom; } .mhud .cnt b span { position: absolute; right: 0; top: 0; opacity: 0; }
.mhud .scan { position: absolute; inset: 0; background: repeating-linear-gradient(0deg, rgba(159,230,255,0.05) 0 2px, rgba(0,0,0,0) 2px 5px); mix-blend-mode: screen; }
.mhud .boot { position: absolute; inset: 0; background: rgba(4,10,14,0.86); display: flex; align-items: center; justify-content: center; }
.mhud .boot .bx { width: 980px; font-family: "IBM Plex Mono", monospace; font-weight: 700; font-size: 34px; line-height: 1.5; color: #bff0ff; text-shadow: 0 0 10px rgba(127,211,255,0.9); }
.mhud .boot .pb { margin-top: 18px; height: 22px; border: 3px solid #9fe6ff; position: relative; } .mhud .boot .pb i { position: absolute; left: 2px; top: 2px; bottom: 2px; right: 2px; background: #9fe6ff; transform-origin: left center; transform: scaleX(0); }
/* H2-SP01 v13 white damage-check display (theme "white", weapons list, turning body outline, degraded) */
.mhud.white .cn { border-color: #f6fbff; border-width: 3px; filter: drop-shadow(0 0 5px rgba(150,222,255,0.95)) drop-shadow(0 0 1px rgba(0,0,0,0.9)); }
.mhud.white .cn.tl { border-width: 3px 0 0 3px; } .mhud.white .cn.tr { border-width: 3px 3px 0 0; } .mhud.white .cn.bl { border-width: 0 0 3px 3px; } .mhud.white .cn.br { border-width: 0 3px 3px 0; }
.mhud.white .vis { position: absolute; inset: 0; background: radial-gradient(ellipse 75% 70% at 50% 50%, rgba(230,245,255,0) 62%, rgba(225,242,255,0.10) 88%, rgba(225,242,255,0.18) 100%); }
.mhud.white .wo { position: absolute; left: 0; right: 0; top: 539px; height: 2px; background: #fff; box-shadow: 0 0 12px 3px rgba(170,230,255,0.9); opacity: 0; }
.mhud.white .pnl { color: #f6fbff; font-weight: 600; min-width: 520px; isolation: isolate; text-shadow: 0 0 7px rgba(140,215,255,0.9), 0 0 2px rgba(0,0,0,0.95), 0 2px 5px rgba(0,0,0,0.6); }
.mhud.white .pnl::before { content: ""; position: absolute; inset: -26px -34px -26px -30px; z-index: -1; border-radius: 40px; background: rgba(2,10,18,0.46); filter: blur(22px); }
.mhud.white .hd { font-size: 21px; letter-spacing: 0.34em; opacity: 0.9; padding-bottom: 8px; margin-bottom: 12px; border-bottom: 2px solid rgba(246,251,255,0.75); }
.mhud.white .pw .bar { border: 2px solid #f6fbff; box-shadow: 0 0 8px rgba(150,222,255,0.9), 0 0 1px rgba(0,0,0,0.9); } .mhud.white .pw .bar i { background: #f6fbff; box-shadow: 0 0 6px rgba(150,222,255,0.9); }
.mhud.white .pw.low .bar { border-color: #ff5a4a; } .mhud.white .pw.low .bar i { background: #ff4a3a; box-shadow: 0 0 8px rgba(255,70,50,0.9); } .mhud.white .pw.low .v { color: #ffb3a8; }
.mhud.white .pw .k { font-size: 21px; letter-spacing: 0.3em; opacity: 0.85; }
.mhud.white .ln { font-size: 26px; } .mhud.white .ln.w { color: #ff7262; text-shadow: 0 0 2px rgba(0,0,0,1), 0 0 8px rgba(255,50,30,0.85), 0 2px 4px rgba(0,0,0,0.7); }
.mhud.white .ln.gh { color: rgba(246,251,255,0.45); letter-spacing: 0.1em; }
.mhud .wp { margin: 2px 0 16px; } .mhud .wp .wh { font-size: 19px; letter-spacing: 0.34em; opacity: 0.8; margin-bottom: 4px; }
.mhud .wr { display: flex; align-items: baseline; gap: 12px; font-size: 30px; line-height: 1.42; white-space: nowrap; }
.mhud .wr .i { display: inline-block; width: 14px; height: 14px; border: 2px solid currentColor; transform: rotate(45deg) translateY(-3px); }
.mhud .wr.ok .i { background: #9fe6ff; border-color: #f6fbff; } .mhud .wr .d { flex: 1; min-width: 50px; border-bottom: 2px dotted rgba(246,251,255,0.55); transform: translateY(-8px); }
.mhud .wr .s { color: #aef0ff; } .mhud .wr.bad .s, .mhud .wr.bad .i { color: #ff5a4a; text-shadow: 0 0 9px rgba(255,60,40,0.95), 0 0 2px rgba(0,0,0,0.95); }
.mhud .bd { position: absolute; right: 70px; top: 120px; width: 640px; height: 820px; isolation: isolate; }
.mhud .bd.l { right: auto; left: 70px; }
.mhud .bd::before { content: ""; position: absolute; inset: -30px; z-index: -1; background: radial-gradient(closest-side, rgba(2,10,18,0.46), rgba(2,10,18,0.22) 65%, rgba(2,10,18,0)); }
.mhud .bd svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; filter: drop-shadow(0 0 4px rgba(150,222,255,0.85)) drop-shadow(0 0 1px rgba(0,0,0,0.85)); }
.mhud .bd .o { fill: rgba(246,251,255,0.07); stroke: #f6fbff; stroke-width: 2.6; stroke-linejoin: round; }
.mhud .bd .gl { fill: none; stroke: #ff3a2a; stroke-width: 16; stroke-linejoin: round; opacity: 0; filter: blur(4px); }
.mhud .bd .ln2 { fill: none; stroke: rgba(246,251,255,0.7); stroke-width: 1.6; }
.mhud .bd .tt { fill: none; stroke: rgba(246,251,255,0.8); stroke-width: 2; }
.mhud .bd .fr { fill: none; stroke: #f6fbff; stroke-width: 3; }
.mhud .bd text { font-family: "IBM Plex Mono", monospace; font-weight: 700; fill: #f6fbff; paint-order: stroke; stroke: rgba(0,0,0,0.65); stroke-width: 3px; }
.mhud .bd text.r { fill: #ff7262; } .mhud .bd .ld { stroke: #ff6a5a; stroke-width: 2; fill: none; }
.mhud .bd .sb { fill: rgba(170,232,255,0.20); }
.mhud.deg .bd .o.okp { stroke-dasharray: 11 8; opacity: 0.8; }
.lesson-wrap { position: absolute; left: 0; right: 0; bottom: 70px; display: flex; justify-content: center; z-index: 40; }
.lesson { max-width: 1500px; background: ${PALETTE.paper}; border: 4px solid ${PALETTE.ink}; box-shadow: 9px 9px 0 ${PALETTE.shadow}; padding: 22px 34px 26px; }
.lesson .lab { font-family: "IBM Plex Mono", monospace; font-weight: 700; font-size: 24px; letter-spacing: 0.2em; color: ${PALETTE.red}; margin-bottom: 8px; }
.lesson .txt { font-family: "IBM Plex Mono", monospace; font-weight: 700; font-size: 38px; line-height: 1.3; color: ${PALETTE.ink}; }

.score { position: absolute; inset: 0; background: ${PALETTE.paper};
  background-image: linear-gradient(rgba(20,20,20,0.06) 2px, transparent 2px), linear-gradient(90deg, rgba(20,20,20,0.06) 2px, transparent 2px);
  background-size: 60px 60px; }
.score .photo { position: absolute; left: 120px; top: 130px; width: 600px; height: 740px; background: #fff; padding: 22px 22px 130px;
  border: 4px solid ${PALETTE.ink}; box-shadow: 12px 12px 0 ${PALETTE.shadow}; }
.score .photo img { width: 100%; height: 100%; object-fit: cover; border: 3px solid ${PALETTE.ink}; }
.score .photo .cap { position: absolute; left: 0; right: 0; bottom: 22px; text-align: center; font-family: "IBM Plex Mono", monospace; font-weight: 700; font-size: 28px; letter-spacing: 0.1em; color: ${PALETTE.ink}; }
/* two-line caption (owner 2026-10-20): the job on top, the world under it */
.score .photo .cap .l1 { display: block; font-size: 34px; line-height: 1.2; letter-spacing: 0.08em; white-space: nowrap; }
.score .photo .cap .l2 { display: block; font-size: 24px; line-height: 1.3; letter-spacing: 0.16em; margin-top: 6px; white-space: nowrap; }
.score .panel { position: absolute; left: 820px; top: 150px; width: 980px; }
.score .head { font-family: "IBM Plex Mono", monospace; font-weight: 700; font-size: 30px; letter-spacing: 0.3em; color: ${PALETTE.red}; }
.score .title { font-family: "League Gothic", sans-serif; font-size: 120px; line-height: 1; color: ${PALETTE.ink}; margin: 6px 0 40px; text-transform: uppercase; white-space: nowrap; }
.score .row { margin-bottom: 44px; }
.score .sline { font-family: "IBM Plex Mono", monospace; font-weight: 500; font-size: 33px; line-height: 1.32; color: ${PALETTE.ink}; margin-bottom: 20px; }
.score .row .lab { display: flex; justify-content: space-between; font-family: "IBM Plex Mono", monospace; font-weight: 700; font-size: 34px; letter-spacing: 0.12em; color: ${PALETTE.ink}; margin-bottom: 12px; }
.score .cells { display: flex; gap: 10px; }
.score .cell { flex: 1; height: 54px; border: 4px solid ${PALETTE.ink}; background: transparent; position: relative; overflow: hidden; }
.score .cell .fill { position: absolute; inset: 0; background: ${PALETTE.ink}; }
/* scoring v7 (owner 2026-12-11): the expected score shows as hatched ghost cells, gained cells fill red, lost cells stay hatched */
.score .cell .ghost { position: absolute; inset: 0; background: repeating-linear-gradient(135deg, rgba(20,20,20,0.28) 0 6px, transparent 6px 14px); }
.score .cell .fill.up { background: ${PALETTE.red}; }
.score .row .lab .chip { margin-left: 14px; font-size: 28px; color: ${PALETTE.red}; }
.score .row .lab .chip.down { color: ${PALETTE.ink}; }
.score .expd { position: absolute; left: 884px; top: 968px; font-family: "IBM Plex Mono", monospace; font-weight: 600; font-size: 32px; letter-spacing: 0.08em; color: rgba(20,20,20,0.62); white-space: nowrap; }
.score .expd i { position: absolute; left: -6px; right: -6px; top: 52%; height: 4px; background: ${PALETTE.red}; transform-origin: left center; }
.score .stamp { position: absolute; left: 880px; top: 790px; padding: 10px 30px; border: 10px solid ${PALETTE.red}; color: ${PALETTE.red};
  font-family: "League Gothic", sans-serif; font-size: 116px; line-height: 1; letter-spacing: 0.04em; transform-origin: center; white-space: nowrap; }

.fadeout { position: absolute; inset: 0; background: #000; }
.fc { position: absolute; left: 0; top: 0; width: 1920px; height: 1080px; overflow: hidden; background: #0b0907; }
.fc-cam { position: absolute; left: 0; top: 0; width: 1920px; height: 1080px; transform-origin: 50% 50%; }
.fc-desk { position: absolute; left: 0; top: 0; width: 1920px; height: 1080px; object-fit: cover; }
.fc-file { position: absolute; box-shadow: 18px 26px 40px rgba(0,0,0,0.75); }
.fc-inside { position: absolute; left: 0; top: 0; width: 100%; height: 100%; object-fit: cover; filter: brightness(0.92) sepia(0.15); }
.fc-por { position: absolute; left: 60px; top: 70px; width: 330px; height: 430px; background: #EFE6D2; padding: 14px 14px 64px; box-shadow: 6px 9px 14px rgba(0,0,0,0.45); }
.fc-por img, .fc-pol img { width: 100%; height: 100%; object-fit: cover; object-position: 50% 25%; filter: sepia(0.55) saturate(0.65) contrast(1.08) brightness(0.9); }
.fc-clip { position: absolute; left: 210px; top: 42px; width: 26px; height: 92px; border: 6px solid #7d7f80; border-radius: 14px; transform: rotate(-6deg); box-shadow: 2px 3px 4px rgba(0,0,0,0.4); }
.fc-pol { position: absolute; width: 230px; height: 210px; background: #EFE6D2; padding: 11px 11px 36px; box-shadow: 5px 8px 12px rgba(0,0,0,0.45); }
.fc-notes { position: absolute; left: 440px; top: 470px; font-family: "IBM Plex Mono", monospace; font-weight: 700; font-size: 25px; letter-spacing: 0.05em; color: #2a2118; line-height: 1.7; white-space: nowrap; }
.fc-ch { display: inline-block; white-space: pre; }
.fc-cover { position: absolute; left: 0; top: 0; width: 100%; height: 100%; transform-origin: 0% 50%; }
.fc-face { position: absolute; left: 0; top: 0; width: 100%; height: 100%; }
.fc-face img { position: absolute; left: 0; top: 0; width: 100%; height: 100%; object-fit: fill; }
.fc-back img { filter: brightness(0.7) sepia(0.3); }
.fc-label { position: absolute; left: 270px; top: 120px; width: auto; min-width: 380px; padding: 16px 20px; background: #EDE3C8; border: 3px solid #3a2c1e; transform: rotate(-1.5deg); box-shadow: 3px 4px 6px rgba(0,0,0,0.3); font-family: "IBM Plex Mono", monospace; font-weight: 700; color: #2a2118; font-size: 22px; letter-spacing: 0.1em; line-height: 1.5; white-space: nowrap; }
.fc-label .big { font-size: 34px; letter-spacing: 0.08em; }
.fc-stamp { position: absolute; left: 190px; top: 260px; width: 620px; opacity: 0; mix-blend-mode: multiply; }
.fc-speck { position: absolute; border-radius: 50%; background: rgba(160,18,30,0.85); opacity: 0; }
.fc-puff { position: absolute; width: 26px; height: 26px; border-radius: 50%; background: radial-gradient(circle, rgba(200,185,150,0.55) 0%, rgba(200,185,150,0) 70%); opacity: 0; }
.fc-mote { position: absolute; border-radius: 50%; background: rgba(255,236,190,0.9); opacity: 0; }
.fc-shade { position: absolute; left: 0; top: 0; width: 1920px; height: 1080px; background: radial-gradient(ellipse 62% 70% at 50% 42%, rgba(0,0,0,0) 45%, rgba(0,0,0,0.78) 100%); }
.fc-dark { position: absolute; left: 0; top: 0; width: 1920px; height: 1080px; background: #000; opacity: 0; }
.fx-vig { position: absolute; pointer-events: none; transform-origin: 50% 50%; }
.fx-lines { position: absolute; left: 0; top: 0; pointer-events: none; }

/* Peephole / binocular POV: circular window, dark surround */
.peep { position: absolute; inset: 0; background: #050505; overflow: hidden; }
.peep .lens { position: absolute; left: 50%; top: 50%; width: 1240px; height: 1240px; margin: -620px 0 0 -620px; border-radius: 50%; overflow: hidden;
  box-shadow: inset 0 0 140px 60px rgba(0,0,0,0.92); }
.peep .lens img { position: absolute; inset: -6%; width: 112%; height: 112%; object-fit: cover; }
.peep .rim { position: absolute; left: 50%; top: 50%; width: 1260px; height: 1260px; margin: -630px 0 0 -630px; border-radius: 50%; border: 16px solid #2a2418; }

/* Data cards. Base = warm paper full frame (rule cards). Status cards = a minimal page of the case file on the
   world's desk (the closing card's desk): polaroid of the last shot, one big ledger row per resource, the day as a
   red rubber date stamp. Owner 2026-10-17: only day + resources, no title, no threat counter. */
.card { position: absolute; inset: 0; background: ${PALETTE.card}; color: ${PALETTE.cardInk}; font-family: "Inter", sans-serif; }
.card .chip { display: inline-block; vertical-align: middle; font-family: "IBM Plex Mono", monospace; font-weight: 700; font-size: 32px; padding: 4px 14px; border-radius: 6px; margin-left: 20px; color: #fff; position: relative; top: -14px; }
.card .chip.good { background: #2F7D3A; } .card .chip.bad { background: ${PALETTE.red}; }
.card.file { background: #221E1A; overflow: hidden; }
.card.file .desk { position: absolute; left: 0; top: 0; width: 1920px; height: 1080px; object-fit: cover; }
.card.file .dim { position: absolute; left: 0; top: 0; width: 1920px; height: 1080px; background: radial-gradient(ellipse 72% 72% at 50% 45%, rgba(0,0,0,0) 45%, rgba(0,0,0,0.5) 100%); }
.card.file .sheet { position: absolute; left: 120px; top: 70px; width: 1680px; height: 940px; background: #F1E9D6; overflow: hidden; box-shadow: 0 34px 70px rgba(0,0,0,0.55), 0 4px 10px rgba(0,0,0,0.35); }
.card.file .sheet .tex { position: absolute; left: 0; top: 0; width: 1680px; height: 940px; object-fit: cover; opacity: 0.3; mix-blend-mode: multiply; }
.card.file .photo { position: absolute; left: 96px; top: 150px; width: 760px; height: 620px; box-sizing: border-box; padding: 26px 26px 0; background: #fff; box-shadow: 6px 12px 22px rgba(0,0,0,0.32); }
.card.file .photo img { display: block; width: 708px; height: 470px; object-fit: cover; filter: sepia(0.22) contrast(1.04); }
.card.file .photo .cap { margin-top: 26px; font-family: "IBM Plex Mono", monospace; font-weight: 500; font-size: 34px; color: #3E3A34; white-space: nowrap; overflow: hidden; }
.card.file .clipper { position: absolute; left: 400px; top: 112px; width: 62px; height: 140px; box-sizing: border-box; border: 8px solid #8C8C8C; border-radius: 32px; box-shadow: 1px 3px 3px rgba(0,0,0,0.3); }
.card.file .diag { position: absolute; left: 70px; top: 110px; width: 720px; height: 790px; border: 4px solid #9B927F; border-radius: 6px; }
.card.file .diag .t { position: absolute; left: 24px; top: 14px; font-family: "IBM Plex Mono", monospace; font-weight: 700; font-size: 30px; letter-spacing: 0.2em; color: #6B6358; }
.card.file .diag .fig { position: absolute; left: 160px; top: 80px; width: 400px; height: 560px; }
.card.file .diag .leg { position: absolute; left: 24px; right: 20px; bottom: 18px; font-family: "IBM Plex Mono", monospace; font-weight: 500; font-size: 26px; line-height: 1.45; color: #1E1B18; }
.card.file .diag .chip { display: inline-block; width: 40px; height: 16px; border: 3px solid #1E1B18; border-radius: 8px; vertical-align: middle; }
.card.file .rr .pbar { display: inline-block; vertical-align: middle; width: 260px; height: 0.42em; border: 6px solid #1E1B18; margin-left: 0.25em; position: relative; background: #fff; }
.card.file .rr .pbar i { position: absolute; left: 0; top: 0; bottom: 0; background: #2f9fd6; transform-origin: left center; }
.card.file .rr .leak { display: block; font-family: "IBM Plex Mono", monospace; font-weight: 700; font-size: 28px; color: #B3261E; letter-spacing: 0.04em; margin-top: 4px; }
.card.file .rows { position: absolute; left: 900px; right: 70px; top: 330px; bottom: 90px; display: flex; flex-direction: column; justify-content: center; }
.card.file.nophoto .rows { left: 200px; right: 200px; }
.card.file .rr { display: flex; align-items: center; gap: 30px; padding: 18px 0; border-bottom: 3px dotted #9B927F; }
.card.file .rr:last-child { border-bottom: 0; }
.card.file .rr img { width: 160px; height: 160px; object-fit: contain; flex: 0 0 160px; }
.card.file .rr .lab { font-family: "IBM Plex Mono", monospace; font-weight: 700; font-size: 34px; letter-spacing: 0.18em; color: ${PALETTE.cardMuted}; text-transform: uppercase; }
.card.file .rr .val { font-family: "Inter", sans-serif; font-weight: 900; font-size: 100px; line-height: 1.02; color: ${PALETTE.cardInk}; white-space: nowrap; }
.card.file.many .rr { padding: 10px 0; } .card.file.many .rr img { width: 130px; height: 130px; flex-basis: 130px; } .card.file.many .rr .val { font-size: 74px; }
.card.file .rr .val .now { display: inline-block; }
.card.file .rr .val .was { position: absolute; left: 0; top: 0; color: #766F64; white-space: nowrap; }
.card.file .rr .val .was i { position: absolute; left: -6px; right: -6px; top: 50%; height: 9px; margin-top: -4px; background: ${PALETTE.red}; transform-origin: left center; transform: scaleX(0); }
.card.file .rr .vwrap { position: relative; }
.card.file .stamp { position: absolute; right: 90px; top: 70px; box-sizing: border-box; border: 11px solid ${PALETTE.red}; border-radius: 10px; color: ${PALETTE.red}; padding: 10px 44px 4px; text-align: center; mix-blend-mode: multiply; }
.card.file .stamp .n { font-family: "League Gothic", sans-serif; font-size: 170px; line-height: 0.95; letter-spacing: 0.03em; text-transform: uppercase; white-space: nowrap; }
.card.file .stamp .ink { position: absolute; display: block; border-radius: 50%; background: ${PALETTE.red}; }
.card .note { position: absolute; left: 0; right: 0; bottom: 70px; text-align: center; font-weight: 600; font-size: 28px; color: ${PALETTE.cardMuted}; }
.card.rule { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 18px; }
.card.rule .icon { width: 340px; height: 340px; object-fit: contain; mix-blend-mode: multiply; margin-bottom: 10px; }
.card.rule .kicker { font-weight: 800; font-size: 26px; letter-spacing: 0.32em; color: ${PALETTE.red}; text-transform: uppercase; }
.card.rule .head { font-weight: 800; font-size: 84px; letter-spacing: 0.03em; text-transform: uppercase; }
.card.rule .text { font-weight: 600; font-size: 46px; color: ${PALETTE.cardMuted}; max-width: 1300px; text-align: center; line-height: 1.3; }

/* Script system v5 (2026-10-17). Day card: the first scene of each new day opens on a full-screen "DAY 7" slam. */
.daycard { position: absolute; left: 0; top: 0; width: 1920px; height: 1080px; background: #0b0907; overflow: hidden; }
.daycard .in { position: absolute; left: 0; top: 0; width: 1920px; height: 1080px; display: flex; flex-direction: column; align-items: center; justify-content: center; }
.daycard .big { font-family: "League Gothic", sans-serif; font-size: 330px; line-height: 0.9; letter-spacing: 0.03em; color: ${PALETTE.paper}; text-transform: uppercase; white-space: nowrap; }
.daycard .line { width: 560px; height: 14px; background: ${PALETTE.red}; margin-top: 18px; }
.daycard .kick { font-family: "IBM Plex Mono", monospace; font-size: 64px; font-weight: 700; letter-spacing: 0.18em; color: ${PALETTE.red}; text-transform: uppercase; white-space: nowrap; margin-bottom: 26px; }
.daycard.earlier .big { font-size: 300px; }
/* Survival rule card ("@ RULE · N · text"): an index card on the world's desk, the number slammed on as a red stamp. */
.srule { position: absolute; left: 0; top: 0; width: 1920px; height: 1080px; overflow: hidden; background: #0b0907; }
.srule .desk { position: absolute; left: 0; top: 0; width: 1920px; height: 1080px; object-fit: cover; filter: brightness(0.78); }
.srule .sheet { position: absolute; left: 290px; top: 215px; width: 1340px; height: 650px; background: #F2EBD9; box-shadow: 18px 26px 40px rgba(0,0,0,0.7); overflow: hidden; }
.srule .sheet .tex { position: absolute; left: 0; top: 0; width: 1340px; height: 650px; object-fit: cover; opacity: 0.35; mix-blend-mode: multiply; }
.srule .lines { position: absolute; left: 0; top: 0; width: 1340px; height: 650px; background-image: linear-gradient(rgba(70,110,170,0.18) 2px, transparent 2px); background-size: 100% 74px; background-position: 0 150px; }
.srule .margin { position: absolute; left: 110px; top: 0; width: 3px; height: 650px; background: rgba(200,16,46,0.35); }
.srule .kick { position: absolute; left: 150px; top: 70px; font-family: "IBM Plex Mono", monospace; font-weight: 700; font-size: 34px; letter-spacing: 0.3em; color: ${PALETTE.red}; }
.srule .txt { position: absolute; left: 150px; top: 165px; width: 830px; font-family: "Inter", sans-serif; font-weight: 900; font-size: 88px; line-height: 1.12; color: ${PALETTE.cardInk}; }
.srule .w { display: inline-block; white-space: pre; }
.srule .num { position: absolute; left: 1010px; top: 150px; width: 270px; height: 270px; box-sizing: border-box; border: 14px solid ${PALETTE.red}; border-radius: 50%; color: ${PALETTE.red}; text-align: center; font-family: "League Gothic", sans-serif; font-size: 210px; line-height: 250px; mix-blend-mode: multiply; }
/* rule card with an illustration (owner 2026-10-17): wide page, big taped photo left, rule right */
.srule.art .sheet { left: 140px; top: 110px; width: 1640px; height: 860px; }
.srule.art .sheet .tex { width: 1640px; height: 860px; }
.srule.art .ill { position: absolute; left: 60px; top: 60px; width: 860px; height: 730px; box-sizing: border-box; padding: 22px 22px 60px; background: #FBF8F0; box-shadow: 8px 14px 24px rgba(0,0,0,0.35); }
.srule.art .ill img { width: 100%; height: 100%; object-fit: contain; }
.srule.art .col { position: absolute; left: 990px; top: 80px; width: 590px; height: 700px; }
.srule.art .kick { position: static; display: block; }
.srule.art .num { position: static; display: block; margin: 34px 0 34px; width: 220px; height: 220px; font-size: 170px; line-height: 198px; }
.srule.art .txt { position: static; width: 590px; line-height: 1.1; }
.srule .tape { position: absolute; top: -18px; width: 190px; height: 52px; background: rgba(232,220,180,0.75); box-shadow: 0 2px 4px rgba(0,0,0,0.2); }
/* Open case file (v5 Ep. 1 ending): text stamp + "continued" tag */
.fc-tstamp { position: absolute; box-sizing: border-box; border: 11px solid ${PALETTE.red}; border-radius: 12px; color: ${PALETTE.red}; padding: 6px 40px 2px; text-align: center; opacity: 0; mix-blend-mode: multiply; font-family: "League Gothic", sans-serif; font-size: 128px; line-height: 0.95; letter-spacing: 0.04em; white-space: nowrap; }
.fc-tstamp small { display: block; font-family: "IBM Plex Mono", monospace; font-weight: 700; font-size: 34px; letter-spacing: 0.3em; margin: 4px 0 10px; }
/* Sequel opening (series_open, H2-E033 engine pass R): the X stamp bars, a 16:9 polaroid to dive into, letterbox + PREVIOUSLY tag */
.fc-face img.fc-stamp { left: 190px; top: 260px; width: 620px; height: auto; }
.fc-xbar { position: absolute; left: 0; top: 0; width: 100%; height: 100%; opacity: 0; mix-blend-mode: multiply; }
.fc-pol.fc-pol169 { height: 164px; }
.fc-pol.fc-pol169 img, .fc-dive img { object-position: 50% 50%; filter: none; }
.fc-dive { position: absolute; left: 0; top: 0; width: 230px; height: 164px; background: #EFE6D2; padding: 11px 11px 36px; box-shadow: 5px 8px 12px rgba(0,0,0,0.45); opacity: 0; transform-origin: 0 0; box-sizing: border-box; }
.fc-dive img { width: 100%; height: 100%; display: block; object-fit: fill; }
.fc-lbar { position: absolute; left: 0; width: 1920px; height: 138.3px; background: #000; }
.fc-ptag { position: absolute; right: 58px; top: 162.3px; font-family: "IBM Plex Mono", monospace; font-weight: 600; font-size: 30px; letter-spacing: 0.18em; color: #d23a2e; white-space: nowrap; text-shadow: 0 2px 8px rgba(0,0,0,0.85); }
.fc-tag { position: absolute; left: 0; top: 930px; width: 1920px; display: flex; justify-content: center; }
.fc-tag div { padding: 16px 34px; background: #EDE3C8; border: 3px solid #3a2c1e; box-shadow: 4px 6px 10px rgba(0,0,0,0.5); font-family: "IBM Plex Mono", monospace; font-weight: 700; font-size: 34px; letter-spacing: 0.14em; color: #2a2118; transform: rotate(-1.2deg); white-space: nowrap; }
`;

export function escapeHtml(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/** Situation Bar: box wipes in, characters type on, fades out. */
export function sitbar(id, text, t, dur) {
  const chars = [...text].map((c) => `<span class="ch">${escapeHtml(c)}</span>`).join("");
  return {
    html: `<div id="${id}" class="clip sitbar-wrap" data-start="${t.toFixed(3)}" data-duration="${dur.toFixed(3)}" data-track-index="3"><div class="sitbar"><span class="dot"></span><span class="txt">${chars}</span></div></div>`,
    js: `tl.fromTo("#${id} .sitbar", { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: 0.28, ease: "power2.out" }, ${t.toFixed(3)});
tl.fromTo("#${id} .ch", { opacity: 0 }, { opacity: 1, duration: 0.01, stagger: 0.032 }, ${(t + 0.22).toFixed(3)});
tl.to("#${id} .sitbar", { opacity: 0, duration: 0.3 }, ${(t + dur - 0.3).toFixed(3)});`,
  };
}

/** Opening frame F4 (Writing Rules v5.33, first H2-E030 v06 2026-11-20): an "EXHIBIT 1" rubber stamp slams onto the exhibit insert
 *  (top right, worn red ink, blur → sharp, a small kick), stays while the [EXHIBIT] lines are read, fades out. slamAt = the hit's time. */
export function exhibitStamp(id, label, t, dur, slamAt = 0.3) {
  const ink = "#c3342b";
  // worn ink: two soft radial masks knock holes out of the stamp (no image needed)
  const mask = "radial-gradient(circle at 22% 38%, transparent 0 7px, #000 9px), radial-gradient(circle at 71% 64%, transparent 0 5px, #000 7px), radial-gradient(circle at 48% 18%, rgba(0,0,0,0.55) 0 4px, #000 6px)";
  return {
    slamAt,
    html: `<div id="${id}" class="clip" data-start="${t.toFixed(3)}" data-duration="${dur.toFixed(3)}" data-track-index="4" style="position:absolute;inset:0;pointer-events:none;"><div class="exst" style="position:absolute;right:118px;top:104px;padding:10px 34px 4px;border:9px solid ${ink};border-radius:14px;outline:3px solid ${ink};outline-offset:7px;color:${ink};font-family:'League Gothic',Impact,sans-serif;font-size:132px;line-height:1;letter-spacing:0.06em;transform:rotate(-8deg);opacity:0;mix-blend-mode:multiply;-webkit-mask-image:${mask};mask-image:${mask};-webkit-mask-composite:source-in;mask-composite:intersect;text-shadow:0 0 1px ${ink};white-space:nowrap;">${escapeHtml(label)}</div></div>`,
    js: `tl.fromTo("#${id} .exst", { scale: 2.3, opacity: 0, filter: "blur(10px)" }, { scale: 1, opacity: 0.93, filter: "blur(0px)", duration: 0.15, ease: "power4.in" }, ${(t + slamAt - 0.15).toFixed(3)});
tl.fromTo("#${id} .exst", { x: -6, y: 4 }, { x: 0, y: 0, duration: 0.18, ease: "elastic.out(1.2, 0.4)" }, ${(t + slamAt).toFixed(3)});
tl.to("#${id} .exst", { opacity: 0, duration: 0.35 }, ${(t + dur - 0.35).toFixed(3)});`,
  };
}

export function chapterCard(id, kicker, big, t, dur) {
  return {
    html: `<div id="${id}" class="clip chapter-wrap" data-start="${t.toFixed(3)}" data-duration="${dur.toFixed(3)}" data-track-index="4"><div class="shade"></div><div class="chapter"><div class="kicker">${escapeHtml(kicker)}</div><div class="big">${escapeHtml(big)}</div></div></div>`,
    js: `tl.fromTo("#${id} .shade", { opacity: 0 }, { opacity: 1, duration: 0.2 }, ${t.toFixed(3)});
tl.fromTo("#${id} .big", { scale: 1.5, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.32, ease: "power4.out" }, ${(t + 0.08).toFixed(3)});
tl.fromTo("#${id} .kicker", { y: -30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.3, ease: "power3.out" }, ${(t + 0.25).toFixed(3)});
tl.to("#${id} .chapter, #${id} .shade", { opacity: 0, duration: 0.3 }, ${(t + dur - 0.3).toFixed(3)});`,
  };
}

/** Day card (v5): full-screen "DAY 7" slam, then wipes up to reveal the scene. ~1.3 s. */
export function dayCard(id, day, t, dur, label = null, earlier = null, opts = null) {
  // label (episode.json → flashback.label, owner 2026-11-17 H2-E036): the flashback day's card reads e.g. "YESTERDAY" instead of "DAY 0"
  // earlier (owner 2026-11-18, cold open): "30 DAYS EARLIER" types in on black above the big day, which slams in after it (~2.4 s)
  // opts.flash (H2-E037 pass D2, 2026-11-30: the cold open blew out to white): the same card on WHITE (dark ink, same typing + slam), and it
  // ends by DISSOLVING from white into the shot (opts.dissolve s, 0.6) while the cold open's letterbox (opts.aspect, 2.2) opens back to 16:9.
  // Inline styles only: SEGMENT_CSS stays as it was (every other episode's blocks keep their render-cache hash).
  if (earlier && opts && opts.flash) {
    const kick = typeof earlier === "string" ? earlier : `${earlier} DAY${earlier === 1 ? "" : "S"} EARLIER`;
    const chars = [...kick].map((c) => `<span class="ch">${c === " " ? "&nbsp;" : escapeHtml(c)}</span>`).join("");
    const slamAt = 0.95, dz = Math.max(0.2, Math.min(+opts.dissolve || 0.6, dur - slamAt - 0.5)), bar = (1080 - 1920 / (+opts.aspect || 2.2)) / 2;
    const A = (x) => x.toFixed(3), e = t + dur;
    return {
      slamAt,
      html: `<div id="${id}" class="clip daycard earlier flash" data-start="${t.toFixed(3)}" data-duration="${dur.toFixed(3)}" data-track-index="4" style="background:transparent"><div class="lb lbt" style="position:absolute;left:0;top:0;width:1920px;height:${bar.toFixed(1)}px;background:#000"></div><div class="lb lbb" style="position:absolute;left:0;bottom:0;width:1920px;height:${bar.toFixed(1)}px;background:#000"></div><div class="wash" style="position:absolute;left:0;top:0;width:1920px;height:1080px;background:#fff"></div><div class="in"><div class="kick" style="color:#a50d22">${chars}</div><div class="big" style="color:#15120e">${label ? escapeHtml(String(label)) : `DAY ${escapeHtml(String(day))}`}</div><div class="line"></div></div></div>`,
      js: `tl.set("#${id}", { opacity: 1 }, ${A(t)});
tl.fromTo("#${id} .kick .ch", { opacity: 0 }, { opacity: 1, duration: 0.01, stagger: 0.035 }, ${A(t + 0.12)});
tl.fromTo("#${id} .big", { scale: 1.45, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.3, ease: "power4.out" }, ${A(t + slamAt - 0.05)});
tl.fromTo("#${id} .line", { scaleX: 0 }, { scaleX: 1, duration: 0.35, ease: "power3.out" }, ${A(t + slamAt + 0.2)});
tl.fromTo("#${id} .in", { opacity: 1 }, { opacity: 0, duration: ${A(dz * 0.55)}, ease: "power1.in" }, ${A(e - dz - 0.05)});
tl.fromTo("#${id} .wash", { opacity: 1 }, { opacity: 0, duration: ${A(dz)}, ease: "power1.inOut" }, ${A(e - dz)});
tl.fromTo("#${id} .lbt, #${id} .lbb", { height: ${bar.toFixed(1)} }, { height: 0, duration: ${A(dz * 0.8)}, ease: "power2.inOut" }, ${A(e - dz * 0.8)});`,
    };
  }
  if (earlier) {
    const kick = typeof earlier === "string" ? earlier : `${earlier} DAY${earlier === 1 ? "" : "S"} EARLIER`;
    const chars = [...kick].map((c) => `<span class="ch">${c === " " ? "&nbsp;" : escapeHtml(c)}</span>`).join("");
    const slamAt = 0.95;
    return {
      slamAt,
      html: `<div id="${id}" class="clip daycard earlier" data-start="${t.toFixed(3)}" data-duration="${dur.toFixed(3)}" data-track-index="4"><div class="in"><div class="kick">${chars}</div><div class="big">${label ? escapeHtml(String(label)) : `DAY ${escapeHtml(String(day))}`}</div><div class="line"></div></div></div>`,
      js: `tl.set("#${id}", { opacity: 1 }, ${t.toFixed(3)});
tl.fromTo("#${id} .kick .ch", { opacity: 0 }, { opacity: 1, duration: 0.01, stagger: 0.035 }, ${(t + 0.12).toFixed(3)});
tl.fromTo("#${id} .big", { scale: 1.45, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.3, ease: "power4.out" }, ${(t + slamAt - 0.05).toFixed(3)});
tl.fromTo("#${id} .line", { scaleX: 0 }, { scaleX: 1, duration: 0.35, ease: "power3.out" }, ${(t + slamAt + 0.2).toFixed(3)});
tl.fromTo("#${id}", { clipPath: "inset(0 0 0% 0)" }, { clipPath: "inset(0 0 100% 0)", duration: 0.3, ease: "power2.in" }, ${(t + dur - 0.3).toFixed(3)});`,
    };
  }
  return {
    html: `<div id="${id}" class="clip daycard" data-start="${t.toFixed(3)}" data-duration="${dur.toFixed(3)}" data-track-index="4"><div class="in"><div class="big">${label ? escapeHtml(String(label)) : `DAY ${escapeHtml(String(day))}`}</div><div class="line"></div></div></div>`,
    // owner 2026-10-21 (H2-E005 8:05): the card is opaque from its first frame — a 0.1 s fade-in flashed the new scene
    // underneath before the card covered it, which read as a glitch cut
    js: `tl.set("#${id}", { opacity: 1 }, ${t.toFixed(3)});
tl.fromTo("#${id} .big", { scale: 1.45, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.3, ease: "power4.out" }, ${(t + 0.05).toFixed(3)});
tl.fromTo("#${id} .line", { scaleX: 0 }, { scaleX: 1, duration: 0.35, ease: "power3.out" }, ${(t + 0.25).toFixed(3)});
tl.fromTo("#${id}", { clipPath: "inset(0 0 0% 0)" }, { clipPath: "inset(0 0 100% 0)", duration: 0.3, ease: "power2.in" }, ${(t + dur - 0.3).toFixed(3)});`,
  };
}

/** Survival rule card (v5 "@ RULE · N · text"): index card on the world's desk, words written in, red number stamp. ~3.2 s. */
export function survivalRuleCard(id, { n, text, art = "", kit = {} }, t, dur) {
  const words = String(text).split(/\s+/).map((w) => `<span class="w">${escapeHtml(w)} </span>`).join("");
  const T = (x) => (t + x).toFixed(3);
  const stampAt = Math.min(dur - 0.9, 1.25);
  if (art) {
    // owner 2026-10-17: the illustration is the hero of the card — a big taped photo on the left half of a wide page;
    // the right half: SURVIVAL RULE, the number as a red stamp, the rule in big type
    const len = String(text).length;
    const fs2 = len > 34 ? 70 : len > 24 ? 80 : 92;
    return {
      stampAt: t + stampAt,
      html: `<div id="${id}" class="clip srule art" data-start="${t.toFixed(3)}" data-duration="${dur.toFixed(3)}" data-track-index="5">${kit.desk ? `<img class="desk" src="${kit.desk}" alt="">` : ""}<div class="sheet">${kit.inside ? `<img class="tex" src="${kit.inside}" alt="">` : ""}<div class="ill"><img src="${art}" alt=""></div><div class="tape" style="left:300px;top:22px;transform:rotate(-4deg)"></div><div class="col"><div class="kick">SURVIVAL RULE</div>${n != null ? `<div class="num" style="font-family:'Inter',sans-serif;font-weight:900;font-size:148px;line-height:194px">${escapeHtml(String(n))}</div>` : ""}<div class="txt" style="font-size:${fs2}px">${words}</div></div></div></div>`,
      js: `tl.fromTo("#${id}", { opacity: 0 }, { opacity: 1, duration: 0.18 }, ${T(0)});
tl.fromTo("#${id} .sheet", { y: 140, rotation: -4, opacity: 0 }, { y: 0, rotation: -0.8, opacity: 1, duration: 0.36, ease: "power3.out" }, ${T(0)});
tl.fromTo("#${id} .ill", { scale: 1.12, rotation: -6, opacity: 0 }, { scale: 1, rotation: -1.5, opacity: 1, duration: 0.36, ease: "back.out(1.4)" }, ${T(0.18)});
tl.fromTo("#${id} .kick", { opacity: 0 }, { opacity: 1, duration: 0.18 }, ${T(0.32)});
tl.fromTo("#${id} .w", { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.14, stagger: 0.055, ease: "power2.out" }, ${T(0.4)});
tl.fromTo("#${id} .num", { scale: 2.2, rotation: -18, opacity: 0, filter: "blur(6px)" }, { scale: 1, rotation: -4, opacity: 0.92, filter: "blur(0px)", duration: 0.18, ease: "power4.in" }, ${T(stampAt - 0.18)});
tl.to("#${id} .sheet", { x: 5, duration: 0.05, yoyo: true, repeat: 3 }, ${T(stampAt)});
tl.to("#${id}", { opacity: 0, duration: 0.22 }, ${T(dur - 0.22)});`,
    };
  }
  return {
    stampAt: t + stampAt,
    html: `<div id="${id}" class="clip srule" data-start="${t.toFixed(3)}" data-duration="${dur.toFixed(3)}" data-track-index="5">${kit.desk ? `<img class="desk" src="${kit.desk}" alt="">` : ""}<div class="sheet">${kit.inside ? `<img class="tex" src="${kit.inside}" alt="">` : ""}<div class="lines"></div><div class="margin"></div><div class="tape" style="left:90px;transform:rotate(-6deg)"></div><div class="tape" style="right:90px;transform:rotate(5deg)"></div><div class="kick">SURVIVAL RULE</div><div class="txt">${words}</div>${n != null ? `<div class="num" style="font-family:'Inter',sans-serif;font-weight:900;font-size:178px;line-height:242px">${escapeHtml(String(n))}</div>` : ""}</div></div>`,
    js: `tl.fromTo("#${id}", { opacity: 0 }, { opacity: 1, duration: 0.18 }, ${T(0)});
tl.fromTo("#${id} .sheet", { y: 140, rotation: -5, opacity: 0 }, { y: 0, rotation: -1.2, opacity: 1, duration: 0.36, ease: "power3.out" }, ${T(0)});
tl.fromTo("#${id} .kick", { opacity: 0 }, { opacity: 1, duration: 0.18 }, ${T(0.3)});
tl.fromTo("#${id} .w", { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.14, stagger: 0.055, ease: "power2.out" }, ${T(0.38)});
tl.fromTo("#${id} .num", { scale: 2.2, rotation: -18, opacity: 0, filter: "blur(6px)" }, { scale: 1, rotation: -4, opacity: 0.92, filter: "blur(0px)", duration: 0.18, ease: "power4.in" }, ${T(stampAt - 0.18)});
tl.to("#${id} .sheet", { x: 5, duration: 0.05, yoyo: true, repeat: 3 }, ${T(stampAt)});
tl.to("#${id}", { opacity: 0, duration: 0.22 }, ${T(dur - 0.22)});`,
  };
}

export function fileNote(id, t, dur, fact, label = "") {
  return {
    html: `<div id="${id}" class="clip fn-wrap" data-start="${t.toFixed(3)}" data-duration="${dur.toFixed(3)}" data-track-index="3"><div class="fn"><div>${label ? `<div class="lab">${escapeHtml(label)}</div>` : ""}<div class="fact">${escapeHtml(fact)}</div></div></div></div>`,
    js: `tl.fromTo("#${id} .fn", { x: 260, rotation: 4 }, { x: 0, rotation: 0, duration: 0.35, ease: "back.out(1.6)" }, ${t.toFixed(3)});
tl.to("#${id} .fn", { x: 300, duration: 0.3, ease: "power2.in" }, ${(t + dur - 0.3).toFixed(3)});`,
  };
}

/**
 * Detailed FILE NOTE card (owner 2026-10-17: FILE NOTES drawn in detail): a page torn from the case file, pinned at the
 * top right — manila tab "FILE NOTE · <JOB>", paper texture, paper clip, a small sketch of the subject, the fact as a
 * headline, 1–2 typed detail lines, a red "VERIFIED" stamp. fact = "TEXT" | { title, detail: [..], stamp }.
 */
export function fileNoteCard(id, t, dur, fact, { job = "", kit = {}, sketch = "" } = {}) {
  const f = typeof fact === "string" ? { title: fact } : fact || {};
  const det = (f.detail || []).slice(0, 2);
  const T = (x) => x.toFixed(3);
  const html = `<div id="${id}" class="clip fnc-wrap" data-start="${T(t)}" data-duration="${T(dur)}" data-track-index="3"><div class="fnc"><div class="tab">${escapeHtml(job)}</div><div class="pg">${kit.inside ? `<img class="tex" src="${kit.inside}" alt="">` : ""}${sketch ? `<div class="sk"><img src="${sketch}" alt=""></div>` : ""}<div class="tx"><div class="h">${escapeHtml(f.title || "")}</div>${det.map((l, i) => `<div class="d" id="${id}-d${i}">${escapeHtml(l)}</div>`).join("")}</div>${f.stamp !== false ? `<div class="st" id="${id}-st">${escapeHtml(f.stamp || "VERIFIED")}</div>` : ""}</div><div class="cl"></div></div></div>`;
  const stAt = Math.min(t + dur - 0.6, t + 0.9 + det.length * 0.4);
  const js = [
    `tl.fromTo("#${id} .fnc", { x: 420, rotation: 6 }, { x: 0, rotation: -1.2, duration: 0.45, ease: "back.out(1.4)" }, ${T(t)});`,
    ...det.map((_, i) => `tl.fromTo("#${id}-d${i}", { opacity: 0, x: 16 }, { opacity: 1, x: 0, duration: 0.25 }, ${T(t + 0.55 + i * 0.4)});`),
    f.stamp !== false ? `tl.fromTo("#${id}-st", { scale: 2.2, rotation: -18, opacity: 0 }, { scale: 1, rotation: -9, opacity: 0.9, duration: 0.15, ease: "power4.in" }, ${T(stAt)}); tl.to("#${id} .fnc", { keyframes: [{ x: 5, duration: 0.04 }, { x: -3, duration: 0.05 }, { x: 0, duration: 0.05 }] }, ${T(stAt + 0.15)});` : "",
    `tl.to("#${id} .fnc", { x: 460, duration: 0.3, ease: "power2.in" }, ${T(t + dur - 0.3)});`,
  ].filter(Boolean);
  return { html, js: js.join("\n"), stampAt: f.stamp !== false ? stAt : null };
}

export function lessonStrip(id, label, text, t, dur) {
  return {
    html: `<div id="${id}" class="clip lesson-wrap" data-start="${t.toFixed(3)}" data-duration="${dur.toFixed(3)}" data-track-index="3"><div class="lesson"><div class="lab">${escapeHtml(label)}</div><div class="txt">${escapeHtml(text)}</div></div></div>`,
    js: `tl.fromTo("#${id} .lesson", { y: 160, opacity: 0 }, { y: 0, opacity: 1, duration: 0.4, ease: "power3.out" }, ${t.toFixed(3)});
tl.to("#${id} .lesson", { y: 160, opacity: 0, duration: 0.3, ease: "power2.in" }, ${(t + dur - 0.3).toFixed(3)});`,
  };
}

/**
 * Scorecard: rows = [{label, score, at}], stamp = {text, at}. Times are segment-local.
 * A special episode without scores (H2-SP01, README 2026-11-19): rows = [], stamp = null, lines = [{text, at}] — the
 * SCORECARD lines typed onto the panel as they are read, no axes, no stamp.
 */
export function scorecard(id, { photo, caption, job, rows, stamp, expected = null, lines = [], summaryLines = [], start, dur }) {
  const rowHtml = rows
    .map(
      (r, i) =>
        `<div class="row" id="${id}-r${i}"><div class="lab"><span>${escapeHtml(r.label)}</span><span class="num">${r.score}/10${r.was != null && r.was !== r.score ? `<span class="chip${r.score < r.was ? " down" : ""}">${r.score > r.was ? "▲" : "▼"}${Math.abs(r.score - r.was)}</span>` : ""}</span></div><div class="cells">${Array.from({ length: 10 }, (_, k) => `<div class="cell">${r.was != null && k < r.was ? `<div class="ghost"></div>` : ""}<div class="fill${k < r.score ? " on" : ""}${r.was != null && k >= r.was && k < r.score ? " up" : ""}"></div></div>`).join("")}</div></div>`,
    )
    .join("");
  const sumBox = !lines.length && summaryLines.length
    ? `<div id="${id}-sum" style="position:absolute;left:820px;top:805px;width:980px;height:130px;pointer-events:none">${summaryLines.map((l, i) => `<div id="${id}-sm${i}" style="position:absolute;left:0;top:0;right:0;padding:12px 20px;background:rgba(20,20,20,0.05);border-left:6px solid #C8102E;font-family:'IBM Plex Mono',monospace;font-weight:600;font-size:26px;line-height:1.35;color:#2a2118;opacity:0">${escapeHtml(l.text)}</div>`).join("")}</div>`
    : "";
  const capHtml = Array.isArray(caption)
    ? caption.map((c, i) => `<span class="l${i + 1}"${i === 0 && String(c).length > 15 ? ` style="font-size:${Math.max(22, Math.round((34 * 15) / String(c).length))}px"` : ""}>${escapeHtml(c)}</span>`).join("")
    : escapeHtml(caption);
  // the job title stays on ONE line (long jobs shrink): a wrapped title ("SECURITY GUARD", H1-E003) pushed the rows under the stamp
  const html = `<div id="${id}" class="clip score" data-start="${start.toFixed(3)}" data-duration="${dur.toFixed(3)}" data-track-index="0">
  <div class="photo"><img src="${photo}" alt=""><div class="cap">${capHtml}</div></div>
  <div class="panel"><div class="head">SURVIVAL FILE</div><div class="title"${String(job).length > 12 ? ` style="font-size:${Math.max(72, Math.round((120 * 12) / String(job).length))}px"` : ""}>${escapeHtml(job)}</div>${rowHtml}${lines.map((l, i) => `<div class="sline" id="${id}-l${i}">${escapeHtml(l.text)}</div>`).join("")}</div>
  ${sumBox}
  ${expected ? `<div class="expd">${escapeHtml(expected.text)}<i></i></div>` : ""}
  ${stamp ? `<div class="stamp"${stamp.text.length > 12 ? ` style="font-size:${Math.round((116 * 12) / stamp.text.length)}px"` : ""}>${escapeHtml(stamp.text)}</div>` : ""}
</div>`;
  let js = `tl.fromTo("#${id} .photo", { x: -700, rotation: -8 }, { x: 0, rotation: -2.5, duration: 0.6, ease: "power3.out" }, ${(start + 0.05).toFixed(3)});
tl.fromTo("#${id} .photo img", { scale: 1 }, { scale: 1.06, duration: ${dur.toFixed(3)}, ease: "none" }, ${start.toFixed(3)});
tl.fromTo("#${id} .panel", { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.5, ease: "power2.out" }, ${(start + 0.2).toFixed(3)});
tl.set("#${id} .fill", { scaleX: 0, transformOrigin: "left center" }, ${start.toFixed(3)});
tl.set("#${id} .num", { opacity: 0 }, ${start.toFixed(3)});
${stamp ? `tl.set("#${id} .stamp", { opacity: 0 }, ${start.toFixed(3)});` : ""}
${expected ? `tl.set("#${id} .expd", { opacity: 0 }, ${start.toFixed(3)}); tl.set("#${id} .expd i", { scaleX: 0 }, ${start.toFixed(3)});` : ""}
${lines.length ? `tl.set("#${id} .sline", { opacity: 0 }, ${start.toFixed(3)});` : ""}
`;
  if (sumBox) {
    const sumEnd = stamp ? Math.max(start + 0.5, stamp.at - 0.15) : start + dur - 0.5;
    summaryLines.forEach((l, i) => {
      const nxt = summaryLines[i + 1] ? summaryLines[i + 1].at - 0.06 : sumEnd;
      const outAt = Math.max(l.at + 0.35, Math.min(nxt, (l.end ?? nxt) + 0.15));
      js += `tl.fromTo("#${id}-sm${i}", { opacity: 0, x: 14 }, { opacity: 1, x: 0, duration: 0.28, ease: "power2.out" }, ${l.at.toFixed(3)});
tl.to("#${id}-sm${i}", { opacity: 0, duration: 0.2 }, ${outAt.toFixed(3)});
`;
    });
    js += `tl.to("#${id}-sum", { opacity: 0, duration: 0.2 }, ${Math.max(start + 0.4, sumEnd - 0.18).toFixed(3)});
`;
  }
  lines.forEach((l, i) => {
    js += `tl.fromTo("#${id}-l${i}", { opacity: 0, x: 18 }, { opacity: 1, x: 0, duration: 0.35, ease: "power2.out" }, ${l.at.toFixed(3)});
`;
  });
  rows.forEach((r, i) => {
    js += `tl.to("#${id}-r${i} .fill.on", { scaleX: 1, duration: 0.09, stagger: 0.09, ease: "none" }, ${r.at.toFixed(3)});
tl.to("#${id}-r${i} .num", { opacity: 1, duration: 0.2 }, ${(r.at + 0.09 * r.score).toFixed(3)});
`;
  });
  // v7: "Expected: …" types in under the stamp's place, then a red line strikes it as the proved stamp slams down
  if (expected) {
    const strikeAt = stamp ? Math.max(expected.at + 0.4, stamp.at + 0.2) : expected.at + 0.8;
    js += `tl.fromTo("#${id} .expd", { opacity: 0, x: 18 }, { opacity: 1, x: 0, duration: 0.3, ease: "power2.out" }, ${expected.at.toFixed(3)});
tl.to("#${id} .expd i", { scaleX: 1, duration: 0.25, ease: "power2.out" }, ${strikeAt.toFixed(3)});
`;
  }
  if (stamp) js += `tl.fromTo("#${id} .stamp", { scale: 2.4, opacity: 0, rotation: -14 }, { scale: 1, opacity: 1, rotation: -8, duration: 0.22, ease: "power4.in" }, ${stamp.at.toFixed(3)});`;
  return { html, js };
}

/**
 * Full-screen status card ("@ STATUS · DAY 7 · Food: 60 meals · Water: rain bins"), minimal case-file page
 * (owner, 2026-10-17: only the day + the resources, no "status report" title, no threat counter): the page slides
 * onto the world's desk, a polaroid of the moment we just saw drops and is clipped, the resources are written in
 * (big icon, label, value, ▲/▼ only in the same unit), and the day is slammed on as a red rubber date stamp (page
 * shake, ink specks, stamp SFX). A counter row, if a script still has one, is just another row. ~3.5 s.
 * data = { milestone, rows, photo, caption, kit: { desk, inside } }
 */
export function statusCard(id, { title, milestone, rows, note, photo, caption, kit = {}, diag = "" }, t, dur) {
  const T = (x) => x.toFixed(3);
  const chip = (d, good) => (d ? `<span class="chip ${good ? "good" : "bad"}">${d > 0 ? "▲" : "▼"} ${Math.abs(d)}</span>` : "");
  // long values ("sprinkler tank", "tins and potatoes") shrink to fit the column instead of running off the page
  // value column ≈ 510 px; Inter Black ≈ 0.6 em per character. One line when it fits at ≥ 72 px, else up to two lines.
  const vals = rows.map((r) => String(r.value || "") + (r.delta ? " ▲ 99" : ""));
  const longest = Math.max(...vals.map((v) => v.length), 1);
  const longestWord = Math.max(...vals.flatMap((v) => v.split(/s+/).map((w) => w.length)), 1);
  const one = 510 / (0.6 * longest);
  const wrap = one < 72;
  const valPx = Math.floor(wrap ? Math.min(86, 510 / (0.6 * longestWord), 1020 / (0.6 * longest)) : Math.min(100, one));
  const rowHtml = rows
    .map((r, i) => `<div class="rr" id="${id}-r${i}">${r.icon ? `<img src="${r.icon}" alt="">` : ""}<div><div class="lab">${escapeHtml(r.label)}</div><div class="val vwrap" style="font-size:${valPx}px${wrap ? ";white-space:normal;line-height:1" : ""}">${r.prev ? `<span class="was">${escapeHtml(r.prev)}<i></i></span>` : ""}<span class="now">${escapeHtml(r.value)}</span>${chip(r.delta, r.counter ? r.delta < 0 : r.delta > 0)}${r.bar != null ? `<span class="pbar"><i style="width:${Math.max(0, Math.min(100, r.bar))}%"></i></span>` : ""}</div>${r.note ? `<span class="leak">${escapeHtml(r.note)}</span>` : ""}</div></div>`)
    .join("");
  const pol = diag ? diag : photo ? `<div class="photo"><img src="${photo}" alt=""><div class="cap">${escapeHtml(caption || "")}</div></div><div class="clipper"></div>` : "";
  // ink specks thrown off the date stamp on impact (deterministic positions around the stamp)
  const rnd = (n) => (((Math.sin(n * 12.9898 + 78.233) * 43758.5453) % 1) + 1) % 1;
  const specks = Array.from({ length: 9 }, (_, n) => {
    const a = rnd(n + 3) * Math.PI * 2, r = 170 + rnd(n + 11) * 60, s = (5 + rnd(n + 23) * 9).toFixed(1);
    return `<i class="ink" style="left:${(200 + Math.cos(a) * r).toFixed(0)}px;top:${(95 + Math.sin(a) * r * 0.55).toFixed(0)}px;width:${s}px;height:${s}px"></i>`;
  }).join("");
  const day = escapeHtml(milestone || title || "");
  const stamp = day ? `<div class="stamp"><div class="n">${day}</div>${specks}</div>` : "";
  // with a ledger change the date stamp waits until the new values are written
  const stampAt = t + (rows.some((r) => r.prev) ? Math.min(dur - 1.2, 1.75 + 0.2 * (rows.length - 1)) : 1.2);
  const cls = ["clip", "card", "file", photo || diag ? "" : "nophoto", rows.length >= 3 ? "many" : ""].filter(Boolean).join(" ");
  const html = `<div id="${id}" class="${cls}" data-start="${T(t)}" data-duration="${T(dur)}" data-track-index="5">${kit.desk ? `<img class="desk" src="${kit.desk}" alt="">` : ""}<div class="dim"></div><div class="sheet">${kit.inside ? `<img class="tex" src="${kit.inside}" alt="">` : ""}${pol}<div class="rows">${rowHtml}</div>${stamp}</div>${note ? `<div class="note">${escapeHtml(note)}</div>` : ""}</div>`;
  const js = [
    `tl.fromTo("#${id}", { opacity: 0 }, { opacity: 1, duration: 0.2 }, ${T(t)});`,
    // the page slides up onto the desk and settles almost straight
    `tl.fromTo("#${id} .sheet", { y: 160, rotation: -4, opacity: 0 }, { y: 0, rotation: -0.6, opacity: 1, duration: 0.5, ease: "power3.out" }, ${T(t + 0.05)});`,
  ];
  // H2-SP01 card B: the diagnostic panel slides in like the polaroid, its bare shell plates flash pale blue once
  if (diag) {
    js.push(`tl.fromTo("#${id} .diag", { x: -40, opacity: 0 }, { x: 0, opacity: 1, duration: 0.4, ease: "power3.out" }, ${T(t + 0.3)});`);
    js.push(`tl.fromTo("#${id} .diag .sh", { stroke: "#9fe6ff" }, { stroke: (i, el) => el.getAttribute("stroke"), duration: 0.6, ease: "power1.out", immediateRender: false }, ${T(t + 0.75)});`);
  }
  if (photo) {
    js.push(`tl.fromTo("#${id} .photo", { scale: 1.25, rotation: -12, opacity: 0 }, { scale: 1, rotation: -3, opacity: 1, duration: 0.42, ease: "back.out(1.5)" }, ${T(t + 0.32)});`);
    js.push(`tl.fromTo("#${id} .clipper", { y: -70, opacity: 0, rotation: -3 }, { y: 0, opacity: 1, rotation: -3, duration: 0.2, ease: "power2.in" }, ${T(t + 0.66)});`);
  }
  js.push(`tl.fromTo("#${id} .rr", { x: 46, opacity: 0 }, { x: 0, opacity: 1, duration: 0.32, stagger: 0.2, ease: "power3.out" }, ${T(t + 0.5)});`);
  // living ledger: last card's value is written first, struck out in red, and the new value drops in
  rows.forEach((r, i) => {
    if (!r.prev) return;
    const w = t + 0.62 + i * 0.2;
    js.push(`tl.set("#${id}-r${i} .now, #${id}-r${i} .chip", { opacity: 0 }, ${T(t)});`);
    js.push(`tl.to("#${id}-r${i} .was i", { scaleX: 1, duration: 0.22, ease: "power2.out" }, ${T(w + 0.25)});`);
    js.push(`tl.to("#${id}-r${i} .was", { y: -50, opacity: 0, duration: 0.25, ease: "power2.in" }, ${T(w + 0.6)});`);
    js.push(`tl.fromTo("#${id}-r${i} .now", { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: 0.28, ease: "back.out(2)" }, ${T(w + 0.7)});`);
    js.push(`tl.fromTo("#${id}-r${i} .chip", { scale: 0, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.22, ease: "back.out(2.5)" }, ${T(w + 0.85)});`);
  });
  if (rows.some((r) => r.delta && !r.prev)) js.push(`tl.fromTo("#${id} .rr .chip", { scale: 0, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.22, stagger: 0.2, ease: "back.out(2.5)" }, ${T(t + 0.8)});`);
  if (stamp) {
    // the date stamp slams: from big and tilted to flat on the page, the page jolts, ink flies
    js.push(`tl.fromTo("#${id} .stamp", { scale: 2.6, rotation: -16, opacity: 0 }, { scale: 1, rotation: -6, opacity: 0.93, duration: 0.16, ease: "power4.in" }, ${T(stampAt)});`);
    js.push(`tl.to("#${id} .sheet", { keyframes: [{ x: 9, duration: 0.04 }, { x: -7, duration: 0.05 }, { x: 4, duration: 0.05 }, { x: 0, duration: 0.06 }] }, ${T(stampAt + 0.16)});`);
    js.push(`tl.fromTo("#${id} .stamp .ink", { scale: 0, opacity: 0 }, { scale: 1, opacity: 0.85, duration: 0.12, stagger: 0.01, ease: "power2.out" }, ${T(stampAt + 0.15)});`);
  }
  js.push(`tl.to("#${id}", { opacity: 0, duration: 0.2 }, ${T(t + dur - 0.2)});`);
  return { html, js: js.join("\n"), stampAt: stamp ? stampAt + 0.16 - t : null };
}

/** Full-screen numbered rule card ("Doctor's rule one: never run toward the scream." → DOCTOR'S RULE 1). */
export function ruleCard(id, { kicker, head, text, icon }, t, dur) {
  return {
    html: `<div id="${id}" class="clip card rule" data-start="${t.toFixed(3)}" data-duration="${dur.toFixed(3)}" data-track-index="5">${icon ? `<img class="icon" src="${icon}" alt="">` : ""}${kicker ? `<div class="kicker">${escapeHtml(kicker)}</div>` : ""}<div class="head">${escapeHtml(head)}</div><div class="text">${escapeHtml(text)}</div></div>`,
    js: `tl.fromTo("#${id}", { opacity: 0 }, { opacity: 1, duration: 0.18 }, ${t.toFixed(3)});
tl.fromTo("#${id} .icon", { scale: 0.5, opacity: 0, rotation: -8 }, { scale: 1, opacity: 1, rotation: 0, duration: 0.45, ease: "back.out(1.8)" }, ${(t + 0.1).toFixed(3)});
tl.fromTo("#${id} .head", { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.32, ease: "power3.out" }, ${(t + 0.35).toFixed(3)});
tl.fromTo("#${id} .text", { y: 20, opacity: 0 }, { y: 0, opacity: 1, duration: 0.32, ease: "power3.out" }, ${(t + 0.6).toFixed(3)});
tl.to("#${id}", { opacity: 0, duration: 0.18 }, ${(t + dur - 0.18).toFixed(3)});`,
  };
}

/**
 * Focus FX on a shot (inside the shot clip, above the picture): a spotlight vignette that closes in on
 * the subject and, optionally, thin cartoon focus lines at the frame edges pointing at it.
 * fx = { x, y (0..1 subject position), vignette (0..1 darkness, default 0.8), lines (bool), tint "r,g,b" }
 * Both layers are exactly frame-sized with inline styles (oversized/offset layers are dropped by the renderer).
 */
export function focusFx(id, fx, t, dur) {
  const W = 1920, H = 1080;
  const fxp = fx.x ?? 0.5, fyp = fx.y ?? 0.5;
    const dark = fx.vignette ?? 0.85;
  const tint = fx.tint || "6,10,12";
  const origin = `${(fxp * 100).toFixed(1)}% ${(fyp * 100).toFixed(1)}%`;
  const vig = `<div id="${id}-vig" style="position:absolute;left:0;top:0;width:${W}px;height:${H}px;pointer-events:none;transform-origin:${origin};background:radial-gradient(ellipse 52% 64% at ${origin}, rgba(${tint},0) 0%, rgba(${tint},0) 34%, rgba(${tint},${(dark * 0.6).toFixed(2)}) 72%, rgba(${tint},${dark}) 100%)"></div>`;
  let lines = "";
  // focus lines: a frame-sized transparent PNG drawn by pipeline/fx_lines.py (build passes fx.linesSrc)
  if (fx.lines && fx.linesSrc) lines = `<img id="${id}-lines" src="${fx.linesSrc}" alt="" style="position:absolute;left:0;top:0;width:${W}px;height:${H}px;pointer-events:none;transform-origin:${origin}">`;
  const T = t.toFixed(3), D = Math.max(0.2, dur).toFixed(3);
  return {
    html: vig + lines,
    // the frame-sized vignette starts scaled up (dark edges pushed out of frame) and closes in to 1.0
    js: `tl.fromTo("#${id}-vig", { opacity: 0, scale: 1.5 }, { opacity: 1, duration: 0.9, ease: "power2.out" }, ${T});
tl.to("#${id}-vig", { scale: 1.0, duration: ${D}, ease: "sine.inOut" }, ${T});${
      fx.lines && fx.linesSrc
        ? `
tl.fromTo("#${id}-lines", { opacity: 0, scale: 1.12 }, { opacity: 1, scale: 1, duration: 0.55, ease: "power3.out" }, ${(t + 0.25).toFixed(3)});
tl.to("#${id}-lines", { opacity: 0.55, duration: 0.16, yoyo: true, repeat: ${Math.max(1, Math.floor(dur / 0.32))}, ease: "steps(1)" }, ${(t + 0.8).toFixed(3)});`
        : ""
    }`,
  };
}

/**
 * Closing "File closed." card: an old case file on a dark desk under a weak lamp (channel ending kit art).
 * The open file shows the subject's portrait and three evidence polaroids, typed notes appear, the stained
 * cover swings shut (dust puff), a worn red rubber stamp slams down (motion blur → sharp, ink specks, shake),
 * then the lamp flickers. kit = { desk, inside, cover, stamp } asset paths. Times are local seconds.
 */
export function fileClosedCard(id, { portrait, photos = [], lines = [], label = [], kit }, t, dur, { closeAt, stampAt, open = null, stampOnCover = false, front = "" }) {
  // H2-E033 engine pass R (series_open): stampOnCover = the stamp + its specks drawn on the cover's front face (they flip with it when the
  // sequel reopens the file; same look: the stamp is above the label either way), front = more HTML on the front face (the X bars);
  // a photo may be { src, wide: true } = a 16:9 polaroid (the sequel dives into it). Defaults = the card as before.
  // open = { stamp: ["CASE OPEN", "DAY 30"], tag: "CONTINUED · EP. 2: BREAKOUT" } (v5 Ep. 1): the cover never shuts,
  // a text stamp lands on the open spread and a paper tag points to the next video
  const rnd = (k) => (((Math.sin(k * 12.9898 + 78.233) * 43758.5453) % 1) + 1) % 1;
  const FW = 980, FH = 735, FX = 470, FY = 175;
  const chars = (txt) => [...txt].map((c) => `<span class="fc-ch">${escapeHtml(c)}</span>`).join("");
  const pol = photos
    .slice(0, 3)
    .map((src, i) => `<div class="fc-pol${src && src.wide ? " fc-pol169" : ""}" style="left:${430 + i * 165}px;top:${70 + (i % 2) * 60}px;transform:rotate(${[-8, 5, -3][i]}deg)"><img src="${src && src.src !== undefined ? src.src : src}" alt=""></div>`)
    .join("");
  const motes = Array.from({ length: 30 }, (_, k) => {
    const sz = (2 + rnd(k + 9) * 4).toFixed(1);
    return `<div class="fc-mote" id="${id}-m${k}" style="left:${(560 + rnd(k) * 800).toFixed(0)}px;top:${(120 + rnd(k + 50) * 700).toFixed(0)}px;width:${sz}px;height:${sz}px"></div>`;
  }).join("");
  const puff = Array.from({ length: 16 }, (_, k) => `<div class="fc-puff" id="${id}-p${k}" style="left:${(FX + (k % 2 ? FW - 30 : 10) + rnd(k + 3) * 20).toFixed(0)}px;top:${(FY + 60 + rnd(k + 7) * (FH - 120)).toFixed(0)}px"></div>`).join("");
  const specks = Array.from({ length: 12 }, (_, k) => {
    // ink specks around the stamp (an open file's stamp sits on the left page)
    const [cx, cy, r0] = open ? [-520, 330, 300] : [FW / 2, FH / 2, 330];
    const ang = rnd(k + 21) * Math.PI * 2, r = r0 + rnd(k + 31) * 110, sz = (4 + rnd(k + 41) * 9).toFixed(1);
    return `<div class="fc-speck" id="${id}-s${k}" style="left:${(cx + Math.cos(ang) * r).toFixed(0)}px;top:${(cy + Math.sin(ang) * r * 0.55).toFixed(0)}px;width:${sz}px;height:${sz}px"></div>`;
  }).join("");
  const labelHtml = label.map((l, i) => `<div class="${i ? "" : "big"}">${escapeHtml(l)}</div>`).join("");
  const html = `<div id="${id}" class="clip fc" data-start="${t.toFixed(3)}" data-duration="${dur.toFixed(3)}" data-track-index="6">
  <div id="${id}-cam" class="fc-cam">
    <img class="fc-desk" src="${kit.desk}" alt="">
    <div class="fc-file" id="${id}-file" style="left:${FX}px;top:${FY}px;width:${FW}px;height:${FH}px">
      <img class="fc-inside" src="${kit.inside}" alt="">
      <div class="fc-por" id="${id}-por">${portrait ? `<img src="${portrait}" alt="">` : ""}</div>
      <div class="fc-clip"></div>
      <div id="${id}-pols">${pol}</div>
      <div class="fc-notes" id="${id}-notes"${(() => { const n = Math.max(0, ...lines.map((l) => String(l).length)); return n > 32 ? ` style="font-size:${(25 * 32 / n).toFixed(1)}px"` : ""; })()}>${lines.map((l) => `<div>${chars(l)}</div>`).join("")}</div>
      <div class="fc-cover" id="${id}-cover">
        <div class="fc-face fc-back" id="${id}-back"><img src="${kit.inside}" alt=""></div>
        <div class="fc-face" id="${id}-front"><img src="${kit.cover}" alt=""><div class="fc-label">${labelHtml}</div>${stampOnCover ? `<img class="fc-stamp" id="${id}-stamp" src="${kit.stamp}" alt="">${specks}${front}` : ""}</div>
      </div>
      ${stampOnCover ? "" : open ? `<div class="fc-tstamp" id="${id}-stamp" style="left:-900px;top:250px">${escapeHtml(open.stamp?.[0] || "CASE OPEN")}<small>${escapeHtml(open.stamp?.[1] || "")}</small></div>` : `<img class="fc-stamp" id="${id}-stamp" src="${kit.stamp}" alt="">`}
      ${stampOnCover ? "" : specks}
    </div>
    ${puff}
    ${motes}
    ${open?.tag ? `<div class="fc-tag" id="${id}-tag"><div>${escapeHtml(open.tag)}</div></div>` : ""}
  </div>
  <div class="fc-shade"></div>
  <div class="fc-dark" id="${id}-dark"></div>
</div>`;
  const T = (x) => (t + x).toFixed(3);
  const land = closeAt + 0.55;
  const js = [
    `tl.fromTo("#${id}", { opacity: 0 }, { opacity: 1, duration: 0.3 }, ${T(0)});`,
    `tl.fromTo("#${id}-cam", { scale: 1.0 }, { scale: 1.07, duration: ${dur.toFixed(3)}, ease: "none" }, ${T(0)});`,
    // open: the cover lies flipped to the left (2D mirror, deterministic) and the spread is centred
    // spine (transform-origin 0% 50%) sits at the frame centre while open; the open spread is scaled to fit
    `tl.fromTo("#${id}-file", { x: ${FW / 2}, y: 300, rotation: -6, scale: 0.74, transformOrigin: "0% 50%" }, { x: ${FW / 2}, y: 0, rotation: -1.5, scale: 0.74, transformOrigin: "0% 50%", duration: 0.7, ease: "power3.out" }, ${T(0)});`,
    `tl.set("#${id}-cover", { scaleX: -1, skewY: 0 }, ${T(0)});`,
    `tl.set("#${id}-front", { opacity: 0 }, ${T(0)});`,
    `tl.fromTo("#${id}-por", { opacity: 0, y: -60, rotation: -9 }, { opacity: 1, y: 0, rotation: -4, duration: 0.4, ease: "power2.out" }, ${T(0.35)});`,
    `tl.fromTo("#${id}-pols .fc-pol", { opacity: 0, y: -70, scale: 1.15 }, { opacity: 1, y: 0, scale: 1, duration: 0.32, stagger: 0.13, ease: "power2.out" }, ${T(0.5)});`,
    `tl.fromTo("#${id}-notes .fc-ch", { opacity: 0 }, { opacity: 1, duration: 0.01, stagger: 0.018 }, ${T(0.75)});`,
    // the cover swings shut, lands with a dust puff and a small jolt (an open file stays open)
    ...(open ? (open.tag ? [`tl.fromTo("#${id}-tag div", { y: 160, opacity: 0, rotation: 4 }, { y: 0, opacity: 1, rotation: -1.2, duration: 0.45, ease: "power3.out" }, ${T(stampAt + 0.7)});`] : []) : [
    `tl.to("#${id}-cover", { scaleX: 0, skewY: -6, duration: 0.27, ease: "power2.in" }, ${T(closeAt)});`,
    `tl.set("#${id}-front", { opacity: 1 }, ${T(closeAt + 0.27)});`,
    `tl.set("#${id}-back", { opacity: 0 }, ${T(closeAt + 0.27)});`,
    `tl.to("#${id}-cover", { scaleX: 1, skewY: 0, duration: 0.28, ease: "power2.out" }, ${T(closeAt + 0.27)});`,
    `tl.to("#${id}-file", { x: 0, scale: 1, rotation: -2, duration: 0.55, ease: "power2.inOut" }, ${T(closeAt)});`,
    `tl.fromTo("#${id}-file", { y: 0 }, { y: 4, duration: 0.06, yoyo: true, repeat: 1, ease: "none" }, ${T(land)});`,
    ...Array.from({ length: 16 }, (_, k) => `tl.fromTo("#${id}-p${k}", { opacity: 0.7, x: 0, y: 0, scale: 0.5 }, { opacity: 0, x: ${((k % 2 ? 1 : -1) * (40 + rnd(k) * 90)).toFixed(0)}, y: ${(-30 + rnd(k + 5) * 60).toFixed(0)}, scale: 2.2, duration: 0.9, ease: "power2.out" }, ${T(land)});`),
    ]),
    // stamp: hovering blurred and big → slams sharp, ink specks, camera shake
    `tl.fromTo("#${id}-stamp", { opacity: 0, scale: 2.4, rotation: -18, filter: "blur(10px)" }, { opacity: 0.95, scale: 1, rotation: -9, filter: "blur(0px)", duration: 0.2, ease: "power4.in" }, ${T(stampAt - 0.2)});`,
    ...Array.from({ length: 12 }, (_, k) => `tl.fromTo("#${id}-s${k}", { opacity: 0, scale: 0 }, { opacity: 0.85, scale: 1, duration: 0.12, ease: "power2.out" }, ${T(stampAt + 0.01 * k)});`),
    `tl.fromTo("#${id}-cam", { x: 0, y: 0 }, { keyframes: [{ x: -14, y: 8, duration: 0.04 }, { x: 11, y: -6, duration: 0.05 }, { x: -6, y: 4, duration: 0.05 }, { x: 3, y: -2, duration: 0.06 }, { x: 0, y: 0, duration: 0.08 }] }, ${T(stampAt)});`,
    // the lamp: a dying flicker after the stamp, then darkness creeps in
    `tl.fromTo("#${id}-dark", { opacity: 0 }, { keyframes: [{ opacity: 0.55, duration: 0.05 }, { opacity: 0.05, duration: 0.07 }, { opacity: 0.7, duration: 0.04 }, { opacity: 0.1, duration: 0.12 }] }, ${T(stampAt + 0.9)});`,
    `tl.to("#${id}-dark", { keyframes: [{ opacity: 0.6, duration: 0.05 }, { opacity: 0.2, duration: 0.1 }, { opacity: 0.45, duration: ${Math.max(0.5, dur - stampAt - 2.6).toFixed(3)} }] }, ${T(stampAt + 2.3)});`,
    ...Array.from({ length: 30 }, (_, k) => `tl.fromTo("#${id}-m${k}", { opacity: 0, x: 0, y: 0 }, { opacity: ${(0.35 + rnd(k + 70) * 0.5).toFixed(2)}, x: ${((rnd(k + 80) - 0.5) * 70).toFixed(0)}, y: ${(-20 - rnd(k + 90) * 60).toFixed(0)}, duration: ${dur.toFixed(3)}, ease: "none" }, ${T(0)});`),
  ].join("\n");
  return { html, js };
}

/**
 * Sequel opening "Hồ sơ mở lại" (H2-E033 engine pass R, docs/series-sequel.md §3): the PREVIOUS episode's closed case file, rebuilt from the
 * same inputs (pipeline/lib/sequel.mjs prevFileCard) and baked to the exact frame that episode ended on (prev.at), then: the lamp
 * flickers twice under a slow push-in, two rubber-stamp bars slam into an X over FILE CLOSED (o.x1 / o.x2 = the world's stamp_x1/2.png,
 * pipeline/stamp-x.py; blur → sharp, small frame shake), the cover flips OPEN (the reverse of the close, dust puff), the letterbox closes
 * to 2.39 and "PREVIOUSLY" types on (top right, where every recap shot carries it), then the camera dives into the first polaroid
 * (a 16:9 still of the first recap shot, o.dive): it lifts, turns square and grows until its picture fills the frame and the white
 * border slides out — the first recap shot starts on that same picture.
 * prev = { portrait, photos, lines, label, kit, dur, stampAt, closeAt, at } (asset URLs); times in o are local seconds.
 */
export function seriesOpenCard(id, prev, t, dur, o) {
  const FW = 980, FH = 735, FX = 470, FY = 175, BAR = 138.3;
  const D2R = Math.PI / 180, rot = ([x, y], d) => [x * Math.cos(d * D2R) - y * Math.sin(d * D2R), x * Math.sin(d * D2R) + y * Math.cos(d * D2R)];
  const { bars, openAt, diveAt, diveDur, typeAt } = o.times;
  const tag = o.tag ?? "PREVIOUSLY";
  const photos = [o.dive ? { src: o.dive, wide: true } : prev.photos[0] || "", ...prev.photos.slice(1)];
  const xb = [o.x1, o.x2].map((src, k) => (src ? `<img class="fc-xbar" id="${id}-x${k + 1}" src="${src}" alt="" style="transform-origin:${["50.23% 51.38%", "50.93% 51.10%"][k]}">` : "")).join("");
  const card = { portrait: prev.portrait, photos, lines: prev.lines, label: prev.label, kit: prev.kit };
  const base = fileClosedCard(id, card, t, dur, { closeAt: prev.closeAt, stampAt: prev.stampAt, stampOnCover: true, front: xb });
  const bake = fileClosedCard(id, card, 0, prev.dur, { closeAt: prev.closeAt, stampAt: prev.stampAt, stampOnCover: true, front: xb });
  const chars = [...tag].map((c) => `<span class="fc-pch" style="opacity:0">${escapeHtml(c)}</span>`).join("");
  const extra = `<div class="fc-dive" id="${id}-dive"><img src="${o.dive || ""}" alt=""></div>
  <div class="fc-lbar" id="${id}-lb0" style="top:0"></div><div class="fc-lbar" id="${id}-lb1" style="top:${(1080 - BAR).toFixed(1)}px"></div>
  ${tag ? `<div class="fc-ptag" id="${id}-ptag">${chars}</div>` : ""}`;
  const html = base.html.replace(/\n<\/div>$/, `\n  ${extra}\n</div>`);
  // the camera at the dive: the push-in ends there; polaroid 1 (16:9, rotated -8° on a file opened at x FW/2, -1.5°, × 0.74)
  const c0 = 1 + (0.07 * prev.at) / prev.dur, c1 = c0 + 0.05;
  const o0 = [0, FH / 2], fileT = (q) => { const r = rot([(q[0] - o0[0]) * 0.74, (q[1] - o0[1]) * 0.74], -1.5); return [FX + o0[0] + FW / 2 + r[0], FY + o0[1] + r[1]]; };
  const polT = (p) => { const C = [115, 82], r = rot([p[0] - C[0], p[1] - C[1]], -8); return [430 + C[0] + r[0], 70 + C[1] + r[1]]; };
  const cam = (s, c) => [960 + c * (s[0] - 960), 540 + c * (s[1] - 540)];
  const p0 = cam(fileT(polT([0, 0])), c1), k1 = 1920 / 208;
  const M0 = { x: +p0[0].toFixed(2), y: +p0[1].toFixed(2), rotation: -9.5, scale: +(0.74 * c1).toFixed(4) }, M1 = { x: +(-11 * k1).toFixed(2), y: +(-11 * k1).toFixed(2), rotation: 0, scale: +k1.toFixed(4) };
  const T = (x) => (t + x).toFixed(3);
  const ev = `e0_${id.replace(/\W/g, "_")}`;
  const js = [
    // the previous card exactly as built, on its own paused timeline, set to the frame the previous episode ended on
    `{ const ${ev} = gsap.timeline({ paused: true });`,
    ...bake.js.split("\n").map((l) => l.replace(/^tl\./, `${ev}.`)),
    `${ev}.seek(${prev.at.toFixed(3)}, false); }`,
    // slow push-in toward the stamp until the dive
    `tl.fromTo("#${id}-cam", { scale: ${c0.toFixed(4)} }, { scale: ${c1.toFixed(4)}, duration: ${diveAt.toFixed(3)}, ease: "sine.inOut" }, ${T(0)});`,
    // the lamp hums and flickers twice, then holds brighter for the reopening
    `tl.to("#${id}-dark", { keyframes: [{ opacity: 0.78, duration: 0.05 }, { opacity: 0.22, duration: 0.08 }, { opacity: 0.3, duration: 0.25 }, { opacity: 0.84, duration: 0.04 }, { opacity: 0.12, duration: 0.1 }, { opacity: 0.1, duration: 0.2 }] }, ${T(Math.max(0.05, Math.min(0.3, bars[0] - 0.95)))});`,
    // the two stamp bars, one after the other: hovering big and blurred → slammed sharp, a small frame shake each
    ...bars.flatMap((b, k) => o[`x${k + 1}`] ? [
      `tl.fromTo("#${id}-x${k + 1}", { opacity: 0, scale: 1.14, filter: "blur(7px)" }, { opacity: 1, scale: 1, filter: "blur(0px)", duration: 0.12, ease: "power4.in" }, ${T(b - 0.12)});`,
      `tl.fromTo("#${id}-cam", { x: 0, y: 0 }, { keyframes: [{ x: ${k ? 9 : -10}, y: 6, duration: 0.04 }, { x: ${k ? -7 : 8}, y: -4, duration: 0.05 }, { x: ${k ? 4 : -4}, y: 3, duration: 0.05 }, { x: 0, y: 0, duration: 0.07 }] }, ${T(b)});`,
    ] : []),
    // the cover flips OPEN (the close reversed), the file slides to the open spread, dust lifts off the edges
    `tl.to("#${id}-cover", { scaleX: 0, skewY: -6, duration: 0.27, ease: "power2.in" }, ${T(openAt)});`,
    `tl.set("#${id}-front", { opacity: 0 }, ${T(openAt + 0.27)});`,
    `tl.set("#${id}-back", { opacity: 1 }, ${T(openAt + 0.27)});`,
    `tl.to("#${id}-cover", { scaleX: -1, skewY: 0, duration: 0.28, ease: "power2.out" }, ${T(openAt + 0.27)});`,
    `tl.fromTo("#${id}-file", { x: 0, y: 0, scale: 1, rotation: -2, transformOrigin: "0% 50%" }, { x: ${FW / 2}, y: 0, scale: 0.74, rotation: -1.5, transformOrigin: "0% 50%", duration: 0.55, ease: "power2.inOut" }, ${T(openAt)});`,
    ...Array.from({ length: 16 }, (_, k) => { const r = (((Math.sin((k + 3) * 12.9898 + 78.233) * 43758.5453) % 1) + 1) % 1; return `tl.fromTo("#${id}-p${k}", { opacity: 0.7, x: 0, y: 0, scale: 0.5 }, { opacity: 0, x: ${((k % 2 ? 1 : -1) * (40 + r * 90)).toFixed(0)}, y: ${(-30 - r * 50).toFixed(0)}, scale: 2.2, duration: 0.9, ease: "power2.out" }, ${T(openAt + 0.3)});`; }),
    // letterbox closes to 2.39 and PREVIOUSLY types on the tab (top right, as on every recap shot)
    // the bars start off-frame through GSAP (a CSS transform + a GSAP y tween conflict — hyperframes lint gsap_css_transform_conflict)
    `tl.set("#${id}-lb0", { y: -${BAR} }, 0); tl.set("#${id}-lb1", { y: ${BAR} }, 0);`,
    `tl.to(["#${id}-lb0", "#${id}-lb1"], { y: 0, duration: 0.45, ease: "power2.inOut" }, ${T(Math.min(openAt + 0.1, Math.max(0.2, typeAt - 0.35)))});`,
    ...(tag ? [`tl.to("#${id}-ptag .fc-pch", { opacity: 1, duration: 0.01, stagger: 0.045 }, ${T(typeAt)});`] : []),
    // the dive: polaroid 1 lifts off the page (a twin above the desk) and grows until its picture fills the frame
    `tl.set("#${id}-pols .fc-pol169", { opacity: 0 }, ${T(diveAt)});`,
    `tl.fromTo("#${id}-dive", { opacity: 1, ...${JSON.stringify(M0)}, transformOrigin: "0 0" }, { opacity: 1, ...${JSON.stringify(M1)}, transformOrigin: "0 0", duration: ${diveDur.toFixed(3)}, ease: "power2.inOut", immediateRender: false }, ${T(diveAt)});`,
    `tl.to("#${id}-cam", { scale: ${(c1 * 1.35).toFixed(4)}, duration: ${diveDur.toFixed(3)}, ease: "power2.in" }, ${T(diveAt)});`,
    `tl.to("#${id}-dark", { opacity: 0.55, duration: ${diveDur.toFixed(3)}, ease: "none" }, ${T(diveAt)});`,
  ].join("\n");
  return { html, js, times: o.times };
}

/**
 * Machine HUD (H2-SP01, owner 2026-11-19: sparse, only on lines that name a number / a warning / a log; a boot screen in the Prologue).
 * Nine's POV readout over the picture: pale-blue corner brackets, a panel top-right (`side: "left"` = under the Situation Bar):
 * hud = { power?: n | [from, to] (counts, with a bar), head?: "UNIT 09", warn?: [text] (red, ▲, blink), log?: [text] (typed in),
 *   count?: { label, value: n | [from, to] }, scan?: true (scanlines), boot?: true | { lines: [text], dur?: 2.6 } (a full-screen boot
 *   sequence first: lines typed, a progress bar, then the panel), at?, dur? } — times local to the shot.
 */
/**
 * Nine's body for the white damage check (H2-SP01 v13): the channel's stick figure (round head ≈ 1/5 of the height, one-line body) as a
 * wire outline in 3D, turned about its vertical axis by `a` (degrees) and seen a little from above. Pure function of `a`: it is
 * serialised into the segment script and called from a GSAP proxy tween's onUpdate (seek-safe, no clocks). `els` = { parts: [[name,
 * [paths]]], groups: {name: g}, tt, eyes: [c, c], rot, leader: { el, part } }.
 */
function hudBodyDraw(els, a) {
  const R = Math.PI / 180, ca = Math.cos(a * R), sa = Math.sin(a * R), tb = 0.2, cb = Math.cos(tb), sb = Math.sin(tb);
  const CX = 320, CY = 410, S = 600, D = 3.2;
  const P = (x, y, z) => { const xr = x * ca + z * sa, zr = -x * sa + z * ca, yc = y - 0.55; const yt = yc * cb + zr * sb, zt = -yc * sb + zr * cb; const k = D / (D - zt); return [CX + xr * k * S, CY + yt * k * S, zt, k]; };
  const f = (v) => v.toFixed(1);
  const poly = (pts, close) => pts.map((p, i) => `${i ? "L" : "M"}${f(p[0])} ${f(p[1])}`).join("") + (close ? "Z" : "");
  const tube = (A, B, w) => {
    const a2 = P(...A), b2 = P(...B), dx = b2[0] - a2[0], dy = b2[1] - a2[1], L = Math.hypot(dx, dy) || 1e-3, wa = w * S * a2[3], wb = w * S * b2[3];
    const nx = -dy / L, ny = dx / L;
    return { d: `M${f(a2[0] + nx * wa)} ${f(a2[1] + ny * wa)}L${f(b2[0] + nx * wb)} ${f(b2[1] + ny * wb)}A${f(wb)} ${f(wb)} 0 0 1 ${f(b2[0] - nx * wb)} ${f(b2[1] - ny * wb)}L${f(a2[0] - nx * wa)} ${f(a2[1] - ny * wa)}A${f(wa)} ${f(wa)} 0 0 1 ${f(a2[0] + nx * wa)} ${f(a2[1] + ny * wa)}Z`, z: (a2[2] + b2[2]) / 2, m: [(a2[0] + b2[0]) / 2, (a2[1] + b2[1]) / 2] };
  };
  const HR = 0.1, HC = [0, 0.1, 0];
  const sph = (lon, lat) => P(HC[0] + HR * Math.sin(lon * R) * Math.cos(lat * R), HC[1] - HR * Math.sin(lat * R), HC[2] + HR * Math.cos(lon * R) * Math.cos(lat * R));
  const ring = (fn, n) => Array.from({ length: n + 1 }, (_, i) => fn((360 * i) / n));
  const hc = P(...HC), hr = HR * S * hc[3];
  // shoulders, elbows, hands (the character's left = +x, the face = +z)
  const SH = [0, 0.28, 0], EL = [0.13, 0.43, 0.05], WL = [0.17, 0.58, 0.11], ER = [-0.13, 0.43, 0.05], WR = [-0.17, 0.58, 0.11];
  const HIP = [0, 0.62, 0], KL = [0.07, 0.8, 0.02], FL = [0.09, 0.985, 0.04], KR = [-0.07, 0.8, 0.02], FR = [-0.09, 0.985, 0.04];
  const sh = {};
  sh.head = { d: `M${f(hc[0] - hr)} ${f(hc[1])}A${f(hr)} ${f(hr)} 0 1 1 ${f(hc[0] + hr)} ${f(hc[1])}A${f(hr)} ${f(hr)} 0 1 1 ${f(hc[0] - hr)} ${f(hc[1])}Z`, z: 0, m: [hc[0], hc[1]],
    x: poly(ring((u) => sph(0, u), 36)) + poly(ring((u) => sph(u, 0), 36)) };
  const fpts = [];
  for (let u = -55; u <= 55; u += 10) fpts.push(sph(0, u));
  for (let u = 0; u >= -85; u -= 10) fpts.push(sph(u, 55));
  for (let u = 55; u >= -55; u -= 10) fpts.push(sph(-85, u));
  for (let u = -85; u <= 0; u += 10) fpts.push(sph(u, -55));
  const fc = sph(-40, 0);
  sh.face_r = { d: poly(fpts, true), z: fc[2], m: [fc[0], fc[1]] };
  sh.neck = tube([0, 0.19, 0], [0, 0.27, 0], 0.02);
  sh.torso = tube([0, 0.27, 0], HIP, 0.024);
  const plate = [[-0.075, 0.29], [0.075, 0.29], [0.075, 0.43], [0.045, 0.47], [-0.045, 0.47], [-0.075, 0.43]].map(([x, y]) => P(x, y, 0.035));
  const cell = ring((u) => P(0.028 * Math.cos(u * R), 0.36 + 0.028 * Math.sin(u * R), 0.04), 20);
  const crack = [[-0.01, 0.30], [0.012, 0.335], [-0.008, 0.36], [0.016, 0.395], [-0.004, 0.43], [0.01, 0.465]].map(([x, y]) => P(x, y, 0.042));
  const pc = P(0, 0.37, 0.04);
  sh.chest = { d: poly(plate, true) + poly(cell, true), z: pc[2], m: [pc[0], pc[1]], x: poly(crack) };
  sh.upper_l = tube(SH, EL, 0.022); sh.fore_l = tube(EL, WL, 0.02); sh.upper_r = tube(SH, ER, 0.022); sh.fore_r = tube(ER, WR, 0.02);
  const legs = [tube(HIP, KL, 0.024), tube(KL, FL, 0.021), tube(HIP, KR, 0.024), tube(KR, FR, 0.021)];
  sh.legs = { d: legs.map((l) => l.d).join(""), z: 0, m: legs[1].m };
  for (const [name, paths] of els.parts) {
    const s = sh[name]; if (!s) continue;
    for (const p of paths) p.setAttribute("d", p.getAttribute("data-x") ? (s.x || "") : s.d);
    const g = els.groups[name]; if (g) g.setAttribute("opacity", s.z < -0.035 ? 0.5 : 1);
  }
  // the turntable under the feet + its ticks, the eyes (only from the front), the rotation readout, the callout leader
  if (els.tt) {
    const tr = (u, r) => P(r * Math.sin(u * R), 1.0, r * Math.cos(u * R));
    let d = poly(ring((u) => tr(u, 0.25), 48), true) + poly(ring((u) => tr(u, 0.2), 48), true);
    for (let k = 0; k < (els.ticks || 16); k++) { const u = (360 * k) / (els.ticks || 16); d += poly([tr(u, 0.2), tr(u, k % 4 ? 0.23 : 0.27)]); }
    els.tt.setAttribute("d", d);
  }
  (els.eyes || []).forEach((e, i) => { const p = sph(i ? -28 : 28, 12); e.setAttribute("cx", f(p[0])); e.setAttribute("cy", f(p[1])); e.setAttribute("r", f(7 * p[3])); e.setAttribute("opacity", p[2] > 0.02 ? 1 : 0); });
  if (els.rot) els.rot.textContent = `ROT ${String(Math.round((((a % 360) + 360) % 360))).padStart(3, "0")}°`;
  if (els.leader && sh[els.leader.part]) { const m = sh[els.leader.part].m, x0 = +els.leader.el.getAttribute("data-x0"), y0 = +els.leader.el.getAttribute("data-y0"); const dx = +(els.leader.el.getAttribute("data-dx") || 40); els.leader.el.setAttribute("d", `M${x0} ${y0}L${f(x0 + dx)} ${y0}L${f(m[0])} ${f(m[1])}`); }
}
const HUD_PARTS = ["legs", "torso", "neck", "upper_r", "fore_r", "chest", "head", "face_r", "upper_l", "fore_l"];
const HUD_PART_Y = { head: 0.1, face_r: 0.1, neck: 0.23, chest: 0.37, upper_l: 0.36, fore_l: 0.5, upper_r: 0.36, fore_r: 0.5, legs: 0.8, torso: 0.45 };
const HUD_COL = { red: { stroke: "#ff4a3a", fill: "rgba(255,60,45,0.34)" }, grey: { stroke: "#b4bcc2", fill: "rgba(120,130,138,0.34)" }, ok: { stroke: "#f6fbff", fill: "rgba(246,251,255,0.07)" } };

export function machineHud(id, hud, t, dur) {
  const T = (x) => x.toFixed(3), H = hud || {};
  if (H.theme === "white" || H.weapons || H.body || H.degraded) return machineHudWhite(id, H, t, dur);
  const boot = H.boot ? { lines: (H.boot.lines || ["SYSTEM RESTART", "CORE TEMP ........ OK", "MEMORY ........... DAMAGED", "LOADING MISSION FILE · 2051"]), dur: H.boot.dur || 2.6 } : null;
  const t0 = t + (boot ? boot.dur : 0);
  const range = (v) => (Array.isArray(v) ? [Math.round(v[0]), Math.round(v[1])] : [Math.round(v), Math.round(v)]);
  const steps = (a, b) => { const n = Math.min(40, Math.abs(b - a)); return Array.from({ length: n + 1 }, (_, i) => Math.round(a + ((b - a) * i) / Math.max(1, n))); };
  const typed = (txt, cls, k) => `<div class="ln${cls}" id="${id}-l${k}">${[...String(txt)].map((c) => `<span class="c">${escapeHtml(c)}</span>`).join("")}</div>`;
  let body = "", k = 0;
  const js = [`tl.fromTo("#${id} .cn", { opacity: 0, scale: 1.25 }, { opacity: 0.85, scale: 1, duration: 0.25, ease: "power2.out" }, ${T(t)});`];
  const flip = (pre, vals, start, cd) => vals.forEach((_, i) => { const at = start + (cd * i) / Math.max(1, vals.length - 1); js.push(`tl.set("#${id}-${pre}${i}", { opacity: 1 }, ${T(at)});`); if (i) js.push(`tl.set("#${id}-${pre}${i - 1}", { opacity: 0 }, ${T(at)});`); });
  if (H.power != null) {
    const [a, b] = range(H.power), vals = steps(a, b), cd = Math.min(1.6, Math.max(0.4, dur * 0.4));
    body += `<div class="pw"><span class="v">${vals.map((v, i) => `<span id="${id}-p${i}">${v}%</span>`).join("")}</span><span class="bar"><i id="${id}-pb" style="width:calc(${a}% - 4px)"></i></span></div>`;
    flip("p", vals, t0 + 0.2, cd);
    if (a !== b) js.push(`tl.to("#${id}-pb", { width: "calc(${b}% - 4px)", duration: ${T(cd)}, ease: "none" }, ${T(t0 + 0.2)});`);
  }
  for (const w of H.warn || []) body += typed(`▲ ${w}`, " w", k++);
  for (const l of H.log || []) body += typed(l, "", k++);
  if (H.count) {
    const [a, b] = range(H.count.value), vals = steps(a, b), cd = Math.min(1.4, Math.max(0.3, dur * 0.35));
    body += `<div class="cnt">${escapeHtml(H.count.label || "")} <b>${vals.map((v, i) => `<span id="${id}-c${i}">${v.toLocaleString("en-US")}</span>`).join("")}</b></div>`;
    flip("c", vals, t0 + 0.3, cd);
  }
  // the lines type in one after another (≈ 0.022 s a character); warnings blink
  let at = t0 + 0.35;
  for (let i = 0; i < k; i++) { js.push(`tl.to("#${id}-l${i} .c", { opacity: 1, duration: 0.01, stagger: 0.022 }, ${T(at)});`); at += 0.25; }
  if ((H.warn || []).length) js.push(`tl.to("#${id} .ln.w", { opacity: 0.35, duration: 0.12, yoyo: true, repeat: 3 }, ${T(t0 + 0.9)});`);
  js.push(`tl.fromTo("#${id} .pnl", { opacity: 0, x: ${H.side === "left" ? -30 : 30} }, { opacity: 1, x: 0, duration: 0.25, ease: "power2.out" }, ${T(t0)});`);
  js.push(`tl.to("#${id} .pnl, #${id} .cn", { opacity: 0, duration: 0.3 }, ${T(t + dur - 0.3)});`);
  let bootHtml = "";
  if (boot) {
    bootHtml = `<div class="boot" id="${id}-boot"><div class="bx">${boot.lines.map((l, i) => `<div id="${id}-b${i}">${[...l].map((c) => `<span class="c" style="opacity:0;white-space:pre">${escapeHtml(c)}</span>`).join("")}</div>`).join("")}<div class="pb"><i id="${id}-bp"></i></div></div></div>`;
    boot.lines.forEach((_, i) => js.push(`tl.to("#${id}-b${i} .c", { opacity: 1, duration: 0.01, stagger: 0.018 }, ${T(t + 0.15 + i * 0.45)});`));
    js.push(`tl.to("#${id}-bp", { scaleX: 1, duration: ${T(Math.max(0.6, boot.dur - 0.9))}, ease: "power1.inOut" }, ${T(t + 0.4)});`);
    js.push(`tl.to("#${id}-boot", { opacity: 0, duration: 0.35 }, ${T(t + boot.dur - 0.35)});`);
  }
  const html = `<div id="${id}" class="clip mhud${H.side === "left" ? " left" : ""}" data-start="${T(t)}" data-duration="${T(dur)}" data-track-index="3">${H.scan ? `<div class="scan"></div>` : ""}<div class="cn tl"></div><div class="cn tr"></div><div class="cn bl"></div><div class="cn br"></div><div class="pnl"><div class="hd">${escapeHtml(H.head || "UNIT 09")}</div>${body}</div>${bootHtml}</div>`;
  return { html, js: js.join("\n"), lines: k, bootDur: boot ? boot.dur : 0 };
}

/**
 * `@ HUD · LABEL: value · …` card (H2-SP01 v13) → machineHud data for the white damage check. `prev` = the episode's earlier HUD
 * cards in order: what they broke stays broken (a part gone grey stays grey, a red part stays red, a faulty weapon stays listed).
 * LASER BLADE / LASER GUN / … → weapons · POWER: n% → gauge · POWER CELL → chest red + hot (MAX n% → degraded) · CHEST PLATE →
 * chest (CRACKED → crack) · LEFT/RIGHT FOREARM → fore_l/_r (damage word → hot) · LEFT/RIGHT ARM: OFFLINE|DEAD → the arm red, then
 * grey (n% / other → upper arm red) · FACE: RIGHT SIDE … → face_r · SKIN: <places> → red where torn · LEAK / damage words → red
 * warnings · LOG and the rest → typed log lines.
 */
const HUD_BAD = /fault|damag|offline|breach|leak|crack|torn|bare|burnt|max\s*\d|dead|lost|fail/i;
function hudPlaces(v) {
  const s = String(v).toUpperCase(), out = new Set();
  if (/BOTH ARMS/.test(s)) ["upper_l", "fore_l", "upper_r", "fore_r"].forEach((p) => out.add(p));
  if (/LEFT ARM/.test(s)) { out.add("upper_l"); out.add("fore_l"); }
  if (/RIGHT ARM/.test(s)) { out.add("upper_r"); out.add("fore_r"); }
  if (/LEFT FOREARM/.test(s)) out.add("fore_l");
  if (/RIGHT FOREARM/.test(s)) out.add("fore_r");
  if (/LEFT (UPPER ARM|SHOULDER)/.test(s)) out.add("upper_l");
  if (/RIGHT (UPPER ARM|SHOULDER)/.test(s)) out.add("upper_r");
  if (/NECK/.test(s)) out.add("neck");
  if (/FACE/.test(s)) out.add(/LEFT/.test(s) && !/RIGHT/.test(s) ? "head" : "face_r");
  if (/HEAD/.test(s)) out.add("head");
  if (/CHEST|POWER CELL/.test(s)) out.add("chest");
  if (/LEG|KNEE|FOOT|FEET/.test(s)) out.add("legs");
  return out;
}
function hudCardRead(card) {
  const r = { weapons: [], red: new Set(), dies: new Set(), hot: null, call: null, power: null, warn: [], log: [], degraded: false, crack: false };
  for (const it of card.items || []) {
    const lab = String(it.label).toUpperCase().trim(), val = String(it.value).toUpperCase().trim(), bad = HUD_BAD.test(val) || HUD_BAD.test(lab);
    if (/^POWER$/.test(lab) && /^\d+\s*%$/.test(val)) { r.power = parseInt(val, 10); continue; }
    if (/LASER|BLADE|\bGUN\b|RIFLE|PISTOL|SHOTGUN|WEAPON|GRENADE/.test(lab) && !/AMMO|ROUNDS/.test(lab)) { r.weapons.push({ name: lab, state: val }); continue; }
    const line = `${lab}: ${val}`;
    if (/^POWER CELL$/.test(lab)) {
      r.red.add("chest"); if (!r.hot) { r.hot = "chest"; r.call = { part: "chest", lines: [lab, val.replace(/,.*$/, "")] }; }
      if (/MAX\s*\d/.test(val)) r.degraded = true;
      r.warn.push(line); continue;
    }
    if (/^CHEST/.test(lab)) { r.red.add("chest"); if (/CRACK/.test(val)) r.crack = true; r.warn.push(line); continue; }
    if (/^SKIN$/.test(lab)) { hudPlaces(val).forEach((p) => r.red.add(p)); r.warn.push(line); continue; }
    if (/^LEAK$/.test(lab)) { r.warn.push(line); continue; }
    const parts = hudPlaces(lab);
    if (parts.size) {
      const arm = /^(LEFT|RIGHT) ARM$/.test(lab), dead = /OFFLINE|DEAD|NO SIGNAL|LOST/.test(val);
      if (arm && dead) { parts.forEach((p) => { r.red.add(p); r.dies.add(p); }); if (!r.call) r.call = { part: [...parts].pop(), lines: [lab, val] }; }
      else if (arm) r.red.add(/LEFT/.test(lab) ? "upper_l" : "upper_r");
      else if (/^FACE$/.test(lab)) { hudPlaces(`FACE ${val}`).forEach((p) => r.red.add(p)); }
      else parts.forEach((p) => r.red.add(p));
      if (!arm && bad && !r.hot && !/^FACE$/.test(lab)) { r.hot = [...parts].pop(); r.call = { part: r.hot, lines: [lab, val] }; }
      r.warn.push(line); continue;
    }
    (bad ? r.warn : r.log).push(line);
  }
  return r;
}
export function hudFromCard(card, prev = []) {
  // what the earlier checks found, carried forward
  const red = new Set(), grey = new Set(), weapons = new Map();
  for (const c of prev) {
    const r = hudCardRead(c);
    r.red.forEach((p) => { if (!grey.has(p)) red.add(p); });
    r.dies.forEach((p) => { red.delete(p); grey.add(p); });
    for (const w of r.weapons) weapons.set(w.name, w.state);
  }
  const r = hudCardRead(card);
  for (const w of r.weapons) weapons.set(w.name, w.state);
  const order = [...r.weapons.map((w) => w.name), ...[...weapons.keys()].filter((n) => !r.weapons.some((w) => w.name === n))];
  const dies = [...r.dies].filter((p) => !grey.has(p));
  const out = { theme: "white", head: "UNIT 09 · DAMAGE CHECK", warn: r.warn, log: r.log, items: card.items || [] };
  if (r.power != null) out.power = r.power;
  if (order.length) out.weapons = order.map((n) => ({ name: n, state: weapons.get(n) }));
  const curRed = [...r.red].filter((p) => !grey.has(p) || dies.includes(p));
  out.body = { red: [...new Set([...red, ...curRed])].filter((p) => !grey.has(p)), grey: [...grey], spin: true };
  if (r.hot && !grey.has(r.hot)) out.body.hot = r.hot;
  if (dies.length) out.body.change = [{ parts: dies, to: "grey" }];
  if (r.crack) out.body.crack = true;
  if (r.call && !grey.has(r.call.part)) out.body.call = r.call;
  if (r.degraded) out.degraded = true;
  return out;
}

/**
 * The H2-SP01 v13 damage-check display (the `@ HUD` cards): machineHud with any of the opt-in fields below goes here, a plain
 * `stage.hud` keeps the pale-blue panel above unchanged.
 * theme: "white" = clean white lines + text with a soft cyan glow and dark scrims (legible on bright and dark plates); the display
 *   opens from a line across the sight. The panel moves to the side away from the body.
 * weapons: [{ name, state }] — a list under the head; ready/ok/online = white-cyan, fault/offline/… = red and blinking.
 * body: { red: [parts], grey: [parts], hot: part, spin: true | deg/s (default 30), a0: -30, crack: true, side: "left",
 *   change: [{ parts, to: "grey" | "red" | "ok", at?: s }] (at default = 45 % of the HUD), call: { part, lines: [..] } | false }
 *   — the turning wire outline of Nine; parts head, face_r, neck, chest (the power cell), upper_l, fore_l, upper_r, fore_r, legs (+ torso).
 *   Red parts are found one after another as the check runs; the hot part glows brightest and pulses.
 * degraded: true — slow, stuttering boot, flicker, broken rows, dashed outline, two brackets missing.
 */
function machineHudWhite(id, H, t, dur) {
  const T = (x) => x.toFixed(3), white = H.theme === "white", deg = !!H.degraded, B = H.body || null;
  const boot = H.boot ? { lines: (H.boot.lines || ["SYSTEM RESTART", "CORE TEMP ........ OK", "MEMORY ........... DAMAGED", "LOADING MISSION FILE · 2051"]), dur: H.boot.dur || 2.6 } : null;
  const t0 = t + (boot ? boot.dur : 0), end = t + dur;
  const openDur = deg ? 0.95 : 0.3, tc = t0 + openDur; // the display opens, then its content comes up
  const bodyLeft = !!(B && B.side === "left"), left = B ? !bodyLeft : H.side === "left";
  const range = (v) => (Array.isArray(v) ? [Math.round(v[0]), Math.round(v[1])] : [Math.round(v), Math.round(v)]);
  const steps = (a, b) => { const n = Math.min(40, Math.abs(b - a)); return Array.from({ length: n + 1 }, (_, i) => Math.round(a + ((b - a) * i) / Math.max(1, n))); };
  const typed = (txt, cls, k) => `<div class="ln${cls}" id="${id}-l${k}">${[...String(txt)].map((c) => `<span class="c">${escapeHtml(c)}</span>`).join("")}</div>`;
  const js = [], flip = (pre, vals, start, cd) => vals.forEach((_, i) => { const at = start + (cd * i) / Math.max(1, vals.length - 1); js.push(`tl.set("#${id}-${pre}${i}", { opacity: 1 }, ${T(at)});`); if (i) js.push(`tl.set("#${id}-${pre}${i - 1}", { opacity: 0 }, ${T(at)});`); });
  // a stutter on the way in (degraded): opacity keys instead of a clean fade
  const appear = (sel, at, extra = "") => deg
    ? js.push(`tl.fromTo("${sel}", { opacity: 0${extra ? ", " + extra.from : ""} }, { keyframes: [{ opacity: 0.8, duration: 0.05 }, { opacity: 0.1, duration: 0.07 }, { opacity: 0.9, duration: 0.05 }, { opacity: 0.25, duration: 0.09 }, { opacity: 1${extra ? ", " + extra.to : ""}, duration: 0.12 }] }, ${T(at)});`)
    : js.push(`tl.fromTo("${sel}", { opacity: 0${extra ? ", " + extra.from : ""} }, { opacity: 1${extra ? ", " + extra.to : ""}, duration: 0.25, ease: "power2.out" }, ${T(at)});`);
  const ghost = (txt) => `<div class="ln gh">${escapeHtml(txt)}</div>`;
  let body = "", k = 0, at = tc + 0.15;
  // weapons
  const W = (H.weapons || []).map((w) => ({ name: String(w.name || "").toUpperCase(), state: String(w.state || "").toUpperCase() }));
  const isBad = (s) => !/^(READY|OK|ONLINE|ARMED|ACTIVE|CHARGED)\b/.test(s);
  if (W.length) {
    body += `<div class="wp"><div class="wh">WEAPONS</div>${W.map((w, i) => `<div class="wr ${isBad(w.state) ? "bad" : "ok"}" id="${id}-w${i}"><span class="i"></span><span class="n">${escapeHtml(w.name)}</span><span class="d"></span><span class="s">${escapeHtml(w.state)}</span></div>${deg && i === 0 ? ghost("▒▒▒▒▒ ▒▒▒ ····· ▒▒▒▒") : ""}`).join("")}</div>`;
    W.forEach((_, i) => appear(`#${id}-w${i}`, at + i * (deg ? 0.2 : 0.12), { from: `x: ${left ? -24 : 24}`, to: "x: 0" }));
    at += W.length * (deg ? 0.2 : 0.12) + 0.08;
    if (W.some((w) => isBad(w.state))) { const b0 = tc + 0.75, n = Math.max(1, Math.floor((end - 0.4 - b0) / 0.36)) * 2 - 1; js.push(`tl.to("#${id} .wr.bad .s, #${id} .wr.bad .i", { opacity: 0.2, duration: 0.18, yoyo: true, repeat: ${n}, ease: "none" }, ${T(b0)});`); }
  }
  if (H.power != null) {
    const [a, b] = range(H.power), vals = steps(a, b), cd = Math.min(1.6, Math.max(0.4, dur * 0.4));
    body += `<div class="pw${white && b <= 30 ? " low" : ""}"><span class="k">POWER</span><span class="v">${vals.map((v, i) => `<span id="${id}-p${i}">${v}%</span>`).join("")}</span><span class="bar"><i id="${id}-pb" style="width:calc(${a}% - 4px)"></i></span></div>`;
    flip("p", vals, tc + 0.2, cd);
    if (a !== b) js.push(`tl.to("#${id}-pb", { width: "calc(${b}% - 4px)", duration: ${T(cd)}, ease: "none" }, ${T(tc + 0.2)});`);
  }
  for (const w of H.warn || []) body += typed(`▲ ${w}`, " w", k++);
  if (deg && (H.warn || []).length) body += ghost("‒‒ ▒▒▒▒ ‒‒‒ ▒▒ ‒‒‒‒");
  for (const l of H.log || []) body += typed(l, "", k++);
  if (deg && !(H.log || []).length) body += ghost("LOG ▒▒▒▒▒▒ ‒‒ NO ▒▒▒▒");
  if (H.count) {
    const [a, b] = range(H.count.value), vals = steps(a, b), cd = Math.min(1.4, Math.max(0.3, dur * 0.35));
    body += `<div class="cnt">${escapeHtml(H.count.label || "")} <b>${vals.map((v, i) => `<span id="${id}-c${i}">${v.toLocaleString("en-US")}</span>`).join("")}</b></div>`;
    flip("c", vals, tc + 0.3, cd);
  }
  // the rows type in one after another; on a short HUD (a 2.8 s card hold) the pace tightens so the last row is done ≥ 0.6 s before the fade
  const rowLen = [...(H.warn || []).map((w) => `▲ ${w}`.length), ...(H.log || []).map((l) => String(l).length)];
  let ct = deg ? 0.03 : 0.02, gap = deg ? 0.3 : 0.2;
  const done = Math.max(0, ...rowLen.map((n, i) => i * gap + n * ct)), room = end - 0.6 - at;
  if (done > room && done > 0) { const f = Math.max(0.35, room / done); ct *= f; gap *= f; }
  for (let i = 0; i < k; i++) { js.push(`tl.to("#${id}-l${i} .c", { opacity: 1, duration: 0.01, stagger: ${ct.toFixed(4)} }, ${T(at)});`); at += gap; }
  if ((H.warn || []).length) js.push(`tl.to("#${id} .ln.w", { opacity: 0.35, duration: 0.12, yoyo: true, repeat: 3 }, ${T(at + 0.3)});`);
  if (deg) js.push(`tl.fromTo("#${id} .ln.gh", { opacity: 0 }, { keyframes: [{ opacity: 0.7, duration: 0.06 }, { opacity: 0, duration: 0.1 }, { opacity: 0.5, duration: 0.05 }, { opacity: 0.15, duration: 0.3 }, { opacity: 0.6, duration: 0.05 }, { opacity: 0, duration: 0.12 }] }, ${T(tc + 0.4)});`);
  // the body outline
  let bodyHtml = "";
  if (B) {
    const st = {}; for (const p of HUD_PARTS) st[p] = "ok";
    const reds = [...new Set([...(B.red || []), ...(B.hot ? [B.hot] : [])])].filter((p) => st[p]);
    for (const p of B.grey || []) if (st[p]) st[p] = "grey";
    const changes = (B.change || []).map((c) => ({ parts: (c.parts || []).filter((p) => st[p]), to: c.to || "grey", at: t + (c.at != null ? +c.at : dur * 0.45) }));
    const hot = B.hot && st[B.hot] ? B.hot : null, crack = !!B.crack;
    const call = B.call === false ? null : (B.call || (hot ? { part: hot, lines: [hot.toUpperCase()] } : null));
    const pths = (p) => {
      const c = HUD_COL[st[p]], dash = st[p] === "grey" ? ` stroke-dasharray="8 6"` : "";
      const extra = p === "head" ? `<path class="ln2" data-p data-x="1"/>` : p === "chest" && crack ? `<path class="ln2 ck" data-p data-x="1" style="stroke:#1a0a08;stroke-width:4"/>` : "";
      return `<g id="${id}-g-${p}">${p === hot ? `<path class="gl" data-p id="${id}-hg"/>` : ""}<path class="o${st[p] === "ok" ? " okp" : ""}" data-p style="stroke:${c.stroke};fill:${c.fill}"${dash}/>${extra}</g>`;
    };
    const CY = 410, S = 600, my = call ? Math.round(CY + ((HUD_PART_Y[call.part] ?? 0.4) - 0.55) * S) : 0;
    const callRight = call && /_l$/.test(call.part), lines = call ? (call.lines || []).map((l) => String(l).toUpperCase()) : [];
    const cw = Math.max(0, ...lines.map((l) => l.length)) * 11.4;
    const lx = callRight ? 632 : 8, x0 = callRight ? 632 - cw - 8 : 8 + cw + 8;
    const callHtml = call ? `<g id="${id}-call"><path class="ld" id="${id}-ld" data-x0="${x0.toFixed(0)}" data-y0="${my - 7}" data-dx="${callRight ? -30 : 30}"/>${lines.map((l, i) => `<text x="${lx}" y="${my + i * 24}" font-size="19" text-anchor="${callRight ? "end" : "start"}" class="${i ? "r" : ""}">${escapeHtml(l)}</text>`).join("")}</g>` : "";
    bodyHtml = `<div class="bd${bodyLeft ? " l" : ""}" id="${id}-bd"><svg viewBox="0 0 640 820">
<path class="fr" d="M2 40V2H40M600 2H638V40M638 780V818H600M40 818H2V780"/><text x="14" y="30" font-size="18" letter-spacing="4">BODY · DAMAGE MAP</text><text id="${id}-rot" x="626" y="806" font-size="18" text-anchor="end">ROT 000°</text>
<rect class="sb" id="${id}-sb" x="30" y="60" width="580" height="5"/><path class="tt" id="${id}-tt"/>
${HUD_PARTS.map(pths).join("")}<circle id="${id}-e0" fill="#f6fbff" r="6"/><circle id="${id}-e1" fill="#f6fbff" r="6"/>${callHtml}</svg></div>`;
    // the projection (pure function of the angle) driven by a proxy tween → seek-safe
    const a0 = B.a0 != null ? +B.a0 : -30, speed = B.spin === false ? 0 : typeof B.spin === "number" ? B.spin : 30;
    js.push(`(function(){ const draw = ${hudBodyDraw.toString()};
  const q = (s) => document.querySelector(s), root = q("#${id}-bd"); if (!root) return;
  const els = { parts: ${JSON.stringify(HUD_PARTS)}.map((p) => [p, Array.from(root.querySelectorAll("#${id}-g-" + p + " [data-p]"))]), groups: {}, tt: q("#${id}-tt"), ticks: ${deg ? 8 : 16}, eyes: [q("#${id}-e0"), q("#${id}-e1")], rot: q("#${id}-rot"), leader: ${call ? `{ el: q("#${id}-ld"), part: ${JSON.stringify(call.part)} }` : "null"} };
  ${JSON.stringify(HUD_PARTS)}.forEach((p) => { els.groups[p] = q("#${id}-g-" + p); });
  const pr = { a: ${a0} }; draw(els, pr.a);
  tl.fromTo(pr, { a: ${a0} }, { a: ${a0 + speed * dur}, duration: ${T(dur)}, ease: "none", immediateRender: true, onUpdate: () => draw(els, pr.a) }, ${T(t)});
})();`);
    appear(`#${id}-bd`, tc + 0.02, { from: "scale: 0.94", to: "scale: 1" });
    // the scan beam sweeps the body while the check runs
    const sweeps = Math.max(1, Math.floor((end - 0.4 - tc) / 1.1));
    js.push(`tl.fromTo("#${id}-sb", { attr: { y: 60 }, opacity: 0.9 }, { attr: { y: 760 }, duration: 1.1, ease: "none", repeat: ${sweeps - 1} }, ${T(tc + 0.05)});`);
    js.push(`tl.to("#${id}-sb", { opacity: 0, duration: 0.2 }, ${T(tc + 0.05 + sweeps * 1.1)});`);
    // red parts are found one after another (white → red), the hot one last and brightest
    const order = reds.filter((p) => p !== hot).concat(hot ? [hot] : []);
    order.forEach((p, i) => { if (st[p] === "grey") return; const c = HUD_COL.red; js.push(`tl.fromTo("#${id}-g-${p} .o", { stroke: "${HUD_COL.ok.stroke}", fill: "${HUD_COL.ok.fill}" }, { stroke: "${c.stroke}", fill: "${c.fill}", duration: 0.12, ease: "none" }, ${T(tc + (deg ? 0.5 : 0.3) + i * 0.16)});`); });
    if (hot) {
      const h0 = tc + (deg ? 0.5 : 0.3) + (order.length - 1) * 0.16 + 0.1, ch = changes.find((c) => c.parts.includes(hot)), h1 = Math.min(end - 0.35, ch ? ch.at : end);
      const n = Math.max(1, Math.floor((h1 - h0) / 0.3) - 1);
      js.push(`tl.fromTo("#${id}-hg", { opacity: 0.2 }, { opacity: 0.95, duration: 0.3, ease: "sine.inOut", yoyo: true, repeat: ${n} }, ${T(h0)});`);
      js.push(`tl.fromTo("#${id}-g-${hot} .o", { strokeWidth: 2.6 }, { strokeWidth: 4.4, duration: 0.3, ease: "sine.inOut", yoyo: true, repeat: ${n} }, ${T(h0)});`);
    }
    for (const c of changes) {
      const col = HUD_COL[c.to] || HUD_COL.grey;
      for (const p of c.parts) {
        js.push(`tl.to("#${id}-g-${p} .o", { stroke: "${col.stroke}", fill: "${col.fill}", duration: 0.35, ease: "power1.inOut" }, ${T(c.at)});`);
        if (c.to === "grey") js.push(`tl.set("#${id}-g-${p} .o", { attr: { "stroke-dasharray": "8 6" } }, ${T(c.at + 0.2)});`);
        if (p === hot) js.push(`tl.to("#${id}-hg", { opacity: 0, duration: 0.2 }, ${T(c.at)});`);
      }
      // a short flicker of the part as it dies
      if (c.to === "grey") js.push(`tl.fromTo("${c.parts.map((p) => `#${id}-g-${p}`).join(", ")}", { autoAlpha: 1 }, { keyframes: [{ autoAlpha: 0.2, duration: 0.05 }, { autoAlpha: 1, duration: 0.06 }, { autoAlpha: 0.3, duration: 0.05 }, { autoAlpha: 1, duration: 0.08 }] }, ${T(c.at - 0.05)});`);
    }
    if (call) appear(`#${id}-call`, tc + (deg ? 0.5 : 0.3) + Math.max(0, order.length - 1) * 0.16 + 0.15);
  }
  // degraded: the whole display flickers now and then, the body tears sideways once
  if (deg) {
    const fk = [0.55, 1.15, 1.9, 2.6, 3.4].map((x) => tc + x - 0.5).filter((x) => x < end - 0.5);
    fk.forEach((x, i) => js.push(`tl.fromTo("#${id}-fk", { opacity: 1 }, { keyframes: [{ opacity: ${i % 2 ? 0.35 : 0.1}, duration: 0.04 }, { opacity: 1, duration: 0.05 }${i % 2 ? "" : `, { opacity: 0.5, duration: 0.04 }, { opacity: 1, duration: 0.06 }`}] }, ${T(x)});`));
    if (B && tc + 1.3 < end - 0.4) js.push(`tl.fromTo("#${id}-bd svg", { x: 0 }, { keyframes: [{ x: 14, duration: 0.04 }, { x: -9, duration: 0.05 }, { x: 0, duration: 0.05 }] }, ${T(tc + 1.3)});`);
  }
  // the display opens: a line across the sight, then the glass; corners; the panel
  js.push(`tl.fromTo("#${id}-wo", { opacity: 1, scaleX: 0 }, { scaleX: 1, duration: ${deg ? 0.45 : 0.18}, ease: "${deg ? "steps(5)" : "power2.out"}" }, ${T(t0)});`);
  if (deg) js.push(`tl.to("#${id}-wo", { keyframes: [{ opacity: 0.2, duration: 0.06 }, { opacity: 1, duration: 0.05 }, { opacity: 0.1, duration: 0.1 }, { opacity: 0.9, duration: 0.05 }, { opacity: 0, duration: 0.12 }] }, ${T(t0 + 0.47)});`);
  else js.push(`tl.to("#${id}-wo", { opacity: 0, duration: 0.14 }, ${T(t0 + 0.18)});`);
  js.push(`tl.fromTo("#${id} .vis", { opacity: 0, scaleY: 0.02 }, { opacity: 1, scaleY: 1, duration: ${deg ? 0.3 : 0.2}, ease: "power2.out" }, ${T(t0 + (deg ? 0.6 : 0.12))});`);
  appear(`#${id} .cn`, tc - 0.12, { from: "scale: 1.25", to: "scale: 1" });
  appear(`#${id} .pnl`, tc, { from: `x: ${left ? -30 : 30}`, to: "x: 0" });
  js.push(`tl.to("#${id}-fl", { opacity: 0, duration: 0.3 }, ${T(end - 0.3)});`);
  let bootHtml = "";
  if (boot) {
    bootHtml = `<div class="boot" id="${id}-boot"><div class="bx">${boot.lines.map((l, i) => `<div id="${id}-b${i}">${[...l].map((c) => `<span class="c" style="opacity:0;white-space:pre">${escapeHtml(c)}</span>`).join("")}</div>`).join("")}<div class="pb"><i id="${id}-bp"></i></div></div></div>`;
    boot.lines.forEach((_, i) => js.push(`tl.to("#${id}-b${i} .c", { opacity: 1, duration: 0.01, stagger: 0.018 }, ${T(t + 0.15 + i * 0.45)});`));
    js.push(`tl.to("#${id}-bp", { scaleX: 1, duration: ${T(Math.max(0.6, boot.dur - 0.9))}, ease: "power1.inOut" }, ${T(t + 0.4)});`);
    js.push(`tl.to("#${id}-boot", { opacity: 0, duration: 0.35 }, ${T(t + boot.dur - 0.35)});`);
  }
  const corners = deg ? `<div class="cn tl"></div><div class="cn br"></div>` : `<div class="cn tl"></div><div class="cn tr"></div><div class="cn bl"></div><div class="cn br"></div>`;
  const html = `<div id="${id}" class="clip mhud${white ? " white" : ""}${left ? " left" : ""}${deg ? " deg" : ""}" data-start="${T(t)}" data-duration="${T(dur)}" data-track-index="3"><div id="${id}-fl" style="position:absolute;inset:0"><div id="${id}-fk" style="position:absolute;inset:0">${H.scan ? `<div class="scan"></div>` : ""}<div class="vis"></div>${corners}${bodyHtml}<div class="pnl"><div class="hd">${escapeHtml(H.head || "UNIT 09")}</div>${body}</div></div></div><div class="wo" id="${id}-wo"></div>${bootHtml}</div>`;
  return { html, js: js.join("\n"), lines: k, bootDur: boot ? boot.dur : 0 };
}

/**
 * H2-SP01 STATUS card B (owner pick 2026-11-19): the UNIT NINE diagnostic drawing that replaces the polaroid on a special episode's
 * status card. skin = the card's Skin value ("left forearm torn" … "both arms bare, neck, right shoulder, half the face, chest plate
 * cracked"), day = the card's day (the left arm is dead metal from Day 25). Returns the HTML of the panel (class "diag").
 */
export function diagnosticPanel(skin, day, { title = "UNIT NINE · DIAGNOSTIC" } = {}) {
  const s = String(skin || "").toLowerCase(), INK = "#1E1B18", W = "#eef3f6", DK = "#aeb6bc", BL = "#2f9fd6", RED = "#B3261E";
  const stitched = /stitch/.test(s), dead = day >= 25 && /left arm|both arms/.test(s);
  const P = new Set();
  if (/both arms/.test(s)) { P.add("upper_l").add("fore_l").add("upper_r").add("fore_r"); }
  if (/left arm/.test(s)) { P.add("upper_l").add("fore_l"); }
  if (/left forearm/.test(s) && !stitched) P.add("fore_l");
  if (/neck/.test(s)) P.add("neck");
  if (/right shoulder/.test(s)) P.add("upper_r");
  const face = /face/.test(s), chest = /chest/.test(s), crack = /crack/.test(s);
  const seg = (x1, y1, x2, y2, on, grey) => on
    ? `<path d="M${x1} ${y1} L${x2} ${y2}" stroke="${INK}" stroke-width="26" stroke-linecap="round"/><path class="sh" d="M${x1} ${y1} L${x2} ${y2}" stroke="${grey ? DK : W}" stroke-width="15" stroke-linecap="round"/>${grey ? `<path d="M${(x1 * 0.6 + x2 * 0.4).toFixed(0)} ${(y1 * 0.6 + y2 * 0.4).toFixed(0)} l6 4" stroke="#5d656b" stroke-width="3"/>` : `<path d="M${x1} ${y1} L${x2} ${y2}" stroke="#7fd3ff" stroke-width="3" stroke-linecap="round"/>`}`
    : `<path d="M${x1} ${y1} L${x2} ${y2}" stroke="${INK}" stroke-width="14" stroke-linecap="round"/>`;
  const L = dead ? [[200, 175, 172, 262], [172, 262, 168, 345]] : [[200, 175, 128, 255], [128, 255, 104, 340]]; // the dead arm hangs
  const stitches = stitched && !P.has("fore_l") ? Array.from({ length: 5 }, (_, i) => { const u = 0.2 + i * 0.15, x = 128 + (104 - 128) * u, y = 255 + (340 - 255) * u; return `<path d="M${(x - 9).toFixed(0)} ${(y - 3).toFixed(0)} L${(x + 9).toFixed(0)} ${(y + 3).toFixed(0)}" stroke="${INK}" stroke-width="3"/>`; }).join("") : "";
  const svg = `<svg viewBox="0 0 400 560" class="fig">
   ${chest ? `<path d="M168 168 L232 168 L232 262 Q232 272 220 272 L180 272 Q168 272 168 262 Z" fill="${W}" stroke="${INK}" stroke-width="7"/><circle cx="200" cy="205" r="11" fill="#9fe6ff" stroke="${BL}" stroke-width="3"/>${crack ? `<path d="M190 182 L204 198 L194 208 L208 222 L198 236" stroke="#23282c" stroke-width="4" fill="none"/>` : ""}` : ""}
   <circle cx="200" cy="80" r="62" fill="#fff" stroke="${INK}" stroke-width="10"/>
   ${face ? `<path d="M200 18 L192 50 L204 80 L192 110 L200 142 A62 62 0 0 0 200 18 Z" fill="${W}" stroke="${INK}" stroke-width="6"/><circle cx="226" cy="78" r="10" fill="#9fe6ff" stroke="${BL}" stroke-width="3"/>` : `<circle cx="226" cy="78" r="7" fill="${INK}"/>`}<circle cx="174" cy="78" r="7" fill="${INK}"/>
   ${seg(200, 150, 200, 330, false)}${P.has("neck") ? seg(200, 150, 200, 172, true) : ""}
   ${seg(L[0][0], L[0][1], L[0][2], L[0][3], P.has("upper_l"), dead)}${seg(L[1][0], L[1][1], L[1][2], L[1][3], P.has("fore_l"), dead)}${stitches}
   ${seg(200, 175, 248, 212, P.has("upper_r"))}${seg(248, 212, 270, 255, P.has("upper_r") && P.has("fore_r"))}${seg(270, 255, 300, 340, P.has("fore_r"))}
   ${seg(200, 330, 150, 440, false)}${seg(150, 440, 140, 540, false)}${seg(200, 330, 250, 440, false)}${seg(250, 440, 262, 540, false)}
  </svg>`;
  const chip = (fill) => `<span class="chip" style="background:${fill}"></span>`;
  const leg = `${chip(W)} ${stitched && !P.size ? "skin stitched: left forearm" : `bare shell: ${escapeHtml(skin)}`}${dead ? `<br>${chip(DK)} dead (crushed, Day 25)` : ""}`;
  return `<div class="diag"><div class="t">${escapeHtml(title)}</div>${svg}<div class="leg">${leg}</div></div>`;
}
