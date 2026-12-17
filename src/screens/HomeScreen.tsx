import React from 'react';
import {
  Alert,
  Pressable,
  SectionList,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type { TextStyle } from 'react-native';
import { toISODate } from '../domain/expenseForm';
import {
  describeAuthor,
  describePartner,
  describePayment,
  describeSettlement,
  displayName,
  formatMonth,
  formatRupees,
  settlementTone,
} from '../domain/format';
import type { SettlementTone } from '../domain/format';
import type {
  Couple,
  Expense,
  ISODate,
  MonthKey,
  Paise,
  PersonId,
  Payment,
} from '../domain/types';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { paymentRecorded } from '../store/paymentsSlice';
import {
  feedItemId,
  selectMonthSections,
  selectNextId,
  selectSettlement,
  selectCouple,
} from '../store/selectors';
import type { FeedItem } from '../store/selectors';
import { colors, radius, spacing } from '../theme';

function ExpenseRow({ expense }: { readonly expense: Expense }) {
  const detail = [
    expense.notes,
    expense.scope === 'personal'
      ? expense.visibleToPartner
        ? 'Personal · visible to partner'
        : 'Personal'
      : 'Shared',
  ]
    .filter(part => part !== '')
    .join(' · ');

  return (
    <View testID={`expense-row-${expense.id}`} style={styles.row}>
      <View style={styles.rowMain}>
        <Text style={styles.category}>{expense.category}</Text>
        {detail !== '' ? <Text style={styles.meta}>{detail}</Text> : null}
      </View>
      <Text style={styles.amount}>{formatRupees(expense.amountSpent)}</Text>
    </View>
  );
}

function PaymentRow({
  payment,
  couple,
}: {
  readonly payment: Payment;
  readonly couple: Couple;
}) {
  return (
    <View testID={`payment-row-${payment.id}`} style={styles.row}>
      <View style={styles.rowMain}>
        <Text style={styles.settlement}>Settlement</Text>
        <Text style={styles.meta}>{describePayment(payment, couple)}</Text>
      </View>
      <Text style={styles.settlement}>{formatRupees(payment.amount)}</Text>
    </View>
  );
}

type Row =
  | { readonly kind: 'author'; readonly id: string; readonly author: PersonId }
  | FeedItem;

interface MonthData {
  readonly key: MonthKey;
  readonly total: Paise;
  readonly data: Row[];
}

const rowKey = (row: Row): string =>
  row.kind === 'author' ? row.id : `${row.kind}-${feedItemId(row)}`;

interface Props {
  readonly onAdd: () => void;
  readonly onLogout?: () => void;
  readonly today?: ISODate;
}

export default function HomeScreen({ onAdd, onLogout, today }: Props) {
  const dispatch = useAppDispatch();
  const couple = useAppSelector(selectCouple);
  const months = useAppSelector(selectMonthSections);
  const settlement = useAppSelector(selectSettlement);
  const nextId = useAppSelector(selectNextId);

  if (!couple) {
    return null; // nobody is signed in; the auth gate normally prevents this
  }
  const tone = settlementTone(settlement, couple);

  const sections: MonthData[] = months.map(month => ({
    key: month.key,
    total: month.total,
    data: month.groups.flatMap((group): Row[] => [
      {
        kind: 'author',
        id: `${month.key}-${group.author}`,
        author: group.author,
      },
      ...group.items,
    ]),
  }));

  const confirmSettle = () => {
    if (settlement.kind !== 'owes') {
      return;
    }
    const { from, to, amount } = settlement;
    Alert.alert(
      'Settle up?',
      `Confirm that ${describePartner(couple, false)} paid you ${formatRupees(
        amount,
      )}.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Settle',
          onPress: () =>
            dispatch(
              paymentRecorded({
                id: nextId,
                from,
                to,
                amount,
                createdAt: today ?? toISODate(new Date()),
              }),
            ),
        },
      ],
    );
  };

  const header = (
    <View style={styles.header}>
      <Text style={styles.title}>Splitsy</Text>
      <View style={styles.headerRow}>
        <Text style={styles.subtitle}>
          Welcome {displayName(couple, couple.me)}
        </Text>
        {onLogout ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Log out"
            onPress={onLogout}
            hitSlop={8}
          >
            <Text style={styles.logoutText}>Log out</Text>
          </Pressable>
        ) : null}
      </View>
      <View style={styles.balance}>
        <Text style={[styles.bannerText, BANNER_TEXT[tone]]}>
          {describeSettlement(settlement, couple)}
        </Text>
        {tone === 'owed' ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Settle"
            onPress={confirmSettle}
            hitSlop={8}
            style={styles.settle}
          >
            <Text style={styles.settleText}>Settle</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <SectionList
        sections={sections}
        keyExtractor={rowKey}
        stickySectionHeadersEnabled={false}
        renderSectionHeader={({ section }) => (
          <View style={styles.monthHeader}>
            <Text style={styles.monthName}>{formatMonth(section.key)}</Text>
            <Text style={styles.monthTotal}>{formatRupees(section.total)}</Text>
          </View>
        )}
        renderItem={({ item }) => {
          if (item.kind === 'author') {
            return (
              <Text style={styles.author}>
                {describeAuthor(couple, item.author)}
              </Text>
            );
          }
          return item.kind === 'expense' ? (
            <ExpenseRow expense={item.expense} />
          ) : (
            <PaymentRow payment={item.payment} couple={couple} />
          );
        }}
        ListHeaderComponent={header}
        ListEmptyComponent={
          <Text style={styles.empty}>
            No expenses yet. Add your first one below.
          </Text>
        }
        contentContainerStyle={styles.list}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Add expense"
        onPress={onAdd}
        style={styles.add}
      >
        <Text style={styles.addText}>Add expense</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  list: { padding: spacing.lg },
  header: { gap: spacing.sm, marginBottom: spacing.sm },
  title: { fontSize: 28, fontWeight: '800', color: colors.primary },
  subtitle: { fontSize: 14, color: colors.inkMuted },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  logoutText: { fontSize: 14, fontWeight: '600', color: colors.primary },
  balance: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  bannerText: { fontSize: 15, fontWeight: '600', flexShrink: 1 },
  bannerTextOwed: { color: colors.positiveInk },
  bannerTextOwing: { color: colors.negativeInk },
  bannerTextSettled: { color: colors.inkMuted },
  settle: {
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    marginLeft: spacing.md,
  },
  settleText: { color: colors.primary, fontSize: 13, fontWeight: '600' },
  monthHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginTop: spacing.lg,
    paddingBottom: spacing.xs,
  },
  monthName: { fontSize: 18, fontWeight: '700', color: colors.ink },
  monthTotal: { fontSize: 18, fontWeight: '700', color: colors.primary },
  author: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.inkMuted,
    textTransform: 'uppercase',
    marginTop: spacing.md,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  rowMain: { flex: 1, gap: 2, paddingRight: spacing.md },
  category: { fontSize: 16, color: colors.ink },
  meta: { fontSize: 12, color: colors.inkMuted },
  settlement: { fontSize: 14, color: colors.inkMuted },
  amount: { fontSize: 16, fontWeight: '600', color: colors.ink },
  empty: {
    color: colors.inkMuted,
    paddingVertical: spacing.xl,
    textAlign: 'center',
  },
  add: {
    margin: spacing.lg,
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    alignItems: 'center',
    paddingVertical: 14,
  },
  addText: { color: colors.onPrimary, fontSize: 16, fontWeight: '700' },
});

/** `satisfies` checks every tone is covered, without widening the types. */
const BANNER_TEXT = {
  owed: styles.bannerTextOwed,
  owing: styles.bannerTextOwing,
  settled: styles.bannerTextSettled,
} satisfies Record<SettlementTone, TextStyle>;
