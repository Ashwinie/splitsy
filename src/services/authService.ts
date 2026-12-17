import type { Otp, ProfileName } from '../domain/auth';
import type { ProfileData, SessionId, User } from '../store/authState';

/** What the server says about a code. One member per way the check can end. */
export type VerifyResult =
  | {
      readonly kind: 'knownUser';
      readonly sessionId: SessionId;
      readonly profileName: ProfileName;
    }
  | { readonly kind: 'newUser'; readonly sessionId: SessionId }
  | { readonly kind: 'rejected'; readonly error: string };

/**
 * The server, as the app sees it. A wrong code is an answer (`rejected`);
 * anything that goes wrong in transit rejects the promise, and the caller
 * turns that into `sendFailed` or `nameSaveFailed`.
 */
export interface AuthService {
  sendCode(user: User): Promise<void>;
  verifyCode(user: User, code: Otp): Promise<VerifyResult>;
  saveName(
    sessionId: SessionId,
    profileName: ProfileName,
  ): Promise<ProfileData>;
}

export interface FakeAuthOptions {
  /** Emails that already have an account. */
  readonly knownUsers?: ReadonlyMap<string, ProfileName>;
  /** The only code the fake accepts. */
  readonly validCode?: string;
  /** Make sendCode / saveName reject, to test the failure paths. */
  readonly failSend?: boolean;
  readonly failSaveName?: boolean;
}

/** A fake server for tests and for running the app before a backend exists. */
export const createFakeAuthService = (
  options: FakeAuthOptions = {},
): AuthService => {
  const {
    knownUsers = new Map<string, ProfileName>(),
    validCode = '123456',
    failSend = false,
    failSaveName = false,
  } = options;
  const usersBySession = new Map<SessionId, User>();
  let counter = 0;

  const newSession = (user: User): SessionId => {
    counter += 1;
    const id = `session-${counter}` as SessionId;
    usersBySession.set(id, user);
    return id;
  };

  return {
    async sendCode() {
      if (failSend) {
        throw new Error('Could not send the code');
      }
    },
    async verifyCode(user, code) {
      if (code !== validCode) {
        return { kind: 'rejected', error: 'That code is not right' };
      }
      const sessionId = newSession(user);
      const profileName = knownUsers.get(user.email);
      return profileName
        ? { kind: 'knownUser', sessionId, profileName }
        : { kind: 'newUser', sessionId };
    },
    async saveName(sessionId, profileName) {
      const user = usersBySession.get(sessionId);
      if (failSaveName || !user) {
        throw new Error('Could not save your name');
      }
      return { ...user, profileName };
    },
  };
};
