import { Platform } from 'react-native';
import { TriageRecord, SyncStatus } from '../types/triage.types';

// ─────────────────────────────────────────────
//  Web implementation — IndexedDB via localStorage shim
// ─────────────────────────────────────────────
const WEB_STORAGE_KEY = 'paramedic_triage_records';

function webGetAll(): TriageRecord[] {
  try {
    const raw = localStorage.getItem(WEB_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function webSave(records: TriageRecord[]): void {
  localStorage.setItem(WEB_STORAGE_KEY, JSON.stringify(records));
}

const WebDatabaseService = {
  async initDB(): Promise<void> {
    // No-op on web — localStorage is always available
  },
  async saveRecord(record: TriageRecord): Promise<void> {
    const records = webGetAll();
    records.unshift(record);
    webSave(records);
  },
  async getPendingRecords(): Promise<TriageRecord[]> {
    return webGetAll().filter(
      (r) => r.syncStatus === SyncStatus.Queued || r.syncStatus === SyncStatus.Failed
    );
  },
  async getAllRecords(): Promise<TriageRecord[]> {
    return webGetAll();
  },
  async updateSyncStatus(id: string, syncStatus: SyncStatus, syncedAt?: string): Promise<void> {
    const records = webGetAll();
    const idx = records.findIndex((r) => r.id === id);
    if (idx !== -1) {
      records[idx] = { ...records[idx], syncStatus, syncedAt: syncedAt ?? records[idx].syncedAt };
      webSave(records);
    }
  },
  async getPendingCount(): Promise<number> {
    return webGetAll().filter(
      (r) => r.syncStatus === SyncStatus.Queued || r.syncStatus === SyncStatus.Failed
    ).length;
  },
  async clearAll(): Promise<void> {
    localStorage.removeItem(WEB_STORAGE_KEY);
  },
};

// ─────────────────────────────────────────────
//  Native implementation — expo-sqlite
// ─────────────────────────────────────────────
import type * as SQLiteType from 'expo-sqlite';

let SQLite: typeof SQLiteType | null = null;
let db: SQLiteType.SQLiteDatabase | null = null;

async function getNativeDb(): Promise<SQLiteType.SQLiteDatabase> {
  if (!SQLite) {
    SQLite = require('expo-sqlite');
  }
  if (!db) {
    db = await SQLite!.openDatabaseAsync('paramedic_triage.db');
  }
  return db;
}

const NativeDatabaseService = {
  async initDB(): Promise<void> {
    const database = await getNativeDb();
    await database.execAsync(`
      CREATE TABLE IF NOT EXISTS triage_records (
        id TEXT PRIMARY KEY NOT NULL,
        patientName TEXT NOT NULL,
        conditionDescription TEXT NOT NULL,
        priorityLevel INTEGER NOT NULL,
        status TEXT NOT NULL,
        syncStatus TEXT NOT NULL DEFAULT 'queued',
        createdAt TEXT NOT NULL,
        syncedAt TEXT
      );
    `);
  },
  async saveRecord(record: TriageRecord): Promise<void> {
    const database = await getNativeDb();
    await database.runAsync(
      `INSERT INTO triage_records
        (id, patientName, conditionDescription, priorityLevel, status, syncStatus, createdAt, syncedAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        record.id,
        record.patientName,
        record.conditionDescription,
        record.priorityLevel,
        record.status,
        record.syncStatus,
        record.createdAt,
        record.syncedAt ?? null,
      ]
    );
  },
  async getPendingRecords(): Promise<TriageRecord[]> {
    const database = await getNativeDb();
    return database.getAllAsync<TriageRecord>(
      `SELECT * FROM triage_records WHERE syncStatus IN ('queued', 'failed') ORDER BY createdAt ASC`
    );
  },
  async getAllRecords(): Promise<TriageRecord[]> {
    const database = await getNativeDb();
    return database.getAllAsync<TriageRecord>(
      `SELECT * FROM triage_records ORDER BY createdAt DESC`
    );
  },
  async updateSyncStatus(id: string, syncStatus: SyncStatus, syncedAt?: string): Promise<void> {
    const database = await getNativeDb();
    await database.runAsync(
      `UPDATE triage_records SET syncStatus = ?, syncedAt = ? WHERE id = ?`,
      [syncStatus, syncedAt ?? null, id]
    );
  },
  async getPendingCount(): Promise<number> {
    const database = await getNativeDb();
    const result = await database.getFirstAsync<{ count: number }>(
      `SELECT COUNT(*) as count FROM triage_records WHERE syncStatus IN ('queued', 'failed')`
    );
    return result?.count ?? 0;
  },
  async clearAll(): Promise<void> {
    const database = await getNativeDb();
    await database.runAsync(`DELETE FROM triage_records`);
  },
};

// ─────────────────────────────────────────────
//  Export the right implementation per platform
// ─────────────────────────────────────────────
export const DatabaseService = Platform.OS === 'web'
  ? WebDatabaseService
  : NativeDatabaseService;
