import { PiggyBank, Plus, TriangleAlert } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useWindowDimensions, View } from 'react-native';

import {
  AppButton,
  AppCard,
  AppEmptyState,
  AppHeader,
  AppLoading,
  AppScreen,
  AppText,
} from '@/components/ui';
import { SectionHeader } from '@/components/layout/SectionHeader';
import { useCategories } from '@/features/categories/hooks/useCategories';
import { MonthSelector } from '@/features/dashboard/components/MonthSelector';
import { makeStyles } from '@/theme';

import type { BudgetEditorTarget } from '../hooks/useBudgetEditor';
import { useBudgetOverview } from '../hooks/useBudgetOverview';
import { useDeleteBudget } from '../hooks/useDeleteBudget';
import { BudgetAlertsCard } from './BudgetAlertsCard';
import { BudgetEditorSheet } from './BudgetEditorSheet';
import { CategoryBudgetRow, UnbudgetedRow } from './CategoryBudgetRow';
import { OverallBudgetCard } from './OverallBudgetCard';

/**
 * Budget screen: overall and category budgets vs actual expense spending for one month.
 * Any month can be selected, so past months show their preserved budgets (history).
 */
export function BudgetView({ initialMonth }: { initialMonth: Date }) {
  const styles = useStyles();
  const { t } = useTranslation('budgets');
  const { width, height } = useWindowDimensions();
  const isCompact = height < 680;
  const isNarrow = width < 360;
  const cardPadding = isNarrow ? 'sm' : 'md';

  const [month, setMonth] = useState(initialMonth);
  const [editor, setEditor] = useState<BudgetEditorTarget | null>(null);
  const { overview, status, reload } = useBudgetOverview(month);
  const {
    categories: expenseCategories,
    error: categoriesError,
    retry: retryCategories,
  } = useCategories('expense');
  const confirmDelete = useDeleteBudget();
  const today = new Date();

  const budgetedIds = new Set(overview?.categories.map((c) => c.category.id) ?? []);
  const availableCategories = expenseCategories.filter((c) => !budgetedIds.has(c.id));
  const addCategoryBudget = (categoryId: number | null = null) =>
    setEditor({ mode: 'create', budgetType: 'category', categoryId });
  const addOverallBudget = () => setEditor({ mode: 'create', budgetType: 'overall' });

  let leadContent;
  let restContent = null;
  // Without categories the editor would offer no choices, so both loads must succeed.
  if (status === 'error' || categoriesError) {
    const retry = () => {
      if (status === 'error') reload();
      if (categoriesError) retryCategories();
    };
    leadContent = (
      <AppEmptyState
        icon={TriangleAlert}
        tone="error"
        title={t('errors.loadTitle')}
        action={{ label: t('errors.retry'), onPress: retry }}
        compact
      />
    );
  } else if (overview === null) {
    leadContent = <AppLoading />;
  } else {
    const { overallBudget } = overview;
    const hasBudgets = overallBudget !== null || overview.categories.length > 0;
    const overallCard = (
      <OverallBudgetCard
        overview={overview}
        onCreate={addOverallBudget}
        onEdit={() =>
          overallBudget && setEditor({ mode: 'edit', budget: overallBudget, category: null })
        }
        onDelete={() => overallBudget && confirmDelete(overallBudget, null, month)}
      />
    );

    leadContent = hasBudgets ? (
      overallCard
    ) : (
      <AppEmptyState
        icon={PiggyBank}
        title={t('empty.title')}
        message={t('empty.message')}
        compact
      />
    );

    restContent = (
      <>
        {hasBudgets ? null : overallCard}
        <BudgetAlertsCard alerts={overview.alerts} />

        <View style={[styles.section, isCompact && styles.sectionCompact]}>
          <SectionHeader title={t('categories.title')} />
          {overview.categories.length === 0 ? (
            <AppText variant="bodySmall" color="textSecondary">
              {t('categories.empty')}
            </AppText>
          ) : (
            <AppCard padding={cardPadding}>
              {overview.categories.map((item) => (
                <CategoryBudgetRow
                  key={item.budget.id}
                  item={item}
                  onPress={() =>
                    setEditor({ mode: 'edit', budget: item.budget, category: item.category })
                  }
                />
              ))}
            </AppCard>
          )}
          <AppButton
            label={t('categories.add')}
            icon={Plus}
            variant="secondary"
            size={isCompact ? 'sm' : 'md'}
            onPress={() => addCategoryBudget()}
            disabled={availableCategories.length === 0}
            fullWidth
          />
        </View>

        {overview.unbudgeted.length > 0 ? (
          <View style={[styles.section, isCompact && styles.sectionCompact]}>
            <SectionHeader title={t('unbudgeted.title')} />
            <AppCard padding={cardPadding}>
              {overview.unbudgeted.map((item) => (
                <UnbudgetedRow
                  key={item.category.id}
                  item={item}
                  onPress={() => addCategoryBudget(item.category.id)}
                />
              ))}
            </AppCard>
          </View>
        ) : null}
      </>
    );
  }

  return (
    <>
      <AppScreen
        header={<AppHeader title={t('title')} back />}
        edges={['top', 'left', 'right', 'bottom']}
        contentStyle={[
          styles.screenContent,
          isCompact && styles.screenContentCompact,
          isNarrow && styles.screenContentNarrow,
        ]}>
        <View style={styles.topGroup}>
          <MonthSelector month={month} onChange={setMonth} today={today} />
          {leadContent}
        </View>
        {restContent}
      </AppScreen>
      <BudgetEditorSheet
        target={editor}
        month={month}
        availableCategories={availableCategories}
        onClose={() => setEditor(null)}
        onDelete={(target) =>
          confirmDelete(target.budget, target.category, month, () => setEditor(null))
        }
      />
    </>
  );
}

const useStyles = makeStyles((t) => ({
  screenContent: {
    gap: t.spacing.lg,
    paddingBottom: t.spacing.xxl,
  },
  screenContentCompact: {
    gap: t.spacing.md,
    paddingBottom: t.spacing.xl,
  },
  screenContentNarrow: {
    paddingHorizontal: t.spacing.lg,
  },
  topGroup: { gap: t.spacing.sm },
  section: { gap: t.spacing.md },
  sectionCompact: { gap: t.spacing.sm },
}));
