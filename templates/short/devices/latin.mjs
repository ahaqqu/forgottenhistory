// latin: the same name, now in a Latin manuscript. Paper; it carries the record over from
// "person" without a visible cut and ends under an ink flood.
//
// v: { oldKicker, kicker, kickAt, name, swapTo, swapAt, quote, quoteAt, translation, transAt }
import { scene, clip, typed, line, esc, r3, flood, paper, OVERLAP } from './_kit.mjs';

export default function latin({ id, w, h, port, L, dur, ground, t, v, sfx }) {
  const kpx = port ? 34 : 44;
  const f = flood(id, dur, w, h, sfx);
  const css = `
    #root .fh-disp { text-transform: uppercase; white-space: nowrap; font-size: 100px; line-height: 1; }
    .alg { font-family: var(--mono); font-weight: 600; white-space: nowrap; font-size: 100px; line-height: 1; }
    .quote { font-size: ${port ? 60 : 116}px; letter-spacing: -0.01em; line-height: 1.15; }
    .trans { color: var(--red); font-weight: 600; font-size: ${port ? 42 : 68}px; line-height: 1.2; }`;

  const pg = paper(id, `
      ${typed(id, 'old', v.oldKicker, 0, t(v.kickAt) + 0.1, { x: L.x, y: L.y }, `font-size:${kpx}px;letter-spacing:.06em;text-transform:uppercase`, '', OVERLAP)}
      ${typed(id, 'kick', v.kicker, t(v.kickAt), dur - t(v.kickAt), { x: L.x, y: L.y }, `font-size:${kpx}px;letter-spacing:.06em;text-transform:uppercase`, '', OVERLAP)}
      ${line(id, 'n2', esc(v.name), 0, t(v.swapAt) + 0.3, { x: L.x, y: 0 }, '', '', OVERLAP)}
      ${clip(id, 'alg', t(v.swapAt) + 0.06, dur - t(v.swapAt) - 0.06, `<div class="a alg" id="${id}-alg-a">${esc(v.swapTo)}</div>`, { x: L.x, y: 0 }, OVERLAP)}
      ${typed(id, 'quote', v.quote, t(v.quoteAt), dur - t(v.quoteAt), { x: L.x, y: 0 }, `font-size:${port ? 60 : 116}px;letter-spacing:-0.01em;line-height:1.15`)}
      ${typed(id, 'trans', v.translation, t(v.transAt), dur - t(v.transAt), { x: L.x, y: 0 }, `color:var(--red);font-weight:600;font-size:${port ? 42 : 68}px;line-height:1.2`)}
    `, false);

  const build = `
    const s2 = K.fit(${'"' + v.name + '"'}, '700 100px Oswald', L.w, ${port ? 150 : 240});
    const s1 = Math.round(s2 * 0.56);
    const n2 = document.querySelector($('#n2-a'));
    n2.style.fontSize = s2 + 'px';
    K.place($('#n2'), L.x, L.y + ${kpx} + 28 + s1 * 1.12);
    tl.to($('#old-a'), { autoAlpha: 0, duration: 0.08, ease: 'none' }, ${r3(t(v.kickAt))});
    K.type($('#kick-a'), ${r3(t(v.kickAt))});
    const r = K.rect($('#n2'));
    const alg = document.querySelector($('#alg-a'));
    alg.style.fontSize = K.fit(${'"' + v.swapTo + '"'}, '600 100px "IBM Plex Mono"', r.w, 420) + 'px';
    const ar = K.rect($('#alg-a'));
    K.place($('#alg'), r.x, r.y + (r.h - ar.h) / 2);
    tl.to($('#n2-a'), { autoAlpha: 0, filter: 'blur(8px)', duration: 0.15, ease: 'power2.in' }, ${r3(t(v.swapAt))});
    tl.fromTo($('#alg-a'), { autoAlpha: 0, filter: 'blur(8px)' }, { autoAlpha: 1, filter: 'blur(0px)', duration: 0.2, ease: 'power3.out' }, ${r3(t(v.swapAt) + 0.08)});
    const rr = K.rect($('#alg'));
    K.place($('#quote'), L.x, rr.y + rr.h + ${port ? 34 : 44});
    K.type($('#quote-a'), ${r3(t(v.quoteAt))}, 15);
    const qr = K.rect($('#quote'));
    K.place($('#trans'), L.x, qr.y + qr.h + ${port ? 20 : 28});
    K.type($('#trans-a'), ${r3(t(v.transAt))});
${f.build}`;

  return scene({ id, w, h, L, dur, ground, css, html: pg.html + '\n    ' + f.html, build });
}
