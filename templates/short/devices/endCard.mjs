// endCard: the hook returns (a word, a strip, a name), then the strip gives way to the mark.
// Ink.
//
// v: { word, name, inAt, wipeAt, printAt, mark: [line1, line2?], liftAt, cta, ctaAt, next, nextAt }
import { scene, clip, typed, esc, r3, COVERS } from './_kit.mjs';

const WIPE = 0.42; // how long the strip takes to cross the word

export default function endCard({ id, w, h, port, L, dur, ground, t, v, sfx }) {
  const ctaPx = port ? 32 : 56, nextPx = port ? 28 : 36;
  const wipeAt = t(v.wipeAt), printAt = t(v.printAt);
  // The name is the point of the film. Its last letter lands 0.8 s after printing starts, so the
  // strip never lifts sooner than a beat after that, whatever cue the episode gives.
  const liftAt = Math.max(t(v.liftAt), printAt + 1.25);
  sfx?.('slide', r3(wipeAt), 0.4); // the strip wipes over the word
  const letters = [...v.name].map((c) => `<span class="lt">${c === ' ' ? '&#160;' : esc(c)}</span>`).join('');
  const markLines = port ? v.mark : [v.mark.join(' ')];

  const css = `
    .hero { font-size: 200px; line-height: 1; letter-spacing: -0.012em; white-space: nowrap; }
    .grow, .wipe { position: absolute; inset: 0; }
    .wipe { background: var(--paper); }
    .nm { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; text-transform: uppercase; letter-spacing: 0.14em; color: var(--ink); font-weight: 600; white-space: nowrap; }
    .lt { display: inline-block; }
    .mark { font-size: 100px; line-height: 0.98; text-transform: uppercase; white-space: nowrap; letter-spacing: 0.01em; }
    .cta { font-weight: 600; letter-spacing: 0.04em; white-space: nowrap; }
    .next { opacity: 0.72; white-space: nowrap; }
    .cta, .next { display: block; text-align: center; }`;

  const html = `
    ${clip(id, 'word', t(v.inAt), wipeAt + WIPE + 0.06 - t(v.inAt), `<div class="a fh-disp hero" id="${id}-word-a">${esc(v.word)}</div>`)}
    ${clip(id, 'bar', wipeAt, liftAt - wipeAt + 0.32, `<div class="grow" id="${id}-bar-grow"><div class="wipe" id="${id}-bar-wipe"></div><div class="nm fh-mono" data-layout-allow-overlap id="${id}-nm">${letters}</div></div>`, {}, COVERS)}
    ${clip(id, 'mark', liftAt + 0.1, dur - liftAt - 0.1, markLines.map((m) => `<div class="a fh-disp mark" id="${id}-mk${markLines.indexOf(m)}-a">${esc(m)}</div>`).join(''), { x: 0, y: 0 })}
    ${typed(id, 'cta', v.cta, t(v.ctaAt), rest(dur, t(v.ctaAt)), { x: 0, y: 0 }, `font-size:${ctaPx}px;font-weight:600;letter-spacing:.04em;white-space:nowrap`, 'cta')}
    ${typed(id, 'next', v.next, t(v.nextAt), rest(dur, t(v.nextAt)), { x: 0, y: 0 }, `font-size:${nextPx}px;opacity:.72;white-space:nowrap`, 'next')}`;

  const build = `
    const word = document.querySelector($('#word-a'));
    const size = K.fit(word.textContent, '700 100px Oswald', L.w - 60, ${port ? 250 : 470});
    word.style.fontSize = size + 'px';
    // The word and its strip are placed from the face's own advance widths, as the hook's are: the
    // word leaves once the strip has covered it (behind the paper it is only paper on paper), and
    // a clip outside its window has no box to measure.
    const textW = K.textW(word.textContent, '700 ' + size + 'px Oswald', -0.012 * size);
    const left = L.x + (L.w - textW) / 2, top = L.y + (L.h - size) / 2;
    K.place($('#word'), left, top);
    tl.fromTo(word, { autoAlpha: 0, filter: 'blur(10px)' }, { autoAlpha: 1, filter: 'blur(0px)', duration: 0.2, ease: 'power3.out' }, ${r3(t(v.inAt))});
    const padX = size * 0.16, bh = size * 1.3, bw = textW + padX * 2;
    K.place($('#bar'), left - padX, top - size * 0.06);
    document.querySelector($('#bar')).style.width = bw + 'px';
    document.querySelector($('#bar')).style.height = bh + 'px';
    // the word is clipped away under the strip as the strip passes it
    K.wipe($('#bar-wipe'), ${r3(wipeAt)}, 0, 1, ${WIPE}, null, (p) => K.hideLeft($('#word'), Math.min(1, Math.max(0, (p * bw - padX) / textW))));
    document.querySelector($('#nm')).style.fontSize = Math.min(size * 0.26, (bw * 0.9) / ${('"' + v.name + '"').length} / 0.78) + 'px';
    tl.fromTo(Q('nm .lt'), { autoAlpha: 0, filter: 'blur(5px)' }, { autoAlpha: 1, filter: 'blur(0px)', duration: 0.2, stagger: 0.045, ease: 'power2.out' }, ${r3(printAt)});
    tl.to([$('#word-a'), $('#nm')], { autoAlpha: 0, duration: 0.12, ease: 'power1.in' }, ${r3(liftAt)});
    tl.fromTo($('#bar-grow'), { scale: 1, transformOrigin: '50% 0%' }, { scale: 0.25, autoAlpha: 0, duration: 0.26, ease: 'power3.in' }, ${r3(liftAt)});
    {
      const lines = document.querySelectorAll(Q('mark .a'));
      const s = K.fit(lines[0].textContent.toUpperCase(), '700 100px Oswald', L.w * 0.94, ${port ? 190 : 280}); // uppercased on screen, so measured so
      lines.forEach((el) => { el.style.fontSize = s + 'px'; el.style.display = 'block'; });
      const mh = s * 0.98 * lines.length, my = L.y + L.h * ${port ? '0.45' : '0.5'} - mh / 2 - ${port ? 20 : 40};
      lines.forEach((el, i) => tl.fromTo(el, { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 0.45, ease: 'power3.inOut' }, ${r3(liftAt + 0.1)} + i * 0.1));
      const first = K.rect(Q('mk0-a'));
      K.place($('#mark'), L.x + (L.w - first.w) / 2, my);
      const cy = my + mh + ${port ? 46 : 52};
      // below 840 px a phone keeps only 660 px clear, so the two lines centre in that width
      const cx = ${port ? '120 + 330' : 'L.x + L.w / 2'};
      [['cta', ${r3(t(v.ctaAt))}, ${ctaPx}], ['next', ${r3(t(v.nextAt))}, ${nextPx}]].forEach(([nm, at, px]) => {
        K.place($('#' + nm), 0, cy);
        const r = K.rect($('#' + nm + '-a'));
        const yy = nm === 'cta' ? cy : cy + ${port ? 52 : 60};
        K.place($('#' + nm), cx - r.w / 2, yy);
        K.type($('#' + nm + '-a'), at);
      });
    }`;

  return scene({ id, w, h, L, dur, ground, css, html, build });
}

const rest = (dur, at) => Math.max(0.1, dur - at);
