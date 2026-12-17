import React, { useState } from 'react';
import {
  keepDigits,
  validateEmail,
  validateIndianMobile,
  validateOtp,
} from '../domain/auth';
import type { FormErrors } from '../domain/auth';
import {
  eventReceived,
  resendCode,
  sendCode,
  verifyCode,
} from '../store/authSlice';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { selectAuth } from '../store/selectors';
import LoginScreen from './LoginScreen';

/**
 * Connects LoginScreen to the auth state. What the user is typing stays here
 * (local state); what the flow is doing comes from the store.
 */
export default function LoginContainer() {
  const dispatch = useAppDispatch();
  const auth = useAppSelector(selectAuth);

  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [formErrors, setFormErrors] = useState<FormErrors>({});
  const [codeError, setCodeError] = useState<string | undefined>();
  // Resend moves the flow to `sendingCode` again; this keeps the drawer open meanwhile.
  const [resending, setResending] = useState(false);

  const sending = auth.state === 'sendingCode';
  const otpVisible =
    auth.state === 'otpSent' ||
    auth.state === 'verifying' ||
    (sending && resending);
  const serverError = auth.state === 'signedOut' ? auth.error : undefined;
  const errors: FormErrors = {
    ...(serverError ? { phone: serverError } : {}),
    ...formErrors,
  };
  const otpError =
    codeError ?? (auth.state === 'otpSent' ? auth.error : undefined);

  const handleSendCode = () => {
    const validEmail = validateEmail(email);
    const validPhone = validateIndianMobile(phone);
    if (!validEmail || !validPhone) {
      setFormErrors({
        ...(validEmail ? {} : { email: 'Enter a valid email' }),
        ...(validPhone
          ? {}
          : { phone: 'Enter a valid 10-digit mobile number' }),
      });
      return;
    }
    setFormErrors({});
    dispatch(sendCode({ email: validEmail, phoneNumber: validPhone }));
  };

  const handleVerify = () => {
    const otp = validateOtp(code);
    if (!otp) {
      setCodeError('Enter the 6-digit code');
      return;
    }
    setCodeError(undefined);
    dispatch(verifyCode(otp));
  };

  const handleResend = () => {
    setResending(true);
    setCode('');
    setCodeError(undefined);
    dispatch(resendCode()).finally(() => setResending(false));
  };

  const handleCloseOtp = () => {
    dispatch(eventReceived({ type: 'sheetClosed' }));
    setCode('');
    setCodeError(undefined);
  };

  return (
    <LoginScreen
      email={email}
      phone={phone}
      onChangeEmail={value => {
        setEmail(value);
        setFormErrors(({ email: _removed, ...rest }) => rest);
      }}
      onChangePhone={value => {
        setPhone(keepDigits(value));
        setFormErrors(({ phone: _removed, ...rest }) => rest);
      }}
      errors={errors}
      loading={sending && !resending}
      onSendCode={handleSendCode}
      otpVisible={otpVisible}
      code={code}
      onChangeCode={value => {
        setCode(keepDigits(value).slice(0, 6));
        setCodeError(undefined);
      }}
      otpError={otpError}
      verifying={auth.state === 'verifying'}
      onVerify={handleVerify}
      onResend={handleResend}
      onCloseOtp={handleCloseOtp}
    />
  );
}
