import { validateWithContext } from '@/data';
import catalogRaw from './catalog.json';
import mythsRaw from './myths.json';
import quizRaw from './quiz.json';
import rulesRaw from './rules.json';
import {
  BwCatalogFileSchema,
  BwMythsFileSchema,
  BwQuizFileSchema,
  BwRulesFileSchema,
  type BwMyth,
  type BwProduct,
  type BwQuizQuestion,
  type BwRule,
  type Track
} from './schemas';

export const BW_CATALOG: readonly BwProduct[] = validateWithContext(
  BwCatalogFileSchema,
  catalogRaw,
  'beBodywise/catalog.json'
);

export const BW_QUIZ: readonly BwQuizQuestion[] = validateWithContext(
  BwQuizFileSchema,
  quizRaw,
  'beBodywise/quiz.json'
);

export const BW_RULES: readonly BwRule[] = validateWithContext(
  BwRulesFileSchema,
  rulesRaw,
  'beBodywise/rules.json'
);

export const BW_MYTHS: readonly BwMyth[] = validateWithContext(
  BwMythsFileSchema,
  mythsRaw,
  'beBodywise/myths.json'
);

export function getQuizForTrack(track: Track): BwQuizQuestion[] {
  return BW_QUIZ.filter((q) => q.track === track || q.track === 'both');
}
