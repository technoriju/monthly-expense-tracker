import type { LucideIcon } from 'lucide-react-native';
import { View } from 'react-native';

import { makeStyles } from '@/theme';

import { AppButton } from './AppButton';
import { AppIcon } from './AppIcon';
import { AppText } from './AppText';

export interface AppEmptyStateProps {
  icon: LucideIcon;
  title: string;
  message?: string;
  action?: { label: string; onPress: () => void };
  tone?: 'default' | 'error';
  /** Tighter vertical padding for inline empty states paired with other cards. */
  compact?: boolean;
}

export function AppEmptyState({
  icon,
  title,
  message,
  action,
  tone = 'default',
  compact = false,
}: AppEmptyStateProps) {
  const styles = useStyles();
  const isError = tone === 'error';
  return (
    <View
      style={[styles.root, compact && styles.rootCompact]}
      accessibilityRole={isError ? 'alert' : undefined}>
      <View style={[styles.iconWrap, compact && styles.iconWrapCompact, isError && styles.iconWrapError]}>
        <AppIcon icon={icon} size={compact ? 'lg' : 'xl'} color={isError ? 'expense' : 'primary'} />
      </View>
      <AppText variant="heading3" align="center" accessibilityRole="header">
        {title}
      </AppText>
      {message ? (
        <AppText variant={compact ? 'bodySmall' : 'body'} color="textSecondary" align="center">
          {message}
        </AppText>
      ) : null}
      {action ? (
        <AppButton label={action.label} onPress={action.onPress} variant="secondary" />
      ) : null}
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  root: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: t.spacing.md,
    paddingHorizontal: t.spacing.xxl,
    paddingVertical: t.spacing.xxxl,
  },
  rootCompact: {
    gap: t.spacing.sm,
    paddingHorizontal: t.spacing.md,
    paddingVertical: t.spacing.md,
  },
  iconWrap: {
    width: t.layout.avatarSize + t.spacing.xl,
    height: t.layout.avatarSize + t.spacing.xl,
    borderRadius: t.radius.pill,
    backgroundColor: t.colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: t.spacing.xs,
  },
  iconWrapCompact: {
    width: t.layout.avatarSize + t.spacing.sm,
    height: t.layout.avatarSize + t.spacing.sm,
    marginBottom: 0,
  },
  iconWrapError: { backgroundColor: t.colors.expenseSoft },
}));
