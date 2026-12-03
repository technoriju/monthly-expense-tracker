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
import { useUiStore } from '@/store/uiStore';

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
  it('renders Cash Out on left and Cash In on right', async () => {
    await renderScreen(<DashboardView />);

    const cards = await screen.findAllByTestId(/^dashboard-(expense|income)-card$/);
    expect(cards.map((c) => c.props.testID)).toEqual([
      'dashboard-expense-card',
      'dashboard-income-card',
    ]);
  });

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

  it('removes quick actions, trend chart, and day summary; renders compact monthly calendar with selected day income & expense', async () => {
    useUiStore.getState().setSelectedMonth(new Date('2025-05-01T00:00:00Z'));
    await addTransaction('food', 120_000, '2025-05-02');
    await addTransaction('salary', 500_000, '2025-05-02');
    await renderScreen(<DashboardView />);

    // QuickActions buttons are removed
    expect(screen.queryByText('Add Transaction')).toBeNull();
    expect(screen.queryByText('Voice Entry')).toBeNull();

    // Day Summary section is removed from dashboard
    expect(screen.queryByText('Day Summary')).toBeNull();

    // Calendar day income & expense pills are rendered
    expect((await screen.findAllByText('Cash Out')).length).toBeGreaterThan(0);
    expect(screen.getAllByText('Cash In').length).toBeGreaterThan(0);

    // Clicking May 2 shows that day's income & expense
    const [day2] = screen.getAllByLabelText(/2 May 2025/i);
    expect(day2).toBeDefined();
    await fireEvent.press(day2!);
    expect(await screen.findByText('2 May 2025')).toBeTruthy();
    expect((await screen.findAllByText('₹5,000')).length).toBeGreaterThan(0);
    expect((await screen.findAllByText('₹1,200')).length).toBeGreaterThan(0);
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
