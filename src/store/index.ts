import { configureStore } from '@reduxjs/toolkit';
import triageReducer from './triageSlice';
import connectivityReducer from './connectivitySlice';

export const store = configureStore({
  reducer: {
    triage: triageReducer,
    connectivity: connectivityReducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
