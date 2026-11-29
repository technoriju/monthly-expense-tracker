export interface NotificationPreferences {
  dailyReminder: boolean;
  budgetAlerts: boolean;
  monthlyReview: boolean;
  backupReminder: boolean;
  weeklyDigest: boolean;
}

export const DEFAULT_NOTIFICATION_PREFERENCES: Readonly<NotificationPreferences> = {
  dailyReminder: true,
  budgetAlerts: true,
  monthlyReview: true,
  backupReminder: true,
  weeklyDigest: true,
};

export type NotificationPreferenceKey = keyof NotificationPreferences;
