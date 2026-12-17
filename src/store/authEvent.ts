import type { ProfileName } from '../domain/auth';
import type { ProfileData, SessionId, User } from './authState';
/** A saved session: the id plus the whole profile, since nothing else holds it at launch. */
export type SignedInData = { readonly sessionId: SessionId } & ProfileData;

/**
 * Everything that can happen to the login flow. One member per column of the
 * Transitions sheet. Each carries only what the next status needs and the
 * current status does not already hold.
 */
export type AuthEvent =
  // From storage, at launch
  | ({ readonly type: 'storageFoundSession' } & SignedInData)
  | { readonly type: 'storageFoundNothing' }
  // From the user
  | ({ readonly type: 'sendCodeTapped' } & User)
  | { readonly type: 'resendTapped' }
  | { readonly type: 'sheetClosed' }
  | { readonly type: 'verifyTapped' }
  | { readonly type: 'nameSubmitted'; readonly profileName: ProfileName }
  | { readonly type: 'logoutTapped' }
  // From the server: sending the code
  | { readonly type: 'codeSent' }
  | { readonly type: 'sendFailed'; readonly error: string }
  // From the server: checking the code
  | {
      readonly type: 'codeAcceptedKnownUser';
      readonly sessionId: SessionId;
      readonly profileName: ProfileName;
    }
  | { readonly type: 'codeAcceptedNewUser'; readonly sessionId: SessionId }
  | { readonly type: 'codeRejected'; readonly error: string }
  // From the server: saving the name
  | ({ readonly type: 'nameSaved' } & ProfileData)
  | { readonly type: 'nameSaveFailed'; readonly error: string };
