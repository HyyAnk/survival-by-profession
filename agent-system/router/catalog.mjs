import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {loadRegistry} from "../registry/index.mjs";

const modes = new Set(["inspect", "edit", "build", "decision", "lock", "publish"]);
const roles = new Set(["WRITER", "EDITOR", "SCREENWRITER", "DIRECTOR", "PRODUCTION", "ENGINEER", "REVIEWER"]);
const text = s => typeof s === "string" && s.trim() !== "";
const isRecord = v => v !== null && typeof v === "object" && !Array.isArray(v);

function strings(values, label) {
  assert(Array.isArray(values) && values.every(text), label + ": expected string list");
  assert.equal(new Set(values).size, values.length, label + ": duplicate value");
}

function checkRoles(values, id) {
  strings(values, id + ".roles");
  assert(values.length && values.every(role => roles.has(role)), "Invalid roles for " + id);
}

// Preserve the path local to the writer, while resolving policy from its canonical source.
function reading(registry, ref, domain) {
  const [id, section, ...extra] = ref.split("#");
  const d = registry.document(id);
  assert(!extra.length && (section === undefined || Object.hasOwn(d.sections ?? {}, section)),
    "Unregistered section: " + ref);
  const {status} = registry.document(id, section);
  assert(["active", "reference"].includes(status) || (status === "legacy" && domain === "h2"),
    "Unsuitable route source: " + ref);
  const local = registry.documents[id];
  return {id, repo: local.repo, path: local.path, section, status, source: local.mirrorOf};
}

function buildPlan(registry, domains, id, route) {
  assert(/^[a-z][a-z0-9-]*\.[a-z][a-z0-9-]*$/.test(id) && isRecord(route), "Invalid route " + id);
  const {component, title, mode, input, scope, output, verify} = route;
  const {repo, domain, entry} = registry.component(component);
  const guide = domains[domain];
  if (route.roles !== undefined) checkRoles(route.roles, id);
  assert(guide && modes.has(mode) && [title, input, scope, output, verify].every(text), "Incomplete route " + id);
  for (const field of ["read", "optional", "match"]) strings(route[field], id + "." + field);
  assert(route.match.length > 0, "No phrases: " + id);
  if (route.context !== undefined) {
    strings(route.context, id + ".context");
    assert(route.context.length, "Empty context: " + id);
  }
  const assignedRoles = route.roles ?? guide.roles;
  const required = [...guide.read, ...route.read];
  // Editorial tasks also use edit mode. Only engineering edits inherit the feature checklist.
  if (mode === "edit" && assignedRoles.includes("ENGINEER")) {
    for (const ref of ["architecture-impact", "architecture-maintenance"])
      if (!required.includes(ref)) required.push(ref);
  }
  strings([...required, ...route.optional], id + ".reading");
  const resolve = ref => reading(registry, ref, domain);
  return {
    id, title, mode, roles: assignedRoles, component, domain, repo, entry,
    guide: reading(registry, "domain-" + domain, domain).path,
    map: registry.document("system-map").path + "#" + domain,
    boundary: guide.boundary, input, scope, output, verify,
    required: required.map(resolve), optional: route.optional.map(resolve),
  };
}

export function compileCatalog(data, registry = loadRegistry()) {
  assert(data?.version === 1 && isRecord(data.domains) && isRecord(data.routes), "Invalid routing data");
  const allDomains = new Set(Object.values(registry.components).map(c => c.domain));
  assert.deepEqual(new Set(Object.keys(data.domains)), allDomains, "Domain coverage differs from A2");
  for (const [id, guide] of Object.entries(data.domains)) {
    assert(isRecord(guide) && text(guide.boundary), "Invalid guide " + id);
    checkRoles(guide.roles, id);
    strings(guide.read, id + ".read");
    assert(guide.read.length, "Empty reading list " + id);
  }
  const plans = new Map();
  for (const [id, route] of Object.entries(data.routes)) {
    plans.set(id, buildPlan(registry, data.domains, id, route));
  }
  assert.deepEqual(new Set([...plans.values()].map(p => p.domain)), allDomains, "Missing route for domain");
  return plans;
}

export function loadCatalog() {
  const data = JSON.parse(readFileSync(new URL("../task-routes.json", import.meta.url), "utf8"));
  const registry = loadRegistry();
  return {plans: compileCatalog(data, registry), rules: data.routes, registry};
}
