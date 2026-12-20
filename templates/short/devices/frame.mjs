// frame: the story a viewer was taught, as a strip of years with the middle inked out.
// Ink ground, paper strip. Its two headings sit above the strip, clear of the bar.
//
// v: { kicker, kickAt, romeAt, darkAt, baghdadAt, strikeAt, noteAt, note,
//      left, right, dark, mark, year }
import { scene, clip, typed, line, esc, r3 } from './_kit.mjs';

// the strip is meant to cover its own mark once the bar arrives: that is what the scene says
const COVERS = 'data-layout-allow-occlusion';

export default function frame({ id, w, h, port, L, dur, ground, t, v, sfx }) {
  const strip = port ? { x: 60, y: 410, w: 960, h: 440 } : { x: 60, y: 290, w: 1800, h: 270 };
  const kpx = port ? 34 : 44, labPx = port ? 70 : 110, darkPx = port ? 124 : 170;
  const markPx = port ? 30 : 32, notePx = port ? 34 : 44;
  // years run 0 to 1600 across the strip, inside a 60 px margin
  const X = (year) => 60 + (year / 1600) * (strip.w - 120); // strip-relative
  const barX = X(500), barW = X(1300) - X(500);
  const darkAt = t(v.darkAt);
  sfx?.('slap-b', 0, 0.45); // the strip lands
  sfx?.('slide', r3(darkAt), 0.4); // the ink bar wipes across it
  sfx?.('slide', r3(t(v.strikeAt)), 0.3); // the strike
  const kickY = port ? L.y - 6 : L.y; // on a phone it clears the heading below it and stays inside 288 px
  const headY = strip.y - labPx - (port ? 4 : 20);
  const ejY = strip.y + strip.h + 30;
  const noteY = ejY + (port ? 70 : 88);
  const rest = (at) => Math.max(0.1, dur - at);

  const css = `
    .ruler { position: absolute; left: 60px; right: 60px; top: calc(50% - 1px); height: 2px; background: var(--ink); }
    .lab { font-size: ${labPx}px; line-height: 1; text-transform: uppercase; white-space: nowrap; }
    .dk { font-size: ${darkPx}px; line-height: 1; text-transform: uppercase; white-space: nowrap; color: var(--paper); }
    .mk { font-size: ${markPx}px; color: var(--ink); }
    .mdot { position: absolute; width: 14px; height: 14px; border-radius: 50%; background: var(--ink); }
    .ej { display: flex; align-items: center; gap: 14px; }
    .edot { width: 14px; height: 14px; border-radius: 50%; background: var(--paper); }
    .ejt { font-size: ${port ? 40 : 44}px; font-weight: 600; white-space: nowrap; }
    .strike { background: var(--red); }`;

  const html = `
    ${typed(id, 'kick', v.kicker, t(v.kickAt), rest(t(v.kickAt)), { x: 0, y: kickY }, `font-size:${kpx}px;letter-spacing:.06em;text-transform:uppercase`)}
    ${line(id, 'left', esc(v.left), t(v.romeAt), rest(t(v.romeAt)), { x: port ? L.x : strip.x, y: r3(headY) }, '', 'lab')}
    ${line(id, 'right', esc(v.right), t(v.romeAt) + 0.12, rest(t(v.romeAt) + 0.12), { x: 0, y: r3(headY) }, '', 'lab')}
    ${clip(id, 'strip', 0, dur, `<div class="a fill fh-paper" id="${id}-strip-a">
        <div class="fh-grain" data-layout-ignore></div>
        <div class="ruler"></div>
        ${clip(id, 'mark', t(v.romeAt), darkAt - t(v.romeAt) + 0.02, `<div class="a mdot" id="${id}-markdot-a" style="left:${r3(X(v.year) - 7)}px;top:${r3(strip.h / 2 - 7)}px"></div><div class="a fh-mono fh-typed mk" id="${id}-mark-a" style="position:absolute;left:${r3(X(v.year) - 110)}px;top:${r3(strip.h / 2 - 6 - markPx * 1.35)}px">${esc(v.mark)}</div>`, { x: 0, y: 0, w: strip.w, h: strip.h })}
        ${clip(id, 'bar', darkAt, dur - darkAt, `<div class="a fill" id="${id}-bar-a" style="background:var(--ink)"></div>`, { x: r3(barX), y: 3, w: r3(barW), h: strip.h - 6 })}
      </div>`, { ...strip }, COVERS)}
    ${line(id, 'dark', esc(v.dark), darkAt + 0.3, rest(darkAt + 0.3), { x: 0, y: 0 }, '', 'dk')}
    ${clip(id, 'strike', t(v.strikeAt), rest(t(v.strikeAt)), `<div class="a fill strike" id="${id}-strike-a"></div>`, { x: 0, y: 0, w: 10, h: 10 }, COVERS)}
    ${clip(id, 'ej', t(v.baghdadAt), rest(t(v.baghdadAt)), `<div class="a ej" id="${id}-ej-a"><span class="edot"></span><span class="fh-mono fh-typed ejt" id="${id}-ejt-a">${esc(v.mark)}</span></div>`, { x: 0, y: r3(ejY) })}
    ${typed(id, 'note', v.note, t(v.noteAt), rest(t(v.noteAt)), { x: 0, y: r3(noteY) }, `font-size:${notePx}px;font-weight:600`)}`;

  const build = `
    tl.fromTo($('#strip-a'), { scale: 1.06 }, { scale: 1, duration: 0.28, ease: 'power3.out' }, 0);
    K.type($('#kick-a'), ${r3(t(v.kickAt))});
    {
      // the kicker ends at the right margin, above the strip's right heading
      const k = K.rect($('#kick-a'));
      K.place($('#kick'), L.x + L.w - k.w - ${port ? 8 : 0}, ${r3(kickY)});
      const r = K.rect($('#right-a'));
      K.place($('#right'), ${port ? L.x + L.w - 8 : strip.x + strip.w} - r.w, ${r3(headY)});
      [$('#left-a'), $('#right-a')].forEach((sel, i) => tl.fromTo(sel, { autoAlpha: 0, y: 22, filter: 'blur(8px)' }, { autoAlpha: 1, y: 0, filter: 'blur(0px)', duration: 0.25, ease: 'power3.out' }, ${r3(t(v.romeAt))} + i * 0.12));
    }
    K.type($('#mark-a'), ${r3(t(v.romeAt) + 0.1)});
    K.wipe($('#bar-a'), ${r3(darkAt)}, 0, 1, 0.5, 'power3.inOut');
    {
      const d = K.rect($('#dark-a'));
      K.place($('#dark'), ${r3(strip.x + barX + barW / 2)} - d.w / 2, ${r3(strip.y + strip.h / 2)} - d.h / 2);
      tl.fromTo($('#dark-a'), { autoAlpha: 0, filter: 'blur(10px)' }, { autoAlpha: 1, filter: 'blur(0px)', duration: 0.2, ease: 'power3.out' }, ${r3(darkAt + 0.38)});
      const b = K.rect($('#dark')), s = document.querySelector($('#strike'));
      s.style.left = (b.x - 26) + 'px';
      s.style.top = (b.y + b.h * 0.42) + 'px';
      s.style.width = (b.w + 52) + 'px';
      s.style.height = ${port ? 13 : 18} + 'px';
    }
    tl.fromTo($('#ej-a'), { y: -44, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.28, ease: 'power3.out' }, ${r3(t(v.baghdadAt))});
    K.place($('#ej'), Math.max(L.x, ${r3(strip.x + X(v.year))} - ${port ? 124 : 40}), ${r3(ejY)}); // on a phone the label ends before 780 px
    K.type($('#ejt-a'), ${r3(t(v.baghdadAt) + 0.12)});
    K.wipe($('#strike-a'), ${r3(t(v.strikeAt))}, 0, 1, 0.2, 'power3.in');
    K.place($('#note'), 0, ${r3(noteY)});
    const n = K.rect($('#note-a'));
    K.place($('#note'), ${port ? '120 + (660 - n.w) / 2' : 'L.x + (L.w - n.w) / 2'}, ${r3(noteY)}); // under 840 px a phone keeps 660 px clear
    K.type($('#note-a'), ${r3(t(v.noteAt))});`;

  return scene({ id, w, h, L, dur, ground, css, html, build });
}
