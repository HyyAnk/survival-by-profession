import {readFileSync} from "node:fs";
import {validate} from "./validate.mjs";

function read(name) {
  const file = new URL("../" + name + ".json", import.meta.url);
  const data = JSON.parse(readFileSync(file, "utf8"));
  if (data.version !== 1) throw new Error(name + ": unsupported registry version");
  return data[name];
}

// This lookup does not require the other checkout, Git, a network connection or a running engine.
export function loadRegistry() {
  const components = read("components");
  const documents = read("documents");
  validate({components, documents});
  const reverse = new Map(Object.keys(components).map(id => [id, []]));
  for (const [id, c] of Object.entries(components)) {
    for (const dependency of c.dependsOn) reverse.get(dependency).push(id);
  }

  function component(id) {
    if (!reverse.has(id)) throw new RangeError("Unknown component " + id);
    const consumers = [...reverse.get(id)];
    const affected = new Set(consumers);
    for (const consumer of affected) {
      for (const next of reverse.get(consumer)) affected.add(next);
    }
    return {id, ...components[id], consumers, affected: [...affected]};
  }

  function document(id, heading) {
    if (!Object.hasOwn(documents, id)) throw new RangeError("Unknown document " + id);
    const original = documents[id].mirrorOf ?? id;
    const d = documents[original];
    let status = d.status;
    if (heading !== undefined) {
      const prefix = Object.keys(d.sections ?? {}).find(p => heading.startsWith(p));
      if (!prefix) throw new RangeError(original + ": unclassified section " + heading);
      status = d.sections[prefix];
    }
    return {id: original, ...d, status};
  }

  // Exact file references take precedence over broad folders. Keep all equal matches.
  function forPath(repo, relativePath) {
    if (!["video", "room"].includes(repo)) throw new RangeError("Unknown repository " + repo);
    const file = relativePath.replaceAll("\\", "/").replace(/^\.\//, "").toLowerCase();
    const matches = new Set();
    let best = 0;
    function match(id, candidate) {
      const key = candidate.toLowerCase();
      if (key.length < best || !(key === file || (key.endsWith("/") && file.startsWith(key)))) return;
      if (key.length > best) matches.clear();
      best = key.length;
      matches.add(id);
    }
    for (const [id, c] of Object.entries(components)) {
      if (c.repo === repo) for (const source of [c.entry, ...c.sources]) match(id, source);
    }
    for (const d of Object.values(documents)) {
      if (d.repo === repo) match(d.component, d.path);
    }
    return [...matches];
  }

  return {components, documents, component, document, forPath};
}
