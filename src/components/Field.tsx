import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  View,
  TextInputProps,
} from 'react-native';
import { colors, radius, spacing } from '../theme';

// TODO(types): give this component a Props type. `...inputProps` should accept
// everything a TextInput accepts (hint: extend TextInputProps).

interface FieldProps extends TextInputProps {
  label: string;
  error?: string;
  prefix?: string;
}
export default function Field({
  label,
  error,
  prefix,
  ...inputProps
}: FieldProps) {
  const [focused, setFocused] = useState(false);

  return (
    <View style={styles.wrapper}>
      <Text style={styles.label}>{label}</Text>
      <View
        style={[
          styles.box,
          focused && styles.boxFocused,
          error ? styles.boxError : null,
        ]}
      >
        {prefix ? (
          <View style={styles.prefix}>
            <Text style={styles.prefixText}>{prefix}</Text>
          </View>
        ) : null}
        <TextInput
          accessibilityLabel={label}
          placeholderTextColor={colors.inkFaint}
          {...inputProps}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={styles.input}
        />
      </View>
      {error ? (
        <Text accessibilityRole="alert" style={styles.error}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: spacing.xs },
  label: { fontSize: 14, fontWeight: '600', color: colors.ink },
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
  },
  boxFocused: { borderColor: colors.primary },
  boxError: { borderColor: colors.negativeInk },
  prefix: {
    alignSelf: 'stretch',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    backgroundColor: colors.primarySoft,
    borderTopLeftRadius: radius.md,
    borderBottomLeftRadius: radius.md,
  },
  prefixText: { fontSize: 16, fontWeight: '600', color: colors.primary },
  input: {
    flex: 1,
    color: colors.ink,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    fontSize: 16,
  },
  error: { color: colors.negativeInk, fontSize: 13, fontWeight: '500' },
});
