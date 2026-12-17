import {
  createAsyncThunk,
  createSlice,
  type PayloadAction,
} from '@reduxjs/toolkit';
import type { Otp, ProfileName } from '../domain/auth';
import type { AuthService } from '../services/authService';
import type { SessionStorage } from '../services/sessionStorage';
import type { AuthEvent } from './authEvent';
import type { AuthState, User } from './authState';
import { authTransition } from './authTransition';

/** What the thunks reach through `extra`, so tests can swap in fakes. */
export interface AuthDeps {
  readonly auth: AuthService;
  readonly storage: SessionStorage;
}

// `as AuthState` keeps the slice's state type the whole union, not just 'restoring'.
const initialState = { state: 'restoring' } as AuthState;

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    // The only reducer: the transition function decides everything.
    eventReceived: (state, action: PayloadAction<AuthEvent>) =>
      authTransition(state, action.payload),
  },
});

export const { eventReceived } = authSlice.actions;

/**
 * Login step 1. Dispatches the user's tap, calls the server, then dispatches
 * whichever way the server answered. It never throws: the UI reads the state.
 */
export const sendCode = createAsyncThunk<
  void,
  User,
  { extra: AuthDeps; state: { auth: AuthState } }
>('auth/sendCode', async (user, { dispatch, getState, extra }) => {
  // Second guard: don't call the server from a status that would ignore the tap.
  if (getState().auth.state !== 'signedOut') {
    return;
  }
  dispatch(eventReceived({ type: 'sendCodeTapped', ...user }));
  try {
    await extra.auth.sendCode(user);
    dispatch(eventReceived({ type: 'codeSent' }));
  } catch {
    dispatch(
      eventReceived({ type: 'sendFailed', error: 'Could not send the code' }),
    );
  }
});

/**
 * Login step 2. The typed code is passed in (it lives on the screen, not in
 * state); the email and phone come from the `otpSent` state.
 */
export const verifyCode = createAsyncThunk<
  void,
  Otp,
  { extra: AuthDeps; state: { auth: AuthState } }
>('auth/verifyCode', async (code, { dispatch, getState, extra }) => {
  const current = getState().auth;
  if (current.state !== 'otpSent') {
    return;
  }
  const user = { email: current.email, phoneNumber: current.phoneNumber };
  dispatch(eventReceived({ type: 'verifyTapped' }));
  try {
    const result = await extra.auth.verifyCode(user, code);
    switch (result.kind) {
      case 'knownUser':
        // Best effort: if saving fails the user is still signed in, just not remembered.
        await extra.storage
          .save({
            sessionId: result.sessionId,
            ...user,
            profileName: result.profileName,
          })
          .catch(() => undefined);
        dispatch(
          eventReceived({
            type: 'codeAcceptedKnownUser',
            sessionId: result.sessionId,
            profileName: result.profileName,
          }),
        );
        return;
      case 'newUser':
        // Nothing to save yet: the session is only kept once the name is saved.
        dispatch(
          eventReceived({
            type: 'codeAcceptedNewUser',
            sessionId: result.sessionId,
          }),
        );
        return;
      case 'rejected':
        dispatch(eventReceived({ type: 'codeRejected', error: result.error }));
        return;
    }
  } catch {
    dispatch(
      eventReceived({
        type: 'codeRejected',
        error: 'Could not check the code',
      }),
    );
  }
});

type ThunkConfig = { extra: AuthDeps; state: { auth: AuthState } };

/** On launch: look for a saved session. A storage error counts as "nothing saved". */
export const restoreSession = createAsyncThunk<void, void, ThunkConfig>(
  'auth/restoreSession',
  async (_arg, { dispatch, getState, extra }) => {
    if (getState().auth.state !== 'restoring') {
      return;
    }
    try {
      const saved = await extra.storage.load();
      dispatch(
        eventReceived(
          saved
            ? { type: 'storageFoundSession', ...saved }
            : { type: 'storageFoundNothing' },
        ),
      );
    } catch {
      dispatch(eventReceived({ type: 'storageFoundNothing' }));
    }
  },
);

/** "Resend" in the drawer: same server call as sendCode, identity from `otpSent`. */
export const resendCode = createAsyncThunk<void, void, ThunkConfig>(
  'auth/resendCode',
  async (_arg, { dispatch, getState, extra }) => {
    const current = getState().auth;
    if (current.state !== 'otpSent') {
      return;
    }
    const user = { email: current.email, phoneNumber: current.phoneNumber };
    dispatch(eventReceived({ type: 'resendTapped' }));
    try {
      await extra.auth.sendCode(user);
      dispatch(eventReceived({ type: 'codeSent' }));
    } catch {
      dispatch(
        eventReceived({ type: 'sendFailed', error: 'Could not send the code' }),
      );
    }
  },
);

/** Name step for a new user. The session is saved only once the name is saved. */
export const saveName = createAsyncThunk<void, ProfileName, ThunkConfig>(
  'auth/saveName',
  async (profileName, { dispatch, getState, extra }) => {
    const current = getState().auth;
    if (current.state !== 'needsName') {
      return;
    }
    const { sessionId } = current;
    dispatch(eventReceived({ type: 'nameSubmitted', profileName }));
    try {
      const profile = await extra.auth.saveName(sessionId, profileName);
      // Best effort, like verifyCode: a storage failure doesn't undo sign-in.
      await extra.storage
        .save({ sessionId, ...profile })
        .catch(() => undefined);
      dispatch(eventReceived({ type: 'nameSaved', ...profile }));
    } catch {
      dispatch(
        eventReceived({
          type: 'nameSaveFailed',
          error: 'Could not save your name',
        }),
      );
    }
  },
);

/** Forget the saved session, then sign out. Signing out happens even if clearing fails. */
export const logout = createAsyncThunk<void, void, ThunkConfig>(
  'auth/logout',
  async (_arg, { dispatch, getState, extra }) => {
    if (getState().auth.state !== 'signedIn') {
      return;
    }
    await extra.storage.clear().catch(() => undefined);
    dispatch(eventReceived({ type: 'logoutTapped' }));
  },
);

export default authSlice.reducer;
