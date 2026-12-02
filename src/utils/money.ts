import type { CurrencyCode, MinorAmount } from '@/types/money';

import { normalizeDigits } from './digits';

export interface CurrencyInfo {
  code: CurrencyCode;
  symbol: string;
  flag: string;
  /** Number of minor-unit digits (INR: 2 → 100 paise per rupee, JPY: 0). */
  minorDigits: number;
}

export const CURRENCIES: Record<CurrencyCode, CurrencyInfo> = {
  INR: { code: 'INR', symbol: '₹', flag: '🇮🇳', minorDigits: 2 },
  USD: { code: 'USD', symbol: '$', flag: '🇺🇸', minorDigits: 2 },
  EUR: { code: 'EUR', symbol: '€', flag: '🇪🇺', minorDigits: 2 },
  GBP: { code: 'GBP', symbol: '£', flag: '🇬🇧', minorDigits: 2 },
  JPY: { code: 'JPY', symbol: '¥', flag: '🇯🇵', minorDigits: 0 },
  BDT: { code: 'BDT', symbol: '৳', flag: '🇧🇩', minorDigits: 2 },
};

export const SUPPORTED_CURRENCIES: readonly CurrencyInfo[] = Object.values(CURRENCIES);

export const DEFAULT_CURRENCY: CurrencyCode = 'INR';

export interface DeviceLocaleHint {
  currencyCode?: string | null;
  regionCode?: string | null;
}

const REGION_TO_CURRENCY: Record<string, CurrencyCode> = {
  // US & territories
  US: 'USD',
  PR: 'USD',
  VI: 'USD',
  GU: 'USD',
  AS: 'USD',
  MP: 'USD',
  // UK
  GB: 'GBP',
  // India
  IN: 'INR',
  // Japan
  JP: 'JPY',
  // Bangladesh
  BD: 'BDT',
  // Eurozone & European microstates
  DE: 'EUR',
  FR: 'EUR',
  IT: 'EUR',
  ES: 'EUR',
  NL: 'EUR',
  BE: 'EUR',
  AT: 'EUR',
  PT: 'EUR',
  FI: 'EUR',
  IE: 'EUR',
  GR: 'EUR',
  SK: 'EUR',
  EE: 'EUR',
  LV: 'EUR',
  LT: 'EUR',
  SI: 'EUR',
  CY: 'EUR',
  MT: 'EUR',
  LU: 'EUR',
  HR: 'EUR',
  AD: 'EUR',
  MC: 'EUR',
  SM: 'EUR',
  VA: 'EUR',
  ME: 'EUR',
  XK: 'EUR',
};

const TIMEZONE_GROUPS: readonly (readonly [CurrencyCode, readonly string[]])[] = [
  ['INR', ['Asia/Kolkata', 'Asia/Calcutta']],
  ['BDT', ['Asia/Dhaka', 'Asia/Dacca']],
  ['JPY', ['Asia/Tokyo']],
  ['GBP', ['Europe/London', 'Europe/Belfast']],
  [
    'USD',
    [
      'America/New_York',
      'America/Detroit',
      'America/Kentucky/Louisville',
      'America/Kentucky/Monticello',
      'America/Indiana/Indianapolis',
      'America/Indiana/Vincennes',
      'America/Indiana/Winamac',
      'America/Indiana/Marengo',
      'America/Indiana/Petersburg',
      'America/Indiana/Vevay',
      'America/Indiana/Tell_City',
      'America/Indiana/Knox',
      'America/Chicago',
      'America/Menominee',
      'America/North_Dakota/Center',
      'America/North_Dakota/New_Salem',
      'America/North_Dakota/Beulah',
      'America/Denver',
      'America/Boise',
      'America/Phoenix',
      'America/Los_Angeles',
      'America/Anchorage',
      'America/Juneau',
      'America/Sitka',
      'America/Metlakatla',
      'America/Yakutat',
      'America/Nome',
      'America/Adak',
      'Pacific/Honolulu',
      'America/Puerto_Rico',
      'America/St_Thomas',
      'America/Virgin',
      'Pacific/Guam',
      'Pacific/Saipan',
      'Pacific/Pago_Pago',
      'Pacific/Wake',
      'Pacific/Midway',
      'US/Eastern',
      'US/Central',
      'US/Mountain',
      'US/Pacific',
      'US/Alaska',
      'US/Hawaii',
      'US/Arizona',
      'US/Aleutian',
      'US/Indiana-Starke',
      'US/Michigan',
      'US/East-Indiana',
      'US/Samoa',
    ],
  ],
  [
    'EUR',
    [
      'Europe/Berlin',
      'Europe/Busingen',
      'Europe/Paris',
      'Europe/Rome',
      'Europe/Vatican',
      'Europe/San_Marino',
      'Europe/Madrid',
      'Atlantic/Canary',
      'Africa/Ceuta',
      'Europe/Amsterdam',
      'Europe/Brussels',
      'Europe/Vienna',
      'Europe/Lisbon',
      'Atlantic/Madeira',
      'Atlantic/Azores',
      'Europe/Helsinki',
      'Europe/Mariehamn',
      'Europe/Dublin',
      'Europe/Athens',
      'Europe/Bratislava',
      'Europe/Tallinn',
      'Europe/Riga',
      'Europe/Vilnius',
      'Europe/Ljubljana',
      'Asia/Nicosia',
      'Asia/Famagusta',
      'Europe/Nicosia',
      'Europe/Malta',
      'Europe/Luxembourg',
      'Europe/Zagreb',
      'Europe/Andorra',
      'Europe/Monaco',
      'Europe/Podgorica',
    ],
  ],
];

const TIMEZONE_TO_CURRENCY: Record<string, CurrencyCode> = Object.fromEntries(
  TIMEZONE_GROUPS.flatMap(([currency, zones]) =>
    zones.map((zone) => [zone.toLowerCase(), currency] as const),
  ),
);

/**
 * Resolves the default currency: saved user preference first, then device timezone
 * (reliable even when OS language is en-US outside the US), then locale/region, fallback to INR.
 */
export function resolveInitialCurrency(
  saved: unknown,
  deviceLocales: readonly DeviceLocaleHint[] = [],
  deviceTimeZone?: string | null,
): CurrencyCode {
  if (isCurrencyCode(saved)) return saved;

  const tzKey = deviceTimeZone?.trim().toLowerCase();
  if (tzKey && Object.hasOwn(TIMEZONE_TO_CURRENCY, tzKey)) {
    return TIMEZONE_TO_CURRENCY[tzKey]!;
  }

  for (const locale of deviceLocales) {
    const currency = locale.currencyCode?.toUpperCase();
    if (isCurrencyCode(currency)) return currency;

    const region = locale.regionCode?.toUpperCase();
    if (region && Object.hasOwn(REGION_TO_CURRENCY, region)) {
      return REGION_TO_CURRENCY[region]!;
    }
  }

  return DEFAULT_CURRENCY;
}

export function isCurrencyCode(value: unknown): value is CurrencyCode {
  return typeof value === 'string' && Object.hasOwn(CURRENCIES, value);
}

export function getCurrencyInfo(currency: CurrencyCode): CurrencyInfo {
  return CURRENCIES[currency];
}

/** True when the amount has no fractional minor units (e.g. ₹500.00). */
export function isWholeAmount(amountMinor: MinorAmount, currency: CurrencyCode): boolean {
  return amountMinor % 10 ** getCurrencyInfo(currency).minorDigits === 0;
}

/**
 * Converts minor units to a major-unit number. DISPLAY ONLY — never use the result
 * for arithmetic or storage.
 */
export function minorToMajorForDisplay(amountMinor: MinorAmount, currency: CurrencyCode): number {
  return amountMinor / 10 ** getCurrencyInfo(currency).minorDigits;
}

/** Largest accepted amount in major units (₹99,99,99,999). Keeps sums far below 2^53. */
const MAX_MAJOR_DIGITS = 10;

/**
 * Largest accepted single amount in minor units (₹99,99,99,999.99) — the same ceiling the
 * form parser enforces. Every write path (service schemas, restore, DB triggers) uses it.
 */
export const MAX_AMOUNT_MINOR = 999_999_999_999;

/**
 * Parses a user-typed amount ("1,250.5", "১২৫০", "₹ 500") into integer minor units.
 * Uses string arithmetic only — no float multiplication. Returns null when the input is
 * not a valid positive amount with at most `minorDigits` decimals.
 */
export function parseAmountToMinor(input: string, currency: CurrencyCode): MinorAmount | null {
  const { symbol, minorDigits } = getCurrencyInfo(currency);
  const cleaned = normalizeDigits(input).split(symbol).join('').replace(/[,\s]/g, '');
  const match = /^(\d+)(?:\.(\d*))?$/.exec(cleaned);
  if (!match) return null;
  const whole = (match[1] ?? '').replace(/^0+(?=\d)/, '');
  const decimals = match[2] ?? '';
  if (whole.length > MAX_MAJOR_DIGITS || decimals.length > minorDigits) return null;
  const fraction = decimals.padEnd(minorDigits, '0');
  const minor = Number(whole) * 10 ** minorDigits + Number(fraction || '0');
  return minor > 0 ? minor : null;
}

/** Minor units → plain editable string ("1250.5" → "1250.50", whole → "1250"). For form prefill. */
export function minorToInputString(amountMinor: MinorAmount, currency: CurrencyCode): string {
  const { minorDigits } = getCurrencyInfo(currency);
  const divisor = 10 ** minorDigits;
  const whole = Math.floor(amountMinor / divisor);
  const fraction = amountMinor % divisor;
  return fraction === 0 ? `${whole}` : `${whole}.${`${fraction}`.padStart(minorDigits, '0')}`;
}

/** Minor units → fixed-decimal string with every minor digit ("125050" → "1250.50"). For CSV. */
export function minorToDecimalString(amountMinor: MinorAmount, currency: CurrencyCode): string {
  const { minorDigits } = getCurrencyInfo(currency);
  const sign = amountMinor < 0 ? '-' : '';
  const abs = Math.abs(amountMinor);
  const divisor = 10 ** minorDigits;
  const whole = Math.floor(abs / divisor);
  if (minorDigits === 0) return `${sign}${whole}`;
  return `${sign}${whole}.${`${abs % divisor}`.padStart(minorDigits, '0')}`;
}
