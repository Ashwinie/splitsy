/**
 * Splitsy palette: electric violet on a soft lavender canvas, with mint for
 * "you're owed" and coral for "you owe". Text-and-background pairs below meet
 * WCAG AA contrast (4.5:1): ink on surface, onPrimary on primary, positiveInk
 * on positiveSoft, negativeInk on negativeSoft.
 */
export const colors = {
  background: '#F7F5FF',
  surface: '#FFFFFF',
  ink: '#1B1535',
  inkMuted: '#6B6685',
  inkFaint: '#9A96B0', // placeholders only, too light for body text
  border: '#E4E0F5',
  primary: '#6C4DFF',
  primarySoft: '#ECE8FF',
  onPrimary: '#FFFFFF',
  positiveSoft: '#DDF7EE',
  positiveInk: '#0B7A5A',
  negativeSoft: '#FFE3E9',
  negativeInk: '#C2254B',
  neutralSoft: '#EFEDF7',
  scrim: 'rgba(27, 21, 53, 0.5)', // dimmed backdrop behind sheets
} as const satisfies Record<string, string>;

export type ColorName = keyof typeof colors;

export const spacing = { xs: 4, sm: 8, md: 12, lg: 20, xl: 28 } as const;
export const radius = { sm: 8, md: 14, lg: 20 } as const;
