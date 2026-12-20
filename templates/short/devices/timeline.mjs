// timeline: years claimed, and the places where it happened. Paper.
//
// v: { from, to, barTo, barAt, nodes: [{ label, year, at, side: 'above' | 'below' }],
//      slaps?: true (landing on ink), flood?: true (leaving under ink) }
import { scene, clip, line, esc, r3, paper, flood } from './_kit.mjs';

export default function timeline({ id, w, h, port, L, dur, ground, t, v, sfx }) {
  const ry = L.y + L.h * (port ? 0.4 : 0.5);
  const labPx = port ? 58 : 84, tPx = port ? 30 : 34;
  const span = v.to - v.from;
  const X = (year) => L.x + ((year - v.from) / span) * L.w;
  const years = [];
  for (let y = v.from + 100; y < v.to; y += 100) years.push(y);

  const pg = paper(id, `
      ${clip(id, 'rule', 0.02, dur, `<div class="a fill" id="${id}-rule-a" style="height:2px;background:var(--ink)"></div>`, { x: L.x, y: ry - 1, w: L.w, h: 2 })}
      ${clip(id, 'ticks', 0.1, dur, years.map((y) => `<div class="tk" style="left:${r3(X(y) - L.x)}px"></div><div class="a fh-mono tl" style="left:${r3(X(y) - L.x - 22)}px">${y}</div>`).join(''), { x: L.x, y: ry, w: L.w, h: 70 })}
      ${clip(id, 'band', t(v.barAt), dur - t(v.barAt), `<div class="a fill" id="${id}-band-a" style="background:var(--ink)"></div>`, { x: X(v.from), y: ry - 16, w: X(v.barTo) - X(v.from), h: 32 })}
      ${v.nodes.map((n, i) => clip(id, `dot${i}`, t(n.at), dur - t(n.at), `<div class="a fill dot" id="${id}-dot${i}-a"></div>`, { x: X(n.year) - 13, y: ry - 13, w: 26, h: 26 }) + line(id, `nd${i}`, esc(n.label), t(n.at), dur - t(n.at), { x: 0, y: 0 }, `font-size:${labPx}px;line-height:1;text-transform:uppercase;white-space:nowrap`)).join('\n      ')}
    `, v.slaps, sfx);
  const fl = v.flood ? flood(id, dur, w, h, sfx) : null;
  sfx?.('slide-long', r3(t(v.barAt)), 0.3); // the ink band
  v.nodes.forEach((n) => sfx?.('tick', r3(t(n.at) + 0.12), 0.3)); // each place lands

  const css = `
    .tk { position: absolute; top: 0; width: 2px; height: 14px; background: var(--ink); }
    .tl { position: absolute; top: 22px; font-size: ${tPx}px; opacity: 0; }
    .dot { border-radius: 50%; background: var(--ink); border: 5px solid var(--paper); } /* read on the page and on the band */
    .nd { margin-top: ${port ? 20 : 0}px; }`;

  const build = `
    K.wipe($('#rule-a'), 0.02, 0, 1, 0.5, 'power3.out');
    document.querySelectorAll(Q('ticks .a')).forEach((el, i) => tl.fromTo(el, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.1 }, 0.15 + i * 0.03));
    K.wipe($('#band-a'), ${r3(t(v.barAt))}, 0, 1, 1.15, 'power2.inOut');
    ${v.nodes
      .map((n, i) => {
        const y = n.side === 'below' ? ry + 84 : ry - labPx - 44; // below the line: clear of the year labels
        return `    tl.fromTo($('#dot${i}-a'), { scale: 0 }, { scale: 1, duration: 0.22, ease: 'back.out(1.5)' }, ${r3(t(n.at))});
    {
      const r = K.rect($('#nd${i}-a'));
      K.place($('#nd${i}'), Math.max(L.x, Math.min(${r3(X(n.year))} - r.w / 2, L.x + L.w - r.w)), ${r3(y)});
    }
    tl.fromTo($('#nd${i}-a'), { autoAlpha: 0, y: ${n.side === 'below' ? 22 : -26}, filter: 'blur(8px)' }, { autoAlpha: 1, y: 0, filter: 'blur(0px)', duration: 0.25, ease: 'power3.out' }, ${r3(t(n.at))});`;
      })
      .join('\n')}${pg.build ? '\n' + pg.build : ''}${fl ? '\n' + fl.build : ''}`;

  return scene({
    id, w, h, L, dur, ground, css,
    html: pg.html + (fl ? '\n    ' + fl.html : ''),
    build,
  });
}
