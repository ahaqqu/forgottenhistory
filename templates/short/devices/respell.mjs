// respell: the footnote is pulled back up, and the name is reshaped until it stops looking
// like one. Paper; it picks the footnote up in place and leaves under an ink flood.
//
// v: { small, kicker, kickAt, old, liftAt, tag, tagAt, lineA, aAt, lineB, bAt, roll, rollAt }
import { scene, clip, typed, esc, r3, paper, flood, OVERLAP } from './_kit.mjs';

export default function respell({ id, w, h, port, L, dur, ground, t, v, sfx }) {
  const kpx = port ? 34 : 44, SMALL = port ? 34 : 40, tagPx = port ? 34 : 44;
  const footBottom = L.y + L.h - 8;
  const heroY = L.y + (port ? 120 : 140);
  const liftAt = t(v.liftAt), rollAt = t(v.rollAt);
  const letters = [...v.roll].map((c) => `<span class="lt">${esc(c)}</span>`).join('');
  const fl = flood(id, dur, w, h, sfx);

  const pg = paper(
    id,
    `
      ${typed(id, 'fn', v.small, 0, liftAt + 0.02, { x: L.x, y: r3(footBottom - SMALL) }, `font-family:var(--display);font-weight:700;font-size:${SMALL}px;line-height:1;text-transform:uppercase`, '', OVERLAP)}
      ${clip(id, 'rule', 0, liftAt + 0.02, `<div class="a fill" id="${id}-rule-a" style="height:2px;background:var(--ink)"></div>`, { x: L.x, y: r3(footBottom - SMALL * 1.25 - 14), w: 320, h: 2 })}
      ${typed(id, 'kick', v.kicker, t(v.kickAt), dur - t(v.kickAt), { x: L.x, y: L.y }, `font-size:${kpx}px;letter-spacing:.06em;text-transform:uppercase`)}
      ${clip(id, 'old', liftAt, Math.max(0.1, rollAt - liftAt), `<div class="a fh-mono word" id="${id}-old-a">${esc(v.old)}</div>`, { x: L.x, y: r3(heroY) }, OVERLAP)}
      ${clip(id, 'new', rollAt, dur - rollAt, `<div class="a fh-mono word" id="${id}-new-a">${letters}</div>`, { x: L.x, y: r3(heroY) })}
      ${typed(id, 'tag', v.tag, t(v.tagAt), dur - t(v.tagAt), { x: L.x, y: 0 }, `font-size:${tagPx}px`)}
      ${typed(id, 'lineA', v.lineA, t(v.aAt), dur - t(v.aAt), { x: L.x, y: 0 }, `font-size:${tagPx}px;font-weight:600`)}
      ${typed(id, 'lineB', v.lineB, t(v.bAt), dur - t(v.bAt), { x: L.x, y: 0 }, `font-size:${tagPx}px`)}`,
    false,
  );

  const css = `
    .word { font-size: 100px; line-height: 1; white-space: nowrap; font-weight: 600; }
    .lt { display: inline-block; }`;

  const build = `
    const s = K.fit(${'"' + v.roll + '"'}, '600 100px "IBM Plex Mono"', L.w * 0.94, 320);
    document.querySelector($('#old-a')).style.fontSize = s + 'px';
    document.querySelector($('#new-a')).style.fontSize = s + 'px';
    K.type($('#kick-a'), ${r3(t(v.kickAt))});
    tl.to([$('#fn-a'), $('#rule-a')], { autoAlpha: 0, duration: 0.1, ease: 'none' }, ${r3(liftAt - 0.04)});
    tl.fromTo($('#old-a'), { x: 0, y: ${r3(footBottom - SMALL - heroY)}, scale: ${SMALL} / s, transformOrigin: '0% 100%', autoAlpha: 0 }, { y: 0, scale: 1, duration: 0.42, ease: 'power3.inOut' }, ${r3(liftAt)});
    tl.to($('#old-a'), { autoAlpha: 1, duration: 0.1, ease: 'none' }, ${r3(liftAt)});
    const y1 = ${r3(heroY)} + s * 1.1 + 30;
    K.place($('#tag'), L.x, y1);
    K.place($('#lineA'), L.x, y1 + ${tagPx} * 1.5);
    K.place($('#lineB'), L.x, y1 + ${tagPx} * 3);
    K.type($('#tag-a'), ${r3(t(v.tagAt))});
    K.type($('#lineA-a'), ${r3(t(v.aAt))});
    K.type($('#lineB-a'), ${r3(t(v.bAt))});
    {
      const TARGET = ${JSON.stringify([...v.roll])}, GL = 'abcdefghijklmnopqrstuvwxyz';
      const spans = document.querySelectorAll(Q('new-a .lt'));
      TARGET.forEach((ch, i) => {
        const st = { p: 0 };
        tl.fromTo(st, { p: 0 }, { p: 1, duration: 0.07 * (i + 1), ease: 'none', onUpdate: () => { spans[i].textContent = st.p >= 1 ? ch : GL[Math.floor((st.p * 23 + i * 7) * 6) % 26]; } }, ${r3(rollAt)});
      });
    }
${fl.build}`;

  return scene({ id, w, h, L, dur, ground, css, html: pg.html + '\n    ' + fl.html, build });
}
