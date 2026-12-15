import { Data3DTexture, LinearFilter, MathUtils, Vector2, Vector3, Vector4 } from "../vendor/three.module.js";
import { MAX_ROOMS, PROBE_BYTES, PROBE_VERSION, validVolume } from "./probe-format.js";
import { bindTransfers, decodeField } from "./probe-transfers.js";
import { skyTimeline, sunDirection } from "./sky.js";

// Six horizontal tiles per direction set, two vertical bands per room.
// Even at the format limits all three dimensions fit WebGL2's minimum of 256.
function pack(volumes, transfers, doorOpening) {
  const stride = Math.max(...volumes.map(v => v.grid[0]));
  const width = 6 * stride, height = volumes.reduce((sum, v) => sum + 2*v.grid[1], 0);
  const depth = Math.max(...volumes.map(v => v.grid[2]));
  const bytes = new Uint8Array(width * height * depth * 4);
  const lo = [], hi = [], grid = [], bands = [];
  let row = 0;
  for (const v of volumes) {
    const [nx, ny, nz] = v.grid, start = row, base = decodeField(v.data);
    lo.push(new Vector4(...v.box[0], row));
    hi.push(new Vector3(...v.box[1]));
    grid.push(new Vector3(nx, ny, nz));
    function write(raw) {
      for (let z = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) {
        let src = ((z*ny+y)*nx+x)*PROBE_BYTES;
        for (let field = 0; field < 2; field++) for (let dir = 0; dir < 6; dir++) {
          const dst = ((z*height + start + field*ny + y)*width + dir*stride + x)*4;
          for (let i = 0; i < 3; i++) bytes[dst+i] = raw[src++];
          bytes[dst+3] = 255;
        }
      }
    }
    write(base);
    bands.push({ volume: v, write, base });
    row += 2*ny;
  }
  const atlas = new Data3DTexture(bytes, width, height, depth);
  atlas.magFilter = atlas.minFilter = LinearFilter;
  atlas.needsUpdate = true;
  const blend = bindTransfers(transfers, bands, doorOpening);
  const update = blend ? () => { if (blend()) atlas.needsUpdate = true; } : null;
  return { atlas, lo, hi, grid, update, texel: new Vector3(1/width, 1/height, 1/depth) };
}

function shader(count) {
  return /* glsl */ `
    uniform highp sampler3D uIrradiance;
    uniform mat4 uProbeToWorld;
    uniform vec3 uProbeTexel, uProbeHi[${count}], uProbeGrid[${count}];
    uniform vec4 uProbeLo[${count}];
    uniform vec2 uProbePower;

    vec3 probeTap(vec3 uv, float direction) {
      vec3 c = texture(uIrradiance, uv + vec3(direction / 6.0, 0.0, 0.0)).rgb;
      return c*c;
    }
    vec3 probeField(vec3 uv, vec3 n) {
      vec3 w = n*n;
      return w.x*probeTap(uv, n.x < 0.0 ? 1.0 : 0.0)
           + w.y*probeTap(uv, n.y < 0.0 ? 3.0 : 2.0)
           + w.z*probeTap(uv, n.z < 0.0 ? 5.0 : 4.0);
    }
    vec3 indirectLight(vec3 c, vec3 p, vec3 normal) {
      if (uProbePower.x + uProbePower.y <= 0.0) return c;
      vec3 n = normalize(mat3(uProbeToWorld)*normal);
      vec3 point = (uProbeToWorld*vec4(p, 1.0)).xyz + n*0.055;
      for (int i = 0; i < ${count}; ++i) {
        vec3 low = uProbeLo[i].xyz, high = uProbeHi[i];
        if (any(lessThan(point, low)) || any(greaterThan(point, high))) continue;
        // Clamp to centres BEFORE atlas offsets. No trilinear neighbours
        // from the other side of a wall or another light field.
        vec3 grid = uProbeGrid[i];
        vec3 cell = clamp((point-low)*grid/(high-low), vec3(0.5), grid-0.5);
        cell.y += uProbeLo[i].w;
        vec3 energy = vec3(0.0);
        if (uProbePower.x > 0.0) energy += uProbePower.x*probeField(cell*uProbeTexel, n);
        cell.y += grid.y;
        if (uProbePower.y > 0.0) energy += uProbePower.y*probeField(cell*uProbeTexel, n);
        float peak = max(c.r, max(c.g, c.b));
        vec3 diffuse = sqrt(clamp(c, 0.0, 0.4));
        return c + diffuse * min(energy*1.45, vec3(0.18)) * (1.0-smoothstep(0.32, 0.85, peak));
      }
      return c;
    }
  `;
}

export function createFilmProbes(camera, film, doorOpening) {
  const data = film?.probes?.data;
  if (data?.version !== PROBE_VERSION || !Array.isArray(data.volumes) || data.volumes.length > MAX_ROOMS) return null;
  const volumes = data.volumes.filter(validVolume);
  if (!volumes.length) return null;
  const power = new Vector2(0, film.probeMains === false ? 0 : 1), sun = new Vector3();
  function setSky({ hour, dim = 0 }) {
    const { elev } = sunDirection(hour, 0, sun);
    power.x = MathUtils.smoothstep(elev, 0, 25) * (1 - .7 * MathUtils.clamp(dim, 0, 1));
  }
  setSky(skyTimeline(film.probes.sky)(0));
  if (!film.probes.sky.keys?.length && power.x + power.y === 0) return null;
  const { atlas, lo, hi, grid, texel, update } = pack(volumes, film.portalGI ? data.transfers : null, doorOpening);
  const uniforms = {
    uIrradiance: { value: atlas }, uProbeTexel: { value: texel }, uProbePower: { value: power },
    uProbeToWorld: { value: camera.matrixWorld }, uProbeLo: { value: lo },
    uProbeHi: { value: hi }, uProbeGrid: { value: grid },
  };
  return { uniforms, glsl: shader(volumes.length), setSky, update, dispose: () => atlas.dispose() };
}
