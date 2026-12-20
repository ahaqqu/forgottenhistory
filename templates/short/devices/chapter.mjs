// chapter: a numbered divider page in a Deep Dive. Paper; it lands with a slap.
//
// v: { number, title, at (cue), line?, lineAt?, flood? (leave under ink) }
import { scene, typed, line, esc, r3, paper, flood } from './_kit.mjs';

export default function chapter({ id, w, h, port, L, dur, ground, t, v, sfx }) {
  const numPx = port ? 200 : 280;
  const linePx = port ? 40 : 52;
  const at = t(v.at);
  const lineAt = t(v.lineAt ?? v.at) + 0.9;
  const rest = (x) => Math.max(0.1, dur - x);
  const fl = v.flood ? flood(id, dur, w, h, sfx) : null;

  const pg = paper(
    id,
    `
      ${line(id, 'num', String(v.number).padStart(2, '0'), at, rest(at), { x: L.x, y: L.y }, `font-size:${numPx}px;line-height:.92;text-transform:uppercase;white-space:nowrap`)}
      ${line(id, 'title', esc(v.title), at + 0.4, rest(at + 0.4), { x: L.x, y: 0 }, 'font-size:100px;line-height:1;text-transform:uppercase;white-space:nowrap')}
      ${v.line ? typed(id, 'line', v.line, lineAt, rest(lineAt), { x: L.x, y: 0 }, `font-size:${linePx}px`) : ''}`,
    true,
    sfx,
  );

  const build = `
    tl.fromTo($('#num-a'), { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 0.25, ease: 'power3.out' }, ${r3(at)});
    {
      const title = document.querySelector($('#title-a'));
      title.style.fontSize = K.fit(title.textContent.toUpperCase(), '700 100px Oswald', L.w * 0.9, ${port ? 96 : 170}) + 'px'; // uppercased on screen, so measured so
      const ty = L.y + ${numPx} * 0.92 + ${port ? 26 : 36};
      K.place($('#title'), L.x, ty);
      tl.fromTo(title, { autoAlpha: 0, filter: 'blur(10px)' }, { autoAlpha: 1, filter: 'blur(0px)', duration: 0.25, ease: 'power3.out' }, ${r3(at + 0.4)});
      ${v.line ? `K.place($('#line'), L.x, ty + parseFloat(title.style.fontSize) * 1.1 + ${port ? 18 : 26});` : ''}
    }
    ${v.line ? `K.type($('#line-a'), ${r3(lineAt)});` : ''}
${pg.build}${fl ? '\n' + fl.build : ''}`;

  return scene({ id, w, h, L, dur, ground, html: pg.html + (fl ? '\n    ' + fl.html : ''), build });
}
