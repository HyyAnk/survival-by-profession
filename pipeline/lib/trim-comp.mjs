// A time window of a built HyperFrames project as its own composition (shared by render-chunks.mjs and render-patch.mjs).
// trimmed(t0, len) = index.html cut to [t0, t0 + len): hosts and main-level clips/tweens shifted, those outside dropped, a
// segment that began earlier replaced by a shifted copy (shiftedSegment); picture only (no <audio>) — or audioOnly: the
// full timeline, only <audio>. Files are written into the project as <prefix>*.html (and compositions/<prefix>*.html).
import fs from "node:fs";
import path from "node:path";

export const fix = (v) => (Math.abs(v) < 5e-10 ? 0 : v).toFixed(9).replace(/\.?0+$/, "");

export function makeTrimmer(SRC, prefix = "_chunk_") {
  const index = fs.readFileSync(path.join(SRC, "index.html"), "utf8");
  const written = new Set();
  const comp = (name, html) => {
    const f = path.join(SRC, name);
    fs.writeFileSync(f, html);
    written.add(f);
    return f;
  };
  /** A copy of a segment composition that starts `o` s into it: its clips move by −o (cut at 0; gone ones parked after
   *  the end, H2Stage still finds them) and its timeline is driven through tl.tweenFromTo(o, o + len). */
  function shiftedSegment(file, id, o, len) {
    let h = fs.readFileSync(path.join(SRC, file), "utf8");
    h = h.replace(/<div\b[^>]*>/g, (tag) => {
      if (new RegExp(`data-composition-id="${id}"`).test(tag)) return tag.replace(/data-duration="[^"]*"/, `data-duration="${fix(len)}"`);
      if (!/\bclass="(?:[^"]*\s)?clip(?:\s[^"]*)?"/.test(tag) || !/data-start="/.test(tag)) return tag;
      const s = Number(tag.match(/data-start="([^"]*)"/)[1]), d = Number(tag.match(/data-duration="([^"]*)"/)?.[1] ?? 0);
      if (s + d <= o) return tag.replace(/data-start="[^"]*"/, `data-start="${fix(len + 10)}"`);
      if (s >= o) return tag.replace(/data-start="[^"]*"/, `data-start="${fix(s - o)}"`);
      return tag.replace(/data-start="[^"]*"/, 'data-start="0"').replace(/data-duration="[^"]*"/, `data-duration="${fix(s + d - o)}"`);
    });
    const reg = `window.__timelines["${id}"] = tl;`;
    if (!h.includes(reg)) throw new Error(`${file}: no \`${reg}\` line — cannot shift this segment`);
    h = h.replace(reg, `const __patch = gsap.timeline({ paused: true });\n        __patch.add(tl.tweenFromTo(${fix(o)}, ${fix(o + len)}, { ease: "none" }), 0);\n        window.__timelines["${id}"] = __patch;`);
    return h;
  }
  function trimmed(t0, len, audioOnly = false, tag = "") {
    let h = index.replace(/(<div\b[^>]*data-composition-id="main"[^>]*data-duration=")([^"]*)(")/, (m, a, v, b) => a + (audioOnly ? v : fix(len)) + b);
    const dropped = new Set();
    h = h.replace(/<div\b[^>]*\bdata-start="[^"]*"[^>]*>(?:\s*<\/div>)?/g, (el) => {
      if (/data-composition-id="main"/.test(el)) return el;
      const s = Number(el.match(/data-start="([^"]*)"/)[1]), d = Number(el.match(/data-duration="([^"]*)"/)?.[1] ?? Infinity);
      const id = el.match(/\bid="([^"]*)"/)?.[1];
      if (audioOnly || s + d <= t0 || s >= t0 + len) {
        if (id) dropped.add(id);
        return "";
      }
      const src = el.match(/data-composition-src="([^"]*)"/)?.[1];
      if (src && s < t0) {
        const cid = el.match(/data-composition-id="([^"]*)"/)[1];
        const name = `compositions/${prefix}${tag}${cid}.html`;
        const l = Math.min(s + d, t0 + len) - t0;
        comp(name, shiftedSegment(src, cid, t0 - s, l));
        return el.replace(src, name).replace(/data-start="[^"]*"/, 'data-start="0"').replace(/data-duration="[^"]*"/, `data-duration="${fix(l)}"`);
      }
      if (!src && s < t0) {
        // a main-level clip (fade) that began before the window: start it at 0, shortened
        return el.replace(/data-start="[^"]*"/, 'data-start="0"').replace(/data-duration="[^"]*"/, `data-duration="${fix(s + d - t0)}"`);
      }
      return el.replace(/data-start="[^"]*"/, `data-start="${fix(s - t0)}"`);
    });
    if (!audioOnly) h = h.replace(/<audio\b[^>]*>(?:\s*<\/audio>)?/g, "");
    h = h.replace(/^(\s*tl\.\w+\(\s*"#([\w-]+)"[^\n]*,\s*)([-\d.]+)(\s*\);\s*)$/gm, (m, a, id, pos, b) => (dropped.has(id) ? "" : a + fix(Number(pos) - t0) + b));
    return h;
  }
  const cleanup = () => {
    for (const f of written) fs.rmSync(f, { force: true });
    written.clear();
  };
  return { index, comp, trimmed, cleanup };
}
