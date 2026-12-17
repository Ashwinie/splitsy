import { useState } from 'react';
import { Pressable, StatusBar, StyleSheet, Text } from 'react-native';
import { Provider } from 'react-redux';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import AddExpenseScreen from './src/screens/AddExpenseScreen';
import AuthGate from './src/screens/AuthGate';
import HomeScreen from './src/screens/HomeScreen';
import { logout } from './src/store/authSlice';
import { expenseAdded } from './src/store/expensesSlice';
import { useAppDispatch, useAppSelector } from './src/store/hooks';
import { selectCouple, selectNextId } from './src/store/selectors';
import { store } from './src/store/store';
import type { AppStore } from './src/store/store';
import { colors, spacing } from './src/theme';

type ScreenName = 'home' | 'add';

function Root() {
  const [screen, setScreen] = useState<ScreenName>('home');
  const dispatch = useAppDispatch();
  const couple = useAppSelector(selectCouple);
  const nextId = useAppSelector(selectNextId);

  if (!couple) {
    return null; // the auth gate only renders this when signed in
  }

  if (screen === 'home') {
    return (
      <HomeScreen
        onAdd={() => setScreen('add')}
        onLogout={() => dispatch(logout())}
      />
    );
  }

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Back"
        onPress={() => setScreen('home')}
        style={styles.back}
      >
        <Text style={styles.backText}>‹ Back</Text>
      </Pressable>
      <AddExpenseScreen
        couple={couple}
        nextId={nextId}
        onSubmit={expense => {
          dispatch(expenseAdded(expense));
          setScreen('home');
        }}
      />
    </>
  );
}

function App({ appStore = store }: { readonly appStore?: AppStore }) {
  return (
    <Provider store={appStore}>
      <SafeAreaProvider>
        <StatusBar barStyle="dark-content" />
        <SafeAreaView style={styles.container}>
          <AuthGate>
            <Root />
          </AuthGate>
        </SafeAreaView>
      </SafeAreaProvider>
    </Provider>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  back: { paddingHorizontal: spacing.lg, paddingTop: spacing.md },
  backText: { fontSize: 16, fontWeight: '600', color: colors.primary },
});

export default App;
