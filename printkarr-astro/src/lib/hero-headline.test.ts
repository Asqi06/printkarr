import { describe, expect, it } from 'vitest';
import { tokenizeHeadline } from './hero-headline';

describe('tokenizeHeadline', () => {
  it('splits English words into sequential character units without splitting words across spaces', () => {
    const { tokens, nextOffset } = tokenizeHeadline('Prints at', 0, false);
    const words = tokens.filter((t) => !t.isSpace);
    expect(words).toHaveLength(2);
    expect(words[0].chars.map((c) => c.ch)).toEqual(['P', 'r', 'i', 'n', 't', 's']);
    expect(words[0].chars.map((c) => c.idx)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(words[1].offset).toBe(6);
    expect(words[1].chars.map((c) => c.idx)).toEqual([7, 8]);
    expect(nextOffset).toBe(8);
  });

  it('preserves whole Gujarati words so matras and conjuncts stay intact', () => {
    const { tokens, nextOffset } = tokenizeHeadline('બજાર કરતા ઓછા ભાવે પ્રિન્ટ.', 0, true);
    const words = tokens.filter((t) => !t.isSpace);
    expect(words.map((w) => w.chars[0].ch)).toEqual(['બજાર', 'કરતા', 'ઓછા', 'ભાવે', 'પ્રિન્ટ.']);
    expect(nextOffset).toBe(5);
  });
});
