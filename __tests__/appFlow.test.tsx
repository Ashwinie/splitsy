import React from 'react';
import { render, screen, userEvent } from '@testing-library/react-native';
import App from '../App';
import { signIn } from '../src/testUtils/signIn';

beforeEach(() => {
  signIn();
});

test('adding a shared expense updates the list and the balance', async () => {
  const user = userEvent.setup();
  await render(<App />);

  expect(screen.getByText('All settled up')).toBeOnTheScreen();

  await user.press(screen.getByRole('button', { name: 'Add expense' }));
  await user.type(screen.getByLabelText('Amount'), '2400');
  await user.type(screen.getByLabelText('Category'), 'Dinner');
  await user.press(screen.getByRole('button', { name: 'Save expense' }));

  expect(screen.getByText('Dinner')).toBeOnTheScreen();
  // the row amount and the month total both show ₹2,400
  expect(screen.getAllByText('₹2,400')).toHaveLength(2);
  expect(screen.getByText('Your partner owes you ₹1,200')).toBeOnTheScreen();
});

test('a personal expense does not change the balance', async () => {
  const user = userEvent.setup();
  await render(<App />);

  await user.press(screen.getByRole('button', { name: 'Add expense' }));
  await user.press(screen.getByRole('button', { name: 'Personal' }));
  await user.type(screen.getByLabelText('Amount'), '150');
  await user.type(screen.getByLabelText('Category'), 'Coffee');
  await user.press(screen.getByRole('button', { name: 'Save expense' }));

  expect(screen.getByText('Coffee')).toBeOnTheScreen();
  expect(screen.getByText('Your partner owes you ₹1,200')).toBeOnTheScreen();
});
