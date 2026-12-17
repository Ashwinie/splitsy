import React from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import OtpInput, { OTP_LENGTH } from './OtpInput';
import PrimaryButton from './PrimaryButton';
import { colors, radius, spacing } from '../theme';
import { PhoneNumber } from '../domain/auth';

interface OtpSheetProps {
  visible: boolean;
  phoneLabel: string;
  code: string;
  onChangeCode: (value: string) => void;
  error?: string;
  verifying?: boolean;
  onVerify: () => void;
  onResend: () => void;
  onClose: () => void;
}
// TODO(types): give this component a Props type. Which callbacks return nothing?
export default function OtpSheet({
  visible,
  phoneLabel,
  code,
  onChangeCode,
  error,
  verifying = false,
  onVerify,
  onResend,
  onClose,
}: OtpSheetProps) {
  const insets = useSafeAreaInsets();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.root}
      >
        <Pressable
          accessibilityLabel="Dismiss"
          disabled={verifying}
          onPress={onClose}
          style={styles.backdrop}
        />
        <View
          testID="otp-sheet"
          style={[styles.panel, { paddingBottom: spacing.lg + insets.bottom }]}
        >
          <View style={styles.handle} />

          <View style={styles.header}>
            <Text accessibilityRole="header" style={styles.title}>
              Enter code
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close"
              disabled={verifying}
              hitSlop={8}
              onPress={onClose}
              style={styles.close}
            >
              <Text style={styles.closeText}>✕</Text>
            </Pressable>
          </View>

          <Text style={styles.subtitle}>Sent to {phoneLabel}</Text>

          <OtpInput value={code} onChange={onChangeCode} hasError={!!error} />
          {error ? (
            <Text accessibilityRole="alert" style={styles.error}>
              {error}
            </Text>
          ) : null}

          <PrimaryButton
            label="Verify"
            onPress={onVerify}
            disabled={code.length < OTP_LENGTH}
            loading={verifying}
          />

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Resend code"
            disabled={verifying}
            onPress={onResend}
            style={styles.resend}
          >
            <Text style={styles.resendText}>Didn’t get it? Resend</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: colors.scrim },
  panel: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    gap: spacing.md,
  },
  handle: {
    alignSelf: 'center',
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: { fontSize: 20, fontWeight: '700', color: colors.ink },
  close: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: -spacing.md,
  },
  closeText: { fontSize: 18, color: colors.inkMuted },
  subtitle: { fontSize: 14, color: colors.inkMuted, marginTop: -spacing.sm },
  error: { color: colors.negativeInk, fontSize: 13, fontWeight: '500' },
  resend: { alignItems: 'center', paddingVertical: spacing.sm },
  resendText: { color: colors.primary, fontSize: 14, fontWeight: '600' },
});
