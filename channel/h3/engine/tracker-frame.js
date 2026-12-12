// Shared by the HUD and physical screens. Derive every visible hint on
// every seek, including reverse seeks. Old maps pass through untouched.
export function trackerFrame(spec, time) {
  if (!spec.tracker) return spec;
  const { unit, identity, loss } = spec.tracker;
  const elapsed = time - spec.t0;
  if (elapsed + 1e-8 < identity.after) return spec;
  const lost = loss && elapsed + 1e-8 >= loss.after;
  const dot = spec.dots.find(d => d.id === unit);
  const current = { ...dot, label: unit };
  const frame = { ...spec, dots: spec.dots.map(d => d === dot ? current : d) };
  if (lost) {
    current.offAt = spec.t0 + loss.after;
    frame.footer = unit + " TRACKER LOST";
    frame.rings = [...spec.rings, { at: dot.at, r: 22, color: "bad", atT: loss.after }];
  }
  return frame;
}
