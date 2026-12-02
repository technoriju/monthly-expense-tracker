import { settingsRepository } from '@/database';
import { syncScheduledNotifications } from '@/features/notifications/services/notificationService';
import {
  DEFAULT_NOTIFICATION_PREFERENCES,
  type NotificationPreferences,
} from '@/features/notifications/types';
import { isAppLockMethod, type AppLockMethod } from '@/features/security/types';
import { changeUiLanguage } from '@/i18n';
import {
  DEFAULT_VOICE_LANGUAGE,
  isSelectableLanguage,
  isVoiceLanguage,
  resolveInitialLanguage,
  type LanguageCode,
  type VoiceLanguage,
} from '@/i18n/languages';
import { useSettingsStore } from '@/store/settingsStore';
import { isThemeMode, type ThemeMode } from '@/theme/theme';
import type { CurrencyCode, TransactionType } from '@/types/money';
import {
  isCurrencyCode,
  resolveInitialCurrency,
  type DeviceLocaleHint,
} from '@/utils/money';

import { PROFILE_NAME_MAX_LENGTH, SETTING_KEYS } from '../types';

export const settingsService = {
  /**
   * Loads persisted settings into the store and applies the UI language.
   * Falls back to the device language, then English, when nothing is saved.
   */
  async hydrate(
    deviceLanguageCodes: readonly (string | null)[],
    deviceLocales: readonly DeviceLocaleHint[] = [],
    deviceTimeZone?: string | null,
  ): Promise<void> {
    const stored = await settingsRepository.getAll();
    const storedCurrency = stored[SETTING_KEYS.currency];
    const storedThemeMode = stored[SETTING_KEYS.themeMode];

    const uiLanguage = resolveInitialLanguage(stored[SETTING_KEYS.uiLanguage], deviceLanguageCodes);
    const currency = resolveInitialCurrency(storedCurrency, deviceLocales, deviceTimeZone);
    const themeMode = isThemeMode(storedThemeMode) ? storedThemeMode : 'system';
    const storedVoiceLanguage = stored[SETTING_KEYS.voiceLanguage];
    const voiceLanguage = isVoiceLanguage(storedVoiceLanguage)
      ? storedVoiceLanguage
      : isVoiceLanguage(uiLanguage)
        ? uiLanguage
        : DEFAULT_VOICE_LANGUAGE;
    const onboardingDone = stored[SETTING_KEYS.onboardingDone] === true;
    const storedAppLock = stored[SETTING_KEYS.appLockMethod];
    const appLockMethod = isAppLockMethod(storedAppLock) ? storedAppLock : 'off';
    const storedName = stored[SETTING_KEYS.profileName];
    const profileName =
      typeof storedName === 'string' ? storedName.slice(0, PROFILE_NAME_MAX_LENGTH) : '';
    const storedType = stored[SETTING_KEYS.defaultTransactionType];
    const defaultTransactionType: TransactionType =
      storedType === 'income' || storedType === 'expense' ? storedType : 'expense';
    const storedNotifs = stored[SETTING_KEYS.notificationPreferences];
    const notificationPreferences: NotificationPreferences = {
      ...DEFAULT_NOTIFICATION_PREFERENCES,
      ...(typeof storedNotifs === 'object' && storedNotifs !== null
        ? (storedNotifs as Partial<NotificationPreferences>)
        : {}),
      dailyReminder: true,
      backupReminder: true,
    };

    await changeUiLanguage(uiLanguage);
    useSettingsStore.getState().applySettings({
      uiLanguage,
      currency,
      themeMode,
      voiceLanguage,
      onboardingDone,
      appLockMethod,
      profileName,
      defaultTransactionType,
      notificationPreferences,
    });
  },

  /** Persists the UI language (DB first), then switches it live. */
  async setUiLanguage(code: LanguageCode): Promise<void> {
    if (!isSelectableLanguage(code)) {
      throw new Error(`Language "${code}" is not available yet.`);
    }
    await settingsRepository.set(SETTING_KEYS.uiLanguage, code);
    await changeUiLanguage(code);
    useSettingsStore.getState().applySettings({ uiLanguage: code });
  },

  /** Persists the active currency (DB first), then updates the in-memory store. */
  async setCurrency(currency: CurrencyCode): Promise<void> {
    if (!isCurrencyCode(currency)) {
      throw new Error(`Currency "${String(currency)}" is not supported.`);
    }
    await settingsRepository.set(SETTING_KEYS.currency, currency);
    useSettingsStore.getState().applySettings({ currency });
  },

  /** Persists the theme preference (DB first), then applies it live. */
  async setThemeMode(mode: ThemeMode): Promise<void> {
    if (!isThemeMode(mode)) {
      throw new Error(`Theme mode "${String(mode)}" is not supported.`);
    }
    await settingsRepository.set(SETTING_KEYS.themeMode, mode);
    useSettingsStore.getState().applySettings({ themeMode: mode });
  },

  /** Persists the voice-recognition language. Never changes the UI language. */
  async setVoiceLanguage(code: VoiceLanguage): Promise<void> {
    if (!isVoiceLanguage(code)) {
      throw new Error(`Voice language "${String(code)}" is not supported.`);
    }
    await settingsRepository.set(SETTING_KEYS.voiceLanguage, code);
    useSettingsStore.getState().applySettings({ voiceLanguage: code });
  },

  /** Marks first-launch onboarding as finished so it never shows again (DB first). */
  async completeOnboarding(): Promise<void> {
    await settingsRepository.set(SETTING_KEYS.onboardingDone, true);
    useSettingsStore.getState().applySettings({ onboardingDone: true });
  },

  /** Persists the app-lock method (DB first). Callers verify the user before changing it. */
  async setAppLockMethod(method: AppLockMethod): Promise<void> {
    if (!isAppLockMethod(method)) {
      throw new Error(`App lock method "${String(method)}" is not supported.`);
    }
    await settingsRepository.set(SETTING_KEYS.appLockMethod, method);
    useSettingsStore.getState().applySettings({ appLockMethod: method });
  },

  /** Persists the greeting name (trimmed, capped; empty clears it). DB first. */
  async setProfileName(name: string): Promise<void> {
    const profileName = name.trim().slice(0, PROFILE_NAME_MAX_LENGTH);
    await settingsRepository.set(SETTING_KEYS.profileName, profileName);
    useSettingsStore.getState().applySettings({ profileName });
  },

  /** Persists the preferred default transaction type ('expense' | 'income') DB first. */
  async setDefaultTransactionType(type: TransactionType): Promise<void> {
    if (type !== 'expense' && type !== 'income') return;
    await settingsRepository.set(SETTING_KEYS.defaultTransactionType, type);
    useSettingsStore.getState().applySettings({ defaultTransactionType: type });
  },

  /** Persists notification preferences (store first to prevent UI switch jump, then DB). */
  async setNotificationPreferences(patch: Partial<NotificationPreferences>): Promise<void> {
    const current = useSettingsStore.getState().notificationPreferences;
    const updated: NotificationPreferences = {
      ...current,
      ...patch,
      dailyReminder: true,
      backupReminder: true,
    };
    useSettingsStore.getState().applySettings({ notificationPreferences: updated });

    try {
      await settingsRepository.set(SETTING_KEYS.notificationPreferences, updated);
      void syncScheduledNotifications(updated);
    } catch (err) {
      useSettingsStore.getState().applySettings({ notificationPreferences: current });
      throw err;
    }
  },
};
