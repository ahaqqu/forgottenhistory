// Build an episode's video project from episode.json.
//
// Usage: node scripts/build.mjs episodes/<NN-slug>/hyperframes [--aspect 9x16]
//
// Reads   ../episode.json, assets/voice/lines.json, assets/voice/transcript.json
// Writes  compositions/<scene>.html, compositions/captions.html, index.html, SPEC.md,
//         assets/brand.css
//
// The narration is the clock. Every beat starts on a spoken word, and every value inside a
// beat can be a cue ("s03", "s03#7", "s03#end") that the build turns into seconds. Running
// this again rewrites the files above: edit episode.json, not the generated HTML.
import { execFileSync } from 'node:child_process';
import { cpSync, copyFileSync, existsSync, lstatSync, linkSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { alignWords, plain, tokens } from './lib/words.mjs';
import { LOWER, contentBox, esc, r3, scene } from '../templates/short/devices/_kit.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DEVICES = path.join(ROOT, 'templates', 'short', 'devices');
const ASPECTS = { '16x9': [1920, 1080], '9x16': [1080, 1920] };
const FPS = 30;
const CAPTION_CHUNK = 18; // caption groups a file holds at most: 18 keep it under the linter's 300 lines
const PORT_CAP = 40; // characters in a phone's caption: two lines of about 22

const { values, positionals } = parseArgs({ options: { aspect: { type: 'string', default: '16x9' } }, allowPositionals: true });
if (!positionals[0] || !ASPECTS[values.aspect]) {
  console.error('usage: node scripts/build.mjs episodes/<NN-slug>/hyperframes [--aspect 9x16]');
  process.exit(2);
}
const project = path.resolve(positionals[0]);
const epDir = path.dirname(project);
const [w, h] = ASPECTS[values.aspect];
const port = values.aspect === '9x16';
const out = port ? path.join(epDir, `hyperframes-${values.aspect}`) : project;
if (port) {
  // The vertical cut reuses the master's assets (voice, music, sound kit, faces) as hardlinked files: no
  // second copy on disk, and a render reads nothing through a link that leaves the project folder.
  const tree = path.join(out, 'assets');
  const linkTree = (from, to) => {
    mkdirSync(to, { recursive: true });
    for (const name of readdirSync(from)) {
      const a = path.join(from, name), b = path.join(to, name);
      if (lstatSync(a).isDirectory()) { mkdirSync(b, { recursive: true }); linkTree(a, b); } else linkSync(a, b);
    }
  };
  rmSync(tree, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  linkTree(path.join(project, 'assets'), tree);
}

const readJson = (file) => JSON.parse(readFileSync(file, 'utf8'));
const ep = readJson(path.join(epDir, 'episode.json'));
if (!Array.isArray(ep.beats) || !ep.beats.length) {
  throw new Error('episode.json has no beats. Write its lines and at least one beat first (the shape is in templates/short/episode.example.json), then build.');
}
const voiceDir = path.join(project, 'assets', 'voice');
const timing = readJson(path.join(voiceDir, 'lines.json'));
const transcriptPath = path.join(voiceDir, 'transcript.json');
const parsed = existsSync(transcriptPath) ? readJson(transcriptPath) : null;
const transcript = Array.isArray(parsed) ? parsed : (parsed?.words ?? null); // what `transcribe` heard, word by word
const mediaDuration = (file) =>
  Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path.join(out, file)]));

// ---------------------------------------------------------------- words and cues

const { words, off } = alignWords(timing, ep.lines, transcript);

const byId = Object.fromEntries(timing.lines.map((l) => [l.id, l]));

/** A cue to absolute seconds: a number, "line", "line#7" (the eighth word), "line#end",
 *  each with an optional offset in seconds such as "line#7+0.3". */
function resolve(cue) {
  if (typeof cue === 'number') return cue;
  const m = /^([A-Za-z0-9_-]+)(?:#(\d+|end))?([+-]\d*\.?\d+)?$/.exec(String(cue));
  const line = m && byId[m[1]];
  if (!line) throw new Error(`unknown cue "${cue}"`);
  const at = !m[2] ? line.start : m[2] === 'end' ? line.end : (words[line.id][Number(m[2])] ?? {}).start;
  if (at == null) throw new Error(`cue "${cue}" is past the end of its line (${words[line.id].length} words)`);
  return at + Number(m[3] ?? 0);
}

// ---------------------------------------------------------------- scenes

const devices = {};
for (const file of readdirSync(DEVICES).filter((f) => f.endsWith('.mjs') && !f.startsWith('_'))) {
  devices[file.slice(0, -4)] = (await import(pathToFileURL(path.join(DEVICES, file)).href)).default;
}

const scenes = ep.beats.map((beat, i) => {
  if (!devices[beat.device]) throw new Error(`beat "${beat.id}" asks for device "${beat.device}"; known: ${Object.keys(devices).join(', ')}`);
  // the first beat opens on frame 0: a thumbnail is never an empty frame (its cues stay word-based)
  const start = r3(i === 0 ? 0 : resolve(beat.at));
  const end = i + 1 < ep.beats.length ? r3(resolve(ep.beats[i + 1].at)) : timing.duration;
  if (end - start < 0.3) throw new Error(`beat "${beat.id}" is ${r3(end - start)} s long; two beats share a cue`);
  return { ...beat, start, dur: r3(end - start), ground: beat.ground ?? 'ink' };
});

const L = contentBox(w, h, port);
const compDir = path.join(out, 'compositions');
rmSync(compDir, { recursive: true, force: true });
mkdirSync(compDir, { recursive: true });
mkdirSync(path.join(out, 'assets'), { recursive: true });

// ---------------------------------------------------------------- sound
// A device sounds what it shows moving; a beat or the episode can add effects of its own
// ({ file, at, gain }). A sound from the brand kit is named and lines up by where it peaks;
// a file of one's own keeps its cue time and peaks a frame later.
const kitFile = path.join(ROOT, 'brand', 'sfx', 'kit.json');
if (!existsSync(kitFile)) throw new Error('brand/sfx/kit.json is missing: run `node scripts/sfx-kit.mjs` once');
const kit = readJson(kitFile);
const FRAME = 1 / FPS;
const SFX_LEVEL = 0.75; // every effect under its stated gain, against the level the read is lifted to

const sfx = [];
for (const s of scenes) {
  const t = (cue) => Math.min(Math.max(r3(resolve(cue) - s.start), 0.02), r3(s.dur - 0.08));
  // at is seconds from the scene's start: the moment on screen the sound belongs to
  const sound = ep.sfx === false ? null : (name, at, gain = 1) => sfx.push({ name, at: r3(s.start + at), gain });
  const html = devices[s.device]({ id: s.id, w, h, port, L, dur: s.dur, ground: s.ground, t, v: s.values ?? {}, sfx: sound });
  writeFileSync(path.join(compDir, `${s.id}.html`), html);
  for (const hit of Array.isArray(s.sfx) ? s.sfx : []) sfx.push({ ...hit, at: resolve(hit.at) });
}
for (const hit of Array.isArray(ep.sfx) ? ep.sfx : []) sfx.push({ ...hit, at: resolve(hit.at) });
for (const hit of sfx) {
  if (!hit.name) {
    hit.duration = mediaDuration(hit.file);
    hit.nudge = hit.nudge ?? FRAME;
    continue;
  }
  const k = kit[hit.name];
  if (!k) throw new Error(`unknown kit sound "${hit.name}"; known: ${Object.keys(kit).join(', ')}`);
  // light arrives before sound: a hit peaks one frame after its picture, a slide starts with its wipe
  hit.file = `assets/sfx/${k.file}`;
  hit.at = r3(hit.at + (k.align === 'start' ? 0 : FRAME - k.peak));
  hit.duration = k.duration;
}
// in time order, and two effects that overlap get their own lanes: both still sound, and the
// studio draws them apart. Voice is lane 2, the bed lane 3, effects start at lane 4
for (const hit of sfx) hit.gain = r3((hit.gain ?? 1) * SFX_LEVEL);
sfx.sort((a, b) => a.at - b.at);
const lanes = [];
for (const hit of sfx) {
  let lane = lanes.findIndex((end) => end <= hit.at);
  if (lane < 0) lanes[(lane = lanes.length)] = 0;
  lanes[lane] = r3(hit.at + hit.duration);
  hit.track = 4 + lane;
}

// ---------------------------------------------------------------- captions

/** One caption line's words, with *emphasis* turned into <b>. An emphasis may run across
 *  two words ("*person's name*"), so it is tracked from word to word. */
function emphasise(toks) {
  let open = false;
  return toks.map((raw) => {
    let tok = raw, bold = open;
    if (!open && tok.startsWith('*') && tok.indexOf('*', 1) !== -1) {
      const m = /^\*(.+?)\*(.*)$/.exec(tok);
      return `<b>${esc(m[1])}</b>${esc(m[2])}`;
    }
    if (tok.startsWith('*')) {
      bold = open = true;
      tok = tok.slice(1);
    }
    if (open && tok.includes('*')) {
      tok = tok.slice(0, tok.indexOf('*')) + tok.slice(tok.indexOf('*') + 1);
      open = false;
    }
    return bold ? `<b>${esc(tok)}</b>` : esc(tok);
  });
}

const groups = [];
for (const line of timing.lines) {
  const ws = words[line.id];
  const shown = emphasise(ws.map((word) => word.tok)); // an emphasis may run across two words
  let cur = [];
  const flush = () => {
    if (cur.length) groups.push({ words: cur });
    cur = [];
  };
  ws.forEach((word, i) => {
    // a phone's caption wraps to two lines: one that would run past them is cut at the word before
    if (port && cur.length && cur.reduce((n, w) => n + w.tok.length + 1, 0) + word.tok.length > PORT_CAP) flush();
    cur.push({ ...word, html: shown[i] });
    // 3 to 5 words: break at a sentence end, a dash, a comma or a colon, or when the group is full
    const p = plain(word.tok).replace(/["'\u2019\u201d)]+$/, ''); // what ends inside quotes ends there
    const last = /[.?!]$/.test(p);
    const soft = /[,;:]$/.test(p) || p.includes('—');
    if (i === ws.length - 1 || last || soft || cur.length >= 5) flush();
  });
  flush();
}
groups.forEach((g, i) => {
  const first = g.words[0].start;
  const opens = groups[i + 1] ? Math.max(0.12, groups[i + 1].words[0].start - 0.06) : Infinity; // when the next group opens
  g.start = r3(Math.max(0.12, first - 0.06));
  // a group holds a quarter of a second at least, and is gone a frame before the next opens: two
  // captions were once on screen together for 20 ms
  g.end = r3(Math.min(Math.max(g.start + 0.25, Math.min(g.words.at(-1).end + 0.22, opens - 0.04)), opens));
  const mid = (g.start + g.end) / 2; // a group that opens just before a cut belongs to the scene it mostly plays over
  const s = scenes.find((sc) => sc.start <= mid && mid < sc.start + sc.dur) ?? scenes.at(-1);
  g.onPaper = s.ground === 'paper';
});

// landscape: one line at the foot of the frame. A phone: up to two lines that wrap, inside the
// clear band above the platform's caption and buttons (nothing below 1236 px), and never below 44 px
const capPx = port ? 50 : 68;
const capMax = port ? LOWER.w : 1560;
const capLines = port ? 2 : 1;
const capTop = port ? 1236 - capLines * capPx * 1.3 : h - 84 - capPx * 1.3;
const capX = port ? LOWER.x : L.x;
const capCss = `
    .cap { font-family: var(--mono); font-weight: 500; line-height: 1.3; white-space: ${port ? 'normal' : 'nowrap'}; letter-spacing: -0.005em; ${port ? 'display: block;' : ''} }
    .on-ink { color: var(--paper); }
    .on-paper { color: var(--ink); }
    .cap b { font-weight: 700; text-decoration: underline; text-decoration-thickness: 0.07em; text-underline-offset: 0.14em; }`;
const r2 = (n) => Math.round(n * 100) / 100; // hundredths of a second write shorter, and a frame is 33 ms

// a caption file holds at most CHUNK groups, so each stays small enough to read; each is mounted
// from its first group and runs to its last
const capChunks = [];
for (let i = 0; i < groups.length; i += CAPTION_CHUNK) capChunks.push(groups.slice(i, i + CAPTION_CHUNK));
const capHosts = capChunks.map((chunk, c) => {
  const start = r3(chunk[0].start);
  const dur = r3(chunk.at(-1).end - start);
  const capHtml = chunk
    .map(
      (g, i) => `
    <div id="cap-${c}-${i}" class="clip" data-start="${r2(g.start - start)}" data-duration="${r2(g.end - g.start)}" style="left:${capX}px;width:${capMax}px;top:${r3(capTop)}px;text-align:center">
      <div class="a cap ${g.onPaper ? 'on-paper' : 'on-ink'}" id="cap-${c}-${i}-a">${g.words.map((word) => word.html).join(' ')}</div>
    </div>`,
    )
    .join('');
  const capBuild = chunk
    .map((g, i) => {
      const s = r2(g.start - start), e = r2(g.end - start - 0.12);
      return `    {
      const el = document.getElementById('cap-${c}-${i}-a');
      el.style.fontSize = ${port
        ? `K.fit(el.textContent.split(/\\s+/).reduce((a, b) => (b.length > a.length ? b : a), ''), '500 100px "IBM Plex Mono"', ${capMax}, ${capPx})` // it wraps, so only a word too long for the band shrinks it
        : `K.fit(el.textContent, '500 100px "IBM Plex Mono"', ${capMax}, ${capPx})`} + 'px';
    }
    tl.fromTo('#cap-${c}-${i}-a', { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.1, ease: 'power2.out' }, ${s});
    tl.to('#cap-${c}-${i}-a', { opacity: 0, duration: 0.12, ease: 'power2.in' }, ${Math.max(s + 0.1, e)});
    tl.set('#cap-${c}-${i}-a', { opacity: 0 }, ${r2(g.end - start)});`;
    })
    .join('\n');
  writeFileSync(path.join(compDir, `captions-${c}.html`), scene({ id: `captions-${c}`, w, h, L, dur, ground: '', css: capCss, html: capHtml, build: capBuild }));
  return { id: `captions-${c}`, start, dur };
});

// ---------------------------------------------------------------- root

// a bed that is named but not there would render a silent film; say so now, not after a render
if (ep.music && !existsSync(path.join(out, ep.music.file))) {
  throw new Error(`episode.json names the track ${ep.music.file}, and it is not in ${path.relative(process.cwd(), out)}. Put the file there (with a CREDITS.md beside it) or remove "music".`);
}

const audio = (id, file, at, dur, extra = '') =>
  `<audio id="${id}" class="clip" src="${file}" data-start="${r3(at)}" data-duration="${r3(dur)}" ${extra}></audio>`;
const duration = r3(timing.duration);
const bed = [];
{
  const m = ep.music;
  if (m) {
    let at = 0;
    for (const d of m.drops ?? []) {
      bed.push({ at, end: resolve(d.from), fadeIn: at === 0 ? (m.fadeIn ?? 0.4) : (d.fadeIn ?? 0.3), fadeOut: d.fadeOut ?? 0.25 });
      at = resolve(d.to);
    }
    bed.push({ at, end: duration, fadeIn: at === 0 ? (m.fadeIn ?? 0.4) : (m.drops?.at(-1)?.fadeIn ?? 0.3), fadeOut: m.fadeOut ?? 1.5 });
  }
}

const host = (s) =>
  `      <div id="${s.id}" data-composition-id="${s.id}" data-composition-src="compositions/${s.id}.html" data-start="${s.start}" data-duration="${s.dur}" data-track-kind="graphics" data-track-index="0" data-width="${w}" data-height="${h}" style="z-index:1"></div>`;

const index = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=${w}, height=${h}" />
    <title>${esc(ep.title)}</title>
    <script src="lib/gsap.min.js"></script>
    <link rel="stylesheet" href="assets/brand.css" />
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body { margin: 0; width: ${w}px; height: ${h}px; overflow: hidden; background: var(--ink); }
      #root { position: relative; width: 100%; height: 100%; font-family: var(--mono); }
    </style>
  </head>
  <body>
    <!-- Generated by scripts/build.mjs from ../episode.json. Edit that file, not this one. -->
    <div id="root" data-composition-id="main" data-start="0" data-duration="${duration}" data-width="${w}" data-height="${h}" data-fps="${FPS}">
${scenes.map(host).join('\n')}
${capHosts.map((c) => `      <div id="${c.id}" data-composition-id="${c.id}" data-composition-src="compositions/${c.id}.html" data-start="${c.start}" data-duration="${c.dur}" data-track-kind="captions" data-track-index="1" data-width="${w}" data-height="${h}" style="z-index:10"></div>`).join('\n')}
      ${audio('voice', 'assets/voice/narration.wav', 0, duration, 'data-volume="1" data-track-index="2"')}
${bed.map((b, i) => `      ${audio(`music-${i}`, ep.music.file, b.at, r3(b.end - b.at), `data-media-start="${b.at}" data-volume="${ep.music.volume ?? 0.14}" data-fade-in="${b.fadeIn}" data-fade-out="${b.fadeOut}" data-timeline-role="music" data-track-index="3"`)}`).join('\n')}
${sfx.map((x, i) => `      ${audio(`sfx-${i}`, x.file, r3(x.at + (x.nudge ?? 0)), x.duration, `data-volume="${x.gain ?? 1}" data-track-index="${x.track}"`)}`).join('\n')}
    </div>
    <script>
      window.__timelines["main"] = gsap.timeline({ paused: true });
    </script>
  </body>
</html>
`;
writeFileSync(path.join(out, 'index.html'), index);
copyFileSync(path.join(ROOT, 'brand', 'tokens.css'), path.join(out, 'assets', 'brand.css'));
// the brand's faces, so a scene script finds them declared before it measures anything
const fontDir = path.join(ROOT, 'templates', 'short', 'skeleton', 'assets', 'fonts');
mkdirSync(path.join(out, 'assets', 'fonts'), { recursive: true });
for (const f of readdirSync(fontDir)) copyFileSync(path.join(fontDir, f), path.join(out, 'assets', 'fonts', f));
// the sound kit travels with every project, credits included
mkdirSync(path.join(out, 'assets', 'sfx'), { recursive: true });
for (const f of readdirSync(path.join(ROOT, 'brand', 'sfx')).filter((f) => /\.(wav|json|md)$/.test(f))) {
  copyFileSync(path.join(ROOT, 'brand', 'sfx', f), path.join(out, 'assets', 'sfx', f));
}

// ---------------------------------------------------------------- spec

const frame = (s) => Math.round(s * FPS);
writeFileSync(
  path.join(out, 'SPEC.md'),
  `# SPEC: ${ep.title}

Inherits \`brand/SPEC.md\` whole: its LOOK, MOTION, SOUND, BANNED and QA. ${port ? 'The 9:16 cut: recomposed, not squeezed.' : 'The 16:9 master.'}

## SHOTS

| # | Scene | Frames | Device | Ground | What the viewer reads |
|---|-------|--------|--------|--------|-----------------------|
${scenes.map((s, i) => `| ${String(i + 1).padStart(2, '0')} | ${s.id} | ${frame(s.start)} to ${frame(s.start + s.dur)} | ${s.device} | ${s.ground} | ${esc(s.read ?? '')} |`).join('\n')}

Total: ${duration} s, ${frame(duration)} frames. Narration: ${timing.lines.reduce((n, l) => n + tokens(ep.lines.find((x) => x.id === l.id)).length, 0)} spoken words.

## SOUND

Music: \`${ep.music?.file ?? 'none'}\` at ${ep.music?.volume ?? 0.14}${ep.music?.drops?.length ? `, dropping ${ep.music.drops.map((d) => `${resolve(d.from).toFixed(2)}–${resolve(d.to).toFixed(2)} s`).join(', ')}` : ''}.
${sfx.length ? `Effects, all from \`brand/sfx\` unless a file is given (\`assets/sfx/CREDITS.md\`):

| At | Scene | Sound | Gain |
|----|-------|-------|------|
${sfx.map((x) => `| ${x.at.toFixed(2)} | ${scenes.find((sc) => sc.start <= x.at && x.at < sc.start + sc.dur)?.id ?? '—'} | ${x.name ?? x.file} | ${x.gain ?? 1} |`).join('\n')}` : 'No effects.'}
${off.length ? `\nThe transcript split some lines differently from the script; their word times were matched word by word: ${off.join('; ')}.\n` : ''}
${transcript ? '' : '\nNo transcript: every word time is an estimate. Run `transcribe` and build again.\n'}
`,
);

// the vertical cut shares the master's assets, lib and project files
if (port) {
  for (const f of ['hyperframes.json', 'meta.json', 'package.json']) copyFileSync(path.join(project, f), path.join(out, f));
  cpSync(path.join(project, 'lib'), path.join(out, 'lib'), { recursive: true });
}

console.log(`${port ? '9:16' : '16:9'}: ${scenes.length} scenes, ${groups.length} caption groups, ${sfx.length} effects, ${duration} s`);
for (const s of scenes) console.log(`  ${s.start.toFixed(2).padStart(6)}  +${s.dur.toFixed(2).padStart(5)}  ${s.id.padEnd(14)} ${s.device}${s.read ? '  ' + s.read : ''}`);
