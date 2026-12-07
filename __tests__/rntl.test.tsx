import React from 'react';
import { Text } from 'react-native';
import { render, screen } from '@testing-library/react-native';

test('React Native Testing Library is wired up', async () => {
  await render(<Text>Splitsy</Text>);
  expect(screen.getByText('Splitsy')).toBeOnTheScreen();
});
