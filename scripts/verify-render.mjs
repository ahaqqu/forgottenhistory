// Measures a rendered film against the project that made it.
//
// Usage: node verify-render.mjs episodes/<NN-slug>/hyperframes[-9x16] renders/<file>.mp4
//
// 1. The file: its size, frame rate and length against the project's, and that it has sound.
// 2. Loudness and true peak, within half a LU of -16 to -14 and at or below -1 dBTP.
// 3. Where each sound effect lands. The read is subtracted from the mix, and each effect's own
//    waveform is looked for near the "At" the build wrote in SPEC.md (--each prints every one).
// 4. The silence: where the film is quiet enough to hear as a gap.
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

const [project, mp4] = process.argv.slice(2);
if (!project || !mp4) {
  console.error('usage: node scripts/verify-render.mjs episodes/<NN-slug>/hyperframes[-9x16] <mp4>');
  process.exit(2);
}
const r3 = (n) => Math.round(n * 1000) / 1000;
const ffmpegErr = (args) => spawnSync('ffmpeg', ['-nostats', ...args, '-f', 'null', '-'], { maxBuffer: 1 << 26 }).stderr.toString();
const db = (x) => 20 * Math.log10(Math.max(x, 1e-9));

// ---------------------------------------------------------------- 1. the file
const probe = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', mp4], { maxBuffer: 1 << 26 }).toString());
const video = probe.streams.find((s) => s.codec_type === 'video');
const audio = probe.streams.find((s) => s.codec_type === 'audio');
const size = /data-width="(\d+)" data-height="(\d+)" data-fps="(\d+)"/.exec(readFileSync(path.join(project, 'index.html'), 'utf8'));
const [nw, nh, nfps] = size ? size.slice(1).map(Number) : [0, 0, 0];
const [vn, vd] = video.r_frame_rate.split('/').map(Number);
const fps = vn / vd;
const frames = Number(video.nb_frames);
const duration = Number(probe.format.duration);
const problems = [];
if (nw && (video.width !== nw || video.height !== nh)) problems.push(`size ${video.width}x${video.height}, project ${nw}x${nh}`);
if (nfps && Math.abs(fps - nfps) > 0.01) problems.push(`frame rate ${r3(fps)}, project ${nfps}`);
if (!audio) problems.push('no sound stream: the film is silent');
else if (Math.abs(Number(audio.duration) - duration) > 0.1) problems.push(`sound is ${r3(Number(audio.duration))} s, picture ${r3(duration)} s`);
console.log(`file:    ${video.codec_name} ${video.width}x${video.height}, ${r3(fps)} fps, ${frames} frames, ${r3(duration)} s, ${(Number(probe.format.size) / 1e6).toFixed(2)} MB`);
console.log(`sound:   ${audio ? `${audio.codec_name} ${audio.sample_rate} Hz, ${audio.channels} channels` : 'none'}`);

// ---------------------------------------------------------------- 2. loudness
const summary = ffmpegErr(['-i', mp4, '-vn', '-af', 'ebur128=peak=true']).split('Summary:').pop();
const lufs = Number(/I:\s+(-?[\d.]+) LUFS/.exec(summary)?.[1]);
const peak = Number(/Peak:\s+(-?[\d.]+) dBFS/.exec(summary)?.[1]);
if (lufs < -16.5 || lufs > -13.5) problems.push(`loudness ${lufs} LUFS, outside -16 to -14`);
if (peak > -1) problems.push(`true peak ${peak} dBTP, above -1`);
console.log(`loudness: ${lufs} LUFS integrated, true peak ${peak} dBTP`);

// ---------------------------------------------------------------- 3. the effects
// The read is subtracted from the film's mix (averaged over its channels), which leaves the bed and
// the effects. Each effect's own waveform is then looked for near the time it was placed for.
const SR = 48000;
const f32 = (args) => {
  const b = spawnSync('ffmpeg', ['-v', 'error', ...args, '-f', 'f32le', '-ar', String(SR), '-'], { maxBuffer: 1 << 30 }).stdout;
  return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
};
const rms = (x, a = 0, b = x.length) => {
  let s = 0;
  for (let i = a; i < b; i++) s += x[i] * x[i];
  return Math.sqrt(s / Math.max(1, b - a));
};
const mix = f32(['-i', mp4, '-vn', '-ac', '2']);
const read = f32(['-i', path.join(project, 'assets', 'voice', 'narration.wav'), '-ac', '1']);
const mono = new Float32Array(mix.length >> 1); // the film's two channels averaged
const n = Math.min(mono.length, read.length);
let cross = 0;
for (let i = 0; i < n; i++) {
  mono[i] = (mix[2 * i] + mix[2 * i + 1]) / 2;
  cross += mono[i] * read[i];
}
const gain = cross / (read.slice(0, n).reduce((s, x) => s + x * x, 0)); // the read's level in the film, if the render changed it
const rest = new Float32Array(mono.length); // without the read
for (let i = 0; i < mono.length; i++) rest[i] = mono[i] - gain * (read[i] ?? 0);
console.log(`read:    ${db(gain) >= 0 ? '+' : ''}${db(gain).toFixed(1)} dB in the film; ${(db(rms(read, 0, n) / rms(rest))).toFixed(0)} dB above everything else in the mix`);

const every = (x, step) => {
  const out = new Float32Array(Math.floor(x.length / step));
  for (let i = 0; i < out.length; i++) {
    let s = 0;
    for (let k = 0; k < step; k++) s += x[i * step + k];
    out[i] = s / step;
  }
  return out;
};
const pearson = (x, y) => {
  let sx = 0, sy = 0;
  for (let i = 0; i < x.length; i++) { sx += x[i]; sy += y[i]; }
  let sxy = 0, sxx = 0, syy = 0;
  for (let i = 0; i < x.length; i++) {
    const a = x[i] - sx / x.length, b = y[i] - sy / y.length;
    sxy += a * b; sxx += a * a; syy += b * b;
  }
  return sxy / Math.sqrt((sxx * syy) || 1e-30);
};
/** Where `sound` best matches `rest` near `at` seconds: its lag in samples, and how well it matches. */
const locate = (sound, at, span, x = rest) => {
  const K = 4; // the search runs on every fourth sample, then refines
  const ds = every(sound, K), dr = every(x, K);
  const centre = Math.round((at * SR) / K), half = Math.round((span * SR) / K);
  let coarse = { r: -Infinity, lag: 0 };
  for (let lag = -half; lag <= half; lag++) {
    const start = centre + lag;
    if (start < 0 || start + ds.length > dr.length) continue;
    const r = pearson(ds, dr.subarray(start, start + ds.length));
    if (r > coarse.r) coarse = { r, lag };
  }
  let best = { r: -Infinity, lag: coarse.lag * K };
  for (let lag = coarse.lag * K - K; lag <= coarse.lag * K + K; lag++) {
    const start = Math.round(at * SR) + lag;
    if (start < 0 || start + sound.length > x.length) continue;
    const r = pearson(sound, x.subarray(start, start + sound.length));
    if (r > best.r) best = { r, lag };
  }
  return best;
};

/** The script of `sound` in `x`, the gain it was mixed at. */
const gainOf = (sound, x, start) => {
  let xy = 0, xx = 0;
  for (let i = 0; i < sound.length && start + i < x.length; i++) { xy += sound[i] * x[start + i]; xx += sound[i] * sound[i]; }
  return xx ? xy / xx : 0;
};
const rows = readFileSync(path.join(project, 'SPEC.md'), 'utf8').split('\n').filter((l) => /^\| \d+\.\d+ \|/.test(l)).map((l) => l.split('|').slice(1, -1).map((s) => s.trim()));
const placed = rows.map(([atS, scene, name]) => {
  const kit = path.join(project, 'assets', 'sfx', `${name}.wav`); // a kit sound is named; a file of one's own is a path
  const file = existsSync(kit) ? kit : path.join(project, name);
  if (!existsSync(file)) return { atS, scene, name, missing: true };
  const sound = f32(['-i', file, '-ac', '1']);
  return { atS, scene, name, at: Number(atS), sound, ...locate(sound, Number(atS), 0.08) };
});
// A weak match may be an effect under a louder one that overlaps it: take the loud ones out and look again.
const quieter = rest.slice();
for (const x of placed) {
  if (x.missing || x.r < 0.7) continue;
  const start = Math.round(x.at * SR) + x.lag, g = gainOf(x.sound, rest, start);
  for (let i = 0; start + i < quieter.length && i < x.sound.length; i++) quieter[start + i] -= g * x.sound[i];
}
for (const x of placed) {
  if (x.missing || x.r >= 0.5) continue;
  const again = locate(x.sound, x.at, 0.08, quieter);
  if (again.r > x.r) Object.assign(x, again, { under: true });
}
let worst = 0, weakest = { r: Infinity };
const lost = [];
for (const x of placed) {
  if (x.missing) { lost.push(`${x.name} at ${x.atS} s (${x.scene}): no such file`); continue; }
  const framesOff = x.lag / (SR / fps);
  if (process.argv.includes('--each')) console.log(`  ${x.atS.padStart(7)} s  ${x.name.padEnd(11)} ${x.scene.padEnd(14)} ${x.r.toFixed(2)} match, ${framesOff >= 0 ? '+' : ''}${framesOff.toFixed(2)} frames${x.under ? ' (found under a louder effect)' : ''}`);
  if (x.r < 0.5) lost.push(`${x.name} at ${x.atS} s (${x.scene}), match ${x.r.toFixed(2)}`);
  if (Math.abs(framesOff) > 1) lost.push(`${x.name} at ${x.atS} s (${x.scene}), ${framesOff.toFixed(2)} frames off`);
  worst = Math.max(worst, Math.abs(framesOff));
  if (x.r < weakest.r) weakest = { r: x.r, name: x.name, atS: x.atS };
}
if (lost.length) problems.push(`effects: ${lost.join('; ')}`);
console.log(`effects: ${placed.length} placed, ${placed.length - lost.length} found by waveform within ${worst.toFixed(2)} frames of place; weakest match ${weakest.r.toFixed(2)} (${weakest.name} at ${weakest.atS} s)${lost.length ? `; LOST: ${lost.join('; ')}` : ''}`);

/** RMS in 5 ms windows, one every millisecond, in dBFS. */
const envelope = (x) => {
  const win = Math.round(SR * 0.005);
  const out = new Float64Array(Math.max(0, Math.floor(x.length / (SR / 1000)) - 6));
  for (let t = 0; t < out.length; t++) {
    let e = 0;
    const start = Math.round((t * SR) / 1000);
    for (let i = start; i < start + win; i++) e += x[i] * x[i];
    out[t] = db(Math.sqrt(e / win));
  }
  return out;
};
// ---------------------------------------------------------------- 4. the silence
const loud = envelope(mono);
let gapStart = -1;
const gaps = [];
for (let t = 0; t <= loud.length; t++) {
  const quiet = t < loud.length && loud[t] < -50;
  if (quiet && gapStart < 0) gapStart = t;
  if (!quiet && gapStart >= 0) {
    if (t - gapStart >= 300) gaps.push(`${r3(gapStart / 1000)} to ${r3(t / 1000)} s`);
    gapStart = -1;
  }
}
console.log(`silence: ${gaps.length ? gaps.join(', ') : 'none'} (under -50 dBFS for 0.3 s or more)`);

console.log(problems.length ? `PROBLEMS: ${problems.join('; ')}` : 'ok');
process.exit(problems.length ? 1 : 0);
