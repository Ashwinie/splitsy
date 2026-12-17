import type { Email, ProfileName } from './auth';

export type ISODate = `${number}-${number}-${number}`;
/** A person is identified by the email they sign in with. */
export type PersonId = Email;

/** The two people sharing expenses, seen from the signed-in user's side. */
export interface Couple {
  readonly me: PersonId;
  readonly partner: PersonId;
  /** The profile name assigned to each email we know one for. */
  readonly names: ReadonlyMap<PersonId, ProfileName>;
}

/** Stands in for the partner until pairing exists. `.invalid` can never be a real address. */
export const PENDING_PARTNER = 'partner@pending.invalid' as PersonId;
export type Paise = number & { readonly __brand: 'Paise' };

export const toPaise = (n: number): Paise => {
  if (!Number.isInteger(n)) {
    throw new Error('Paise must be an integer');
  }
  return n as Paise;
};

export type SplitRule =
  | { kind: 'equal' }
  | { kind: 'ratio'; shareOfPayer: number } // 0..1
  | { kind: 'exact'; payerShare: Paise };

export interface ExpenseBase {
  readonly id: number;
  readonly paidBy: PersonId;
  readonly amountSpent: Paise;
  readonly category: string;
  readonly notes: string;
  /** Shared expenses are always visible; personal ones only when this is true. */
  readonly visibleToPartner: boolean;
  readonly createdAt: ISODate;
}

export interface PersonalExpense extends ExpenseBase {
  readonly scope: 'personal';
}

export interface SharedExpense extends ExpenseBase {
  readonly scope: 'shared';
  readonly split: SplitRule;
}

export type Expense = PersonalExpense | SharedExpense;

export const visibleTo = (viewer: PersonId, all: readonly Expense[]) =>
  all.filter(
    e => e.scope === 'shared' || e.visibleToPartner || e.paidBy === viewer,
  );

/** "2026-12", used to group expenses by month. */
export type MonthKey = `${number}-${number}`;

export function monthKey(date: ISODate): MonthKey {
  return date.slice(0, 7) as MonthKey; // ISODate is YYYY-MM-DD, so this is safe
}

export function payerShare(e: SharedExpense): Paise {
  switch (e.split.kind) {
    case 'equal':
      return Math.round(e.amountSpent / 2) as Paise;
    case 'ratio':
      return Math.round(e.amountSpent * e.split.shareOfPayer) as Paise;
    case 'exact':
      return e.split.payerShare;
    default: {
      const _never: never = e.split;
      return _never;
    } // exhaustiveness
  }
}

/** Money handed over to clear a balance. Shares one id sequence with expenses. */
export interface Payment {
  readonly id: number;
  readonly from: PersonId;
  readonly to: PersonId;
  readonly amount: Paise;
  readonly createdAt: ISODate;
}

export type Settlement =
  | { kind: 'settled' }
  | { kind: 'owes'; from: PersonId; to: PersonId; amount: Paise };

export function settle(
  couple: Couple,
  expenses: readonly SharedExpense[],
  payments: readonly Payment[] = [],
): Settlement {
  let owedToMe = 0; // > 0: the partner owes me, < 0: I owe the partner
  for (const e of expenses) {
    const otherShare = e.amountSpent - payerShare(e);
    owedToMe += e.paidBy === couple.me ? otherShare : -otherShare;
  }
  for (const p of payments) {
    // The partner paying me reduces what they owe; me paying them reduces what I owe.
    owedToMe += p.from === couple.partner ? -p.amount : p.amount;
  }
  if (owedToMe === 0) return { kind: 'settled' };
  return owedToMe > 0
    ? {
        kind: 'owes',
        from: couple.partner,
        to: couple.me,
        amount: toPaise(owedToMe),
      }
    : {
        kind: 'owes',
        from: couple.me,
        to: couple.partner,
        amount: toPaise(-owedToMe),
      };
}
