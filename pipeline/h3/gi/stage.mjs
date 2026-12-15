import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { styleText } from "node:util";
import { ROOT, log } from "../../lib/common.mjs";
import { resolveFilmLook } from "../../../channel/h3/engine/film-look.js";
import { MAX_ROOMS, PROBE_VERSION, validVolume } from "../../../channel/h3/engine/probe-format.js";
import { prepareGiRooms } from "./cache.mjs";
import { prepareTransfers } from "./transfers.mjs";
import { roomBake } from "./bake.mjs";
import { hash, readEntry, publish } from "./store.mjs";

// Decode once per unique staged image on cold builds. The geometry pass has
// already verified the texture path and included its bytes in the room key.
function textureSampler(dir) {
  const colors = new Map();
  return ({ file, digest }) => {
    if (colors.has(digest)) return colors.get(digest);
    const input = fs.readFileSync(path.resolve(dir, file));
    const result = spawnSync("ffmpeg", ["-v", "error", "-protocol_whitelist", "pipe", "-i", "pipe:0",
      "-vf", "scale=8:8:flags=area", "-frames:v", "1", "-f", "rawvideo", "-pix_fmt", "rgb24", "pipe:1"],
      { input, windowsHide: true, timeout: 15000 });
    if (result.error) throw result.error;
    if (result.status !== 0 || result.stdout.length !== 192) throw new Error("Cannot sample " + file);
    const rgb = [0, 0, 0];
    result.stdout.forEach((byte, i) => {
      const c = byte / 255;
      rgb[i % 3] += (c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4) / 64;
    });
    colors.set(digest, rgb);
    return rgb;
  };
}

function inactiveSources(world, film) {
  const off = new Set();
  const rooms = Object.values(world.rooms).filter(r => !r.outdoor && r.box);
  for (const p of world.prefabs) {
    if (p.type === "window_frame" && p.pos) {
      // Internal glazing is never a source of outdoor light.
      const adjacent = rooms.filter(({ box: [lo, hi] }) =>
        p.pos.every((v, i) => v >= lo[i] - .15 && v <= hi[i] + .15));
      if (world.underground || world.vessel || adjacent.length > 1) off.add(p.id);
    } else if (p.off && film.probeMains) off.add(p.id);
  }
  return off;
}

function exclusions(geometry, off) {
  return [
    ...geometry.fixtures.filter(p => p.type !== "window_frame" && off.has(p.id)).map(p => p.id),
    ...geometry.faces.flatMap(f => (f.holes ?? []).filter(h => h.frame && off.has(h.frame.id)).map(h => h.frame.id)),
  ];
}

function loadVolume(entry, cacheDir) {
  const key = hash([PROBE_VERSION, entry.key, entry.excluded]);
  const file = path.join(cacheDir, "probes-v" + PROBE_VERSION, key + ".json");
  const cached = readEntry(file, key, PROBE_VERSION, "volume", v => v === null || validVolume(v));
  if (cached.status === "hit") return cached;
  const value = entry.bake.volume();
  if (value && !validVolume(value)) throw new Error("Invalid probe bounds or grid");
  publish(file, key, PROBE_VERSION, "volume", value);
  return { status: cached.status, value };
}

// Package only deterministic, validated data. Hit counts and cache paths would
// otherwise change the render-block hash on the second build.
export function createGiStager(assetsDir, cacheDir = path.join(ROOT, "scratchpad", "h3-gi")) {
  const textureDir = path.join(assetsDir, "textures"), files = new Map();
  const color = textureSampler(textureDir);
  return (world, outputDir) => {
    const entries = prepareGiRooms(world, { cacheDir, textureDir, files });
    const film = resolveFilmLook(world);
    const off = entries.length && film?.useProbes ? inactiveSources(world, film) : null;
    const volumes = [], ready = [];
    const diagnostics = entries.map(({ geometry, ...info }) => {
      let probeStatus = "skipped", probes = 0;
      if (geometry && off) {
        try {
          const excluded = exclusions(geometry, off);
          const room = { ...info, geometry, excluded, bake: roomBake(geometry, new Set(excluded), color) };
          const result = loadVolume(room, cacheDir);
          probeStatus = result.status;
          if (result.value) {
            if (volumes.length >= MAX_ROOMS) throw new Error("Probe atlas room limit reached");
            volumes.push(result.value);
            probes = result.value.grid.reduce((a, b) => a * b);
          }
          ready.push(room);
        } catch (error) {
          probeStatus = "fallback";
          info.reason = error.code ?? error.message;
        }
      }
      if (info.reason) log(styleText("yellow", "[WARN] [T:main] [STEP:GI]"), info.id ?? "stage", info.reason,
        "Using existing lighting. Check room bounds, cache, textures and FFmpeg.");
      return { ...info, patches: geometry?.faces.reduce((n, f) => n + f.patches.length, 0) ?? 0, probeStatus, probes };
    });
    const transfers = film?.portalGI && ready.length > 1
      ? prepareTransfers(ready, volumes, cacheDir, diagnostics, (door, reason) =>
        log(styleText("yellow", "[WARN] [T:main] [STEP:GI]"), door, reason, "Keeping local lighting. Check portal and cache."))
      : undefined;
    if (volumes.length || Object.hasOwn(world, "bakedGi")) {
      const staged = { ...world };
      if (volumes.length) staged.bakedGi = { version: PROBE_VERSION, volumes, transfers };
      else delete staged.bakedGi;
      fs.writeFileSync(path.join(outputDir, "world.json"), JSON.stringify(staged));
    }
    if (entries.length) {
      const counts = Array.from(Map.groupBy(diagnostics, r => r.status + "/" + r.probeStatus),
        ([status, rows]) => status + "=" + rows.length);
      log(styleText("cyan", "[INFO] [T:main] [STEP:GI]"), world.giLocation?.site ?? world.name,
        "geometry/probes", ...counts, "transfers=" + (transfers?.links.length ?? 0), "cells=" + diagnostics.reduce((n, r) => n + r.probes, 0));
    }
    return diagnostics;
  };
}
