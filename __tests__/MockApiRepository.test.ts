import { MockApiRepository, setForceFailure, FORCE_FAILURE } from '../src/services/MockApiRepository';
import { TriageRecord, TriageStatus, SyncStatus } from '../src/types/triage.types';

const mockRecord: TriageRecord = {
  id: 'test-record-001',
  patientName: 'John Doe',
  conditionDescription: 'Severe chest pain, suspected cardiac event',
  priorityLevel: 1,
  status: TriageStatus.InTransit,
  syncStatus: SyncStatus.Queued,
  createdAt: new Date().toISOString(),
};

describe('MockApiRepository', () => {
  beforeEach(() => {
    setForceFailure(false);
    jest.spyOn(global, 'setTimeout').mockImplementation((cb: any) => {
      cb();
      return 0 as any;
    });
    // Override Math.random to always return success (no random failure)
    jest.spyOn(Math, 'random').mockReturnValue(0.5);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('returns a successful response with serverId when FORCE_FAILURE is false', async () => {
    const response = await MockApiRepository.submitTriage(mockRecord);
    expect(response.success).toBe(true);
    expect(response.serverId).toContain('srv_');
    expect(response.timestamp).toBeDefined();
  });

  test('serverId is derived from the record id', async () => {
    const response = await MockApiRepository.submitTriage(mockRecord);
    expect(response.serverId).toBe('srv_test-rec');
  });

  test('throws an error when FORCE_FAILURE is enabled', async () => {
    setForceFailure(true);
    await expect(MockApiRepository.submitTriage(mockRecord)).rejects.toThrow(
      'Network failure: FORCE_FAILURE is enabled'
    );
  });

  test('FORCE_FAILURE flag can be toggled off after being set', async () => {
    setForceFailure(true);
    setForceFailure(false);
    const response = await MockApiRepository.submitTriage(mockRecord);
    expect(response.success).toBe(true);
  });

  test('throws when Math.random simulates a random network failure', async () => {
    jest.spyOn(Math, 'random').mockReturnValue(0.1); // < 0.2 threshold = failure
    await expect(MockApiRepository.submitTriage(mockRecord)).rejects.toThrow(
      'Network error: Request timeout (simulated)'
    );
  });
});
