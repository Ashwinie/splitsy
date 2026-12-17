import {
  describeSettlement,
  describeSplit,
  formatRupees,
  settlementTone,
  describePayment,
  describeAuthor,
  formatMonth,
} from '../format';
import { toPaise } from '../types';
import type { ProfileName } from '../auth';
import type { Couple, Settlement } from '../types';
import { A, B, couple } from '../../testUtils/people';

/** The same two people, seen from the partner's side. */
const partnerSide: Couple = {
  me: B,
  partner: A,
  names: new Map([[A, 'Asha' as ProfileName]]),
};
const named: Couple = {
  ...couple,
  names: new Map([
    [A, 'Asha' as ProfileName],
    [B, 'Ravi' as ProfileName],
  ]),
};

describe('formatRupees', () => {
  it.each([
    [0, '₹0'],
    [5, '₹0.05'],
    [240000, '₹2,400'],
    [240050, '₹2,400.50'],
    [99900, '₹999'],
    [100000, '₹1,000'],
    [12300000, '₹1,23,000'],
    [100000000, '₹10,00,000'],
    [12345678900, '₹12,34,56,789'],
  ])('formats %i paise as %s', (paise, expected) => {
    expect(formatRupees(toPaise(paise))).toBe(expected);
  });
});

describe('describeSettlement', () => {
  const owes: Settlement = {
    kind: 'owes',
    from: B,
    to: A,
    amount: toPaise(120000),
  };

  it('speaks to the creditor in the second person', () => {
    expect(describeSettlement(owes, couple)).toBe(
      'Your partner owes you ₹1,200',
    );
  });

  it('speaks to the debtor in the second person', () => {
    expect(describeSettlement(owes, partnerSide)).toBe('You owe Asha ₹1,200');
  });

  it("uses the partner's name once it is known", () => {
    expect(describeSettlement(owes, named)).toBe('Ravi owes you ₹1,200');
    expect(
      describeSettlement(
        { kind: 'owes', from: A, to: B, amount: toPaise(500) },
        named,
      ),
    ).toBe('You owe Ravi ₹5');
  });

  it('says so when nothing is owed', () => {
    expect(describeSettlement({ kind: 'settled' }, couple)).toBe(
      'All settled up',
    );
  });
});

describe('describeSplit', () => {
  it('describes each split rule', () => {
    expect(describeSplit({ kind: 'equal' })).toBe('Split equally');
    expect(describeSplit({ kind: 'ratio', shareOfPayer: 0.6 })).toBe(
      'Split 60/40',
    );
    expect(describeSplit({ kind: 'exact', payerShare: toPaise(2500) })).toBe(
      'Exact split',
    );
  });
});

describe('settlementTone', () => {
  const owes: Settlement = {
    kind: 'owes',
    from: B,
    to: A,
    amount: toPaise(120000),
  };

  it('is owed to the creditor, owing for the debtor, settled when even', () => {
    expect(settlementTone(owes, couple)).toBe('owed');
    expect(settlementTone(owes, partnerSide)).toBe('owing');
    expect(settlementTone({ kind: 'settled' }, couple)).toBe('settled');
  });
});

describe('describePayment', () => {
  const payment = {
    id: 1,
    from: B,
    to: A,
    amount: toPaise(120000),
    createdAt: '2026-12-07',
  } as const;

  it('reads naturally for the payer and the receiver', () => {
    expect(describePayment(payment, partnerSide)).toBe('You paid Asha');
    expect(describePayment(payment, couple)).toBe('Your partner paid you');
  });
});

describe('formatMonth', () => {
  it.each([
    ['2026-01', 'January 2026'],
    ['2026-12', 'December 2026'],
    ['2027-02', 'February 2027'],
  ] as const)('formats %s as %s', (key, expected) => {
    expect(formatMonth(key)).toBe(expected);
  });

  it('falls back to the raw key for an impossible month', () => {
    expect(formatMonth('2026-13')).toBe('2026-13');
    expect(formatMonth('2026-00')).toBe('2026-00');
  });
});

describe('describeAuthor', () => {
  it('shows the name assigned to the email', () => {
    expect(describeAuthor(couple, A)).toBe('Asha');
    expect(describeAuthor(named, B)).toBe('Ravi');
  });

  it('calls the unpaired partner "Your partner"', () => {
    expect(describeAuthor(couple, B)).toBe('Your partner');
  });

  it('falls back to the email when no name is known', () => {
    expect(describeAuthor({ ...couple, names: new Map() }, A)).toBe(A);
  });
});
