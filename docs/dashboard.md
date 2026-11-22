# Dashboard

Moved out of CLAUDE.md on 2026-11-06 (CLAUDE.md is loaded into every agent's context, so rarely needed procedures live here). Still binding: read this file before doing this work.

## Dashboard ("mở dashboard")

Owner's launcher: double-click `Mo Dashboard.bat` (project root; starts the server with `--open`, or only opens the browser when
port 4317 already listens; closing its window stops it). `node pipeline/run.mjs dashboard` (= `pipeline/dashboard.mjs`, `--port 4317`, `--lan` for a phone on the same Wi-Fi;
`.claude/launch.json → dashboard`) → http://localhost:4317. Tabs H1 / H2 → story → video page (one-video story: one wide tile; its superseded Ep. 1 / Ep. 2 folders get `supersededBy`, are left out of the counts and stay reachable from the card's "Bản 2 tập cũ" line; two-video stories: Ep. 1 + Ep. 2 tiles): player
(final/clean, chapters), titles, description, tags, hashtags, thumbnails A/B/C, Shorts (cover, play, title, description), each
with Copy + YouTube limits; production progress (same checks as `run.mjs status`) and warnings with the fix command (build
anomalies, stale render/notes/shorts, limits, H1 QA pending). Reads the episode folders live (texts parsed from
`renders/<ID>_youtube.md` + `_shorts.md`; H3 trailer section from `renders/<ID>_trailer.md` + `_trailer.mp4` + `renders/trailer/`
covers A–F — player, title/description Copy, click a cover to pick it → `publish.json → trailer.cover`); it writes only `episodes/<ep>/publish.json` (upload status todo/scheduled/published,
YouTube link, date, note — for the video and per Short, keyed by the local part number: 1–10 one-video, 1–5 two-video). UI files: `pipeline/dashboard/`.
Each video page has **Mở Studio** (+ **Studio trailer** when `trailer/video/` exists; owner 2026-10-29): `POST /api/studio/<ID>?which=video|trailer`
starts `npx hyperframes preview` in that project on a free port from 3101 (reused while it runs) and opens it in a new tab;
the dashboard stops its Studios when its window closes.
**Speed (2026-10-31):** `/api/episodes` keeps each episode's scan in memory + `~/.cache/sbp/dashboard/scan.json` under a signature
of its key files/folders (mtime+size), so a load re-reads only changed episodes (~15 ms instead of 1.4 s warm / 25 s on a cold D:);
"Làm mới" = `?fresh=1` (re-reads all, e.g. after an image was redrawn in place). Grid pictures are small copies (`/files/…?w=640`,
ffmpeg once, `~/.cache/sbp/dashboard/thumbs`); `?v=` URLs are cached by the browser; the page draws first from its localStorage copy.
Home = KPI row, search, filter (Đang dựng / Chờ đăng / Đã đăng / Có cảnh báo), sort, grid or table (prefs in localStorage). "Thiếu
Shorts" / "chưa có bản clean" warn only once some of that video's Shorts were cut (Shorts on request only).
