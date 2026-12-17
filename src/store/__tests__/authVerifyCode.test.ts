import type { Email, Otp, PhoneNumber, ProfileName } from '../../domain/auth';
import { createFakeAuthService } from '../../services/authService';
import { createMemoryStorage } from '../../services/sessionStorage';
import { verifyCode } from '../authSlice';
import type { AuthState } from '../authState';
import { makeStore } from '../store';

const user = {
  email: 'a@b.co' as Email,
  phoneNumber: '+919876543210' as PhoneNumber,
};
const asha = 'Asha' as ProfileName;
const good = '123456' as Otp;
const otpSent: AuthState = { state: 'otpSent', ...user };

describe('verifyCode thunk', () => {
  it('signs a known user in and saves the session', async () => {
    const storage = createMemoryStorage();
    const auth = createFakeAuthService({
      knownUsers: new Map([[user.email, asha]]),
    });
    const store = makeStore({ auth: otpSent }, { auth, storage });
    const promise = store.dispatch(verifyCode(good));
    expect(store.getState().auth).toEqual({ state: 'verifying', ...user });
    await promise;
    expect(store.getState().auth).toMatchObject({
      state: 'signedIn',
      ...user,
      profileName: asha,
    });
    await expect(storage.load()).resolves.toMatchObject({
      ...user,
      profileName: asha,
    });
  });

  it('sends a new user to the name step without saving a session', async () => {
    const storage = createMemoryStorage();
    const store = makeStore(
      { auth: otpSent },
      { auth: createFakeAuthService(), storage },
    );
    await store.dispatch(verifyCode(good));
    expect(store.getState().auth.state).toBe('needsName');
    await expect(storage.load()).resolves.toBeNull();
  });

  it('goes back to otpSent with an error on a wrong code', async () => {
    const store = makeStore(
      { auth: otpSent },
      { auth: createFakeAuthService(), storage: createMemoryStorage() },
    );
    await store.dispatch(verifyCode('000000' as Otp));
    expect(store.getState().auth).toEqual({
      state: 'otpSent',
      ...user,
      error: 'That code is not right',
    });
  });

  it('treats a network failure like a rejected code', async () => {
    const auth = createFakeAuthService();
    jest.spyOn(auth, 'verifyCode').mockRejectedValue(new Error('offline'));
    const store = makeStore(
      { auth: otpSent },
      { auth, storage: createMemoryStorage() },
    );
    await store.dispatch(verifyCode(good));
    expect(store.getState().auth).toEqual({
      state: 'otpSent',
      ...user,
      error: 'Could not check the code',
    });
  });

  it('still signs in when saving the session fails', async () => {
    const storage = createMemoryStorage();
    jest.spyOn(storage, 'save').mockRejectedValue(new Error('disk'));
    const auth = createFakeAuthService({
      knownUsers: new Map([[user.email, asha]]),
    });
    const store = makeStore({ auth: otpSent }, { auth, storage });
    await store.dispatch(verifyCode(good));
    expect(store.getState().auth.state).toBe('signedIn');
  });

  it('does nothing outside otpSent', async () => {
    const auth = createFakeAuthService();
    const spy = jest.spyOn(auth, 'verifyCode');
    const store = makeStore(
      { auth: { state: 'signedOut' } },
      { auth, storage: createMemoryStorage() },
    );
    await store.dispatch(verifyCode(good));
    expect(spy).not.toHaveBeenCalled();
    expect(store.getState().auth).toEqual({ state: 'signedOut' });
  });
});
