# YouTube API upload and the channel site

Moved out of CLAUDE.md on 2026-11-06 (CLAUDE.md is loaded into every agent's context, so rarely needed procedures live here). Still binding: read this file before doing this work.

## YouTube API upload (owner 2026-10-20)

`pipeline/youtube.mjs` (= `node pipeline/run.mjs youtube <auth|whoami|upload|sync> …`) + the dashboard's "YouTube API" section,
Shorts cards and batch scheduler. Channel connected: **Your Job to Survive** (@your-job-to-survive, Google account
set in env `SBP_YT_ACCOUNT`, not in the repo). Google Cloud project `sbp-uploader-512205` (YouTube Data API v3, OAuth client "SBP Dashboard", Desktop);
secrets `ref & docs/.secrets/youtube_client_secret.json` + `youtube_token.json` (never print). Upload text = exactly the notes
(`_youtube.md` title/description/tags, `_shorts.md` per Short; a Short's "Full story" line gets the long video's link once it is
up), thumbnail A/B/C or the Short cover, category/language/AI flag/playlists in `channel.config.json → youtube.api`. Scheduling =
private + `publishAt`; resumable 32 MB chunks continue after a network drop (`renders/.yt_upload_<key>.json`); one upload at a
time from the dashboard queue. Results go to `publish.json → <entry>.yt` (status `uploaded` | `scheduled` | `published`);
"Đồng bộ" reads them back. Limits: ~100 uploads/day (own quota bucket); Shorts' "Related video" is not in the API (set it in Studio).
The OAuth app is **In production** (unverified) since 2026-10-20: homepage/privacy/terms on the channel site `site/` → GitHub Pages
repo HyyAnk/HyyAnk.github.io → https://hyyank.github.io/ (Search Console URL-prefix property verified by `site/google6bb4e2c2f5f8d5c9.html`
— never delete it), authorised domain hyyank.github.io, no logo (a logo forces verification). The refresh token no longer dies after
7 days (`consent_testing: false`). Connecting shows "Google hasn't verified this app" → Advanced → continue; on the account chooser pick
the brand account **Novy** (= the "Your Job to Survive" channel), NOT "Abdul Rehman" (personal channel). Never upload unless the owner asks.

**Channel site** (`site/`, its own git repo → GitHub Pages https://hyyank.github.io/; v3 owner 2026-11-01: "artistic, introduce the
CHANNEL, not an episode list"): canonical channel **Your Surviving Job** https://www.youtube.com/@YourSurvivingJob (UCIj0HB8Gah0lBGt4dY21sig,
contact email: see the site). Plan + art direction `channel/branding/site/PLAN.md`; one page in acts: ECG preloader → hero
"Your shift starts now." (cursor = torch revealing the dead, canvas embers) → word-lit manifesto → pinned horizontal jobs gallery →
pinned DAY 00→60 scene (trapped / breakout / file closed) → reel (`media/reel.mp4`, from the finals) → "What would your job do?" →
giant wordmark footer. Static HTML + GSAP 3.12.5/ScrollTrigger + Lenis 1.1.13 (CDN), `main.js`, `style.css` (Anton · Instrument Serif ·
Inter, ember #ff5b24). Paintings: `channel/branding/site/site_art.json` → `node pipeline/site-art.mjs [--only k] [--force]` (imgstudio
Nano Banana Pro 4K; "3:4" comes back 4:3) → `python pipeline/site_web_assets.py` (WebP + og.jpg). Muse video drifted (zoom, figures
lost) → not used for the hero. Privacy/terms keep their texts. Preview: launch.json `site` (:4320). Pushing publishes: only when asked.
