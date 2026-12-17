import type { Email, PhoneNumber, ProfileName } from '../../domain/auth';
import type { AuthEvent } from '../authEvent';
import type { AuthState, SessionId } from '../authState';
import { authTransition } from '../authTransition';

const email = 'a@b.co' as Email;
const phoneNumber = '+919876543210' as PhoneNumber;
const profileName = 'Asha' as ProfileName;
const sessionId = 's1' as SessionId;
const user = { email, phoneNumber };
const profile = { ...user, profileName };

const restoring: AuthState = { state: 'restoring' };
const signedOut: AuthState = { state: 'signedOut' };
const sendingCode: AuthState = { state: 'sendingCode', ...user };
const otpSent: AuthState = { state: 'otpSent', ...user };
const verifying: AuthState = { state: 'verifying', ...user };
const needsName: AuthState = { state: 'needsName', sessionId };
const savingName: AuthState = { state: 'savingName', sessionId, profileName };
const signedIn: AuthState = { state: 'signedIn', sessionId, ...profile };

describe('authTransition: allowed moves', () => {
  it.each<[string, AuthState, AuthEvent, AuthState]>([
    [
      'restore found',
      restoring,
      { type: 'storageFoundSession', sessionId, ...profile },
      signedIn,
    ],
    ['restore empty', restoring, { type: 'storageFoundNothing' }, signedOut],
    ['send code', signedOut, { type: 'sendCodeTapped', ...user }, sendingCode],
    ['code sent', sendingCode, { type: 'codeSent' }, otpSent],
    [
      'send failed',
      sendingCode,
      { type: 'sendFailed', error: 'x' },
      { state: 'signedOut', error: 'x' },
    ],
    ['resend', otpSent, { type: 'resendTapped' }, sendingCode],
    ['close sheet', otpSent, { type: 'sheetClosed' }, signedOut],
    ['verify', otpSent, { type: 'verifyTapped' }, verifying],
    [
      'known user',
      verifying,
      { type: 'codeAcceptedKnownUser', sessionId, profileName },
      signedIn,
    ],
    [
      'new user',
      verifying,
      { type: 'codeAcceptedNewUser', sessionId },
      needsName,
    ],
    [
      'code rejected',
      verifying,
      { type: 'codeRejected', error: 'bad' },
      { state: 'otpSent', ...user, error: 'bad' },
    ],
    [
      'submit name',
      needsName,
      { type: 'nameSubmitted', profileName },
      savingName,
    ],
    ['name saved', savingName, { type: 'nameSaved', ...profile }, signedIn],
    [
      'name failed',
      savingName,
      { type: 'nameSaveFailed', error: 'e' },
      { state: 'needsName', sessionId, error: 'e' },
    ],
    ['logout', signedIn, { type: 'logoutTapped' }, signedOut],
  ])('%s', (_name, state, event, expected) => {
    expect(authTransition(state, event)).toEqual(expected);
  });

  it('does not carry a stale error forward', () => {
    const withError: AuthState = { state: 'otpSent', ...user, error: 'old' };
    expect(authTransition(withError, { type: 'verifyTapped' })).toEqual(
      verifying,
    );
  });
});

describe('authTransition: ignored moves return the same object', () => {
  it.each<[string, AuthState, AuthEvent]>([
    [
      'late nameSaved while signedIn',
      signedIn,
      { type: 'nameSaved', ...profile },
    ],
    ['verify while verifying', verifying, { type: 'verifyTapped' }],
    ['close sheet while verifying', verifying, { type: 'sheetClosed' }],
    ['logout while signedOut', signedOut, { type: 'logoutTapped' }],
    ['logout while needing a name', needsName, { type: 'logoutTapped' }],
    ['storage empty after sign in', signedIn, { type: 'storageFoundNothing' }],
    [
      'storage session after sign in',
      signedIn,
      { type: 'storageFoundSession', sessionId, ...profile },
    ],
    [
      'send code while sending',
      sendingCode,
      { type: 'sendCodeTapped', ...user },
    ],
    ['codeSent while signedOut', signedOut, { type: 'codeSent' }],
    ['rejected while otpSent', otpSent, { type: 'codeRejected', error: 'x' }],
    [
      'name submitted while verifying',
      verifying,
      { type: 'nameSubmitted', profileName },
    ],
  ])('%s', (_name, state, event) => {
    expect(authTransition(state, event)).toBe(state);
  });
});
