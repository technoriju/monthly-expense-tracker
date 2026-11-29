import { router } from 'expo-router';
import {
  Bell,
  DatabaseBackup,
  FileSpreadsheet,
  History,
  LifeBuoy,
  PiggyBank,
  Settings,
  Shapes,
} from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import { AppHeader, AppScreen } from '@/components/ui';

import { SettingsRow } from './SettingsRow';
import { SettingsSection } from './SettingsSection';

/** More tab: entry points to Categories, Settings, Help & Support and Data management. */
export function MoreView() {
  const { t } = useTranslation('settings');
  return (
    <AppScreen header={<AppHeader title={t('more.title')} />}>
      <SettingsSection title={t('more.section')}>
        <SettingsRow
          icon={Shapes}
          label={t('more.categories')}
          hint={t('more.categoriesHint')}
          onPress={() => router.push('/categories')}
        />
        <SettingsRow
          icon={PiggyBank}
          label={t('more.budgets')}
          hint={t('more.budgetsHint')}
          onPress={() => router.push('/budgets')}
        />
        <SettingsRow
          icon={Bell}
          label={t('notifications.title')}
          hint={t('notifications.rowHint')}
          onPress={() => router.push('/settings/notifications')}
        />
        <SettingsRow
          icon={Settings}
          label={t('title')}
          onPress={() => router.push('/settings')}
        />
        <SettingsRow
          icon={LifeBuoy}
          label={t('help.title')}
          hint={t('help.rowHint')}
          onPress={() => router.push('/help')}
        />
      </SettingsSection>

      <SettingsSection title={t('sections.data')}>
        <SettingsRow
          icon={DatabaseBackup}
          label={t('data.backup')}
          hint={t('data.backupHint')}
          onPress={() => router.push('/settings/backup')}
        />
        <SettingsRow
          icon={History}
          label={t('data.restore')}
          hint={t('data.restoreHint')}
          onPress={() => router.push('/settings/restore')}
        />
        <SettingsRow
          icon={FileSpreadsheet}
          label={t('data.export')}
          hint={t('data.exportHint')}
          onPress={() => router.push('/settings/export')}
        />
      </SettingsSection>
    </AppScreen>
  );
}
