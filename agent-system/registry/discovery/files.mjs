import {execFileSync} from "node:child_process";
import {createHash} from "node:crypto";
import {lstatSync, readFileSync} from "node:fs";
import path from "node:path";
import {discoveryScope} from "./scope.mjs";

function listing(root, args) {
  const output = execFileSync("git", ["-C", root, ...args], {encoding: "utf8", timeout: 1500,
    windowsHide: true, maxBuffer: 16 * 1024 * 1024, stdio: ["ignore", "pipe", "pipe"]});
  return new Set(output.split("\0").filter(Boolean));
}

// Refuse linked directories as well as linked files. Git can still list deleted index entries.
function localFiles(root) {
  const folders = new Map();
  function directory(dir) {
    if (dir === root) return true;
    if (!folders.has(dir))
      folders.set(dir, directory(path.dirname(dir)) && !!lstatSync(dir, {throwIfNoEntry: false})?.isDirectory());
    return folders.get(dir);
  }
  function regular(file) {
    const full = path.join(root, file);
    return directory(path.dirname(full)) && lstatSync(full, {throwIfNoEntry: false})?.isFile();
  }
  return {regular, readSource(file) {
    if (regular(file)) return readFileSync(path.join(root, file), "utf8");
  }};
}

// Detect edits during a long compatibility run, even when Git already marked the file dirty.
export function sourceFingerprint(repo, root, registry, tests) {
  const scope = discoveryScope(registry, repo);
  const files = listing(root, ["ls-files", "--cached", "--others", "--exclude-standard", "-z"]);
  const selected = new Set([...files].filter(scope));
  for (const c of Object.values(registry.components)) {
    if (c.repo !== repo) continue;
    for (const file of [c.entry, ...c.sources]) if (!file.endsWith("/")) selected.add(file);
  }
  for (const doc of Object.values(registry.documents)) if (doc.repo === repo) selected.add(doc.path);
  for (const file of tests) selected.add(file);
  const local = localFiles(root), hash = createHash("sha256");
  for (const file of [...selected].sort()) {
    hash.update(file).update("\0");
    if (local.regular(file)) hash.update(createHash("sha256").update(readFileSync(path.join(root,file))).digest());
    else hash.update("missing");
  }
  return hash.digest("hex");
}

export function inspectFiles(repo, root, registry) {
  root = path.resolve(root);
  if (!lstatSync(path.join(root, ".git"), {throwIfNoEntry: false})) throw new Error("missing checkout");
  const current = listing(root, ["ls-files", "--cached", "--others", "--exclude-standard", "-z"]);
  const head = listing(root, ["ls-tree", "--name-only", "-r", "-z", "HEAD"]);
  const local = localFiles(root);
  const docs = new Set(Object.values(registry.documents).filter(d => d.repo === repo).map(d => d.path));
  const kind = discoveryScope(registry, repo);
  const findings = [];
  let checked = 0;
  for (const file of current) {
    const type = kind(file);
    if (!type || !local.regular(file)) continue;
    checked++;
    const known = type === "document" ? docs.has(file) : registry.forPath(repo, file).length > 0;
    if (!known) findings.push({kind: type, file, reason: "unregistered"});
  }
  return {checked, findings, head, readSource: local.readSource};
}
