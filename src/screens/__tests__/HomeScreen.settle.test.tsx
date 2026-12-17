import React from 'react';
import { Alert } from 'react-native';
import type { AlertButton } from 'react-native';
import { act, render, screen, userEvent } from '@testing-library/react-native';
import { Provider } from 'react-redux';
import { toPaise } from '../../domain/types';
import type { Expense, PersonId, Payment } from '../../domain/types';
import { A, B, signedInAs } from '../../testUtils/people';
import { makeStore } from '../../store/store';
import HomeScreen from '../HomeScreen';

const rent = (id: number, paidBy: PersonId): Expense => ({
  id,
  paidBy,
  amountSpent: toPaise(240000),
  category: 'Rent',
  notes: '',
  createdAt: '2026-12-07',
  visibleToPartner: true,
  scope: 'shared',
  split: { kind: 'equal' },
});

const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});

beforeEach(() => alertSpy.mockClear());

interface SetupOptions {
  readonly payments?: readonly Payment[];
}

/** A is the signed-in user. */
async function setup(
  items: readonly Expense[],
  { payments = [] }: SetupOptions = {},
) {
  const user = userEvent.setup();
  const store = makeStore({
    expenses: { items },
    payments: { items: payments },
    auth: signedInAs(A),
  });
  await render(
    <Provider store={store}>
      <HomeScreen onAdd={jest.fn()} today="2026-12-08" />
    </Provider>,
  );
  return { user, store };
}

const dialogButton = (label: string): AlertButton => {
  const buttons: AlertButton[] = alertSpy.mock.calls[0]?.[2] ?? [];
  const button = buttons.find(b => b.text === label);
  if (!button) {
    throw new Error(`No "${label}" button in the dialog`);
  }
  return button;
};

describe('settling up', () => {
  it('shows Settle when the partner owes the user', async () => {
    await setup([rent(1, A)]);
    expect(screen.getByRole('button', { name: 'Settle' })).toBeOnTheScreen();
  });

  it('shows no Settle button when the user is the one who owes', async () => {
    await setup([rent(1, B)]);
    expect(screen.getByText('You owe your partner ₹1,200')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Settle' })).toBeNull();
  });

  it('shows no Settle button when nothing is owed', async () => {
    await setup([]);
    expect(screen.queryByRole('button', { name: 'Settle' })).toBeNull();
  });

  it('asks for confirmation before doing anything', async () => {
    const { user, store } = await setup([rent(1, A)]);
    await user.press(screen.getByRole('button', { name: 'Settle' }));

    expect(alertSpy).toHaveBeenCalledTimes(1);
    expect(alertSpy.mock.calls[0][0]).toBe('Settle up?');
    expect(alertSpy.mock.calls[0][1]).toBe(
      'Confirm that your partner paid you ₹1,200.',
    );
    expect(store.getState().payments.items).toHaveLength(0);
  });

  it('does nothing when the prompt is cancelled', async () => {
    const { user, store } = await setup([rent(1, A)]);
    await user.press(screen.getByRole('button', { name: 'Settle' }));
    await act(async () => {
      dialogButton('Cancel').onPress?.();
    });
    expect(store.getState().payments.items).toHaveLength(0);
    expect(screen.getByText('Your partner owes you ₹1,200')).toBeOnTheScreen();
  });

  it('records a settlement and clears the balance when confirmed', async () => {
    const { user, store } = await setup([rent(1, A)]);
    await user.press(screen.getByRole('button', { name: 'Settle' }));
    await act(async () => {
      dialogButton('Settle').onPress?.();
    });

    expect(store.getState().payments.items).toEqual([
      {
        id: 2,
        from: B,
        to: A,
        amount: 120000,
        createdAt: '2026-12-08',
      },
    ]);
    expect(screen.getByText('All settled up')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Settle' })).toBeNull();
  });

  it('keeps the expense and shows the settlement row', async () => {
    const { user } = await setup([rent(1, A)]);
    await user.press(screen.getByRole('button', { name: 'Settle' }));
    await act(async () => {
      dialogButton('Settle').onPress?.();
    });

    expect(screen.getByText('Rent')).toBeOnTheScreen();
    expect(screen.getByText('Settlement')).toBeOnTheScreen();
    expect(screen.getByText('Your partner paid you')).toBeOnTheScreen();
  });
});
