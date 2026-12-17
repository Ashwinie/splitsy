module.exports = {
  preset: '@react-native/jest-preset',
  setupFilesAfterEnv: ['<rootDir>/jest.setup.ts'],
  // Redux Toolkit and friends ship ES modules under the "react-native"
  // export condition, so Jest has to transform them like app code.
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native(-community)?|immer|@reduxjs/toolkit|react-redux|redux|redux-thunk|reselect)/)',
  ],
};
