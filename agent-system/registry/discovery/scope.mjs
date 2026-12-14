// Include new source directories, but never inspect story bodies, generated data or dependencies.
const excluded = /(^|\/)(?:\.[^/]+|node_modules|vendor|coverage|dist|build|target|__pycache__|episodes|output|renders|scratchpad|worktrees|fixtures?|test-data|tests?|__tests__|matrix_stage|versions|backups?)(\/|$)/i;
const source = /\.(?:[cm]?[jt]sx?|py|bat|cmd|ps1|sh|html?|css|vue|svelte|go|rs|java|cs|cpp)$/i;
export function discoveryScope(registry, repo) {
  const generated = Object.values(registry.components).filter(c => c.repo === repo).flatMap(c => c.generated ?? []);
  return file => kind(file, generated);
}

function kind(file, generated) {
  if (file.startsWith(".claude/agents/") && file.endsWith(".md")) return "document";
  if (excluded.test(file) || /^(?:stories\/[^/]+\/|rules\/repo\/|channel\/atlas\/(?:kit\/(?:packs|preview)|sets)\/)/i.test(file)) return;
  if (generated.some(p => p.endsWith("/") ? file.startsWith(p) : file === p)) return;
  if (/\.md$/i.test(file)) return "document";
  if (/(^|\/)(?:test-|test_|spec-)|\.(?:test|spec)\.|\.min\./i.test(file)) return;
  if (source.test(file)) return "module";
}
