import type { Email, PhoneNumber, ProfileName } from '../domain/auth';
import { eventReceived } from '../store/authSlice';
import type { SessionId } from '../store/authState';
import { store } from '../store/store';
import type { AppStore } from '../store/store';

/** Puts a store straight into the signed-in status, for tests that start inside the app. */
export function signIn(target: AppStore = store): void {
  target.dispatch(
    eventReceived({
      type: 'storageFoundSession',
      sessionId: 'test-session' as SessionId,
      email: 'test@example.com' as Email,
      phoneNumber: '+919876543210' as PhoneNumber,
      profileName: 'Tester' as ProfileName,
    }),
  );
}
