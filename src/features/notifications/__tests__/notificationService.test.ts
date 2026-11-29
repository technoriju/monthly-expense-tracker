import * as Notifications from 'expo-notifications';

import { budgetService } from '@/features/budgets/services/budgetService';
import { useSettingsStore } from '@/store/settingsStore';

import {
  checkAndNotifyBudgetAlert,
  configureNotificationHandler,
  NOTIFICATION_IDS,
  requestNotificationPermission,
  sendTestNotification,
  setupNotificationChannels,
  syncScheduledNotifications,
} from '../services/notificationService';
import { DEFAULT_NOTIFICATION_PREFERENCES } from '../types';

jest.mock('expo-notifications', () => ({
  setNotificationHandler: jest.fn(),
  getPermissionsAsync: jest.fn(async () => ({ granted: true, status: 'granted' })),
  requestPermissionsAsync: jest.fn(async () => ({ granted: true, status: 'granted' })),
  setNotificationChannelAsync: jest.fn(async () => {}),
  cancelScheduledNotificationAsync: jest.fn(async () => {}),
  scheduleNotificationAsync: jest.fn(async () => 'mock-id'),
  addNotificationResponseReceivedListener: jest.fn(() => ({ remove: jest.fn() })),
  SchedulableTriggerInputTypes: {
    DAILY: 'daily',
    WEEKLY: 'weekly',
    MONTHLY: 'monthly',
    TIME_INTERVAL: 'timeInterval',
  },
  AndroidImportance: {
    DEFAULT: 3,
    HIGH: 4,
  },
}));

jest.mock('@/features/budgets/services/budgetService', () => ({
  budgetService: {
    getMonthOverview: jest.fn(),
  },
}));

describe('notificationService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useSettingsStore.getState().applySettings({
      notificationPreferences: { ...DEFAULT_NOTIFICATION_PREFERENCES },
    });
  });

  it('configures notification handler', () => {
    configureNotificationHandler();
    expect(Notifications.setNotificationHandler).toHaveBeenCalled();
  });

  it('requests permission and returns true when granted', async () => {
    const granted = await requestNotificationPermission();
    expect(granted).toBe(true);
  });

  it('sets up Android channels', async () => {
    await setupNotificationChannels();
    // Doesn't throw, calls setNotificationChannelAsync on Android
  });

  it('schedules all active notifications when all preferences are on', async () => {
    await syncScheduledNotifications();

    expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledWith(
      expect.objectContaining({
        identifier: NOTIFICATION_IDS.dailyReminder,
      }),
    );
    expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledWith(
      expect.objectContaining({
        identifier: NOTIFICATION_IDS.weeklyDigest,
      }),
    );
    expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledWith(
      expect.objectContaining({
        identifier: NOTIFICATION_IDS.monthlyReview,
      }),
    );
    expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledWith(
      expect.objectContaining({
        identifier: NOTIFICATION_IDS.backupReminder,
      }),
    );
  });

  it('skips disabled optional notifications when preference is false while keeping mandatory reminders', async () => {
    await syncScheduledNotifications({
      ...DEFAULT_NOTIFICATION_PREFERENCES,
      weeklyDigest: false,
      monthlyReview: false,
    });

    const calls = (Notifications.scheduleNotificationAsync as jest.Mock).mock.calls;
    const scheduledIds = calls.map((c) => c[0].identifier);

    expect(scheduledIds).toContain(NOTIFICATION_IDS.dailyReminder);
    expect(scheduledIds).toContain(NOTIFICATION_IDS.backupReminder);
    expect(scheduledIds).not.toContain(NOTIFICATION_IDS.weeklyDigest);
    expect(scheduledIds).not.toContain(NOTIFICATION_IDS.monthlyReview);
  });

  it('triggers immediate alert when budget threshold is crossed', async () => {
    (budgetService.getMonthOverview as jest.Mock).mockResolvedValueOnce({
      month: '2026-11',
      alerts: [
        {
          kind: 'overall',
          budgetId: 1,
          level: 100,
          percent: 102,
        },
      ],
    });

    await checkAndNotifyBudgetAlert('2026-11-29');

    expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledWith(
      expect.objectContaining({
        content: expect.objectContaining({
          title: 'Budget Exceeded!',
        }),
        trigger: null,
      }),
    );
  });

  it('does not send alert when budgetAlerts is disabled', async () => {
    useSettingsStore.getState().applySettings({
      notificationPreferences: {
        ...DEFAULT_NOTIFICATION_PREFERENCES,
        budgetAlerts: false,
      },
    });

    await checkAndNotifyBudgetAlert('2026-11-29');
    expect(Notifications.scheduleNotificationAsync).not.toHaveBeenCalled();
  });

  it('sends an immediate test notification with sound when requested', async () => {
    const result = await sendTestNotification();
    expect(result).toBe(true);
    expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledWith(
      expect.objectContaining({
        content: expect.objectContaining({
          title: 'Khoroch Test Notification',
          body: expect.stringContaining('properly'),
        }),
        trigger: null,
      }),
    );
  });
});
