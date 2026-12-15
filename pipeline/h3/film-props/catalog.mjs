// Review-only additions to a staged H3 kit. The Atlas catalog remains owner-controlled.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";

const models = new Map([
  ["stopwatch", {
    title: "Meet stopwatch", variants: { meet: { size: [0.1012,0.1866,0.033] } },
    anchors: ["grip_r","screen","wrist"], states: ["new","worn","alarm"],
    joints: [{name:"start",kind:"slide"},{name:"reset",kind:"slide"}],
  }],
  ["megaphone", {
    title: "Portable loudhailer", variants: { portable: { size: [0.186,0.323,0.292] }, depot: { size: [0.224,0.382,0.35] } },
    anchors: ["grip_r","mouth","speaker","strap"], states: ["new","worn","broken"],
    joints: [{name:"talk",kind:"slide"}],
  }],
]);

export function proposal(id) {
  const spec = models.get(id);
  if (!spec) throw new Error("Unknown film prop " + id);
  const file = fileURLToPath(new URL("./models/" + id + ".mjs", import.meta.url));
  const hash = createHash("sha256").update(fs.readFileSync(file)).digest("hex");
  return { file, hash, entry: { id, group:"item", held:true, wave:18, ...spec } };
}

export function stageProps(kit, refs) {
  if (!refs.size) return;
  const file = path.join(kit, "items.json");
  const catalog = JSON.parse(fs.readFileSync(file,"utf8"));
  for (const [id, hash] of refs) {
    const model = proposal(id);
    if (model.hash !== hash) throw new Error("Stale film prop " + id + ". Recompile the scene.");
    if (catalog.models.some(m => m.id === id)) throw new Error("Atlas already owns " + id);
    fs.copyFileSync(model.file, path.join(kit, "models", id + ".mjs"));
    catalog.models.push(model.entry);
  }
  fs.writeFileSync(file, JSON.stringify(catalog));
}

// A scene cannot supply a module path or import arbitrary catalog entries.
export function reviewRefs(scene, refs = new Map()) {
  if (scene?.compiled?.filmProps === undefined) return refs;
  const bindings = scene?.compiled?.filmProps ?? [];
  if (!Array.isArray(bindings)) throw new Error("Expected a film prop binding list");
  const seen = new Set();
  for (const ref of bindings) {
    const { hash, entry } = proposal(ref?.id);
    if (ref.sha256 !== hash || (refs.has(ref.id) && refs.get(ref.id) !== hash))
      throw new Error("Stale film prop " + ref.id + ". Recompile the scene.");
    const items = scene.items?.filter(it => it?.name === ref.prop) ?? [];
    const item = items[0];
    if (!ref.prop || seen.has(ref.prop) || items.length !== 1 || item.id !== ref.id || item.kit || item.at ||
        ref.variant !== item.params?.variant || !Object.hasOwn(entry.variants, ref.variant) ||
        !entry.states.includes(item.params.state) || ref.status !== "review")
      throw new Error("Invalid film prop binding for " + ref.prop);
    seen.add(ref.prop);
    refs.set(ref.id, hash);
  }
  for (const item of scene?.items ?? []) {
    if (models.has(item?.kit?.id ?? item?.id) && !seen.has(item?.name))
      throw new Error("Unbound film prop " + item?.id);
  }
  return refs;
}
