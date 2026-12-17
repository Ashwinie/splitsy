import React, { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
} from 'react-native';
import {
  emptyForm,
  toISODate,
  validateExpenseForm,
} from '../domain/expenseForm';
import type {
  ExpenseForm,
  FormErrors,
  PayerChoice,
  ScopeChoice,
  SplitChoice,
} from '../domain/expenseForm';
import type { Couple, Expense, ISODate } from '../domain/types';
import Choice from '../components/Choice';
import Toggle from '../components/Toggle';
import type { ChoiceOption } from '../components/Choice';
import { describeAuthor, describePartner } from '../domain/format';
import { colors, radius, spacing } from '../theme';

const SCOPE_OPTIONS: readonly ChoiceOption<ScopeChoice>[] = [
  { value: 'shared', label: 'Shared' },
  { value: 'personal', label: 'Personal' },
];

const SPLIT_OPTIONS: readonly ChoiceOption<SplitChoice>[] = [
  { value: 'equal', label: 'Split equally' },
  { value: 'ratio', label: 'Custom split' },
];

interface Props {
  readonly couple: Couple;
  readonly nextId: number;
  readonly onSubmit: (expense: Expense) => void;
  readonly today?: ISODate;
}

export default function AddExpenseScreen({
  couple,
  nextId,
  onSubmit,
  today,
}: Props) {
  const [form, setForm] = useState<ExpenseForm>(emptyForm);
  const payerOptions: readonly ChoiceOption<PayerChoice>[] = [
    { value: 'me', label: describeAuthor(couple, couple.me) },
    { value: 'partner', label: describeAuthor(couple, couple.partner) },
  ];
  const [errors, setErrors] = useState<FormErrors>({});

  const update = <K extends keyof ExpenseForm>(key: K, value: ExpenseForm[K]) =>
    setForm(previous => ({ ...previous, [key]: value }));

  const submit = () => {
    const result = validateExpenseForm(form, {
      couple,
      id: nextId,
      today: today ?? toISODate(new Date()),
    });
    if (!result.ok) {
      setErrors(result.errors);
      return;
    }
    setErrors({});
    onSubmit(result.expense);
    setForm({ ...emptyForm, scope: form.scope });
  };

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={styles.title}>Add expense</Text>

      <Text style={styles.label}>Amount (₹)</Text>
      <TextInput
        accessibilityLabel="Amount"
        keyboardType="numbers-and-punctuation"
        placeholder="2400"
        value={form.amount}
        onChangeText={text => update('amount', text)}
        placeholderTextColor={colors.inkFaint}
        style={styles.input}
      />
      {errors.amount ? (
        <Text accessibilityRole="alert" style={styles.error}>
          {errors.amount}
        </Text>
      ) : null}

      <Text style={styles.label}>Category</Text>
      <TextInput
        accessibilityLabel="Category"
        placeholder="Dinner"
        value={form.category}
        onChangeText={text => update('category', text)}
        placeholderTextColor={colors.inkFaint}
        style={styles.input}
      />
      {errors.category ? (
        <Text accessibilityRole="alert" style={styles.error}>
          {errors.category}
        </Text>
      ) : null}

      <Text style={styles.label}>Notes</Text>
      <TextInput
        accessibilityLabel="Notes"
        placeholder="Optional"
        value={form.notes}
        onChangeText={text => update('notes', text)}
        placeholderTextColor={colors.inkFaint}
        style={styles.input}
      />

      <Text style={styles.label}>Who sees this?</Text>
      <Choice
        options={SCOPE_OPTIONS}
        value={form.scope}
        onChange={value => update('scope', value)}
      />

      {form.scope === 'personal' ? (
        <>
          <Toggle
            label={`Visible to ${describePartner(couple, false)}`}
            value={form.visibleToPartner}
            onChange={value => update('visibleToPartner', value)}
          />
          <Text style={styles.hint}>
            {form.visibleToPartner
              ? `${describePartner(couple, true)} can see this expense.`
              : 'Only you can see this expense.'}
          </Text>
        </>
      ) : (
        <>
          <Text style={styles.label}>Paid by</Text>
          <Choice
            options={payerOptions}
            value={form.paidBy}
            onChange={value => update('paidBy', value)}
          />
          <Choice
            options={SPLIT_OPTIONS}
            value={form.split}
            onChange={value => update('split', value)}
          />
          {form.split === 'ratio' ? (
            <>
              <Text style={styles.label}>Your share (%)</Text>
              <TextInput
                accessibilityLabel="Your share (%)"
                keyboardType="decimal-pad"
                value={form.payerPercent}
                onChangeText={text => update('payerPercent', text)}
                placeholderTextColor={colors.inkFaint}
                style={styles.input}
              />
              {errors.payerPercent ? (
                <Text accessibilityRole="alert" style={styles.error}>
                  {errors.payerPercent}
                </Text>
              ) : null}
            </>
          ) : null}
        </>
      )}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Save expense"
        onPress={submit}
        style={styles.save}
      >
        <Text style={styles.saveText}>Save expense</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.lg, gap: spacing.sm },
  title: { fontSize: 26, fontWeight: '700', color: colors.ink },
  subtitle: { fontSize: 14, color: colors.inkMuted, marginBottom: spacing.sm },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.ink,
    marginTop: spacing.sm,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    color: colors.ink,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    fontSize: 16,
  },
  error: { color: colors.negativeInk, fontSize: 13, fontWeight: '500' },
  hint: { color: colors.inkMuted, fontSize: 13, marginTop: spacing.xs },
  save: {
    marginTop: spacing.lg,
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    alignItems: 'center',
    paddingVertical: 14,
  },
  saveText: { color: colors.onPrimary, fontSize: 16, fontWeight: '700' },
});
