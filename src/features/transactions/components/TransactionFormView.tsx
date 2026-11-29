import { router } from 'expo-router';
import { Trash2 } from 'lucide-react-native';
import { Controller } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { KeyboardAvoidingView, useWindowDimensions, View } from 'react-native';

import {
  AppButton,
  AppHeader,
  AppIconButton,
  AppScreen,
  AppSegmentedControl,
} from '@/components/ui';
import { makeStyles } from '@/theme';
import type { TransactionType } from '@/types/money';
import { toIsoDate } from '@/utils/dates';
import { minorToInputString } from '@/utils/money';

import { useDeleteTransaction } from '../hooks/useDeleteTransaction';
import { useTransactionForm } from '../hooks/useTransactionForm';
import type { TransactionFormValues } from '../schemas';
import type { Transaction } from '../types';
import { TransactionFormFields } from './TransactionFormFields';

export type TransactionFormMode =
  { kind: 'create'; initialType: TransactionType } | { kind: 'edit'; transaction: Transaction };

/**
 * Add / Edit Transaction screen body (design-reference row 1, col 4).
 * Fits into a single screen across device sizes, allowing scrolling on very small screens.
 * No category is pre-selected on create: the user must choose one deliberately.
 */
export function TransactionFormView({ mode }: { mode: TransactionFormMode }) {
  const styles = useStyles();
  const { t } = useTranslation('transactions');
  const confirmDelete = useDeleteTransaction();
  const { height } = useWindowDimensions();

  // Screen height thresholds:
  // Compact on any device <= 850pt to ensure entire form fits without scrolling
  // Very small on devices <= 680pt (e.g. iPhone SE)
  const isCompact = height < 850;
  const isVerySmall = height < 680;

  const defaults: TransactionFormValues =
    mode.kind === 'edit'
      ? {
          type: mode.transaction.type,
          amount: minorToInputString(mode.transaction.amountMinor, mode.transaction.currency),
          categoryId: mode.transaction.categoryId,
          occurredOn: mode.transaction.occurredOn,
          note: mode.transaction.note ?? '',
          paymentMethod: mode.transaction.paymentMethod,
        }
      : {
          type: mode.initialType,
          amount: '',
          categoryId: null,
          occurredOn: toIsoDate(new Date()),
          note: '',
          paymentMethod: null,
        };

  const {
    form,
    categories,
    categoriesLoading,
    categoriesError,
    retryCategories,
    addCategory,
    changeType,
    submit,
    scrollRef,
    isSubmitting,
  } = useTransactionForm(defaults, mode.kind === 'edit' ? mode.transaction.id : undefined);
  const { control, formState } = form;

  const title = mode.kind === 'edit' ? t('edit.title') : t('add.title');
  const onDelete =
    mode.kind === 'edit' ? () => confirmDelete(mode.transaction, () => router.back()) : undefined;

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      // 'padding' on Android too: with edge-to-edge the window no longer resizes for the
      // keyboard, so the note field ended up under it.
      behavior="padding">
      <AppScreen
        scrollRef={scrollRef}
        bounces={isVerySmall}
        edges={['top', 'left', 'right', 'bottom']}
        contentStyle={[
          styles.screenContent,
          isCompact && styles.screenContentCompact,
        ]}
        header={
          <AppHeader
            title={title}
            back
            right={
              onDelete ? (
                <AppIconButton
                  icon={Trash2}
                  color="expense"
                  onPress={onDelete}
                  accessibilityLabel={t('delete.label')}
                />
              ) : undefined
            }
          />
        }>
        <View style={[styles.mainSection, isCompact && styles.mainSectionCompact]}>
          <Controller
            control={control}
            name="type"
            render={({ field }) => (
              <AppSegmentedControl
                accessibilityLabel={t('type.label')}
                value={field.value}
                onChange={changeType}
                options={[
                  { value: 'expense', label: t('type.expense') },
                  { value: 'income', label: t('type.income') },
                ]}
              />
            )}
          />

          <TransactionFormFields
            control={control}
            categories={categories}
            categoriesLoading={categoriesLoading}
            categoriesError={categoriesError}
            onRetryCategories={retryCategories}
            onAddCategory={addCategory}
            compact={isCompact}
          />
        </View>

        <View style={styles.actionsRow}>
          <View style={styles.cancelAction}>
            <AppButton
              label={t('actions.cancel')}
              variant="ghost"
              onPress={() => router.back()}
              disabled={isSubmitting}
              fullWidth
            />
          </View>
          <View style={styles.saveAction}>
            <AppButton
              label={t('actions.save')}
              onPress={() => void submit()}
              loading={isSubmitting || formState.isSubmitting}
              fullWidth
            />
          </View>
        </View>
      </AppScreen>
    </KeyboardAvoidingView>
  );
}

const useStyles = makeStyles((t) => ({
  flex: { flex: 1 },
  screenContent: {
    flexGrow: 1,
    justifyContent: 'space-between',
    paddingBottom: t.spacing.md,
    gap: t.spacing.md,
  },
  screenContentCompact: {
    paddingBottom: t.spacing.xs,
    gap: t.spacing.xs,
  },
  mainSection: {
    gap: t.spacing.md,
  },
  mainSectionCompact: {
    gap: t.spacing.xs,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: t.spacing.sm,
    paddingTop: t.spacing.xs,
  },
  cancelAction: {
    flex: 1,
  },
  saveAction: {
    flex: 1.5,
  },
}));
