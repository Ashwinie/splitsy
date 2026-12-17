import React, { useEffect } from 'react';
import type { ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { restoreSession } from '../store/authSlice';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { selectAuth } from '../store/selectors';
import { colors } from '../theme';
import LoginContainer from './LoginContainer';
import NameScreen from './NameScreen';

/** Shows the screen that matches the login status; the app itself only when signed in. */
export default function AuthGate({
  children,
}: {
  readonly children: ReactNode;
}) {
  const dispatch = useAppDispatch();
  const auth = useAppSelector(selectAuth);

  useEffect(() => {
    dispatch(restoreSession());
  }, [dispatch]);

  switch (auth.state) {
    case 'restoring':
      return (
        <View testID="restoring" style={styles.center}>
          <ActivityIndicator color={colors.primary} />
        </View>
      );
    case 'signedOut':
    case 'sendingCode':
    case 'otpSent':
    case 'verifying':
      return <LoginContainer />;
    case 'needsName':
    case 'savingName':
      return <NameScreen />;
    case 'signedIn':
      return <>{children}</>;
    default: {
      const unhandled: never = auth;
      return unhandled;
    }
  }
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
