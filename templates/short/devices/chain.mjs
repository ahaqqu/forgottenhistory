// chain: where an everyday word came from. Ink.
//
// v: { items: [{ text, kind: 'src' | 'hero', at, note?, noteAt? }],
//      links: [{ between: [i, j], at }],          the arrows, each on its own cue
//      underline?: { item, at },                 the link the word travelled through
//      kicker?: { text, at } }                    a small typed line for the corner, while the word is still to come
import { scene, clip, typed, esc, r3, LOWER } from './_kit.mjs';

export default function chain({ id, w, h, port, L, dur, ground, t, v }) {
  const srcPx = port ? 66 : 100, notePx = port ? 32 : 36, arwPx = port ? 64 : 88;
  const arrow = port ? '↓' : '→';
  const after = new Map(); // item index => the link that stands to its right
  for (const l of v.links ?? []) after.set(l.between[0], l);

  const css = `
    .row { position: absolute; display: flex; align-items: center; justify-content: center; gap: ${port ? 10 : 56}px; ${port ? 'flex-direction: column;' : ''} }
    .cell { display: flex; flex-direction: column; align-items: center; position: relative; }
    .cell .clip { position: relative; }
    .src { font-size: ${srcPx}px; letter-spacing: 0.02em; }
    .hero { font-size: 200px; line-height: 1; letter-spacing: -0.012em; white-space: nowrap; }
    .note { font-size: ${notePx}px; opacity: 0.78; }
    .arw { font-size: ${arwPx}px; line-height: 1; opacity: 0; }
    .ul { position: absolute; left: 0; right: 0; bottom: -14px; height: 6px; background: var(--paper); }`;

  const itemHtml = v.items
    .map((it, i) => {
      const at = t(it.at);
      const noteAt = it.noteAt ? t(it.noteAt) : at + 0.3;
      const body =
        it.kind === 'hero'
          ? `<div class="a fh-disp hero" id="${id}-it${i}-a">${esc(it.text)}</div>`
          : `<div class="a fh-mono fh-typed src" id="${id}-it${i}-a">${esc(it.text)}</div>${v.underline && v.underline.item === i ? `<div class="ul" id="${id}-ul${i}"></div>` : ''}`;
      const link = after.get(i);
      const arw = link ? `<div class="cell"><div class="a fh-mono arw" id="${id}-ar${link.between[0]}-${link.between[1]}">${arrow}</div></div>` : '';
      return `
      <div class="cell">
        ${clip(id, `it${i}`, at, dur - at, body)}
        ${it.note ? typed(id, `nt${i}`, it.note, noteAt, dur - noteAt, {}, `font-size:${notePx}px;opacity:.78`) : ''}
      </div>${arw}`;
    })
    .join('');

  const build = v.items
    .map((it, i) => {
      const at = r3(t(it.at));
      if (it.kind === 'hero') {
        return `    document.querySelector($('#it${i}-a')).style.fontSize = K.fit(${'"' + it.text + '"'}, '700 100px Oswald', ${port ? LOWER.w : 820}, ${port ? 230 : 300}) + 'px';
    tl.fromTo($('#it${i}-a'), { autoAlpha: 0, filter: 'blur(10px)' }, { autoAlpha: 1, filter: 'blur(0px)', duration: 0.2, ease: 'power3.out' }, ${at});`;
      }
      return `    K.type($('#it${i}-a'), ${at});
${it.note && it.noteAt ? `    K.type($('#nt${i}-a'), ${r3(t(it.noteAt))});` : ''}`;
    })
    .join('\n');

  const links = (v.links ?? [])
    .map((l) => `    tl.fromTo($('#ar${l.between[0]}-${l.between[1]}'), { autoAlpha: 0, ${port ? 'y: -14' : 'x: -22'} }, { autoAlpha: 1, x: 0, y: 0, duration: 0.2, ease: 'power3.out' }, ${r3(t(l.at))});`)
    .join('\n');
  const ul = v.underline ? `    K.wipe($('#ul${v.underline.item}'), ${r3(t(v.underline.at))}, 0, 1, 0.3, 'power3.out');` : '';

  const kpx = port ? 34 : 44;
  const kicker = v.kicker
    ? { html: typed(id, 'kick', v.kicker.text, t(v.kicker.at), dur - t(v.kicker.at), { x: L.x, y: L.y }, `font-size:${kpx}px;letter-spacing:.06em;text-transform:uppercase`), build: `    K.type($('#kick-a'), ${r3(t(v.kicker.at))});` }
    : { html: '', build: '' };

  return scene({ id, w, h, L, dur, ground, css, html: `${kicker.html}<div class="row" style="left:${port ? LOWER.x : L.x}px;top:${L.y}px;width:${port ? LOWER.w : L.w}px;height:${L.h}px">${itemHtml}</div>`, build: [build, links, ul, kicker.build].filter(Boolean).join('\n') });
}
