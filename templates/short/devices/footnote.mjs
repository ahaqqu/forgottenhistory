// footnote: a name drops out of the story and into a footnote. Paper.
//
// v: { name, dropAt, note, noteAt }
import { scene, clip, typed, line, esc, r3, paper } from './_kit.mjs';

export default function footnote({ id, w, h, port, L, dur, ground, t, v, sfx }) {
  const SMALL = port ? 34 : 40, notePx = port ? 46 : 64;
  const footBottom = L.y + L.h - 8;
  const noteY = L.y + (port ? 150 : 90);

  const pg = paper(
    id,
    `
      ${line(id, 'hero', esc(v.name), 0, dur, { x: 0, y: 0 }, 'font-size:100px;line-height:1;text-transform:uppercase;white-space:nowrap')}
      ${clip(id, 'rule', t(v.dropAt) + 0.1, dur - t(v.dropAt) - 0.1, `<div class="a fill" id="${id}-rule-a" style="height:2px;background:var(--ink)"></div>`, { x: L.x, y: r3(footBottom - SMALL * 1.25 - 14), w: 320, h: 2 })}
      ${typed(id, 'note', v.note, t(v.noteAt), dur - t(v.noteAt), { x: 0, y: noteY }, `font-size:${notePx}px;font-weight:600`)}`,
    true,
    sfx,
  );
  sfx?.('tick', r3(t(v.dropAt) + 0.4), 0.5); // the name comes to rest in the footnote

  const build = `
    const size = K.fit(${'"' + v.name.toUpperCase() + '"'}, '700 100px Oswald', L.w * 0.9, ${port ? 190 : 330}); // uppercased on screen, so measured so
    const hero = document.querySelector($('#hero-a'));
    hero.style.fontSize = size + 'px';
    K.place($('#hero'), 0, 0);
    const r = K.rect($('#hero-a'));
    K.place($('#hero'), L.x + (L.w - r.w) / 2, L.y + ${port ? 64 : 70}); // on a phone, low enough to clear the top edge while the page settles
    const rr = K.rect($('#hero'));
    tl.to($('#hero-a'), { x: L.x - rr.x, y: ${r3(footBottom)} - (rr.y + rr.h), scale: ${SMALL} / size, transformOrigin: '0% 100%', duration: 0.4, ease: 'power3.inOut' }, ${r3(t(v.dropAt))});
    K.wipe($('#rule-a'), ${r3(t(v.dropAt) + 0.1)}, 0, 1, 0.25, 'power3.out');
    K.place($('#note'), 0, ${r3(noteY)});
    const nr = K.rect($('#note-a'));
    K.place($('#note'), L.x + (L.w - nr.w) / 2, ${r3(noteY)});
    K.type($('#note-a'), ${r3(t(v.noteAt))});
${pg.build}`;

  return scene({ id, w, h, L, dur, ground, html: pg.html, build });
}
