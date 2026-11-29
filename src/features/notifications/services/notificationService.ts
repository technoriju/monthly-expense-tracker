import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { router, type Href } from 'expo-router';

import { budgetService } from '@/features/budgets/services/budgetService';
import { useSettingsStore } from '@/store/settingsStore';
import { fromIsoDate } from '@/utils/dates';

import type { NotificationPreferences } from '../types';

export const NOTIFICATION_CHANNELS = {
  reminders: 'reminders',
  budgetAlerts: 'budget_alerts',
} as const;

export const NOTIFICATION_IDS = {
  dailyReminder: 'khoroch_daily_reminder',
  weeklyDigest: 'khoroch_weekly_digest',
  monthlyReview: 'khoroch_monthly_review',
  backupReminder: 'khoroch_backup_reminder',
} as const;

/** Keep track of budget alerts already fired this month so user is not spammed. */
const alertedLevels = new Set<string>();

/** Configures foreground presentation handler. */
export function configureNotificationHandler(): void {
  try {
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
      }),
    });
  } catch {
    // Ignore in test or uninitialized native environments
  }
}

/** Requests notification permissions on device. Returns true if granted. */
export async function requestNotificationPermission(): Promise<boolean> {
  try {
    const current = await Notifications.getPermissionsAsync();
    if (current && (current.granted || current.status === 'granted')) {
      return true;
    }
    const requested = await Notifications.requestPermissionsAsync();
    return Boolean(requested && (requested.granted || requested.status === 'granted'));
  } catch {
    return false;
  }
}

/** Creates Android channels if running on Android. */
export async function setupNotificationChannels(): Promise<void> {
  if (Platform.OS !== 'android') return;

  try {
    await Notifications.setNotificationChannelAsync?.(NOTIFICATION_CHANNELS.reminders, {
      name: 'Daily & Weekly Reminders',
      importance: AndroidImportance.DEFAULT,
    });

    await Notifications.setNotificationChannelAsync?.(NOTIFICATION_CHANNELS.budgetAlerts, {
      name: 'Budget Alerts',
      importance: AndroidImportance.HIGH,
    });
  } catch {
    // Ignore in tests or unsupported environments
  }
}

/** Cancels existing scheduled notifications and re-schedules active ones based on preferences. */
export async function syncScheduledNotifications(prefs?: NotificationPreferences): Promise<void> {
  const activePrefs = prefs ?? useSettingsStore.getState().notificationPreferences;

  // Cancel known scheduled notifications
  try {
    await Promise.all([
      Notifications.cancelScheduledNotificationAsync?.(NOTIFICATION_IDS.dailyReminder)?.catch(() => {}),
      Notifications.cancelScheduledNotificationAsync?.(NOTIFICATION_IDS.weeklyDigest)?.catch(() => {}),
      Notifications.cancelScheduledNotificationAsync?.(NOTIFICATION_IDS.monthlyReview)?.catch(() => {}),
      Notifications.cancelScheduledNotificationAsync?.(NOTIFICATION_IDS.backupReminder)?.catch(() => {}),
    ]);
  } catch {
    // Ignore in tests or uninitialized environments
  }

  const hasPermission = await requestNotificationPermission();
  if (!hasPermission) return;

  // 1. Daily Logging Reminder at 20:30 (8:30 PM) - Mandatory (always active)
  await Notifications.scheduleNotificationAsync({
    identifier: NOTIFICATION_IDS.dailyReminder,
    content: {
      title: 'Daily Expense Check-in',
      body: 'Did you spend anything today? Keep your records up to date in Khoroch.',
      data: { url: '/transaction/new' },
      ...(Platform.OS === 'android' ? { channelId: NOTIFICATION_CHANNELS.reminders } : {}),
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour: 20,
      minute: 30,
    },
  }).catch(() => {});

  // 2. Weekly Spending Digest on Sunday at 20:00 (8:00 PM)
  if (activePrefs.weeklyDigest) {
    await Notifications.scheduleNotificationAsync({
      identifier: NOTIFICATION_IDS.weeklyDigest,
      content: {
        title: 'Weekly Expense Digest',
        body: 'Review your total spending for this week in Reports.',
        data: { url: '/(tabs)/reports' },
        ...(Platform.OS === 'android' ? { channelId: NOTIFICATION_CHANNELS.reminders } : {}),
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
        weekday: 1, // Sunday
        hour: 20,
        minute: 0,
      },
    }).catch(() => {});
  }

  // 3. Month-Start Review & Budget Planning on 1st of each month at 09:00 AM
  if (activePrefs.monthlyReview) {
    await Notifications.scheduleNotificationAsync({
      identifier: NOTIFICATION_IDS.monthlyReview,
      content: {
        title: 'New Month Started',
        body: 'Plan your budget for this month to stay on top of your spending.',
        data: { url: '/budgets' },
        ...(Platform.OS === 'android' ? { channelId: NOTIFICATION_CHANNELS.reminders } : {}),
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.MONTHLY,
        day: 1,
        hour: 9,
        minute: 0,
      },
    }).catch(() => {});
  }

  // 4. Backup Hygiene Reminder (every 14 days) - Mandatory (always active)
  await Notifications.scheduleNotificationAsync({
    identifier: NOTIFICATION_IDS.backupReminder,
    content: {
      title: 'Protect Your Data',
      body: 'Your data lives on this phone. Create a backup to keep your records safe.',
      data: { url: '/settings/backup' },
      ...(Platform.OS === 'android' ? { channelId: NOTIFICATION_CHANNELS.reminders } : {}),
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: 14 * 24 * 60 * 60, // 14 days
      repeats: true,
    },
  }).catch(() => {});
}

/** Check budget after transaction write and trigger immediate alert if threshold reached. */
export async function checkAndNotifyBudgetAlert(occurredOn: string): Promise<void> {
  const prefs = useSettingsStore.getState().notificationPreferences;
  if (!prefs.budgetAlerts) return;

  const date = fromIsoDate(occurredOn);
  const overview = await budgetService.getMonthOverview(date);
  if (!overview.alerts || overview.alerts.length === 0) return;

  for (const alert of overview.alerts) {
    const key = `${overview.month}_${alert.kind}_${alert.budgetId}_${alert.level}`;
    if (alertedLevels.has(key)) continue;

    alertedLevels.add(key);

    const isExceeded = alert.level >= 100;
    const title = isExceeded
      ? 'Budget Exceeded!'
      : `Budget Warning: ${alert.level}% Reached`;

    const targetName =
      alert.kind === 'category' && alert.category
        ? alert.category.key
        : 'overall monthly';

    const body = isExceeded
      ? `You have exceeded your ${targetName} budget for this month.`
      : `You have reached ${alert.percent}% of your ${targetName} budget.`;

    await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        data: { url: '/budgets' },
        ...(Platform.OS === 'android' ? { channelId: NOTIFICATION_CHANNELS.budgetAlerts } : {}),
      },
      trigger: null, // deliver immediately
    }).catch(() => {});
  }
}

/** Initializes notifications subsystem, listeners, channels, and scheduled alarms. */
export async function initializeNotificationService(): Promise<() => void> {
  try {
    configureNotificationHandler();
    await setupNotificationChannels();
    await syncScheduledNotifications();

    // Listen for user tapping a notification to navigate
    const subscription = Notifications.addNotificationResponseReceivedListener?.((response) => {
      const targetUrl = response.notification.request.content.data?.url as string | undefined;
      if (targetUrl) {
        router.push(targetUrl as Href);
      }
    });

    return () => {
      subscription?.remove?.();
    };
  } catch {
    return () => {};
  }
}

/** Sends an immediate test notification with sound to verify system works on this device. */
export async function sendTestNotification(): Promise<boolean> {
  const hasPermission = await requestNotificationPermission();
  if (!hasPermission) return false;

  await setupNotificationChannels();

  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Khoroch Test Notification',
      body: 'Notifications and sound are working properly!',
      data: { url: '/settings/notifications' },
      ...(Platform.OS === 'android' ? { channelId: NOTIFICATION_CHANNELS.budgetAlerts } : {}),
    },
    trigger: null,
  }).catch(() => {});

  return true;
}
