#!/usr/bin/env bash
# Render progress reporter (owner 2026-10-24): prints one line every INTERVAL s with the render % and the time left, read from
# a render log; exits (with a final line) when the render ends or fails. Segmented capture (HF_SEGMENTED_CAPTURE) renders
# several segments at once, so progress = the frames streamed in every segment seen so far.
#   bash pipeline/render-progress.sh <render log> [start epoch s] [interval s]
LOG="$1"; START="${2:-$(date +%s)}"; INTERVAL="${3:-600}"; last=0
while true; do
  if grep -aqE "Render failed|✗ node .*render" "$LOG" 2>/dev/null; then
    echo "RENDER FAILED: $(grep -aE 'stalled|Error:|✗' "$LOG" | tail -1 | cut -c1-220)"; exit 1; fi
  if grep -aqE "done: render" "$LOG" 2>/dev/null; then
    echo "RENDER DONE after $(( ($(date +%s) - START) / 60 )) min"; exit 0; fi
  now=$(date +%s)
  if [ $((now - last)) -ge "$INTERVAL" ]; then
    last=$now
    grep -aoE "Streaming frame [0-9]+/[0-9]+( \(segment [0-9]+/[0-9]+\))?|@hf-progress \{[^}]*\}" "$LOG" 2>/dev/null | node -e '
      const [start, now] = process.argv.slice(1).map(Number); let s = "";
      process.stdin.on("data", (d) => (s += d)).on("end", () => {
        const el = (now - start) / 60, segMax = {}; let total = 0, nseg = 0, code = "", last = null;
        for (const ln of s.split("\n")) {
          let m = ln.match(/Streaming frame (\d+)\/(\d+)(?: \(segment (\d+)\/(\d+)\))?/);
          if (m) { total = +m[2]; const k = m[3] ? +m[3] : 1; nseg = m[4] ? +m[4] : 1; segMax[k] = Math.max(segMax[k] || 0, +m[1]); continue; }
          m = ln.match(/\{.*\}/); if (m) { try { last = JSON.parse(m[0]); code = last.code; } catch {} }
        }
        let f;
        if (code === "encode") f = 0.93 + 0.04 * (last.done / (last.total || 1));
        else if (code === "assemble" || code === "audio" || code === "mux") f = 0.98;
        else if (total) { const len = Math.ceil(total / nseg); let done = 0; for (const k in segMax) done += Math.min(len, Math.max(0, segMax[k] - (k - 1) * len)); f = 0.93 * done / total; }
        else f = 0;
        if (!f) { console.log(`Render starting · elapsed ${Math.round(el)} min`); return; }
        f = Math.min(0.999, f); const left = el * (1 - f) / f, h = Math.floor(left / 60), mi = Math.round(left % 60);
        const segs = nseg > 1 ? `, ${Object.keys(segMax).length}/${nseg} segments started` : "";
        console.log(`Render ${Math.round(f * 100)}% (${code || "capture"}${segs}) · elapsed ${Math.round(el)} min · ~${h ? h + " h " : ""}${mi} min left`);
      });' "$START" "$now"
  fi
  sleep 30
done
