import { toPaise } from '../../domain/types';
import type { Expense, ISODate, PersonId, Payment } from '../../domain/types';
import { A, B, C, signedInAs } from '../../testUtils/people';
import { selectMonthSections } from '../selectors';
import { makeStore } from '../store';

let id = 1;

const shared = (
  paidBy: PersonId,
  amount: number,
  createdAt: ISODate,
): Expense => ({
  id: id++,
  paidBy,
  amountSpent: toPaise(amount),
  category: 'Rent',
  notes: '',
  createdAt,
  visibleToPartner: true,
  scope: 'shared',
  split: { kind: 'equal' },
});

const personal = (
  paidBy: PersonId,
  amount: number,
  createdAt: ISODate,
  visibleToPartner = false,
): Expense => ({
  id: id++,
  paidBy,
  amountSpent: toPaise(amount),
  category: 'Coffee',
  notes: '',
  createdAt,
  visibleToPartner,
  scope: 'personal',
});

const sections = (
  items: readonly Expense[],
  viewer: PersonId = A,
  payments: readonly Payment[] = [],
) =>
  selectMonthSections(
    makeStore({
      expenses: { items },
      payments: { items: payments },
      auth: signedInAs(viewer),
    }).getState(),
  );

describe('selectMonthSections', () => {
  it('is empty when there are no expenses', () => {
    expect(sections([])).toEqual([]);
  });

  it('groups by month, newest month first', () => {
    const result = sections([
      shared(A, 1000, '2026-11-30'),
      shared(A, 2000, '2026-12-01'),
      shared(A, 3000, '2026-10-15'),
    ]);
    expect(result.map(section => section.key)).toEqual([
      '2026-12',
      '2026-11',
      '2026-10',
    ]);
  });

  it('totals every visible expense in the month, whoever paid', () => {
    const [december] = sections([
      shared(A, 1000, '2026-12-01'),
      shared(B, 2500, '2026-12-02'),
      personal(A, 500, '2026-12-03'),
    ]);
    expect(december?.total).toBe(4000);
  });

  it('leaves the partner’s private expenses out of the total', () => {
    const [december] = sections([
      shared(A, 1000, '2026-12-01'),
      personal(B, 9999, '2026-12-02'),
    ]);
    expect(december?.total).toBe(1000);
  });

  it('counts a partner’s personal expense once they make it visible', () => {
    const [december] = sections([
      shared(A, 1000, '2026-12-01'),
      personal(B, 700, '2026-12-02', true),
    ]);
    expect(december?.total).toBe(1700);
  });

  it('puts You first, then the partner, and skips empty groups', () => {
    const [december] = sections([
      shared(B, 1000, '2026-12-01'),
      shared(A, 2000, '2026-12-02'),
    ]);
    expect(december?.groups.map(group => group.author)).toEqual([A, B]);

    const [onlyPartner] = sections([shared(B, 1000, '2026-12-01')]);
    expect(onlyPartner?.groups.map(group => group.author)).toEqual([B]);
  });

  it('orders rows newest first inside a group', () => {
    const early = shared(A, 1000, '2026-12-01');
    const late = shared(A, 1000, '2026-12-20');
    const [december] = sections([early, late]);
    const ids = december?.groups[0]?.items.map(item =>
      item.kind === 'expense' ? item.expense.id : item.payment.id,
    );
    expect(ids).toEqual([late.id, early.id]);
  });

  it('lists a settlement under its payer without adding to the total', () => {
    const payment: Payment = {
      id: 99,
      from: B,
      to: A,
      amount: toPaise(500),
      createdAt: '2026-12-05',
    };
    const [december] = sections([shared(A, 1000, '2026-12-01')], A, [payment]);
    expect(december?.total).toBe(1000);
    expect(december?.groups.find(group => group.author === B)?.items).toEqual([
      { kind: 'payment', payment },
    ]);
  });

  it("shows the partner's expenses only when they are shared or marked visible", () => {
    const hidden = personal(B, 700, '2026-12-02');
    const opened = personal(B, 800, '2026-12-03', true);
    const split = shared(B, 2000, '2026-12-04');
    const [december] = sections([hidden, opened, split]);
    const lane = december?.groups.find(group => group.author === B);
    const ids = lane?.items.map(item =>
      item.kind === 'expense' ? item.expense.id : item.payment.id,
    );
    expect(ids).toEqual([split.id, opened.id]);
  });

  it('puts a shared expense under the email of whoever paid it', () => {
    const mine = shared(A, 1000, '2026-12-01');
    const theirs = shared(B, 3000, '2026-12-02');
    const [december] = sections([mine, theirs]);
    expect(december?.groups.map(group => group.author)).toEqual([A, B]);
    expect(december?.total).toBe(4000);
  });

  it('makes one lane per email, the viewer first and the rest alphabetical', () => {
    const [december] = sections(
      [
        shared(C, 1000, '2026-12-01'),
        shared(B, 1000, '2026-12-02'),
        shared(A, 1000, '2026-12-03'),
      ],
      A,
    );
    // c@splitsy.test sorts before partner@pending.invalid
    expect(december?.groups.map(group => group.author)).toEqual([A, C, B]);
  });

  it('keeps the lanes separate in each month', () => {
    const result = sections([
      shared(A, 1000, '2026-11-10'),
      shared(B, 1000, '2026-12-10'),
    ]);
    expect(result.map(m => m.groups.map(g => g.author))).toEqual([[B], [A]]);
  });
});
