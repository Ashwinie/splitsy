import { createSelector } from '@reduxjs/toolkit';
import {
  PENDING_PARTNER,
  monthKey,
  settle,
  toPaise,
  visibleTo,
} from '../domain/types';
import type {
  Couple,
  Expense,
  ISODate,
  MonthKey,
  Paise,
  Payment,
  PersonId,
  SharedExpense,
  Settlement,
} from '../domain/types';
import type { RootState } from './store';

/** A type predicate: tells the compiler what `filter` kept. */
const isShared = (expense: Expense): expense is SharedExpense =>
  expense.scope === 'shared';

export const selectAuth = (state: RootState) => state.auth;

/** Who is signed in and who their partner is; null until someone is signed in. */
export const selectCouple = createSelector(
  [selectAuth],
  (auth): Couple | null =>
    auth.state === 'signedIn'
      ? {
          me: auth.email,
          partner: PENDING_PARTNER,
          names: new Map([[auth.email, auth.profileName]]),
        }
      : null,
);
const selectItems = (state: RootState) => state.expenses.items;
export const selectPayments = (state: RootState) => state.payments.items;

/** What the current viewer may see, newest first. */
export const selectVisibleExpenses = createSelector(
  [selectItems, selectCouple],
  (items, couple) => (couple ? visibleTo(couple.me, items).reverse() : []),
);

/** Balances use shared expenses and the payments made against them. */
export const selectSettlement = createSelector(
  [selectItems, selectPayments, selectCouple],
  (items, payments, couple): Settlement =>
    couple
      ? settle(couple, items.filter(isShared), payments)
      : { kind: 'settled' },
);

/** Expenses and payments share one id sequence, so ids order the timeline. */
export const selectNextId = createSelector(
  [selectItems, selectPayments],
  (items, payments) =>
    [...items, ...payments].reduce((max, entry) => Math.max(max, entry.id), 0) +
    1,
);

export type FeedItem =
  | { readonly kind: 'expense'; readonly expense: Expense }
  | { readonly kind: 'payment'; readonly payment: Payment };

export const feedItemId = (item: FeedItem): number =>
  item.kind === 'expense' ? item.expense.id : item.payment.id;

/** The home list: visible expenses plus every payment, newest first. */
export const selectVisibleFeed = createSelector(
  [selectVisibleExpenses, selectPayments],
  (expenses, payments): readonly FeedItem[] => {
    const items: FeedItem[] = [
      ...expenses.map((expense): FeedItem => ({ kind: 'expense', expense })),
      ...payments.map((payment): FeedItem => ({ kind: 'payment', payment })),
    ];
    return items.sort((a, b) => feedItemId(b) - feedItemId(a));
  },
);

/** Whoever clocked the entry: the payer of an expense or of a settlement. */
const feedItemAuthor = (item: FeedItem): PersonId =>
  item.kind === 'expense' ? item.expense.paidBy : item.payment.from;

const feedItemDate = (item: FeedItem): ISODate =>
  item.kind === 'expense' ? item.expense.createdAt : item.payment.createdAt;

export interface AuthorGroup {
  readonly author: PersonId;
  readonly items: readonly FeedItem[];
}

export interface MonthSection {
  readonly key: MonthKey;
  /** Every visible expense in the month, whoever paid. Settlements are not spending. */
  readonly total: Paise;
  readonly groups: readonly AuthorGroup[];
}

/** Newest first by date, then by id. */
const newestFirst = (a: FeedItem, b: FeedItem): number =>
  feedItemDate(a) === feedItemDate(b)
    ? feedItemId(b) - feedItemId(a)
    : feedItemDate(a) < feedItemDate(b)
    ? 1
    : -1;

/** The home list: months newest first, each split into You and your partner. */
export const selectMonthSections = createSelector(
  [selectVisibleFeed, selectCouple],
  (feed, couple): readonly MonthSection[] => {
    if (!couple) {
      return [];
    }
    const byMonth = new Map<MonthKey, FeedItem[]>();
    for (const item of feed) {
      const key = monthKey(feedItemDate(item));
      byMonth.set(key, [...(byMonth.get(key) ?? []), item]);
    }

    return [...byMonth.entries()]
      .sort(([a], [b]) => (a < b ? 1 : a > b ? -1 : 0))
      .map(([key, items]): MonthSection => {
        const total = items.reduce(
          (sum, item) =>
            item.kind === 'expense' ? sum + item.expense.amountSpent : sum,
          0,
        );
        // One lane per email that has something this month: the viewer's first,
        // then everyone else alphabetically.
        const authors = [...new Set(items.map(feedItemAuthor))].sort(
          (a, b) =>
            Number(b === couple.me) - Number(a === couple.me) ||
            (a < b ? -1 : a > b ? 1 : 0),
        );
        const groups = authors.map(
          (author): AuthorGroup => ({
            author,
            items: items
              .filter(item => feedItemAuthor(item) === author)
              .sort(newestFirst),
          }),
        );
        return { key, total: toPaise(total), groups };
      });
  },
);
