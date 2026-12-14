import { CatmullRomCurve3, Vector3, MathUtils } from "../vendor/three.module.js";

const curve = points => new CatmullRomCurve3(points.map(p => new Vector3(...p)), false, "centripetal");
export const duration = 12;
const path = curve([[1050,490,15],[885,394,-122],[749,254,-287],[665,176,-369],
  [565,116,-386.5],[437,66,-387.6],[318,52,-388.6],[183,37,-389.9],[87,29,-390.7]]);
const target = curve([[252,35,-315],[328,38,-340],[413,63,-378],[415,85,-394],
  [361,74,-395],[255,42,-391],[158,41,-390],[39,31,-391],[-65,24,-392]]);

// The Langwick descent is pinned to the reviewed W21 geometry. Other layouts take
// a high arc above their own roofline, in local metres and with local ground height.
export function districtFlight(name, city) {
  if (name === "BEL_downtown_w21") return flightPose;
  let height = city.surfaceAt(0,0);
  for (const box of city.colliders) {
    const top = box.y0 + box.h;
    if (Number.isFinite(top)) height = Math.max(height, top);
  }
  const base = city.surfaceAt(0,0);
  const centre = new Vector3(0,base + Math.min(70, (height-base)*0.46),0);
  return (camera, seconds, look = new Vector3()) => {
    const u = MathUtils.clamp(seconds / duration, 0, 1);
    const t = u - 0.56 * Math.sin(2 * Math.PI * u)/(2 * Math.PI);
    const a = 0.18 + t * 1.55, radius = 880 - 480 * t;
    camera.position.set(radius * Math.cos(a), height + 320 - 236 * t, radius * Math.sin(a));
    look.copy(centre);
    camera.lookAt(look);
    camera.fov = 50 + 5 * Math.sin(Math.PI*u);
    camera.near = Math.max(0.5, (camera.position.y - base)*0.008);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    return camera;
  };
}

export function flightPose(camera, seconds, look = new Vector3()) {
  const u = MathUtils.clamp(seconds / duration, 0, 1);
  const t = u - 0.65 * Math.sin(2 * Math.PI * u) / (2 * Math.PI);
  path.getPoint(t, camera.position);
  target.getPoint(t, look);
  camera.fov = 50 + 9 * Math.sin(Math.PI * u) ** 2;
  camera.near = Math.max(0.25, camera.position.y * 0.007);
  camera.updateProjectionMatrix();
  camera.lookAt(look);
  camera.updateMatrixWorld();
  return camera;
}

export function flightSamples(camera, city, fps = 30, pose = flightPose) {
  const count = Math.ceil(duration * fps);
  if (!Number.isFinite(count) || count < 12 || count > 1440) throw new RangeError("Invalid sample rate");
  const samples = [];
  for (let i = 0; i <= count; ++i) {
    const sample = pose(camera.clone(), i * duration / count);
    const {x,y,z} = sample.position;
    if (y < city.surfaceAt(x,z) + 2) throw Error("Đường bay quá sát mặt đất");
    for (const b of city.colliders) {
      if (b.y0 + b.h + 3 < y) continue;
      const dx = x - b.center[0], dz = z - b.center[1], c = Math.cos(b.rot), s = Math.sin(b.rot);
      if (Math.abs(dx*c-dz*s) < b.half[0]+2 && Math.abs(dx*s+dz*c) < b.half[1]+2)
        throw Error("Đường bay vướng công trình " + b.id + " ở giây " + (i * duration / count).toFixed(2));
    }
    samples.push(sample);
  }
  return samples;
}
