import { Email, PhoneNumber, ProfileName } from '../domain/auth';
export type User = {
  readonly email: Email;
  readonly phoneNumber: PhoneNumber;
};
export type SessionId = string & { readonly __brand: 'SessionId' };

export type ProfileData = User & { readonly profileName: ProfileName };

export type AuthState =
  | { readonly state: 'restoring' }
  | { readonly state: 'signedOut'; readonly error?: string }
  | ({ readonly state: 'sendingCode' } & User)
  | ({ readonly state: 'otpSent'; readonly error?: string } & User)
  | ({ readonly state: 'verifying' } & User)
  | {
      readonly state: 'needsName';
      readonly sessionId: SessionId;
      error?: string;
    }
  | {
      readonly state: 'savingName';
      readonly profileName: ProfileName;
      readonly sessionId: SessionId;
    }
  | ({
      readonly state: 'signedIn';
      readonly sessionId: SessionId;
    } & ProfileData);
