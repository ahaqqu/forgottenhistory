// The brand's sound kit: short paper-and-ink sounds cut from CC0 recordings found through
// Openverse. Every episode uses these same files, so the series sounds alike.
//
// Usage: node scripts/sfx-kit.mjs
//
// Reads  brand/sfx/source/*.mp3   the recordings, as downloaded (280 KB, all CC0)
// Writes brand/sfx/*.wav          the kit: 48 kHz mono, sample peak at -3 dBFS
//         brand/sfx/kit.json      for each sound, where it peaks and how a device lines it up
//
// What each cut comes from and under which licence is in brand/sfx/CREDITS.md.
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'brand', 'sfx');
const SR = 48000;
const PEAK = -3; // dBFS: how hot every file in the kit is before its gain

// align  'peak'  a hit: placed so its loudest sample lands on the picture
//        'start' a slide: placed from the start of the wipe it belongs to
const CUTS = {
  'slap-a': { from: 'waterboy920-newspaper-9.mp3', at: [0, 0.235], fade: [0, 0.05], align: 'peak', use: 'a page landing' },
  'slap-b': { from: 'kaonaya-rolled-paper-slapping-8.mp3', at: [0, 0.25], fade: [0, 0.03], align: 'peak', use: 'a strip or a card landing' },
  'slap-c': { from: 'kaonaya-rolled-paper-slapping-9.mp3', at: [0, 0.38], fade: [0, 0.05], align: 'peak', use: 'a lighter landing; the second take of a slap' },
  tick: { from: 'kaonaya-rolled-paper-slapping-5.mp3', at: [0, 0.12], fade: [0, 0.02], align: 'peak', use: 'a small flick: a dot, a slip, a name settling' },
  slide: { from: 'kingofgamers-cz-paper-slide.mp3', at: [0.52, 0.86], fade: [0.02, 0.06], align: 'start', use: 'a strip or a bar wiping across' },
  'slide-long': { from: 'kingofgamers-cz-paper-slide.mp3', at: [0.52, 1.06], fade: [0.03, 0.12], align: 'start', use: 'a slow wipe' },
  // the whoosh reversed swells as the flood accelerates; its peak is named as the moment the frame is covered
  flood: { from: 'kinoton-whoosh-1.mp3', at: [0.13, 0.42], reverse: true, fade: [0.03, 0.006], align: 'peak', use: 'the ink flood that ends a paper scene' },
  stamp: {
    from: '15fpanska-kristyna-haupt-stamp-rubber-plastic.mp3',
    at: [3.255, 3.45],
    fade: [0, 0.04],
    align: 'peak',
    use: 'the verdict stamp',
    // a real stamp hits dry; a little thump underneath gives it the desk. The thump's own hit
    // is 0.055 s into its window, as the stamp's is into its own
    under: [{ from: 'mpuffenbarger-thump.mp3', at: [0.125, 0.35], fade: [0, 0.14], level: -15, filter: 'lowpass=f=250' }],
  },
};

const ffmpeg = (args) => execFileSync('ffmpeg', ['-y', '-v', 'error', ...args], { stdio: ['ignore', 'inherit', 'inherit'] });
const r3 = (n) => Math.round(n * 1000) / 1000;

/** Cut one recording to its window: mono, 48 kHz, faded at both ends, not yet levelled. */
function cut(layer, out) {
  const [a, b] = layer.at;
  const dur = r3(b - a);
  const [fin, fout] = layer.fade ?? [0, 0];
  const chain = [
    `atrim=${a}:${b}`,
    'asetpts=PTS-STARTPTS',
    ...(layer.filter ? [layer.filter] : []),
    ...(layer.reverse ? ['areverse'] : []),
    'aformat=channel_layouts=mono',
    ...(fin ? [`afade=t=in:st=0:d=${fin}`] : []),
    ...(fout ? [`afade=t=out:st=${r3(dur - fout)}:d=${fout}`] : []),
  ];
  ffmpeg(['-i', path.join(DIR, 'source', layer.from), '-af', chain.join(','), '-ar', String(SR), '-c:a', 'pcm_s16le', out]);
}

/** The loudest sample of a wav, in dBFS. */
const maxVolume = (file) => {
  const { stderr } = spawnSync('ffmpeg', ['-i', file, '-af', 'volumedetect', '-f', 'null', '-'], { encoding: 'utf8' });
  return Number(/max_volume: (-?[\d.]+) dB/.exec(stderr)[1]);
};

/** Bring a wav's loudest sample to `to` dBFS, in place. */
function level(file, to) {
  const tmp = `${file}.lvl.wav`;
  ffmpeg(['-i', file, '-af', `volume=${r3(to - maxVolume(file))}dB`, '-c:a', 'pcm_s16le', tmp]);
  renameSync(tmp, file);
}

/** Decode a wav: its samples, length in seconds and where its loudest sample sits. */
function measure(file) {
  const pcm = execFileSync('ffmpeg', ['-v', 'error', '-i', file, '-f', 's16le', '-ac', '1', '-'], { maxBuffer: 1 << 26 });
  const x = new Int16Array(pcm.buffer.slice(pcm.byteOffset, pcm.byteOffset + pcm.byteLength));
  let peak = 0;
  for (let i = 0; i < x.length; i++) peak = Math.max(peak, Math.abs(x[i]));
  return { duration: r3(x.length / SR), peakAt: r3(x.indexOf(peak) / SR) };
}

for (const name of Object.keys(CUTS)) {
  const file = path.join(DIR, name + '.wav');
  const def = CUTS[name];
  const main = path.join(DIR, `.${name}.main.wav`);
  if (!existsSync(path.join(DIR, 'source', def.from))) throw new Error(`brand/sfx/source/${def.from} is missing`);
  cut(def, main);
  if (def.under) {
    // the under-layers are cut to windows of their own in which their hit sits as many
    // seconds in as the main hit does, so the layers land together
    const parts = def.under.map((layer, i) => {
      const part = path.join(DIR, `.${name}.under${i}.wav`);
      cut(layer, part);
      level(part, PEAK + layer.level);
      return part;
    });
    const mix = path.join(DIR, `.${name}.mix.wav`);
    const inputs = [main, ...parts];
    ffmpeg([...inputs.flatMap((p) => ['-i', p]), '-filter_complex', `${inputs.map((_, i) => `[${i}:a]`).join('')}amix=inputs=${inputs.length}:normalize=0:dropout_transition=0`, '-c:a', 'pcm_s16le', mix]);
    for (const p of inputs) rmSync(p, { force: true });
    renameSync(mix, main);
  }
  level(main, PEAK);
  renameSync(main, file);
  const { duration, peakAt } = measure(file);
  def.file = `${name}.wav`;
  def.duration = duration;
  def.peak = peakAt;
}

writeFileSync(path.join(DIR, 'kit.json'), `${JSON.stringify(CUTS, null, 2)}\n`);
for (const [name, c] of Object.entries(CUTS)) console.log(`${name.padEnd(11)} ${c.duration.toFixed(2)} s  peak at ${c.peak.toFixed(3)} s  ${c.align.padEnd(5)}  ${c.use}`);
