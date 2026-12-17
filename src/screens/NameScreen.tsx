import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Field from '../components/Field';
import PrimaryButton from '../components/PrimaryButton';
import { validateProfileName } from '../domain/auth';
import { saveName } from '../store/authSlice';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { selectAuth } from '../store/selectors';
import { colors, spacing } from '../theme';

/** Shown once, to a new user, right after their code is accepted. */
export default function NameScreen() {
  const dispatch = useAppDispatch();
  const auth = useAppSelector(selectAuth);
  const [name, setName] = useState('');
  const [localError, setLocalError] = useState<string | undefined>();

  const saving = auth.state === 'savingName';
  const serverError = auth.state === 'needsName' ? auth.error : undefined;

  const submit = () => {
    const valid = validateProfileName(name);
    if (!valid) {
      setLocalError('Enter your name (2–50 letters)');
      return;
    }
    setLocalError(undefined);
    dispatch(saveName(valid));
  };

  return (
    <View style={styles.container}>
      <View style={styles.brand}>
        <Text style={styles.title}>Welcome</Text>
        <Text style={styles.tagline}>What should we call you?</Text>
      </View>
      <Field
        label="Your name"
        value={name}
        onChangeText={value => {
          setName(value);
          setLocalError(undefined);
        }}
        error={localError ?? serverError}
        placeholder="Asha"
        autoCapitalize="words"
        autoComplete="name"
        textContentType="name"
      />
      <PrimaryButton label="Continue" onPress={submit} loading={saving} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    padding: spacing.lg,
    gap: spacing.lg,
    backgroundColor: colors.background,
  },
  brand: { gap: spacing.xs },
  title: { fontSize: 34, fontWeight: '800', color: colors.primary },
  tagline: { fontSize: 16, color: colors.inkMuted },
});
