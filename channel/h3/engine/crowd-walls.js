// A wall has a rectangular body clearance at each jamb and a wider reach band
// only along its face. Keep endpoints unambiguous after baking to Float32.
const EPS = 0.0001;

function alongX(w) {
  return w.maxX - w.minX >= w.maxZ - w.minZ;
}

export function wallSide(w, x, z) {
  if (alongX(w)) return x > w.minX - 0.05 && x < w.maxX + 0.05 ? Math.sign(z - (w.minZ + w.maxZ) / 2) : 0;
  return z > w.minZ - 0.05 && z < w.maxZ + 0.05 ? Math.sign(x - (w.minX + w.maxX) / 2) : 0;
}

export function touchesWall(w, x, z, radius, reach) {
  const onFace = alongX(w) ? x > w.minX && x < w.maxX : z > w.minZ && z < w.maxZ;
  const pad = radius + (onFace ? reach : 0);
  return x > w.minX-pad && x < w.maxX+pad && z > w.minZ-pad && z < w.maxZ+pad;
}

function project(st, w, radius, reach) {
  const horizontal = alongX(w);
  const u = horizontal ? st.x : st.z, v = horizontal ? st.z : st.x;
  const lo = horizontal ? w.minX : w.minZ, hi = horizontal ? w.maxX : w.maxZ;
  const near = horizontal ? w.minZ : w.minX, far = horizontal ? w.maxZ : w.maxX;
  // Use the nearest legal exit from the union of the two rectangles. Sliding
  // off the face into a doorway must still leave a full radius at the jamb.
  const endPad = v > near-radius && v < far+radius ? radius : 0;
  const facePad = radius + (u > lo && u < hi ? reach : 0);
  const end = u < (lo+hi)/2 ? lo-endPad-EPS : hi+endPad+EPS;
  const face = v < (near+far)/2 ? near-facePad-EPS : far+facePad+EPS;
  if (Math.abs(u-end) < Math.abs(v-face)) st[horizontal ? "x" : "z"] = end;
  else st[horizontal ? "z" : "x"] = face;
}

// Solve last, after furniture and vehicle contacts. A second wall at a corner
// may invalidate the first correction. Never tunnel to the opposite side.
export function constrainWalls(st, walls, radius, reach, skipId = null) {
  for (let pass = 0; pass < 3; pass++) {
    let moved = false;
    for (const w of walls) {
      if (skipId && w.id === skipId) continue;
      const before = wallSide(w, st.prevX, st.prevZ), after = wallSide(w, st.x, st.z);
      if (before && after && before !== after) {
        st.x = st.prevX;
        st.z = st.prevZ;
        moved = true;
      }
      if (!touchesWall(w, st.x, st.z, radius, reach)) continue;
      project(st, w, radius, reach);
      moved = true;
    }
    if (!moved) return;
  }
  if (walls.some(w => (!skipId || w.id !== skipId) && touchesWall(w, st.x, st.z, radius, reach))) {
    st.x = st.prevX;
    st.z = st.prevZ;
  }
}
