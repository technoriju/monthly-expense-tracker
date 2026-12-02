import type { CurrencyCode, MinorAmount } from '@/types/money';

import { getCurrencyInfo, isWholeAmount, minorToMajorForDisplay } from './money';

export type SignDisplay = 'auto' | 'always' | 'never' | 'exceptZero';

interface FormatMoneyOptions {
  signDisplay?: SignDisplay;
}

/**
 * Formats integer minor units for display, using the locale's grouping
 * (Indian lakh/crore for `*-IN`). Whole amounts omit decimals ("₹75,000").
 * Digits stay Latin; native-digit display is a future setting.
 */
export function formatMoney(
  amountMinor: MinorAmount,
  currency: CurrencyCode,
  locale: string,
  { signDisplay = 'auto' }: FormatMoneyOptions = {},
): string {
  const { symbol, minorDigits } = getCurrencyInfo(currency);
  const fractionDigits = isWholeAmount(amountMinor, currency) ? 0 : minorDigits;
  const absMajor = minorToMajorForDisplay(Math.abs(amountMinor), currency);
  const sign = formatSign(amountMinor, signDisplay);
  try {
    // Format magnitude with `decimal` and prefix our symbol directly: Android ICU renders
    // USD as "US $ ..." under `style: 'currency'` even with `currencyDisplay: 'narrowSymbol'`.
    const body = new Intl.NumberFormat(locale, {
      style: 'decimal',
      minimumFractionDigits: fractionDigits,
      maximumFractionDigits: fractionDigits,
      numberingSystem: 'latn',
    }).format(absMajor);
    return `${sign}${symbol}${body}`;
  } catch {
    return formatMoneyFallback(amountMinor, currency, fractionDigits, signDisplay);
  }
}

/** Used when the runtime's Intl lacks data for `locale`. Indian grouping, symbol prefix. */
export function formatMoneyFallback(
  amountMinor: MinorAmount,
  currency: CurrencyCode,
  fractionDigits: number,
  signDisplay: SignDisplay,
): string {
  const { symbol, minorDigits } = getCurrencyInfo(currency);
  const abs = Math.abs(amountMinor);
  const divisor = 10 ** minorDigits;
  const whole = Math.floor(abs / divisor).toString();
  const fraction = (abs % divisor).toString().padStart(minorDigits, '0');
  const grouped =
    currency === 'INR' || currency === 'BDT' ? groupIndian(whole) : groupStandard(whole);
  const body = fractionDigits > 0 && minorDigits > 0 ? `${grouped}.${fraction}` : grouped;
  return `${formatSign(amountMinor, signDisplay)}${symbol}${body}`;
}

function formatSign(amount: number, signDisplay: SignDisplay): string {
  if (amount < 0) return signDisplay === 'never' ? '' : '-';
  if (amount > 0) return signDisplay === 'always' || signDisplay === 'exceptZero' ? '+' : '';
  return signDisplay === 'always' ? '+' : '';
}

/** 1234567 → "1,234,567" */
function groupStandard(digits: string): string {
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

/** 1234567 → "12,34,567" */
function groupIndian(digits: string): string {
  if (digits.length <= 3) return digits;
  const last3 = digits.slice(-3);
  const rest = digits.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  return `${rest},${last3}`;
}

/**
 * Formats basis points (10000 = 100%) as a localized percentage with Latin digits,
 * e.g. 3850 → "38.5%". Falls back to plain "38.5%" when Intl lacks the locale.
 */
export function formatPercentBp(
  basisPoints: number,
  locale: string,
  {
    maximumFractionDigits = 1,
    signDisplay = 'auto',
  }: { maximumFractionDigits?: number; signDisplay?: SignDisplay } = {},
): string {
  const fraction = basisPoints / 10_000;
  try {
    return new Intl.NumberFormat(locale, {
      style: 'percent',
      maximumFractionDigits,
      numberingSystem: 'latn',
      signDisplay,
    }).format(fraction);
  } catch {
    const factor = 10 ** maximumFractionDigits;
    const value = Math.round(Math.abs(basisPoints / 100) * factor) / factor;
    const sign =
      basisPoints < 0 && signDisplay !== 'never'
        ? '-'
        : basisPoints > 0 && (signDisplay === 'always' || signDisplay === 'exceptZero')
          ? '+'
          : '';
    return `${sign}${value}%`;
  }
}
