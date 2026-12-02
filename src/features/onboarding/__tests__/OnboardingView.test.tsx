import { fireEvent, render, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { settingsRepository } from '@/database';
import { appLockService } from '@/features/security/services/appLockService';
import { changeUiLanguage } from '@/i18n';
import { useSettingsStore } from '@/store/settingsStore';

import { OnboardingView } from '../components/OnboardingView';

jest.mock('@/database', () => ({
  settingsRepository: { set: jest.fn(async () => undefined) },
}));

// lucide ships ESM only; icons are irrelevant to these tests.
jest.mock(
  'lucide-react-native',
  () => new Proxy({}, { get: (_target, name) => (name === '__esModule' ? false : () => null) }),
);

jest.mock('@/features/security/services/appLockService', () => ({
  appLockService: { getCapabilities: jest.fn(), authenticate: jest.fn() },
}));

const NO_LOCK = { hasSecurity: false, hasBiometrics: false, biometricKind: 'other' } as const;
const FINGERPRINT = {
  hasSecurity: true,
  hasBiometrics: true,
  biometricKind: 'fingerprint',
} as const;

const METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

async function renderOnboarding(): Promise<void> {
  await render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <OnboardingView />
    </SafeAreaProvider>,
  );
}

beforeEach(async () => {
  await changeUiLanguage('en');
  useSettingsStore
    .getState()
    .applySettings({ uiLanguage: 'en', currency: 'INR', onboardingDone: false, appLockMethod: 'off' });
  jest.mocked(settingsRepository.set).mockClear();
  jest.mocked(appLockService.getCapabilities).mockResolvedValue(NO_LOCK);
  jest.mocked(appLockService.authenticate).mockReset();
});

describe('OnboardingView', () => {
  it('renders a single overview screen with language, currency, and Get Started', async () => {
    await renderOnboarding();

    expect(screen.getByText('Welcome to Khoroch')).toBeTruthy();
    expect(screen.getByText('How Khoroch Works')).toBeTruthy();
    expect(screen.getByText('Add Cash In & Cash Out')).toBeTruthy();
    expect(screen.getByText('Speak Your Expenses')).toBeTruthy();
    expect(screen.getByText('Budgets & Clear Reports')).toBeTruthy();
    expect(screen.getByText('Offline, Private & Flexible')).toBeTruthy();

    expect(screen.getByText('English')).toBeTruthy();
    expect(screen.getByText('বাংলা')).toBeTruthy();
    expect(screen.getByText('हिन्दी')).toBeTruthy();
    expect(screen.getByTestId('onboarding-currency-preview')).toHaveTextContent(/₹1,000/);

    expect(screen.getByTestId('onboarding-get-started')).toBeTruthy();
    expect(screen.queryByText('Next')).toBeNull();
    expect(screen.queryByText('Skip')).toBeNull();
  });

  it('switches language live on the same screen and persists it', async () => {
    await renderOnboarding();

    await fireEvent.press(screen.getByText('বাংলা'));
    expect(settingsRepository.set).toHaveBeenCalledWith('uiLanguage', 'bn');
    expect(await screen.findByText('Khoroch-এ স্বাগতম')).toBeTruthy();
    expect(screen.getByText('শুরু করুন')).toBeTruthy();

    await fireEvent.press(screen.getByText('हिन्दी'));
    expect(settingsRepository.set).toHaveBeenCalledWith('uiLanguage', 'hi');
    expect(await screen.findByText('Khoroch में स्वागत है')).toBeTruthy();
    expect(screen.getByText('शुरू करें')).toBeTruthy();
  });

  it('updates currency live on the same screen and persists it', async () => {
    await renderOnboarding();

    await fireEvent.press(screen.getByText('🇺🇸 $ USD'));
    expect(settingsRepository.set).toHaveBeenCalledWith('currency', 'USD');
    expect(useSettingsStore.getState().currency).toBe('USD');
    expect(screen.getByTestId('onboarding-currency-preview')).toHaveTextContent(/\$1,000/);
  });

  it('finishes directly when the device has no screen lock', async () => {
    await renderOnboarding();

    await fireEvent.press(screen.getByTestId('onboarding-get-started'));
    expect(settingsRepository.set).toHaveBeenCalledWith('onboardingDone', true);
    expect(useSettingsStore.getState().onboardingDone).toBe(true);
  });
});

describe('OnboardingView app-lock step', () => {
  beforeEach(() => {
    jest.mocked(appLockService.getCapabilities).mockResolvedValue(FINGERPRINT);
  });

  it('offers the app lock after Get Started; Not now finishes without a lock', async () => {
    await renderOnboarding();
    await fireEvent.press(screen.getByTestId('onboarding-get-started'));
    expect(await screen.findByText('Secure Your App')).toBeTruthy();
    expect(useSettingsStore.getState().onboardingDone).toBe(false);

    await fireEvent.press(screen.getByText('Not now'));
    expect(settingsRepository.set).toHaveBeenCalledWith('onboardingDone', true);
    expect(settingsRepository.set).not.toHaveBeenCalledWith('appLockMethod', expect.anything());
    expect(useSettingsStore.getState().appLockMethod).toBe('off');
  });

  it('turns on the chosen lock after the user verifies, then finishes', async () => {
    jest.mocked(appLockService.authenticate).mockResolvedValue('success');
    await renderOnboarding();
    await fireEvent.press(screen.getByTestId('onboarding-get-started'));
    await fireEvent.press(await screen.findByText('Use Fingerprint'));

    expect(appLockService.authenticate).toHaveBeenCalledTimes(1);
    expect(settingsRepository.set).toHaveBeenCalledWith('appLockMethod', 'biometric');
    expect(useSettingsStore.getState().appLockMethod).toBe('biometric');
    expect(useSettingsStore.getState().onboardingDone).toBe(true);
  });

  it('stays on the step when verification is cancelled', async () => {
    jest.mocked(appLockService.authenticate).mockResolvedValue('cancelled');
    await renderOnboarding();
    await fireEvent.press(screen.getByTestId('onboarding-get-started'));
    await fireEvent.press(await screen.findByText('Use Phone screen lock'));

    expect(screen.getByText('Secure Your App')).toBeTruthy();
    expect(useSettingsStore.getState().appLockMethod).toBe('off');
    expect(useSettingsStore.getState().onboardingDone).toBe(false);
  });
});
