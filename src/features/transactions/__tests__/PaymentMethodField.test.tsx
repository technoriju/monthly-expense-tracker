import { fireEvent, render, screen } from '@testing-library/react-native';

import '@/i18n';
import { PAYMENT_METHODS } from '@/types/money';

import { PaymentMethodField } from '../components/PaymentMethodField';

jest.mock(
  'lucide-react-native',
  () => new Proxy({}, { get: (_target, name) => (name === '__esModule' ? false : () => null) }),
);

describe('PaymentMethodField', () => {
  it('renders a horizontal scrollview with all payment methods', async () => {
    const onChange = jest.fn();
    await render(<PaymentMethodField value={null} onChange={onChange} compact={false} />);

    const scrollContainer = screen.getByLabelText(/payment method/i);
    expect(scrollContainer.props.horizontal).toBe(true);

    for (const method of PAYMENT_METHODS) {
      expect(screen.getByRole('radio', { name: new RegExp(method.replace('_', ' '), 'i') })).toBeTruthy();
    }
  });

  it('renders horizontally when compact is true', async () => {
    const onChange = jest.fn();
    await render(<PaymentMethodField value="cash" onChange={onChange} compact />);

    const scrollContainer = screen.getByLabelText(/payment method/i);
    expect(scrollContainer.props.horizontal).toBe(true);
  });

  it('selects payment method on tap and clears on second tap', async () => {
    const onChange = jest.fn();
    const { rerender } = await render(<PaymentMethodField value={null} onChange={onChange} />);

    const cashChip = screen.getByRole('radio', { name: /cash/i });
    await fireEvent.press(cashChip);
    expect(onChange).toHaveBeenCalledWith('cash');

    await rerender(<PaymentMethodField value="cash" onChange={onChange} />);
    await fireEvent.press(cashChip);
    expect(onChange).toHaveBeenCalledWith(null);
  });
});
