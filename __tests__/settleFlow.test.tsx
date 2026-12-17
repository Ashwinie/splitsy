import React from 'react';
import { Alert } from 'react-native';
import type { AlertButton } from 'react-native';
import { act, render, screen, userEvent } from '@testing-library/react-native';
import App from '../App';
import { signIn } from '../src/testUtils/signIn';

beforeEach(() => {
  signIn();
});

const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});

test('add a shared expense, then settle it', async () => {
  const user = userEvent.setup();
  await render(<App />);

  await user.press(screen.getByRole('button', { name: 'Add expense' }));
  await user.type(screen.getByLabelText('Amount'), '2400');
  await user.type(screen.getByLabelText('Category'), 'Dinner');
  await user.press(screen.getByRole('button', { name: 'Save expense' }));
  expect(screen.getByText('Your partner owes you ₹1,200')).toBeOnTheScreen();

  await user.press(screen.getByRole('button', { name: 'Settle' }));
  const buttons: AlertButton[] = alertSpy.mock.calls[0]?.[2] ?? [];
  await act(async () => {
    buttons.find(b => b.text === 'Settle')?.onPress?.();
  });

  expect(screen.getByText('All settled up')).toBeOnTheScreen();
  expect(screen.getByText('Dinner')).toBeOnTheScreen();
  expect(screen.getByText('Settlement')).toBeOnTheScreen();
});
