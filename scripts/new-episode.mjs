// Scaffold an episode from a template.
//
// Usage: node scripts/new-episode.mjs <NN-slug> ["Title"] [--long]
//
// Creates episodes/<NN-slug>/ with the video project skeleton, an episode.json to fill in
// (the Short's, or the Deep Dive's with --long), and empty topic, evidence and script files.
import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { values, positionals } = parseArgs({ options: { long: { type: 'boolean', default: false } }, allowPositionals: true });
const [slug, ...title] = positionals;
const format = values.long ? 'long' : 'short';
if (!slug || !/^\d{2}-[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) {
  console.error('usage: node scripts/new-episode.mjs <NN-slug> ["Title"] [--long]   e.g. 02-who-invented-the-dark-ages');
  process.exit(2);
}

const dir = path.join(ROOT, 'episodes', slug);
if (existsSync(path.join(dir, 'episode.json'))) {
  console.error(`${path.relative(ROOT, dir)} already has an episode.json; not touching it.`);
  process.exit(1);
}
mkdirSync(dir, { recursive: true });
cpSync(path.join(ROOT, 'templates', 'short', 'skeleton'), path.join(dir, 'hyperframes'), { recursive: true });

const example = JSON.parse(readFileSync(path.join(ROOT, 'templates', format, 'episode.example.json'), 'utf8'));
example.id = slug;
if (title.length) example.title = title.join(' ');
// the example's beats only show the schema; an episode keeps its own lines and beats
example.beats = [];
writeFileSync(path.join(dir, 'episode.json'), JSON.stringify(example, null, 2) + '\n');
for (const name of ['topic.md', 'evidence.md', 'script-short.md', 'script-long.md']) {
  writeFileSync(path.join(dir, name), `# ${title.join(' ') || slug}\n\n_(to write: see playbook.md for what goes in this file and its gate)_\n`);
}

const rel = path.relative(ROOT, dir);
console.log(`Created ${rel}/ from the ${format === 'long' ? 'Deep Dive' : 'Short'} template`);
console.log('  episode.json, topic.md, evidence.md, script-short.md, script-long.md, hyperframes/');
console.log('Next: fill the evidence pack, then the lines and beats in episode.json, then');
console.log(`  node scripts/tts.mjs ${rel}`);
console.log(`  cd ${rel}/hyperframes && $HF transcribe assets/voice/narration.wav --json`);
console.log('  node ../../../scripts/build.mjs .');
