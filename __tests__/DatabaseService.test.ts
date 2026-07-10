import { DatabaseService } from '../src/services/DatabaseService';
import { TriageRecord, TriageStatus, SyncStatus } from '../src/types/triage.types';
import { Platform } from 'react-native';

const mockRecord1: TriageRecord = {
  id: 'db-test-001',
  patientName: 'John Doe',
  conditionDescription: 'Chest pain',
  priorityLevel: 1,
  status: TriageStatus.Pending,
  syncStatus: SyncStatus.Queued,
  createdAt: '2026-07-10T12:00:00Z',
};

const mockRecord2: TriageRecord = {
  id: 'db-test-002',
  patientName: 'Jane Smith',
  conditionDescription: 'Ankle sprain',
  priorityLevel: 4,
  status: TriageStatus.InTransit,
  syncStatus: SyncStatus.Synced,
  createdAt: '2026-07-10T13:00:00Z',
};

describe('DatabaseService (Web vs Native)', () => {
  beforeEach(async () => {
    // Clear storage before each test
    await DatabaseService.clearAll();
  });

  if (Platform.OS === 'web') {
    test('Web implementation: saves and retrieves pending records', async () => {
      await DatabaseService.saveRecord(mockRecord1);
      await DatabaseService.saveRecord(mockRecord2);

      const pending = await DatabaseService.getPendingRecords();
      expect(pending.length).toBe(1);
      expect(pending[0].id).toBe(mockRecord1.id);

      const count = await DatabaseService.getPendingCount();
      expect(count).toBe(1);

      const all = await DatabaseService.getAllRecords();
      expect(all.length).toBe(2);
    });

    test('Web implementation: updates sync status', async () => {
      await DatabaseService.saveRecord(mockRecord1);
      
      let pendingCount = await DatabaseService.getPendingCount();
      expect(pendingCount).toBe(1);

      const syncedAt = new Date().toISOString();
      await DatabaseService.updateSyncStatus(mockRecord1.id, SyncStatus.Synced, syncedAt);

      pendingCount = await DatabaseService.getPendingCount();
      expect(pendingCount).toBe(0);

      const all = await DatabaseService.getAllRecords();
      expect(all[0].syncStatus).toBe(SyncStatus.Synced);
      expect(all[0].syncedAt).toBe(syncedAt);
    });
  } else {
    // Native (SQLite) Tests
    test('Native implementation: calls SQLite insert and query methods', async () => {
      // Get the mocked database instance from our mock
      const sqliteMock = require('expo-sqlite');
      const dbMock = await sqliteMock.openDatabaseAsync();

      await DatabaseService.saveRecord(mockRecord1);

      expect(dbMock.runAsync).toHaveBeenCalledWith(
        expect.stringContaining('INSERT INTO triage_records'),
        expect.arrayContaining([mockRecord1.id, mockRecord1.patientName])
      );
    });

    test('Native implementation: fetches pending records via SQL select query', async () => {
      const sqliteMock = require('expo-sqlite');
      const dbMock = await sqliteMock.openDatabaseAsync();
      dbMock.getAllAsync.mockResolvedValueOnce([mockRecord1]);

      const pending = await DatabaseService.getPendingRecords();
      expect(dbMock.getAllAsync).toHaveBeenCalledWith(
        expect.stringContaining("WHERE syncStatus IN ('queued', 'failed')")
      );
      expect(pending).toEqual([mockRecord1]);
    });

    test('Native implementation: updates sync status via SQL update query', async () => {
      const sqliteMock = require('expo-sqlite');
      const dbMock = await sqliteMock.openDatabaseAsync();

      const syncedAt = new Date().toISOString();
      await DatabaseService.updateSyncStatus(mockRecord1.id, SyncStatus.Synced, syncedAt);

      expect(dbMock.runAsync).toHaveBeenCalledWith(
        expect.stringContaining('UPDATE triage_records SET syncStatus = ?, syncedAt = ? WHERE id = ?'),
        [SyncStatus.Synced, syncedAt, mockRecord1.id]
      );
    });
  }
});
