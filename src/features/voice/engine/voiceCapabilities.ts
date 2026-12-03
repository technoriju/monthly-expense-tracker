import type { LocaleSupport, SpeechEngine, SpeechPermission } from './types';

export interface VoiceCapabilities {
  /** A recognizer exists on the device and in this app build. */
  available: boolean;
  /** Null when no recognizer is available (permission is then irrelevant). */
  permission: SpeechPermission | null;
  /** Null when no recognizer is available. */
  localeSupport: LocaleSupport | null;
}

export interface ResolvedSpeechLocale {
  locale: string;
  localeSupport: LocaleSupport;
  /** Remaining candidate locales that reported `'unknown'`, tried if the first fails at runtime. */
  fallbackLocales: string[];
}

/**
 * Picks the first supported locale from `localeOrLocales` (e.g. `['bn-IN', 'bn-BD']`),
 * preferring explicit `'onDevice'` / `'network'` support over `'unknown'` or `'unsupported'`.
 */
export async function resolveSpeechLocale(
  engine: SpeechEngine,
  localeOrLocales: string | readonly string[],
): Promise<ResolvedSpeechLocale> {
  const candidates = typeof localeOrLocales === 'string' ? [localeOrLocales] : [...localeOrLocales];
  const unknownCandidates: string[] = [];

  for (const locale of candidates) {
    const support = await engine.getLocaleSupport(locale);
    if (support === 'onDevice' || support === 'network') {
      return { locale, localeSupport: support, fallbackLocales: [] };
    }
    if (support === 'unknown') {
      unknownCandidates.push(locale);
    }
  }

  if (unknownCandidates.length > 0) {
    return {
      locale: unknownCandidates[0]!,
      localeSupport: 'unknown',
      fallbackLocales: unknownCandidates.slice(1),
    };
  }

  return {
    locale: candidates[0] ?? '',
    localeSupport: 'unsupported',
    fallbackLocales: [],
  };
}

/**
 * Reads what voice entry can do on this device for `localeOrLocales` without starting a
 * recording or prompting for permission.
 */
export async function checkVoiceCapabilities(
  engine: SpeechEngine,
  localeOrLocales: string | readonly string[],
): Promise<VoiceCapabilities> {
  if (!(await engine.isAvailable())) {
    return { available: false, permission: null, localeSupport: null };
  }
  const [permission, { localeSupport }] = await Promise.all([
    engine.getPermission(),
    resolveSpeechLocale(engine, localeOrLocales),
  ]);
  return { available: true, permission, localeSupport };
}
