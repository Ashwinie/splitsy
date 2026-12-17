import React, { useRef } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import type { TextInputInstance } from 'react-native';
import { colors, radius, spacing } from '../theme';

export const OTP_LENGTH = 6;

interface OtpPropTypes {
  value: string;
  onChange: (value: string) => void;
  length?: number;
  hasError?: boolean;
}

export default function OtpInput({
  value,
  onChange,
  length = OTP_LENGTH,
  hasError = false,
}: OtpPropTypes) {
  const inputRef = useRef<TextInputInstance>(null);
  const activeIndex = Math.min(value.length, length - 1);

  return (
    <View style={styles.row}>
      {Array.from({ length }, (_, index) => {
        const digit = value[index];
        const active = index === activeIndex && !hasError;
        return (
          <View
            key={index}
            style={[
              styles.cell,
              active && styles.cellActive,
              hasError && styles.cellError,
            ]}
          >
            <Text style={digit ? styles.digit : styles.dash}>
              {digit ?? '–'}
            </Text>
          </View>
        );
      })}
      <TextInput
        ref={inputRef}
        accessibilityLabel="Verification code"
        value={value}
        onChangeText={text =>
          onChange(text.replace(/\D/g, '').slice(0, length))
        }
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        autoComplete="sms-otp"
        maxLength={length}
        caretHidden
        autoFocus
        style={styles.hiddenInput}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  cell: {
    width: 46,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
  },
  cellActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  cellError: { borderColor: colors.negativeInk },
  digit: { fontSize: 22, fontWeight: '700', color: colors.ink },
  dash: { fontSize: 22, color: colors.inkFaint },
  // Invisible but on screen: it covers the cells, so a tap anywhere focuses it.
  hiddenInput: {
    ...StyleSheet.absoluteFill,
    opacity: 0,
    paddingHorizontal: spacing.xs,
  },
});
