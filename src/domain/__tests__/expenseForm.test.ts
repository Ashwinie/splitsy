import {
  emptyForm,
  parseRupees,
  toISODate,
  validateExpenseForm,
} from '../expenseForm';
import type { ExpenseForm, FormContext } from '../expenseForm';
import { A, B, couple } from '../../testUtils/people';

const ctx: FormContext = { couple, id: 7, today: '2026-12-07' };
const form = (overrides: Partial<ExpenseForm>): ExpenseForm => ({
  ...emptyForm,
  amount: '2400',
  category: 'Dinner',
  ...overrides,
});

describe('parseRupees', () => {
  it.each([
    ['2400', 240000],
    ['2,400.50', 240050],
    ['₹ 1,200', 120000],
    ['0.5', 50],
    ['10.5', 1050],
    ['99.99', 9999],
  ])('parses %s as %i paise', (input, expected) => {
    expect(parseRupees(input)).toBe(expected);
  });

  it.each(['', 'abc', '12.345', '0', '0.00', '-5', '.5', '1.2.3', '100.'])(
    'rejects %p',
    input => {
      expect(parseRupees(input)).toBeNull();
    },
  );
});

describe('validateExpenseForm', () => {
  it('builds a shared equal expense by default', () => {
    expect(validateExpenseForm(form({}), ctx)).toEqual({
      ok: true,
      expense: {
        id: 7,
        paidBy: A,
        amountSpent: 240000,
        category: 'Dinner',
        notes: '',
        createdAt: '2026-12-07',
        scope: 'shared',
        split: { kind: 'equal' },
        visibleToPartner: true,
      },
    });
  });

  it('builds a personal expense with no split field', () => {
    const result = validateExpenseForm(form({ scope: 'personal' }), ctx);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.expense.scope).toBe('personal');
      expect(result.expense).not.toHaveProperty('split');
    }
  });

  it('turns a payer percentage into a ratio split', () => {
    const result = validateExpenseForm(
      form({ split: 'ratio', payerPercent: '60' }),
      ctx,
    );
    expect(result.ok && result.expense).toMatchObject({
      scope: 'shared',
      split: { kind: 'ratio', shareOfPayer: 0.6 },
    });
  });

  it('records the chosen partner as the payer of a shared expense', () => {
    const result = validateExpenseForm(form({ paidBy: 'partner' }), ctx);
    expect(result.ok && result.expense.paidBy).toBe(B);
  });

  it('records the viewer as the payer of a personal expense', () => {
    const result = validateExpenseForm(
      form({ scope: 'personal', paidBy: 'partner' }),
      ctx,
    );
    expect(result.ok && result.expense.paidBy).toBe(A);
  });

  it('keeps a personal expense private unless the partner may see it', () => {
    const hidden = validateExpenseForm(form({ scope: 'personal' }), ctx);
    const shown = validateExpenseForm(
      form({ scope: 'personal', visibleToPartner: true }),
      ctx,
    );
    expect(hidden.ok && hidden.expense.visibleToPartner).toBe(false);
    expect(shown.ok && shown.expense.visibleToPartner).toBe(true);
  });

  it('always makes a shared expense visible to the partner', () => {
    const result = validateExpenseForm(form({ visibleToPartner: false }), ctx);
    expect(result.ok && result.expense.visibleToPartner).toBe(true);
  });

  it('trims category and notes', () => {
    const result = validateExpenseForm(
      form({ category: '  Dinner  ', notes: '  with friends ' }),
      ctx,
    );
    expect(result.ok && result.expense).toMatchObject({
      category: 'Dinner',
      notes: 'with friends',
    });
  });

  it('reports every invalid field at once', () => {
    const result = validateExpenseForm(
      form({
        amount: 'abc',
        category: '   ',
        split: 'ratio',
        payerPercent: '101',
      }),
      ctx,
    );
    expect(result).toEqual({
      ok: false,
      errors: {
        amount: expect.any(String),
        category: expect.any(String),
        payerPercent: expect.any(String),
      },
    });
  });

  it('ignores the percentage when the split is equal', () => {
    expect(validateExpenseForm(form({ payerPercent: 'garbage' }), ctx).ok).toBe(
      true,
    );
  });

  it('ignores the split choice for personal expenses', () => {
    expect(
      validateExpenseForm(
        form({ scope: 'personal', split: 'ratio', payerPercent: 'garbage' }),
        ctx,
      ).ok,
    ).toBe(true);
  });

  it('accepts 0 and 100 as percentages', () => {
    expect(
      validateExpenseForm(form({ split: 'ratio', payerPercent: '0' }), ctx).ok,
    ).toBe(true);
    expect(
      validateExpenseForm(form({ split: 'ratio', payerPercent: '100' }), ctx)
        .ok,
    ).toBe(true);
  });
});

describe('toISODate', () => {
  it('formats local dates with zero padding', () => {
    expect(toISODate(new Date(2026, 0, 5))).toBe('2026-01-05');
    expect(toISODate(new Date(2026, 11, 7))).toBe('2026-12-07');
  });
});
