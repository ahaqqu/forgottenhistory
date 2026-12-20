// verdict: the stamp. A typed ledger underneath says what survived and what did not.
// Paper; it leaves under an ink flood.
//
// v: { stamp: [line1, line2], stampAt,
//      rows: [{ col, colAt, val?, valAt?, bar?: { at } }] }   two rows, the second loses its value
import { scene, clip, paper, flood, r3, esc } from './_kit.mjs';

export default function verdict({ id, w, h, port, L, dur, ground, t, v, sfx }) {
  const SW = port ? 720 : 1080, SH = port ? 440 : 380;
  const s1 = port ? 118 : 176, s2 = port ? 82 : 112;
  const fpx = port ? 36 : 58;
  const stampAt = t(v.stampAt);
  sfx?.('stamp', r3(stampAt), 0.8); // the one thud in the film
  const lx = port ? L.x : w / 2 - 600;
  const ly = port ? L.y + 500 : L.y + 520;
  const rest = (at) => Math.max(0.1, dur - at);

  const rowHtml = v.rows
    .map(
      (r, i) => `
      ${clip(id, `r${i}`, t(r.colAt), rest(t(r.colAt)), `<div class="a fh-mono row">
          <span class="a fh-mono fh-typed col" id="${id}-r${i}c-a">${esc(r.col)}</span>${
            r.bar
              ? `<span class="blk" id="${id}-r${i}b" style="width:16ch"></span>`
              : `<span class="a fh-mono fh-typed val" id="${id}-r${i}v-a">${esc(r.val)}</span>`
          }</div>`, { x: lx, y: r3(ly + i * fpx * 1.6) })}`,
    )
    .join('');

  const pg = paper(
    id,
    `
      ${clip(id, 'stamp', stampAt - 0.1, rest(stampAt - 0.1), `<div class="a fill" id="${id}-stamp-a"><div class="tilt"><div class="fr1"><div class="fr2"><div class="fh-disp st1">${esc(v.stamp[0])}</div><div class="fh-disp st2">${esc(v.stamp[1])}</div></div></div></div></div>`, { x: port ? L.x : w / 2 - SW / 2, y: port ? L.y + 10 : L.y + 40, w: SW, h: SH })}
      ${rowHtml}`,
    true,
    sfx,
  );
  const fl = flood(id, dur, w, h, sfx);

  const css = `
    .tilt { position: absolute; inset: 0; transform: rotate(-6deg); }
    .fr1 { position: absolute; inset: 0; border: 8px solid var(--red); display: flex; align-items: center; justify-content: center; }
    .fr2 { border: 3px solid var(--red); padding: 14px 46px; text-align: center; color: var(--red); white-space: nowrap; }
    .st1 { font-size: ${s1}px; line-height: 1; text-transform: uppercase; letter-spacing: 0.01em; }
    .st2 { font-size: ${s2}px; line-height: 1.15; text-transform: uppercase; letter-spacing: 0.04em; }
    .row { display: flex; align-items: baseline; gap: 3ch; font-size: ${fpx}px; }
    .col { display: inline-block; width: 14ch; white-space: pre; }
    .blk { display: inline-block; height: 1.05em; background: var(--ink); transform-origin: left center; }
    .val { white-space: pre; }`;

  const build = `
    tl.fromTo($('#stamp-a'), { scale: 1.6 }, { scale: 1, duration: 0.1, ease: 'power3.in' }, ${r3(stampAt - 0.1)});
    ${v.rows
      .map((r, i) => {
        const out = [`    K.type($('#r${i}c-a'), ${r3(t(r.colAt))});`];
        if (r.bar) out.push(`    K.wipe($('#r${i}b'), ${r3(t(r.bar.at))}, 0, 1, 0.3, 'power3.in');`);
        else out.push(`    K.type($('#r${i}v-a'), ${r3(t(r.valAt))});`);
        return out.join('\n');
      })
      .join('\n')}
${pg.build}
${fl.build}`;

  return scene({ id, w, h, L, dur, ground, css, html: pg.html + '\n    ' + fl.html, build });
}
