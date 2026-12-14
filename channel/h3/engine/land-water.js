import earcut from "../../atlas/vendor/earcut.js";

// Palette and optical depth (m) for atlas water only. Episode props keep their own art direction.
export const WATER_LOOK = {
  sea: { deep: "#225976", shallow: "#65c8b4", deepAt: 8, streaks: 0.95 },
  marsh: { deep: "#355f5c", shallow: "#71976b", deepAt: 2.8, streaks: 0.15 },
  lake: { deep: "#19575d", shallow: "#66bca0", deepAt: 12, streaks: 0.32 },
  river: { deep: "#335d65", shallow: "#89af93", deepAt: 4.5, streaks: 0.68 },
};

// Refine a concave outline without pushing the water beyond its banks. Long shared edges
// split at the same midpoint on both faces. Deep interiors need fewer depth samples.
export function lakeSurface(poly, level, heightAt, { marsh = false } = {}) {
  const tri = earcut(poly.flat()),
    positions = [],
    depth = [],
    foam = [];
  const samples = new Map();
  function sample([x, z]) {
    const key = x + "," + z;
    if (!samples.has(key)) samples.set(key, Math.max(0, level - heightAt(x, z)));
    return samples.get(key);
  }
  function emit(a, b, c) {
    const p = [a, b, c];
    let split = -1,
      longest = 0;
    for (let i = 0; i < 3; i++) {
      const u = p[i],
        v = p[(i + 1) % 3];
      const length = Math.hypot(u[0] - v[0], u[1] - v[1]);
      const limit = marsh ? 10 : Math.min(sample(u), sample(v)) > 12 ? 330 : 80;
      if (length > limit && length > longest) {
        longest = length;
        split = i;
      }
    }
    if (split >= 0) {
      const i = split,
        u = p[i],
        v = p[(i + 1) % 3];
      const m = [(u[0] + v[0]) / 2, (u[1] + v[1]) / 2],
        w = p[(i + 2) % 3];
      emit(u, m, w);
      emit(m, v, w);
      return;
    }
    for (const v of p) {
      const d = sample(v);
      positions.push(v[0], level, v[1]);
      depth.push(marsh ? d : Math.max(0, d - 1.5)); // atlas lake bed begins 1.5 m below the waterline
      foam.push(marsh ? 0 : d < 3 ? 1 : 0);
    }
  }
  for (let i = 0; i < tri.length; i += 3) emit(poly[tri[i]], poly[tri[i + 2]], poly[tri[i + 1]]);
  return { positions, depth, foam };
}

// Atlas river distance is measured to a finite segment, including the half-disc at each end.
// Close the ribbon there so clipping the land cannot expose the sky through the bed.
export function riverEnds({ pts, levels, radius, out, depth, foam, flow }) {
  if (pts.length < 2) return;
  for (const end of [0, pts.length - 1]) {
    const [x, z] = pts[end],
      [px, pz] = pts[end ? end - 1 : 1];
    const angle = Math.atan2(z - pz, x - px),
      sign = end ? 1 : -1;
    for (let j = 0; j < 24; j++) {
      for (const k of [-1, j, j + 1]) {
        const r = k < 0 ? 0 : radius,
          a = angle + Math.PI * (k / 24 - 0.5);
        out.push(x + r * Math.cos(a), levels[end], z + r * Math.sin(a));
        depth.push(k < 0 ? 5 : 0);
        foam.push(k < 0 ? 0 : 1);
        flow.push(sign * Math.cos(angle), sign * Math.sin(angle));
      }
    }
  }
}

// World-position blend in metres. Estuary sediment fades out before Bellhaven's open bay.
// The tidal shallows of Kestrel are greener than the deep eastern channel.
export const REGIONAL_WATER = /* glsl */ `
  vec2 chart = (vChart + uChartOrigin) * 0.001;
  float mouth = 1.0 - smoothstep(0.7, 9.0, length((chart - vec2(93.5,94.0))*vec2(0.83,1.25)));
  float flats = (1.0 - smoothstep(79.0,84.0,chart.y)) * smoothstep(100.0,109.0,chart.x);
  float east = smoothstep(127.0,145.0,chart.x);
  wc = mix(wc, vec3(0.104,0.181,0.142), mouth * 0.65 * uChartSea);
  wc *= mix(vec3(1.0), vec3(0.87,1.08,0.83), flats * uChartSea);
  wc *= mix(vec3(1.0), vec3(0.79,1.06,1.09), east * uChartSea);
`;
