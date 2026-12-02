import { Image } from 'expo-image';
import { Coins, Globe } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { AppButton, AppCard, AppChip, AppIcon, AppScreen, AppText } from '@/components/ui';
import { AppLockSetupStep } from '@/features/security/components/AppLockSetupStep';
import { useAppLockCapabilities } from '@/features/security/hooks/useAppLockCapabilities';
import { useCurrencySettings } from '@/features/settings/hooks/useCurrencySettings';
import { useLanguageSettings } from '@/features/settings/hooks/useLanguageSettings';
import { useFormatters } from '@/hooks/useFormatters';
import { makeStyles, useTheme } from '@/theme';
import { getCurrencyInfo } from '@/utils/money';

import {
  ONBOARDING_HIGHLIGHTS,
  type HighlightTone,
  type OnboardingHighlight,
} from '../highlights';
import { useOnboarding } from '../hooks/useOnboarding';

const LOGO = require('../../../../assets/images/logo.png') as number;
const SAMPLE_MAJOR_AMOUNT = 1000;

/**
 * First-launch onboarding: single setup-and-overview screen (language, currency, app summary),
 * followed by an optional app-lock step when the device has a screen lock.
 */
export function OnboardingView() {
  const styles = useStyles();
  const { t } = useTranslation('onboarding');
  const { money } = useFormatters();
  const { finishing, finish } = useOnboarding();
  const [showLockStep, setShowLockStep] = useState(false);
  const lockCapabilities = useAppLockCapabilities();
  const {
    current: currentLanguage,
    options: languageOptions,
    selectLanguage,
  } = useLanguageSettings();
  const {
    current: currentCurrency,
    options: currencyOptions,
    selectCurrency,
  } = useCurrencySettings();

  const sampleMinor = SAMPLE_MAJOR_AMOUNT * 10 ** getCurrencyInfo(currentCurrency).minorDigits;
  const sampleFormatted = money(sampleMinor);

  function handleGetStarted() {
    if (lockCapabilities?.hasSecurity) setShowLockStep(true);
    else void finish();
  }

  if (showLockStep) {
    return <AppLockSetupStep onDone={() => void finish()} finishing={finishing} />;
  }

  return (
    <AppScreen
      edges={['top', 'left', 'right', 'bottom']}
      contentStyle={styles.content}
      footer={
        <View style={styles.footer}>
          <View style={styles.footerInner}>
            <AppButton
              label={t('getStarted')}
              onPress={handleGetStarted}
              loading={finishing}
              fullWidth
              testID="onboarding-get-started"
            />
          </View>
        </View>
      }>
      <View style={styles.hero}>
        <View style={styles.logoFrame}>
          <Image source={LOGO} style={styles.logo} contentFit="contain" accessible={false} />
        </View>
        <View style={styles.badge}>
          <AppText variant="bodySmall" color="primaryText" align="center">
            {t('hero.badge')}
          </AppText>
        </View>
        <AppText variant="heading1" align="center" accessibilityRole="header">
          {t('hero.title')}
        </AppText>
        <AppText variant="body" color="textSecondary" align="center">
          {t('hero.subtitle')}
        </AppText>
      </View>

      <AppCard padding="lg" style={styles.card}>
        <AppText variant="heading3" accessibilityRole="header">
          {t('setup.title')}
        </AppText>

        <View style={styles.preferenceBlock}>
          <View style={styles.preferenceHeader}>
            <AppIcon icon={Globe} size="sm" color="primaryText" />
            <AppText variant="bodyMedium">{t('setup.language')}</AppText>
          </View>
          <View
            style={styles.chipGroup}
            accessibilityRole="radiogroup"
            accessibilityLabel={t('setup.language')}>
            {languageOptions.map((lang) => (
              <AppChip
                key={lang.code}
                label={lang.nativeName}
                script={lang.script}
                selected={lang.code === currentLanguage.code}
                onPress={() => void selectLanguage(lang.code)}
              />
            ))}
          </View>
        </View>

        <View style={styles.divider} />

        <View style={styles.preferenceBlock}>
          <View style={styles.preferenceHeader}>
            <AppIcon icon={Coins} size="sm" color="primaryText" />
            <AppText variant="bodyMedium">{t('setup.currency')}</AppText>
          </View>
          <View
            style={styles.chipGroup}
            accessibilityRole="radiogroup"
            accessibilityLabel={t('setup.currency')}>
            {currencyOptions.map((item) => (
              <AppChip
                key={item.code}
                label={`${item.flag} ${item.symbol} ${item.code}`}
                selected={item.code === currentCurrency}
                onPress={() => void selectCurrency(item.code)}
              />
            ))}
          </View>
          <AppText variant="bodySmall" color="textSecondary" testID="onboarding-currency-preview">
            {t('setup.currencyPreview', { sample: sampleFormatted })}
          </AppText>
        </View>
      </AppCard>

      <AppCard padding="lg" style={styles.card}>
        <AppText variant="heading3" accessibilityRole="header">
          {t('overview.title')}
        </AppText>
        <View style={styles.highlightList}>
          {ONBOARDING_HIGHLIGHTS.map((item, i) => (
            <HighlightRow key={item.id} item={item} showDivider={i > 0} />
          ))}
        </View>
      </AppCard>
    </AppScreen>
  );
}

function HighlightRow({
  item,
  showDivider,
}: {
  item: OnboardingHighlight;
  showDivider: boolean;
}) {
  const styles = useStyles();
  const { colors } = useTheme();
  const { t } = useTranslation('onboarding');
  const toneColors = getToneColors(item.tone, colors);

  return (
    <View style={[styles.highlightRow, showDivider && styles.highlightDivider]}>
      <View style={[styles.highlightIcon, { backgroundColor: toneColors.bg }]}>
        <item.icon
          size={20}
          color={toneColors.fg}
          strokeWidth={2}
          accessible={false}
          importantForAccessibility="no"
        />
      </View>
      <View style={styles.highlightText}>
        <AppText variant="bodyMedium">{t(`overview.items.${item.id}.title`)}</AppText>
        <AppText variant="bodySmall" color="textSecondary">
          {t(`overview.items.${item.id}.body`)}
        </AppText>
      </View>
    </View>
  );
}

function getToneColors(tone: HighlightTone, colors: ReturnType<typeof useTheme>['colors']) {
  switch (tone) {
    case 'primary':
      return { bg: colors.primarySoft, fg: colors.primaryText };
    case 'income':
      return { bg: colors.incomeSoft, fg: colors.incomeText };
    case 'info':
      return { bg: colors.infoSoft, fg: colors.info };
    case 'accent':
      return { bg: colors.accentSoft, fg: colors.accentText };
  }
}

const useStyles = makeStyles((t) => ({
  content: {
    paddingTop: t.spacing.xl,
    paddingBottom: t.spacing.xl,
    gap: t.spacing.lg,
  },
  hero: {
    alignItems: 'center',
    gap: t.spacing.sm,
    paddingHorizontal: t.spacing.xs,
  },
  logoFrame: {
    width: 88,
    height: 88,
    borderRadius: t.radius.xxl,
    backgroundColor: t.colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: t.spacing.xs,
  },
  logo: {
    width: 64,
    height: 64,
  },
  badge: {
    backgroundColor: t.colors.primarySoft,
    borderRadius: t.radius.pill,
    paddingHorizontal: t.spacing.md,
    paddingVertical: t.spacing.xs,
  },
  card: {
    gap: t.spacing.md,
  },
  preferenceBlock: {
    gap: t.spacing.sm,
  },
  preferenceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: t.spacing.xs,
  },
  chipGroup: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: t.spacing.sm,
  },
  divider: {
    height: t.layout.hairline,
    backgroundColor: t.colors.border,
  },
  highlightList: {
    gap: t.spacing.md,
  },
  highlightRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: t.spacing.md,
  },
  highlightDivider: {
    paddingTop: t.spacing.md,
    borderTopWidth: t.layout.hairline,
    borderTopColor: t.colors.border,
  },
  highlightIcon: {
    width: 40,
    height: 40,
    borderRadius: t.radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  highlightText: {
    flex: 1,
    gap: 2,
  },
  footer: {
    borderTopWidth: t.layout.hairline,
    borderTopColor: t.colors.border,
    backgroundColor: t.colors.background,
    paddingHorizontal: t.layout.screenGutter,
    paddingTop: t.spacing.md,
    paddingBottom: t.spacing.lg,
  },
  footerInner: {
    width: '100%',
    maxWidth: t.layout.maxContentWidth,
    alignSelf: 'center',
  },
}));
