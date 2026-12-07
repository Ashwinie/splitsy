export type ISODate = `${number}-${number}-${number}`;
export type PartnerId = 'A' | 'B';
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
  readonly paidBy: PartnerId;
  readonly amountSpent: Paise;
  readonly category: string;
  readonly notes: string;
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

export const visibleTo = (viewer: PartnerId, all: readonly Expense[]) =>
  all.filter(e => e.scope === 'shared' || e.paidBy === viewer);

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

export type Settlement =
  | { kind: 'settled' }
  | { kind: 'owes'; from: PartnerId; to: PartnerId; amount: Paise };

export function settle(expenses: readonly SharedExpense[]): Settlement {
  let netAOwed = 0; // > 0: B owes A, < 0: A owes B
  for (const e of expenses) {
    const otherShare = e.amountSpent - payerShare(e);
    netAOwed += e.paidBy === 'A' ? otherShare : -otherShare;
  }
  if (netAOwed === 0) return { kind: 'settled' };
  return netAOwed > 0
    ? { kind: 'owes', from: 'B', to: 'A', amount: toPaise(netAOwed) }
    : { kind: 'owes', from: 'A', to: 'B', amount: toPaise(-netAOwed) };
}
