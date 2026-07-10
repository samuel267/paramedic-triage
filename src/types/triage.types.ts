export enum TriageStatus {
  Pending = 'Pending',
  InTransit = 'In-Transit',
}

export enum SyncStatus {
  Queued = 'queued',
  Syncing = 'syncing',
  Synced = 'synced',
  Failed = 'failed',
}

export interface TriageRecord {
  id: string;
  patientName: string;
  conditionDescription: string;
  priorityLevel: 1 | 2 | 3 | 4 | 5;
  status: TriageStatus;
  syncStatus: SyncStatus;
  createdAt: string;
  syncedAt?: string;
}

export interface TriageFormData {
  patientName: string;
  conditionDescription: string;
  priorityLevel: 1 | 2 | 3 | 4 | 5;
  status: TriageStatus;
}
