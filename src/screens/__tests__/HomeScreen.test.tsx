import React from 'react';
import { render, screen, userEvent } from '@testing-library/react-native';
import { Provider } from 'react-redux';
import { toPaise } from '../../domain/types';
import type { Expense, PersonId } from '../../domain/types';
import { A, B, C, signedInAs } from '../../testUtils/people';
import { makeStore } from '../../store/store';
import { colors } from '../../theme';
import HomeScreen from '../HomeScreen';

let nextId = 1;

const sharedRent = (paidBy: PersonId): Expense => ({
  id: nextId++,
  paidBy,
  amountSpent: toPaise(240000),
  category: 'Rent',
  notes: 'December',
  createdAt: '2026-12-07',
  visibleToPartner: true,
  scope: 'shared',
  split: { kind: 'equal' },
});

const personal = (paidBy: PersonId, category: string): Expense => ({
  id: nextId++,
  paidBy,
  amountSpent: toPaise(15000),
  category,
  notes: '',
  createdAt: '2026-12-07',
  visibleToPartner: false,
  scope: 'personal',
});

/** A is the signed-in user (profile name "Tester") unless a test says otherwise. */
async function setup(items: readonly Expense[] = [], viewer: PersonId = A) {
  const onAdd = jest.fn();
  const user = userEvent.setup();
  await render(
    <Provider
      store={makeStore({ expenses: { items }, auth: signedInAs(viewer) })}
    >
      <HomeScreen onAdd={onAdd} />
    </Provider>,
  );
  return { onAdd, user };
}

describe('HomeScreen', () => {
  it('shows an empty state and a settled balance with no expenses', async () => {
    await setup();
    expect(screen.getByText('All settled up')).toBeOnTheScreen();
    expect(screen.getByText(/No expenses yet/)).toBeOnTheScreen();
  });

  it('greets the signed-in user by name, with no way to switch accounts', async () => {
    await setup();
    expect(screen.getByText('Welcome Tester')).toBeOnTheScreen();
    expect(screen.queryByText('Viewing as')).toBeNull();
  });

  it('shows only one balance tile', async () => {
    await setup([sharedRent(A)]);
    expect(screen.getAllByText(/owes you|You owe|All settled up/)).toHaveLength(
      1,
    );
  });

  it('tells the user how much their partner owes', async () => {
    await setup([sharedRent(A)]);
    expect(screen.getByText('Your partner owes you ₹1,200')).toBeOnTheScreen();
  });

  it('tells the user when they owe their partner', async () => {
    await setup([sharedRent(B)]);
    expect(screen.getByText('You owe your partner ₹1,200')).toBeOnTheScreen();
  });

  it('shows a minimal row: category, note, scope and amount', async () => {
    await setup([sharedRent(A)]);
    expect(screen.getByText('Rent')).toBeOnTheScreen();
    expect(screen.getByText('December · Shared')).toBeOnTheScreen();
    expect(screen.getAllByText('₹2,400')).toHaveLength(2); // row + month total
    expect(screen.queryByText(/You paid/)).toBeNull();
  });

  it('groups by month with one total, newest month first', async () => {
    await setup([
      { ...sharedRent(A), createdAt: '2026-11-20' },
      sharedRent(B),
      personal(A, 'Coffee'),
    ]);
    expect(screen.getByText('December 2026')).toBeOnTheScreen();
    expect(screen.getByText('November 2026')).toBeOnTheScreen();
    expect(screen.getByText('₹2,550')).toBeOnTheScreen(); // 2,400 + 150
    const months = screen.getAllByText(/2026$/).map(n => n.props.children);
    expect(months).toEqual(['December 2026', 'November 2026']);
  });

  it('splits each month into lanes named after each person', async () => {
    await setup([sharedRent(B), sharedRent(A)]);
    expect(screen.getByText('Tester')).toBeOnTheScreen();
    expect(screen.getByText('Your partner')).toBeOnTheScreen();
  });

  it('leaves out an author group with no rows', async () => {
    await setup([sharedRent(A)]);
    expect(screen.getByText('Tester')).toBeOnTheScreen();
    expect(screen.queryByText('Your partner')).toBeNull();
  });

  it('keeps the partner’s private expense out of the list and the total', async () => {
    await setup([sharedRent(A), personal(B, 'Book')]);
    expect(screen.queryByText('Book')).toBeNull();
    expect(screen.getAllByText('₹2,400')).toHaveLength(2);
  });

  it('shows the partner’s personal expense once it is visible', async () => {
    await setup([
      sharedRent(A),
      { ...personal(B, 'Book'), visibleToPartner: true },
    ]);
    expect(screen.getByText('Book')).toBeOnTheScreen();
    expect(screen.getByText('Personal · visible to partner')).toBeOnTheScreen();
    expect(screen.getByText('₹2,550')).toBeOnTheScreen();
  });

  it('shows the user only their own personal expenses', async () => {
    await setup([personal(A, 'Coffee'), personal(B, 'Book')]);
    expect(screen.getByText('Coffee')).toBeOnTheScreen();
    expect(screen.queryByText('Book')).toBeNull();
  });

  it('shows another account neither person’s private expenses', async () => {
    await setup([personal(A, 'Coffee'), personal(B, 'Book')], C);
    expect(screen.queryByText('Book')).toBeNull();
    expect(screen.queryByText('Coffee')).toBeNull();
  });

  it('calls onAdd when Add expense is pressed', async () => {
    const { onAdd, user } = await setup();
    await user.press(screen.getByRole('button', { name: 'Add expense' }));
    expect(onAdd).toHaveBeenCalledTimes(1);
  });

  it('colours the tile by who owes whom', async () => {
    await setup([sharedRent(A)]);
    expect(screen.getByText(/owes you/)).toHaveStyle({
      color: colors.positiveInk,
    });
  });

  it('colours the tile coral when the user owes', async () => {
    await setup([sharedRent(B)]);
    expect(screen.getByText(/You owe/)).toHaveStyle({
      color: colors.negativeInk,
    });
  });

  it('uses a neutral tile when nothing is owed', async () => {
    await setup();
    expect(screen.getByText('All settled up')).toHaveStyle({
      color: colors.inkMuted,
    });
  });
});
