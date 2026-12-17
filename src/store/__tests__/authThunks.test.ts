import { toPaise } from '../../domain/types';
import type { Email, Otp, PhoneNumber, ProfileName } from '../../domain/auth';
import { expenseAdded } from '../expensesSlice';
import { paymentRecorded } from '../paymentsSlice';
import { selectVisibleExpenses } from '../selectors';
import { createFakeAuthService } from '../../services/authService';
import { createMemoryStorage } from '../../services/sessionStorage';
import {
  logout,
  restoreSession,
  resendCode,
  saveName,
  sendCode,
  verifyCode,
} from '../authSlice';
import type { AuthState, SessionId } from '../authState';
import { makeStore } from '../store';

const user = {
  email: 'a@b.co' as Email,
  phoneNumber: '+919876543210' as PhoneNumber,
};
const asha = 'Asha' as ProfileName;
const sessionId = 's1' as SessionId;
const saved = { sessionId, ...user, profileName: asha };
const signedIn: AuthState = { state: 'signedIn', ...saved };

describe('restoreSession', () => {
  it('signs in from a saved session', async () => {
    const storage = createMemoryStorage();
    await storage.save(saved);
    const store = makeStore(undefined, {
      auth: createFakeAuthService(),
      storage,
    });
    await store.dispatch(restoreSession());
    expect(store.getState().auth).toEqual(signedIn);
  });

  it('lands on signedOut when nothing is saved', async () => {
    const store = makeStore(undefined, {
      auth: createFakeAuthService(),
      storage: createMemoryStorage(),
    });
    await store.dispatch(restoreSession());
    expect(store.getState().auth).toEqual({ state: 'signedOut' });
  });

  it('treats a storage error as nothing saved', async () => {
    const storage = createMemoryStorage();
    jest.spyOn(storage, 'load').mockRejectedValue(new Error('disk'));
    const store = makeStore(undefined, {
      auth: createFakeAuthService(),
      storage,
    });
    await store.dispatch(restoreSession());
    expect(store.getState().auth).toEqual({ state: 'signedOut' });
  });

  it('does nothing once past restoring', async () => {
    const storage = createMemoryStorage();
    const spy = jest.spyOn(storage, 'load');
    const store = makeStore(
      { auth: signedIn },
      { auth: createFakeAuthService(), storage },
    );
    await store.dispatch(restoreSession());
    expect(spy).not.toHaveBeenCalled();
  });
});

describe('resendCode', () => {
  const otpSent: AuthState = { state: 'otpSent', ...user };

  it('goes back through sendingCode to otpSent', async () => {
    const store = makeStore(
      { auth: otpSent },
      { auth: createFakeAuthService(), storage: createMemoryStorage() },
    );
    const promise = store.dispatch(resendCode());
    expect(store.getState().auth).toEqual({ state: 'sendingCode', ...user });
    await promise;
    expect(store.getState().auth).toEqual(otpSent);
  });

  it('lands on signedOut with an error when sending fails', async () => {
    const store = makeStore(
      { auth: otpSent },
      {
        auth: createFakeAuthService({ failSend: true }),
        storage: createMemoryStorage(),
      },
    );
    await store.dispatch(resendCode());
    expect(store.getState().auth).toEqual({
      state: 'signedOut',
      error: 'Could not send the code',
    });
  });

  it('does nothing outside otpSent', async () => {
    const auth = createFakeAuthService();
    const spy = jest.spyOn(auth, 'sendCode');
    const store = makeStore(
      { auth: { state: 'signedOut' } },
      { auth, storage: createMemoryStorage() },
    );
    await store.dispatch(resendCode());
    expect(spy).not.toHaveBeenCalled();
  });
});

describe('saveName', () => {
  const needsName: AuthState = { state: 'needsName', sessionId };

  async function newUserAtNameStep() {
    const storage = createMemoryStorage();
    const auth = createFakeAuthService();
    const store = makeStore(
      { auth: { state: 'otpSent', ...user } },
      { auth, storage },
    );
    await store.dispatch(verifyCode('123456' as Otp));
    return { store, storage, auth };
  }

  it('signs in and saves the session once the name is saved', async () => {
    const { store, storage } = await newUserAtNameStep();
    expect(store.getState().auth.state).toBe('needsName');
    await store.dispatch(saveName(asha));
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

  it('goes back to needsName with an error when saving fails', async () => {
    const store = makeStore(
      { auth: needsName },
      {
        auth: createFakeAuthService({ failSaveName: true }),
        storage: createMemoryStorage(),
      },
    );
    await store.dispatch(saveName(asha));
    expect(store.getState().auth).toEqual({
      state: 'needsName',
      sessionId,
      error: 'Could not save your name',
    });
  });

  it('still signs in when saving the session fails', async () => {
    const { store, storage } = await newUserAtNameStep();
    jest.spyOn(storage, 'save').mockRejectedValue(new Error('disk'));
    await store.dispatch(saveName(asha));
    expect(store.getState().auth.state).toBe('signedIn');
  });

  it('does nothing outside needsName', async () => {
    const auth = createFakeAuthService();
    const spy = jest.spyOn(auth, 'saveName');
    const store = makeStore(
      { auth: signedIn },
      { auth, storage: createMemoryStorage() },
    );
    await store.dispatch(saveName(asha));
    expect(spy).not.toHaveBeenCalled();
  });
});

describe('logout', () => {
  it('clears the saved session and signs out', async () => {
    const storage = createMemoryStorage();
    await storage.save(saved);
    const store = makeStore(
      { auth: signedIn },
      { auth: createFakeAuthService(), storage },
    );
    await store.dispatch(logout());
    expect(store.getState().auth).toEqual({ state: 'signedOut' });
    await expect(storage.load()).resolves.toBeNull();
  });

  it('signs out even if clearing fails', async () => {
    const storage = createMemoryStorage();
    jest.spyOn(storage, 'clear').mockRejectedValue(new Error('disk'));
    const store = makeStore(
      { auth: signedIn },
      { auth: createFakeAuthService(), storage },
    );
    await store.dispatch(logout());
    expect(store.getState().auth).toEqual({ state: 'signedOut' });
  });

  it('does nothing when not signed in', async () => {
    const storage = createMemoryStorage();
    const spy = jest.spyOn(storage, 'clear');
    const store = makeStore(
      { auth: { state: 'signedOut' } },
      { auth: createFakeAuthService(), storage },
    );
    await store.dispatch(logout());
    expect(spy).not.toHaveBeenCalled();
  });
});

describe('logout clears the previous user’s data', () => {
  const rent = {
    id: 1,
    paidBy: user.email,
    amountSpent: toPaise(240000),
    category: 'Rent',
    notes: '',
    createdAt: '2026-12-07',
    visibleToPartner: true,
    scope: 'shared',
    split: { kind: 'equal' },
  } as const;

  it('empties expenses and payments when the user signs out', async () => {
    const store = makeStore(
      { auth: signedIn },
      { auth: createFakeAuthService(), storage: createMemoryStorage() },
    );
    store.dispatch(expenseAdded(rent));
    store.dispatch(
      paymentRecorded({
        id: 2,
        from: user.email,
        to: user.email,
        amount: toPaise(100),
        createdAt: '2026-12-07',
      }),
    );
    await store.dispatch(logout());
    expect(store.getState().auth).toEqual({ state: 'signedOut' });
    expect(store.getState().expenses.items).toEqual([]);
    expect(store.getState().payments.items).toEqual([]);
  });

  it('shows the next account on the device nothing from the last one', async () => {
    const deps = {
      auth: createFakeAuthService(),
      storage: createMemoryStorage(),
    };
    const store = makeStore({ auth: signedIn }, deps);
    store.dispatch(expenseAdded(rent));
    await store.dispatch(logout());

    // a different person signs in on the same device
    await store.dispatch(
      sendCode({
        email: 'other@splitsy.test' as Email,
        phoneNumber: user.phoneNumber,
      }),
    );
    await store.dispatch(verifyCode('123456' as Otp));
    await store.dispatch(saveName('Other' as ProfileName));

    expect(store.getState().auth.state).toBe('signedIn');
    expect(selectVisibleExpenses(store.getState())).toEqual([]);
  });

  it('keeps the data when a logout tap is ignored', async () => {
    const store = makeStore(
      { auth: { state: 'signedOut' } },
      { auth: createFakeAuthService(), storage: createMemoryStorage() },
    );
    store.dispatch(expenseAdded(rent));
    await store.dispatch(logout());
    expect(store.getState().expenses.items).toHaveLength(1);
  });
});

describe('full login flow', () => {
  it('runs a new user from signedOut to signedIn, then survives a relaunch', async () => {
    const storage = createMemoryStorage();
    const auth = createFakeAuthService();
    const store = makeStore(
      { auth: { state: 'signedOut' } },
      { auth, storage },
    );
    await store.dispatch(sendCode(user));
    await store.dispatch(verifyCode('123456' as Otp));
    await store.dispatch(saveName(asha));
    expect(store.getState().auth.state).toBe('signedIn');

    const relaunched = makeStore(undefined, { auth, storage });
    await relaunched.dispatch(restoreSession());
    expect(relaunched.getState().auth).toMatchObject({
      state: 'signedIn',
      ...user,
      profileName: asha,
    });
  });
});
