import {
  Expense,
  ISODate,
  Paise,
  PersonId,
  PersonalExpense,
  SharedExpense,
  SplitRule,
  payerShare,
  settle,
  toPaise,
  visibleTo,
  monthKey,
} from '../types';
import { A, B, couple } from '../../testUtils/people';

const DATE: ISODate = '2026-12-07';

let nextId = 1;

const shared = (
  paidBy: PersonId,
  amount: number,
  split: SplitRule = { kind: 'equal' },
): SharedExpense => ({
  id: nextId++,
  paidBy,
  amountSpent: toPaise(amount),
  category: 'groceries',
  notes: '',
  createdAt: DATE,
  visibleToPartner: true,
  scope: 'shared',
  split,
});

const personal = (paidBy: PersonId, amount: number): PersonalExpense => ({
  id: nextId++,
  paidBy,
  amountSpent: toPaise(amount),
  category: 'coffee',
  notes: '',
  createdAt: DATE,
  visibleToPartner: false,
  scope: 'personal',
});

describe('toPaise', () => {
  it('accepts whole numbers, including zero', () => {
    expect(toPaise(0)).toBe(0);
    expect(toPaise(240000)).toBe(240000);
  });

  it('rejects fractional values', () => {
    expect(() => toPaise(10.5)).toThrow('Paise must be an integer');
  });

  it('rejects NaN and Infinity', () => {
    expect(() => toPaise(NaN)).toThrow();
    expect(() => toPaise(Infinity)).toThrow();
  });
});

describe('visibleTo', () => {
  const aPersonal = personal(A, 5000);
  const bPersonal = personal(B, 7000);
  const aShared = shared(A, 10000);
  const bShared = shared(B, 20000);
  const all: readonly Expense[] = [aPersonal, bPersonal, aShared, bShared];

  it('shows a partner their own personal expenses and all shared ones', () => {
    expect(visibleTo(A, all)).toEqual([aPersonal, aShared, bShared]);
    expect(visibleTo(B, all)).toEqual([bPersonal, aShared, bShared]);
  });

  it("never exposes the other partner's personal expenses", () => {
    expect(visibleTo(B, all)).not.toContain(aPersonal);
    expect(visibleTo(A, all)).not.toContain(bPersonal);
  });

  it('shows a personal expense to the partner once it is marked visible', () => {
    const opened: PersonalExpense = { ...bPersonal, visibleToPartner: true };
    expect(visibleTo(A, [opened])).toEqual([opened]);
    expect(visibleTo(A, [bPersonal])).toEqual([]);
  });

  it('returns an empty list when there are no expenses', () => {
    expect(visibleTo(A, [])).toEqual([]);
  });

  it('does not mutate its input', () => {
    const frozen = Object.freeze([...all]);
    const result = visibleTo(A, frozen);
    expect(result).not.toBe(frozen);
    expect(frozen).toHaveLength(4);
  });
});

describe('payerShare', () => {
  it('splits an even amount in half for an equal split', () => {
    expect(payerShare(shared(A, 10000))).toBe(5000);
  });

  it('makes the payer absorb the odd paisa on an equal split', () => {
    expect(payerShare(shared(A, 10001))).toBe(5001);
  });

  it('applies a ratio to the amount', () => {
    expect(
      payerShare(shared(A, 10000, { kind: 'ratio', shareOfPayer: 0.7 })),
    ).toBe(7000);
  });

  it('handles ratio boundaries of 0 and 1', () => {
    expect(
      payerShare(shared(A, 10000, { kind: 'ratio', shareOfPayer: 0 })),
    ).toBe(0);
    expect(
      payerShare(shared(A, 10000, { kind: 'ratio', shareOfPayer: 1 })),
    ).toBe(10000);
  });

  it('rounds a fractional ratio result to a whole paisa', () => {
    expect(
      payerShare(shared(A, 10001, { kind: 'ratio', shareOfPayer: 0.25 })),
    ).toBe(2500);
  });

  it('returns the exact amount when the split is exact', () => {
    expect(
      payerShare(
        shared(B, 10000, { kind: 'exact', payerShare: toPaise(2500) }),
      ),
    ).toBe(2500);
  });
});

describe('settle', () => {
  it('reports settled when there are no expenses', () => {
    expect(settle(couple, [])).toEqual({ kind: 'settled' });
  });

  it('says B owes A half when A pays an equal-split bill', () => {
    expect(settle(couple, [shared(A, 240000)])).toEqual({
      kind: 'owes',
      from: B,
      to: A,
      amount: 120000,
    });
  });

  it('says A owes B half when B pays an equal-split bill', () => {
    expect(settle(couple, [shared(B, 240000)])).toEqual({
      kind: 'owes',
      from: A,
      to: B,
      amount: 120000,
    });
  });

  it('reports settled when both partners paid the same amount', () => {
    expect(settle(couple, [shared(A, 10000), shared(B, 10000)])).toEqual({
      kind: 'settled',
    });
  });

  it('charges the odd paisa to the payer', () => {
    expect(settle(couple, [shared(B, 10001)])).toEqual({
      kind: 'owes',
      from: A,
      to: B,
      amount: 5000,
    });
  });

  it('applies a custom ratio', () => {
    const expenses = [shared(A, 10000, { kind: 'ratio', shareOfPayer: 0.7 })];
    expect(settle(couple, expenses)).toEqual({
      kind: 'owes',
      from: B,
      to: A,
      amount: 3000,
    });
  });

  it('applies an exact payer share', () => {
    const expenses = [
      shared(B, 10000, { kind: 'exact', payerShare: toPaise(2500) }),
    ];
    expect(settle(couple, expenses)).toEqual({
      kind: 'owes',
      from: A,
      to: B,
      amount: 7500,
    });
  });

  it('reports settled when the payer covers the whole bill themselves', () => {
    const expenses = [
      shared(A, 10000, { kind: 'exact', payerShare: toPaise(10000) }),
    ];
    expect(settle(couple, expenses)).toEqual({ kind: 'settled' });
  });

  it('nets a mixed list of expenses paid by both partners', () => {
    // A pays 10000 (B owes 5000), B pays 3000 (A owes 1500),
    // B pays 2001 (payer share 1001, A owes 1000) => B owes A 2500.
    const expenses = [shared(A, 10000), shared(B, 3000), shared(B, 2001)];
    expect(settle(couple, expenses)).toEqual({
      kind: 'owes',
      from: B,
      to: A,
      amount: 2500,
    });
  });

  it('gives the same answer regardless of expense order', () => {
    const expenses = [shared(A, 10000), shared(B, 3000), shared(B, 2001)];
    expect(settle(couple, [...expenses].reverse())).toEqual(
      settle(couple, expenses),
    );
  });

  it('never names the same partner as debtor and creditor', () => {
    const result = settle(couple, [shared(A, 777), shared(B, 1234)]);
    if (result.kind === 'owes') {
      expect(result.from).not.toBe(result.to);
    }
  });

  it('does not mutate its input', () => {
    const expenses = Object.freeze([shared(A, 10000), shared(B, 4000)]);
    expect(() => settle(couple, expenses)).not.toThrow();
    expect(expenses).toHaveLength(2);
  });
});

describe('type-level guarantees (enforced by tsc)', () => {
  it('rejects plain numbers where Paise is expected', () => {
    // @ts-expect-error a plain number is not a Paise
    const bad: Paise = 500;
    expect(bad).toBe(500);
  });

  it('rejects a plain string where a PersonId is expected', () => {
    // @ts-expect-error a plain string is not an email-branded PersonId
    const bad: PersonId = 'c@splitsy.test';
    expect(bad).toBe('c@splitsy.test');
  });

  it('rejects a split rule on a personal expense', () => {
    const bad: PersonalExpense = {
      id: 1,
      paidBy: A,
      amountSpent: toPaise(100),
      category: 'coffee',
      notes: '',
      createdAt: DATE,
      visibleToPartner: false,
      scope: 'personal',
      // @ts-expect-error personal expenses cannot be split
      split: { kind: 'equal' },
    };
    expect(bad.scope).toBe('personal');
  });
});

describe('monthKey', () => {
  it('keeps the year and month of a date', () => {
    expect(monthKey('2026-12-07')).toBe('2026-12');
  });
});
