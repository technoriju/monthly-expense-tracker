import { router } from 'expo-router';
import { TriangleAlert } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Linking, useWindowDimensions, View } from 'react-native';

import {
  AppButton,
  AppCard,
  AppHeader,
  AppIcon,
  AppScreen,
  AppSegmentedControl,
  AppText,
} from '@/components/ui';
import { settingsService } from '@/features/settings/services/settingsService';
import { useAnnounce } from '@/hooks/useAnnounce';
import { getLanguage, VOICE_LANGUAGES, type VoiceLanguage } from '@/i18n/languages';
import { useSettingsStore } from '@/store/settingsStore';
import { useVoiceDraftStore } from '@/store/voiceDraftStore';
import { makeStyles } from '@/theme';
import type { TransactionType } from '@/types/money';

import type { SpeechErrorCode, VoiceSessionState } from '../engine';
import { useVoiceLanguage } from '../hooks/useVoiceLanguage';
import { useVoiceRecorder } from '../hooks/useVoiceRecorder';
import { parseVoiceExpense } from '../parser/voiceExpenseParser';
import { MicButton } from './MicButton';
import { LiveWaveform } from './Waveform';

type ErrorKey = Exclude<SpeechErrorCode, 'aborted'> | 'permissionBlocked';

function errorKey(state: VoiceSessionState): ErrorKey {
  const code = state.error?.code ?? 'unknown';
  if (code === 'permissionDenied' && state.permission === 'blocked') return 'permissionBlocked';
  return code === 'aborted' ? 'unknown' : code;
}

function formatDuration(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

/** Voice Entry screen (design-reference row 1, col 5). Never writes to the database. */
export function VoiceEntryView() {
  const styles = useStyles();
  const { height } = useWindowDimensions();
  const isVerySmall = height < 680;
  const isCompact = isVerySmall;
  const isStandard = !isVerySmall && height < 840;
  const micSize = isVerySmall ? 'small' : isStandard ? 'compact' : 'default';

  const { t } = useTranslation('voice');
  const currency = useSettingsStore((s) => s.currency);
  const setDraft = useVoiceDraftStore((s) => s.setDraft);
  const { voiceLanguage, setVoiceLanguage } = useVoiceLanguage();
  const { state, elapsedSeconds, start, stop, cancel, retry } = useVoiceRecorder(voiceLanguage);
  const voiceScript = getLanguage(voiceLanguage).script;
  const type = useSettingsStore((s) => s.defaultTransactionType);

  const { status } = state;
  const listening = status === 'listening';
  const busy = status === 'preparing' || status === 'processing';
  const active = listening || busy;

  const openManual = () => {
    cancel();
    router.push('/transaction/new');
  };

  const review = () => {
    setDraft(
      parseVoiceExpense(state.transcript, {
        language: voiceLanguage,
        currency,
        today: new Date(),
        preferredType: type,
      }),
    );
    router.push('/voice/review');
  };

  const changeType = (next: TransactionType) => {
    if (active) return; // type of a running session cannot change
    void settingsService.setDefaultTransactionType(next);
  };

  const changeLanguage = (code: VoiceLanguage) => {
    if (active) return; // the language of a running session cannot change
    cancel();
    setVoiceLanguage(code);
  };

  const onMicPress = () => {
    if (listening) stop();
    else if (status === 'idle') start();
    else retry();
  };

  const statusText =
    status === 'error' ? t(`errors.${errorKey(state)}.title`) : t(`status.${status}`);
  // iOS has no live regions. Nothing is announced while the microphone is open, so the
  // screen reader's speech is never recorded — only the outcome.
  useAnnounce(
    status === 'error'
      ? `${statusText}. ${t(`errors.${errorKey(state)}.message`)}`
      : status === 'done'
        ? state.transcript
        : null,
  );

  return (
    <AppScreen
      header={<AppHeader title={t('title')} />}
      contentStyle={[
        styles.screenContent,
        isCompact && styles.screenContentCompact,
        isVerySmall && styles.screenContentVerySmall,
      ]}>
      <AppSegmentedControl
        accessibilityLabel={t('typeLabel')}
        value={type}
        onChange={changeType}
        options={[
          { value: 'expense', label: t('types.expense') },
          { value: 'income', label: t('types.income') },
        ]}
      />

      <View
        style={[
          styles.hero,
          isCompact && styles.heroCompact,
          isVerySmall && styles.heroVerySmall,
        ]}>
        <MicButton
          size={micSize}
          listening={listening}
          disabled={busy}
          onPress={onMicPress}
          accessibilityLabel={listening ? t('mic.stop') : busy ? t('mic.busy') : t('mic.start')}
        />
        <View style={styles.texts}>
          <AppText
            variant={isVerySmall ? 'bodyMedium' : isCompact ? 'heading3' : 'heading2'}
            align="center"
            accessibilityRole="header"
            accessibilityLiveRegion="polite">
            {statusText}
          </AppText>
          {status === 'error' ? null : (
            <>
              <AppText
                variant={isCompact ? 'bodySmall' : 'body'}
                color="textSecondary"
                align="center">
                {t(`instructions.${type}.${voiceLanguage}`, {
                  defaultValue: t(`instructions.${voiceLanguage}`),
                })}
              </AppText>
              {isVerySmall && (status === 'done' || listening) ? null : (
                <AppText
                  variant="caption"
                  color="textSecondary"
                  align="center"
                  script={voiceScript}>
                  {t(`examples.${type}.${voiceLanguage}`, {
                    defaultValue: t(`examples.${voiceLanguage}`),
                  })}
                </AppText>
              )}
            </>
          )}
          {listening ? (
            <AppText
              variant="bodySmall"
              color="primaryText"
              align="center"
              constrainScale
              accessibilityLabel={t('durationLabel', { time: formatDuration(elapsedSeconds) })}>
              {formatDuration(elapsedSeconds)}
            </AppText>
          ) : null}
        </View>
      </View>

      <AppSegmentedControl
        accessibilityLabel={t('languageLabel')}
        value={voiceLanguage}
        onChange={changeLanguage}
        options={VOICE_LANGUAGES.map((code) => {
          const language = getLanguage(code);
          return { value: code, label: language.nativeName, script: language.script };
        })}
      />

      <LiveWaveform active={listening} compact={isVerySmall || isStandard} />

      {status === 'idle' &&
      (state.localeSupport === 'onDevice' || state.localeSupport === 'network') ? (
        <AppText variant="caption" color="textSecondary" align="center">
          {t(`notice.${state.localeSupport}`)}
        </AppText>
      ) : null}

      {status === 'error' ? (
        <AppCard variant="expense" style={styles.errorCard} padding={isCompact ? 'sm' : 'md'}>
          <View style={styles.errorRow}>
            <AppIcon icon={TriangleAlert} size="md" color="expense" />
            <AppText variant="bodySmall" style={styles.flex} accessibilityLiveRegion="polite">
              {t(`errors.${errorKey(state)}.message`)}
            </AppText>
          </View>
        </AppCard>
      ) : (
        <AppCard
          style={[styles.transcript, isCompact && styles.transcriptCompact]}
          padding={isCompact ? 'sm' : 'md'}>
          <AppText variant="caption" color="textSecondary">
            {t('transcript.label')}
          </AppText>
          {state.transcript ? (
            <AppText
              variant={isCompact ? 'bodySmall' : 'bodyMedium'}
              script={voiceScript}
              numberOfLines={isVerySmall ? 2 : isCompact ? 3 : 5}
              // Announce the final text once, not every partial result while speaking.
              accessibilityLiveRegion={status === 'done' ? 'polite' : 'none'}>
              {state.transcript}
            </AppText>
          ) : (
            <AppText variant="caption" color="textSecondary">
              {t('transcript.empty')}
            </AppText>
          )}
        </AppCard>
      )}

      <View style={[styles.actions, isCompact && styles.actionsCompact]}>
        {status === 'done' ? (
          <>
            <AppButton
              label={t('actions.review')}
              onPress={review}
              fullWidth
              testID="voice-review-button"
            />
            <AppButton
              label={t('actions.retry')}
              variant="secondary"
              onPress={retry}
              size={isCompact || isStandard ? 'sm' : 'md'}
              fullWidth
            />
          </>
        ) : null}
        {listening ? <AppButton label={t('actions.stop')} onPress={stop} fullWidth /> : null}
        {active ? (
          <AppButton
            label={t('actions.cancel')}
            variant="secondary"
            onPress={cancel}
            size={isCompact || isStandard ? 'sm' : 'md'}
            fullWidth
          />
        ) : null}
        {status === 'error' ? (
          <>
            <AppButton label={t('actions.retry')} onPress={retry} fullWidth />
            {state.permission === 'blocked' ? (
              <AppButton
                label={t('actions.openSettings')}
                variant="secondary"
                onPress={() => void Linking.openSettings()}
                size={isCompact || isStandard ? 'sm' : 'md'}
                fullWidth
              />
            ) : null}
          </>
        ) : null}
        {active ? null : (
          <AppButton
            label={t('actions.manual')}
            variant="ghost"
            onPress={openManual}
            size={isCompact || isStandard ? 'sm' : 'md'}
            fullWidth
          />
        )}
      </View>
    </AppScreen>
  );
}

const useStyles = makeStyles((t) => ({
  screenContent: {
    gap: t.spacing.md,
    paddingBottom: t.spacing.md,
  },
  screenContentCompact: {
    gap: t.spacing.sm,
    paddingBottom: t.spacing.sm,
  },
  screenContentVerySmall: {
    gap: t.spacing.sm,
    paddingBottom: t.spacing.xs,
  },
  hero: { alignItems: 'center', gap: t.spacing.sm, paddingTop: t.spacing.md },
  heroCompact: { gap: t.spacing.xs, paddingTop: t.spacing.sm },
  heroVerySmall: { gap: t.spacing.xs, paddingTop: t.spacing.xs },
  texts: { alignItems: 'center', gap: t.spacing.xs },
  transcript: { gap: t.spacing.xs },
  transcriptCompact: { gap: t.spacing.xs },
  errorCard: { gap: t.spacing.xs },
  errorRow: { flexDirection: 'row', alignItems: 'flex-start', gap: t.spacing.xs },
  flex: { flex: 1 },
  actions: { gap: t.spacing.sm, paddingTop: t.spacing.xs },
  actionsCompact: { gap: t.spacing.xs, paddingTop: 0 },
}));
