import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { TriageRecord, TriageFormData, TriageStatus, SyncStatus } from '../types/triage.types';
import { SyncQueueService } from '../services/SyncQueueService';
import { DatabaseService } from '../services/DatabaseService';
import {
  setIsSyncing,
  setPendingCount,
  setSyncProgress,
  syncCompleted,
} from './connectivitySlice';

// Custom platform-safe ID generator (replaces crypto-dependent uuidv4 in React Native)
const generateId = (): string => {
  return 'rec_' + Date.now().toString(36) + '_' + Math.random().toString(36).substring(2, 9);
};

interface TriageState {
  records: TriageRecord[];
  isSubmitting: boolean;
  lastSubmittedId: string | null;
  submitError: string | null;
  submissionFeedback: 'idle' | 'saved_locally' | 'synced' | 'error';
}

const initialState: TriageState = {
  records: [],
  isSubmitting: false,
  lastSubmittedId: null,
  submitError: null,
  submissionFeedback: 'idle',
};

/**
 * Async thunk: submit a triage form.
 * 1. Builds a full TriageRecord with UUID and timestamp
 * 2. Enqueues it to SQLite (always, regardless of connectivity)
 * 3. If online: attempts immediate sync
 * 4. Dispatches connectivity state updates throughout
 */
export const submitTriage = createAsyncThunk(
  'triage/submit',
  async (
    { formData, isOnline }: { formData: TriageFormData; isOnline: boolean },
    { dispatch }
  ) => {
    const record: TriageRecord = {
      id: generateId(),
      patientName: formData.patientName.trim(),
      conditionDescription: formData.conditionDescription.trim(),
      priorityLevel: formData.priorityLevel,
      status: formData.status,
      syncStatus: SyncStatus.Queued,
      createdAt: new Date().toISOString(),
    };

    // Always persist locally first — this must never fail
    await SyncQueueService.enqueue(record);

    if (isOnline) {
      // Attempt immediate upload
      const success = await SyncQueueService.tryImmediateSync(record);
      const pendingCount = await DatabaseService.getPendingCount();
      dispatch(setPendingCount(pendingCount));
      return { record, savedLocally: !success, synced: success };
    }

    // Offline — record is saved locally, will sync later
    const pendingCount = await DatabaseService.getPendingCount();
    dispatch(setPendingCount(pendingCount));
    return { record, savedLocally: true, synced: false };
  }
);

/**
 * Async thunk: process the full sync queue.
 * Called by the network listener when connectivity is restored.
 */
export const processSyncQueue = createAsyncThunk(
  'triage/processQueue',
  async (_, { dispatch }) => {
    dispatch(setIsSyncing(true));

    const result = await SyncQueueService.processQueue(
      (current, total) => {
        dispatch(setSyncProgress({ current, total }));
      },
      async () => {
        const pendingCount = await DatabaseService.getPendingCount();
        dispatch(syncCompleted({ pendingCount }));
      }
    );

    return result;
  }
);

/**
 * Async thunk: load all records from SQLite on app start.
 */
export const loadRecords = createAsyncThunk('triage/loadRecords', async () => {
  const records = await DatabaseService.getAllRecords();
  const pendingCount = await DatabaseService.getPendingCount();
  return { records, pendingCount };
});

const triageSlice = createSlice({
  name: 'triage',
  initialState,
  reducers: {
    clearSubmissionFeedback(state) {
      state.submissionFeedback = 'idle';
      state.submitError = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // submitTriage
      .addCase(submitTriage.pending, (state) => {
        state.isSubmitting = true;
        state.submitError = null;
        state.submissionFeedback = 'idle';
      })
      .addCase(submitTriage.fulfilled, (state, action) => {
        state.isSubmitting = false;
        state.lastSubmittedId = action.payload.record.id;
        state.records.unshift(action.payload.record);
        state.submissionFeedback = action.payload.synced ? 'synced' : 'saved_locally';
      })
      .addCase(submitTriage.rejected, (state, action) => {
        state.isSubmitting = false;
        state.submitError = action.error.message ?? 'Submission failed';
        state.submissionFeedback = 'error';
      })
      // loadRecords
      .addCase(loadRecords.fulfilled, (state, action) => {
        state.records = action.payload.records;
      });
  },
});

export const { clearSubmissionFeedback } = triageSlice.actions;
export default triageSlice.reducer;
