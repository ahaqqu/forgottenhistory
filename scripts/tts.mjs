// Narration by Google TTS (gTTS): one clip per line, placed on one timeline.
//
// Usage: node scripts/tts.mjs episodes/<NN-slug> [--force]
//
// Reads episode.json. Writes, under hyperframes/assets/voice/:
//   lines/<id>.mp3   what Google returned (keep these: the voice can change between runs)
//   lines/<id>.wav   trimmed and brought up to tempo
//   narration.wav    the whole read
//   lines.json       when each line starts and ends
// Clips are cached by their text, so a re-run only re-synthesises the lines that changed.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';

const LEAD_IN = 0.35; // silence before the first word
const TAIL = 2.6; // the last frame holds
const TEMPO = 1.0; // 1.0 is Google's own pace: about 128 words a minute
// Google's read comes out near -19 LUFS in this mono file, and a read played on both channels
// measures 3 dB hotter still. The lift lands the finished mix near -14 LUFS, where social
// platforms aim; the limiter catches the few peaks it pushes over -2 dBFS.
const LIFT = 2; // dB
const LIMIT = 0.794; // -2 dBFS, as a sample value

const { values, positionals } = parseArgs({ options: { force: { type: 'boolean', default: false } }, allowPositionals: true });
const epDir = positionals[0];
if (!epDir) {
  console.error('usage: node scripts/tts.mjs episodes/<NN-slug> [--force]');
  process.exit(2);
}

const r3 = (n) => Math.round(n * 1000) / 1000;
const run = (cmd, args) => execFileSync(cmd, args, { stdio: ['ignore', 'pipe', 'pipe'] }).toString();
const probe = (file) => Number(run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file]));

const ep = JSON.parse(readFileSync(path.join(epDir, 'episode.json'), 'utf8'));
const voice = ep.voice ?? {};
const dir = path.join(epDir, 'hyperframes', 'assets', 'voice');
const clipDir = path.join(dir, 'lines');
mkdirSync(clipDir, { recursive: true });

const cacheFile = path.join(clipDir, '_cache.json');
const cache = existsSync(cacheFile) ? JSON.parse(readFileSync(cacheFile, 'utf8')) : {};
const speech = (l) => (l.say ?? l.text).replace(/\*/g, ''); // *word* is an on-screen emphasis, never spoken
const keyOf = (text) => createHash('sha1').update(`${voice.lang ?? 'en'}|${text}`).digest('hex').slice(0, 12);

// what Google returned for this text is kept; only the trimmed, paced wav depends on TEMPO
const trim = 'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.03,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.06,areverse';
const pace = (mp3, wav) => run('ffmpeg', ['-y', '-v', 'error', '-i', mp3, '-af', `atempo=${TEMPO},${trim}`, '-ar', '48000', '-ac', '1', '-c:a', 'pcm_s16le', wav]);

let cursor = LEAD_IN;
const lines = [];
const made = [];
for (const l of ep.lines) {
  const text = speech(l);
  const key = keyOf(text);
  const mp3 = path.join(clipDir, `${l.id}.mp3`);
  const wav = path.join(clipDir, `${l.id}.wav`);
  const kept = cache[l.id] ?? {};
  if (values.force || kept.text !== key || !existsSync(mp3)) {
    run('uvx', ['--from', 'gTTS', 'gtts-cli', text, '--lang', voice.lang ?? 'en', '--output', mp3]);
    made.push(l.id);
  }
  if (made.includes(l.id) || kept.tempo !== TEMPO || !existsSync(wav)) pace(mp3, wav);
  cache[l.id] = { text: key, tempo: TEMPO };
  const start = r3(cursor);
  const duration = probe(wav);
  const pause = l.pauseAfter ?? 0.35;
  lines.push({ id: l.id, text, start, end: r3(start + duration), duration: r3(duration), pauseAfter: pause });
  cursor = start + duration + pause;
}

const duration = r3(cursor - (ep.lines.at(-1)?.pauseAfter ?? 0.35) + TAIL);
const narration = path.join(dir, 'narration.wav');
const delays = lines.map((l, i) => `[${i}:a]adelay=${Math.round(l.start * 1000)}:all=1[a${i}]`).join(';');
const mix = `[${lines.length}:a]${lines.map((_, i) => `[a${i}]`).join('')}amix=inputs=${lines.length + 1}:normalize=0:dropout_transition=0,volume=${LIFT}dB,alimiter=limit=${LIMIT}:attack=5:release=60:level=false[out]`;
run('ffmpeg', [
  '-y', '-v', 'error',
  ...lines.flatMap((l) => ['-i', path.join(clipDir, `${l.id}.wav`)]),
  '-f', 'lavfi', '-i', `anullsrc=r=48000:cl=mono:d=${duration}`, // a silent bed, so the read is exactly this long
  '-filter_complex', `${delays};${mix}`,
  '-map', '[out]', '-t', duration, '-c:a', 'pcm_s16le', narration,
]);

writeFileSync(cacheFile, JSON.stringify(cache, null, 2) + '\n');
writeFileSync(path.join(dir, 'lines.json'), JSON.stringify({ tempo: TEMPO, leadIn: LEAD_IN, tail: TAIL, duration, lines }, null, 2) + '\n');
console.log(`${made.length ? 'synthesised ' + made.length + ' line(s)' : 'all clips cached'}; ${lines.length} lines, ${duration.toFixed(1)} s`);
for (const l of lines) console.log(`  ${l.id}  ${l.start.toFixed(2)} → ${l.end.toFixed(2)}  ${l.text.slice(0, 60)}${l.text.length > 60 ? '…' : ''}`);
