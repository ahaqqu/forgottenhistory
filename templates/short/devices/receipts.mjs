// receipts: the evidence pile. Each card is slapped down on the voice of the name it
// carries, and the pile grows. Ink.
//
// v: { cards: [{ kicker, head?, body?, big?, bigLabel?, more?, foot?,
//                 slip?: [line1, line2], cues: { card, body?, big?, more? } }] }
import { scene, clip, typed, line, esc, r3, COVERS, LOWER } from './_kit.mjs';

const TILT = [-2.2, 1.5, -1.2, 2.6];

export default function receipts({ id, w, h, port, L, dur, ground, t, v, sfx }) {
  // on a phone the cards reach below 840 px, so they are as wide as that clear band
  const CW = port ? 640 : 1360, CH = port ? 700 : 560, pad = port ? 36 : 60;
  const ox = port ? 0 : 44, oy = port ? 0 : 40;
  const F = port
    ? { kick: 30, head: 80, body: 32, more: 32, big: 150, bigLabel: 40, bigMore: 30, foot: 28, rule: CH - 104, footY: CH - 96 }
    : { kick: 36, head: 124, body: 50, more: 44, big: 176, bigLabel: 48, bigMore: 38, foot: 30, rule: CH - 118, footY: CH - 98 };
  const rest = (at) => Math.max(0.1, dur - at);

  const markup = [];
  const build = [];
  let k = 0; // cards only; a slip does not advance the pile

  v.cards.forEach((c, i) => {
    const at = t(c.cues.card);
    const p = `c${i}`;
    if (c.slip) {
      const base = Math.max(0, k - 1);
      const SW = port ? 560 : 640;
      const box = port
        ? { x: LOWER.x + base * ox, y: L.y + base * oy + 330, w: SW, h: 150 }
        : { x: L.x + base * ox + 800, y: L.y + base * oy + 30, w: SW, h: 150 };
      markup.push(
        clip(id, p, at, rest(at), `<div class="a fill fh-sheet sheet" id="${id}-${p}-a">
          <div class="a fh-mono fh-typed s1" id="${id}-${p}-s1-a" style="left:34px;top:26px">${esc(c.slip[0])}</div>
          <div class="a fh-mono fh-typed s2" id="${id}-${p}-s2-a" style="left:34px;top:92px">${esc(c.slip[1])}</div>
        </div>`, { ...box, transform: 'rotate(-3.4deg)' }, COVERS),
      );
      sfx?.('tick', r3(at + 0.3), 0.45); // the slip settles
      build.push(`    tl.fromTo($('#${p}-a'), { ${port ? 'y: 260' : 'x: 520'}, autoAlpha: 0 }, { x: 0, y: 0, autoAlpha: 1, duration: 0.3, ease: 'power3.out' }, ${r3(at)});
    K.type($('#${p}-s1-a'), ${r3(at + 0.14)});
    K.type($('#${p}-s2-a'), ${r3(at + 0.6)});`);
      return;
    }

    const hasBig = Boolean(c.big);
    const atBig = hasBig ? t(c.cues.big) : at;
    const atMore = c.more ? t(c.cues.more) : at;
    const bigX = pad + (port ? 0 : 440);
    markup.push(
      clip(id, p, at, rest(at), `<div class="a fill fh-sheet sheet" id="${id}-${p}-a">
          ${typed(id, `${p}-k`, c.kicker, at + 0.04, rest(at + 0.04), { x: pad, y: port ? 30 : 40 }, `font-size:${F.kick}px;letter-spacing:.06em;text-transform:uppercase`)}
          ${line(id, `${p}-h`, esc(c.head), at + 0.04, rest(at + 0.04), { x: pad, y: port ? 66 : 84 }, `font-size:${F.head}px;line-height:1;text-transform:uppercase;white-space:nowrap`)}
          ${c.body ? typed(id, `${p}-b`, c.body, t(c.cues.body), rest(t(c.cues.body)), { x: pad, y: port ? 200 : 256, w: CW - 2 * pad }, `font-size:${F.body}px;white-space:normal;display:block`) : ''}
          ${hasBig ? line(id, `${p}-g`, '0+', atBig, rest(atBig), { x: pad, y: port ? 176 : 232 }, `font-size:${F.big}px;line-height:1;white-space:nowrap`) : ''}
          ${c.bigLabel ? typed(id, `${p}-gl`, c.bigLabel, atBig + 0.5, rest(atBig + 0.5), { x: hasBig && !port ? bigX : pad, y: hasBig ? (port ? 340 : 268) : 0 }, `font-size:${F.bigLabel}px;font-weight:600`) : ''}
          ${c.more ? typed(id, `${p}-m`, c.more, atMore, rest(atMore), { x: hasBig && !port ? bigX : pad, y: port ? (hasBig ? 404 : 270) : hasBig ? 342 : 336 }, `font-size:${hasBig ? F.bigMore : F.more}px;font-weight:600`) : ''}
          <div class="rl" style="top:${F.rule}px"></div>
          ${c.foot ? typed(id, `${p}-f`, c.foot, atMore + 0.7, rest(atMore + 0.7), { x: pad, y: F.footY, w: CW - 2 * pad }, `font-size:${F.foot}px;white-space:normal;display:block`) : ''}
        </div>`, { x: L.x + k * ox, y: L.y + k * oy, w: CW, h: CH, transform: `rotate(${TILT[k % TILT.length]}deg)` }, k > 0 ? COVERS + ' data-layout-allow-overlap' : ''),
    );

    sfx?.(k % 2 ? 'slap-c' : 'slap-b', r3(at + 0.2), 0.5); // the card lands at the end of its drop
    build.push(`    tl.fromTo($('#${p}-a'), { scale: 1.1, autoAlpha: 0, y: -60 }, { scale: 1, autoAlpha: 1, y: 0, duration: 0.2, ease: 'power3.in' }, ${r3(at)});
    K.type($('#${p}-k-a'), ${r3(at + 0.04)});
    tl.fromTo($('#${p}-h-a'), { autoAlpha: 0, filter: 'blur(10px)' }, { autoAlpha: 1, filter: 'blur(0px)', duration: 0.18, ease: 'power3.out' }, ${r3(at + 0.04)});
${c.body ? `    K.type($('#${p}-b-a'), ${r3(t(c.cues.body))});` : ''}
${hasBig ? `    {
      const el = document.querySelector($('#${p}-g-a')), o = { n: 0 };
      tl.set(el, { autoAlpha: 0 }, 0);
      tl.set(el, { autoAlpha: 1 }, ${r3(atBig)});
      tl.fromTo(o, { n: 0 }, { n: ${parseInt(String(c.big), 10)}, duration: 1.1, ease: 'power2.out', onUpdate: () => { el.textContent = Math.round(o.n) + '+'; } }, ${r3(atBig)});
    }` : ''}
${c.bigLabel ? `    K.type($('#${p}-gl-a'), ${r3(atBig + 0.5)});` : ''}
${c.more ? `    K.type($('#${p}-m-a'), ${r3(atMore)});` : ''}
${c.foot ? `    K.type($('#${p}-f-a'), ${r3(atMore + 0.7)});` : ''}`);
    k += 1;
  });

  const css = `
    .sheet { overflow: hidden; }
    .rl { position: absolute; left: ${pad}px; right: ${pad}px; height: 2px; background: var(--ink); opacity: 0.55; }
    .s1 { font-weight: 600; font-size: ${port ? 44 : 52}px; }
    .s2 { font-size: 30px; }`;

  return scene({ id, w, h, L, dur, ground, css, html: markup.join('\n    '), build: build.join('\n') });
}
