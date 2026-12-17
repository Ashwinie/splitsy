import { toPaise } from '../../domain/types';
import type { Expense, PersonId, Payment } from '../../domain/types';
import { A, B, C, signedInAs } from '../../testUtils/people';
import { expenseAdded } from '../expensesSlice';
import { paymentRecorded } from '../paymentsSlice';
import {
  selectNextId,
  selectSettlement,
  selectVisibleFeed,
  feedItemId,
} from '../selectors';
import { makeStore } from '../store';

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

const coffee = (id: number, paidBy: PersonId): Expense => ({
  id,
  paidBy,
  amountSpent: toPaise(15000),
  category: 'Coffee',
  notes: '',
  createdAt: '2026-12-07',
  visibleToPartner: false,
  scope: 'personal',
});

const payment = (id: number): Payment => ({
  id,
  from: B,
  to: A,
  amount: toPaise(120000),
  createdAt: '2026-12-07',
});

describe('payments in the store', () => {
  it('records payments in order', () => {
    const store = makeStore({ auth: signedInAs(A) });
    store.dispatch(paymentRecorded(payment(1)));
    store.dispatch(paymentRecorded(payment(2)));
    expect(store.getState().payments.items.map(p => p.id)).toEqual([1, 2]);
  });

  it('clears the balance once the debtor has paid', () => {
    const store = makeStore({ auth: signedInAs(A) });
    store.dispatch(expenseAdded(rent(1, A)));
    expect(selectSettlement(store.getState()).kind).toBe('owes');
    store.dispatch(paymentRecorded(payment(2)));
    expect(selectSettlement(store.getState())).toEqual({ kind: 'settled' });
  });

  it('counts payments when handing out the next id', () => {
    const store = makeStore({ auth: signedInAs(A) });
    store.dispatch(expenseAdded(rent(1, A)));
    store.dispatch(paymentRecorded(payment(5)));
    expect(selectNextId(store.getState())).toBe(6);
  });
});

describe('selectVisibleFeed', () => {
  const build = () => {
    const store = makeStore({ auth: signedInAs(A) });
    store.dispatch(expenseAdded(rent(1, A)));
    store.dispatch(expenseAdded(coffee(2, A)));
    store.dispatch(expenseAdded(coffee(3, B)));
    store.dispatch(paymentRecorded(payment(4)));
    return store;
  };

  it('mixes expenses and payments, newest first', () => {
    const feed = selectVisibleFeed(build().getState());
    expect(feed.map(feedItemId)).toEqual([4, 2, 1]);
    expect(feed[0].kind).toBe('payment');
  });

  it('keeps personal expenses private but shows shared ones and payments', () => {
    const store = makeStore({ auth: signedInAs(C) });
    [rent(1, A), coffee(2, A), coffee(3, B)].forEach(e =>
      store.dispatch(expenseAdded(e)),
    );
    store.dispatch(paymentRecorded(payment(4)));
    const feed = selectVisibleFeed(store.getState());
    expect(feed.map(feedItemId)).toEqual([4, 1]);
  });
});
