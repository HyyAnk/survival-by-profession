// Parsers for the assembled upload notes (renders/<id>_youtube.md, renders/<id>_shorts.md) — the exact text that gets
// pasted on YouTube. Used by the dashboard (display) and youtube.mjs (API upload), so both always send the same words.

const block = (txt) => txt?.match(/```[^\n]*\n([\s\S]*?)\n```/)?.[1] ?? null;
const section = (md, head) => md.split(/^## /m).find((s) => s.startsWith(head)) || "";

/** renders/<id>_youtube.md → titles, description, tags, chapters. */
export function parseYoutubeMd(md) {
  if (!md) return null;
  const titles = [...section(md, "Title").matchAll(/^\d+\.\s+(.+?)\s{2}\((\d+)\)(\s+←.*)?$/gm)].map((m) => ({ text: m[1], formula: !!m[3] }));
  const description = block(section(md, "Description"));
  const tags = block(section(md, "Tags"));
  const chapters = [];
  const ch = description?.split(/Chapters\s*\n/)[1];
  if (ch) for (const line of ch.split("\n")) {
    const m = line.match(/^(\d+):(\d\d)\s+(.+)$/);
    if (!m) break;
    chapters.push({ t: Number(m[1]) * 60 + Number(m[2]), label: m[3] });
  }
  return {
    length: md.match(/\*\*Length:\*\*\s*([\d:]+)/)?.[1] || null,
    scores: md.match(/\*\*Scores:\*\*\s*(.+)/)?.[1] || null,
    titles, description, tags, chapters,
  };
}

/** renders/<id>_shorts.md → one entry per Short (story-wide part number, file, title, cover, description). */
export function parseShortsMd(md) {
  if (!md) return [];
  return md.split(/^## Part /m).slice(1).map((s) => {
    const head = s.match(/^(\d+)\s*·\s*(.+)/);
    const file = s.match(/File:\s*`([^`]+)`\s*·\s*(\d+(?:\.\d+)?)\s*s(?:\s*·\s*([\d.]+)–([\d.]+)\s*s)?/);
    return {
      part: Number(head?.[1]),
      name: head?.[2]?.trim(),
      file: file?.[1] || null,
      local: Number(file?.[1]?.match(/_part(\d+)\.mp4$/)?.[1] || 0),
      seconds: file ? Number(file[2]) : null,
      from: file?.[3] ? Number(file[3]) : null,
      to: file?.[4] ? Number(file[4]) : null,
      speed: s.match(/plays at ×([\d.]+)/)?.[1] || null,
      title: s.match(/Title \(\d+\/100\):\s*\*\*(.+?)\*\*/)?.[1] || null,
      cover: s.match(/Cover:\s*`([^`]+)`/)?.[1] || null,
      coverFrame: s.match(/frame at \*\*([\d.]+) s\*\*/)?.[1] || null,
      description: block(s),
    };
  });
}

/** renders/<id>_trailer.md (H3 trailer Short, pipeline/h3/trailer.mjs notes) → file, seconds, title, description. */
export function parseTrailerMd(md) {
  if (!md) return null;
  const file = md.match(/File:\s*`([^`]+)`(?:\s*·\s*(\d+)\s*s)?/);
  return {
    file: file?.[1] || null,
    seconds: file?.[2] ? Number(file[2]) : null,
    title: md.match(/Title \(\d+\/100\):\s*\*\*(.+?)\*\*/)?.[1] || null,
    description: block(md),
  };
}

/** "a, b, c" (the Tags block) → ["a", "b", "c"]. */
export const splitTags = (tags) => String(tags || "").split(/,\s*/).map((t) => t.trim()).filter(Boolean);
