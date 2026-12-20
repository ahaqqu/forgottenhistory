// person: a typed record of who someone was, and the thing they made.
//
// Paper. Made to follow a heroWord whose strip grew into this page, so it lands still and
// keeps the same two name lines that "latin" picks up next.
//
// v: { kicker, kickAt, words: [{ text, at }], last: { text, at },
//      sheetAt, digits (string, or an array for one row a line), digitsAt, label, labelAt }
import { scene, clip, typed, line, esc, r3, paper, LOWER } from './_kit.mjs';

const DIGIT_FACE = 'Noto Naskh Arabic';

export default function person({ id, w, h, port, L, dur, ground, t, v, sfx }) {
  const kpx = port ? 34 : 44;
  const sheetW = port ? 660 : 1240, sheetH = port ? 380 : 240; // a phone's sheet sits below 840 px, where 660 px are clear
  // a phone's sheet reaches below 840 px, so it sits in LOWER, where 660 px are clear on every app
  const sheet = { x: (port ? LOWER.x : L.x) + ((port ? LOWER.w : L.w) - sheetW) / 2, y: L.y + L.h - sheetH - 12, w: sheetW, h: sheetH };
  // a digit a span: isolated runs keep their written order (loose Arabic-Indic digits would
  // otherwise be laid out right to left between the spaces)
  // on a phone a row of ten is two rows of five
  const single = [...v.digits.replace(/ /g, '')];
  const given = Array.isArray(v.digits) ? v.digits : port && single.length > 6 ? [single.slice(0, 5).join(' '), single.slice(5).join(' ')] : [v.digits];
  const rows = given.map((r) => [...r.replace(/ /g, '')].map((d) => `<span class="dg">${esc(d)}</span>`).join(''));
  const digitsAt = t(v.digitsAt), labelAt = t(v.labelAt);
  const lastLetters = [...v.last.text].map((c) => `<span class="lt">${esc(c)}</span>`).join('');
  sfx?.('slap-c', r3(t(v.sheetAt) + 0.24), 0.45); // the sheet lands at the end of its drop

  const css = `
    @font-face { font-family: '${DIGIT_FACE}'; src: url('assets/fonts/NotoNaskhArabic-Regular.ttf'); }
    #root .fh-disp { text-transform: uppercase; white-space: nowrap; }
    .wd, .lt { display: inline-block; }
    .sheet { overflow: hidden; }
    .ctr { position: absolute; left: 0; right: 0; text-align: center; }
    .dig { font-family: '${DIGIT_FACE}'; font-weight: 500; font-size: ${port ? 124 : 158}px; line-height: 1.1; }
    .dg { display: inline-block; margin: 0 ${port ? 0.06 : 0.1}em; }
    /* on a phone the sheet is only 660 wide: the label keeps 40 px of air at each side */
    .lab { font-size: ${port ? 30 : 38}px; }`;

  const rowTop = port ? [30, 172] : [22];
  const pg = paper(id, `
      ${typed(id, 'kick', v.kicker, t(v.kickAt), dur - t(v.kickAt), { x: L.x, y: L.y }, `font-size:${kpx}px;letter-spacing:.06em;text-transform:uppercase`)}
      ${line(id, 'n1', v.words.map((wd) => `<span class="wd">${esc(wd.text)}</span>`).join(' '), 0, dur, { x: L.x, y: L.y + kpx + 28 })}
      ${line(id, 'n2', lastLetters, t(v.last.at), dur - t(v.last.at), { x: L.x, y: 0 }, 'font-size:100px;line-height:1')}
      ${clip(id, 'sheet', t(v.sheetAt), dur - t(v.sheetAt), `<div class="a fill fh-sheet sheet" id="${id}-sheet-a">${rows.map((r, i) => `<div class="ctr" style="top:${rowTop[i]}px"><div class="a fh-typed dig" id="${id}-dig${i}-a">${r}</div></div>`).join('')}<div class="ctr" style="top:${port ? 318 : 172}px"><div class="a fh-mono fh-typed lab" id="${id}-lab-a">${esc(v.label)}</div></div></div>`, { ...sheet })}
    `, false);

  const build = `
    const s2 = K.fit(${'"' + v.last.text.toUpperCase() + '"'}, '700 100px Oswald', L.w, ${port ? 150 : 240}); // uppercased on screen, so measured so
    const s1 = Math.round(s2 * 0.56);
    const n1 = document.querySelector($('#n1-a')), n2 = document.querySelector($('#n2-a'));
    n1.style.fontSize = s1 + 'px'; n1.style.lineHeight = '1';
    n2.style.fontSize = s2 + 'px';
    K.place($('#n2'), L.x, L.y + ${kpx} + 28 + s1 * 1.12);
    K.type($('#kick-a'), ${r3(t(v.kickAt))});
    ${JSON.stringify(v.words.map((wd) => r3(t(wd.at))))}.forEach((at, i) => tl.fromTo(document.querySelectorAll(Q('n1-a .wd'))[i], { autoAlpha: 0, filter: 'blur(8px)' }, { autoAlpha: 1, filter: 'blur(0px)', duration: 0.14, ease: 'power3.out' }, at));
    tl.fromTo(Q('n2-a .lt'), { autoAlpha: 0, filter: 'blur(5px)' }, { autoAlpha: 1, filter: 'blur(0px)', duration: 0.16, stagger: 0.03, ease: 'power2.out' }, ${r3(t(v.last.at))});
    tl.fromTo($('#sheet-a'), { y: -280, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.24, ease: 'power3.in' }, ${r3(t(v.sheetAt))});
    ${rows.map((_, i) => `K.type($('#dig${i}-a'), ${r3(digitsAt + i * 0.45)}, 26);`).join('\n    ')}
    K.type($('#lab-a'), ${r3(labelAt)});
    // the sheet leaves where it is: dropping off the bottom would drag its label through a caption
    tl.to($('#sheet-a'), { y: 36, autoAlpha: 0, duration: 0.24, ease: 'power2.in' }, DUR - 0.26);`;

  return scene({ id, w, h, L, dur, ground, css, html: pg.html, build, faces: [`500 100px "${DIGIT_FACE}"`] });
}
