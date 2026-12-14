// Pure validation. A malformed path must be rejected before any workspace reads.
import assert from "node:assert/strict";

const states = new Set(["active", "reference", "proposal", "example", "experimental", "historical", "legacy", "superseded"]);
const record = value => value !== null && typeof value === "object" && !Array.isArray(value);
const nonempty = value => typeof value === "string" && value.trim().length > 0;

function relative(value, label) {
  assert(nonempty(value) && !/[:\\\0]/.test(value) &&
    !value.replace(/\/$/, "").split("/").some(s => !s || s === "." || s === ".."), label + ": invalid path " + value);
}

function list(values, label) {
  assert(Array.isArray(values) && values.every(nonempty), label + ": expected string array");
  assert.equal(values.length, new Set(values).size, label + ": duplicate value");
}

function base(id, item, fields) {
  assert(/^[a-z][a-z0-9.-]*$/.test(id) && record(item), "Invalid entry " + id);
  assert(["video", "room"].includes(item.repo), id + ": unknown repository");
  for (const field of Object.keys(item)) {
    assert(["repo", "status", ...fields].includes(field), id + ": unknown field " + field);
  }
}

function validateDocuments(documents, components) {
  const paths = new Map();
  for (const [id, d] of Object.entries(documents)) {
    base(id, d, ["component", "path", "sections", "note", "mirrorOf", "replacedBy"]);
    relative(d.path, id);
    const key = d.repo + "/" + d.path.toLowerCase();
    assert(d.path.endsWith(".md"), id + ": invalid Markdown path");
    assert(!paths.has(key), id + ": duplicate path " + key + " also used by " + paths.get(key));
    paths.set(key, id);
    assert(Object.hasOwn(components, d.component) && components[d.component].repo === d.repo, id + ": invalid owner");
    assert(states.has(d.status) || d.status === "mirror", id + ": unknown status");
    if (d.note !== undefined) assert(nonempty(d.note), id + ": invalid note");
    if (d.sections !== undefined) {
      assert(record(d.sections) && d.status !== "mirror", id + ": invalid sections");
      for (const [prefix, state] of Object.entries(d.sections)) {
        assert(nonempty(prefix) && states.has(state), id + ": invalid section " + prefix);
        assert(!Object.keys(d.sections).some(p => p !== prefix && prefix.startsWith(p)), id + ": ambiguous prefix " + prefix);
      }
    }
    assert.equal(d.status === "mirror", d.mirrorOf !== undefined, id + ": mirrorOf mismatch");
    if (d.status === "mirror") {
      const source = documents[d.mirrorOf];
      assert(d.repo === "room" && source?.repo === "video" && source.status !== "mirror", id + ": invalid mirror source");
    }
    assert.equal(d.status === "superseded", d.replacedBy !== undefined, id + ": replacedBy mismatch");
    if (d.status === "superseded") {
      assert(["active", "reference"].includes(documents[d.replacedBy]?.status), id + ": invalid replacement");
    }
  }
}

function checkGraph(components) {
  const done = new Set();
  function visit(id, chain) {
    assert(Object.hasOwn(components, id), chain.at(-1) + ": unknown dependency " + id);
    if (done.has(id)) return;
    assert(!chain.includes(id), "Dependency cycle: " + [...chain, id].join(" -> "));
    for (const parent of components[id].dependsOn) visit(parent, [...chain, id]);
    done.add(id);
  }
  for (const id of Object.keys(components)) visit(id, []);
}

export function validate({components, documents}) {
  assert(record(components) && Object.keys(components).length && record(documents), "Missing registries");
  validateDocuments(documents, components);
  for (const [id, c] of Object.entries(components)) {
    base(id, c, ["domain", "purpose", "entry", "sources", "read", "dependsOn", "verify", "generated"]);
    assert(["active", "legacy", "experimental"].includes(c.status), id + ": unknown status");
    assert([c.domain, c.purpose, c.verify].every(nonempty), id + ": missing component metadata");
    for (const field of ["sources", "read", "dependsOn"]) list(c[field], id + "." + field);
    if (c.generated !== undefined) list(c.generated, id + ".generated");
    const paths = [c.entry, ...c.sources, ...(c.generated ?? [])];
    list(paths, id + ".paths");
    for (const value of paths) relative(value, id);
    assert(c.read.length, id + ": no starting document");
    for (const ref of c.read) {
      assert(Object.hasOwn(documents, ref), id + ": unknown document " + ref);
      const status = documents[ref].status;
      assert(!["mirror", "superseded", "proposal"].includes(status) && !(c.status === "active" && status === "legacy"),
        id + ": invalid starting document " + ref);
    }
  }
  checkGraph(components);
}
