// Channel anchors — the reference images every episode is built from (style, worlds, creatures).
//
//   node pipeline/anchors.mjs                      # generate missing anchors (1 variant each)
//   node pipeline/anchors.mjs --only style_A --variants 4
//   node pipeline/anchors.mjs --pick style_A=2     # promote style_A_v2.jpg to style_A.jpg
import fs from "node:fs";
import path from "node:path";
import { CHANNEL_DIR, readJson, writeJson, parseArgs, pool, loadConfig, log, sha } from "./lib/common.mjs";
import { generateImage, laneCount } from "./lib/imgstudio.mjs";
import { style, STYLE_REF_NOTE } from "./lib/prompt.mjs";

const args = parseArgs();
const dir = path.join(CHANNEL_DIR, "style", "anchors");
fs.mkdirSync(dir, { recursive: true });
const def = readJson(path.join(CHANNEL_DIR, "style", "anchors.json")).anchors;
const ledgerPath = path.join(dir, "ledger.json");
const ledger = readJson(ledgerPath, {});

if (args.pick) {
  for (const p of String(args.pick).split(",")) {
    const [id, n] = p.split("=");
    fs.copyFileSync(path.join(dir, `${id}_v${n}.jpg`), path.join(dir, `${id}.jpg`));
    ledger[id] = { ...(ledger[id] || {}), picked: Number(n), picked_at: new Date().toISOString() };
    log(`picked ${id}_v${n}.jpg → ${id}.jpg`);
  }
  writeJson(ledgerPath, ledger);
  process.exit(0);
}

const only = args.only ? new Set(String(args.only).split(",")) : null;
const variants = Number(args.variants || 1);
const conc = laneCount();

function promptFor(a) {
  const w = a.world ? style.worlds[a.world] : null;
  const body = a.prompt === "@world.establishing" ? `Scene: ${w.establishing}` : a.prompt;
  return [
    style.prefix,
    w && !a.sheet ? w.look : "",
    body,
    a.sheet ? "" : style.suffix,
    a.refs.length ? STYLE_REF_NOTE : "",
  ]
    .filter(Boolean)
    .join("\n");
}

// Resolve in dependency order: anchors whose refs already exist go first.
const pending = def.filter((a) => (!only || only.has(a.id)) && (args.force || only || !fs.existsSync(path.join(dir, `${a.id}.jpg`))));
const done = new Set(def.filter((a) => fs.existsSync(path.join(dir, `${a.id}.jpg`))).map((a) => a.id));
let total = 0;
while (pending.length) {
  const ready = pending.filter((a) => a.refs.every((r) => done.has(r)));
  if (!ready.length) {
    log(`Blocked: ${pending.map((a) => a.id).join(", ")} need refs that do not exist yet (pick a variant first).`);
    break;
  }
  const jobs = [];
  for (const a of ready) for (let v = 1; v <= variants; v++) jobs.push({ a, v });
  await pool(jobs, conc, async ({ a, v }) => {
    const prompt = promptFor(a);
    const out = variants > 1 ? path.join(dir, `${a.id}_v${v}.jpg`) : path.join(dir, `${a.id}.jpg`);
    const refs = a.refs.map((r) => path.join(dir, `${r}.jpg`));
    const r = await generateImage({ prompt, refs, outPath: out, idemBase: `sbp-anchor-${a.id}-${sha(prompt + refs.join(), 10)}-v${v}` });
    if (r.ok) {
      total += r.cost_vnd;
      ledger[`${a.id}${variants > 1 ? `_v${v}` : ""}`] = { prompt, refs: a.refs, provider: r.provider, cost_vnd: r.cost_vnd, at: new Date().toISOString() };
      log(`✓ ${path.basename(out)} (${r.provider}, ${r.cost_vnd}đ)`);
    } else log(`✗ ${a.id} v${v}: ${r.reasons.join(" | ")}`);
  });
  for (const a of ready) {
    pending.splice(pending.indexOf(a), 1);
    if (fs.existsSync(path.join(dir, `${a.id}.jpg`))) done.add(a.id);
  }
}
writeJson(ledgerPath, ledger);
log(`anchors done · spent ${total}đ`);
