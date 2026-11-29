import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { AppCard, AppHeader, AppScreen, AppText } from '@/components/ui';
import { makeStyles } from '@/theme';

import { useCurrencySettings } from '../hooks/useCurrencySettings';
import { RadioOptionRow } from './RadioOptionRow';

export function CurrencySelectView() {
  const styles = useStyles();
  const { t } = useTranslation('settings');
  const { current, options, pending, selectCurrency } = useCurrencySettings();

  return (
    <AppScreen
      header={<AppHeader title={t('currency.title')} back />}
      edges={['top', 'left', 'right', 'bottom']}>
      <AppCard padding="lg" style={styles.card}>
        <View accessibilityRole="radiogroup">
          {options.map((item, i) => (
            <RadioOptionRow
              key={item.code}
              label={`${item.flag}  ${t(`currency.names.${item.code}`)} (${item.symbol})`}
              description={item.code}
              descriptionScript="latin"
              selected={item.code === current}
              loading={item.code === pending}
              showDivider={i > 0}
              onPress={() => void selectCurrency(item.code)}
            />
          ))}
        </View>
      </AppCard>
      <AppText variant="bodySmall" color="textSecondary" align="center">
        {t('currency.hint')}
      </AppText>
    </AppScreen>
  );
}

const useStyles = makeStyles((theme) => ({
  card: { paddingVertical: theme.spacing.xs },
}));
