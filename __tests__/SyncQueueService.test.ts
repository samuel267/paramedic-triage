import { SyncQueueService } from '../src/services/SyncQueueService';
import { DatabaseService } from '../src/services/DatabaseService';
import { MockApiRepository, setForceFailure } from '../src/services/MockApiRepository';
import { TriageRecord, TriageStatus, SyncStatus } from '../src/types/triage.types';

// Mock both dependencies
jest.mock('../src/services/DatabaseService');
jest.mock('../src/services/MockApiRepository');

const mockRecord: TriageRecord = {
  id: 'sync-test-001',
  patientName: 'Jane Smith',
  conditionDescription: 'Trauma from road accident',
  priorityLevel: 2,
  status: TriageStatus.Pending,
  syncStatus: SyncStatus.Queued,
  createdAt: new Date().toISOString(),
};

const mockRecordFailed: TriageRecord = {
  ...mockRecord,
  id: 'sync-test-002',
  syncStatus: SyncStatus.Failed,
};

describe('SyncQueueService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // Reset the isSyncing guard between tests
    (SyncQueueService as any)._isSyncing = false;

    (DatabaseService.getPendingRecords as jest.Mock).mockResolvedValue([mockRecord]);
    (DatabaseService.saveRecord as jest.Mock).mockResolvedValue(undefined);
    (DatabaseService.updateSyncStatus as jest.Mock).mockResolvedValue(undefined);
    (DatabaseService.getPendingCount as jest.Mock).mockResolvedValue(0);
    (MockApiRepository.submitTriage as jest.Mock).mockResolvedValue({
      success: true,
      serverId: 'srv_abc123',
      timestamp: new Date().toISOString(),
    });
  });

  test('enqueue saves the record to the database', async () => {
    await SyncQueueService.enqueue(mockRecord);
    expect(DatabaseService.saveRecord).toHaveBeenCalledWith(mockRecord);
  });

  test('processQueue calls API for each pending record', async () => {
    await SyncQueueService.processQueue();
    expect(MockApiRepository.submitTriage).toHaveBeenCalledWith(mockRecord);
  });

  test('processQueue marks record as synced on API success', async () => {
    await SyncQueueService.processQueue();
    expect(DatabaseService.updateSyncStatus).toHaveBeenCalledWith(
      mockRecord.id,
      SyncStatus.Synced,
      expect.any(String)
    );
  });

  test('processQueue marks record as failed on API error', async () => {
    (MockApiRepository.submitTriage as jest.Mock).mockRejectedValue(
      new Error('Network timeout')
    );
    await SyncQueueService.processQueue();
    expect(DatabaseService.updateSyncStatus).toHaveBeenCalledWith(
      mockRecord.id,
      SyncStatus.Failed
    );
  });

  test('processQueue returns correct synced/failed counts', async () => {
    const result = await SyncQueueService.processQueue();
    expect(result.synced).toBe(1);
    expect(result.failed).toBe(0);
  });

  test('processQueue handles mixed success and failure records', async () => {
    (DatabaseService.getPendingRecords as jest.Mock).mockResolvedValue([
      mockRecord,
      mockRecordFailed,
    ]);
    (MockApiRepository.submitTriage as jest.Mock)
      .mockResolvedValueOnce({ success: true, serverId: 'srv_1', timestamp: '' })
      .mockRejectedValueOnce(new Error('Timeout'));

    const result = await SyncQueueService.processQueue();
    expect(result.synced).toBe(1);
    expect(result.failed).toBe(1);
  });

  test('concurrent processQueue calls are deduplicated by isSyncing guard', async () => {
    // Slow down the API to let the second call arrive while first is running
    (MockApiRepository.submitTriage as jest.Mock).mockImplementation(
      () => new Promise((res) => setTimeout(() => res({ success: true, serverId: '', timestamp: '' }), 50))
    );

    const [result1, result2] = await Promise.all([
      SyncQueueService.processQueue(),
      SyncQueueService.processQueue(), // should be ignored
    ]);

    // Only one run should have processed records
    expect(MockApiRepository.submitTriage).toHaveBeenCalledTimes(1);
    expect(result2).toEqual({ synced: 0, failed: 0 });
  });

  test('processQueue returns early with no records when queue is empty', async () => {
    (DatabaseService.getPendingRecords as jest.Mock).mockResolvedValue([]);
    const result = await SyncQueueService.processQueue();
    expect(result.synced).toBe(0);
    expect(result.failed).toBe(0);
    expect(MockApiRepository.submitTriage).not.toHaveBeenCalled();
  });
});
