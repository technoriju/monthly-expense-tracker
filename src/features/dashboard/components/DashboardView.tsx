import { router } from 'expo-router';
import { TriangleAlert } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { AppEmptyState, AppLoading, AppScreen } from '@/components/ui';
import { AdBanner } from '@/features/ads/components/AdBanner';
import { BudgetSummaryCard } from '@/features/budgets/components/BudgetSummaryCard';
import { makeStyles } from '@/theme';

import { useDashboardData } from '../hooks/useDashboardData';
import { BalanceCard } from './BalanceCard';
import { DashboardGreeting } from './DashboardGreeting';
import { MonthSelector } from './MonthSelector';
import { QuickActions } from './QuickActions';
import { RecentTransactions } from './RecentTransactions';
import { SummaryCard } from './SummaryCard';
import { TrendChartCard } from './TrendChartCard';

export function DashboardView() {
  const styles = useStyles();
  const { t } = useTranslation('dashboard');
  const { t: tTx } = useTranslation('transactions');
  const { today, month, setMonth, summary, recentTransactions, trend, status, reload } =
    useDashboardData();

  return (
    <AppScreen footer={<AdBanner />}>
      <DashboardGreeting now={today} />
      <View style={styles.group}>
        <MonthSelector month={month} onChange={setMonth} today={today} />
        {status === 'error' ? (
          <AppEmptyState
            icon={TriangleAlert}
            tone="error"
            title={t('loadError')}
            action={{ label: tTx('history.retry'), onPress: reload }}
          />
        ) : summary === null ? (
          <AppLoading />
        ) : (
          <>
            <View style={styles.summaryRow}>
              <SummaryCard
                testID="dashboard-income-card"
                type="income"
                amountMinor={summary.incomeMinor}
                label={t('summary.income')}
                onPress={() =>
                  router.push({ pathname: '/transaction/new', params: { type: 'income' } })
                }
                accessibilityHint={t('summary.addIncomeHint')}
              />
              <SummaryCard
                testID="dashboard-expense-card"
                type="expense"
                amountMinor={summary.expenseMinor}
                label={t('summary.expense')}
                onPress={() =>
                  router.push({ pathname: '/transaction/new', params: { type: 'expense' } })
                }
                accessibilityHint={t('summary.addExpenseHint')}
              />
            </View>
            <BalanceCard amountMinor={summary.balanceMinor} />
            <BudgetSummaryCard month={month} hideWhenEmpty />
          </>
        )}
      </View>
      <QuickActions />
      {trend !== null && status !== 'error' ? <TrendChartCard trend={trend} month={month} /> : null}
      {summary !== null && status !== 'error' ? (
        <RecentTransactions transactions={recentTransactions} today={today} />
      ) : null}
    </AppScreen>
  );
}

const useStyles = makeStyles((t) => ({
  group: { gap: t.spacing.md },
  summaryRow: { flexDirection: 'row', gap: t.spacing.md },
}));
