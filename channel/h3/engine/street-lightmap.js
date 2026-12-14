import * as THREE from '../vendor/three.module.js';

// One RG texture in layout coordinates. R = contact, G = entrance and lamp spill.
// The largest site fills the first row, detached sites share the row below.
function pack(sites, density) {
  const width = sites[0][2],
    depth = sites[0][3];
  let offset = 0;
  const pages = sites.map(([x, z, w, d], i) => {
    const page = { x, z, w, d, u: i ? offset : 0, v: i ? depth : 0 };
    if (i) offset += w;
    return page;
  });
  if (offset > width) throw Error('Street light map overflow');
  const height = depth + Math.max(0, ...sites.slice(1).map((s) => s[3]));
  const tex = new THREE.DataTexture(
    new Uint8Array(width * height * density * density * 2),
    width * density,
    height * density,
    THREE.RGFormat,
  );
  tex.minFilter = tex.magFilter = THREE.LinearFilter;
  return { pages, tex, density };
}

function stamp(tex, page, pl, density, powered) {
  const angle = ((pl.rot ?? 0) * Math.PI) / 180,
    c = Math.cos(angle),
    s = Math.sin(angle);
  const [ox, oz] = pl.at,
    { width, data } = tex.image;
  // Limit each stamp to the rotated bounds of its source, including the penumbra.
  function draw(cx, cz, hx, hz, reach, channel, power = 1) {
    if (channel && !powered) return;
    const x = ox + cx * c + cz * s - page.x,
      z = oz + cz * c - cx * s - page.z;
    const rx = Math.abs(c) * hx + Math.abs(s) * hz + reach,
      rz = Math.abs(s) * hx + Math.abs(c) * hz + reach;
    const endX = Math.min(page.w * density, Math.ceil((x + rx) * density)),
      endZ = Math.min(page.d * density, Math.ceil((z + rz) * density));
    for (let j = Math.max(0, Math.floor((z - rz) * density)); j < endZ; j++) {
      for (let i = Math.max(0, Math.floor((x - rx) * density)); i < endX; i++) {
        const dx = (i + 0.5) / density - x,
          dz = (j + 0.5) / density - z;
        const u = Math.abs(dx * c - dz * s),
          v = Math.abs(dx * s + dz * c);
        const dist = channel
          ? (u / hx) ** 2 + (v / hz) ** 2
          : Math.hypot(Math.max(0, u - hx), Math.max(0, v - hz)) / reach;
        if (dist >= 1) continue;
        const k = 2 * ((j + page.v * density) * width + i + page.u * density) + channel;
        data[k] = Math.max(data[k], Math.round(255 * power * (1 - dist) ** 2));
      }
    }
  }
  if (pl.frontage) {
    const { w, d } = pl.p;
    draw(0, 0, w / 2, d / 2, 1.15, 0);
    draw(pl.frontage.entry, d / 2 + 0.78, Math.min(3.7, (0.68 * w) / pl.frontage.count), 4.3, 0, 1);
  }
  if (pl.p?.piece === 'lamp') draw(0, 0, 4.8, 5.6, 0, 1, 0.32);
  for (const [a, b, x, z] of pl.walkBoxes ?? []) draw((a + x) / 2, (b + z) / 2, (x - a) / 2, (z - b) / 2, 0.55, 0);
}

function patch(mat, atlas, lighting) {
  const { tex, pages, density } = atlas;
  const prev = mat.onBeforeCompile,
    key = mat.customProgramCacheKey.bind(mat);
  const lookup = pages
    .map(
      ({ x, z, w, d, u, v }) => `{
 vec2 p=vLightMapXZ-vec2(${x},${z});
 if(all(greaterThanEqual(p,vec2(0.0))) && all(lessThan(p,vec2(${w},${d}))))
 return texture2D(uStreetMap,(p+vec2(${u},${v}))*${density}.0/vec2(${tex.image.width},${tex.image.height})).rg;
 }`,
    )
    .join('\n');
  mat.customProgramCacheKey = () => key() + '|streetMap:' + lookup;
  mat.onBeforeCompile = (sh, r) => {
    prev.call(mat, sh, r);
    Object.assign(sh.uniforms, lighting, { uStreetMap: { value: tex } });
    sh.vertexShader =
      'varying vec2 vLightMapXZ;\n' +
      sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvLightMapXZ=position.xz;');
    sh.fragmentShader =
      `varying vec2 vLightMapXZ;
 uniform sampler2D uStreetMap;
 uniform float uStreetPower;
 vec2 streetLight(){${lookup}return vec2(0.0);}
 ` +
      sh.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
 vec2 street=streetLight();
 outgoingLight *= 1.0-0.48*street.r;
 outgoingLight += vec3(0.46,0.215,0.072)*street.g*uStreetPower;
 #include <opaque_fragment>`,
      );
  };
}

export function createStreetLighting({ sites, density = 4 }, ground, tiles, damage, blackout, powerAt) {
  const atlas = pack(sites, density);
  const lighting = { uStreetNight: { value: 0 }, uStreetPower: { value: 0 } };
  const receivers = new Set();
  ground.traverse((o) => {
    if (!o.isMesh) return;
    if (o.name === 'ground:streets') o.material.userData.streetReflect = true;
    if (o.name === 'ground:streets' || o.name === 'ground') receivers.add(o.material);
  });
  for (const mat of receivers) patch(mat, atlas, lighting);
  function refresh() {
    atlas.tex.image.data.fill(0);
    for (const tile of tiles.values())
      for (const pl of tile.items) {
        if (pl.lightSite != null && !damage.has(pl.idx)) stamp(atlas.tex, atlas.pages[pl.lightSite], pl, density, !powerAt || powerAt(pl.at));
      }
    atlas.tex.needsUpdate = true;
  }
  refresh();
  return {
    lighting,
    unpowered: { ...lighting, uStreetPower: { value: 0 } },
    refresh,
    setNight(k) {
      lighting.uStreetNight.value = k;
      lighting.uStreetPower.value = blackout && !powerAt ? 0 : k;
    },
  };
}
