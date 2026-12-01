import { ArrowDown, ArrowUp } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { AppCard, AppIcon, AppText } from '@/components/ui';
import { useFormatters } from '@/hooks/useFormatters';
import { makeStyles } from '@/theme';
import type { MinorAmount, TransactionType } from '@/types/money';

export interface SummaryCardProps {
  type: TransactionType;
  amountMinor: MinorAmount;
  /** Already-translated label ("Income" / "Expense"). */
  label: string;
  onPress?: () => void;
  accessibilityHint?: string;
  testID?: string;
}

export function SummaryCard({
  type,
  amountMinor,
  label,
  onPress,
  accessibilityHint,
  testID,
}: SummaryCardProps) {
  const styles = useStyles();
  const format = useFormatters();
  const amount = format.money(amountMinor);
  const isIncome = type === 'income';

  const cardContent = (
    <AppCard
      variant={type}
      padding="md"
      style={styles.card}
      accessible={!onPress}
      accessibilityLabel={`${label}, ${amount}`}
      testID={!onPress ? testID : undefined}>
      <View style={[styles.badge, isIncome ? styles.badgeIncome : styles.badgeExpense]}>
        <AppIcon
          icon={isIncome ? ArrowDown : ArrowUp}
          size="sm"
          color="onPrimary"
          strokeWidth={3}
        />
      </View>
      <AppText variant="heading3" numberOfLines={1} adjustsFontSizeToFit constrainScale>
        {amount}
      </AppText>
      <AppText
        variant="button"
        color={isIncome ? 'incomeText' : 'expenseText'}
        numberOfLines={1}>
        {label}
      </AppText>
    </AppCard>
  );

  if (!onPress) {
    return cardContent;
  }

  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${label}, ${amount}`}
      accessibilityHint={accessibilityHint}
      style={({ pressed }) => [styles.pressable, pressed && styles.pressed]}>
      {cardContent}
    </Pressable>
  );
}

const useStyles = makeStyles((t) => ({
  pressable: { flex: 1 },
  card: { flex: 1, width: '100%', alignItems: 'center', gap: t.spacing.xs },
  badge: {
    width: t.layout.iconSize.lg,
    height: t.layout.iconSize.lg,
    borderRadius: t.radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeIncome: { backgroundColor: t.colors.income },
  badgeExpense: { backgroundColor: t.colors.expense },
  pressed: { opacity: t.layout.pressedOpacity },
}));
