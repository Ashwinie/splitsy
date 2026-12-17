import { toPaise } from '../../domain/types';
import { PENDING_PARTNER } from '../../domain/types';
import type { Expense, PersonId, SplitRule } from '../../domain/types';
import { A, B, C, signedInAs } from '../../testUtils/people';
import { expenseAdded } from '../expensesSlice';
import {
  selectCouple,
  selectNextId,
  selectSettlement,
  selectVisibleExpenses,
} from '../selectors';
import { makeStore } from '../store';

let nextId = 1;

const shared = (
  paidBy: PersonId,
  amount: number,
  split: SplitRule = { kind: 'equal' },
): Expense => ({
  id: nextId++,
  paidBy,
  amountSpent: toPaise(amount),
  category: 'Groceries',
  notes: '',
  createdAt: '2026-12-07',
  visibleToPartner: true,
  scope: 'shared',
  split,
});

const personal = (paidBy: PersonId, amount: number): Expense => ({
  id: nextId++,
  paidBy,
  amountSpent: toPaise(amount),
  category: 'Coffee',
  notes: '',
  createdAt: '2026-12-07',
  visibleToPartner: false,
  scope: 'personal',
});

describe('store', () => {
  it('starts empty and restoring the session', () => {
    const state = makeStore().getState();
    expect(state.expenses.items).toEqual([]);
    expect(state.auth).toEqual({ state: 'restoring' });
  });

  it('adds expenses in order', () => {
    const store = makeStore();
    const first = shared(A, 1000);
    const second = personal(B, 500);
    store.dispatch(expenseAdded(first));
    store.dispatch(expenseAdded(second));
    expect(store.getState().expenses.items).toEqual([first, second]);
  });

  it('has no couple until someone is signed in', () => {
    expect(selectCouple(makeStore().getState())).toBeNull();
  });

  it('takes the viewer from the signed-in account', () => {
    const store = makeStore({ auth: signedInAs(A) });
    expect(selectCouple(store.getState())).toEqual({
      me: A,
      partner: PENDING_PARTNER,
      names: new Map([[A, 'Tester']]),
    });
  });
});

describe('selectors', () => {
  const aCoffee = personal(A, 15000);
  const bBook = personal(B, 40000);
  const rent = shared(A, 240000);

  const build = (viewer: PersonId = A) => {
    const store = makeStore({ auth: signedInAs(viewer) });
    [aCoffee, bBook, rent].forEach(e => store.dispatch(expenseAdded(e)));
    return store;
  };

  it('shows each viewer only their own personal expenses, newest first', () => {
    expect(selectVisibleExpenses(build(A).getState())).toEqual([rent, aCoffee]);
    expect(selectVisibleExpenses(build(C).getState())).toEqual([rent]);
  });

  it('shows nothing and reports settled while signed out', () => {
    const store = makeStore();
    [aCoffee, rent].forEach(e => store.dispatch(expenseAdded(e)));
    expect(selectVisibleExpenses(store.getState())).toEqual([]);
    expect(selectSettlement(store.getState())).toEqual({ kind: 'settled' });
  });

  it('settles using shared expenses only', () => {
    expect(selectSettlement(build().getState())).toEqual({
      kind: 'owes',
      from: B,
      to: A,
      amount: 120000,
    });
  });

  it('reports settled when there are no shared expenses', () => {
    const store = makeStore({ auth: signedInAs(A) });
    store.dispatch(expenseAdded(personal(A, 100)));
    expect(selectSettlement(store.getState())).toEqual({ kind: 'settled' });
  });

  it('hands out the next id after the highest existing one', () => {
    expect(selectNextId(makeStore().getState())).toBe(1);
    const store = makeStore();
    store.dispatch(expenseAdded({ ...aCoffee, id: 41 }));
    expect(selectNextId(store.getState())).toBe(42);
  });

  it('returns the same array while the state is unchanged', () => {
    const state = build().getState();
    expect(selectVisibleExpenses(state)).toBe(selectVisibleExpenses(state));
  });
});
