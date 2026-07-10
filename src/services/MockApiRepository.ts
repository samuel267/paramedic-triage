import { TriageRecord } from '../types/triage.types';

// Toggle this to simulate network failures during demo/testing
export let FORCE_FAILURE = false;

export const setForceFailure = (value: boolean) => {
  FORCE_FAILURE = value;
};

export interface ApiResponse {
  success: boolean;
  serverId: string;
  timestamp: string;
}

export const MockApiRepository = {
  /**
   * Simulates POST /api/v1/triage
   * - Introduces a 2-second artificial delay (mimics real network latency)
   * - Randomly fails 20% of the time when FORCE_FAILURE is false
   * - Always fails when FORCE_FAILURE is true
   */
  async submitTriage(record: TriageRecord): Promise<ApiResponse> {
    // Artificial 2-second network delay
    await new Promise((resolve) => setTimeout(resolve, 2000));

    // Simulate network failure
    if (FORCE_FAILURE) {
      throw new Error('Network failure: FORCE_FAILURE is enabled');
    }

    // 20% random failure rate to prove retry logic works
    if (Math.random() < 0.2) {
      throw new Error('Network error: Request timeout (simulated)');
    }

    return {
      success: true,
      serverId: `srv_${record.id.slice(0, 8)}`,
      timestamp: new Date().toISOString(),
    };
  },
};
