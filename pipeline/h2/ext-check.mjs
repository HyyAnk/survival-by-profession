// H2 — plate margin check (2026-11-23 debt pass; backlog "plate-extend / h2-merge should verify plates_meta.ext against the real
// __ext.jpg margins — a reused scalar stretched plates", H2-E018 v05). For every plate with `plates_meta.ext` ([left, top, right, bottom]
// fractions of the plate, or one number) the painted margin image must be the plate grown by exactly those fractions:
//   __ext.jpg width  ≈ plate width  × (1 + left + right),  height ≈ plate height × (1 + top + bottom)
// and the stage then draws the plate where it was measured. A mismatch (> 1.5 %, or an ext without an __ext.jpg / an __ext.jpg without ext)
// is printed; exit 1 when any plate fails (a different scale per axis); a uniform scale ≠ 1 is a warning (a resized file, or margins wrong
// by the same factor on every side).   node pipeline/h2/ext-check.mjs <episode dir> [--quiet]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readJson, parseArgs } from "../lib/common.mjs";

export function jpegSize(file) {
  const b = fs.readFileSync(file); let i = 2;
  while (i < b.length) {
    if (b[i] !== 0xff) { i++; continue; }
    const mk = b[i + 1], len = b.readUInt16BE(i + 2);
    if (mk >= 0xc0 && mk <= 0xcf && mk !== 0xc4 && mk !== 0xc8 && mk !== 0xcc) return { w: b.readUInt16BE(i + 7), h: b.readUInt16BE(i + 5) };
    i += 2 + len;
  }
  return null;
}
const imgSize = (f) => { if (!fs.existsSync(f)) return null; if (/\.png$/i.test(f)) { const b = fs.readFileSync(f); return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) }; } return jpegSize(f); };
const plateFile = (dir, id) => ["jpg", "png", "jpeg"].map((e) => path.join(dir, "h2", "plates", `${id}.${e}`)).find((f) => fs.existsSync(f));

export function checkExt(dir) {
  const meta = readJson(path.join(dir, "h2", "plates_meta.json"), {}), out = [];
  const ids = new Set([...Object.keys(meta).filter((k) => meta[k] && meta[k].ext != null), ...fs.readdirSync(path.join(dir, "h2", "plates")).filter((f) => /__ext\.(jpg|png)$/.test(f)).map((f) => f.replace(/__ext\.(jpg|png)$/, ""))]);
  for (const id of [...ids].sort()) {
    const m = meta[id] && meta[id].ext, e = m == null ? null : Array.isArray(m) ? m.map(Number) : [m, m, m, m].map(Number);
    const pf = plateFile(dir, id), ef = ["jpg", "png"].map((x) => path.join(dir, "h2", "plates", `${id}__ext.${x}`)).find((f) => fs.existsSync(f));
    if (!pf) { out.push({ id, bad: true, msg: "no plate image" }); continue; }
    if (e && !ef) { out.push({ id, bad: true, msg: `ext ${JSON.stringify(m)} but no ${id}__ext.jpg` }); continue; }
    if (!e && ef) { out.push({ id, bad: false, msg: `${path.basename(ef)} exists but plates_meta has no ext (unused)` }); continue; }
    const P = imgSize(pf), E = imgSize(ef), wantW = P.w * (1 + e[0] + e[2]), wantH = P.h * (1 + e[1] + e[3]);
    const kw = E.w / wantW, kh = E.h / wantH, skew = Math.abs(kw / kh - 1), off = Math.abs(kw - 1);
    // the stage draws the margin image into the box the fractions give: a UNIFORM resize draws right; a different scale per axis = the
    // margins in plates_meta are not the painted ones (error); a uniform scale ≠ 1 is either a resized file or margins wrong by the same
    // factor on every side — a warning: look at the plate in a shot
    const bad = skew > 0.015, warnU = !bad && off > 0.015;
    out.push({ id, bad, warn: warnU, msg: `plate ${P.w}×${P.h} · ext ${JSON.stringify(e)} → want ${Math.round(wantW)}×${Math.round(wantH)} · image ${E.w}×${E.h} (× ${kw.toFixed(3)} / × ${kh.toFixed(3)})${bad ? " — the margins do not match the image" : warnU ? " — a uniform resize (fine) or margins wrong by the same factor: look" : ""}` });
  }
  return out;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = parseArgs(), dir = path.resolve(args._[0]);
  const rows = checkExt(dir), bad = rows.filter((r) => r.bad);
  for (const r of rows) if (r.bad || r.warn || !args.quiet) console.log(`${r.bad ? "✗" : r.warn ? "!" : "✓"} ${r.id}: ${r.msg}`);
  console.log(`ext-check: ${rows.length} plates with a margin · ${bad.length} wrong · ${rows.filter((r) => r.warn).length} to look at`);
  process.exit(bad.length ? 1 : 0);
}
