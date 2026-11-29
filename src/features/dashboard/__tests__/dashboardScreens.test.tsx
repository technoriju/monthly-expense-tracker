import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import type { ReactElement } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { categoryRepository } from '@/database';
import {
  createMigratedTestDatabase,
  type TestDatabase,
} from '@/database/testing/createTestDatabase';
import { DashboardView } from '@/features/dashboard/components/DashboardView';
import { SummaryCard } from '@/features/dashboard/components/SummaryCard';
import { transactionService } from '@/features/transactions/services/transactionService';
import { changeUiLanguage } from '@/i18n';
import { useSettingsStore } from '@/store/settingsStore';

let mockDb: TestDatabase;

jest.mock('@/database/client', () => ({
  getDatabase: async () => mockDb,
}));

// lucide ships ESM only; icons are irrelevant to these tests.
jest.mock(
  'lucide-react-native',
  () => new Proxy({}, { get: (_target, name) => (name === '__esModule' ? false : () => null) }),
);

jest.mock('expo-router', () => ({
  router: { back: jest.fn(), push: jest.fn(), navigate: jest.fn() },
}));

const METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};
const renderScreen = async (ui: ReactElement) =>
  await render(<SafeAreaProvider initialMetrics={METRICS}>{ui}</SafeAreaProvider>);

async function addTransaction(key: string, amountMinor: number, occurredOn: string): Promise<void> {
  const category = (await categoryRepository.listAll()).find((c) => c.key === key);
  if (!category) throw new Error(key);
  await transactionService.create({
    type: category.type,
    amountMinor,
    categoryId: category.id,
    occurredOn,
    note: null,
    paymentMethod: null,
  });
}

beforeEach(async () => {
  mockDb = await createMigratedTestDatabase();
  await changeUiLanguage('en');
  useSettingsStore.getState().applySettings({ uiLanguage: 'en' });
  jest.mocked(router.push).mockClear();
});

afterEach(() => {
  mockDb.close();
});

describe('DashboardView summary cards navigation', () => {
  it('redirects to add transaction screen with type income when clicking income card', async () => {
    await addTransaction('salary', 500_000, '2025-05-01');
    await renderScreen(<DashboardView />);

    const incomeCard = await screen.findByTestId('dashboard-income-card');
    await fireEvent.press(incomeCard);

    expect(router.push).toHaveBeenCalledWith({
      pathname: '/transaction/new',
      params: { type: 'income' },
    });
  });

  it('redirects to add transaction screen with type expense when clicking expense card', async () => {
    await addTransaction('food', 120_000, '2025-05-02');
    await renderScreen(<DashboardView />);

    const expenseCard = await screen.findByTestId('dashboard-expense-card');
    await fireEvent.press(expenseCard);

    expect(router.push).toHaveBeenCalledWith({
      pathname: '/transaction/new',
      params: { type: 'expense' },
    });
  });
});

describe('SummaryCard', () => {
  it('triggers onPress callback when pressed', async () => {
    const onPress = jest.fn();
    await renderScreen(
      <SummaryCard
        type="income"
        amountMinor={50_000}
        label="Income"
        onPress={onPress}
        testID="test-summary-card"
      />,
    );

    await fireEvent.press(screen.getByTestId('test-summary-card'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('renders non-pressable card when onPress is not provided', async () => {
    await renderScreen(
      <SummaryCard
        type="expense"
        amountMinor={30_000}
        label="Expense"
        testID="static-summary-card"
      />,
    );

    expect(screen.getByTestId('static-summary-card')).toBeTruthy();
  });
});
