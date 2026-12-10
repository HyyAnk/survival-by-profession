// Breath pauses inside one narration line (voice/lines/<id>.wav), used by plan.mjs to cut a long
// sentence where the narrator breathes ("You haul the cart out, | swing it across the aisle, | …")
// instead of halving it mid-word. Reads PCM16 / float32 mono or stereo WAV, no dependencies.
import fs from "node:fs";

export function readWav(file) {
  const b = fs.readFileSync(file);
  if (b.toString("ascii", 0, 4) !== "RIFF" || b.toString("ascii", 8, 12) !== "WAVE") return null;
  let fmt = null;
  let off = 12;
  while (off + 8 <= b.length) {
    const id = b.toString("ascii", off, off + 4);
    const size = b.readUInt32LE(off + 4);
    const body = off + 8;
    if (id === "fmt ") fmt = { format: b.readUInt16LE(body), channels: b.readUInt16LE(body + 2), sr: b.readUInt32LE(body + 4), bits: b.readUInt16LE(body + 14) };
    if (id === "data" && fmt) {
      const bytes = fmt.bits / 8;
      const n = Math.floor(Math.min(size, b.length - body) / (bytes * fmt.channels));
      const x = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        const p = body + i * bytes * fmt.channels; // first channel is enough to hear a breath
        x[i] = fmt.format === 3 ? b.readFloatLE(p) : fmt.bits === 16 ? b.readInt16LE(p) / 32768 : 0;
      }
      return { sr: fmt.sr, x };
    }
    off = body + size + (size % 2);
  }
  return null;
}

/** Silent gaps inside a line: [{at, len}] in seconds from the start of the line file (mid-point of each gap). */
export function linePauses(file, { minGap = 0.09, frame = 0.01 } = {}) {
  if (!fs.existsSync(file)) return [];
  const w = readWav(file);
  if (!w) return [];
  const hop = Math.max(1, Math.round(w.sr * frame));
  const rms = [];
  for (let i = 0; i + hop <= w.x.length; i += hop) {
    let s = 0;
    for (let j = i; j < i + hop; j++) s += w.x[j] * w.x[j];
    rms.push(Math.sqrt(s / hop));
  }
  const sorted = [...rms].sort((a, b) => a - b);
  const loud = sorted[Math.floor(sorted.length * 0.9)] || 0;
  const thr = Math.max(0.004, loud * 0.07);
  const out = [];
  let run = -1;
  for (let k = 0; k <= rms.length; k++) {
    const quiet = k < rms.length && rms[k] < thr;
    if (quiet && run < 0) run = k;
    if (!quiet && run >= 0) {
      const len = (k - run) * frame;
      // ignore the trimmed head/tail of the file
      if (len >= minGap && run > 0 && k < rms.length) out.push({ at: +(((run + k) / 2) * frame).toFixed(3), len: +len.toFixed(3) });
      run = -1;
    }
  }
  return out;
}

/**
 * Clause breakpoints of a sentence: positions after , ; : — or before " and "/" but "/" then " that follow a comma-free
 * stretch. Each one gets an estimated time (character share of the line) snapped to a real pause when one is near.
 * Returns [{t (s from line start), text_before, text_after, snapped}] sorted by time.
 */
export function clauseBreaks(text, dur, pauses, { snap = 0.7 } = {}) {
  const marks = [];
  const re = /[,;:—–]\s+|\s+-\s+/g;
  let m;
  while ((m = re.exec(text))) marks.push(m.index + m[0].length);
  const breaks = [];
  for (const at of marks) {
    if (at < 6 || at > text.length - 6) continue;
    const est = (at / text.length) * dur;
    let best = null;
    for (const p of pauses) if (Math.abs(p.at - est) <= snap && (!best || Math.abs(p.at - est) < Math.abs(best.at - est))) best = p;
    breaks.push({ t: best ? best.at : est, snapped: !!best, at, before: text.slice(0, at).trim(), after: text.slice(at).trim() });
  }
  // two text marks snapping to the same pause: keep the closer one
  return breaks.filter((b, i) => !breaks.some((o, j) => j !== i && o.snapped && b.snapped && o.t === b.t && j < i)).sort((a, b) => a.t - b.t);
}
