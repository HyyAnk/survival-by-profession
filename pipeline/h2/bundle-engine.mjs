// H2 — deterministic zero-dependency engine bundler (Gói 3, 2026-11-22).
// Concatenates modular source files in `channel/h2/src/rig/` → `channel/h2/rig.js`
// and `channel/h2/src/stage/` → `channel/h2/stage.js`, keeping classic browser IIFE
// compatibility (build.mjs, preview.mjs, HyperFrames) and Node VM compatibility
// (engine-node.mjs, regress.mjs, validate.mjs) with zero runtime overhead.
//
// Usage:
//   node pipeline/h2/bundle-engine.mjs            # rebuild rig.js & stage.js + syntax check
//   node pipeline/h2/bundle-engine.mjs --check    # verify dist matches src byte-for-byte (exit 1 if stale)
//   node pipeline/h2/bundle-engine.mjs --stats    # print module breakdown (lines & KB)
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { CHANNEL_DIR, parseArgs } from "../lib/common.mjs";

const H2_DIR = path.join(CHANNEL_DIR, "h2");
const SRC_ROOT = path.join(H2_DIR, "src");
const args = parseArgs();
const TARGETS = [
  { name: "rig", srcDir: path.join(SRC_ROOT, "rig"), outFile: path.join(H2_DIR, "rig.js") },
  { name: "stage", srcDir: path.join(SRC_ROOT, "stage"), outFile: path.join(H2_DIR, "stage.js") },
];

const sha = (s) => crypto.createHash("sha1").update(s).digest("hex").slice(0, 12);

export function assembleTarget({ srcDir }) {
  const manifestPath = path.join(srcDir, "manifest.json");
  if (!fs.existsSync(manifestPath)) throw new Error(`Missing manifest: ${manifestPath}`);
  const mf = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  // Always LF (2026-11-23): editors / agents on Windows wrote some modules CRLF and others LF, so the dist carried mixed
  // line endings. Every source is read through lf(); a CRLF inside a template literal is LF to JS anyway (same code).
  const eol = "\n";
  const lf = (s) => s.replace(/\r\n?/g, "\n");
  const read = (p) => lf(fs.readFileSync(p, "utf8"));
  const parts = [];
  const stats = [];

  if (mf.header) {
    const hp = path.join(srcDir, mf.header);
    const h = read(hp);
    parts.push(h);
    stats.push({ file: mf.header, lines: h.split(/\r?\n/).length, bytes: Buffer.byteLength(h, "utf8") });
  }
  // Modules NOT in the manifest (infra pass 2026-11-24): every `<digits>…` .js file of the folder that the manifest does not
  // list is appended after the listed ones, in file-name order. A new pass drops its module in (a prefix that sorts last, e.g.
  // 99t_<pass>.js) and never edits manifest.json — two sessions appending to its last line was a conflict on every merge.
  // The manifest keeps the order of the modules it lists (that order is not alphabetical and must not change).
  const listed = new Set(mf.modules);
  const extra = fs.readdirSync(srcDir).filter((f) => /^\d.*\.js$/.test(f) && !listed.has(f)).sort();
  for (const mod of [...mf.modules, ...extra]) {
    const mp = path.join(srcDir, mod);
    const body = read(mp);
    parts.push(body);
    stats.push({ file: mod, lines: body.split(/\r?\n/).length, bytes: Buffer.byteLength(body, "utf8") });
  }
  if (mf.footer) {
    const fp = path.join(srcDir, mf.footer);
    const f = read(fp);
    parts.push(f);
    stats.push({ file: mf.footer, lines: f.split(/\r?\n/).length, bytes: Buffer.byteLength(f, "utf8") });
  }
  const joined = parts.join(eol);
  return { code: joined, stats, hash: sha(joined), extra };
}

function main() {
  const t0 = Date.now();
  let stale = 0;
  for (const T of TARGETS) {
    if (!fs.existsSync(path.join(T.srcDir, "manifest.json"))) {
      console.error(`bundle-engine: missing ${T.srcDir}/manifest.json`);
      process.exit(1);
    }
    const res = assembleTarget(T);
    const cur = fs.existsSync(T.outFile) ? fs.readFileSync(T.outFile, "utf8") : "";
    const curHash = sha(cur);

    if (args.stats) {
      console.log(`\n=== ${T.name} (${res.stats.length} files, ${res.code.split(/\r?\n/).length} lines, ${(Buffer.byteLength(res.code) / 1024).toFixed(1)} KB, sha1:${res.hash}) ===`);
      for (const s of res.stats) {
        console.log(`  ${s.file.padEnd(32)} ${String(s.lines).padStart(6)} lines  ${(s.bytes / 1024).toFixed(1).padStart(7)} KB`);
      }
    }

    if (args.check) {
      if (cur !== res.code) {
        console.error(`STALE: channel/h2/${T.name}.js (dist=${curHash} != src=${res.hash}) → run: node pipeline/h2/bundle-engine.mjs`);
        stale++;
      } else {
        console.log(`OK: channel/h2/${T.name}.js matches src/${T.name}/ (${res.stats.length} files, sha1:${res.hash})`);
      }
    } else {
      if (cur !== res.code) {
        fs.writeFileSync(T.outFile, res.code, "utf8");
      }
      const chk = spawnSync(process.execPath, ["--check", T.outFile], { encoding: "utf8" });
      if (chk.status !== 0) {
        console.error(`SYNTAX ERROR in ${T.outFile}:\n${chk.stderr}`);
        process.exit(1);
      }
      console.log(`built channel/h2/${T.name}.js (${res.stats.length} modules${res.extra.length ? ` — ${res.extra.length} not in the manifest, appended by name: ${res.extra.join(", ")}` : ""}, ${res.code.split(/\r?\n/).length} lines, sha1:${res.hash})${cur === res.code ? " [unchanged]" : ""}`);
    }
  }
  if (!args.stats) {
    const here = path.dirname(fileURLToPath(import.meta.url));
    const ml = spawnSync(process.execPath, [path.join(here, "motion-level.mjs"), "check"], { encoding: "utf8" });
    process.stdout.write(ml.stdout || ""); process.stderr.write(ml.stderr || "");
    if (ml.status !== 0) process.exit(1);
    if (!args.check) {
      const wc = spawnSync(process.execPath, [path.join(here, "weapon-check.mjs")], { encoding: "utf8" });
      process.stdout.write(wc.stdout || ""); process.stderr.write(wc.stderr || "");
      if (wc.status !== 0) process.exit(1);
    }
  }
  if (args.check && stale) process.exit(1);
  if (!args.check && !args.stats) console.log(`bundle-engine: done in ${Date.now() - t0} ms`);
}

if (import.meta.url === `file:///${process.argv[1].replace(/\\/g, "/")}` || process.argv[1]?.endsWith("bundle-engine.mjs")) {
  main();
}
