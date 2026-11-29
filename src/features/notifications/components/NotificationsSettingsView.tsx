import {
  Bell,
  Calendar,
  Clock,
  Database,
  PieChart,
  TrendingUp,
} from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Switch, View } from 'react-native';

import { AppHeader, AppScreen, AppText } from '@/components/ui';
import { SettingsRow } from '@/features/settings/components/SettingsRow';
import { SettingsSection } from '@/features/settings/components/SettingsSection';
import { settingsService } from '@/features/settings/services/settingsService';
import { useSettingsStore } from '@/store/settingsStore';
import { useUiStore } from '@/store/uiStore';
import { makeStyles, useTheme } from '@/theme';

import {
  requestNotificationPermission,
  sendTestNotification,
} from '../services/notificationService';
import type { NotificationPreferenceKey } from '../types';

export function NotificationsSettingsView() {
  const { t } = useTranslation('settings');
  const { colors } = useTheme();
  const styles = useStyles();
  const preferences = useSettingsStore((s) => s.notificationPreferences);
  const showToast = useUiStore((s) => s.showToast);

  const handleToggle = async (key: NotificationPreferenceKey, value: boolean) => {
    if (key === 'dailyReminder' || key === 'backupReminder') {
      return;
    }
    // Optimistic sync update in store prevents switch jumping back/forth
    await settingsService.setNotificationPreferences({ [key]: value });
    if (value) {
      const granted = await requestNotificationPermission();
      if (!granted) {
        await settingsService.setNotificationPreferences({ [key]: false });
      }
    }
  };

  const handleSendTestNotification = async () => {
    const sent = await sendTestNotification();
    if (sent) {
      showToast(t('notifications.testNotificationSent'));
    } else {
      showToast(t('notifications.testNotificationFailed'), 'error');
    }
  };

  return (
    <AppScreen
      header={<AppHeader title={t('notifications.title')} back />}
      edges={['top', 'left', 'right', 'bottom']}>
      <SettingsSection title={t('notifications.section')}>
        <SettingsRow
          icon={Clock}
          label={t('notifications.dailyReminder')}
          hint={t('notifications.dailyReminderHint')}
          disabled
          trailing={
            <View style={styles.disabledToggle} pointerEvents="none">
              <Switch
                value={true}
                disabled
                trackColor={{ false: colors.border, true: colors.primary }}
                thumbColor={colors.surface}
              />
            </View>
          }
        />
        <SettingsRow
          icon={PieChart}
          label={t('notifications.budgetAlerts')}
          hint={t('notifications.budgetAlertsHint')}
          trailing={
            <Switch
              value={preferences.budgetAlerts}
              onValueChange={(val) => void handleToggle('budgetAlerts', val)}
              trackColor={{ false: colors.border, true: colors.primary }}
              thumbColor={colors.surface}
            />
          }
        />
        <SettingsRow
          icon={TrendingUp}
          label={t('notifications.weeklyDigest')}
          hint={t('notifications.weeklyDigestHint')}
          trailing={
            <Switch
              value={preferences.weeklyDigest}
              onValueChange={(val) => void handleToggle('weeklyDigest', val)}
              trackColor={{ false: colors.border, true: colors.primary }}
              thumbColor={colors.surface}
            />
          }
        />
        <SettingsRow
          icon={Calendar}
          label={t('notifications.monthlyReview')}
          hint={t('notifications.monthlyReviewHint')}
          trailing={
            <Switch
              value={preferences.monthlyReview}
              onValueChange={(val) => void handleToggle('monthlyReview', val)}
              trackColor={{ false: colors.border, true: colors.primary }}
              thumbColor={colors.surface}
            />
          }
        />
        <SettingsRow
          icon={Database}
          label={t('notifications.backupReminder')}
          hint={t('notifications.backupReminderHint')}
          disabled
          trailing={
            <View style={styles.disabledToggle} pointerEvents="none">
              <Switch
                value={true}
                disabled
                trackColor={{ false: colors.border, true: colors.primary }}
                thumbColor={colors.surface}
              />
            </View>
          }
        />
      </SettingsSection>

      <SettingsSection title={t('notifications.testSection')}>
        <SettingsRow
          icon={Bell}
          label={t('notifications.testNotification')}
          hint={t('notifications.testNotificationHint')}
          onPress={() => void handleSendTestNotification()}
        />
      </SettingsSection>

      <AppText variant="bodySmall" color="textSecondary" align="center">
        {t('notifications.offlineNotice')}
      </AppText>
    </AppScreen>
  );
}

const useStyles = makeStyles(() => ({
  disabledToggle: {
    opacity: 0.32,
  },
}));
