import React from 'react';
import { render, screen, userEvent } from '@testing-library/react-native';
import App from '../App';
import type { Email, PhoneNumber, ProfileName } from '../src/domain/auth';
import { createFakeAuthService } from '../src/services/authService';
import { createMemoryStorage } from '../src/services/sessionStorage';
import type { SessionId } from '../src/store/authState';
import { makeStore } from '../src/store/store';

function setup() {
  const storage = createMemoryStorage();
  const auth = createFakeAuthService();
  const appStore = makeStore(undefined, { auth, storage });
  return { storage, auth, appStore };
}

async function signInAsNewUser(user: ReturnType<typeof userEvent.setup>) {
  await user.type(await screen.findByLabelText('Email'), 'asha@example.com');
  await user.type(screen.getByLabelText('Phone number'), '9876543210');
  await user.press(screen.getByRole('button', { name: 'Send code' }));
  await user.type(await screen.findByLabelText('Verification code'), '123456');
  await user.press(screen.getByRole('button', { name: 'Verify' }));
  await user.type(await screen.findByLabelText('Your name'), 'Asha');
  await user.press(screen.getByRole('button', { name: 'Continue' }));
}

test('a new user logs in, names themselves, reaches home, then logs out', async () => {
  const user = userEvent.setup();
  const { appStore, storage } = setup();
  await render(<App appStore={appStore} />);

  await signInAsNewUser(user);
  expect(
    await screen.findByRole('button', { name: 'Add expense' }),
  ).toBeOnTheScreen();
  await expect(storage.load()).resolves.toMatchObject({ profileName: 'Asha' });

  await user.press(screen.getByRole('button', { name: 'Log out' }));
  expect(await screen.findByLabelText('Email')).toBeOnTheScreen();
  await expect(storage.load()).resolves.toBeNull();
});

test('a saved session skips the login screen on launch', async () => {
  const { appStore, storage } = setup();
  await storage.save({
    sessionId: 's1' as SessionId,
    email: 'asha@example.com' as Email,
    phoneNumber: '+919876543210' as PhoneNumber,
    profileName: 'Asha' as ProfileName,
  });
  await render(<App appStore={appStore} />);

  expect(
    await screen.findByRole('button', { name: 'Add expense' }),
  ).toBeOnTheScreen();
  expect(screen.queryByLabelText('Email')).not.toBeOnTheScreen();
});

test('a wrong code shows an error and keeps the drawer open', async () => {
  const user = userEvent.setup();
  const { appStore } = setup();
  await render(<App appStore={appStore} />);

  await user.type(await screen.findByLabelText('Email'), 'asha@example.com');
  await user.type(screen.getByLabelText('Phone number'), '9876543210');
  await user.press(screen.getByRole('button', { name: 'Send code' }));
  await user.type(await screen.findByLabelText('Verification code'), '000000');
  await user.press(screen.getByRole('button', { name: 'Verify' }));

  expect(await screen.findByText('That code is not right')).toBeOnTheScreen();
  expect(screen.getByLabelText('Verification code')).toBeOnTheScreen();
});

test('bad email and phone show errors without sending a code', async () => {
  const user = userEvent.setup();
  const { appStore, auth } = setup();
  const spy = jest.spyOn(auth, 'sendCode');
  await render(<App appStore={appStore} />);

  await user.type(await screen.findByLabelText('Email'), 'nope');
  await user.type(screen.getByLabelText('Phone number'), '123');
  await user.press(screen.getByRole('button', { name: 'Send code' }));

  expect(screen.getByText('Enter a valid email')).toBeOnTheScreen();
  expect(
    screen.getByText('Enter a valid 10-digit mobile number'),
  ).toBeOnTheScreen();
  expect(spy).not.toHaveBeenCalled();
});
