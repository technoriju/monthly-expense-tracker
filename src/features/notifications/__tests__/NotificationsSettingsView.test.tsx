import '@/i18n';

import { fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactElement } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { settingsService } from '@/features/settings/services/settingsService';
import { useSettingsStore } from '@/store/settingsStore';
import { ThemeProvider } from '@/theme';

import { NotificationsSettingsView } from '../components/NotificationsSettingsView';
import { DEFAULT_NOTIFICATION_PREFERENCES } from '../types';

jest.mock('@/database', () => ({
  settingsRepository: {
    set: jest.fn(),
  },
}));

// lucide ships ESM only; icons are irrelevant to these tests.
jest.mock(
  'lucide-react-native',
  () => new Proxy({}, { get: (_target, name) => (name === '__esModule' ? false : () => null) }),
);

jest.mock('expo-notifications', () => ({
  getPermissionsAsync: jest.fn(async () => ({ granted: true, status: 'granted' })),
  requestPermissionsAsync: jest.fn(async () => ({ granted: true, status: 'granted' })),
  cancelScheduledNotificationAsync: jest.fn(async () => {}),
  scheduleNotificationAsync: jest.fn(async () => 'mock-id'),
  SchedulableTriggerInputTypes: {
    DAILY: 'daily',
    WEEKLY: 'weekly',
    MONTHLY: 'monthly',
    TIME_INTERVAL: 'timeInterval',
  },
}));

jest.mock('expo-router', () => ({
  router: { back: jest.fn(), push: jest.fn() },
}));

const METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

function renderScreen(ui: ReactElement) {
  return render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <ThemeProvider>{ui}</ThemeProvider>
    </SafeAreaProvider>,
  );
}

describe('NotificationsSettingsView', () => {
  beforeEach(() => {
    useSettingsStore.getState().applySettings({
      notificationPreferences: { ...DEFAULT_NOTIFICATION_PREFERENCES },
    });
  });

  it('renders all notification preference toggles with mandatory ones disabled', async () => {
    await renderScreen(<NotificationsSettingsView />);

    expect(screen.getByText('Notifications')).toBeTruthy();
    expect(screen.getByText('Daily expense reminder')).toBeTruthy();
    expect(screen.getByText('Budget warnings')).toBeTruthy();
    expect(screen.getByText('Weekly summary')).toBeTruthy();
    expect(screen.getByText('Month-start & review')).toBeTruthy();
    expect(screen.getByText('Backup reminder')).toBeTruthy();

    const switches = screen.getAllByRole('switch');
    expect(switches.length).toBe(5);

    // Daily reminder (index 0) and Backup reminder (index 4) are inactive/disabled and on
    const dailySwitch = switches[0];
    const backupSwitch = switches[4];
    expect(dailySwitch).toBeDefined();
    expect(backupSwitch).toBeDefined();

    expect(dailySwitch?.props.disabled).toBe(true);
    expect(dailySwitch?.props.value).toBe(true);

    expect(backupSwitch?.props.disabled).toBe(true);
    expect(backupSwitch?.props.value).toBe(true);
  });

  it('toggles an optional preference switch when pressed', async () => {
    const spy = jest.spyOn(settingsService, 'setNotificationPreferences');

    await renderScreen(<NotificationsSettingsView />);

    const switches = screen.getAllByRole('switch');
    // Toggle budget alerts switch (index 1)
    const budgetSwitch = switches[1];
    expect(budgetSwitch).toBeDefined();
    if (budgetSwitch) {
      fireEvent(budgetSwitch, 'valueChange', false);
    }

    expect(spy).toHaveBeenCalledWith({ budgetAlerts: false });
  });

  it('triggers test notification when test row is pressed', async () => {
    await renderScreen(<NotificationsSettingsView />);

    expect(screen.getByText('Send test notification')).toBeTruthy();
    const testRow = screen.getByText('Send test notification');
    fireEvent.press(testRow);
  });
});
