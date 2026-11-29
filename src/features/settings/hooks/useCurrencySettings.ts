import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useSettingsStore } from '@/store/settingsStore';
import { useUiStore } from '@/store/uiStore';
import type { CurrencyCode } from '@/types/money';
import { SUPPORTED_CURRENCIES } from '@/utils/money';

import { settingsService } from '../services/settingsService';

export function useCurrencySettings() {
  const current = useSettingsStore((s) => s.currency);
  const [pending, setPending] = useState<CurrencyCode | null>(null);
  const { t } = useTranslation('settings');
  const showToast = useUiStore((s) => s.showToast);

  async function selectCurrency(code: CurrencyCode): Promise<void> {
    if (code === current || pending) return;
    setPending(code);
    try {
      await settingsService.setCurrency(code);
    } catch (error) {
      console.error('Changing currency failed', error);
      showToast(t('errors.saveFailed'), 'error');
    } finally {
      setPending(null);
    }
  }

  return {
    current,
    options: SUPPORTED_CURRENCIES,
    pending,
    selectCurrency,
  };
}
