// A widened section on one straight approach. Metres relative to the
// junction survive clipping of the parent road and do not change its route ID.
// Negative/positive refer to offsetPoint's signed normal, independent of travel direction.
export function walkProfile(walk, sign) {
  return typeof walk === 'number' ? null : walk?.[sign < 0 ? 'negative' : 'positive'];
}

function walkWidth(walk, sign) {
  if (typeof walk === 'number') return walk;
  const band = walkProfile(walk, sign);
  if (!band || ![band.front, band.clear, band.furniture].every((v) => Number.isFinite(v) && v > 0)) return NaN;
  return band.front + band.clear + band.furniture;
}

export function makeSection(road, origin, { lanes, carriageway, walk, median = 0, plateau, ends, opening = 0 }) {
  if (
    road.cls !== 'arterial' ||
    ![4, 6].includes(lanes) ||
    origin.length !== 2 ||
    ends.length !== 2 ||
    plateau.length !== 2 ||
    !(carriageway > 0 && median >= 0) ||
    ![carriageway, median, opening, ...origin, ...plateau, ...ends].every(Number.isFinite) ||
    [0, 1].some((i) => !(ends[i] > plateau[i] && plateau[i] > opening + 2)) ||
    (median && opening <= 0) ||
    carriageway < road.w - 2 * road.walk ||
    [-1, 1].some((sign) => {
      const width = walkWidth(walk, sign);
      return !Number.isFinite(width) || width < road.walk || width <= 0;
    })
  )
    throw new RangeError('Invalid street section for ' + road.id);
  for (let i = 1; i < road.line.length; i++) {
    const [x, z] = road.line[i - 1],
      dx = road.line[i][0] - x,
      dz = road.line[i][1] - z;
    const len = Math.hypot(dx, dz);
    if (!len) continue;
    const axis = [dx / len, dz / len],
      delta = [origin[0] - x, origin[1] - z];
    const along = delta[0] * axis[0] + delta[1] * axis[1];
    if (Math.abs(delta[0] * axis[1] - delta[1] * axis[0]) > 0.01 || along < ends[0] || len - along < ends[1]) continue;
    return { origin, axis, lanes, carriageway, walk, median, plateau, ends, opening };
  }
  throw new RangeError('Section must fit a straight road segment: ' + road.id);
}

export function station(q, [x, z]) {
  return (x - q.origin[0]) * q.axis[0] + (z - q.origin[1]) * q.axis[1];
}

export function offsetPoint(q, s, u) {
  const [a, b] = q.axis;
  return [q.origin[0] + a * s - b * u, q.origin[1] + b * s + a * u];
}

export function widthAt(r, s, sign = 1) {
  const base = r.w / 2 - r.walk,
    q = r.section;
  const i = s < 0 ? 0 : 1;
  const f = Math.max(0, Math.min(1, (q.ends[i] - Math.abs(s)) / (q.ends[i] - q.plateau[i])));
  const at = (side) => r.walk + f * (walkWidth(q.walk, side) - r.walk);
  const walk = at(sign),
    opposite = at(-sign);
  const half = base + f * ((q.carriageway + q.median) / 2 - base);
  return {
    half,
    walk,
    edge: half + walk,
    maxEdge: half + Math.max(walk, opposite),
    row: 2 * half + walk + opposite,
    f,
  };
}

// Centre of the clipped road segment in arc-length coordinates.
export function sectionCentre(r, lengths) {
  const q = r.section;
  for (let i = 1; i < r.line.length; i++) {
    const a = station(q, r.line[i - 1]),
      b = station(q, r.line[i]);
    if (a <= -q.ends[0] && b >= q.ends[1]) return lengths[i - 1] - a;
  }
  throw new Error('Section outside layout: ' + r.id);
}

export function sectionRibbon(r, a, b, h, isRoad) {
  const q = r.section;
  if (station(q, a) > -q.ends[0] || station(q, b) < q.ends[1]) return null;
  const peak = (sign) => h + (isRoad ? widthAt(r, 0).half - (r.w / 2 - r.walk) : widthAt(r, 0, sign).edge - r.w / 2);
  const side = (sign) => [
    [a[0] - q.axis[1] * sign * h, a[1] + q.axis[0] * sign * h],
    offsetPoint(q, -q.ends[0], sign * h),
    offsetPoint(q, -q.plateau[0], sign * peak(sign)),
    offsetPoint(q, q.plateau[1], sign * peak(sign)),
    offsetPoint(q, q.ends[1], sign * h),
    [b[0] - q.axis[1] * sign * h, b[1] + q.axis[0] * sign * h],
  ];
  return [...side(1), ...side(-1).reverse()];
}

// Kerbed refuge islands end beyond the zebras. The outer tip narrows as lanes merge.
export function medianPolys(q) {
  if (!q?.median) return [];
  const h = q.median / 2;
  return [-1, 1].map((sign, i) => {
    const a = q.opening,
      b = q.plateau[i],
      tip = q.ends[i] - 3;
    return [
      [
        [a, 0],
        [a + 0.3, h * 0.55],
        [a + 1, h * 0.9],
        [a + 2, h],
        [b, h],
        [tip, 0],
        [b, -h],
        [a + 2, -h],
        [a + 1, -h * 0.9],
        [a + 0.3, -h * 0.55],
      ].map(([s, u]) => offsetPoint(q, sign * s, u)),
    ];
  });
}

// Interpolate both lane edges over the taper. The outside lane opens from zero width.
export function sectionMarks(r, centre, intervals, strip) {
  const q = r.section,
    base = r.w / 2 - r.walk,
    count = q.lanes / 2;
  for (const [a, b] of intervals) {
    for (let cycle = a; cycle < b; cycle += 9)
      for (const [lo, hi] of [
        [0, 1],
        [1, 4],
        [4, 7],
        [7, 9],
      ]) {
        const s = cycle + lo,
          end = Math.min(b, cycle + hi);
        if (s >= end - 1e-6) break;
        const on = lo === 1 && cycle + hi <= b;
        const at = (p) => widthAt(r, p - centre).f;
        const f = at(s),
          g = at(end);
        const draw = (u, v, w) => strip(r, s, end, u - w / 2, u + w / 2, v - w / 2, v + w / 2);
        for (const sign of [-1, 1]) {
          const mark = (start, peak, w) =>
            draw(sign * (start + (peak - start) * f), sign * (start + (peak - start) * g), w);
          mark(base - 0.45, (q.carriageway + q.median) / 2 - 0.45, 0.14);
          mark(0.13, q.median ? q.median / 2 + 0.22 : 0.13, 0.11);
          if (on) {
            for (let j = 1; j < count; j++) {
              if (j > 1 && Math.min(f, g) < 0.31) continue;
              mark(j === 1 ? 3.3 : base - 0.45, q.median / 2 + (j * q.carriageway) / q.lanes, 0.12);
            }
          }
        }
      }
  }
}
