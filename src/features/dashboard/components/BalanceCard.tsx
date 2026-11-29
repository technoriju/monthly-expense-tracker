import { TrendingUp, Wallet } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { AppCard, AppIcon, AppText } from '@/components/ui';
import { useFormatters } from '@/hooks/useFormatters';
import { makeStyles } from '@/theme';
import type { MinorAmount } from '@/types/money';

/** Purple "Remaining Balance" card (design-reference Dashboard). */
export function BalanceCard({ amountMinor }: { amountMinor: MinorAmount }) {
  const styles = useStyles();
  const { t } = useTranslation('dashboard');
  const format = useFormatters();
  const amount = format.money(amountMinor);
  const label = t('summary.remainingBalance');

  return (
    <AppCard
      variant="primary"
      padding="md"
      style={styles.card}
      accessible
      accessibilityLabel={`${label}, ${amount}`}>
      <View style={styles.row}>
        <AppIcon icon={Wallet} size="md" color="onPrimaryMuted" />
        <View style={styles.center}>
          <AppText
            variant="heading1"
            color="onPrimary"
            numberOfLines={1}
            adjustsFontSizeToFit
            constrainScale>
            {amount}
          </AppText>
          <AppText variant="bodySmall" color="onPrimaryMuted" numberOfLines={1}>
            {label}
          </AppText>
        </View>
        <AppIcon icon={TrendingUp} size="md" color="onPrimaryMuted" mirrorInRTL />
      </View>
    </AppCard>
  );
}

const useStyles = makeStyles((t) => ({
  card: { paddingVertical: t.spacing.md, paddingHorizontal: t.spacing.lg },
  row: { flexDirection: 'row', alignItems: 'center', gap: t.spacing.sm },
  center: { flex: 1, alignItems: 'center' },
}));
