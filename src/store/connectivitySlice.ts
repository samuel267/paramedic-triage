import { createSlice, PayloadAction } from '@reduxjs/toolkit';

interface ConnectivityState {
  isOnline: boolean;
  isSyncing: boolean;
  pendingCount: number;
  lastSyncedAt: string | null;
  syncProgress: { current: number; total: number } | null;
}

const initialState: ConnectivityState = {
  isOnline: true,
  isSyncing: false,
  pendingCount: 0,
  lastSyncedAt: null,
  syncProgress: null,
};

const connectivitySlice = createSlice({
  name: 'connectivity',
  initialState,
  reducers: {
    setIsOnline(state, action: PayloadAction<boolean>) {
      state.isOnline = action.payload;
    },
    setIsSyncing(state, action: PayloadAction<boolean>) {
      state.isSyncing = action.payload;
    },
    setPendingCount(state, action: PayloadAction<number>) {
      state.pendingCount = action.payload;
    },
    setSyncProgress(state, action: PayloadAction<{ current: number; total: number } | null>) {
      state.syncProgress = action.payload;
    },
    setLastSyncedAt(state, action: PayloadAction<string>) {
      state.lastSyncedAt = action.payload;
    },
    syncCompleted(state, action: PayloadAction<{ pendingCount: number }>) {
      state.isSyncing = false;
      state.syncProgress = null;
      state.pendingCount = action.payload.pendingCount;
      state.lastSyncedAt = new Date().toISOString();
    },
  },
});

export const {
  setIsOnline,
  setIsSyncing,
  setPendingCount,
  setSyncProgress,
  setLastSyncedAt,
  syncCompleted,
} = connectivitySlice.actions;

export default connectivitySlice.reducer;
