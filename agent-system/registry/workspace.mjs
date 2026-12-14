import {execFileSync} from "node:child_process";
import {existsSync, readFileSync, readdirSync, statSync} from "node:fs";
import path from "node:path";
import {video as videoRoot, roomRoot} from "./roots.mjs";
import {validate} from "./validate.mjs";

// Only maintained documentation. Do not walk episodes, model assets, generated agent mirrors or worktrees.
const scopes = {
  video: [".", ".claude/agents", "agent-system", "agent-system/audit", "agent-system/registry",
    "agent-system/domains", "agent-system/router", "agent-system/doctor", "agent-system/acceptance",
    "docs", "pipeline/atlas", "pipeline/h2", "pipeline/h2/guide", "pipeline/h3", "channel/atlas"],
  room: [".", "rules", "rules/v7", "rules/writing", "rules/outline", "rules/outline/example", "rules/drive", "rules/repo", "stories"],
};

function gitState(root, files) {
  const git = (...args) => execFileSync("git", ["-C", root, ...args], {
    encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], maxBuffer: 16 * 1024 * 1024,
  });
  const head = git("rev-parse", "--verify", "HEAD").trim();
  // Keep long inventories below the Windows command line limit. Paths are literal, including spaces.
  const tracked = new Set(), changed = new Set();
  let batch = [], length = 0;
  function inspect() {
    if (!batch.length) return;
    for (const name of git("--literal-pathspecs", "ls-tree", "-r", "--name-only", "-z", head, "--", ...batch).split("\0"))
      if (name) tracked.add(name);
    for (const name of git("--literal-pathspecs", "diff", "--no-ext-diff", "--no-renames", "--name-only", "-z", head, "--", ...batch).split("\0"))
      if (name) changed.add(name);
    batch = [];
    length = 0;
  }
  for (const file of files) {
    if (length + file.length + 3 > 16000) inspect();
    batch.push(file);
    length += file.length + 3;
  }
  inspect();
  return {head, tracked, changed};
}

// Literal heading prefixes stay useful when dates and long descriptions change.
function headings(body) {
  const result = [];
  let fence;
  for (const line of body.split(/\r?\n/)) {
    const marker = line.match(/^ {0,3}(\x60{3,}|~{3,})/)?.[1];
    if (marker) {
      if (!fence) fence = marker;
      else if (marker.startsWith(fence)) fence = undefined;
    } else if (!fence && /^#{1,6}\s/.test(line)) {
      result.push(line.replace(/^#+\s+/, "").replaceAll("**", "").trim());
    }
  }
  return result;
}

function checkHeadings(id, doc, body, issues) {
  const titles = headings(body);
  for (const prefix of Object.keys(doc.sections ?? {})) {
    if (titles.filter(title => title.startsWith(prefix)).length !== 1)
      issues.push(id + ": missing or ambiguous section " + prefix);
  }
  if (id === "system-map") return new Set(titles.map(t => t.toLowerCase().replaceAll(" ", "-")));
}

function inventory(root, paths) {
  const files = [...paths].filter(p => !p.endsWith("/"));
  const {head, tracked, changed} = gitState(root, files);
  const states = {};
  for (const p of paths) {
    const full = path.join(root, p);
    const stats = statSync(full, {throwIfNoEntry: false});
    if (p.endsWith("/")) states[p] = stats?.isDirectory() ? "directory" : "missing";
    else if (!stats?.isFile()) states[p] = "missing";
    else if (!tracked.has(p)) states[p] = "local-only";
    else states[p] = changed.has(p) ? "modified" : "tracked";
  }
  return {head, states};
}

export function inspectWorkspace(registry, options = {}) {
  validate(registry);
  const video = options.video ?? videoRoot;
  const room = options.room ?? roomRoot(video);
  const repositories = {};
  const issues = [];
  const {components, documents} = registry;
  const paths = {video: new Set(), room: new Set()};
  const texts = new Map();
  for (const c of Object.values(components)) {
    for (const p of [c.entry, ...c.sources]) paths[c.repo].add(p);
  }
  for (const d of Object.values(documents)) paths[d.repo].add(d.path);

  for (const [repo, root] of Object.entries({video, room})) {
    if (!existsSync(path.join(root, ".git"))) {
      issues.push(repo + ": missing checkout " + root);
      continue;
    }
    const {head, states} = inventory(root, paths[repo]);
    repositories[repo] = {root: path.resolve(root), head, states};
    for (const [p, state] of Object.entries(states)) {
      if (state === "missing") issues.push(repo + ": missing " + p);
    }
    const indexed = new Set(Object.values(documents).filter(d => d.repo === repo).map(d => d.path));
    for (const dir of scopes[repo]) {
      const folder = path.join(root, dir);
      if (!existsSync(folder)) continue; // Required files in a missing directory already have individual diagnostics.
      for (const entry of readdirSync(folder, {withFileTypes: true})) {
        const p = path.posix.join(dir, entry.name);
        if (entry.isFile() && p.endsWith(".md") && !indexed.has(p)) issues.push(repo + ": unlisted " + p);
      }
    }
    for (const [id, d] of Object.entries(documents)) {
      if (d.repo === repo && states[d.path] !== "missing" && (d.sections || id === "system-map" || d.mirrorOf))
        texts.set(id, readFileSync(path.join(root, d.path), "utf8"));
    }
  }

  for (const [id, body] of texts) {
    const d = documents[id];
    const domains = checkHeadings(id, d, body, issues);
    if (domains) {
      for (const c of Object.values(components)) {
        if (!domains.has(c.domain)) issues.push("Unknown A1 domain " + c.domain);
      }
    }
    if (!d.mirrorOf) continue;
    const source = documents[d.mirrorOf];
    const origin = repositories[source.repo];
    if (!origin || origin.states[source.path] === "missing") continue;
    const expected = texts.get(d.mirrorOf) ?? readFileSync(path.join(origin.root, source.path), "utf8");
    if (body !== expected) issues.push(id + ": stale mirror of " + d.mirrorOf);
  }
  return {repositories, issues};
}
