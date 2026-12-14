import assert from "node:assert/strict";
import {test} from "node:test";
import {fileURLToPath} from "node:url";
import {loadRegistry} from "./index.mjs";
import {validate} from "./validate.mjs";
import {inspectWorkspace} from "./workspace.mjs";

const registry = loadRegistry();
const {components, documents} = registry;
const fixture = () => structuredClone({components, documents});

test("path lookup respects checkout boundaries and picks the most specific directory", () => {
  assert.deepEqual(registry.forPath("video", "pipeline\\lib\\script.mjs"), ["script.parser"]);
  assert.deepEqual(registry.forPath("room", "pipeline/lib/script.mjs"), []);
  assert.deepEqual(registry.forPath("video", "pipeline/h3/compile/venues/hospital.mjs"), ["venue.sets"]);
  assert.deepEqual(registry.forPath("video", "docs/world-current.md"), ["world.release"]);
  assert.deepEqual(registry.forPath("room", "tools/check.mjs"), ["room.check"]);
  assert.throws(() => registry.forPath("unknown", "README.md"), RangeError);
});

test("direct and transitive consumers cross repository boundaries without repeats", () => {
  const parser = registry.component("script.parser");
  assert(parser.consumers.includes("room.check"));
  assert(parser.consumers.includes("production.ingest"));
  assert(!parser.consumers.includes("h3.render"));
  assert(parser.affected.includes("h3.render"));
  assert.equal(parser.affected.length, new Set(parser.affected).size);
  assert(!parser.affected.includes(parser.id));
  assert.throws(() => registry.component("unknown"), RangeError);
});

test("section overrides and mirrors resolve to a single canonical document", () => {
  const proposal = registry.document("copy-script-h3-bridge", "2. Bảy đề xuất");
  assert.equal(proposal.status, "proposal");
  assert.equal(proposal.path, "docs/script-h3-bridge.md");
  assert.equal(registry.document("h3-e902-phase7").status, "example");
  assert.equal(registry.document("h3-e902-phase7", "Dùng cho tập mới").status, "active");
  assert.equal(registry.document("render-patch-cache", "Pre-render H2 QA gate").status, "legacy");
  assert.equal(registry.document("model-wanted-props-vehicles-weapons").replacedBy, "item-models");
  assert.throws(() => registry.document("unknown"), RangeError);
  assert.throws(() => registry.document("h3-demo", "Unknown heading"), /unclassified/);
});

test("catalogue rejects broken edges, cycles and invalid starting material", () => {
  const r = fixture();
  const c = r.components["script.parser"];
  c.dependsOn.push("unknown");
  assert.throws(() => validate(r), /unknown dependency/);
  c.dependsOn.pop();
  c.dependsOn.push("production.ingest");
  assert.throws(() => validate(r), /cycle/);
  c.dependsOn.pop();
  for (const ref of ["unknown", "series-sequel", "world-v3-proposal", "copy-atlas-bible"]) {
    c.read = [ref];
    assert.throws(() => validate(r), /document/);
  }
});

test("invalid owners, duplicate paths, unsafe paths, status and ambiguous headings fail validation", () => {
  const d = documents["h3-demo"];
  for (const edit of [{component:"room.story"}, {path:"README.md"}, {path:"../outside.md"},
    {path:"C:/outside.md"}, {status:"done"}, {sections:{"Part":"active", "Part 1":"example"}}]) {
    const r = fixture();
    r.documents["h3-demo"] = {...d, ...edit};
    assert.throws(() => validate(r), /h3-demo/);
  }
});

test("all registered paths, A1 domains, named headings, local copies and documentation coverage", () => {
  const {repositories, issues} = inspectWorkspace(registry);
  assert.deepEqual(issues, []);
  assert.equal(Object.keys(repositories).length, 2);
  for (const repo of Object.values(repositories)) assert.match(repo.head, /^[0-9a-f]{40,64}$/);
  assert.equal(new Set(Object.values(components).map(c => c.domain)).size, 9);
  assert(repositories.video.states["pipeline/atlas/current/catalogue.mjs"]);
});

test("missing checkout cannot be reported as synchronized", () => {
  const room = fileURLToPath(new URL("missing-room", import.meta.url));
  const {issues} = inspectWorkspace(registry, {room});
  assert(issues.some(issue => issue.startsWith("room: missing checkout")));
});

test("drift in source, headings, mirrors or document inventory is observable without editing originals", () => {
  const r = fixture();
  r.documents["copy-atlas-bible"].mirrorOf = "video-readme";
  r.documents["h3-demo"].sections["Obsolete heading"] = "historical";
  r.components["h3.camera"].entry = "agent-system/missing.mjs";
  r.components["h3.camera"].domain = "absent";
  delete r.documents["audit-a0"];
  const {issues} = inspectWorkspace(r);
  for (const message of ["stale mirror", "Obsolete heading", "missing.mjs", "Unknown A1 domain", "unlisted agent-system/audit/A0.md"]) {
    assert(issues.some(issue => issue.includes(message)), message);
  }
});
