// Shared pieces for Short devices.
//
// A device is a function ({ id, w, h, port, L, dur, t, v, sfx }) => the text of a scene file.
//   id   the scene's id; every element id inside is prefixed with it
//   w,h  canvas size; port is true for the 9:16 cut
//   L    the content box { x, y, w, h } that devices lay out inside, clear of captions
//   dur  the scene's length in seconds
//   t    (cue) => seconds from this scene's start
//   v    the beat's values from episode.json
//   sfx  (name, at, gain) => queues a sound from the brand kit (brand/sfx): at is seconds
//        from this scene's start, the moment on screen the sound belongs to. build.mjs lines
//        each one up so a hit peaks one frame after its picture and a slide starts with its wipe.
//        A device sounds only what the viewer sees move: a landing, a wipe, the flood, the stamp.
//
// Shape of every element: a .clip carries the time window and the position; its child .a
// is what GSAP moves. An .a sizes its block; an .a.fill fills a clip sized in pixels.

export const esc = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export const r3 = (n) => Math.round(Number(n) * 1000) / 1000;

// The display face's own advance widths (scripts/font-metrics.py writes the file); the mono face
// advances 0.6 em at every weight.
import metrics from '../metrics.json' with { type: 'json' };
const METRICS = { ...metrics, 'IBM Plex Mono': 0.6 };

// Faces every device may measure against before it builds.
const FACES = ['700 100px Oswald', '500 100px "IBM Plex Mono"', '600 100px "IBM Plex Mono"', '700 100px "IBM Plex Mono"'];

// Runtime helpers, injected into every scene ahead of its build().
const PRELUDE = `
    // $('word-a') is this scene's #<scene>-word-a; a leading # in the argument is tolerated
    const $ = (s) => '#' + ID + '-' + String(s).replace(/^#/, '');
    const Q = (s) => '#' + ID + '-' + s; // for a selector string GSAP receives whole
    const M = ${JSON.stringify(METRICS)};
    const K = {
      cv: null,
      // a line's width at 100 px, from the face's own advance table (metrics.json): no canvas and
      // no font loading, so a fit is the same in a preview and in every worker page of a render.
      // A face without a table is measured on a canvas, which needs its font loaded first
      width100(text, font) {
        const family = font.replace(/["']/g, '').trim().split(/\\s+/).pop();
        const table = M[family];
        if (typeof table === 'number') return table * text.length * 100;
        if (table) return [...text].reduce((sum, c) => sum + (table[c] ?? table[' ']), 0) / 10;
        K.cv = K.cv || document.createElement('canvas').getContext('2d');
        K.cv.font = font;
        return K.cv.measureText(text).width || 1;
      },
      // the largest size at which the line fits maxW
      fit(text, font, maxW, maxSize) {
        return Math.max(14, Math.min(maxSize, Math.floor((100 * maxW) / K.width100(text, font))));
      },
      type(sel, at, cps) {
        const el = document.querySelector(sel);
        if (!el) return 0;
        const n = Math.max(1, (el.textContent || '').length);
        const d = n / (cps || 40);
        tl.fromTo(el, { clipPath: 'inset(-40% 100% -40% -3%)' }, { clipPath: 'inset(-40% -3% -40% -3%)', duration: d, ease: 'steps(' + n + ')' }, at);
        return d;
      },
      // A wipe over something: a strip over a word. 'follow', if given, is called on every frame
      // with how far the wipe has got (0 to 1), so that what it covers is clipped away as it
      // passes: text is never merely paper behind paper.
      wipe(sel, at, from, to, dur, ease, follow) {
        const el = document.querySelector(sel);
        tl.fromTo(
          el,
          { scaleX: from, transformOrigin: 'left center' },
          {
            scaleX: to,
            duration: dur,
            ease: ease || 'power3.inOut',
            onUpdate: follow ? () => follow((gsap.getProperty(el, 'scaleX') - from) / (to - from)) : undefined,
          },
          at,
        );
      },
      // hides the left 'fraction' (0 to 1) of an element
      hideLeft(sel, fraction) {
        document.querySelector(sel).style.clipPath = 'inset(-20% 0% -20% ' + (fraction * 100).toFixed(2) + '%)';
      },
      show(sel, at, dur) {
        tl.fromTo(document.querySelector(sel), { autoAlpha: 0 }, { autoAlpha: 1, duration: dur || 0.14, ease: 'power2.out' }, at);
      },
      place(sel, x, y) {
        const el = document.querySelector(sel);
        el.style.left = x + 'px';
        el.style.top = y + 'px';
      },
      // one line's width in px at the size its font string names. Needs no layout, so it is right
      // even for a clip that is not inside its window yet
      textW(text, font, spacing) {
        return ((K.width100(text, font) / 100) * Number(/([\\d.]+)px/.exec(font)[1])) + (spacing || 0) * text.length;
      },
      // layout boxes in the scene's own coordinates: offsets, so a page landing at 1.06
      // scale or an element mid-entrance does not skew a measurement.
      // A clip outside its window has no box while its scene is on screen (that is how the
      // runtime finds the first scene at load): that is a build error, not a zero. Place such
      // an element from K.fit and K.textW instead.
      rect(sel) {
        const el = document.querySelector(sel);
        if (!el.offsetParent) throw new Error(sel + ' has no layout to measure; place it from K.textW instead');
        const root = el.closest('[data-composition-id]');
        let x = 0, y = 0;
        for (let n = el; n && n !== root; n = n.offsetParent) { x += n.offsetLeft; y += n.offsetTop; }
        return { x, y, w: el.offsetWidth, h: el.offsetHeight };
      },
    };`;

/**
 * Wrap markup and a build() body in a scene file. build() is plain script that uses tl, $, K,
 * L (the content box) and DUR (the scene's length); the timeline is registered after it, once
 * the faces have loaded.
 */
export function scene({ id, w, h, L, dur, ground = 'ink', css = '', html = '', build = '', faces = [] }) {
  // ground 'ink' or 'paper' paints the root; '' leaves it transparent (captions)
  const all = JSON.stringify([...FACES, ...faces]);
  return `<template>
  <style>
    #root { position: absolute; inset: 0; overflow: hidden; }
    .clip { position: absolute; }
    .a { position: relative; display: inline-block; }
    .a.fill { position: absolute; inset: 0; display: block; }
    .page { position: absolute; inset: -70px; overflow: hidden; }
    .canvas { position: absolute; inset: 70px; }
${css}
  </style>
  <div id="root"${ground ? ` class="fh-${ground}"` : ''} data-composition-id="${id}" data-width="${w}" data-height="${h}">
${html}
  </div>
  <script>
  (() => {
    const ID = ${JSON.stringify(id)};
    const W = ${w}, H = ${h};
    const DUR = ${r3(dur)};
    const L = ${JSON.stringify(L)};
    const tl = gsap.timeline({ paused: true });${PRELUDE}
    const faces = ${all};
    // Fit needs no font (K.width100), but placing by K.rect does: wait for the faces. load() settles
    // at once with nothing for a face not declared yet, and the faces are declared in brand.css,
    // which the page loads first; should that ever fail, wait for the whole set instead
    const ready = 'fonts' in document
      ? Promise.all(faces.map((f) => document.fonts.load(f).catch(() => []))).then((lists) => (lists.some((l) => !l.length) ? document.fonts.ready : null))
      : Promise.resolve();
    function build() {
${build}
      window.__timelines[ID] = tl;
    }
    ready.then(build, build);
  })();
  </script>
</template>
`;
}

/** A timed block: the .clip carries the window and the position, GSAP animates the inner .a. */
export const clip = (id, name, start, dur, inner, box = {}, attrs = '') =>
  `<div id="${id}-${name}" class="clip"${attrs ? ' ' + attrs : ''} data-start="${r3(start)}" data-duration="${r3(dur)}"${style({ left: box.x, top: box.y, width: box.w, height: box.h })}>${inner}</div>`;

// an element that is meant to cover text (a strip over a word, a new card over the pile)
export const COVERS = 'data-layout-allow-occlusion';
// a text meant to cross-fade into another in the same place (a name becoming its Latin form)
export const OVERLAP = 'data-layout-allow-overlap';

// numbers are pixels; a string (such as a transform) is written as given
const style = (s) => {
  const parts = Object.entries(s)
    .filter(([, v]) => v != null)
    .map(([k, v]) => (typeof v === 'number' ? `${k}:${v}px` : `${k}:${v}`));
  return parts.length ? ` style="${parts.join(';')}"` : '';
};

/** A typewritten line. box places the block; css sizes and colours the line. */
export const typed = (id, name, text, start, dur, box = {}, css = '', cls = '', attrs = '') =>
  clip(
    id,
    name,
    start,
    dur,
    `<div class="a fh-mono fh-typed${cls ? ' ' + cls : ''}" id="${id}-${name}-a"${css ? ` style="${css}"` : ''}>${esc(text)}</div>`,
    box,
    attrs,
  );

/** A display line (Oswald 700). A measured fit sets its size at build time. */
export const line = (id, name, text, start, dur, box = {}, css = '', cls = '', attrs = '') =>
  clip(id, name, start, dur, `<div class="a fh-disp${cls ? ' ' + cls : ''}" id="${id}-${name}-a"${css ? ` style="${css}"` : ''}>${text}</div>`, box, attrs);

/** Paper fibre over a paper ground. */
export const GRAIN = '<div class="fh-grain" data-layout-ignore></div>';

/** The content box for each aspect: clear of captions and of the platform's own UI. On a phone
 *  (1080x1920) TikTok, Reels and Shorts together leave x 120 to 888 clear from y 288 down, and
 *  only x 120 to 780 below 840, where TikTok's action rail widens. The box is the wide upper
 *  part; an element a device puts below it must stay inside LOWER. */
export const contentBox = (w, h, port) =>
  port ? { x: 120, y: 300, w: 768, h: 780 } : { x: 160, y: 110, w: 1600, h: 760 };
export const LOWER = { x: 120, y: 840, w: 660 }; // portrait only: the narrow band under the content box

/** The ink flood that ends a paper scene: in its last 0.3 s a bar covers the frame.
 *  It swells with the wipe and peaks as the frame is covered. */
export function flood(id, dur, w, h, sfx) {
  sfx?.('flood', r3(dur), 0.4);
  return {
    html: clip(
      id,
      'flood',
      r3(dur - 0.3),
      0.31,
      '<div class="a fill" id="' + id + '-flood-a" style="background:var(--ink)"></div>',
      { x: -70, y: -70, w: w + 140, h: h + 140 },
      // the flood covers the scene on purpose, and it outgrows the frame
      `${COVERS} data-layout-allow-overflow`,
    ),
    build: `    K.wipe($('#flood-a'), DUR - 0.3, 0, 1, 0.3, 'power3.in');`,
  };
}

// The page bleeds 70 px past the frame so its 1.06 landing never shows an edge.
const PAGE_OPEN = '<div class="page fh-paper" data-layout-allow-overflow id="';
const PAGE_CLOSE = '<div class="canvas" data-layout-allow-overflow>';

/**
 * A paper scene. With slaps, the page lands at 1.06 scale and settles in 0.28 s, and the
 * kit's page slap sounds with it.
 * Returns { html, build }; clips inside the markup use ordinary root coordinates.
 */
export function paper(id, markup, slaps, sfx) {
  if (slaps) sfx?.('slap-a', 0, 0.6);
  return {
    html: `${PAGE_OPEN}${id}-page">${PAGE_CLOSE}${GRAIN}${markup}</div></div>`,
    build: slaps ? `    tl.fromTo($('#page'), { scale: 1.06 }, { scale: 1, duration: 0.28, ease: 'power3.out' }, 0);` : '',
  };
}
