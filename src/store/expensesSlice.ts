import { createSlice } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';
import type { Expense } from '../domain/types';
import { eventReceived } from './authSlice';

export interface ExpensesState {
  readonly items: readonly Expense[];
}

const initialState: ExpensesState = { items: [] };

const expensesSlice = createSlice({
  name: 'expenses',
  initialState,
  reducers: {
    expenseAdded(state, action: PayloadAction<Expense>) {
      state.items.push(action.payload);
    },
  },
  extraReducers: builder => {
    // Anyone can sign in on this device next, so nothing of the last user stays.
    builder.addCase(eventReceived, (state, action) =>
      action.payload.type === 'logoutTapped' ? initialState : state,
    );
  },
});

export const { expenseAdded } = expensesSlice.actions;
export default expensesSlice.reducer;
