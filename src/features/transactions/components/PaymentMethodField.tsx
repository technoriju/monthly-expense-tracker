import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';

import { AppChip, AppText } from '@/components/ui';
import { makeStyles } from '@/theme';
import { PAYMENT_METHODS, type PaymentMethod } from '@/types/money';

export interface PaymentMethodFieldProps {
  value: PaymentMethod | null;
  onChange: (value: PaymentMethod | null) => void;
  compact?: boolean;
}

/** Optional single choice; tapping the selected chip again clears it. */
export function PaymentMethodField({ value, onChange, compact = false }: PaymentMethodFieldProps) {
  const styles = useStyles();
  const { t } = useTranslation('transactions');
  const label = t('fields.paymentMethod');

  const chips = PAYMENT_METHODS.map((method) => (
    <AppChip
      key={method}
      label={t(`paymentMethods.${method}`)}
      selected={value === method}
      onPress={() => onChange(value === method ? null : method)}
    />
  ));

  return (
    <View style={[styles.root, compact && styles.rootCompact]}>
      <AppText variant={compact ? 'bodySmall' : 'bodyMedium'}>{label}</AppText>
      {compact ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.horizontalChips}
          accessibilityRole="radiogroup"
          accessibilityLabel={label}>
          {chips}
        </ScrollView>
      ) : (
        <View style={styles.chips} accessibilityRole="radiogroup" accessibilityLabel={label}>
          {chips}
        </View>
      )}
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  root: { gap: t.spacing.sm },
  rootCompact: { gap: t.spacing.xs },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: t.spacing.sm },
  horizontalChips: { flexDirection: 'row', gap: t.spacing.sm, paddingRight: t.spacing.sm },
}));
