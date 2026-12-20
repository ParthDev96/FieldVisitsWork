import {createFakeApi} from '../src/api/fakeApi';
import type {Visit} from '../src/types/visit';

const visit: Visit = {
  id: 'api-visit',
  shopName: 'Test Shop',
  outcome: 'no_order',
  note: '',
  createdAt: 1,
  syncStatus: 'pending',
  attempts: 0,
  nextRetryAt: null,
  lastError: null,
};

describe('fakeApi', () => {
  it('uses injectable randomness and sleep, and can simulate offline', async () => {
    const sleep = jest.fn(() => Promise.resolve());
    const api = createFakeApi({
      failureRate: 0,
      random: jest.fn().mockReturnValue(0),
      sleep,
    });

    await api.postVisit(visit);
    api.setSimulateOffline(true);

    await expect(api.postVisit({...visit, id: 'offline-visit'})).rejects.toThrow(
      'Network offline',
    );
    expect(sleep).toHaveBeenCalledWith(300);
  });

  it('records a visit before a lost response and succeeds idempotently on retry', async () => {
    const api = createFakeApi({
      failureRate: 0,
      failAfterReceive: true,
      random: () => 0,
      sleep: () => Promise.resolve(),
    });

    await expect(api.postVisit(visit)).rejects.toThrow(
      'Fake API response lost after receive',
    );
    await expect(api.postVisit(visit)).resolves.toBeUndefined();
    expect(api.getReceivedIds()).toEqual(new Set([visit.id]));
  });
});
