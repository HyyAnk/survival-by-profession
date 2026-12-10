// Render the 3D portrait + 3 polaroids for an H3 episode's Scorecard & Closed Case-File Card,
// and save h3/ending/meta.json for future sequel [RECAP] / series_open openings.
//
//   node pipeline/h3/ending-stills.mjs <epDir> [--force]
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { ROOT, HF_SNAP, episodeDir, readJson, writeJson, ensureDir, parseArgs, loadConfig } from "../lib/common.mjs";
import { buildH3Episode } from "./build.mjs";

function snapshotFrame(stageDir, atSec, outPng) {
  const videoDir = path.join(stageDir, "video");
  const snapOut = path.join(videoDir, "_ending_snap");
  fs.rmSync(snapOut, { recursive: true, force: true });
  ensureDir(snapOut);
  const r = spawnSync(
    "npx",
    ["--yes", HF_SNAP, "snapshot", ".", "--at", Number(atSec).toFixed(2), "--output", "_ending_snap", "--no-end", "--describe", "false", "--browser-gpu"],
    { cwd: videoDir, shell: true, encoding: "utf8" }
  );
  if (r.status !== 0) throw new Error(`snapshot failed in ${stageDir}: ${(r.stderr || r.stdout || "").slice(-300)}`);
  const files = fs.readdirSync(snapOut).filter((f) => /^frame-.*\.png$/i.test(f)).sort();
  if (!files.length) throw new Error(`no snapshot PNG produced in ${snapOut}`);
  ensureDir(path.dirname(outPng));
  fs.copyFileSync(path.join(snapOut, files[0]), outPng);
  fs.rmSync(snapOut, { recursive: true, force: true });
}

export async function generateH3EndingStills(epDirInput, { force = false } = {}) {
  const epDir = episodeDir(epDirInput);
  const ep = readJson(path.join(epDir, "episode.json"));
  const tl = readJson(path.join(epDir, "timeline.json"), null);
  const cfg = loadConfig();
  const h3Dir = path.join(epDir, "h3");
  const stagesRoot = path.join(h3Dir, "stages");
  if (!fs.existsSync(stagesRoot)) throw new Error(`Missing ${stagesRoot} — run compile first`);

  const stageIds = fs.readdirSync(stagesRoot)
    .filter((d) => fs.existsSync(path.join(stagesRoot, d, "scene.json")))
    .sort();
  if (!stageIds.length) throw new Error(`No compiled stages in ${stagesRoot}`);

  const outDir = ensureDir(path.join(h3Dir, "ending"));
  const picks = [
    stageIds[0],
    stageIds[Math.floor(stageIds.length / 2)],
    stageIds[stageIds.length - 1],
  ];

  // 1) 3 polaroids from early / mid / late stages
  const photos = [];
  for (let i = 0; i < 3; i++) {
    const outPng = path.join(outDir, `pol${i}.png`);
    photos.push(`h3/ending/pol${i}.png`);
    if (!force && fs.existsSync(outPng)) continue;
    const sdir = path.join(stagesRoot, picks[i]);
    const sc = readJson(path.join(sdir, "scene.json"));
    if (!fs.existsSync(path.join(sdir, "video", "index.html"))) {
      await buildH3Episode(sdir, { skipCheck: true });
    }
    const t = Math.max(0.2, Math.min(Number(sc.duration || 4) - 0.2, Number(sc.duration || 4) * 0.45));
    snapshotFrame(sdir, t, outPng);
    console.log(`[H3 ENDING] pol${i} (${picks[i]} @${t.toFixed(2)}s) -> ${outPng}`);
  }

  // 2) Portrait of "you" from the last stage
  const portraitPng = path.join(outDir, "portrait.png");
  if (force || !fs.existsSync(portraitPng)) {
    const lastDir = path.join(stagesRoot, picks[2]);
    const tmpStage = path.join(outDir, "_portrait_stage");
    fs.rmSync(tmpStage, { recursive: true, force: true });
    ensureDir(tmpStage);
    fs.copyFileSync(path.join(lastDir, "world.json"), path.join(tmpStage, "world.json"));
    fs.copyFileSync(path.join(lastDir, "cast.json"), path.join(tmpStage, "cast.json"));
    if (fs.existsSync(path.join(lastDir, "textures"))) {
      fs.cpSync(path.join(lastDir, "textures"), path.join(tmpStage, "textures"), { recursive: true });
    }
    const srcScene = readJson(path.join(lastDir, "scene.json"));
    const lastT = Math.max(0, Number(srcScene.duration || 2) - 0.4);
    const heroSpec = srcScene.actors?.you || Object.values(srcScene.actors || {})[0];
    const portraitScene = {
      title: "Portrait",
      duration: 1.0,
      primaryShooter: srcScene.primaryShooter || "you",
      audio: {},
      foley: false,
      camera: {
        fov: 42,
        shots: [
          {
            t0: 0,
            t1: 1.0,
            frame: { on: "you", size: "close", from: 14 },
            follow: "still",
            ...(srcScene.camera?.shots?.[srcScene.camera.shots.length - 1]?.cut
              ? { cut: srcScene.camera.shots[srcScene.camera.shots.length - 1].cut }
              : {}),
          },
        ],
      },
      actors: {
        you: {
          ...heroSpec,
          showAt: 0,
          hideAt: null,
          motion: heroSpec?.motion
            ? { start: { ...heroSpec.motion.start, yaw: 0 }, segs: [{ t0: 0, clip: "idle_alert" }] }
            : undefined,
          tracks: heroSpec?.tracks ? [{ ...heroSpec.tracks[heroSpec.tracks.length - 1], yaw: 0, t0: 0, t1: 1 }] : undefined,
        },
      },
    };
    writeJson(path.join(tmpStage, "scene.json"), portraitScene);
    try {
      await buildH3Episode(tmpStage, { skipCheck: true });
      snapshotFrame(tmpStage, 0.3, portraitPng);
      console.log(`[H3 ENDING] portrait (${picks[2]} @${lastT.toFixed(1)}s) -> ${portraitPng}`);
    } finally {
      try { fs.rmSync(tmpStage, { recursive: true, force: true, maxRetries: 6, retryDelay: 200 }); } catch {}
    }
  }

  // 3) Save meta.json for sequel prevFileCard()
  const narr = (tl?.entries || []).filter((e) => e.kind === "narration");
  const line = [...narr].reverse().find((e) => /(^|\s)file closed\.?$/i.test(String(e.text || "").trim()));
  const total = tl?.duration ?? 0;
  const lead = Number(cfg.edit?.file_card_lead_s ?? 2.2);
  const fcStart = line ? Math.max(0, line.start - lead) : Math.max(0, total - 6.4);
  const meta = {
    episode_id: ep.episode_id,
    portrait: "h3/ending/portrait.png",
    photos,
    total,
    fileclosed: {
      start: +fcStart.toFixed(3),
      duration: +Math.max(3.0, total - fcStart).toFixed(3),
      stampAt: +((line ? line.end - fcStart : 1.0) + 0.08).toFixed(3),
    },
  };
  writeJson(path.join(outDir, "meta.json"), meta);
  return meta;
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))) {
  const args = parseArgs();
  const target = args._[0];
  if (!target) {
    console.error("Usage: node pipeline/h3/ending-stills.mjs <epDir> [--force]");
    process.exit(1);
  }
  await generateH3EndingStills(target, { force: !!args.force });
}
