import path from "node:path";
import { isDoor } from "../../../channel/h3/engine/venue-route.js";
import { MAX_ROOMS, MAX_TRANSFERS, PROBE_VERSION, TRANSFER_VERSION, validVolume } from "../../../channel/h3/engine/probe-format.js";
import { hash, publish, readEntry } from "./store.mjs";

// A door must cut the same wall on opposite sides of two staged rooms.
// A nearby exterior exit or a door leading off-set is not a light source.
function* connections(rooms) {
  const sides = new Map();
  for (const room of rooms) {
    const { box, faces } = room.geometry;
    for (const f of faces) {
      if (!f.holes?.length) continue;
      const k = f.axis;
      const sign = Math.abs(box[0][k]-f.plane) <= f.half+.001 ? 1 :
        Math.abs(box[1][k]-f.plane) <= f.half+.001 ? -1 : 0;
      if (!sign) continue;
      for (const { frame, rect } of f.holes) {
        if (!frame?.id || !isDoor(frame)) continue;
        const key = JSON.stringify([f.id, frame.id]);
        const side = { room, sign, rect, face: f };
        const adjacent = sides.get(key) ?? [];
        for (const other of adjacent) {
          if (other.sign === sign || !room.neighbors.includes(other.room.id)) continue;
          const overlap = rect.map((n, i) => i%2 ? Math.min(n, other.rect[i]) : Math.max(n, other.rect[i]));
          if (overlap[1] <= overlap[0] || overlap[3] <= overlap[2]) continue;
          yield { door: frame.id, from: other, to: side, rect: overlap };
          yield { door: frame.id, from: side, to: other, rect: overlap };
        }
        adjacent.push(side);
        sides.set(key, adjacent);
      }
    }
  }
}

function loadTransfer({ from, to, door, rect }, dir) {
  const source = from.room, target = to.room;
  const key = hash([TRANSFER_VERSION, PROBE_VERSION, source.signature, target.signature,
    source.excluded, door, from.face.id, rect, to.sign]);
  const file = path.join(dir, "transfers-v" + TRANSFER_VERSION, key + ".json");
  const cached = readEntry(file, key, TRANSFER_VERSION, "transfer", v =>
    v === null || (v?.id === target.id && validVolume(v)));
  if (cached.status === "hit") return cached;
  const value = source.bake.throughDoor(from.face, rect, to.sign, target.geometry);
  if (value && !validVolume(value)) throw new Error("Invalid door transfer");
  publish(file, key, TRANSFER_VERSION, "transfer", value);
  return { status: cached.status, value };
}

export function prepareTransfers(rooms, volumes, dir, diagnostics, warn) {
  const links = [];
  const active = new Set(volumes.map(v => v.id));
  const byId = new Map(diagnostics.map(d => [d.id, d]));
  for (const link of connections(rooms)) {
    const { door, from, to } = link;
    const row = byId.get(to.room.id);
    const report = { door, from: from.room.id };
    (row.transfers ??= []).push(report);
    try {
      if (links.length >= MAX_TRANSFERS) throw new Error("Door transfer limit reached");
      const { value, status } = loadTransfer(link, dir);
      report.status = status;
      if (!value) continue;
      // Even a room without local emitters can receive light through a door.
      if (!active.has(value.id)) {
        if (volumes.length >= MAX_ROOMS) throw new Error("Probe atlas room limit reached");
        volumes.push({ ...value, data: "A".repeat(value.data.length) });
        active.add(value.id);
        row.probes = value.grid.reduce((a, b) => a*b);
      }
      links.push({ door, to: value.id, data: value.data });
    } catch (error) {
      report.status = "fallback";
      report.reason = error.code ?? error.message;
      warn(door, report.reason);
    }
  }
  return links.length ? { version: TRANSFER_VERSION, links } : undefined;
}
