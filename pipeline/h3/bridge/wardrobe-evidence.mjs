import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { isDeepStrictEqual } from "node:util";
import { verifyDemoEngine } from "../demo-source.mjs";

const places = ["s01_kitchen", "s02_street", "s03_kitchen"];
const read = file => JSON.parse(fs.readFileSync(file, "utf8"));

function fingerprint(base, files) {
  const hash = createHash("sha256"), buffer = Buffer.allocUnsafe(1024 * 1024);
  for (const file of files) {
    const fd = fs.openSync(path.join(base, file), "r");
    try {
      const fileHash = createHash("sha256");
      let n = fs.readSync(fd, buffer);
      if (!n) throw new Error("Empty wardrobe evidence " + file);
      for (; n; n = fs.readSync(fd, buffer)) fileHash.update(buffer.subarray(0, n));
      hash.update(file).update("\0").update(fileHash.digest());
    } finally {
      fs.closeSync(fd);
    }
  }
  return hash.digest("hex");
}

export function wardrobeSource(root) {
  const modules = ["compile-scene", "compile/hat-motion", "compile/hat-continuity", "compile/wardrobe-qa",
    "compile/wardrobe-progression", "compile/wardrobe-cues", "compile/film-view", "pilot/wardrobe-story",
    "part/prepare", "part/characters", "part/rooms", "pilot/wardrobe-direction", "pilot/wardrobe-proof", "pilot/wardrobe-demo"];
  return fingerprint(root, modules.map(file => "pipeline/h3/" + file + ".mjs"));
}

export function wardrobeDigest(dir) {
  const takes = places.flatMap(id => ["scene", "cast", "world"].map(name => "video/assets/places/" + id + "/" + name + ".json"));
  return fingerprint(dir, ["source/compile_report.json", "clock.json", "video/index.html", "renders/demo.mp4", ...takes]);
}

export function wardrobeEvidence(root) {
  const base = path.join(root, "episodes");
  if (!fs.existsSync(base)) return;
  try {
    const files = fs.readdirSync(base, { withFileTypes: true })
      .filter(d => d.isDirectory() && d.name.startsWith("_h3_demo_wardrobe-"))
      .map(d => path.join(base, d.name, "demo.json")).filter(f => fs.existsSync(f));
    const file = files.sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs)[0];
    if (!file) return;
    const dir = path.dirname(file), demo = read(file);
    const expected = [
      { scene: 1, releases: ["police", "chef", "pilot"], resting: 0, checks: 5, samples: 15 },
      { scene: 2, releases: [], resting: 0, checks: 0, samples: 0 },
      { scene: 3, releases: ["fire"], resting: 3, checks: 2, samples: 6 },
    ];
    if (demo.preview !== "h3-wardrobe/1" || demo.media?.hasAudio !== true || demo.media.ok !== true ||
        !(demo.duration > 0) || demo.media.frames !== Math.ceil(demo.duration * 30 - 1e-6) ||
        demo.media.size !== fs.statSync(path.join(dir, "renders/demo.mp4")).size ||
        !isDeepStrictEqual(demo.scenes, expected) || demo.sourceHash !== wardrobeSource(root) ||
        demo.digest !== wardrobeDigest(dir) ||
        demo.engine !== verifyDemoEngine(path.join(root, "channel/h3/engine"), path.join(dir, "video/assets/h3")))
      return;
    const report = read(path.join(dir, "source/compile_report.json"));
    if (report.episode !== "H3-E999" || !isDeepStrictEqual(report.stages.map(s => s.kept ? null : s.id), places) ||
        !isDeepStrictEqual(report.stages.map(s => s.part), [1, 1, 2]) ||
        Math.abs(report.stages[2].end - demo.duration) > .001) return;
    return { source: path.relative(root, file), engine: demo.engine, preview: demo.preview, verified: { wardrobe: true } };
  } catch {
    // An incomplete or stale local run must never promote the compiler capability.
    return;
  }
}
