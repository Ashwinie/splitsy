// SafeAreaProvider renders nothing in Jest until a native event arrives,
// so use the mock the library ships for tests.
jest.mock(
  'react-native-safe-area-context',
  () => require('react-native-safe-area-context/jest/mock').default,
);
