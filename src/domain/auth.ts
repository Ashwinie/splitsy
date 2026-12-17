export type Email = string & { readonly __brand: 'Email' };
export type PhoneNumber = string & { readonly __brand: 'PhoneNumber' };
export type Otp = string & { readonly __brand: 'Otp' };
export type ProfileName = string & { readonly __brand: 'ProfileName' };

import type { ISODate } from './types';

export type FormErrors = Partial<Record<'email' | 'phone', string>>;

const OTP_PATTERN = /^\d{6}$/;

export function validateOtp(inputOtp: string): Otp | null {
  const trimmed = inputOtp.trim();
  return OTP_PATTERN.test(trimmed) ? (trimmed as Otp) : null;
}

// E.164-style: optional leading "+", then 7–15 digits, first digit non-zero.
const PHONE_PATTERN = /^\+?[1-9]\d{6,14}$/;
const PHONE_SEPARATORS = /[\s\-().]/g;

export function validatePhoneNumber(phoneNumber: string): PhoneNumber | null {
  const normalized = phoneNumber.trim().replace(PHONE_SEPARATORS, '');
  return PHONE_PATTERN.test(normalized) ? (normalized as PhoneNumber) : null;
}

// Practical check, not full RFC 5322: one "@", no spaces, and a dotted domain
// whose last part is at least 2 letters.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)*\.[A-Za-z]{2,}$/;
const EMAIL_MAX_LENGTH = 254;

export function validateEmail(email: string): Email | null {
  const normalized = email.trim().toLowerCase();
  if (normalized.length > EMAIL_MAX_LENGTH) return null;
  return EMAIL_PATTERN.test(normalized) ? (normalized as Email) : null;
}

// Letters from any language (with accents), plus spaces, apostrophes, hyphens
// and periods between them, e.g. "Anne-Marie O'Neil", "J. R. Smith", "Ashwini".
const USER_NAME_PATTERN = /^\p{L}[\p{L}\p{M}' .-]*$/u;
const USER_NAME_MIN_LENGTH = 2;
const USER_NAME_MAX_LENGTH = 50;

export function validateProfileName(ProfileName: string): ProfileName | null {
  const normalized = ProfileName.trim().replace(/\s+/g, ' ');
  if (
    normalized.length < USER_NAME_MIN_LENGTH ||
    normalized.length > USER_NAME_MAX_LENGTH
  ) {
    return null;
  }
  return USER_NAME_PATTERN.test(normalized)
    ? (normalized as ProfileName)
    : null;
}

/** Everything the app remembers about a signed-in user. */
export interface Session {
  readonly email: Email;
  readonly phone: PhoneNumber;
  readonly name: ProfileName;
  readonly token: string;
  readonly signedInAt: ISODate;
}

/** The phone field is digits-only, so drop anything else the user types or pastes. */
export function keepDigits(input: string): string {
  return input.replace(/\D/g, '');
}

const INDIAN_MOBILE_PATTERN = /^[6-9]\d{9}$/;

/**
 * The login screen shows a fixed "+91" chip, so the field holds 10 digits.
 * This checks those 10 digits and returns the full "+91..." number.
 */
export function validateIndianMobile(digits: string): PhoneNumber | null {
  return INDIAN_MOBILE_PATTERN.test(digits)
    ? validatePhoneNumber(`+91${digits}`)
    : null;
}
