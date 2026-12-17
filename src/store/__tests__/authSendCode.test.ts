import type { Email, PhoneNumber } from '../../domain/auth';
import { createFakeAuthService } from '../../services/authService';
import { createMemoryStorage } from '../../services/sessionStorage';
import { sendCode } from '../authSlice';
import { makeStore } from '../store';

const user = {
  email: 'a@b.co' as Email,
  phoneNumber: '+919876543210' as PhoneNumber,
};
const storage = createMemoryStorage();

describe('sendCode thunk', () => {
  it('moves signedOut -> sendingCode -> otpSent when the server accepts', async () => {
    const store = makeStore(
      { auth: { state: 'signedOut' } },
      { auth: createFakeAuthService(), storage },
    );
    const promise = store.dispatch(sendCode(user));
    expect(store.getState().auth).toEqual({ state: 'sendingCode', ...user });
    await promise;
    expect(store.getState().auth).toEqual({ state: 'otpSent', ...user });
  });

  it('lands on signedOut with an error when the server fails', async () => {
    const store = makeStore(
      { auth: { state: 'signedOut' } },
      { auth: createFakeAuthService({ failSend: true }), storage },
    );
    await store.dispatch(sendCode(user));
    expect(store.getState().auth).toEqual({
      state: 'signedOut',
      error: 'Could not send the code',
    });
  });

  it('does not call the server from a status that would ignore the tap', async () => {
    const auth = createFakeAuthService();
    const spy = jest.spyOn(auth, 'sendCode');
    const store = makeStore(
      { auth: { state: 'restoring' } },
      { auth, storage },
    );
    await store.dispatch(sendCode(user));
    expect(spy).not.toHaveBeenCalled();
    expect(store.getState().auth).toEqual({ state: 'restoring' });
  });
});
