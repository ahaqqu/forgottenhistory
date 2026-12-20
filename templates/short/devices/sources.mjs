// sources: the reading list at the end of a Deep Dive. Ink; each citation typed in turn.
//
// v: { kicker?, items: [{ text, at? }], at (cue for the first), every? (seconds between the rest; 0.9) }
//     One line of 70 characters or fewer per citation. Up to 10 fit on a 16:9 frame and 6 on a
//     phone: split a longer list over two scenes.
import { scene, clip, typed, esc, r3 } from './_kit.mjs';

export default function sources({ id, w, h, port, L, dur, ground, t, v }) {
  const kpx = port ? 34 : 44, px = port ? 30 : 38;
  const lead = port ? px * 2.7 : px * 1.5; // a phone wraps most citations to two lines
  const every = v.every ?? 0.9;
  let cursor = v.at ? t(v.at) : 0.6;
  const items = v.items.map((it) => {
    const at = it.at ? t(it.at) : r3(cursor);
    cursor = Math.max(at, cursor) + every;
    return { text: it.text, at };
  });
  const top = L.y + kpx + 36;
  const rest = (x) => Math.max(0.1, dur - x);

  const html = `
    ${typed(id, 'kick', v.kicker ?? 'Sources', 0.02, rest(0.02), { x: L.x, y: L.y }, `font-size:${kpx}px;letter-spacing:.06em;text-transform:uppercase`)}
    ${clip(id, 'rule', 0.02, dur, '<div class="a fill" id="' + id + '-rule-a" style="height:2px;background:var(--paper)"></div>', { x: L.x, y: r3(L.y + kpx + 16), w: L.w, h: 2 })}
    ${items
      .map((it, i) => typed(id, `src${i}`, it.text, it.at, rest(it.at), { x: L.x, y: r3(top + i * lead), w: L.w }, `font-size:${px}px;line-height:1.3;white-space:normal;display:block`))
      .join('\n    ')}`;

  const build = `
    K.type($('#kick-a'), 0.02);
    K.wipe($('#rule-a'), 0.02, 0, 1, 0.5, 'power3.out');
${items.map((_, i) => `    K.type($('#src${i}-a'), ${r3(items[i].at)}, 70);`).join('\n')}`;

  return scene({ id, w, h, L, dur, ground, html, build });
}
