import { combineReducers, configureStore } from '@reduxjs/toolkit';
import { createFakeAuthService } from '../services/authService';
import { createMemoryStorage } from '../services/sessionStorage';
import auth, { type AuthDeps } from './authSlice';
import expenses from './expensesSlice';
import payments from './paymentsSlice';

const rootReducer = combineReducers({ expenses, payments, auth });

export type RootState = ReturnType<typeof rootReducer>;

/** Until a backend and Keychain exist: a fake server and in-memory storage. */
const defaultDeps = (): AuthDeps => ({
  auth: createFakeAuthService(),
  storage: createMemoryStorage(),
});

/**
 * A factory, so tests can build a fresh store with preloaded state and fake
 * services. Thunks receive `deps` as their `extra` argument.
 */
export const makeStore = (
  preloadedState?: Partial<RootState>,
  deps: AuthDeps = defaultDeps(),
) =>
  configureStore({
    reducer: rootReducer,
    preloadedState,
    middleware: getDefaultMiddleware =>
      getDefaultMiddleware({ thunk: { extraArgument: deps } }),
  });

export type AppStore = ReturnType<typeof makeStore>;
export type AppDispatch = AppStore['dispatch'];

export const store = makeStore();
