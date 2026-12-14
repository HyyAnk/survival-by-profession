import { berth } from './marine.js';

export function wear(env) {
  const { layout, piers } = env;
  for (const p of piers) {
    if (!p.landing) continue;
    const { deck, length, half } = berth(env, p);
    for (const side of [-1, 1]) {
      const t = side * (half + 0.025);
      for (let s = 45; s < length - 7; s += 10) {
        const q = Math.sin(s * 33.9 + t * 21);
        deck.box('#776956', s, -0.8, t, 10, 0.22 + 0.14 * q, 0.06);
        if (q > -0.3) deck.box('#915d40', s, -0.4, t + side * 0.024, 0.22 + 0.15 * q, 0.68 + 0.19 * q, 0.045);
        if (s % 30 === 5) deck.box('#928b77', s, 0.011, side * (half - 6), 3.7, 0.038, 1.17, q);
      }
    }
    if (p.id === layout.waterfront.terminal)
      for (const t of [-1.1, 1.1, 54.9, 57.1])
        for (let s = 134; s < 515; s += 43)
          deck.box('#5b5c59', s, 0.037, t, 18 + 9 * Math.sin(s), 0.014, 0.23, 0.003 * Math.sin(s));
  }
}

// Time is H3 timeline time, not wall time. The sandy coast has no moored vessels.
export function seaCycle(group, raw, waterAt) {
  const meshes = group.children.filter((m) => /^water:(sea|horizon)/.test(m.name));
  let level = 0;
  return {
    setTime(t) {
      level = 0.24 * Math.sin((t * 2 * Math.PI) / (12.42 * 3600));
      for (const m of meshes) m.position.y = level;
    },
    at(x, z) {
      const water = waterAt(x, z);
      if (water && water.kind !== 'sea') return water;
      if (!water && Math.abs(z + x * 0.25) > 16) return null;
      return raw(x, z) < level ? { kind: 'sea', level } : null;
    },
  };
}
export function surfaceWeather(group) {
  const meshes = group.children.filter((m) => m.name.startsWith('ground:waterfront:'));
  const materials = new Map();
  for (const mesh of meshes) {
    if (!materials.has(mesh.material)) materials.set(mesh.material, mesh.material.clone());
    mesh.material = materials.get(mesh.material);
  }
  return (weather) => {
    const wet = Math.max(0, Math.min(1, weather?.wet ?? weather?.rain ?? 0));
    for (const [source, m] of materials) m.color.copy(source.color).multiplyScalar(1 - 0.32 * wet);
  };
}
// Keep offshore traffic. The authored deck and its moored vessels occupy the same berths as the automatic set.
export function reserveDecks(layout) {
  if (!layout.maritime || !(layout.waterfront?.harbor || layout.waterfront?.service)) return layout;
  return { ...layout, piers: layout.piers.map((p) => (p.landing ? { ...p, role: undefined } : p)) };
}
