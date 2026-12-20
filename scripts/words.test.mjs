// The cue times every scene is built on: run with `node --test scripts/` from the repository root.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { alignWords, number, squeeze } from './lib/words.mjs';

/** The start time of each written word of one line, for what the transcript heard: [word, start, end]. */
function starts(text, heard, { say, start = 1, end = 9 } = {}) {
  const line = { id: 'x', start, end };
  const transcript = heard?.map(([w, s, e]) => ({ text: w, start: s, end: e })); // null: no transcript
  const { words, off } = alignWords({ lines: [line] }, [{ id: 'x', text, say }], transcript);
  return { at: words.x.map((w) => w.start), end: words.x.map((w) => w.end), off };
}

test('a name heard as four words moves nothing after it', () => {
  const { at } = starts('Musa al-Khwarizmi writes a book.', [
    ['Musa', 1.0, 1.4], ['Al', 1.5, 1.7], ['Qa', 1.75, 1.95], ['Riz', 2.0, 2.3], ['Mi', 2.4, 2.7], ['writes', 2.8, 3.05], ['a', 3.1, 3.15], ['book.', 3.2, 3.5]
  ]);
  assert.deepEqual(at, [1, 1.5, 2.8, 3.1, 3.2]);
});

test('a year said in words starts where the transcript wrote its digits', () => {
  const heard = [['In', 1.0, 1.1], ['the', 1.2, 1.3], ['1100s.', 1.5, 2.2], ['translators', 2.7, 3.3], ['put', 3.5, 3.65]];
  for (const say of ['In the eleven hundreds, translators put', 'In the 1100s, translators put']) {
    const { at } = starts('In the 1100s, translators put', heard, { say });
    assert.deepEqual(at, [1, 1.2, 1.5, 2.7, 3.5]);
  }
});

test('a year read in pairs, and a number heard as many words', () => {
  assert.equal(starts('By 1242 he knew.', [['By', 1.0, 1.15], ['1242', 1.3, 2.4], ['he', 2.6, 2.7], ['knew.', 2.8, 3.1]], { say: 'By twelve forty two he knew.' }).at[1], 1.3);
  const { at } = starts('He died in 1242 in Damascus.', [
    ['died', 1.0, 1.4], ['in', 1.5, 1.6], ['one', 1.7, 1.9], ['thousand', 1.9, 2.3], ['two', 2.3, 2.45], ['hundred', 2.45, 2.7], ['forty', 2.7, 2.95], ['two', 2.95, 3.15], ['Damascus', 3.4, 3.9]
  ]);
  // "He" was not heard: it opens the line. The "in" that was dropped lands after the year's last word
  assert.deepEqual(at, [1, 1, 1.5, 1.7, 3.15, 3.4]);
});

test('each word ends where the next begins, and the line ends where it ends', () => {
  const { end } = starts('Baghdad, ninth century.', [['Baghdad,', 1.2, 1.8], ['9th', 1.9, 2.1], ['century.', 2.1, 2.6]], { end: 3.25 });
  assert.deepEqual(end, [1.9, 2.1, 3.25]);
});

test('a word with a respelled cousin keeps its own time', () => {
  // the "Dixit" cue must land on "Dixit", one word after the name the voice spells differently
  const { at } = starts("'Dixit Algorizmi.' 'Thus spoke al-Khwarizmi.'", [['Dixit', 1.0, 1.3], ['Algorizmi.', 1.4, 2.2], ['Thus', 2.5, 2.7], ['spoke', 2.7, 3.0], ['Al', 3.1, 3.2], ['Kwa', 3.3, 3.5], ['Riz', 3.6, 3.9], ['Mi.', 4.0, 4.3]], { say: "'Dixit Algorizmi.' 'Thus spoke al-khwah-RIZ-mee.'" });
  assert.deepEqual(at, [1, 1.4, 2.5, 2.7, 3.1]);
});

test('without a transcript the words are spread over the line by their length', () => {
  // "Baghdad," is 8 of 21 letters, "ninth" 5, "century." 8, over one second
  const { at } = starts('Baghdad, ninth century.', null, { start: 2, end: 3 });
  assert.deepEqual(at, [2, 2.381, 2.619]);
});

test('a line the episode does not have is an error', () => {
  assert.throws(() => alignWords({ lines: [{ id: 'q', start: 0, end: 1 }] }, [], null), /lines.json has "q"/);
});

test('numbers said in words read as their digits', () => {
  for (const [words, digits] of [
    [['eleven', 'hundreds'], '1100'], [['twelve', 'forty', 'two'], '1242'], [['forty', 'two'], '42'], [['twenty', 'three'], '23'],
    [['nineteen', 'twenty', 'four'], '1924'], [['one', 'thousand', 'two', 'hundred', 'forty', 'two'], '1242'], [['four', 'hundred'], '400'], [['ten', 'sixty', 'six'], '1066']
  ]) assert.equal(number(words), digits, words.join(' '));
  assert.equal(number(['forty', 'camels']), '');
});

test('only a run of number words is a number', () => {
  assert.deepEqual(squeeze(['one', 'of', 'them']), { tokens: ['one', 'of', 'them'], which: [0, 1, 2], first: [0, 1, 2], last: [0, 1, 2] });
  assert.deepEqual(squeeze(['nearly', 'four', 'hundred', 'years']), { tokens: ['nearly', '400', 'years'], which: [0, 1, 1, 2], first: [0, 1, 3], last: [0, 2, 3] });
});
