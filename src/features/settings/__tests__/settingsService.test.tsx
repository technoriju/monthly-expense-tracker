import { render, screen } from '@testing-library/react-native';

import { AppText } from '@/components/ui/AppText';
import { settingsRepository } from '@/database';
import { i18n } from '@/i18n';
import { useSettingsStore } from '@/store/settingsStore';

import { settingsService } from '../services/settingsService';

jest.mock('@/database', () => {
  const store = new Map<string, unknown>();
  return {
    settingsRepository: {
      get: jest.fn(async (key: string) => store.get(key)),
      getAll: jest.fn(async () => Object.fromEntries(store)),
      set: jest.fn(async (key: string, value: unknown) => {
        store.set(key, value);
      }),
    },
  };
});

describe('settingsService', () => {
  it('hydrates from the device language when nothing is saved', async () => {
    await settingsService.hydrate(['hi', 'en']);
    expect(useSettingsStore.getState().uiLanguage).toBe('hi');
    expect(i18n.language).toBe('hi');
    expect(i18n.t('tabs.home')).toBe('होम');
  });

  it('persists the language, switches i18n live, and updates the store', async () => {
    await settingsService.setUiLanguage('bn');
    expect(settingsRepository.set).toHaveBeenCalledWith('uiLanguage', 'bn');
    expect(i18n.language).toBe('bn');
    expect(i18n.t('settings:title')).toBe('সেটিংস');
    expect(useSettingsStore.getState().uiLanguage).toBe('bn');
  });

  it('restores the saved language on the next hydrate', async () => {
    await settingsService.hydrate(['en']);
    expect(useSettingsStore.getState().uiLanguage).toBe('bn');
  });

  it('rejects languages that are not available yet', async () => {
    await expect(settingsService.setUiLanguage('ta')).rejects.toThrow();
    expect(useSettingsStore.getState().uiLanguage).toBe('bn');
  });
});

describe('script-aware typography', () => {
  it.each([
    ['en', 'Inter_700Bold', 31],
    ['bn', 'NotoSansBengali_700Bold', 36],
    ['hi', 'NotoSansDevanagari_700Bold', 36],
  ] as const)('%s uses %s with a script line height', async (code, fontFamily, lineHeight) => {
    useSettingsStore.getState().applySettings({ uiLanguage: code });
    await render(<AppText variant="heading1">x</AppText>);
    expect(screen.getByText('x')).toHaveStyle({ fontFamily, lineHeight });
  });
});

describe('voice language', () => {
  it('defaults to the UI language when it is a voice language', async () => {
    await settingsService.hydrate(['en']);
    expect(useSettingsStore.getState().uiLanguage).toBe('bn');
    expect(useSettingsStore.getState().voiceLanguage).toBe('bn');
  });

  it('persists the voice language without changing the UI language', async () => {
    await settingsService.setVoiceLanguage('en');
    expect(settingsRepository.set).toHaveBeenCalledWith('voiceLanguage', 'en');
    expect(useSettingsStore.getState().voiceLanguage).toBe('en');
    expect(useSettingsStore.getState().uiLanguage).toBe('bn');
    expect(i18n.language).toBe('bn');
  });

  it('restores the saved voice language on the next hydrate', async () => {
    await settingsService.hydrate(['en']);
    expect(useSettingsStore.getState().voiceLanguage).toBe('en');
    expect(useSettingsStore.getState().uiLanguage).toBe('bn');
  });

  it('rejects languages without voice support', async () => {
    // @ts-expect-error — 'ta' is not a VoiceLanguage; the runtime guard must reject it anyway.
    await expect(settingsService.setVoiceLanguage('ta')).rejects.toThrow();
  });
});

describe('theme mode', () => {
  it('persists the theme and restores it on the next hydrate', async () => {
    await settingsService.setThemeMode('dark');
    expect(settingsRepository.set).toHaveBeenCalledWith('themeMode', 'dark');
    expect(useSettingsStore.getState().themeMode).toBe('dark');

    useSettingsStore.getState().applySettings({ themeMode: 'system' });
    await settingsService.hydrate(['en']);
    expect(useSettingsStore.getState().themeMode).toBe('dark');
  });

  it('rejects unknown theme modes', async () => {
    // @ts-expect-error — runtime guard must reject values outside ThemeMode.
    await expect(settingsService.setThemeMode('neon')).rejects.toThrow();
  });
});

describe('onboarding', () => {
  it('is not done on a fresh install, and stays done once completed', async () => {
    await settingsService.hydrate(['en']);
    expect(useSettingsStore.getState().onboardingDone).toBe(false);

    await settingsService.completeOnboarding();
    expect(settingsRepository.set).toHaveBeenCalledWith('onboardingDone', true);
    expect(useSettingsStore.getState().onboardingDone).toBe(true);

    useSettingsStore.getState().applySettings({ onboardingDone: false });
    await settingsService.hydrate(['en']);
    expect(useSettingsStore.getState().onboardingDone).toBe(true);
  });
});

describe('profile name', () => {
  it('trims, caps and restores the name on the next hydrate', async () => {
    await settingsService.setProfileName(`  ${'a'.repeat(40)}  `);
    expect(settingsRepository.set).toHaveBeenCalledWith('profileName', 'a'.repeat(30));
    expect(useSettingsStore.getState().profileName).toBe('a'.repeat(30));

    useSettingsStore.getState().applySettings({ profileName: '' });
    await settingsService.hydrate(['en']);
    expect(useSettingsStore.getState().profileName).toBe('a'.repeat(30));
  });
});

describe('defaultTransactionType', () => {
  it('persists and hydrates defaultTransactionType', async () => {
    expect(useSettingsStore.getState().defaultTransactionType).toBe('expense');
    await settingsService.setDefaultTransactionType('income');
    expect(settingsRepository.set).toHaveBeenCalledWith('defaultTransactionType', 'income');
    expect(useSettingsStore.getState().defaultTransactionType).toBe('income');

    useSettingsStore.getState().applySettings({ defaultTransactionType: 'expense' });
    await settingsService.hydrate(['en']);
    expect(useSettingsStore.getState().defaultTransactionType).toBe('income');
  });
});

describe('currency', () => {
  it('persists the currency and restores it on the next hydrate', async () => {
    await settingsService.setCurrency('USD');
    expect(settingsRepository.set).toHaveBeenCalledWith('currency', 'USD');
    expect(useSettingsStore.getState().currency).toBe('USD');

    useSettingsStore.getState().applySettings({ currency: 'INR' });
    await settingsService.hydrate(['en']);
    expect(useSettingsStore.getState().currency).toBe('USD');
  });

  it('rejects unknown currency codes', async () => {
    // @ts-expect-error — runtime guard must reject values outside CurrencyCode.
    await expect(settingsService.setCurrency('XYZ')).rejects.toThrow();
  });

  it('hydrates initial currency from device timezone and region when nothing is saved', async () => {
    await settingsRepository.set('currency', null);
    useSettingsStore.getState().applySettings({ currency: 'INR' });
    await settingsService.hydrate(['en'], [{ regionCode: 'DE' }]);
    expect(useSettingsStore.getState().currency).toBe('EUR');

    await settingsService.hydrate(['en'], [{ regionCode: 'US' }]);
    expect(useSettingsStore.getState().currency).toBe('USD');

    await settingsService.hydrate(
      ['en'],
      [{ currencyCode: 'USD', regionCode: 'US' }],
      'Asia/Kolkata',
    );
    expect(useSettingsStore.getState().currency).toBe('INR');
  });
});

describe('notificationPreferences', () => {
  it('defaults to all on and keeps mandatory reminders active', async () => {
    expect(useSettingsStore.getState().notificationPreferences.dailyReminder).toBe(true);
    expect(useSettingsStore.getState().notificationPreferences.budgetAlerts).toBe(true);
    expect(useSettingsStore.getState().notificationPreferences.backupReminder).toBe(true);

    // Optional preference toggles off
    await settingsService.setNotificationPreferences({ budgetAlerts: false });
    expect(useSettingsStore.getState().notificationPreferences.budgetAlerts).toBe(false);

    // Mandatory reminders cannot be toggled off
    await settingsService.setNotificationPreferences({
      dailyReminder: false,
      backupReminder: false,
    });
    expect(useSettingsStore.getState().notificationPreferences.dailyReminder).toBe(true);
    expect(useSettingsStore.getState().notificationPreferences.backupReminder).toBe(true);
  });
});
