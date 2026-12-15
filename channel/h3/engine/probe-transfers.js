import { MAX_TRANSFERS, TRANSFER_VERSION, validVolume } from "./probe-format.js";

export function decodeField(data) {
  const s = atob(data), bytes = new Uint8Array(s.length);
  for (let i = 0; i < bytes.length; i++) bytes[i] = s.charCodeAt(i);
  return bytes;
}

// Recompose changed receiver bands from immutable local light. Adding squared
// byte values is linear in irradiance and is independent of seek history.
function receiver(base, inputs, write) {
  const sums = new Float32Array(base.length), mixed = new Uint8Array(base.length);
  return () => {
    let changed = false;
    for (const link of inputs) {
      const opening = link.read();
      const next = Number.isFinite(opening) ? Math.round(Math.min(1, Math.max(0, opening))*255) : 0;
      if (next !== link.weight) changed = true;
      link.weight = next;
    }
    if (!changed) return false;
    for (let i = 0; i < base.length; i++) sums[i] = base[i]*base[i];
    for (const { weight, field } of inputs) {
      if (!weight) continue;
      const gain = weight/255;
      for (let i = 0; i < field.length; i++) sums[i] += gain*field[i]*field[i];
    }
    for (let i = 0; i < mixed.length; i++) mixed[i] = Math.min(255, Math.round(Math.sqrt(sums[i])));
    write(mixed);
    return true;
  };
}

export function bindTransfers(transfers, bands, doorOpening) {
  if (!doorOpening || transfers?.version !== TRANSFER_VERSION || !Array.isArray(transfers.links) ||
      transfers.links.length > MAX_TRANSFERS) return null;
  const updates = [];
  for (const { volume, base, write } of bands) {
    const inputs = [];
    for (const link of transfers.links) {
      if (link?.to !== volume.id || typeof link?.door !== "string" ||
          !validVolume({ ...volume, data: link.data })) continue;
      const read = doorOpening(link.door);
      if (typeof read === "function") inputs.push({ read, weight: 0, field: decodeField(link.data) });
    }
    if (inputs.length) updates.push(receiver(base, inputs, write));
  }
  if (!updates.length) return null;
  return () => {
    let changed = false;
    for (const update of updates) if (update()) changed = true;
    return changed;
  };
}
