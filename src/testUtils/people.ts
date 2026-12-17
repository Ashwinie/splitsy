import type { Email, PhoneNumber, ProfileName } from '../domain/auth';
import { PENDING_PARTNER } from '../domain/types';
import type { Couple } from '../domain/types';
import type { AuthState, SessionId } from '../store/authState';

/** The signed-in user in most tests. */
export const A = 'a@splitsy.test' as Email;
/** The partner. The store has no pairing yet, so it always uses the placeholder. */
export const B: Email = PENDING_PARTNER;
/** Someone else entirely, to prove one account never sees another's private data. */
export const C = 'c@splitsy.test' as Email;

/** A is the signed-in user (named Asha), B the partner (no name known yet). */
export const couple: Couple = {
  me: A,
  partner: B,
  names: new Map([[A, 'Asha' as ProfileName]]),
};

/** An auth state for a user who is signed in, for preloading a store. */
export const signedInAs = (email: Email): AuthState => ({
  state: 'signedIn',
  sessionId: 'test-session' as SessionId,
  email,
  phoneNumber: '+919876543210' as PhoneNumber,
  profileName: 'Tester' as ProfileName,
});
