# Agent Instructions (Codex, Claude Code and Antigravity)

[Start here](agent-system/START_HERE.md) for the workspace, source documents and checks for each task.
Use the relevant rules in `CLAUDE.md` and owner feedback. A3 suggests reading only. If hooks are unavailable, follow the start page and run the local sync plus `--check` after rule edits.

For feature changes, every agent must apply [A8.1](agent-system/ARCHITECTURE_IMPACT.md) before editing and at handoff, even without hooks. Ordinary story work stays editorial.
Maintain affected architecture and task guidance in the same implementation under [A8.3](agent-system/ARCHITECTURE_MAINTENANCE.md).

For writing and editorial requests, stay in this project and follow [Script Room](agent-system/domains/script-room.md). Codex reads the resolved room's `AGENTS.md` and `CLAUDE.md` before working there. Use `node agent-system/router/route.mjs story.create` or the current task with `--story H3-E###` for an existing story. Only the room owns drafts and decisions. Keep Part checks internal.

- **Shared rule sources and Antigravity mirrors**:
  1. **System SSOT (`CLAUDE.md`) -> `.agents/rules/claude_part*.md`**: lossless splits of `CLAUDE.md` (each `<= 20 KB`, safely under Antigravity's 24 KB per-file cap), defining all system rules, H2 engine specs, script rules, and workflow contracts.
  2. **Claude Project Owner Feedback (`~/.claude/projects/<slug>/memory/MEMORY.md` + `feedback-*.md`) -> `.agents/rules/claude_feedback_part*.md`**: auto-synced compact index of every `Owner rules (feedback)` entry (including newly added `feedback-*.md` files), so any rule taught in Claude Code immediately reaches Antigravity as an `always_on` rule.
  3. **Live Skills (`.agents/skills/` + `.agents/skills.json`)**: auto-mirrors `~/.claude/skills` (and `.claude/skills` if present) directly into `.agents/skills/<name>/` (native Antigravity workspace discovery on Windows — `hyperframes`, `hyperframes-cli`, `hyperframes-registry`, `media-use` + any future additions; picked up on every new Antigravity session start).
  - `pipeline/sync-agent-rules.mjs` runs at session start and supported edits when project hooks are active, before Antigravity invocations and on `pipeline/run.mjs` runs. For edits outside these hooks, sync explicitly.
- **Bidirectional Sync Protocol & Subagent Rule (Strictly Enforced)**:
  - NEVER edit `.agents/rules/claude_part*.md`, `.agents/rules/claude_feedback_part*.md`, or `.agents/skills/` directly — any edits there will be overwritten.
  - Whenever updating project rules for either agent, edit `CLAUDE.md` directly (system/engine rules) or Claude's project `memory/` (owner feedback rules) and let hooks refresh automatically (or run `node pipeline/sync-agent-rules.mjs`).
  - Every custom subagent spawned by Antigravity (`h2-planner`, fight choreographer, reviewer) MUST read `.agents/rules/claude_part*.md` (or `CLAUDE.md`), `.agents/rules/claude_feedback_part*.md`, and its required brief (`PLAN_BRIEF.md` / `FIGHT_BRIEF.md` / `REVIEW_BRIEF.md`) before writing any stage JSON.
- **World / 3D city work (H3 World Atlas, City Kit models, items)**: start at `docs/world-roadmap.md` (phases, ownership, claim protocol) before touching `channel/atlas/`.
- **Venue sets (W10, owner 2026-12-11)**: every building / shop / venue a story enters is built as a film set — start at `docs/h3-venue-sets.md`; list `channel/atlas/venue_sets.json`, board `node pipeline/h3/venue-board.mjs`. **ONE subagent per building (unit)**: never one agent modelling several buildings; the orchestrator never models; each unit subagent reads `pipeline/h3/VENUE_BRIEF.md`, claims `pipeline/h3/compile/venues/<id>.mjs`, builds only that unit, max 2 fix rounds, reports, ends. Platform passes P0a/P0b/P0c = one subagent each, on a branch.
- **Required Briefs Before H2 Work** (must read before planning, staging, or reviewing):
  - Episode startup & Drive rules: `docs/episode-start.md`
  - Part planning: `pipeline/h2/PLAN_BRIEF.md` & `pipeline/h2/H2_SHOT_GUIDE.md` & `pipeline/h2/ENGINE_INDEX.md`
  - Fight choreography & continuous blocking maps: `pipeline/h2/FIGHT_BRIEF.md` & `pipeline/h2/guide/fights-combat.md` & `pipeline/h2/guide/action-detail.md`
  - Shot review & quality gates: `pipeline/h2/REVIEW_BRIEF.md`
  - Engine modular source rule: NEVER hand-edit `channel/h2/rig.js` or `channel/h2/stage.js`; edit `channel/h2/src/` and rebuild with `node pipeline/run.mjs h2-bundle`.
