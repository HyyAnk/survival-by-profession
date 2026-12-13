// W10 ground-floor compatibility pilot. Keep the original plan and dressing byte-stable.
export const meta = {
  id: "police_station", author: "codex-p0a", status: "review", version: 1,
  types: ["police_station"], sites: [],
  research: [
    "Source: docs/h3-hero-sets.md, BEL-police pilot and channel/atlas/venue_sets.json.",
    "Front public lobby, interview room and staff offices. Rear custody links to cells and a van dock.",
    "Nominal corridor width 3.4–3.8 m. Two-storey expansion and rear yard remain unit work.",
  ],
};

export const program = {
    front: { depth: [9.5, 11] },
    corridor: { width: [3.4, 3.8] },
    back: { depth: [11, 13] },
    rooms: [
      { id: "lobby", row: "front", w: 14, kind: "lobby", name: "public lobby", words: ["lobby", "front desk", "reception", "foyer", "front counter", "front office"],
        marks: [["front_desk", "desk", 0.5, 0.42, { name: "front desk counter" }], ["lobby_bench", "bench", 0.16, 0.82]] },
      { id: "duty_office", row: "front", side: 1, w: 8, kind: "office", name: "duty office", words: ["duty office", "sergeant's office", "duty sergeant"] },
      { id: "kit_store", row: "front", side: 1, w: 6, kind: "storage", name: "kit store", words: ["kit store", "armoury", "armory", "evidence", "property store"] },
      { id: "canteen", row: "front", side: 1, w: 10, kind: "kitchen", name: "canteen", words: ["canteen", "kitchen", "mess", "break room"] },
      { id: "briefing", row: "front", side: -1, w: 11, kind: "office", name: "briefing room", words: ["briefing", "parade room", "briefing room"] },
      { id: "cid_office", row: "front", side: -1, w: 10, kind: "office", name: "CID office", words: ["cid", "squad room", "detectives", "open plan office", "office"] },
      { id: "interview", row: "front", side: -1, w: 6, kind: "office", name: "interview room", words: ["interview", "interrogation"] },
      { id: "corridor", row: "spine", kind: "corridor", name: "main corridor", words: ["corridor", "hallway", "main corridor", "hall"],
        marks: [] },
      { id: "gym", row: "back", w: 16, kind: "hall", name: "gym hall", furnish: false, words: ["gym", "gymnasium", "training hall"], door: { id: "gym_doors", kind: "double", at: 0.84, state: "closed" } },
      { id: "stair", row: "back", w: 6, kind: "stair_core", name: "stair core", furnish: false, words: ["stair", "stairs", "stairwell", "staircase"], door: { id: "stair_door", at: 0.5, state: "open" },
        marks: [["main_stair", "stair", 0.5, 0.3, { facing: 0 }]] },
      { id: "lockers", row: "back", w: 9, kind: "locker_room", name: "locker room", words: ["locker", "lockers", "changing room", "locker room"], door: { id: "locker_door", at: 0.14, state: "open" },
        marks: [["locker_bench", "bench", 0.55, 0.55]] },
      { id: "control", row: "back", w: 11, kind: "control", name: "control room", words: ["control room", "control", "dispatch", "radio room", "comms"], door: { id: "control_door", at: 0.12, state: "open" },
        marks: [["screen_wall", "screen_wall", 0.62, 0.0], ["radio_desk", "workstation", 0.6, 0.32]] },
      { id: "custody", row: "back", w: 13, kind: "custody", name: "custody suite", words: ["custody", "custody suite", "booking", "charge room", "van dock"], door: { id: "custody_door", kind: "hinged", at: 0.2, state: "closed" },
        marks: [["booking_desk", "desk", 0.52, 0.5, { name: "booking desk" }], ["bench", "bench", 0.12, 0.84]] },
      { id: "cells", row: "back", w: 12, kind: "cells", name: "cell corridor", words: ["cell", "cells", "cell block", "cell corridor", "holding"], noCorridor: true,
        marks: [["cell_1", "cell", 0.2, 1, { wall: "front" }], ["cell_2", "cell", 0.4, 1, { wall: "front" }], ["cell_3", "cell", 0.6, 1, { wall: "front" }], ["cell_4", "cell", 0.8, 1, { wall: "front" }], ["cell_hatches", "point", 0.5, 0.62]] },
      { id: "sally_port", row: "rear", behind: "custody", d: 9, kind: "garage", name: "van dock", words: ["sally port", "van dock", "vehicle bay", "garage", "van bay"] },
    ],
    links: [
      { id: "cell_gate", between: ["custody", "cells"], kind: "hinged", state: "open" },
      { id: "dock_shutter", between: ["custody", "sally_port"], kind: "roller", state: "ajar" },
      { id: "yard_gate", between: ["sally_port", "outside"], kind: "roller", state: "closed", wall: "front" },
    ],
    entrance: { id: "front_doors", room: "lobby", kind: "double", state: "closed", glass: true },
    inner: { id: "lobby_doors", room: "lobby", kind: "double", state: "open", glass: true },
    window: { every: 3.4, w: 1.8, h: 1.35 },
  };

export const marks = Object.fromEntries(program.rooms.flatMap(room =>
  (room.marks || []).map(([id, kind]) => [id, room.name + " — " + kind])));
// These are per-room overrides of the shared appearance. The legacy pilot supplies no custom overrides.
export const states = { clean: {}, abandoned: {}, looted: {}, barricaded: {}, overrun: {} };
export const detailRoles = ["control"];

export function dress(api, ctx) {
  const { faceBox, faceDecal, findSpot, onFace, roleOfRoom, rng, hash32, r3, LIFT, NRM } = api;
  const BOARD_FRAME = 0.03; // a framed board stands this far off the wall (sunk 4 mm)
  const SHEET = BOARD_FRAME - 0.004 + LIFT; // a sheet on a board

  const POLICE = {
    noticeBoard(F, u, y, R, w = 1.2, h = 0.85) {
      const parts = [faceBox(F, u, y, BOARD_FRAME / 2 - 0.004, w + 0.06, h + 0.06, BOARD_FRAME, "#5a4630"), faceDecal(F, u, y, SHEET, w, h, "cork", Math.floor(R() * 4))];
      const n = Math.round((w * h) / 0.13);
      for (let i = 0; i < n; i++) {
        const t = ["notice", "paper", "wanted", "notice", "paper"][Math.floor(R() * 5)];
        const sw = t === "wanted" ? 0.22 : 0.2, sh = t === "wanted" ? 0.31 : 0.28;
        const su = u + (R() - 0.5) * (w - sw - 0.06), sy = y + (R() - 0.5) * (h - sh - 0.06);
        parts.push(faceDecal(F, su, sy, SHEET + 0.004 + i * 0.0015, sw, sh, t, Math.floor(R() * 4), { r: r3((R() - 0.5) * 0.12) }));
      }
      return parts;
    },
    wantedRow(F, u, y, R, n = 3) {
      const parts = [];
      for (let i = 0; i < n; i++) parts.push(faceDecal(F, u + (i - (n - 1) / 2) * 0.33, y + (R() - 0.5) * 0.03, LIFT, 0.26, 0.37, "wanted", Math.floor(R() * 4), { r: r3((R() - 0.5) * 0.04) }));
      return parts;
    },
    map(F, u, y, R, w = 1.5, h = 1.0) {
      return [faceBox(F, u, y, BOARD_FRAME / 2 - 0.004, w + 0.06, h + 0.06, BOARD_FRAME, "#2b2f33"), faceDecal(F, u, y, SHEET, w, h, "map", Math.floor(R() * 4))];
    },
    roster(F, u, y, R, w = 1.6, h = 0.9) {
      return [
        faceBox(F, u, y, BOARD_FRAME / 2 - 0.004, w + 0.05, h + 0.05, BOARD_FRAME, "#c3c9cd"),
        faceDecal(F, u, y, SHEET, w, h, "roster", Math.floor(R() * 4)),
        faceBox(F, u, y - h / 2 - 0.04, 0.05, w * 0.5, 0.025, 0.07, "#a9b0b4"), // marker tray
        faceBox(F, u - w * 0.1, y - h / 2 - 0.015, 0.05, 0.12, 0.018, 0.018, "#1f4fa0", { r: 0.2 }),
        faceBox(F, u + w * 0.06, y - h / 2 - 0.015, 0.05, 0.12, 0.018, 0.018, "#b0302a", { r: -0.15 }),
      ];
    },
    radioRack(F, u, y, R, n = 5) {
      const w = 0.18 * n + 0.1;
      const parts = [faceBox(F, u, y, 0.1 - 0.004, w, 0.04, 0.2, "#5d666b"), faceBox(F, u, y - 0.08, 0.02, 0.05, 0.12, 0.04, "#5d666b")];
      for (let i = 0; i < n; i++) {
        const cu = u + (i - (n - 1) / 2) * 0.18;
        parts.push(faceBox(F, cu, y + 0.04, 0.1, 0.09, 0.04, 0.09, "#2b2e31"));
        if (R() < 0.8) parts.push(faceBox(F, cu, y + 0.06 + 0.11, 0.1, 0.06, 0.22, 0.045, "#1b1d20"));
        parts.push(faceBox(F, cu + 0.03, y + 0.04, 0.1 + 0.046, 0.014, 0.014, 0.006, R() < 0.7 ? "#38d46a" : "#e0a81c", { ink: false }));
      }
      return parts;
    },
    hooks(F, u, y, R, n = 5) {
      const parts = [faceBox(F, u, y, 0.015 - 0.004, 0.22 * n, 0.08, 0.03, "#6e5a42")];
      for (let i = 0; i < n; i++) parts.push(faceBox(F, u + (i - (n - 1) / 2) * 0.22, y, 0.06, 0.025, 0.025, 0.08, "#9aa3a5"));
      return parts;
    },
    // a row of tall steel lockers (doors, vents, handles, a few name cards), a floor piece with a collider
    lockerRow(F, u, R, n = 6, h = 1.85, d = 0.48) {
      const lw = 0.46, w = n * lw, off = d / 2 + 0.02, parts = [];
      const body = ["#6f7b80", "#76838a", "#687377"][Math.floor(R() * 3)];
      parts.push(faceBox(F, u, h / 2, off, w, h, d, body));
      parts.push(faceBox(F, u, h + 0.015, off, w + 0.02, 0.03, d + 0.02, "#5b6569"));
      for (let i = 0; i < n; i++) {
        const cu = u - w / 2 + lw * (i + 0.5);
        const ajar = R() < 0.12;
        // door panel 12 mm proud of the body, its seams, vents, handle
        parts.push(faceBox(F, cu, h / 2 + 0.02, d + 0.034, lw - 0.03, h - 0.1, 0.012, ajar ? "#5f6a6e" : body));
        for (let v = 0; v < 3; v++) parts.push(faceBox(F, cu, h - 0.22 - v * 0.05, d + 0.044, lw * 0.5, 0.012, 0.012, "#41494c"));
        parts.push(faceBox(F, cu + lw * 0.32, h * 0.52, d + 0.055, 0.025, 0.12, 0.025, "#2e3436"));
        if (R() < 0.5) parts.push(faceBox(F, cu, h - 0.42, d + 0.042, 0.12, 0.06, 0.006, "#e8e2d2"));
      }
      const c = onFace(F, u, h / 2, off);
      return { parts, colliders: [{ p: c, s: F.along === "x" ? [w, h, d] : [d, h, w] }] };
    },
    // a steel shelf unit of archive boxes, standing against the wall (a floor piece with a collider)
    shelf(F, u, R, w = 1.0, h = 1.9, d = 0.4) {
      const off = d / 2 + 0.02, metal = "#7c858a", parts = [];
      for (const du of [-w / 2 + 0.02, w / 2 - 0.02]) for (const dd of [-d / 2 + 0.02, d / 2 - 0.02]) parts.push(faceBox(F, u + du, h / 2, off + dd, 0.03, h, 0.03, metal));
      const levels = [0.06, 0.5, 0.94, 1.38, 1.82];
      for (const ly of levels) parts.push(faceBox(F, u, ly, off, w, 0.025, d, metal));
      for (const ly of levels.slice(0, -1)) {
        let x = -w / 2 + 0.05;
        while (x < w / 2 - 0.3) {
          if (R() < 0.2) { x += 0.18; continue; }
          const bw = Math.min(0.26 + R() * 0.08, w / 2 - 0.045 - x), bh = 0.24 + R() * 0.1, bd = 0.3 + R() * 0.05;
          if (bw < 0.18) break;
          const col = ["#b8925e", "#a8834f", "#3b5f8a", "#c9b48a"][Math.floor(R() * 4)];
          parts.push(faceBox(F, u + x + bw / 2, ly + 0.0125 + bh / 2, off, bw, bh, bd, col));
          x += bw + 0.02;
        }
      }
      const c = onFace(F, u, h / 2, off);
      return { parts, colliders: [{ p: c, s: F.along === "x" ? [w, h, d] : [d, h, w] }] };
    },
  };

  function policeKit({ world, faces, feet, doorFeet, used, seed, add, avoid }) {
    const doors = doorFeet.map((d) => ({ x: d.x, z: d.z }));
    for (const room of Object.keys(world.rooms || {})) {
      const role = roleOfRoom(room);
      const fs_ = faces.filter((F) => F.room === room);
      if (!fs_.length) continue;
      const R = rng(hash32(`${seed}:${room}:police`));
      const sides = { show: world.rooms[room].show || "back", corr: world.rooms[room].corr || null };
      const wall = (id, tier, w, y0, y1, make, extra = {}) => {
        const at = findSpot(fs_, w, y0, y1, feet, used, R, { ...sides, ...extra });
        if (!at) return false;
        const out = make(at.F, at.u, at.dy);
        const parts = Array.isArray(out) ? out : out.parts;
        add({ id: `pk_${room}_${id}`, tier, room, wall: extra.floorDepth ? null : at.F.wall, group: extra.floorDepth ? "floor" : "wall",
          at: onFace(at.F, at.u, (y0 + y1) / 2 + at.dy, 0), parts, colliders: out.colliders,
          need: extra.floorDepth ? null : [w / 2, y0 + at.dy, y1 + at.dy], kitWall: at.F.wall });
        return true;
      };
      const chairs = (id, n = 3) => {
        const w = n * 0.52;
        const at = findSpot(fs_, w, 0, 1.0, feet, used, R, { ...sides, floorDepth: 0.55, avoid, doors });
        if (!at) return;
        const nv = NRM[at.F.n], rot = r3(Math.atan2(nv[0], nv[1]));
        const kits = [];
        for (let i = 0; i < n; i++) {
          const c = onFace(at.F, at.u + (i - (n - 1) / 2) * 0.52, 0, 0.3);
          // one seed for the row: waiting chairs match
          kits.push({ type: "kit_item", item: "furniture", params: { variant: "chair", seed: hash32(`${seed}:${room}:chairs`) & 0xffff }, pos: [c[0], 0, c[2]], rotY: rot, size: [0.45, 0.9, 0.5] });
        }
        add({ id: `pk_${room}_${id}`, tier: "base", room, at: onFace(at.F, at.u, 0, 0.3), kits });
      };
      if (role === "lobby") {
        wall("board", "base", 1.26, 1.08, 2.02, (F, u, dy) => POLICE.noticeBoard(F, u, 1.55 + dy, R), { lift: true });
        wall("wanted", "base", 1.0, 1.28, 1.72, (F, u, dy) => POLICE.wantedRow(F, u, 1.5 + dy, R), { lift: true });
        if ((world.rooms[room].box[1][0] - world.rooms[room].box[0][0]) * (world.rooms[room].box[1][2] - world.rooms[room].box[0][2]) > 40) {
          wall("map", "base", 1.56, 1.05, 2.15, (F, u, dy) => POLICE.map(F, u, 1.6 + dy, R), { lift: true });
        }
        chairs("chairs", 3);
        wall("shelf", "base", 1.0, 0, 1.95, (F, u) => POLICE.shelf(F, u, R), { floorDepth: 0.42, avoid, doors });
      } else if (role === "control") {
        wall("roster", "base", 1.66, 1.0, 2.05, (F, u, dy) => POLICE.roster(F, u, 1.55 + dy, R), { lift: true });
        wall("map", "base", 1.56, 1.05, 2.15, (F, u, dy) => POLICE.map(F, u, 1.6 + dy, R), { lift: true });
        wall("radios", "base", 1.0, 0.9, 1.35, (F, u) => POLICE.radioRack(F, u, 1.05, R));
        wall("shelf", "base", 1.0, 0, 1.95, (F, u) => POLICE.shelf(F, u, R), { floorDepth: 0.42, avoid, doors });
      } else if (role === "corridor") {
        wall("board", "base", 0.96, 1.2, 1.9, (F, u, dy) => POLICE.noticeBoard(F, u, 1.55 + dy, R, 0.9, 0.6), { lift: true });
        wall("wanted", "base", 0.7, 1.28, 1.72, (F, u, dy) => POLICE.wantedRow(F, u, 1.5 + dy, R, 2), { lift: true });
      } else if (role === "lockers") {
        wall("lockers", "base", 2.8, 0, 1.95, (F, u) => POLICE.lockerRow(F, u, R, 6), { floorDepth: 0.5, avoid, doors });
        wall("hooks", "base", 1.15, 1.6, 1.9, (F, u) => POLICE.hooks(F, u, 1.75, R));
        wall("board", "base", 0.96, 1.2, 1.9, (F, u) => POLICE.noticeBoard(F, u, 1.55, R, 0.9, 0.6));
      } else if (role === "cells") {
        for (let i = 0; i < 2; i++) wall(`tally${i}`, "near", 0.5, 0.6, 1.3, (F, u) => [faceDecal(F, u, 0.6 + R() * 0.6, LIFT, 0.5, 0.25, "tally", Math.floor(R() * 4))]);
        wall("rules", "base", 0.3, 1.3, 1.75, (F, u) => [faceDecal(F, u, 1.52, LIFT, 0.24, 0.34, "notice", Math.floor(R() * 4))]);
      } else if (role === "storage") {
        for (let i = 0; i < 3; i++) wall(`shelf${i}`, "base", 1.0, 0, 1.95, (F, u) => POLICE.shelf(F, u, R), { floorDepth: 0.42, avoid, doors });
      }
    }
    // exit pictograms over the doors (one per door, on the first face that holds it)
    const done = new Set();
    for (const d of doorFeet) {
      for (const F of faces) {
        if (done.has(d.id)) break;
        const onLine = F.along === "x" ? Math.abs(d.z - F.line) < 0.45 : Math.abs(d.x - F.line) < 0.45;
        const c = F.along === "x" ? d.x : d.z;
        if (!onLine || c < F.corners[0] || c > F.corners[1] || F.top < 2.75) continue;
        if (!["corridor", "lobby"].includes(roleOfRoom(F.room))) continue;
        done.add(d.id);
        add({ id: `pk_exit_${d.id}`, tier: "base", room: F.room, wall: F.wall, at: onFace(F, c, 2.5, 0),
          parts: [faceBox(F, c, 2.5, 0.025 - 0.004, 0.38, 0.17, 0.05, "#e9ecea"), faceDecal(F, c, 2.5, 0.05 - 0.004 + LIFT, 0.34, 0.14, "exit", 0, { ink: false })] });
      }
    }
  }

  policeKit(ctx);
}
