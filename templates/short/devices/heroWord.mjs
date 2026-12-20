// heroWord: a word everyone knows. A paper strip wipes over it and a name is typed inside.
//
// v: { word, name?, in? (cue for the word to arrive; absent = on screen from frame 0),
//      wipeAt?, printAt?, out?: 'page' (the strip grows into the next paper scene) }
//
// This is the first scene of a Short, so it is on screen while its script builds, and a clip
// that is not yet inside its window has no box to measure. Everything is placed from the
// font's own metrics instead, never from the word's box. Frame 0 is the thumbnail.
import { scene, clip, esc, r3, COVERS } from './_kit.mjs';

const TRACK = -0.012; // em, as in the .hero rule
const WIPE = 0.42; // how long the strip takes to cross the word

export default function heroWord({ id, w, h, port, L, dur, ground, t, v, sfx }) {
  const strip = Boolean(v.name);
  const wipeAt = v.wipeAt ? t(v.wipeAt) : 0;
  const printAt = v.printAt ? t(v.printAt) : wipeAt + 0.34;
  const inAt = v.in ? t(v.in) : null;
  const letters = [...(v.name ?? '')].map((c) => `<span class="lt">${c === ' ' ? '&#160;' : esc(c)}</span>`).join('');
  // the strip wipes across the word; when it grows into the next page, that landing is heard too
  if (strip) sfx?.('slide', r3(wipeAt), 0.4);
  if (strip && v.out === 'page') sfx?.('slap-b', r3(dur - 0.03), 0.4);

  const css = `
    .stage { position: absolute; left: ${L.x}px; top: ${L.y}px; width: ${L.w}px; height: ${L.h}px; display: flex; align-items: center; justify-content: center; }
    .stage .clip { position: relative; }
    .hero { font-size: ${port ? 220 : 430}px; line-height: 1; letter-spacing: -0.012em; white-space: nowrap; }
    .grow, .wipe { position: absolute; inset: 0; }
    .wipe { background: var(--paper); }
    .nm { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; text-transform: uppercase; letter-spacing: 0.14em; color: var(--ink); font-weight: 600; white-space: nowrap; }
    .lt { display: inline-block; }`;

  const html = [
    // the word leaves once the strip has covered it: behind the paper it is only paper on paper
    `<div class="stage">${clip(id, 'word', 0, strip ? wipeAt + WIPE + 0.06 : dur, `<div class="a fh-disp hero" id="${id}-word-a">${esc(v.word)}</div>`, {}, 'data-layout-allow-overflow')}</div>`, // it arrives 4 percent large
    strip
      ? clip(
          id,
          'bar',
          wipeAt,
          dur - wipeAt,
          `<div class="grow" id="${id}-bar-grow"><div class="wipe" id="${id}-bar-wipe"></div><div class="nm fh-mono" data-layout-allow-overlap id="${id}-nm">${letters}</div></div>`,
          {},
          // the strip covers the word on purpose, and it outgrows the frame on its way out
          `${COVERS} data-layout-allow-overflow`,
        )
      : '',
  ].join('\n    ');

  const build = `
    const MAX = ${port ? 250 : 470};
    const word = document.querySelector($('#word-a'));
    const size = K.fit(word.textContent, '700 100px Oswald', L.w - 60, MAX);
    word.style.fontSize = size + 'px';
    // the stage centres the word: one line box, size high, as wide as the text
    const textW = K.textW(word.textContent, '700 ' + size + 'px Oswald', ${TRACK} * size);
    const left = L.x + (L.w - textW) / 2, top = L.y + (L.h - size) / 2;
${inAt == null
  ? '    tl.fromTo(word, { scale: 1.04 }, { scale: 1, duration: 0.24, ease: \'power3.out\' }, 0);'
  : `    tl.fromTo(word, { autoAlpha: 0, filter: 'blur(10px)' }, { autoAlpha: 1, filter: 'blur(0px)', duration: 0.2, ease: 'power3.out' }, ${r3(inAt)});`}
${strip ? `
    // the strip covers the whole word, descenders included, and a little air around it
    const padX = size * 0.16, bh = size * 1.3, bw = textW + padX * 2, barTop = top - size * 0.06;
    K.place($('#bar'), left - padX, barTop);
    const bar = document.querySelector($('#bar'));
    bar.style.width = bw + 'px';
    bar.style.height = bh + 'px';
    // the word is clipped away under the strip as the strip passes it
    K.wipe($('#bar-wipe'), ${r3(wipeAt)}, 0, 1, ${WIPE}, null, (p) => K.hideLeft($('#word'), Math.min(1, Math.max(0, (p * bw - padX) / textW))));
    const nm = document.querySelector($('#nm'));
    nm.style.fontSize = Math.min(size * 0.26, (bw * 0.9) / ${JSON.stringify(v.name)}.length / 0.78) + 'px';
    tl.fromTo(Q('nm .lt'), { autoAlpha: 0, filter: 'blur(5px)' }, { autoAlpha: 1, filter: 'blur(0px)', duration: 0.2, stagger: 0.045, ease: 'power2.out' }, ${r3(printAt)});
${v.out === 'page' ? `    {
      // the strip grows from its own centre until it covers the frame: it becomes the next page
      const cx = left - padX + bw / 2, cy = barTop + bh / 2;
      const cover = Math.max((2 * Math.max(cx, W - cx)) / bw, (2 * Math.max(cy, H - cy)) / bh) * 1.1;
      tl.to($('#nm'), { autoAlpha: 0, duration: 0.1, ease: 'power1.in' }, DUR - 0.34);
      tl.fromTo($('#bar-grow'), { scale: 1, transformOrigin: '50% 50%' }, { scale: cover, duration: 0.3, ease: 'power3.in' }, DUR - 0.32);
    }` : ''}` : ''}`;

  return scene({ id, w, h, L, dur, ground, css, html, build });
}
