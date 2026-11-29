import { useLocalSearchParams } from 'expo-router';

import { TransactionFormView } from '@/features/transactions/components/TransactionFormView';
import { useSettingsStore } from '@/store/settingsStore';

export default function NewTransactionScreen() {
  const { type } = useLocalSearchParams<{ type?: string }>();
  const defaultType = useSettingsStore((s) => s.defaultTransactionType);
  const initialType = type === 'income' || type === 'expense' ? type : defaultType;
  return <TransactionFormView mode={{ kind: 'create', initialType }} />;
}
