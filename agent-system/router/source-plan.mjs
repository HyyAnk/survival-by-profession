import {discoveryScope} from "../registry/discovery/scope.mjs";

// Static A2/A3 join. Paths can refer to proposed or removed files. No checkout reads or edits.
function normalize(file) {
  if (typeof file !== "string") throw new TypeError("Expected a relative file path.");
  const value = file.replaceAll("\\", "/").replace(/^\.\//, "");
  if (!value.trim() || value.startsWith("-") || /[:\x00-\x1f]/.test(value) ||
      value.split("/").some(part => !part || part === "." || part === ".."))
    throw new RangeError("Use a repository-relative file path with --source.");
  return value;
}

function source(registry, plans, repo, file, kind) {
  const owners = registry.forPath(repo, file);
  const entry = Object.entries(registry.documents).find(([, d]) =>
    d.repo === repo && d.path.toLowerCase() === file.toLowerCase());
  if (entry) {
    const [id, d] = entry;
    const original = registry.document(id);
    const routes = plans.filter(p => [...p.required, ...p.optional].some(ref =>
      (ref.source ?? ref.id) === original.id) || (repo === "video" && p.guide === d.path));
    return {file, owners, registration: "document", document: {id, status: d.status,
      original: {repo: original.repo, path: original.path}, replacedBy: d.replacedBy},
      referencedBy: routes.map(p => p.id)};
  }
  const exact = owners.some(id => {
    const c = registry.components[id];
    return [c.entry, ...c.sources].some(p => p.toLowerCase() === file.toLowerCase());
  });
  // A directory can own code without registering new guides or requiring story data in A2.
  if (!kind && !exact) return {file, owners, registration: "outside-scan"};
  if (kind === "document") return {file, owners, registration: "missing-document"};
  if (!owners.length) return {file, owners, registration: "missing-owner"};
  return {file, owners, registration: exact ? "source" : "directory"};
}

export function planSources({registry, plans}, repo, paths) {
  if (!["video", "room"].includes(repo) || !Array.isArray(paths) || !paths.length)
    throw new RangeError("Expected --source video|room <path>...");
  const tasks = [...plans.values()];
  const kind = discoveryScope(registry, repo);
  const files = [...new Set(paths.map(normalize))].map(file => source(registry, tasks, repo, file, kind(file)));
  const components = [...new Set(files.flatMap(row => row.owners))].map(key => {
    const {id, domain, entry, read, dependsOn, consumers, affected, verify} = registry.component(key);
    const routes = tasks.filter(p => p.component === id).map(p => p.id);
    return {id, domain, entry, guide: registry.document("domain-" + domain).path,
      routes, read: [...read], dependsOn: [...dependsOn], consumers, affected, verify};
  });
  const review = files.some(f => f.registration !== "outside-scan" && (f.owners.length !== 1 || f.registration.startsWith("missing-"))) ||
    components.some(c => !c.routes.length);
  return {advisory: true, mode: "inspect", status: review ? "review" : "matched", repo, files, components,
    maintenance: registry.document("architecture-maintenance").path};
}
