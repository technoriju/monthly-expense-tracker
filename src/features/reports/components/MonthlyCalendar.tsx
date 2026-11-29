import { addMonths, startOfMonth } from 'date-fns';
import { router } from 'expo-router';
import { CalendarX2, ChevronLeft, ChevronRight, TriangleAlert } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import {
  AppCard,
  AppEmptyState,
  AppIconButton,
  AppLoading,
  AppText,
} from '@/components/ui';
import { TransactionRow } from '@/features/transactions/components/TransactionRow';
import { useFormatters } from '@/hooks/useFormatters';
import { makeStyles } from '@/theme';
import { fromIsoDate, toIsoDate, type IsoDate } from '@/utils/dates';

import { useCalendarMonth } from '../hooks/useCalendarMonth';
import { CalendarGrid } from './CalendarGrid';

export interface MonthlyCalendarProps {
  initialDate?: IsoDate | null;
  month?: Date;
  onMonthChange?: (month: Date) => void;
  showDaySummary?: boolean;
  compact?: boolean;
}

/** Monthly Calendar: month navigation, grid, selected day income/expense highlight, and optional transactions list. */
export function MonthlyCalendar({
  initialDate,
  month: propMonth,
  onMonthChange,
  showDaySummary = true,
  compact = false,
}: MonthlyCalendarProps) {
  const styles = useStyles();
  const { t } = useTranslation('reports');
  const { t: tCommon } = useTranslation('common');
  const format = useFormatters();
  const today = new Date();

  const isControlled = propMonth !== undefined;
  const [internalMonth, setInternalMonth] = useState(() =>
    initialDate ? startOfMonth(fromIsoDate(initialDate)) : startOfMonth(today),
  );
  const activeMonth = isControlled ? propMonth : internalMonth;

  const [selected, setSelected] = useState<IsoDate>(() => {
    if (initialDate) return initialDate;
    const todayIso = toIsoDate(today);
    const monthIso = toIsoDate(activeMonth).slice(0, 7);
    return todayIso.startsWith(monthIso) ? todayIso : toIsoDate(activeMonth);
  });

  const monthIsoPrefix = toIsoDate(activeMonth).slice(0, 7);
  const effectiveSelected = selected.startsWith(monthIsoPrefix)
    ? selected
    : toIsoDate(today).startsWith(monthIsoPrefix)
      ? toIsoDate(today)
      : toIsoDate(activeMonth);

  const { calendar, calendarStatus, dayTransactions, dayStatus, reload } = useCalendarMonth(
    activeMonth,
    effectiveSelected,
  );

  const select = (date: IsoDate) => {
    setSelected(date);
    const dateMonth = startOfMonth(fromIsoDate(date));
    if (dateMonth.getTime() !== activeMonth.getTime()) {
      if (isControlled) {
        onMonthChange?.(dateMonth);
      } else {
        setInternalMonth(dateMonth);
      }
    }
  };

  const step = (direction: 1 | -1) => {
    const next = addMonths(activeMonth, direction);
    const todayIso = toIsoDate(today);
    const nextIso = toIsoDate(next);
    setSelected(todayIso.startsWith(nextIso.slice(0, 7)) ? todayIso : nextIso);
    if (isControlled) {
      onMonthChange?.(next);
    } else {
      setInternalMonth(next);
    }
  };

  const isSelectedToday = effectiveSelected === toIsoDate(today);
  const selectedDay = calendar?.days.find((d) => d.date === effectiveSelected);
  const selectedIncome = selectedDay?.incomeMinor ?? dayTransactions
    .filter((tx) => tx.type === 'income')
    .reduce((sum, tx) => sum + tx.amountMinor, 0);
  const selectedExpense = selectedDay?.expenseMinor ?? dayTransactions
    .filter((tx) => tx.type === 'expense')
    .reduce((sum, tx) => sum + tx.amountMinor, 0);

  const dateLabel = isSelectedToday
    ? `${tCommon('date.today')} (${format.shortDate(effectiveSelected)})`
    : format.longDate(effectiveSelected);

  return (
    <View style={[styles.root, compact && styles.rootCompact]}>
      <View style={[styles.monthNav, compact && styles.monthNavCompact]}>
        <AppIconButton
          icon={ChevronLeft}
          size={compact ? 'sm' : 'lg'}
          style={compact ? styles.navButtonCompact : undefined}
          accessibilityLabel={t('calendar.previousMonth')}
          onPress={() => step(-1)}
          mirrorInRTL
        />
        <AppText
          variant={compact ? 'bodyMedium' : 'heading3'}
          align="center"
          style={styles.flex}
          accessibilityLiveRegion="polite">
          {format.monthYear(activeMonth)}
        </AppText>
        <AppIconButton
          icon={ChevronRight}
          size={compact ? 'sm' : 'lg'}
          style={compact ? styles.navButtonCompact : undefined}
          accessibilityLabel={t('calendar.nextMonth')}
          onPress={() => step(1)}
          mirrorInRTL
        />
      </View>

      {calendarStatus === 'error' ? (
        <AppEmptyState
          icon={TriangleAlert}
          tone="error"
          title={t('calendar.error')}
          action={{ label: t('error.retry'), onPress: reload }}
        />
      ) : calendar === null ? (
        <AppLoading />
      ) : (
        <AppCard
          padding={compact ? 'sm' : 'md'}
          style={[styles.gridCard, compact && styles.gridCardCompact]}>
          <CalendarGrid
            days={calendar.days}
            selectedDate={effectiveSelected}
            onSelect={select}
            compact={compact}
          />
          {showDaySummary ? (
            <AppText variant="caption" color="textSecondary" align="center">
              {t('calendar.monthTotals', {
                income: format.money(calendar.incomeMinor),
                expense: format.money(calendar.expenseMinor),
              })}
            </AppText>
          ) : (
            <View style={styles.selectedDaySummaryBar}>
              <AppText
                variant="caption"
                color="textSecondary"
                align="center"
                style={styles.dateTitleText}>
                {dateLabel}
              </AppText>
              <View style={styles.dayPillsRow}>
                <View style={[styles.dayPill, styles.incomePill]}>
                  <AppText variant="caption" color="incomeText">
                    {t('calendar.income')}
                  </AppText>
                  <AppText
                    variant="bodySmall"
                    color="incomeText"
                    constrainScale
                    style={styles.amountText}>
                    {format.money(selectedIncome)}
                  </AppText>
                </View>
                <View style={[styles.dayPill, styles.expensePill]}>
                  <AppText variant="caption" color="expenseText">
                    {t('calendar.expense')}
                  </AppText>
                  <AppText
                    variant="bodySmall"
                    color="expenseText"
                    constrainScale
                    style={styles.amountText}>
                    {format.money(selectedExpense)}
                  </AppText>
                </View>
              </View>
            </View>
          )}
        </AppCard>
      )}

      {showDaySummary ? (
        <View style={styles.section}>
          <View>
            <AppText variant="heading3" accessibilityRole="header">
              {t('calendar.daySummary')}
            </AppText>
            <AppText variant="bodySmall" color="textSecondary">
              {format.longDate(effectiveSelected)}
            </AppText>
          </View>
          <View style={styles.totals}>
            <AppCard variant="income" style={styles.flex}>
              <AppText variant="caption" color="textSecondary">
                {t('calendar.income')}
              </AppText>
              <AppText variant="bodyMedium" color="incomeText" numberOfLines={1} constrainScale>
                {format.money(selectedIncome)}
              </AppText>
            </AppCard>
            <AppCard variant="expense" style={styles.flex}>
              <AppText variant="caption" color="textSecondary">
                {t('calendar.expense')}
              </AppText>
              <AppText variant="bodyMedium" color="expenseText" numberOfLines={1} constrainScale>
                {format.money(selectedExpense)}
              </AppText>
            </AppCard>
          </View>
          {dayStatus === 'loading' && dayTransactions.length === 0 ? (
            <AppLoading />
          ) : dayStatus === 'error' ? (
            <AppEmptyState
              icon={TriangleAlert}
              tone="error"
              title={t('calendar.error')}
              action={{ label: t('error.retry'), onPress: reload }}
            />
          ) : dayTransactions.length === 0 ? (
            <AppEmptyState icon={CalendarX2} title={t('calendar.noTransactions')} />
          ) : (
            <AppCard padding="md">
              {dayTransactions.map((tx) => (
                <TransactionRow
                  key={tx.id}
                  transaction={tx}
                  today={today}
                  showDate={false}
                  onPress={() =>
                    router.push({ pathname: '/transaction/[id]', params: { id: String(tx.id) } })
                  }
                />
              ))}
            </AppCard>
          )}
        </View>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  root: { gap: t.spacing.lg },
  rootCompact: { gap: t.spacing.xs },
  flex: { flex: 1 },
  monthNav: { flexDirection: 'row', alignItems: 'center', gap: t.spacing.sm },
  monthNavCompact: {
    paddingVertical: 0,
    gap: t.spacing.xs,
  },
  navButtonCompact: {
    minWidth: 32,
    minHeight: 32,
  },
  gridCard: { gap: t.spacing.md },
  gridCardCompact: { gap: t.spacing.xs },
  selectedDaySummaryBar: {
    gap: t.spacing.xs,
    paddingTop: t.spacing.xs,
    borderTopWidth: t.layout.borderWidth,
    borderTopColor: t.colors.border,
  },
  dateTitleText: {
    fontWeight: '600',
  },
  dayPillsRow: {
    flexDirection: 'row',
    gap: t.spacing.sm,
  },
  dayPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: t.spacing.xs,
    paddingHorizontal: t.spacing.sm,
    borderRadius: t.radius.sm,
  },
  incomePill: {
    backgroundColor: t.colors.incomeSoft,
  },
  expensePill: {
    backgroundColor: t.colors.expenseSoft,
  },
  amountText: {
    fontWeight: '700',
  },
  section: { gap: t.spacing.md },
  totals: { flexDirection: 'row', gap: t.spacing.md },
}));
