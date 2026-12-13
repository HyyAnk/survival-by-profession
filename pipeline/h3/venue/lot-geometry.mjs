// Boundary contact is allowed. A concave notch can cross a room even when all four corners lie inside.
export function containsPoint(poly, x, z) {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [a,b] = poly[j], [c,d] = poly[i];
    if (Math.abs((x-a)*(d-b) - (z-b)*(c-a)) < 1e-5 &&
        x >= Math.min(a,c) && x <= Math.max(a,c) && z >= Math.min(b,d) && z <= Math.max(b,d)) return true;
    if ((b > z) !== (d > z) && x < a + (c-a)*(z-b)/(d-b)) hit = !hit;
  }
  return hit;
}

function entersInterior([x,z],[X,Z],[a,b,c,d]) {
  let low=0, high=1;
  for (const [p,delta,min,max] of [[x,X-x,a,c],[z,Z-z,b,d]]) {
    if (Math.abs(delta) < 1e-9) {
      if (p <= min || p >= max) return false;
    } else {
      const l=(min-p)/delta, h=(max-p)/delta;
      low = Math.max(low,Math.min(l,h));
      high = Math.min(high,Math.max(l,h));
    }
  }
  return low < high-1e-8;
}

export function encloses(poly,rect) {
  const [a,b,c,d] = rect;
  return [[a,b],[a,d],[c,b],[c,d]].every(([x,z]) => containsPoint(poly,x,z)) &&
    !poly.some((point,i) => entersInterior(point,poly[(i+1)%poly.length],rect));
}
