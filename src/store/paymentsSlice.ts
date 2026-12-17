import { createSlice } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';
import type { Payment } from '../domain/types';
import { eventReceived } from './authSlice';

export interface PaymentsState {
  readonly items: readonly Payment[];
}

const initialState: PaymentsState = { items: [] };

const paymentsSlice = createSlice({
  name: 'payments',
  initialState,
  reducers: {
    paymentRecorded(state, action: PayloadAction<Payment>) {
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

export const { paymentRecorded } = paymentsSlice.actions;
export default paymentsSlice.reducer;
