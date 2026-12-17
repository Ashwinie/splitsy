import { settle, toPaise } from '../types';
import type { PersonId, Payment, SharedExpense } from '../types';
import { A, B, couple } from '../../testUtils/people';

const rent = (paidBy: PersonId, amount: number): SharedExpense => ({
  id: 1,
  paidBy,
  amountSpent: toPaise(amount),
  category: 'Rent',
  notes: '',
  createdAt: '2026-12-07',
  visibleToPartner: true,
  scope: 'shared',
  split: { kind: 'equal' },
});

const payment = (from: PersonId, to: PersonId, amount: number): Payment => ({
  id: 2,
  from,
  to,
  amount: toPaise(amount),
  createdAt: '2026-12-07',
});

describe('settle with payments', () => {
  it('is unchanged when there are no payments', () => {
    expect(settle(couple, [rent(A, 240000)], [])).toEqual(
      settle(couple, [rent(A, 240000)]),
    );
  });

  it('clears the balance when the debtor pays it in full', () => {
    expect(settle(couple, [rent(A, 240000)], [payment(B, A, 120000)])).toEqual({
      kind: 'settled',
    });
  });

  it('leaves the remainder after a partial payment', () => {
    expect(settle(couple, [rent(A, 240000)], [payment(B, A, 50000)])).toEqual({
      kind: 'owes',
      from: B,
      to: A,
      amount: 70000,
    });
  });

  it('flips direction if the debtor overpays', () => {
    expect(settle(couple, [rent(A, 240000)], [payment(B, A, 150000)])).toEqual({
      kind: 'owes',
      from: A,
      to: B,
      amount: 30000,
    });
  });

  it('works when B is the creditor', () => {
    expect(settle(couple, [rent(B, 240000)], [payment(A, B, 120000)])).toEqual({
      kind: 'settled',
    });
    expect(settle(couple, [rent(B, 240000)], [payment(A, B, 20000)])).toEqual({
      kind: 'owes',
      from: A,
      to: B,
      amount: 100000,
    });
  });

  it('adds up several payments', () => {
    expect(
      settle(
        couple,
        [rent(A, 240000)],
        [payment(B, A, 40000), payment(B, A, 80000)],
      ),
    ).toEqual({ kind: 'settled' });
  });

  it('lets later expenses create a fresh balance after settling', () => {
    expect(
      settle(
        couple,
        [rent(A, 240000), rent(A, 100000)],
        [payment(B, A, 120000)],
      ),
    ).toEqual({ kind: 'owes', from: B, to: A, amount: 50000 });
  });
});
