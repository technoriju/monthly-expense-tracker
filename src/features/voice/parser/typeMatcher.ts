import type { CategoryKey } from '@/features/categories/types';
import type { TransactionType } from '@/types/money';

import { isIncomeCategoryKey } from './categoryMatcher';
import { findPhrase } from './normalizeText';

const INCOME_PHRASES: readonly string[] = [
  // English
  'received',
  'receive',
  'got',
  'earned',
  'earning',
  'earnings',
  'credited',
  'credit',
  'income',
  'salary',
  'freelance',
  'bonus',
  'dividend',
  'cashback',
  'profit',
  // Bengali
  'আয়',
  'আয়',
  'পেয়েছি',
  'পেয়েছি',
  'পেলাম',
  'পেলুম',
  'এলো',
  'জমা',
  'বেতন',
  'লাভ',
  'উপহার',
  'রোজগার',
  'ফ্রিল্যান্স',
  // Hindi
  'आय',
  'मिला',
  'मिली',
  'मिले',
  'प्राप्त',
  'आए',
  'आई',
  'जमा',
  'वेतन',
  'सैलरी',
  'कमाई',
  'आमदनी',
  'बोनस',
  'तोहफा',
  'तोहफ़ा',
  'इनाम',
  'फ्रीलांस',
  'मुनाफा',
];

const EXPENSE_PHRASES: readonly string[] = [
  // English
  'spent',
  'spend',
  'bought',
  'buy',
  'paid',
  'pay',
  'expense',
  'expenses',
  'cost',
  // Bengali
  'খরচ',
  'দিলাম',
  'দিয়েছি',
  'দিয়েছি',
  'কিনলাম',
  'কিনেছি',
  // Hindi
  'खर्च',
  'दिए',
  'दिया',
  'दी',
  'खरीदा',
  'खरीदी',
  'भुगतान',
];

export interface MatchTypeOptions {
  tokens: readonly string[];
  categoryKey: CategoryKey | null;
  preferredType?: TransactionType;
}

/**
 * Determines transaction type (expense vs income) from matched category,
 * spoken keyword signals, or caller preferred default.
 */
export function matchTransactionType({
  tokens,
  categoryKey,
  preferredType = 'expense',
}: MatchTypeOptions): TransactionType {
  // If an unambiguous category was matched, let the category define the type.
  if (categoryKey !== null) {
    return isIncomeCategoryKey(categoryKey) ? 'income' : 'expense';
  }

  // Check spoken intent phrases.
  const hasIncomeSignal = INCOME_PHRASES.some((phrase) => findPhrase(tokens, phrase) >= 0);
  const hasExpenseSignal = EXPENSE_PHRASES.some((phrase) => findPhrase(tokens, phrase) >= 0);

  if (hasIncomeSignal && !hasExpenseSignal) {
    return 'income';
  }
  if (hasExpenseSignal && !hasIncomeSignal) {
    return 'expense';
  }

  return preferredType;
}
