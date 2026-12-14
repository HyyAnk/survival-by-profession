import {loadCatalog} from "./catalog.mjs";
import {suggest} from "./match.mjs";
import {planSources} from "./source-plan.mjs";

export function createRouter() {
  const catalog = loadCatalog();
  function lookup(id) {
    if (!catalog.plans.has(id)) throw new RangeError("Unknown task " + id);
    return structuredClone(catalog.plans.get(id));
  }
  function list() {
    return [...catalog.plans.values()].map(({id, title, domain, mode, roles}) =>
      ({id, title, domain, mode, roles: [...roles]}));
  }
  function route(input) {
    const result = suggest(input, catalog);
    if (!result.ids) return {advisory: true, ...result};
    return {advisory: true, status: result.status, plans: result.ids.map(lookup)};
  }
  return {lookup, list, route, sources: (repo, files) => planSources(catalog, repo, files)};
}
