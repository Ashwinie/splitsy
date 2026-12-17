import React from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Field from '../components/Field';
import OtpSheet from '../components/OtpSheet';
import PrimaryButton from '../components/PrimaryButton';
import { colors, spacing } from '../theme';
import { FormErrors } from '../domain/auth';

interface Props {
  email: string;
  phone: string;
  onChangeEmail: (value: string) => void;
  onChangePhone: (value: string) => void;
  errors?: FormErrors;
  loading?: boolean;
  onSendCode: () => void;
  otpVisible?: boolean;
  code?: string;
  onChangeCode: (value: string) => void;
  otpError?: string;
  verifying?: boolean;
  onVerify: () => void;
  onResend: () => void;
  onCloseOtp: () => void;
}

// TODO(types): give this screen a Props type. Start with the strings and the
// callbacks, then decide how `errors` should be typed (hint: it can reuse the
// shape of the form errors you will write in the domain layer).
export default function LoginScreen({
  email,
  phone,
  onChangeEmail,
  onChangePhone,
  errors = {},
  loading = false,
  onSendCode,
  otpVisible = false,
  code = '',
  onChangeCode,
  otpError,
  verifying = false,
  onVerify,
  onResend,
  onCloseOtp,
}: Props) {
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.container}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.brand}>
          <Text style={styles.title}>Splitsy</Text>
          <Text style={styles.tagline}>Money, made simple for two.</Text>
        </View>

        <View style={styles.form}>
          <Field
            label="Email"
            value={email}
            onChangeText={onChangeEmail}
            error={errors.email}
            placeholder="you@example.com"
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            textContentType="emailAddress"
          />
          <Field
            label="Phone number"
            prefix="+91"
            value={phone}
            onChangeText={onChangePhone}
            error={errors.phone}
            placeholder="98765 43210"
            keyboardType="number-pad"
            maxLength={10}
            autoComplete="tel"
            textContentType="telephoneNumber"
          />
          <PrimaryButton
            label="Send code"
            onPress={onSendCode}
            loading={loading}
          />
        </View>

        <Text style={styles.footnote}>
          We’ll text you a 6-digit code. No password needed.
        </Text>
      </ScrollView>

      <OtpSheet
        visible={otpVisible}
        phoneLabel={`+91 ${phone}`}
        code={code}
        onChangeCode={onChangeCode}
        error={otpError}
        verifying={verifying}
        onVerify={onVerify}
        onResend={onResend}
        onClose={onCloseOtp}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: spacing.lg,
    gap: spacing.xl,
  },
  brand: { gap: spacing.xs },
  title: { fontSize: 34, fontWeight: '800', color: colors.primary },
  tagline: { fontSize: 16, color: colors.inkMuted },
  form: { gap: spacing.lg },
  footnote: { fontSize: 12, color: colors.inkMuted, textAlign: 'center' },
});
