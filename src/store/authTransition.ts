import type { AuthEvent } from './authEvent';
import type { AuthState } from './authState';

/**
 * Pure: (current status, event) -> next status. Anything not listed in the
 * Transitions sheet is ignored by returning the same state object.
 */
export function authTransition(
  authState: AuthState,
  event: AuthEvent,
): AuthState {
  switch (event.type) {
    case 'storageFoundSession':
      if (authState.state === 'restoring') {
        return {
          state: 'signedIn',
          sessionId: event.sessionId,
          email: event.email,
          phoneNumber: event.phoneNumber,
          profileName: event.profileName,
        };
      }
      return authState;

    case 'storageFoundNothing':
      return authState.state === 'restoring'
        ? { state: 'signedOut' }
        : authState;

    case 'sendCodeTapped':
      if (authState.state === 'signedOut') {
        return {
          state: 'sendingCode',
          email: event.email,
          phoneNumber: event.phoneNumber,
        };
      }
      return authState;

    case 'resendTapped':
      if (authState.state === 'otpSent') {
        return {
          state: 'sendingCode',
          email: authState.email,
          phoneNumber: authState.phoneNumber,
        };
      }
      return authState;

    case 'sheetClosed':
      return authState.state === 'otpSent' ? { state: 'signedOut' } : authState;

    case 'codeSent':
      if (authState.state === 'sendingCode') {
        return {
          state: 'otpSent',
          email: authState.email,
          phoneNumber: authState.phoneNumber,
        };
      }
      return authState;

    case 'sendFailed':
      if (authState.state === 'sendingCode') {
        return { state: 'signedOut', error: event.error };
      }
      return authState;

    case 'verifyTapped':
      if (authState.state === 'otpSent') {
        return {
          state: 'verifying',
          email: authState.email,
          phoneNumber: authState.phoneNumber,
        };
      }
      return authState;

    case 'codeAcceptedKnownUser':
      if (authState.state === 'verifying') {
        return {
          state: 'signedIn',
          sessionId: event.sessionId,
          email: authState.email,
          phoneNumber: authState.phoneNumber,
          profileName: event.profileName,
        };
      }
      return authState;

    case 'codeAcceptedNewUser':
      if (authState.state === 'verifying') {
        return { state: 'needsName', sessionId: event.sessionId };
      }
      return authState;

    case 'codeRejected':
      if (authState.state === 'verifying') {
        return {
          state: 'otpSent',
          email: authState.email,
          phoneNumber: authState.phoneNumber,
          error: event.error,
        };
      }
      return authState;

    case 'nameSubmitted':
      if (authState.state === 'needsName') {
        return {
          state: 'savingName',
          sessionId: authState.sessionId,
          profileName: event.profileName,
        };
      }
      return authState;

    case 'nameSaved':
      if (authState.state === 'savingName') {
        return {
          state: 'signedIn',
          sessionId: authState.sessionId,
          email: event.email,
          phoneNumber: event.phoneNumber,
          profileName: event.profileName,
        };
      }
      return authState;

    case 'nameSaveFailed':
      if (authState.state === 'savingName') {
        return {
          state: 'needsName',
          sessionId: authState.sessionId,
          error: event.error,
        };
      }
      return authState;

    case 'logoutTapped':
      return authState.state === 'signedIn'
        ? { state: 'signedOut' }
        : authState;

    default: {
      const unhandled: never = event;
      return unhandled;
    }
  }
}
