import { TriageRecord, SyncStatus } from '../types/triage.types';
import { DatabaseService } from './DatabaseService';
import { MockApiRepository } from './MockApiRepository';

type SyncProgressCallback = (synced: number, total: number) => void;
type SyncCompleteCallback = (successCount: number, failCount: number) => void;

class SyncQueueServiceClass {
  private _isSyncing = false;

  get isSyncing(): boolean {
    return this._isSyncing;
  }

  /**
   * Enqueue a new triage record into local SQLite storage.
   * This is always called first, regardless of connectivity.
   */
  async enqueue(record: TriageRecord): Promise<void> {
    await DatabaseService.saveRecord(record);
  }

  /**
   * Core sync engine — processes all queued/failed records.
   * - Deduplicates concurrent calls via the isSyncing guard.
   * - Marks each record as 'syncing', calls the API, then marks 'synced' or 'failed'.
   * - Never throws — individual record failures are handled gracefully.
   */
  async processQueue(
    onProgress?: SyncProgressCallback,
    onComplete?: SyncCompleteCallback
  ): Promise<{ synced: number; failed: number }> {
    // Guard: prevent concurrent queue processing
    if (this._isSyncing) {
      return { synced: 0, failed: 0 };
    }

    this._isSyncing = true;
    let synced = 0;
    let failed = 0;

    try {
      const pendingRecords = await DatabaseService.getPendingRecords();

      if (pendingRecords.length === 0) {
        return { synced: 0, failed: 0 };
      }

      for (let i = 0; i < pendingRecords.length; i++) {
        const record = pendingRecords[i];

        // Mark as syncing so UI can show progress
        await DatabaseService.updateSyncStatus(record.id, SyncStatus.Syncing);

        try {
          await MockApiRepository.submitTriage(record);
          await DatabaseService.updateSyncStatus(
            record.id,
            SyncStatus.Synced,
            new Date().toISOString()
          );
          synced++;
        } catch (error) {
          // Record failed — will be retried on next sync cycle
          await DatabaseService.updateSyncStatus(record.id, SyncStatus.Failed);
          failed++;
        }

        onProgress?.(i + 1, pendingRecords.length);
      }
    } finally {
      this._isSyncing = false;
      onComplete?.(synced, failed);
    }

    return { synced, failed };
  }

  /**
   * Attempt to submit a single record immediately (when online).
   * Falls back gracefully — record stays queued if submission fails.
   */
  async tryImmediateSync(record: TriageRecord): Promise<boolean> {
    try {
      await DatabaseService.updateSyncStatus(record.id, SyncStatus.Syncing);
      await MockApiRepository.submitTriage(record);
      await DatabaseService.updateSyncStatus(
        record.id,
        SyncStatus.Synced,
        new Date().toISOString()
      );
      return true;
    } catch {
      await DatabaseService.updateSyncStatus(record.id, SyncStatus.Failed);
      return false;
    }
  }
}

// Singleton — one sync engine for the whole app lifetime
export const SyncQueueService = new SyncQueueServiceClass();
