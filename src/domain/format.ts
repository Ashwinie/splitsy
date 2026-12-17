import type { PhoneNumber } from './auth';
import { PENDING_PARTNER } from './types';
import type {
  Couple,
  MonthKey,
  Paise,
  Payment,
  PersonId,
  Settlement,
  SplitRule,
} from './types';

/** Formats paise with Indian digit grouping: 12345678900 becomes ₹12,34,56,789. */
export function formatRupees(amount: Paise): string {
  const rupees = Math.trunc(amount / 100);
  const paise = amount % 100;
  const digits = String(rupees);
  const lastThree = digits.slice(-3);
  const rest = digits.slice(0, -3);
  const grouped =
    rest === ''
      ? lastThree
      : `${rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',')},${lastThree}`;
  const decimals = paise === 0 ? '' : `.${String(paise).padStart(2, '0')}`;
  return `₹${grouped}${decimals}`;
}

/** The name assigned to this email; the partner placeholder reads as "Your partner". */
export function displayName(couple: Couple, person: PersonId): string {
  return (
    couple.names.get(person) ??
    (person === PENDING_PARTNER ? 'Your partner' : person)
  );
}

/** The partner's label: their name once known, else "Your partner" (lower-cased mid-sentence). */
export const describePartner = (
  couple: Couple,
  startOfSentence: boolean,
): string => {
  const label = displayName(couple, couple.partner);
  return startOfSentence || couple.names.has(couple.partner)
    ? label
    : label.toLowerCase();
};

export function describeSettlement(
  settlement: Settlement,
  couple: Couple,
): string {
  if (settlement.kind === 'settled') {
    return 'All settled up';
  }
  const amount = formatRupees(settlement.amount);
  return settlement.from === couple.me
    ? `You owe ${describePartner(couple, false)} ${amount}`
    : `${describePartner(couple, true)} owes you ${amount}`;
}

export function describeSplit(split: SplitRule): string {
  switch (split.kind) {
    case 'equal':
      return 'Split equally';
    case 'ratio': {
      const payer = Math.round(split.shareOfPayer * 100);
      return `Split ${payer}/${100 - payer}`;
    }
    case 'exact':
      return 'Exact split';
    default: {
      const _never: never = split;
      return _never;
    }
  }
}

export type SettlementTone = 'owed' | 'owing' | 'settled';

/** Which way the money flows, from the viewer's point of view. */
export function settlementTone(
  settlement: Settlement,
  couple: Couple,
): SettlementTone {
  if (settlement.kind === 'settled') {
    return 'settled';
  }
  return settlement.from === couple.me ? 'owing' : 'owed';
}

export function describePayment(payment: Payment, couple: Couple): string {
  return payment.from === couple.me
    ? `You paid ${describePartner(couple, false)}`
    : `${describePartner(couple, true)} paid you`;
}

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

/** "2026-12" becomes "December 2026". Falls back to the key if the month is invalid. */
export function formatMonth(key: MonthKey): string {
  const [year, month] = key.split('-').map(Number);
  const name: string | undefined = MONTH_NAMES[month - 1];
  return name === undefined ? key : `${name} ${year}`;
}

/** The lane header for an expense's author: the name assigned to their email. */
export function describeAuthor(couple: Couple, author: PersonId): string {
  return displayName(couple, author);
}

/** "+919876543210" becomes "+91 98765 43210". Other numbers are shown as stored. */
export function formatPhone(phone: PhoneNumber): string {
  const match = /^\+91(\d{5})(\d{5})$/.exec(phone);
  return match ? `+91 ${match[1]} ${match[2]}` : phone;
}
