import { toPaise } from './types';
import type { Couple, Expense, ISODate, Paise, SplitRule } from './types';

export type ScopeChoice = 'personal' | 'shared';
export type SplitChoice = 'equal' | 'ratio';
export type PayerChoice = 'me' | 'partner';

/** Raw text as the user typed it. Nothing here is validated yet. */
export interface ExpenseForm {
  readonly amount: string;
  readonly category: string;
  readonly notes: string;
  readonly scope: ScopeChoice;
  readonly split: SplitChoice;
  readonly payerPercent: string;
  /** Only used for shared expenses: who paid. Personal ones use the viewer. */
  readonly paidBy: PayerChoice;
  /** Only used for personal expenses: let the partner see it. */
  readonly visibleToPartner: boolean;
}

export const emptyForm: ExpenseForm = {
  amount: '',
  category: '',
  notes: '',
  scope: 'shared',
  split: 'equal',
  payerPercent: '50',
  paidBy: 'me',
  visibleToPartner: false,
};

export type FormErrors = Partial<
  Record<'amount' | 'category' | 'payerPercent', string>
>;

export type ValidationResult =
  | { readonly ok: true; readonly expense: Expense }
  | { readonly ok: false; readonly errors: FormErrors };

/** Everything validation needs from outside, so it stays a pure function. */
export interface FormContext {
  readonly couple: Couple;
  readonly id: number;
  readonly today: ISODate;
}

/**
 * Turns "2,400.50" into 240050 paise using integer maths only,
 * so there are no floating point surprises. Returns null if invalid or zero.
 */
export function parseRupees(input: string): Paise | null {
  const cleaned = input.replace(/[₹,\s]/g, '');
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(cleaned);
  if (!match) {
    return null;
  }
  const rupees = Number(match[1]);
  const paise = Number((match[2] ?? '').padEnd(2, '0'));
  const total = rupees * 100 + paise;
  if (!Number.isSafeInteger(total) || total === 0) {
    return null;
  }
  return toPaise(total);
}

function parsePercent(input: string): number | null {
  const trimmed = input.trim();
  if (!/^\d+(\.\d+)?$/.test(trimmed)) {
    return null;
  }
  const value = Number(trimmed);
  return value <= 100 ? value : null;
}

export function toISODate(date: Date): ISODate {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}` as ISODate;
}

export function validateExpenseForm(
  form: ExpenseForm,
  ctx: FormContext,
): ValidationResult {
  const errors: FormErrors = {};

  const amount = parseRupees(form.amount);
  if (amount === null) {
    errors.amount = 'Enter an amount like 2400 or 2400.50';
  }

  const category = form.category.trim();
  if (category === '') {
    errors.category = 'Enter a category';
  }

  let split: SplitRule = { kind: 'equal' };
  if (form.scope === 'shared' && form.split === 'ratio') {
    const percent = parsePercent(form.payerPercent);
    if (percent === null) {
      errors.payerPercent = 'Enter a percentage from 0 to 100';
    } else {
      split = { kind: 'ratio', shareOfPayer: percent / 100 };
    }
  }

  if (amount === null || Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  const base = {
    id: ctx.id,
    amountSpent: amount,
    category,
    notes: form.notes.trim(),
    createdAt: ctx.today,
  };

  const expense: Expense =
    form.scope === 'personal'
      ? {
          ...base,
          paidBy: ctx.couple.me,
          visibleToPartner: form.visibleToPartner,
          scope: 'personal',
        }
      : {
          ...base,
          paidBy: form.paidBy === 'me' ? ctx.couple.me : ctx.couple.partner,
          visibleToPartner: true,
          scope: 'shared',
          split,
        };

  return { ok: true, expense };
}
