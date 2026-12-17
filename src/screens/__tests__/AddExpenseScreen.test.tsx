import React from 'react';
import { render, screen, userEvent } from '@testing-library/react-native';
import AddExpenseScreen from '../AddExpenseScreen';
import type { Expense } from '../../domain/types';
import { A, B, couple } from '../../testUtils/people';

async function setup() {
  const onSubmit = jest.fn<void, [Expense]>();
  const user = userEvent.setup();
  await render(
    <AddExpenseScreen
      couple={couple}
      nextId={7}
      today="2026-12-07"
      onSubmit={onSubmit}
    />,
  );
  return { onSubmit, user };
}

const press = (name: string) => screen.getByRole('button', { name });

describe('AddExpenseScreen', () => {
  it('shows errors and does not submit an empty form', async () => {
    const { onSubmit, user } = await setup();
    await user.press(press('Save expense'));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(
      screen.getByText('Enter an amount like 2400 or 2400.50'),
    ).toBeOnTheScreen();
    expect(screen.getByText('Enter a category')).toBeOnTheScreen();
  });

  it('saves a shared, equally split expense', async () => {
    const { onSubmit, user } = await setup();
    await user.type(screen.getByLabelText('Amount'), '2,400');
    await user.type(screen.getByLabelText('Category'), 'Dinner');
    await user.press(press('Save expense'));
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit.mock.calls[0][0]).toMatchObject({
      id: 7,
      paidBy: A,
      amountSpent: 240000,
      category: 'Dinner',
      createdAt: '2026-12-07',
      scope: 'shared',
      split: { kind: 'equal' },
    });
  });

  it('saves a personal expense and hides the split options', async () => {
    const { onSubmit, user } = await setup();
    await user.press(press('Personal'));
    expect(screen.queryByRole('button', { name: 'Split equally' })).toBeNull();
    expect(
      screen.getByText('Only you can see this expense.'),
    ).toBeOnTheScreen();

    await user.type(screen.getByLabelText('Amount'), '150');
    await user.type(screen.getByLabelText('Category'), 'Coffee');
    await user.press(press('Save expense'));
    const saved = onSubmit.mock.calls[0][0];
    expect(saved.scope).toBe('personal');
    expect(saved).not.toHaveProperty('split');
  });

  it('lets the partner see a personal expense once the switch is on', async () => {
    const { onSubmit, user } = await setup();
    await user.press(press('Personal'));
    await user.press(
      screen.getByRole('switch', { name: 'Visible to your partner' }),
    );
    expect(
      screen.getByText('Your partner can see this expense.'),
    ).toBeOnTheScreen();

    await user.type(screen.getByLabelText('Amount'), '150');
    await user.type(screen.getByLabelText('Category'), 'Gift');
    await user.press(press('Save expense'));
    expect(onSubmit.mock.calls[0][0]).toMatchObject({
      scope: 'personal',
      paidBy: A,
      visibleToPartner: true,
    });
  });

  it('records who paid a shared expense', async () => {
    const { onSubmit, user } = await setup();
    await user.press(press('Your partner'));
    await user.type(screen.getByLabelText('Amount'), '900');
    await user.type(screen.getByLabelText('Category'), 'Groceries');
    await user.press(press('Save expense'));
    expect(onSubmit.mock.calls[0][0]).toMatchObject({
      scope: 'shared',
      paidBy: B,
      visibleToPartner: true,
    });
  });

  it('saves a custom split using the entered percentage', async () => {
    const { onSubmit, user } = await setup();
    await user.press(press('Custom split'));
    const share = screen.getByLabelText('Your share (%)');
    await user.clear(share);
    await user.type(share, '60');
    await user.type(screen.getByLabelText('Amount'), '1000');
    await user.type(screen.getByLabelText('Category'), 'Rent');
    await user.press(press('Save expense'));
    expect(onSubmit.mock.calls[0][0]).toMatchObject({
      split: { kind: 'ratio', shareOfPayer: 0.6 },
    });
  });

  it('clears the form after a successful save', async () => {
    const { user } = await setup();
    await user.type(screen.getByLabelText('Amount'), '500');
    await user.type(screen.getByLabelText('Category'), 'Snacks');
    await user.press(press('Save expense'));
    expect(screen.getByLabelText('Amount')).toHaveDisplayValue('');
    expect(screen.getByLabelText('Category')).toHaveDisplayValue('');
  });
});
