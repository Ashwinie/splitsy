import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';
import { colors, radius } from '../theme';

interface PrimaryButtonPropTypes {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
}
// TODO(types): give this component a Props type (which props are optional?).
export default function PrimaryButton({
  label,
  onPress,
  disabled = false,
  loading = false,
}: PrimaryButtonPropTypes) {
  const inactive = disabled || loading;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: inactive, busy: loading }}
      disabled={inactive}
      onPress={onPress}
      style={[styles.button, inactive && styles.buttonInactive]}
    >
      {loading ? (
        <ActivityIndicator color={colors.primary} />
      ) : (
        <Text style={[styles.text, inactive && styles.textInactive]}>
          {label}
        </Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 50,
  },
  buttonInactive: { backgroundColor: colors.primarySoft },
  text: { color: colors.onPrimary, fontSize: 16, fontWeight: '700' },
  textInactive: { color: colors.inkMuted },
});
