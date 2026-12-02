import { getCalendars, getLocales } from 'expo-localization';

import { settingsService } from './settingsService';

/** Hydrates settings using the current device locales and timezone. */
export async function hydrateSettingsFromDevice(): Promise<void> {
  const locales = getLocales();
  const timeZone = getCalendars()[0]?.timeZone ?? null;
  await settingsService.hydrate(
    locales.map((l) => l.languageCode),
    locales.map((l) => ({ currencyCode: l.currencyCode, regionCode: l.regionCode })),
    timeZone,
  );
}
