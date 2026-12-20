// The script's words against what the transcript heard: the times every cue is built on.
// Pure functions, so they can be tested without an episode (scripts/words.test.mjs).

const r3 = (n) => Math.round(Number(n) * 1000) / 1000;

export const tokens = (line) => line.text.trim().split(/\s+/);
export const plain = (tok) => tok.replace(/\*/g, '');
export const bare = (word) => String(word).toLowerCase().replace(/[^a-z0-9]+/g, '');

/** 0 to 1: how alike two words are, by edit distance over the longer one. */
export function alike(a, b) {
  if (a === b) return 1;
  if (!a || !b) return 0;
  const row = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let diag = row[0];
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const saved = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, diag + (a[i - 1] === b[j - 1] ? 0 : 1));
      diag = saved;
    }
  }
  return 1 - row[b.length] / Math.max(a.length, b.length);
}

export const NUMBER_WORDS = {
  oh: 0, zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11,
  twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20,
  thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90, hundred: 100, thousand: 1000, million: 1e6
};

/** "eleven hundreds" as "1100"; a year read in pairs, "twelve forty two", as "1242"; "forty two"
 *  as "42". '' unless every word is a number's. */
export function number(tokens) {
  const values = tokens.map((tok) => NUMBER_WORDS[tok.replace(/s$/, '')]);
  if (values.includes(undefined)) return '';
  if (!values.some((v) => v >= 100)) {
    const pairs = values.length > 1 && values.slice(1).some((v) => v >= 10); // no hundred or thousand, and a tens word after the first
    return String(pairs ? values[0] * 100 + values.slice(1).reduce((a, b) => a + b, 0) : values.reduce((a, b) => a + b, 0));
  }
  let total = 0, part = 0;
  for (const v of values) {
    if (v === 100) part = Math.max(part, 1) * 100;
    else if (v >= 1000) { total += Math.max(part, 1) * v; part = 0; } else part += v;
  }
  return String(total + part);
}

/** Words as the match sees them: a number said in words ("eleven hundreds") is one token, its
 *  digits, as the transcript writes it. Gives the tokens, the token each word is part of, and the
 *  first and last word of each token. A lone number word stays a word ("one of them"). */
export function squeeze(tokens) {
  const out = [], which = [], first = [], last = [];
  for (let i = 0; i < tokens.length;) {
    let j = i;
    while (j < tokens.length && NUMBER_WORDS[tokens[j].replace(/s$/, '')] !== undefined) j++;
    if (j - i < 2) j = i + 1;
    first.push(i);
    last.push(j - 1);
    out.push(j - i > 1 ? number(tokens.slice(i, j)) : tokens[i]);
    for (; i < j; i++) which.push(out.length - 1);
  }
  return { tokens: out, which, first, last };
}

/** How much a written word is like the words heard for it ("1100s" is like "1100"). */
export function sim(word, heard) {
  const said = heard.join('');
  return Math.max(alike(word, said), /^\d+s$/.test(word) ? alike(word.slice(0, -1), said) : 0);
}

/** Matches each word of `left`, in order, to the stretch of words in `right` that stands for it:
 *  a respelled name heard as four words, a year heard as one. Each left word gets [first, last). */
export function match(left, right) {
  const m = left.length, n = right.length;
  const skip = 0.5; // a word with nothing heard for it
  const extra = 0.25; // each further word heard inside one word
  const best = Array.from({ length: m + 1 }, (_, i) => new Array(n + 1).fill(Infinity));
  const from = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(-1));
  best[0][0] = 0;
  for (let i = 1; i <= m; i++) {
    for (let j = 0; j <= n; j++) {
      best[i][j] = best[i - 1][j] + skip; from[i][j] = j;
      for (let a = 0; a < j; a++) {
        const cost = best[i - 1][a] + 1 - sim(left[i - 1], right.slice(a, j)) + extra * (j - a - 1);
        if (cost < best[i][j]) { best[i][j] = cost; from[i][j] = a; }
      }
    }
  }
  const spans = new Array(m);
  for (let i = m, j = n; i > 0; i--) { spans[i - 1] = [from[i][j], j]; j = from[i][j]; }
  return spans;
}

/** The script's own words, each carrying the time it was heard. */
export function alignWords(timing, lines, transcript) {
  const out = {};
  const off = [];
  for (const line of timing.lines) {
    const script = lines.find((l) => l.id === line.id);
    if (!script) throw new Error(`lines.json has "${line.id}" but episode.json does not`);
    const toks = tokens(script);
    if (!transcript) {
      // no transcript: spread the line over its words by length, which is close enough to place a cue
      const total = toks.join('').length;
      let at = line.start;
      out[line.id] = toks.map((tok) => {
        const d = ((line.end - line.start) * tok.length) / total;
        const s = at;
        at += d;
        return { tok, start: r3(s), end: r3(at) };
      });
      continue;
    }
    const heard = transcript.filter((t) => t.start >= line.start - 0.25 && t.start < line.end + 0.05);
    const said = String(script.say ?? script.text).trim().split(/\s+/);
    if (heard.length !== said.length) off.push(`${line.id}: ${said.length} spoken, ${heard.length} heard`);
    // Each written word takes the time of the words heard for it: matched by their letters and
    // order, so a name that comes back as four words moves nothing after it, and a number said in
    // words takes the start of the digits the transcript wrote for it.
    const hq = squeeze(heard.map((t) => bare(t.text)));
    const sq = squeeze(said.map(bare));
    let cursor = line.start;
    const sqAt = match(sq.tokens, hq.tokens).map(([a, b]) => {
      if (a === b) return { start: cursor, end: cursor }; // nothing was heard for this word
      cursor = heard[hq.last[b - 1]].end;
      return { start: heard[hq.first[a]].start, end: cursor };
    });
    const wq = squeeze(toks.map(bare));
    const spans = match(wq.tokens, sq.tokens);
    const starts = toks.map((_, k) => {
      const [p, q] = spans[wq.which[k]];
      return q > p ? sqAt[p].start : p > 0 ? sqAt[p - 1].end : line.start; // not spoken: after the word before it
    });
    out[line.id] = toks.map((tok, k) => ({ tok, start: starts[k], end: k + 1 < toks.length ? starts[k + 1] : line.end }));
  }
  return { words: out, off };
}
