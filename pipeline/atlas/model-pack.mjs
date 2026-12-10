#!/usr/bin/env node
// model-pack.mjs — one self-contained Markdown pack for an agent WITHOUT the repo (ChatGPT chat, any web model).
// It holds everything that agent needs to write ONE City Kit model file: the task, the rules, the kit API, the
// palette slot names, the sample to copy, and what to send back. Nothing secret is in it.
//
//   node pipeline/atlas/model-pack.mjs <id>            → channel/atlas/kit/packs/<id>.md
//   node pipeline/atlas/model-pack.mjs <id> --notes    → also the owner's review notes for that id (a "changes" round)
//
// Intake of the returned file: docs/world-roadmap.md "Agents without the repo".
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const KIT = path.join(ROOT, 'channel/atlas/kit');
const rd = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const json = (p) => JSON.parse(rd(p));

const id = process.argv[2];
if (!id || id.startsWith('--')) {
  console.error('usage: node pipeline/atlas/model-pack.mjs <id> [--notes]');
  process.exit(1);
}
const wanted = json('channel/atlas/kit/wanted.json').models.find((m) => m.id === id);
const item = json('channel/atlas/kit/items.json').models.find((m) => m.id === id);
if (!wanted && !item) {
  console.error(`unknown id "${id}" — not in wanted.json or items.json`);
  process.exit(1);
}
const isItem = !!item;
const modelFile = path.join(KIT, 'models', `${id}.mjs`);
const existing = fs.existsSync(modelFile) ? fs.readFileSync(modelFile, 'utf8') : null;

// Palette: slot names only (the agent writes slots, never hex values).
const pal = json('channel/atlas/kit/palette.json');
const slots = Object.keys(pal.slots);
const slotNote = `See-through slots: ${(pal.items?.clear || []).join(', ') || '—'}. Glowing slots: ${(pal.items?.emissive || []).join(', ') || '—'}.`;

const sampleId = isItem ? 'flashlight' : 'shopfront_walkup';
const fence = (lang, s) => '```' + lang + '\n' + s.trimEnd() + '\n```';
const parts = [];

parts.push(`# Work pack: City Kit model \`${id}\` (${isItem ? 'item' : 'city model'})

You are writing ONE JavaScript (ES module) file for the 3D world of the YouTube channel "Survival by Profession". You do not
have the project, so you cannot run anything: write the file from the rules below, and a person with the project runs the
checks and sends you the results (gate output + a preview sheet picture) for the next round. Two or three rounds are normal.

**Send back:** the whole file \`channel/atlas/kit/models/${id}.mjs\` in one code block — nothing else is needed. Put
\`author: 'chatgpt'\` (or your name) and \`status: 'wip'\` in its \`meta\`. Never text, letters or logos in the model.
Only the kit calls described below exist; if you need something the kit does not have, say so instead of working around it.`);

parts.push(`## Your task\n\n${fence('json', JSON.stringify(item || wanted, null, 2))}`
  + (isItem ? '' : `\n\nThe \`for\` text says what this model must be able to stand for in the six cities.`));

if (existing) {
  parts.push(`## The current file (improve it — keep what works)\n\n${fence('js', existing)}`);
}
if (process.argv.includes('--notes')) {
  const nf = path.join(KIT, 'review_notes.json');
  const notes = fs.existsSync(nf) ? JSON.parse(fs.readFileSync(nf, 'utf8'))[id] : null;
  parts.push(`## The owner's review notes (fix these first)\n\n${notes ? fence('json', JSON.stringify(notes, null, 2)) : '(none recorded)'}`);
}

const brief = rd(isItem ? 'pipeline/atlas/ITEM_BRIEF.md' : 'pipeline/atlas/MODEL_BRIEF.md');
parts.push(`## The brief the in-repo agents follow\n\nIgnore its commands (you cannot run them); the person doing the intake runs them for you.\n\n${brief}`);
parts.push(`## The rules: City Kit\n\n${rd('docs/world-atlas-models.md')}`);
if (isItem) parts.push(`## The rules: items (what differs from the City Kit)\n\n${rd('docs/item-models.md')}`);
parts.push(`## Palette slot names (use these strings, never colours)\n\n${slots.map((s) => '`' + s + '`').join(' · ')}

${slotNote}`);
parts.push(`## The approved sample to copy (\`${sampleId}.mjs\`)\n\n${fence('js', rd(`channel/atlas/kit/models/${sampleId}.mjs`))}`);

const outDir = path.join(KIT, 'packs');
fs.mkdirSync(outDir, { recursive: true });
const out = path.join(outDir, `${id}.md`);
fs.writeFileSync(out, parts.join('\n\n---\n\n') + '\n');
console.log(`${path.relative(ROOT, out)}  (${Math.round(fs.statSync(out).size / 1024)} KB${existing ? ', includes the current file' : ''})`);
