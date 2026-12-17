import type { Lang } from '../types';
import { en, type Dictionary } from './en';
import { gu } from './gu';
import { hinglish } from './hinglish';

export const DICTIONARIES: Record<Lang, Dictionary> = { en, gu, hinglish };

export function getDictionary(lang: Lang = 'en'): Dictionary {
  return DICTIONARIES[lang] || en;
}

export { en, gu, hinglish };
export type { Dictionary };
