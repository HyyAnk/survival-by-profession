// Bridge — the channel's bridge standard (docs/bridges.md, owner-approved 2026-12-10): big, careful structures people cross.
// City kinds (step 2, one model each): girder · tied arch · through truss · the approach ramp · the lift span (one unit with
// its towers). Big kinds (step 3) come in pieces the engine lays along one line: `piece: 'deck'` = a deck unit ≤ 300 m centred
// `at` metres along the whole bridge (cable-stayed / suspension / viaduct / causeway), `piece: 'pylon'` = the towers + stays /
// main cables + hangers + anchorages of a cable-stayed or suspension bridge (its `w` = the whole system), `piece: 'approach'` =
// an approach viaduct unit of a named bridge. Every piece reads the same global deck profile, so units meet without a step.
// Named atlas bridges (`named`, docs/bridges.md §6) fix kind, road, spans, clearance and look: NAMED below (the engine reads it).
//
// Frame: the bridge runs along X (−w/2 … +w/2), the road centre is z = 0, y = 0 is the river BED under the bridge (the
// engine places the model at water level − depth). The water is `depth` deep; the quays stand `bank` over it, their walls
// at x = ±span/2. Ramp: y = 0 is the street at the low end (x = −w/2), it climbs `rise` to the high end.
// Cross-section (docs/bridges.md §1): carriageway · kerb 0.13 (as the streets) · sidewalk · railing 1.10 m on the fascia.
// Arch and truss carry their structure between the road and the walks (a tie / bottom chord that is also the barrier).
// The deck follows one smooth vertical profile: flat over the navigation channel, ≤ 4.5 % grade, flat again at both ends
// so it meets the approach (another 'ramp' unit, or the street) without a kink. Every surface a figure stands on is a
// k.walk; railings, piers, lamps are colliders; named points: end_a / end_b / mid_l / mid_r / under / stair_top / stair_foot.
// Parts are named for the gate (bridge-check.mjs): sup.* superstructure (must clear the water), sub.* supports, hanger,
// rail.* railings, lamp.*.

export const meta = {
  id: 'bridge_kit',
  kit: 2,
  group: 'bridge',
  title: 'Bridge: girder, tied arch, through truss, approach ramp, lift span, cable-stayed, suspension, viaduct, causeway',
  status: 'approved',
  author: 'claude-bridges',
  serves: ['bridge'],
  params: {
    kind: { list: ['arch', 'girder', 'truss', 'ramp', 'lift', 'cable', 'suspension', 'viaduct', 'causeway'] },
    road: { list: ['local', 'lane', 'drive', 'arterial', 'freeway'] },
    w: { min: 40, max: 2400, step: 2 },       // length along X (abutment back to back; ramp: foot to top); a unit is cut to 300 m (truss 440); a pylon piece = the whole system
    span: { min: 16, max: 220, step: 2 },     // the water between the quay walls
    depth: { min: 1.5, max: 6, step: 0.5 },   // water depth (the model's y = 0 is the bed)
    bank: { min: 1.2, max: 3, step: 0.2 },    // quay top over the water
    clear: { min: 3, max: 60, step: 0.5 },    // wanted clearance over the navigation channel (raised to the kind's minimum; city kinds ≤ 10)
    rise: { min: 1, max: 10, step: 0.5 },     // ramp only: the climb
    stairs: { list: [2, 0, 1, 4] },           // quay stairs: none, one corner, two opposite corners, all four
    site: { bool: true },                     // preview only: draw the quays and the water around the bridge
    piece: { list: ['deck', 'pylon', 'approach'] },   // big kinds: a deck unit, the tower + cable system, an approach viaduct unit
    named: { list: ['', 'bay', 'narrows', 'east_channel', 'causeway', 'greywater', 'ironvale'] },
    main: { list: [650, 110, 300, 1280] },    // main span (cable-stayed, suspension, lift span, haunched viaduct span) — any value; listed = tested
    at: { list: [0, -260, 300, 610] },        // a unit's centre along the whole bridge (its global x) — any value; listed = tested
    state: { list: ['down', 'raised'] },      // lift span
    ground: { list: ['water', 'land'] },      // viaduct: over water (pile caps) or land (footings, ground at y = 0)
    marks: { list: [false, true] },           // lane markings on the road (the engine sets it where no city street draws them)
    deck: { list: [0, 4.5, 14] },             // an unnamed viaduct unit (engine chains): its road height over the model's y = 0 at its centre (0 = by clearance)
    grade: { list: [0, 0.045, -0.05] },       // … and its straight grade along X (≤ 6 %)
  },
  fit: (p) => fitParams(p),
  defaults: { kind: 'arch', road: 'local', w: 150, span: 110, depth: 3, bank: 1.8, clear: 7, rise: 4, stairs: 2, site: false, piece: 'deck', named: '', main: 650, at: 0, state: 'down', ground: 'water', marks: false, deck: 0, grade: 0, seed: 1 },
  footprint: [150, 60],
  anchors: ['end_a', 'end_b', 'mid_l', 'mid_r'],
  samples: [
    { name: 'tied arch over a city river, 110 m of water, local road', kind: 'arch', road: 'local', w: 150, span: 110, clear: 7, site: true, seed: 3 },
    { name: 'steel girder bridge, 3 spans, local road', kind: 'girder', road: 'local', w: 96, span: 60, clear: 5, site: true, seed: 2 },
    { name: 'through truss, arterial road, 2 spans', kind: 'truss', road: 'arterial', w: 200, span: 160, clear: 7, site: true, seed: 5 },
    { name: 'small girder bridge over a stream, lane', kind: 'girder', road: 'lane', w: 44, span: 18, clear: 3, depth: 1.5, bank: 1.4, stairs: 0, site: true, seed: 7 },
    { name: 'approach ramp, local road, 4 m climb', kind: 'ramp', road: 'local', w: 110, rise: 4, seed: 4 },
    { name: 'concrete box girder, drive', kind: 'girder', road: 'drive', w: 120, span: 84, clear: 6, site: true, seed: 11 },
    { name: 'Bay Bridge: deck unit at mid-span (cable-stayed)', named: 'bay', piece: 'deck', w: 250, at: 0, seed: 21 },
    { name: 'Bay Bridge: towers and stays', named: 'bay', piece: 'pylon', w: 1170, seed: 21 },
    { name: 'Narrows Bridge: towers, main cables, hangers, anchorages', named: 'narrows', piece: 'pylon', w: 2276, seed: 22 },
    { name: 'Narrows Bridge: deck unit through a tower', named: 'narrows', piece: 'deck', w: 240, at: 640, seed: 22 },
    { name: 'East Channel Bridge: lift span down', named: 'east_channel', w: 220, site: true, seed: 23 },
    { name: 'East Channel Bridge: lift span raised', named: 'east_channel', state: 'raised', w: 220, site: true, seed: 23 },
    { name: 'viaduct unit over land, arterial', kind: 'viaduct', road: 'arterial', w: 250, clear: 12, ground: 'land', seed: 8 },
    { name: 'Greywater Viaduct: haunched main span over the river', named: 'greywater', w: 240, seed: 24 },
    { name: 'Bay Bridge: approach viaduct unit', named: 'bay', piece: 'approach', w: 275, at: 900, seed: 21 },
    { name: 'Narrows Causeway unit: road + rail on the embankment', named: 'causeway', w: 240, seed: 25 },
    { name: 'Ironvale River Bridge: 3-span camelback truss', named: 'ironvale', w: 440, site: true, seed: 26 },
  ],
};

const ROADS = { lane: [6, 1.5], local: [7, 3.0], drive: [12, 3.0], arterial: [13, 3.5], freeway: [24, 3.5] };   // carriageway, sidewalk (incl. railing zone)
export const MIN_CLEAR = { girder: 3, arch: 5, truss: 5, lift: 8, cable: 20, suspension: 30, viaduct: 5, causeway: 2.5 };
export const SIDE = { cable: 0.4, suspension: 0.35 };   // side span / main span
export const EXT = { cable: 0, suspension: 50 };         // a pylon piece reaches this far past the side spans (anchorage + its island)
export const LIFT = 33;                                  // lift span travel: 12 m clearance down → 45 m raised

// the named atlas bridges (docs/bridges.md §6): what the engine asks for (piece / at / w) and what they look like
export const NAMED = {
  bay: { title: 'Bay Bridge', kind: 'cable', road: 'freeway', main: 650, clear: 55, depth: 6, length: 7400, approachSpan: 55, force: { tower: 'invY', rail: 'mesh', paint: 'metal', lamp: 'arm' } },
  narrows: { title: 'Narrows Bridge', kind: 'suspension', road: 'drive', main: 1280, clear: 60, depth: 6, length: 4700, approachSpan: 50, force: { paint: 'accent', portals: 4, rail: 'bars', lamp: 'arm' } },
  east_channel: { title: 'East Channel Bridge', kind: 'lift', road: 'arterial', main: 110, span: 150, clear: 12, depth: 5, length: 4600, approachSpan: 45, force: { paint: 'steel_green', rail: 'lattice', lamp: 'post' } },
  causeway: { title: 'Narrows Causeway', kind: 'causeway', road: 'local', clear: 2.5, depth: 2, length: 4100, rail: true, force: { rail: 'posts', lamp: 'post' } },
  greywater: { title: 'Greywater Viaduct', kind: 'viaduct', road: 'arterial', main: 120, clear: 14, depth: 4, length: 2050, approachSpan: 50, force: { column: 'oval', rail: 'parapet', stone: false } },
  ironvale: { title: 'Ironvale River Bridge', kind: 'truss', road: 'arterial', span: 360, clear: 8, depth: 5, length: 1560, approachSpan: 40, force: { truss: 'camel', paint: 'metal_dark', rail: 'lattice' } },
};
// the whole system length a pylon piece needs for a main span M (the engine passes it as w)
export const systemLength = (kind, M) => M * (1 + 2 * (SIDE[kind] || 0)) + 2 * (EXT[kind] || 0);
// impossible combinations made sane before building: a pylon only exists for cable-stayed / suspension systems and spans
// at least 120 m of main span; a lift span needs room for its towers and the approach booms
function fitParams(p) {
  const N = p.named ? NAMED[p.named] : null, kind = p.piece === 'approach' && N?.kind !== 'causeway' ? 'viaduct' : N ? N.kind : p.kind;
  if (p.piece === 'pylon' && !(kind in SIDE)) p = { ...p, piece: 'deck' };
  if (p.piece === 'pylon') return { ...p, w: Math.max(p.w, Math.ceil(systemLength(kind, 120))) };
  if (kind === 'lift') return { ...p, w: Math.max(p.w, 110) };
  if (kind === 'viaduct' && !N && p.deck > 0) {   // an engine-chained unit: its road stays ≥ 2.5 m over the water / ground over its whole length
    const base = p.ground === 'land' ? 0 : p.depth, deck = Math.max(p.deck, base + 2.5), h2 = Math.min(p.w, 300) / 2, gmax = Math.min(0.06, (deck - base - 2.5) / h2);
    return { ...p, deck, grade: Math.max(-gmax, Math.min(gmax, Number(p.grade) || 0)) };
  }
  return p;
}
const R3 = (v) => Math.round(v * 1000) / 1000;

// a piecewise-linear profile [[x, y], …] (flat beyond its ends) averaged over ±h: parabolic vertical curves at every knee
function plInt(K) {
  const I = [0];
  for (let i = 1; i < K.length; i++) I.push(I[i - 1] + ((K[i][0] - K[i - 1][0]) * (K[i][1] + K[i - 1][1])) / 2);
  return (t) => {
    const n = K.length - 1;
    if (t <= K[0][0]) return (t - K[0][0]) * K[0][1];
    if (t >= K[n][0]) return I[n] + (t - K[n][0]) * K[n][1];
    let i = 1; while (K[i][0] < t) i++;
    const x0 = K[i - 1][0], y0 = K[i - 1][1], f = y0 + ((K[i][1] - y0) * (t - x0)) / (K[i][0] - x0);
    return I[i - 1] + ((t - x0) * (y0 + f)) / 2;
  };
}
const smoothProfile = (K, h) => { const I = plInt(K); return (u) => (I(u + h) - I(u - h)) / (2 * h); };

// cable-stayed: where the stays meet the deck (global x), semi-harp, 12 m apart, from 10 m off each tower
function stayPoints(M) {
  const S = SIDE.cable * M, out = [];
  for (const tw of [-M / 2, M / 2]) for (const dir of [-1, 1]) {
    const toMid = dir === -Math.sign(tw), reach = toMid ? M / 2 - 6 : S - 6, n = Math.max(1, Math.floor((reach - 10) / 12) + 1);
    for (let j = 0; j < n; j++) out.push({ g: R3(tw + dir * (10 + 12 * j)), tw, dir, j, n });
  }
  return out;
}
// suspension: hanger pairs every 18 m over the main span and both side spans (global x), centred in each span
function hangerPoints(M) {
  const S = SIDE.suspension * M, out = [], row = (x0, x1) => { const n = Math.max(1, Math.floor((x1 - x0 - 18) / 18) + 1), m = (x0 + x1) / 2; for (let i = 0; i < n; i++) out.push(R3(m - ((n - 1) * 18) / 2 + 18 * i)); };
  row(-M / 2, M / 2); row(-M / 2 - S, -M / 2); row(M / 2, M / 2 + S);
  return out.sort((u, v) => u - v);
}

// what a parameter set resolves to (the named bridge's overrides, the piece, the water) — shared with bridge-check
export function resolve(p0) {
  const N = NAMED[p0.named] || null, piece = ['pylon', 'approach'].includes(p0.piece) ? p0.piece : 'deck';
  const p = N ? { ...p0, kind: N.kind, road: N.road, clear: N.clear, depth: N.depth, main: N.main ?? p0.main, span: N.span ?? p0.span } : { ...p0 };
  if (piece === 'approach' && N && N.kind !== 'causeway') p.kind = 'viaduct';   // a causeway's approach is more causeway
  const kind = meta.params.kind.list.includes(p.kind) ? p.kind : 'arch';
  const isPylon = piece === 'pylon' && (kind === 'cable' || kind === 'suspension');
  const unit = !isPylon && ['cable', 'suspension', 'viaduct', 'causeway'].includes(kind);
  const land = kind === 'viaduct' && p.ground === 'land' && !N;
  return { N, piece, p, kind, sysKind: N ? N.kind : kind, isPylon, unit, land, W: land ? 0 : p.depth, bankY: land ? 0 : p.depth + p.bank };
}

export function build(k, p0) {
  const { N, piece, p, kind, sysKind, isPylon, unit } = resolve(p0), city = p.city || 'BEL';   // sysKind: whose deck profile and look a piece follows
  const road = ROADS[p.road] ? p.road : 'local', [cw, sw] = ROADS[road], a = cw / 2;
  const through = kind === 'arch' || kind === 'truss' || kind === 'lift', ramp = kind === 'ramp', fill = ramp || kind === 'causeway';
  const bar = through ? 1.2 : road === 'arterial' || road === 'freeway' ? 0.5 : 0;   // structure zone / vehicle barrier between road and walk
  const B = a + bar + sw, BF = B + 0.25, zp = a + 0.6, inner = a + bar;
  const edge = kind === 'cable' ? 1.6 : kind === 'suspension' ? 1.4 : 0, ZE = BF + edge, ZA = BF + edge / 2;   // stay / hanger line outside the railing
  const { land, W, bankY } = resolve(p0);
  const wEff = isPylon ? p.w : Math.min(p.w, kind === 'truss' ? 440 : 300), w2 = wEff / 2;
  const at = Number(p.at) || 0, M0 = Math.max(40, Number(p.main) || 650);
  const clr = ['girder', 'arch', 'truss', 'ramp'].includes(kind) && !N ? Math.min(p.clear, 10) : p.clear;

  // ---- the seed's choices (named: the gate counts them); the city leans them (docs/bridges.md §4)
  const C = (o, d) => o[city] || d, F = N?.force || {};
  const pk = (l, n) => { const v = k.pick(l, n); return n in F ? F[n] : v; };
  let rail = pk(C({ ALD: ['bars', 'lattice', 'parapet'], IRV: ['lattice', 'bars'], BEL: ['mesh', 'bars'], KES: ['mesh', 'bars'], SLT: ['bars', 'parapet'], THW: ['bars', 'lattice'] }, ['bars', 'mesh']), 'rail');
  const pierStyle = pk(['round', 'wall'], 'pier');
  const stoneC = k.chance(city === 'ALD' || city === 'SLT' ? 0.6 : 0.2, 'stone'), stone = 'stone' in F ? F.stone : stoneC;
  const paint = pk(city === 'IRV' ? ['metal_dark', 'metal_dark', 'accent'] : ['accent', 'accent', 'metal'], 'paint');
  const lampStyle = pk(['ALD', 'SLT', 'THW'].includes(city) ? ['post', 'arm'] : ['arm', 'arm', 'post'], 'lamp');
  const girderStyle = pk(['BEL', 'KES'].includes(city) ? ['box', 'steel'] : ['steel', 'box'], 'girder');
  const ribStyle = pk(['upright', 'basket'], 'rib');
  const hs = pk([5, 6, 7], 'hangers');
  const trussStyle = kind === 'lift' ? 'parallel' : pk(city === 'IRV' ? ['camel', 'camel', 'parallel'] : ['parallel', 'camel'], 'truss');
  if (kind === 'lift') k.pick(['parallel', 'camel'], 'truss');
  // step 3 choices (after the step-2 ones, so those keep their seeds)
  const towerStyle = pk(['invY', 'A', 'H'], 'tower');               // cable-stayed towers
  const portals = pk([3, 4], 'portals');                             // suspension towers: struts over the deck
  const colStyle = pk(['oval', 'twin'], 'column');                   // viaduct piers
  if (rail === 'bars' && wEff > 200) rail = 'mesh';                  // triangle budget on long decks
  const subMat = stone ? 'stone' : 'concrete', railMat = rail === 'lattice' ? paint : 'metal_dark';
  const vert = { frame: 'vertical' };

  // ---- layout along X and the deck profile
  let h, yTop, knees = [], g2 = 0, xa = 0, xs = 0, xq = 0, D = 0, Dg = 1.2, piersX = [], T = 0, Lmax = 0, apSpan = 0, dgA = 1.2, Ls = 0, Yg = null;
  // an engine-chained viaduct unit: its own road height (deck) and grade; a low one gets a shallower box on shorter spans
  const deckH = !N && kind === 'viaduct' && p.deck > 0 ? p.deck : 0, grade = deckH ? Math.max(-0.06, Math.min(0.06, Number(p.grade) || 0)) : 0;
  const lowFree = deckH ? deckH - Math.abs(grade) * w2 - W - 0.33 - 1.0 : Infinity;   // room under the box at the unit's low end
  const dgV = Math.max(1.0, Math.min(Math.max(2.2, Math.round(((N?.approachSpan || 50) / 18) * 10) / 10), Math.round(lowFree * 10) / 10));
  const vSpan = Math.min(N?.approachSpan || 50, Math.floor(20 * dgV));   // viaduct spans (girder ≥ L/20) and box depth
  const Dt = Math.min(8.5, Math.max(5, Math.round((M0 / 170) * 10) / 10));                       // suspension stiffening truss depth
  const Dof = (kk) => (kk === 'cable' ? 3.33 : kk === 'suspension' ? 0.33 + Dt : kk === 'viaduct' ? 0.33 + dgV : kk === 'causeway' ? 0 : 1.3);
  if (unit || isPylon) {   // one global profile for every piece of the bridge: crest over the main span, ≤ 4 % grades, level ends
    const Ds = Dof(sysKind);
    if (sysKind === 'cable' || sysKind === 'suspension') {
      T = W + Math.max(clr, MIN_CLEAR[sysKind]) + Ds + 1.2;   // + the crest's rounding over the middle half of the span
      const yLow = W + 8 + Ds, g1 = 0.3 * M0, G = g1 + (T - yLow) / 0.04;
      Yg = smoothProfile([[-G, yLow], [-g1, T], [g1, T], [G, yLow]], Math.min(150, (G - g1) / 2.2));
    } else if (sysKind === 'causeway') { T = W + 2.5; Yg = () => T; }
    else if (deckH) { T = deckH; Yg = (g) => T + grade * (g - at); }
    else { T = W + Math.max(clr, MIN_CLEAR[sysKind] || 5) + Ds; Yg = () => T; }
    yTop = (x) => Yg(at + x); h = 12; D = Dof(kind);
  } else if (ramp) {
    h = Math.min(10, p.w / 6);
    const rise = Math.min(p.rise, 0.05 * (p.w - 2 * h));
    yTop = smoothProfile([[-w2 + h, 0], [w2 - h, rise]], h);
    knees = [-w2 + h, w2 - h];
  } else {
    xa = w2 - 3;                                                       // abutment front (the abutment block runs to the end)
    g2 = Math.max(4, Math.min(p.span / 2, xa - 6));                    // the quay walls; ≥ 6 m of quay walk under the end span
    xs = Math.min(Math.max(20, g2 - 2.5), xa - 4);                     // arch springs / truss end piers
    if (kind === 'lift') { Ls = Math.max(30, Math.min(M0, 110, 2 * (xa - 24))); xs = Ls / 2; }   // the lift span between its tower piers
    xq = kind === 'lift' ? xs + 4.4 : xs;                              // where the approach spans start
    apSpan = xa - xq > 36 ? (xa - xq) / 2 : xa - xq; dgA = Math.max(1.2, Math.round((apSpan / 20) * 10) / 10);   // approach girders (≥ L/20)
    if (kind === 'girder') {
      const nS = Math.max(1, Math.ceil((2 * xa) / 42));
      for (let i = 1; i < nS; i++) { let x = -xa + (2 * xa * i) / nS; if (Math.abs(Math.abs(x) - g2) < 3) x = Math.sign(x || 1) * (g2 - 3.5); piersX.push(R3(x)); }
      piersX = [...new Set(piersX)].sort((u, v) => u - v).filter((x, i, l) => !i || x - l[i - 1] > 8);
      const sup = [-xa, ...piersX, xa]; for (let i = 1; i < sup.length; i++) Lmax = Math.max(Lmax, sup[i] - sup[i - 1]);
      Dg = Math.max(1.2, Math.round((Lmax / 20) * 10) / 10); D = 0.33 + Dg;
    } else D = kind === 'arch' ? 1.5 : 1.3;
    h = Math.min(12, p.w / 8);
    const xe = w2 - h, ch = g2 / 2, xf = ch + h;
    T = W + Math.max(clr, MIN_CLEAR[kind]) + D;                        // road level over the channel
    const yEndMin = bankY + 2.5 + Math.max(D, through ? 0.33 + dgA : 0);   // ≥ 2.5 m over the quay walk at the abutment
    if (xf >= xe - 1) { const y = Math.max(T, yEndMin); yTop = () => y; }
    else {
      const yEnd = Math.max(yEndMin, T - 0.045 * (xe - xf));
      if (yEnd >= T) yTop = () => yEnd;
      else { yTop = smoothProfile([[-xe, yEnd], [-xf, T], [xf, T], [xe, yEnd]], h); knees = [-xe, -xf, xf, xe]; }
    }
    if (kind === 'lift') { const y = Math.max(T, yEndMin); yTop = () => y; knees = []; }   // a lift span is level
  }
  // stations along X: dense on the vertical curves, sparse on the straight grades; q = 0 near, 1 mid, 2 far (fixed sets)
  const st = (x0, x1, q = k.lod) => {
    const step = [h / 4, h / 2, h][q], coarse = [16, 32, 70][q], pts = [x0, x1];
    for (const c of knees) for (let t = c - h; t <= c + h + 1e-6; t += step) if (t > x0 + 0.05 && t < x1 - 0.05) pts.push(t);
    pts.sort((u, v) => u - v);
    const out = [pts[0]];
    for (let i = 1; i < pts.length; i++) {
      const p0 = out[out.length - 1], p1 = pts[i]; if (p1 - p0 < 0.05) continue;
      const n = Math.ceil((p1 - p0) / coarse); for (let j = 1; j < n; j++) out.push(p0 + ((p1 - p0) * j) / n);
      out.push(p1);
    }
    return out.map(R3);
  };
  const path = (X, dy = 0, z = 0) => X.map((x) => [x, yTop(x) + dy, z]);
  const rect = (u0, u1, v0, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
  const sideRect = (s, u0, u1, v0, v1) => rect(s * u0, s * u1, v0, v1);
  const ySide = (x) => yTop(x) + 0.13, outerW = fill ? B + 0.35 : BF, walkMid = (inner + outerW) / 2;

  // ==== PYLON piece: towers + stays (cable-stayed) or towers + main cables + hangers + anchorages (suspension)
  if (isPylon) {
    const Mp = Math.max(60, (wEff - 2 * EXT[kind]) / (1 + 2 * SIDE[kind])), Sp = SIDE[kind] * Mp, capTop = W + 1.2;
    const legLoft = (a0, a1, hx, hz, mat, o = {}) => k.loft([a0, a1], rect(-hx, hx, -hz, hz), mat, { side: [1, 0, 0], ...o });
    if (kind === 'cable') {
      const towerMat = 'concrete', stays = stayPoints(Mp);
      for (const xT of [-Mp / 2, Mp / 2]) {
        const yD = Yg(xT), Hover = 0.22 * Mp, yTopT = yD + Hover, strutTop = yD - 3.33 - 0.5, yK = strutTop - 1.2;
        const zk = ZE + 4.5, zf = towerStyle === 'H' ? zk : zk * 0.6, yApex = yD + 0.42 * Hover;
        k.box([xT, 0, 0], [16, capTop, 2 * (zf + 4.5)], 'concrete', { lod: 1, name: 'sub.pile' });
        k.box([xT, W - 0.6, 0], [10, yTopT - W + 0.6, 2 * Math.min(zk, 6)], towerMat, { lodOnly: 2, name: 'tower.far' });
        const legTop = towerStyle === 'invY' ? (s) => [xT, yApex, s * 1.8] : towerStyle === 'A' ? (s) => [xT, yTopT, s * 1.6] : (s) => [xT, yTopT, s * zk];
        for (const s of [-1, 1]) {
          legLoft([xT, capTop, s * zf], [xT, yK, s * zk], 2.2, 1.6, towerMat, { name: 'tower.leg' });
          legLoft([xT, yK, s * zk], legTop(s), towerStyle === 'H' ? 2.0 : 1.9, towerStyle === 'H' ? 1.5 : 1.4, towerMat, { name: 'tower.leg' });
          const zt = legTop(s)[2], yt = legTop(s)[1];   // colliders: the leg as two upright boxes round its slant
          k.collider([xT, R3((capTop + yK) / 2), R3((s * (zf + zk)) / 2)], [4.4, R3(yK - capTop), R3(Math.abs(zk - zf) + 3.2)]);
          k.collider([xT, R3((yK + yt) / 2), R3((s * zk + zt) / 2)], [4.0, R3(yt - yK), R3(Math.abs(s * zk - zt) + 3.0)]);
        }
        k.box([xT, strutTop - 2.4, 0], [4.2, 2.4, 2 * zk], towerMat, { lod: 1, name: 'tower.strut' });   // the deck rests on it
        if (k.lod === 0) for (const s of [-1, 1]) k.box([xT, strutTop, s * (ZE - 3.6)], [1.2, yD - 3.33 - strutTop, 1.2], 'trim', { lod: 0, name: 'sub.bearing' });
        if (towerStyle === 'invY') k.frustum([xT, yApex - 1.5, 0], [4.4, yTopT - yApex + 1.5, 4.2], [3.6, 3.4], towerMat, { lod: 1, name: 'tower.mast' });
        if (towerStyle === 'A') k.frustum([xT, yTopT - 4, 0], [3.8, 5, 4.6], [3.2, 3.0], towerMat, { lod: 1, name: 'tower.mast' });
        if (towerStyle === 'H') for (const yb of [yD + 0.35 * Hover, yTopT - 3]) k.box([xT, yb, 0], [3.2, 3, 2 * zk], towerMat, { lod: 1, name: 'tower.strut' });
        // where a stay meets the tower: on the mast's face (invY), on the leg's face (A, H)
        const mastEnd = (st0, s) => {
          const lo = yD + (towerStyle === 'invY' ? 0.42 * Hover + 6 : 0.5 * Hover), hi = yTopT - 3, y = lo + ((hi - lo) * (st0.j + 0.5)) / st0.n;
          if (towerStyle === 'invY') { const t = (y - (yApex - 1.5)) / (yTopT - yApex + 1.5), hx = (4.4 + (3.6 - 4.4) * t) / 2; return [R3(xT + st0.dir * hx), R3(y), s * 0.9]; }
          if (towerStyle === 'A') { const zl = zk + ((1.6 - zk) * (y - yK)) / (yTopT - yK); return [R3(xT + st0.dir * 1.9), R3(y), R3(s * zl)]; }
          return [R3(xT + st0.dir * 2.0), R3(y), s * zk];
        };
        for (const st0 of stays.filter((q) => q.tw === xT)) for (const s of [-1, 1]) {
          const a0 = [st0.g, R3(Yg(st0.g) + 0.8), s * ZA], b0 = mastEnd(st0, s);
          k.limb(a0, b0, 0.09, 'cable', { seg: k.lod ? 4 : 6, caps: false, lod: 1, name: 'stay' }).ends = [a0, b0];
          if (st0.j === 0 || st0.j === st0.n - 1 || st0.j === Math.floor(st0.n / 2)) k.limb(a0, b0, 0.2, 'cable', { seg: 4, caps: false, lodOnly: 2, name: 'stay' });
        }
        k.anchor(xT < 0 ? 'tower_base' : 'tower_base_2', [xT, yD + 0.13, R3(walkMid)], 90);
      }
    } else {   // suspension
      const f = Mp / 10, cz = Math.min(ZE + 7, 26.5), bz = R3(Math.min(6, cz - ZE - 0.6, 29.6 - cz));
      const yC = Yg(0), tops = {};
      for (const xT of [-Mp / 2, Mp / 2]) {
        const yD = Yg(xT), Hover = f + 4 + (yC - yD), top = yD + Hover, zLeg = (y) => ZA + 3 + (-3 * (y - yD)) / Hover;
        tops[xT] = top;
        const yS0 = yD - (0.33 + Dt) - 0.6, levels = [capTop, yS0 - 3, yS0 + (top - yS0) * 0.45, top], size = [[3.0, 2.5], [2.6, 2.2], [2.2, 1.9]];
        k.box([xT, 0, 0], [18, capTop, 2 * (zLeg(capTop) + 4.5)], 'concrete', { lod: 1, name: 'sub.pile' });
        for (const s of [-1, 1]) {
          for (let i = 0; i < 3; i++) legLoft([xT, levels[i], R3(s * zLeg(levels[i]))], [xT, levels[i + 1], R3(s * zLeg(levels[i + 1]))], size[i][0], size[i][1], paint, { name: 'tower.leg' });
          k.box([xT, W - 0.6, s * (ZA + 3)], [5, top - W + 0.6, 4], paint, { lodOnly: 2, name: 'tower.far' });
          k.box([xT, top, s * ZA], [4.8, 1.6, 4.0], 'metal_dark', { lod: 1, name: 'tower.saddle' });
          k.collider([xT, R3((capTop + top) / 2), R3(s * (zLeg(capTop) + ZA) / 2)], [3.2, R3(top - capTop), R3(zLeg(capTop) - ZA + 2.6)]);
        }
        k.box([xT, yS0 - 3, 0], [4.6, 3, R3(2 * zLeg(yS0 - 1.5))], paint, { lod: 1, name: 'tower.strut' });   // the deck's strut
        if (k.lod === 0) for (const s of [-1, 1]) k.box([xT, yS0, s * ZA], [1.2, 0.6, 1.2], 'trim', { lod: 0, name: 'sub.bearing' });
        const Hc = Math.max(10, 0.22 * Hover), runP = top - 4.5 - (yD + Hc), nPo = Math.max(1, Math.min(portals, Math.floor(runP / 9) + 1));
        for (let i = 0; i < nPo; i++) {
          const yb = nPo === 1 ? top - 4.5 : yD + Hc + (runP * i) / (nPo - 1);
          k.box([xT, R3(yb), 0], [3.8, 3.6, R3(2 * zLeg(yb + 1.8))], paint, { lod: i === nPo - 1 ? 2 : 1, name: 'tower.strut' });
        }
        k.anchor(xT < 0 ? 'tower_base' : 'tower_base_2', [xT, yD + 0.13, R3(walkMid)], 90);
      }
      const ySad = (x) => tops[x] + 1.6 - 0.45;
      const xAn = Mp / 2 + Sp, yAn = R3(Yg(xAn) + 3), fs = f * (Sp / Mp) ** 2;
      const nMain = k.lod === 0 ? 64 : 24, segC = k.lod === 0 ? 8 : 6;
      for (const s of [-1, 1]) {
        k.cable([-Mp / 2, ySad(-Mp / 2), s * ZA], [Mp / 2, ySad(Mp / 2), s * ZA], { sag: f, r: 0.45, n: nMain, seg: segC, mat: 'metal', lod: 1, name: 'cable' });
        k.cable([-Mp / 2, ySad(-Mp / 2), s * ZA], [Mp / 2, ySad(Mp / 2), s * ZA], { sag: f, r: 0.6, n: 10, seg: 4, mat: 'metal', lodOnly: 2, name: 'cable' });
        for (const sx of [-1, 1]) {
          k.cable([sx * Mp / 2, ySad(sx * Mp / 2), s * ZA], [sx * xAn, yAn, s * cz], { sag: fs, r: 0.45, n: k.lod === 0 ? 20 : 8, seg: segC, mat: 'metal', lod: 1, name: 'cable' });
          k.cable([sx * Mp / 2, ySad(sx * Mp / 2), s * ZA], [sx * xAn, yAn, s * cz], { sag: fs, r: 0.6, n: 4, seg: 4, mat: 'metal', lodOnly: 2, name: 'cable' });
        }
      }
      // the cable over a hanger point (global x) — the same parabola k.cable draws
      const cableAt = (g) => {
        if (Math.abs(g) <= Mp / 2) { const t = (g + Mp / 2) / Mp; return { y: ySad(-Mp / 2) - 4 * f * t * (1 - t), z: ZA }; }
        const sx = Math.sign(g), t = (Math.abs(g) - Mp / 2) / Sp; return { y: ySad(sx * Mp / 2) + (yAn - ySad(sx * Mp / 2)) * t - 4 * fs * t * (1 - t), z: ZA + (cz - ZA) * t };
      };
      for (const g of hangerPoints(Mp)) for (const s of [-1, 1]) {
        const c = cableAt(g), lowY = R3(Yg(g) + 1.0);
        for (const dx of k.lod === 0 ? [-0.35, 0.35] : [0]) {
          const a0 = [R3(g + dx), lowY, s * ZA], b0 = [R3(g + dx), R3(c.y - 0.43), R3(s * c.z)];
          k.limb(a0, b0, 0.045, 'metal_dark', { seg: 4, caps: false, lod: 1, name: 'hanger' }).ends = [a0, b0];
        }
        if (k.lod === 0) { const c2 = cableAt(g + 0.7), c1 = cableAt(g - 0.7); k.limb([g - 0.7, R3(c1.y), R3(s * c1.z)], [g + 0.7, R3(c2.y), R3(s * c2.z)], 0.62, 'metal_dark', { seg: 8, lod: 0, name: 'cable.band' }); }
      }
      // anchorages on their islands: the deck passes between the two blocks
      for (const sx of [-1, 1]) {
        const x0 = sx * xAn, isl = [[x0 - sx * 6, -28], [x0 + sx * 44, -28], [x0 + sx * 46, -24], [x0 + sx * 46, 24], [x0 + sx * 44, 28], [x0 - sx * 6, 28], [x0 - sx * 8, 24], [x0 - sx * 8, -24]];
        k.poly(sx > 0 ? isl : isl.slice().reverse(), 0, W + 1.2, 'stone', { name: 'sub.island' });
        for (const s of [-1, 1]) {
          k.box([x0 + sx * 20, W + 1.2, s * cz], [40, yAn + 4 - W - 1.2, 2 * bz], 'concrete', { name: 'sub.anchorage' });
          k.box([x0 + sx * 24, yAn + 4, s * cz], [28, 3, R3(2 * bz - 2)], 'concrete', { name: 'sub.anchorage' });
        }
      }
    }
    k.anchor('end_a', [-w2 + 1, R3(Yg(-w2 + 1) + 0.13), R3(walkMid)], 90);
    k.anchor('end_b', [w2 - 1, R3(Yg(w2 - 1) + 0.13), -R3(walkMid)], 270);
    k.anchor('mid_l', [0, R3(Yg(0) + 0.13), -R3(walkMid)], 90);
    k.anchor('mid_r', [0, R3(Yg(0) + 0.13), R3(walkMid)], 270);
    return;
  }

  // ---- site (preview only): quays and water
  if (p.site && !ramp && !unit) {
    for (const s of [-1, 1]) {
      k.box([(s * (g2 + w2)) / 2, 0, 0], [w2 - g2, bankY - 0.06, 58], 'concrete', { lod: 2, name: 'site' });
      k.box([(s * (g2 + w2)) / 2, bankY - 0.06, 0], [w2 - g2, 0.06, 58], 'sidewalk', { lod: 2, name: 'site' });
    }
    k.box([0, W - 0.4, 0], [2 * g2, 0.4, 58], 'water', { lod: 2, name: 'site' });
  }

  // ---- the deck: road, slab, kerbs / barriers, sidewalks, fascia (ramp: fill + retaining walls; causeway: the embankment)
  // A raised lift span is its own segment (its own walk names, span_*), 33 m up; everything else is one segment.
  const raised = kind === 'lift' && p.state === 'raised';
  const segs = raised ? [{ x0: -w2, x1: -xs - 0.6, dy: 0, tag: '' }, { x0: -xs - 0.5, x1: xs + 0.5, dy: LIFT, tag: 'span_' }, { x0: xs + 0.6, x1: w2, dy: 0, tag: '' }] : [{ x0: -w2, x1: w2, dy: 0, tag: '' }];
  const dyAt = (x) => (raised && Math.abs(x) < xs + 0.55 ? LIFT : 0);
  const Df = kind === 'girder' ? (girderStyle === 'box' ? 0.7 : 0.9) : unit ? 0.33 : 0.6;
  const bandTop = through ? 0.55 : road === 'arterial' || road === 'freeway' ? 0.8 : 0.13;   // the far band keeps the barrier's height
  const bandBot = kind === 'girder' ? -(0.33 + Dg) : unit ? -D : -1.5;
  // causeway embankment: slopes 1:2 (steeper when the lot is narrow), stone below the flood line, grass above; a rail bench on the left
  const railBench = kind === 'causeway' && !!N?.rail, zR = B + 0.6, zL = B + 0.6 + (railBench ? 6 : 0);
  const slope = (H) => Math.max(1.2, Math.min(2, (29.6 - zL) / Math.max(H, 0.1), (29.6 - zR) / Math.max(H, 0.1)));
  const embank = (lo) => (i, q) => {
    const H = q[1] - 0.08, sl = slope(H), hs = Math.min(H - 0.3, W + 1), v0 = lo ? -q[1] : -q[1] + hs, v1 = lo ? -q[1] + hs : -0.08, d0 = lo ? H : H - hs, d1 = lo ? H - hs : 0;
    return [[-zL - sl * d0, v0], [zR + sl * d0, v0], [zR + sl * d1, v1], [-zL - sl * d1, v1]];
  };
  // lane markings (p.marks): solid lines (edge lines also at mid LOD), dashed lane lines 3 m every 9 m (near only), paint
  // 12–24 mm over the asphalt (no coplanar faces); by road: lane = edges · local = edges + dashed centre · drive / arterial =
  // edges + double centre + one dashed lane line each way · freeway = edges + median edges + two dashed lane lines each way
  const MARK = { lane: { solid: [a - 0.2], double: false, dash: [] }, local: { solid: [a - 0.25], double: false, dash: [0] },
    drive: { solid: [a - 0.3], double: true, dash: [a / 2] }, arterial: { solid: [a - 0.3], double: true, dash: [a / 2] },
    freeway: { solid: [a - 0.3, 0.6], double: false, dash: [0.6 + (a - 0.9) / 3, 0.6 + (2 * (a - 0.9)) / 3] } }[road];
  const line = (z, w) => rect(z - w / 2, z + w / 2, 0.012, 0.024);
  function laneMarks(sg, P, Xd) {
    const both = (list) => [...new Set(list.flatMap((z) => (z === 0 ? [0] : [-z, z])))];
    for (const z of both(MARK.solid)) k.loft(P(Xd), line(z, 0.15), 'line', { ...vert, lod: 0, name: 'sup.mark' });
    // mid LOD (230–650 m): the two edge lines only, on the coarse far stations (budget; none in a freeway through truss, already at its cap); 3 cm higher so a crest's chord stays over the asphalt
    if (!(through && road === 'freeway')) for (const z of [-MARK.solid[0], MARK.solid[0]]) k.loft(P(st(sg.x0, sg.x1, 2)), rect(z - 0.1, z + 0.1, 0.03, 0.05), 'line', { ...vert, lodOnly: 1, name: 'sup.mark' });
    if (MARK.double) for (const z of [-0.12, 0.12]) k.loft(P(Xd), line(z, 0.1), 'line', { ...vert, lod: 0, name: 'sup.mark' });
    const x0 = sg.x0 + 1, x1 = sg.x1 - 1;
    for (const z of both(MARK.dash)) for (let x = Math.ceil(x0 / 9) * 9; x + 3 <= x1; x += 9) k.loft(P([x, x + 3]), line(z, 0.12), 'line', { ...vert, lod: 0, name: 'sup.mark' });
  }
  for (const sg of segs) {
    const P = (X) => X.map((x) => [x, yTop(x) + sg.dy, 0]), Xd = st(sg.x0, sg.x1), Xf = st(sg.x0, sg.x1, 2);
    k.loft(P(Xd), rect(-a, a, -0.08, 0), 'asphalt', { ...vert, name: 'sup.road' });
    if (ramp) k.loft(P(Xd), (i, q) => rect(-B, B, -0.28 - q[1], -0.08), 'concrete', { ...vert, name: 'sub.fill' });
    else if (kind === 'causeway') { k.loft(P(Xd), embank(true), 'stone', { ...vert, name: 'sub.fill' }); k.loft(P(Xd), embank(false), 'grass', { ...vert, name: 'sub.fill' }); }
    else k.loft(P(Xd), rect(-B, B, -0.33, -0.08), 'concrete', { ...vert, name: 'sup.slab' });
    for (const s of [-1, 1]) {
      if (bar === 0) {
        k.loft(P(Xd), sideRect(s, a, a + 0.25, -0.08, 0.13), 'concrete', { ...vert, name: 'sup.kerb' });
        k.loft(P(Xd), sideRect(s, a + 0.25, B, -0.08, 0.13), 'sidewalk', { ...vert, name: 'sup.walk' });
      } else k.loft(P(Xd), sideRect(s, inner, B, -0.08, 0.13), 'sidewalk', { ...vert, name: 'sup.walk' });
      if ((road === 'arterial' || road === 'freeway') && !through) {   // a safety-shape vehicle barrier between the road and the walk
        k.loft(P(Xd), [[a, -0.08], [a + 0.5, -0.08], [a + 0.5, 0.8], [a + 0.35, 0.8], [a + 0.08, 0.25], [a, 0]].map(([u, v]) => [s * u, v]), 'concrete', { ...vert, name: 'sup.barrier' });
      }
      if (ramp) k.loft(P(Xd), (i, q) => sideRect(s, B, B + 0.35, -0.28 - q[1], 0.13), subMat, { ...vert, name: 'sub.retain' });
      else if (kind === 'causeway') k.loft(P(Xd), sideRect(s, B, B + 0.35, -0.08, 0.13), 'concrete', { ...vert, name: 'sub.retain' });
      else k.loft(P(Xd), sideRect(s, B, BF, -Df, 0.13), 'concrete', { ...vert, name: 'sup.fascia' });
    }
    if (road === 'freeway') k.loft(P(Xd), [[-0.3, 0], [0.3, 0], [0.3, 0.3], [0.12, 0.85], [-0.12, 0.85], [-0.3, 0.3]], 'concrete', { ...vert, name: 'sup.barrier' });   // the median
    if (p.marks) laneMarks(sg, P, Xd);
    // far: one band
    if (ramp) k.loft(P(Xf), (i, q) => rect(-(B + 0.35), B + 0.35, -0.28 - q[1], bandTop), subMat, { ...vert, lodOnly: 2, name: 'sub.fill' });
    else if (kind === 'causeway') k.loft(P(Xf), (i, q) => { const H = q[1], sl = slope(H); return [[-zL - sl * H, -q[1]], [zR + sl * H, -q[1]], [zR, 0.13], [-zL, 0.13]]; }, 'grass', { ...vert, lodOnly: 2, name: 'sub.fill' });
    else k.loft(P(Xf), rect(-(edge ? ZE : BF), edge ? ZE : BF, bandBot, bandTop), 'concrete', { ...vert, lodOnly: 2, name: 'sup.band' });
    // walk surfaces (the same at every LOD)
    const Xw = st(sg.x0, sg.x1, 0);
    for (let i = 0; i + 1 < Xw.length; i++) {
      const x0 = Xw[i], x1 = Xw[i + 1], y0 = yTop(x0) + sg.dy, y1 = yTop(x1) + sg.dy, c0 = y0 + 0.13, c1 = y1 + 0.13;
      k.walk(sg.tag + 'road', [[x0, y0, -a], [x1, y1, -a], [x1, y1, a], [x0, y0, a]]);
      k.walk(sg.tag + 'walk_l', [[x0, c0, -outerW], [x1, c1, -outerW], [x1, c1, -inner], [x0, c0, -inner]]);
      k.walk(sg.tag + 'walk_r', [[x0, c0, inner], [x1, c1, inner], [x1, c1, outerW], [x0, c0, outerW]]);
    }
  }

  // ---- supports
  // a pier at x: pile cap (in the water) or footing (on the quay), columns or a wall with cutwaters, cap beam, bearings
  const pier = (x, bearings, halfZ, capX = 0) => {
    const wet = Math.abs(x) < g2 - 0.5, wall = pierStyle === 'wall' || capX > 0;
    const base = wet ? 0 : Math.max(-0.25, bankY - 1), capTop = wet ? (wall ? W - 0.4 : W + 0.5) : bankY + 0.15;
    const beamTop = Math.min(...bearings.map((b) => b.top)) - 0.3, beamH = Math.min(1.2, Math.max(0.6, beamTop - capTop - 0.4)), beamBot = beamTop - beamH;
    k.box([x, base, 0], [capX ? capX + 1.8 : wall ? 4.4 : 3.6, capTop - base, 2 * halfZ + (wall ? 3.6 : 1.2)], 'concrete', { lod: 1, name: 'sub.pile' });
    k.box([x, base, 0], [2.0, beamTop - base, 2 * halfZ], subMat, { lodOnly: 2, name: 'sub.far' });   // far: one slab per pier
    if (beamBot - capTop > 0.05) {
      if (wall) {
        const tx = capX ? capX / 2 - 0.3 : 1.0, Lz = halfZ + 0.2, nose = wet ? 1.6 : 0;
        const pts = nose ? [[x, -Lz - nose], [x + tx, -Lz], [x + tx, Lz], [x, Lz + nose], [x - tx, Lz], [x - tx, -Lz]] : [[x - tx, -Lz], [x + tx, -Lz], [x + tx, Lz], [x - tx, Lz]];
        k.poly(pts, capTop, beamBot - capTop, subMat, { lod: 1, name: 'sub.wall' });
        k.collider([x, (capTop + beamBot) / 2, 0], [2 * tx, beamBot - capTop, 2 * Lz]);
      } else {
        const nC = halfZ > 7 ? 3 : 2, spread = Math.max(0.8, halfZ - 1.4);
        for (let j = 0; j < nC; j++) {
          const z = -spread + (2 * spread * j) / (nC - 1);
          k.cyl([x, capTop, z], 0.75, beamBot - capTop, subMat, { seg: k.lod ? 8 : 12, lod: 1, name: 'sub.col' });
          k.collider([x, (capTop + beamBot) / 2, z], [1.5, beamBot - capTop, 1.5]);
        }
      }
    }
    k.box([x, beamBot, 0], [capX || (wall ? 2.6 : 1.8), beamH, 2 * halfZ + (wall ? 0.6 : 0)], 'concrete', { lod: 1, name: 'sub.cap' });
    if (k.lod === 0) {
      for (const b of bearings) k.box([b.x ?? x, beamTop, b.z], [0.7, b.top - beamTop, 0.7], 'trim', { lod: 0, name: 'sub.bearing' });
      for (const s of [-1, 1]) k.cyl([x + 0.6, capTop, s * (halfZ - 0.2)], 0.07, beamBot - capTop, 'metal_dark', { seg: 6, lod: 0, name: 'sub.pipe' });   // a drain down the pier face, under the cap beam
    }
    return { beamTop, capTop };
  };
  // a viaduct pier: pile cap (water) or footing (land), one oval column or two, a hammerhead / cap beam, bearings under the box
  const vPier = (x, girderBot, halfB, end = false) => {
    const wet = !land, base = wet ? 0 : -0.25, capTop = wet ? W + 0.6 : 0.6, headTop = R3(girderBot - 0.4), headH = Math.min(3, Math.max(1.6, halfB * 0.3)), headBot = R3(headTop - headH);
    const twin = colStyle === 'twin' && halfB > 5, cz = twin ? R3(halfB * 0.55) : 0, czs = twin ? [-cz, cz] : [0], hz = twin ? 1.3 : Math.min(2.4, Math.max(1.4, halfB * 0.4));
    if (headBot - capTop < 0.8) {   // a low deck: a footing, a short wall when there is room, a cap beam under the bearings
      const fTop = R3(Math.max(base + 0.3, Math.min(capTop, headTop - 0.6))), cBot = R3(Math.max(fTop, headTop - 0.8));
      k.box([x, base, 0], [3.2, R3(fTop - base), R3(2 * halfB + 1.2)], 'concrete', { name: 'sub.pile' });
      if (cBot - fTop > 0.05) k.box([x, fTop, 0], [2.0, R3(cBot - fTop), R3(2 * halfB - 0.6)], subMat, { name: 'sub.wall' });
      k.box([x, cBot, 0], [2.4, R3(headTop - cBot), R3(2 * halfB)], 'concrete', { name: 'sub.cap' });
      k.collider([x, (base + headTop) / 2, 0], [2.4, headTop - base, 2 * halfB]);
      if (k.lod === 0) for (const s of [-1, 1]) k.box([x, headTop, s * R3(halfB - 1.2)], [0.8, 0.4, 0.8], 'trim', { lod: 0, name: 'sub.bearing' });
      return;
    }
    k.box([x, base, 0], [end ? 2.8 : 5, capTop - base, R3(2 * (cz + hz) + 2.4)], 'concrete', { lod: 1, name: 'sub.pile' });
    k.box([x, base, 0], [2, R3(girderBot - base), R3(2 * Math.min(halfB, 4))], subMat, { lodOnly: 2, name: 'sub.far' });
    for (const z of czs) {
      const hx = 1.1, c = 0.45, oct = [[x - hx + c, z - hz], [x + hx - c, z - hz], [x + hx, z - hz + c], [x + hx, z + hz - c], [x + hx - c, z + hz], [x - hx + c, z + hz], [x - hx, z + hz - c], [x - hx, z - hz + c]];
      k.poly(oct, capTop, R3(headBot - capTop), subMat, { lod: 1, name: 'sub.col' });
      k.collider([x, (capTop + headBot) / 2, z], [2.2, headBot - capTop, 2 * hz]);
    }
    if (twin) k.box([x, headBot, 0], [2.4, headH, R3(2 * halfB)], 'concrete', { lod: 1, name: 'sub.cap' });
    else k.frustum([x, headBot, 0], [2.2, headH, R3(2 * hz)], [2.4, R3(2 * halfB)], subMat, { lod: 1, name: 'sub.cap' });
    if (k.lod === 0) for (const s of [-1, 1]) k.box([x, headTop, s * R3(halfB - 1.2)], [0.8, 0.4, 0.8], 'trim', { lod: 0, name: 'sub.bearing' });
  };
  // girders under the slab from x0 to x1 (steel plate girders or a concrete box); returns their bearing lines
  const girders = (x0, x1, dg, style, mat, spanL) => {
    const P = path(st(x0, x1));
    if (style === 'box') {
      const bt = B - 2.2, bb = Math.max(1.5, bt - dg * 0.45);
      Object.assign(k.loft(P, [[-bt, -0.33], [bt, -0.33], [bb, -0.33 - dg], [-bb, -0.33 - dg]], 'concrete', { ...vert, name: 'sup.girder' }) || {}, { spanL, dg });
      return { z: [-bb * 0.6, bb * 0.6], halfZ: bb + 0.4, dg };
    }
    const n = Math.max(3, Math.round((2 * (B - 1)) / 3) + 1), gz = Array.from({ length: n }, (_, j) => R3(-(B - 1) + (2 * (B - 1) * j) / (n - 1)));
    gz.forEach((z, j) => {
      const lod = j === 0 || j === n - 1 ? 1 : 0;
      Object.assign(k.loft(P, rect(z - 0.04, z + 0.04, -0.33 - dg + 0.06, -0.33), mat, { ...vert, lod, name: 'sup.girder' }) || {}, { spanL, dg });
      k.loft(P, rect(z - 0.3, z + 0.3, -0.33 - dg, -0.33 - dg + 0.06), mat, { ...vert, lod, name: 'sup.flange' });
    });
    if (k.lod === 0) for (let x = x0 + 4; x < x1 - 2; x += 8) for (let j = 0; j + 1 < n; j++) k.box([x, yTop(x) - 0.33 - dg * 0.8, (gz[j] + gz[j + 1]) / 2], [0.15, dg * 0.6, gz[j + 1] - gz[j] - 0.1], mat, { lod: 0, name: 'sup.diaphragm' });
    return { z: gz, halfZ: B - 0.6, dg };
  };
  const bearingsOf = (x, g) => g.z.map((z) => ({ z, top: R3(yTop(x) - 0.33 - g.dg) }));
  // abutments: the block from the front wall to the model's end, down into the quay ground
  if (!ramp && !unit && !(N && kind === 'lift')) for (const s of [-1, 1]) {
    const X = st(Math.min(s * xa, s * w2), Math.max(s * xa, s * w2), 2);
    k.loft(path(X), (i, q) => rect(-(BF - 0.1), BF - 0.1, bankY - 1 - q[1], -0.33), subMat, { ...vert, lod: 2, name: 'sub.abut' });
  }
  // the structure zone between road and walk on the approach spans of an arch / truss: a low concrete barrier
  const approachBarrier = (x0) => { for (const sx of [-1, 1]) for (const s of [-1, 1]) k.loft(path(st(Math.min(sx * x0, sx * w2), Math.max(sx * x0, sx * w2))), sideRect(s, a, a + 1.2, -0.08, 0.55), 'concrete', { ...vert, name: 'sup.barrier' }); };
  // approach spans from the main structure's end piers (±xs) to the abutments, with a pier when longer than 42 m
  const approaches = () => {
    let g = null;
    const mid = N && kind === 'lift', xE = mid ? w2 : xa + 0.5;   // a named lift sits mid-crossing: its approach spans run to the unit's ends, on end piers
    for (const sx of [-1, 1]) {
      g = girders(Math.min(sx * xq, sx * xE), Math.max(sx * xq, sx * xE), dgA, 'steel', paint, apSpan);
      if (xa - xq > 36) pier(R3((sx * (xq + xa)) / 2), bearingsOf((sx * (xq + xa)) / 2, g), g.halfZ);
      if (mid) pier(R3(sx * (w2 - 1.5)), bearingsOf(sx * (w2 - 1.5), g), g.halfZ);
    }
    return g;
  };

  if (kind === 'girder') {
    const g = girders(-xa - 0.5, xa + 0.5, Dg, girderStyle, paint, Lmax);
    for (const x of piersX) pier(x, bearingsOf(x, g), g.halfZ);
  }

  if (kind === 'arch') {
    const L = 2 * xs, f = L / 5.5, dr = Math.max(1.0, R3(L / 70)), ySp = yTop(xs) + 0.55;
    const nH = Math.max(4, Math.round(L / hs)), HX = Array.from({ length: nH + 1 }, (_, i) => R3(-xs + (i * L) / nH));
    const lean = ribStyle === 'basket' ? Math.min(Math.tan((9 * Math.PI) / 180), (zp - 1.2) / f) : 0;
    const yR = (x) => ySp + f * (1 - (x / xs) ** 2), zR = (x) => zp - (yR(x) - ySp) * lean;
    const XF = Array.from({ length: 9 }, (_, i) => -xs + (i * L) / 8);
    for (const s of [-1, 1]) {
      k.loft(path(st(-xs - 1.75, xs + 1.75)), sideRect(s, a, a + 1.2, -1.5, 0.55), paint, { ...vert, name: 'sup.tie' });
      k.loft(HX.map((x) => [x, yR(x), s * zR(x)]), rect(-0.45, 0.45, 0, dr), paint, { name: 'sup.rib' }).spanL = L;
      k.loft(XF.map((x) => [x, yR(x), s * zR(x)]), rect(-0.45, 0.45, 0, dr), paint, { lodOnly: 2, name: 'sup.rib' });
      for (let i = 1; i < nH; i++) { const x = HX[i]; k.limb([x, yTop(x) + 0.5, s * zp], [x, yR(x), s * zR(x)], 0.045, 'metal_dark', { seg: k.lod ? 3 : 6, caps: false, name: 'hanger' }); }
      for (const sx of [-1, 1]) k.box([sx * xs, yTop(xs) - 1.5, s * zp], [3.5, 2.6, 1.4], paint, { lod: 1, name: 'sup.knuckle' });
    }
    // bracing between the ribs where they are ≥ 6.3 m over the road (portal struts deeper), X diagonals between
    const brace = HX.filter((x, i) => i % 2 === 0 && i > 0 && i < nH && yR(x) - yTop(x) >= 6.3);
    brace.forEach((x, j) => {
      const portal = j === 0 || j === brace.length - 1, y = yR(x) + dr / 2;
      k.loft([[x, y, -zR(x)], [x, y, zR(x)]], portal ? rect(-0.3, 0.3, -0.7, 0.7) : rect(-0.22, 0.22, -0.3, 0.3), paint, { caps: false, name: 'sup.brace' });
      if (j + 1 < brace.length) { const x2 = brace[j + 1], y2 = yR(x2) + dr / 2; k.limb([x, y, -zR(x)], [x2, y2, zR(x2)], 0.1, paint, { seg: k.lod ? 4 : 6, caps: false, name: 'sup.brace' }); k.limb([x, y, zR(x)], [x2, y2, -zR(x2)], 0.1, paint, { seg: k.lod ? 4 : 6, caps: false, name: 'sup.brace' }); }
    });
    if (k.lod === 0) for (let i = 1; i < nH; i++) {   // floor beams between the ties, brackets under the walks
      const x = HX[i], y = yTop(x);
      k.box([x, y - 1.21, 0], [0.35, 0.9, 2 * a], paint, { lod: 0, name: 'sup.floorbeam' });
      for (const s of [-1, 1]) k.box([x, y - 0.91, s * (a + 1.22 + (B - a - 1.22) / 2)], [0.3, 0.6, B - a - 1.22], paint, { lod: 0, name: 'sup.bracket' });
    }
    const ap = approaches();
    for (const sx of [-1, 1]) pier(sx * xs, [...ap.z.map((z) => ({ z, top: R3(yTop(xs) - 0.33 - dgA) })), { z: -zp, top: R3(yTop(xs) - 1.5) }, { z: zp, top: R3(yTop(xs) - 1.5) }].filter((b, i, l) => l.findIndex((c) => Math.abs(c.z - b.z) < 0.8) === i), Math.max(zp + 0.9, B - 0.6));
    approachBarrier(xs + 1.75);
  }

  // a through truss over supX (spans Ls), raised by dy (a lift span): chords, verticals, diagonals, gussets, bracing, floor beams
  const drawTruss = (supX, Ls, dMid0, dEnd0, n, tm, dy = 0) => {
    const yT = (x) => yTop(x) + dy, pathD = (X) => X.map((x) => [x, yT(x), 0]);
    let dMid = dMid0, dEnd = dEnd0;
    const pony = dEnd < 7.6;
    if (pony) { dMid = Math.min(4.2, Math.max(3.0, Ls / 10)); dEnd = dMid; }      // half-through: nothing overhead
    const nSp = supX.length - 1, x0s = supX[0], x1s = supX[nSp];
    for (const s of [-1, 1]) k.loft(pathD(st(x0s - 0.6, x1s + 0.6)), sideRect(s, a, a + 1.2, -1.3, 0.55), tm, { ...vert, name: 'sup.chord' });
    for (let sp = 0; sp < nSp; sp++) {
      const x0 = supX[sp], N = Array.from({ length: n + 1 }, (_, j) => R3(x0 + (j * Ls) / n));
      const dep = (j) => dEnd + (dMid - dEnd) * Math.sin((Math.PI * j) / n), yb = (x) => yT(x) + 0.55, yt = (j) => yT(N[j]) + dep(j);
      for (const s of [-1, 1]) {
        const z = s * zp;
        k.loft(N.slice(1, n).map((x, j) => [x, yt(j + 1), z]), rect(-0.42, 0.42, -0.75, 0), tm, { ...vert, name: 'sup.chord_top' }).spanL = Ls;
        k.loft([[N[0], yb(N[0]), z], [N[1], yt(1), z], [N[n / 2], yt(n / 2), z], [N[n - 1], yt(n - 1), z], [N[n], yb(N[n]), z]], [[-0.35, -0.5], [0.35, -0.5], [0, 0]], tm, { lodOnly: 2, name: 'sup.chord_top' });
        for (const [j0, j1] of [[0, 1], [n, n - 1]]) k.loft([[N[j0], yb(N[j0]) - 0.2, z], [N[j1], yt(j1) - 0.375, z]], rect(-0.42, 0.42, -0.375, 0.375), tm, { name: 'sup.post' });
        for (let j = 1; j < n; j++) k.loft([[N[j], yb(N[j]), z], [N[j], yt(j) - 0.75, z]], rect(-0.3, 0.3, -0.2, 0.2), tm, { side: [0, 0, 1], caps: false, name: 'sup.vert' });
        for (let j = 1; j < n - 1; j++) {
          const [jt, jb] = j < n / 2 ? [j, j + 1] : [j + 1, j];
          k.loft([[N[jt], yt(jt) - 0.375, z], [N[jb], yb(N[jb]) - 0.3, z]], rect(-0.25, 0.25, -0.15, 0.15), tm, { caps: false, name: 'sup.diag' });
        }
        if (k.lod === 0) for (let j = sp ? 1 : 0; j <= n; j++) {   // gusset plates on the outer faces (a shared pier node once)
          k.box([N[j], yT(N[j]) - 0.8, s * (zp + 0.625)], [1.4, 1.6, 0.05], tm, { lod: 0, name: 'sup.gusset' });
          if (j > 0 && j < n) k.box([N[j], yt(j) - 1.2, s * (zp + 0.445)], [1.2, 1.3, 0.05], tm, { lod: 0, name: 'sup.gusset' });
        }
      }
      if (!pony) {
        for (let j = 1; j < n; j++) k.loft([[N[j], yt(j) - 0.4, -zp], [N[j], yt(j) - 0.4, zp]], rect(-0.2, 0.2, -0.2, 0.2), tm, { caps: false, name: 'sup.brace' });
        for (let j = 1; j < n - 1; j++) { k.limb([N[j], yt(j) - 0.4, -zp], [N[j + 1], yt(j + 1) - 0.4, zp], 0.08, tm, { seg: k.lod ? 4 : 6, caps: false, name: 'sup.brace' }); k.limb([N[j], yt(j) - 0.4, zp], [N[j + 1], yt(j + 1) - 0.4, -zp], 0.08, tm, { seg: k.lod ? 4 : 6, caps: false, name: 'sup.brace' }); }
        for (const [j0, j1] of [[0, 1], [n, n - 1]]) {   // portal: a deep beam between the end posts, 6.2 m over the road
          const P0 = [N[j0], yb(N[j0]) - 0.2], P1 = [N[j1], yt(j1) - 0.375], t = (yT(N[j0]) + 6.8 - P0[1]) / (P1[1] - P0[1]), xp = P0[0] + (P1[0] - P0[0]) * t;
          k.loft([[xp, yT(N[j0]) + 6.2, -zp], [xp, yT(N[j0]) + 6.2, zp]], rect(-0.25, 0.25, 0, 1.2), tm, { caps: false, name: 'sup.brace' });
        }
      }
      if (k.lod === 0) for (let j = 1; j < n; j++) {
        const x = N[j], y = yT(x);
        k.box([x, y - 1.21, 0], [0.35, 0.9, 2 * a], tm, { lod: 0, name: 'sup.floorbeam' });
        for (const s of [-1, 1]) k.box([x, y - 0.91, s * (a + 1.22 + (B - a - 1.22) / 2)], [0.3, 0.6, B - a - 1.22], tm, { lod: 0, name: 'sup.bracket' });
      }
    }
  };
  if (kind === 'truss') {
    const Lm = 2 * xs, nSp = Math.max(1, Math.ceil(Lm / 120)), Ls = Lm / nSp;
    let dMid = trussStyle === 'camel' ? Ls / 7 : Ls / 8, dEnd = trussStyle === 'camel' ? Ls / 9 : dMid;
    const pony = dEnd < 7.6;
    if (pony) { dMid = Math.min(4.2, Math.max(3.0, Ls / 10)); dEnd = dMid; }      // half-through: nothing overhead
    const n = 2 * Math.max(3, Math.round(Ls / (2 * Math.min(15, Math.max(5, dMid)))));
    const tm = ['THW', 'SLT'].includes(city) && pony && Ls <= 45 ? 'wood' : paint;
    const supX = Array.from({ length: nSp + 1 }, (_, i) => R3(-xs + i * Ls));
    drawTruss(supX, Ls, dMid, dEnd, n, tm);
    const ap = approaches();
    supX.forEach((x, i) => {
      const end = i === 0 || i === supX.length - 1;
      const b = [{ z: -zp, top: R3(yTop(x) - 1.3) }, { z: zp, top: R3(yTop(x) - 1.3) }, ...(end ? ap.z.map((z) => ({ z, top: R3(yTop(x) - 0.33 - dgA) })) : [])];
      pier(x, b.filter((q, j, l) => l.findIndex((c) => Math.abs(c.z - q.z) < 0.8) === j), end ? Math.max(zp + 0.9, B - 0.6) : zp + 0.9);
    });
    approachBarrier(xs + 0.6);
  }


  if (kind === 'lift') {   // a vertical-lift truss span between two steel towers with machinery on top (docs/bridges.md §3)
    const dy = raised ? LIFT : 0, dS = Math.round((Ls / 8) * 10) / 10, nP = 2 * Math.max(3, Math.round(Ls / (2 * Math.min(15, dS))));
    drawTruss([-xs, xs], Ls, dS, dS, nP, paint, dy);
    const ap = approaches(), yD = yTop(0), yTw = R3(yD + 52), zc = ZE + 1.8;
    approachBarrier(xs + 0.6);
    for (const sx of [-1, 1]) {
      const xc = sx * (xs + 2.4);
      const { beamTop } = pier(xc, [{ x: sx * xs, z: -zp, top: R3(yD - 1.3) }, { x: sx * xs, z: zp, top: R3(yD - 1.3) }, ...ap.z.map((z) => ({ x: sx * (xq + 0.5), z, top: R3(yD - 0.33 - dgA) }))], ZE + 3, 6);
      k.box([sx * (xs + 2.5), beamTop, 0], [3.6, R3(yD - 0.33 - beamTop), 2 * BF - 0.2], 'concrete', { lod: 1, name: 'sup.diaphragm' });   // under the slab between span end and approach girders
      for (const s of [-1, 1]) {
        const z0 = s * zc, legX = [sx * (xs + 0.3), sx * (xs + 4.5)], legZ = [z0 - 0.9, z0 + 0.9];
        for (const lx of legX) for (const lz of legZ) k.box([lx, beamTop, lz], [0.8, R3(yTw - beamTop), 0.8], paint, { lod: 1, name: 'tower.leg' });
        k.box([sx * (xs + 2.4), beamTop, z0], [5.0, R3(yTw - beamTop), 2.6], paint, { lodOnly: 2, name: 'tower.far' });
        k.collider([sx * (xs + 2.4), R3((beamTop + yTw) / 2), z0], [5.0, R3(yTw - beamTop), 2.6]);
        for (let y = beamTop + 8, ti = 0; y < yTw - 3; y += 8, ti++) {   // ties around each column every 8 m (mid LOD: every 16 m), X bracing on the outer face
          for (const lz of legZ) k.box([sx * (xs + 2.4), R3(y), lz], [3.4, 0.4, 0.4], paint, { lod: ti % 2 ? 0 : 1, name: 'tower.tie' });
          for (const lx of legX) k.box([lx, R3(y + 0.02), z0], [0.4, 0.4, 1.0], paint, { lod: ti % 2 ? 0 : 1, name: 'tower.tie' });
          if (k.lod === 0 && y + 8 < yTw - 3) { const zo = z0 + s * 0.9; k.limb([legX[0], y + 0.4, zo], [legX[1], y + 8, zo], 0.08, paint, { seg: 4, caps: false, lod: 0, name: 'tower.brace' }); k.limb([legX[1], y + 0.4, zo], [legX[0], y + 8, zo], 0.08, paint, { seg: 4, caps: false, lod: 0, name: 'tower.brace' }); }
        }
        // counterweight inside the column (down: high; raised: low), sheave on top, ropes to the span end's lifting bracket
        const yS = yTw + 2.0 + 2.3, xIn = sx * (xs - 0.6), xOut = sx * (xs + 3.4), ycw = R3(yTw - 10 - dy);
        k.box([xOut, ycw, z0], [2.0, 6, 0.9], 'concrete', { lod: 1, name: 'tower.counterweight' });
        k.torus([sx * (xs + 1.4), yS, z0], 2.0, 0.22, 'metal_dark', { axis: 'z', seg: k.lod ? 8 : 14, tubeSeg: k.lod ? 4 : 6, lod: 1, name: 'tower.sheave' });
        k.box([sx * (xs + 1.4), yTw + 2.0, z0], [0.5, 2.3, 0.6], 'metal_dark', { lod: 1, name: 'tower.sheave' });
        const yBr = R3(yD + dy + 0.6);
        k.box([xIn, R3(yD + dy - 0.4), s * (BF + 1.2)], [0.8, 1.0, 2.4], paint, { lod: 1, name: 'sup.bracket' });
        k.limb([xIn, yBr, z0], [xIn, yS, z0], 0.06, 'metal_dark', { seg: 4, caps: false, lod: 1, name: 'tower.rope' });
        k.limb([xOut, ycw + 6, z0], [xOut, yS, z0], 0.06, 'metal_dark', { seg: 4, caps: false, lod: 1, name: 'tower.rope' });
        // booms on the approach: across the lanes when the span is up, upright when it is down
        const xb = sx * (xq + 2);
        k.box([xb, yD + 0.55, s * (a + 0.6)], [0.3, 1.0, 0.3], 'metal_dark', { lod: 1, name: 'boom' });
        if (raised) k.box([xb, yD + 1.35, s * (a + 0.6 - (a - 0.4) / 2 - 0.15)], [0.14, 0.14, a - 0.4], 'trim', { lod: 1, name: 'boom' });
        else k.box([xb, yD + 1.55, s * (a + 0.6)], [0.14, a - 0.4, 0.14], 'trim', { lod: 1, name: 'boom' });
      }
      k.box([sx * (xs + 2.4), yTw, 0], [6.2, 2.0, R3(2 * (zc + 1.6))], paint, { lod: 2, name: 'tower.top' });   // machinery deck over the road
      k.box([sx * (xs + 2.4), yTw + 2.0, 0], [5.0, 4.0, R3(2 * (zc - 1.8))], 'metal', { lod: 1, name: 'tower.house' });
      k.gable([sx * (xs + 2.4), yTw + 6.0, 0], [5.4, 1.4, R3(2 * (zc - 1.6))], 'metal_dark', { ridge: 'z', lod: 1, name: 'tower.house' });
      k.anchor(sx < 0 ? 'tower_base' : 'tower_base_2', [R3(sx * (xs + 2.4)), R3(yD + 0.13), R3(walkMid)], 90);
    }
  }

  if (kind === 'cable') {   // a deck unit of a cable-stayed bridge: steel box with fairings, the stay anchor strips, aux / end piers
    const Xs = st(-w2, w2), M = M0, S = SIDE.cable * M;
    k.loft(path(Xs), [[-ZE, -0.33], [ZE, -0.33], [ZE + 0.5, -1.0], [ZE - 2.8, -3.33], [-(ZE - 2.8), -3.33], [-(ZE + 0.5), -1.0]], 'metal', { ...vert, name: 'sup.girder' });
    for (const s of [-1, 1]) k.loft(path(Xs), sideRect(s, BF, ZE, -0.33, 0.25), 'concrete', { ...vert, name: 'sup.edge' });
    if (k.lod === 0) for (const q of stayPoints(M)) { const x = R3(q.g - at); if (x >= -w2 - 1e-6 && x < w2 - 1e-6) for (const s of [-1, 1]) k.box([x, R3(yTop(x) + 0.25), s * ZA], [0.8, 0.55, 0.7], 'metal_dark', { lod: 0, name: 'sup.anchor' }); }
    for (const g of [-(M / 2 + S), -(M / 2 + S / 2), M / 2 + S / 2, M / 2 + S]) { const x = R3(g - at); if (Math.abs(x) <= w2 - 3) vPier(x, R3(yTop(x) - 3.33), ZE - 2.8 + 0.6); }
  }

  if (kind === 'suspension') {   // a deck unit of a suspension bridge: a stiffening truss in each cable plane, floor beams, end piers
    const Xs = st(-w2, w2), M = M0, S = SIDE.suspension * M, Pn = 9, bot = -(0.33 + Dt);
    for (const s of [-1, 1]) {
      k.loft(path(Xs), sideRect(s, BF, ZA - 0.45, -0.33, -0.08), 'concrete', { ...vert, name: 'sup.slab' });
      k.loft(path(Xs), sideRect(s, ZA - 0.45, ZA + 0.45, -0.9, 0.6), paint, { ...vert, name: 'sup.chord' });
      k.loft(path(Xs), sideRect(s, ZA - 0.45, ZA + 0.45, bot, bot + 0.9), paint, { ...vert, name: 'sup.chord' });
    }
    const nodes = []; for (let g = Math.ceil((at - w2 + 0.5) / Pn) * Pn; g <= at + w2 - 0.5; g += Pn) nodes.push(R3(g - at));
    nodes.forEach((x, i) => {
      const y = yTop(x);
      for (const s of [-1, 1]) {
        k.loft([[x, y + bot + 0.9, s * ZA], [x, y - 0.9, s * ZA]], rect(-0.25, 0.25, -0.3, 0.3), paint, { side: [1, 0, 0], caps: false, name: 'sup.vert' });
        if (i + 1 < nodes.length) { const x2 = nodes[i + 1], up = Math.round(at + x) % 18 === 0; k.limb([x, (up ? y - 0.9 : y + bot + 0.9), s * ZA], [x2, (up ? yTop(x2) + bot + 0.9 : yTop(x2) - 0.9), s * ZA], 0.16, paint, { seg: 4, caps: false, name: 'sup.diag' }); }
      }
      if (k.lod === 0) k.box([x, R3(y - 0.33 - 1.2), 0], [0.4, 0.87, R3(2 * (ZA - 0.45))], paint, { lod: 0, name: 'sup.floorbeam' });
    });
    if (k.lod === 0) for (const g of hangerPoints(M)) { const x = R3(g - at); if (Math.abs(x) <= w2 - 1) for (const s of [-1, 1]) k.box([x, R3(yTop(x) + 0.6), s * ZA], [1.4, 0.4, 0.9], 'metal_dark', { lod: 0, name: 'sup.clamp' }); }
    for (const g of [-(M / 2 + S), M / 2 + S]) { const x = R3(g - at); if (Math.abs(x) <= w2 - 3) vPier(x, R3(yTop(x) + bot), ZA + 1.2); }
  }

  if (kind === 'viaduct') {   // a viaduct unit: a box girder on single (or twin) columns, twin piers at both unit ends (the joints)
    const haunch = N && N.kind === 'viaduct' && piece !== 'approach' ? Math.max(0, Math.min(M0, wEff - 60)) : 0, hm = haunch / 2, xe = w2 - 1.5;
    let px = [-xe, xe];
    if (haunch) { px.push(-hm, hm); for (const sx of [-1, 1]) { const n = Math.max(1, Math.round((xe - hm) / vSpan)); for (let i = 1; i < n; i++) px.push(R3(sx * (hm + ((xe - hm) * i) / n))); } }
    else { const n = Math.max(1, Math.round((2 * xe) / vSpan)); for (let i = 1; i < n; i++) px.push(R3(-xe + (2 * xe * i) / n)); }
    px = [...new Set(px)].sort((u, v) => u - v);
    const dP = Math.max(dgV, Math.round((haunch / 17) * 10) / 10), dM = Math.max(dgV, Math.round((haunch / 36) * 10) / 10);
    const dAt = (x) => { const u = Math.abs(x); if (!haunch || u > hm + 12) return dgV; if (u <= hm) return dM + (dP - dM) * (u / hm) ** 2; return dP + ((dgV - dP) * (u - hm)) / 12; };
    const bt = BF - 3, bb = Math.max(1.5, bt - 0.3 * dgV);
    let X = st(-w2, w2);
    if (haunch) { const extra = []; for (let x = -hm - 12; x <= hm + 12; x += k.lod ? 12 : 6) extra.push(R3(x)); X = [...new Set([...X, ...extra])].sort((u, v) => u - v); }
    Object.assign(k.loft(path(X), (i, q) => [[-bt, -0.33], [bt, -0.33], [bb, -0.33 - dAt(q[0])], [-bb, -0.33 - dAt(q[0])]], 'concrete', { ...vert, name: 'sup.girder' }) || {}, { spanL: haunch || vSpan, dg: haunch ? dP : dgV });
    for (const x of px) vPier(x, R3(yTop(x) - 0.33 - dAt(x)), bb + 0.6, Math.abs(x) >= xe - 0.01);
    if (k.lod === 0) for (const sx of [-1, 1]) k.box([sx * (w2 - 0.15), yTop(sx * w2), 0], [0.12, 0.03, 2 * a], 'trim', { lod: 0, name: 'sup.joint' });
    k.anchor('under', [R3((px[0] + px[1]) / 2), land ? 0 : W, R3(bb + 4)], 0);
  }

  if (kind === 'causeway') {   // the embankment carries the road; a rail track on its bench, flood posts, a culvert every ~400 m
    if (railBench) {
      const zr = -(B + 0.6 + 3), Xs = st(-w2, w2);
      k.loft(path(Xs), [[zr - 2.4, -0.08], [zr + 2.4, -0.08], [zr + 1.6, 0.35], [zr - 1.6, 0.35]], 'soil', { ...vert, name: 'rail.ballast' });
      for (const dz of [-0.75, 0.75]) k.loft(path(Xs), rect(zr + dz - 0.04, zr + dz + 0.04, 0.5, 0.66), 'metal', { ...vert, name: 'rail.track' });
      if (k.lod === 0) for (let x = -w2 + 0.4; x <= w2 - 0.3; x += 0.65) k.box([R3(x), R3(yTop(x) + 0.35), zr], [0.25, 0.15, 2.6], 'wood', { lod: 0, skip: ['-y'], name: 'rail.sleeper' });
      else k.loft(path(Xs), rect(zr - 1.3, zr + 1.3, 0.35, 0.5), 'wood', { ...vert, lodOnly: 1, name: 'rail.sleeper' });
      const Xw = st(-w2, w2, 0);
      for (let i = 0; i + 1 < Xw.length; i++) { const x0 = Xw[i], x1 = Xw[i + 1]; k.walk('track', [[x0, yTop(x0) + 0.35, zr - 1.6], [x1, yTop(x1) + 0.35, zr - 1.6], [x1, yTop(x1) + 0.35, zr + 1.6], [x0, yTop(x0) + 0.35, zr + 1.6]]); }
    }
    if (k.lod === 0) for (let g = Math.ceil((at - w2 + 5) / 100) * 100; g <= at + w2 - 5; g += 100) {   // flood-depth posts: white with red bands
      const x = R3(g - at), y = yTop(x) - 0.08;
      k.box([x, R3(y - 1.5), zR - 0.12], [0.14, 4.2, 0.14], 'cable', { lod: 0, name: 'flood.post' });
      for (let b = 0; b < 3; b++) k.box([x, R3(y - 1.0 + b * 1.0), zR - 0.12], [0.18, 0.25, 0.18], 'accent', { lod: 0, name: 'flood.band' });
    }
    for (let g = Math.ceil((at - w2 + 20) / 400) * 400; g <= at + w2 - 20; g += 400) {   // culvert ends on both slopes
      const x = R3(g - at), yc = Math.max(1.0, W - 0.2), H = yTop(x) - 0.08, sl = slope(H);
      for (const [s, z0] of [[1, zR], [-1, zL]]) {
        const zf = s * (z0 + sl * (H - yc));
        k.limb([x, yc, R3(zf - s * 1.2)], [x, yc, R3(zf + s * 0.4)], 1.0, 'concrete', { seg: 10, lod: 1, name: 'sub.culvert' });
        k.limb([x, yc, R3(zf - s * 0.4)], [x, yc, R3(zf + s * 0.45)], 0.8, 'glass_dark', { seg: 10, lod: 1, name: 'sub.culvert' });
      }
    }
  }

  // ---- quay stairs: U-shaped, beside the deck on the land side of the quay wall (docs/bridges.md §2)
  const openings = [], stairsAt = ramp || unit || N ? [] : ({ 0: [], 1: [[1, 1]], 2: [[1, 1], [-1, -1]], 4: [[1, 1], [1, -1], [-1, 1], [-1, -1]] }[p.stairs] || []);
  stairsAt.forEach(([sx, sz], idx) => {
    const x1c = sx * (xa - 1.6), x2c = sx * (xa - 3.8);
    if (Math.abs(x2c) - 1.0 < g2 + 0.3) return;
    const yT = yTop(x1c) + 0.13, rise = yT - bankY;
    if (rise < 1.2) return;
    const tag = idx ? `_${idx + 1}` : '';
    const n = Math.round(rise / 0.17), rr = rise / n, single = n <= 12;
    const n1 = single ? n : Math.ceil(n / 2), n2 = n - n1;
    if (BF + 1.5 + n1 * 0.3 + (Math.ceil(n1 / 12) - 1) * 1.6 + 1.6 > 29.4) return;   // a deck too high for a stair inside the lot
    openings.push({ s: sz, x0: x1c - 1, x1: x1c + 1 });
    const flightsOf = (m) => { const f = Math.ceil(m / 12), out = []; let left = m; for (let i = 0; i < f; i++) { const q = Math.round(left / (f - i)); out.push(q); left -= q; } return out; };
    const zE = sz * BF, landTop = zE + sz * 1.5;
    // top landing: follows the deck along X, flat across
    const LX = [x1c - 1, x1c + 1].sort((u, v) => u - v);
    k.loft(LX.map((x) => [x, yTop(x) + 0.13, 0]), (i, q) => rect(Math.min(zE, landTop), Math.max(zE, landTop), bankY - q[1], 0), 'sidewalk', { ...vert, lod: 1, name: 'stair' });
    k.walk('stair' + tag + '_top', [[LX[0], yTop(LX[0]) + 0.13, zE], [LX[1], yTop(LX[1]) + 0.13, zE], [LX[1], yT, landTop], [LX[0], yT, landTop]]);   // deck heights at the deck, level where the flight starts
    const rails = { l1o: [], l1i: [], l2i: [], l2o: [] };
    const xEdge = (xc, side) => xc + side * sx * 0.9;   // side +1 = toward the abutment
    rails.l1o.push([xEdge(x1c, 1), yTop(xEdge(x1c, 1)) + 0.13, zE], [xEdge(x1c, 1), yT, landTop]);
    rails.l1i.push([xEdge(x1c, -1), yTop(xEdge(x1c, -1)) + 0.13, zE], [xEdge(x1c, -1), yT, landTop]);
    // a lane of flights from (z, y) going dir (±z), ending on a landing (or the ground)
    let zc = landTop, yc = yT, fi = 0;
    const lane = (xc, dir, ms, last, railKeys) => {
      ms.forEach((m, j) => {
        const zEnd = zc + dir * sz * (m - 1) * 0.3;
        for (let t = 1; t < m; t++) {
          const za = zc + dir * sz * (t - 1) * 0.3, zb = za + dir * sz * 0.3;
          k.box([xc, bankY, (za + zb) / 2], [2.0, yc - t * rr - bankY, 0.3], 'sidewalk', { lod: 0, skip: ['-y'], name: 'stair' });
        }
        if (m > 1) k.loft([[xc, yc, zc], [xc, yc - (m - 1) * rr, zEnd]], (i, q) => rect(-1, 1, bankY - q[1], 0), 'sidewalk', { ...vert, lodOnly: 1, name: 'stair' });
        const yNext = yc - m * rr;
        k.walk(`stair${tag}_f${++fi}`, [[xc - 1, yc, zc], [xc + 1, yc, zc], [xc + 1, yNext, zEnd + dir * sz * 0.3], [xc - 1, yNext, zEnd + dir * sz * 0.3]], { stair: m });
        for (const [key, side] of railKeys) rails[key].push([xEdge(xc, side), yNext, zEnd + dir * sz * 0.3]);
        zc = zEnd; yc = yNext;
        if (j < ms.length - 1 || !last) {   // a landing (1.5 m between flights; the turning landing is drawn by the caller)
          const depthL = j < ms.length - 1 ? 1.5 : 0;
          if (depthL) {
            k.box([xc, bankY, zc + (dir * sz * depthL) / 2], [2.0, yc - bankY, depthL], 'sidewalk', { lod: 1, skip: ['-y'], name: 'stair' });
            k.walk(`stair${tag}_l${fi}`, [[xc - 1, yc, zc], [xc + 1, yc, zc], [xc + 1, yc, zc + dir * sz * depthL], [xc - 1, yc, zc + dir * sz * depthL]]);
            zc += dir * sz * depthL;
            for (const [key, side] of railKeys) rails[key].push([xEdge(xc, side), yc, zc]);
          }
        }
      });
    };
    lane(x1c, 1, flightsOf(n1), single, [['l1o', 1], ['l1i', -1]]);
    let foot = [x1c, bankY, zc + sz * 0.6];
    if (!single) {   // the turning landing across both lanes, then lane 2 back toward the deck
      const xm = (x1c + x2c) / 2, zT = zc + sz * 1.0;
      k.box([xm, bankY, zT], [4.2, yc - bankY, 2.0], 'sidewalk', { lod: 1, skip: ['-y'], name: 'stair' });
      k.walk(`stair${tag}_turn`, [[xm - 2.1, yc, zc], [xm + 2.1, yc, zc], [xm + 2.1, yc, zc + sz * 2], [xm - 2.1, yc, zc + sz * 2]]);
      rails.l1o.push([xEdge(x1c, 1), yc, zc + sz * 1.9]);
      const turnRail = [[xEdge(x1c, 1), yc, zc + sz * 1.9], [xEdge(x2c, -1), yc, zc + sz * 1.9]];
      k.railing(turnRail, { h: 1.12, style: 'posts', post: 1.5, name: 'rail' });
      rails.l2o.push([xEdge(x2c, -1), yc, zc + sz * 1.9], [xEdge(x2c, -1), yc, zc]);
      rails.l2i.push([xEdge(x2c, 1), yc, zc]);
      lane(x2c, -1, flightsOf(n2), true, [['l2o', -1], ['l2i', 1]]);
      foot = [x2c, bankY, zc - sz * 0.6];
    }
    for (const key of Object.keys(rails)) {
      const pts = rails[key].filter((q, i, l) => !i || Math.hypot(q[0] - l[i - 1][0], q[2] - l[i - 1][2]) > 0.05);
      if (pts.length >= 2) k.railing(pts, { h: 1.12, style: 'posts', post: 1.5, name: 'rail' });
    }
    k.anchor('stair_top' + tag, [x1c, yT, (zE + landTop) / 2], sz > 0 ? 0 : 180);
    k.anchor('stair_foot' + tag, foot, sz > 0 ? 180 : 0);
  });

  // ---- railings along both deck edges (open where a stair leaves), lamps
  const railU = fill ? B + 0.175 : B + 0.125;
  for (const sg of segs) for (const s of [-1, 1]) {
    const gaps = openings.filter((o) => o.s === s).map((o) => [Math.min(o.x0, o.x1), Math.max(o.x0, o.x1)]).sort((u, v) => u[0] - v[0]);
    let x = sg.x0; const runs = [];
    for (const [g0, g1] of gaps) { if (g1 < sg.x0 || g0 > sg.x1) continue; if (g0 - x > 0.5) runs.push([x, g0]); x = g1; }
    if (sg.x1 - x > 0.5) runs.push([x, sg.x1]);
    for (const [r0, r1] of runs) k.railing(st(r0, r1).map((xx) => [xx, yTop(xx) + sg.dy + 0.13, s * railU]), { style: rail, mat: railMat, panel: rail === 'parapet' ? subMat : 'metal_dark', name: 'rail' });
  }
  const armLen = through ? 1.3 : Math.max(1.2, B - 0.35 - a + 0.6);
  let li = 0;
  const lampGap = kind === 'causeway' ? 50 : unit || kind === 'lift' ? 30 : wEff > 250 ? 25 : 15, lamp0 = unit ? Math.ceil((at - w2 + 4) / lampGap) * lampGap - at : -w2 + 8;
  for (let x = R3(lamp0); x <= w2 - (unit ? 4 : 6); x = R3(x + lampGap), li++) {
    const s = (unit ? Math.round((at + x) / lampGap) : li) % 2 ? -1 : 1;
    if (openings.some((o) => o.s === s && x > Math.min(o.x0, o.x1) - 2 && x < Math.max(o.x0, o.x1) + 2)) continue;
    if (raised && Math.abs(Math.abs(x) - xs - 0.55) < 1.5) continue;
    const y = yTop(x) + dyAt(x) + 0.13, z = s * (B - 0.35);
    if (lampStyle === 'post') {
      k.cyl([x, y, z], 0.1, 4.2, 'metal_dark', { rTop: 0.06, seg: k.lod ? 5 : 8, lod: 1, name: 'lamp.pole' });
      k.cyl([x, y + 4.2, z], 0.16, 0.12, 'metal_dark', { seg: 8, lod: 0, name: 'lamp.pole' });
      k.ball([x, y + 4.52, z], 0.24, 'lamp_glow', { name: 'lamp.head' });
      k.cyl([x, y + 4.7, z], 0.2, 0.18, 'metal_dark', { rTop: 0.04, seg: 8, lod: 0, name: 'lamp.head' });
      k.collider([x, y + 2.3, z], [0.4, 4.6, 0.4], 0, 'lamp');
    } else {
      const zEnd = z - s * armLen;
      k.cyl([x, y, z], 0.11, 8.6, 'metal_dark', { rTop: 0.07, seg: k.lod ? 5 : 8, lod: 1, name: 'lamp.pole' });
      k.limb([x, y + 8.5, z], [x, y + 8.75, zEnd], 0.05, 'metal_dark', { seg: k.lod ? 4 : 6, name: 'lamp.arm' });
      k.box([x, y + 8.5, zEnd], [0.7, 0.22, 0.32], 'metal_dark', { lod: 1, name: 'lamp.head' });
      k.box([x, y + 8.46, zEnd], [0.56, 0.04, 0.24], 'lamp_glow', { lod: 0, name: 'lamp.head' });
      k.collider([x, y + 4.3, z], [0.4, 8.6, 0.4], 0, 'lamp');
    }
  }

  // ---- named points
  k.anchor('end_a', [-w2 + 1, ySide(-w2 + 1), walkMid], 90);
  k.anchor('end_b', [w2 - 1, ySide(w2 - 1), -walkMid], 270);
  k.anchor('mid_l', [0, R3(ySide(0) + dyAt(0)), -walkMid], 90);
  k.anchor('mid_r', [0, R3(ySide(0) + dyAt(0)), walkMid], 270);
  if (!ramp && !unit) {
    k.anchor('under', [R3(g2 + (xa - g2) / 2), bankY, 0], 270);
    k.anchor('view_side', [R3(g2 + 25), bankY + 1.6, R3(BF + 45)], R3((Math.atan2(-(g2 + 25), -(BF + 45)) * 180) / Math.PI));
    k.point('gap_a', [-g2, W, 0], [0, 1, 0], { clear: R3(T - D - W) });
    k.point('gap_b', [g2, W, 0], [0, 1, 0]);
  }
}
