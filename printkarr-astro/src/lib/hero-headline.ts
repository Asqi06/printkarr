export interface HeadlineToken {
  isSpace: boolean;
  text: string;
  offset: number;
  chars: Array<{ ch: string; idx: number }>;
}

const graphemeSegmenter =
  typeof Intl !== 'undefined' && 'Segmenter' in Intl
    ? new Intl.Segmenter('en', { granularity: 'grapheme' })
    : null;

/**
 * Splits a headline into word tokens and animated character/word units.
 * Keeps Gujarati words unsplit so Indic matras and conjuncts shape properly.
 */
export function tokenizeHeadline(
  text: string,
  startOffset: number,
  preserveWords = false
): { tokens: HeadlineToken[]; nextOffset: number } {
  let cursor = startOffset;
  const tokens = text.split(/(\s+)/).map((token) => {
    if (!token || /^\s+$/.test(token)) {
      return { isSpace: true, text: token, offset: cursor, chars: [] };
    }
    const offset = cursor;
    const units = preserveWords
      ? [token]
      : graphemeSegmenter
        ? Array.from(graphemeSegmenter.segment(token), (segment) => segment.segment)
        : Array.from(token);
    const chars = units.map((ch) => {
      cursor += 1;
      return { ch, idx: cursor };
    });
    return { isSpace: false, text: token, offset, chars };
  });
  return { tokens, nextOffset: cursor };
}
