import { router } from 'expo-router';
import { Mic, MicOff } from 'lucide-react-native';
import { useState } from 'react';
import { Controller, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { KeyboardAvoidingView, Platform, useWindowDimensions, View } from 'react-native';

import {
  AppButton,
  AppEmptyState,
  AppHeader,
  AppScreen,
  AppSegmentedControl,
} from '@/components/ui';
import {
  TransactionFormFields,
  type TransactionFieldHints,
} from '@/features/transactions/components/TransactionFormFields';
import { useVoiceDraftStore } from '@/store/voiceDraftStore';
import { makeStyles } from '@/theme';

import { useVoiceReview } from '../hooks/useVoiceReview';
import type { VoiceExpenseDraft } from '../types';

/**
 * Review & confirm a voice expense. Reads the draft once on mount, so clearing it after a
 * successful save does not flash the empty state during navigation.
 */
export function VoiceReviewView() {
  const [draft] = useState(() => useVoiceDraftStore.getState().draft);
  return draft ? <VoiceReviewForm draft={draft} /> : <NoDraft />;
}

function NoDraft() {
  const { t } = useTranslation('voice');
  return (
    <AppScreen header={<AppHeader title={t('review.title')} back />} scroll={false}>
      <AppEmptyState
        icon={MicOff}
        title={t('review.empty.title')}
        message={t('review.empty.message')}
        action={{ label: t('review.recordAgain'), onPress: () => router.back() }}
      />
    </AppScreen>
  );
}

function VoiceReviewForm({ draft }: { draft: VoiceExpenseDraft }) {
  const styles = useStyles();
  const { t } = useTranslation('voice');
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
    recordAgain,
    discard,
  } = useVoiceReview(draft);
  const [amount, categoryId, type] = useWatch({
    control: form.control,
    name: ['amount', 'categoryId', 'type'],
  });

  const uncertain = new Set(draft.uncertainFields);
  const hints: TransactionFieldHints = {
    amount:
      amount.trim() === ''
        ? uncertain.has('amount')
          ? t('review.uncertain.amount')
          : t('review.missing.amount')
        : undefined,
    category:
      categoryId === null
        ? uncertain.has('category')
          ? t('review.uncertain.category')
          : t('review.missing.category')
        : undefined,
    date: uncertain.has('date') ? t('review.uncertain.date') : undefined,
  };
  const saving = isSubmitting || form.formState.isSubmitting;
  const { height } = useWindowDimensions();
  const isCompact = height < 850;
  const isVerySmall = height < 680;
  const title =
    type === 'income'
      ? t('review.titleIncome', { defaultValue: t('review.title') })
      : t('review.titleExpense', { defaultValue: t('review.title') });

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <AppScreen
        scrollRef={scrollRef}
        bounces={isVerySmall}
        edges={['top', 'left', 'right', 'bottom']}
        contentStyle={[styles.content, isCompact && styles.contentCompact]}
        header={<AppHeader title={title} back />}>
        <View style={[styles.mainSection, isCompact && styles.mainSectionCompact]}>
          <Controller
            control={form.control}
            name="type"
            render={({ field }) => (
              <AppSegmentedControl
                accessibilityLabel={t('typeLabel')}
                value={field.value}
                onChange={changeType}
                options={[
                  { value: 'expense', label: t('types.expense') },
                  { value: 'income', label: t('types.income') },
                ]}
              />
            )}
          />

          <TransactionFormFields
            control={form.control}
            categories={categories}
            categoriesLoading={categoriesLoading}
            categoriesError={categoriesError}
            onRetryCategories={retryCategories}
            onAddCategory={addCategory}
            hints={hints}
            compact={isCompact}
          />
        </View>

        <View style={[styles.actions, isCompact && styles.actionsCompact]}>
          <AppButton
            label={t('review.confirm')}
            onPress={() => void submit()}
            loading={saving}
            size={isCompact ? 'sm' : 'md'}
            fullWidth
            testID="voice-confirm"
          />
          <View style={styles.secondaryActions}>
            <View style={styles.actionCol}>
              <AppButton
                label={t('review.recordAgain')}
                variant="secondary"
                icon={Mic}
                onPress={recordAgain}
                disabled={saving}
                size={isCompact ? 'sm' : 'md'}
                style={styles.secondaryButton}
                fullWidth
              />
            </View>
            <View style={styles.actionCol}>
              <AppButton
                label={t('review.cancel')}
                variant="ghost"
                onPress={discard}
                disabled={saving}
                size={isCompact ? 'sm' : 'md'}
                style={styles.secondaryButton}
                fullWidth
              />
            </View>
          </View>
        </View>
      </AppScreen>
    </KeyboardAvoidingView>
  );
}

const useStyles = makeStyles((t) => ({
  flex: { flex: 1 },
  content: {
    flexGrow: 1,
    justifyContent: 'space-between',
    gap: t.spacing.md,
    paddingBottom: t.spacing.md,
  },
  contentCompact: {
    gap: t.spacing.xs,
    paddingBottom: t.spacing.xs,
  },
  mainSection: {
    gap: t.spacing.md,
  },
  mainSectionCompact: {
    gap: t.spacing.xs,
  },
  actions: {
    gap: t.spacing.sm,
    paddingTop: t.spacing.xs,
  },
  actionsCompact: {
    gap: 6,
    paddingTop: 2,
  },
  secondaryActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: t.spacing.sm,
  },
  actionCol: {
    flex: 1,
  },
  secondaryButton: {
    paddingHorizontal: t.spacing.sm,
  },
}));
