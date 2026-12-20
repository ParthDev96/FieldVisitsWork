import type { Visit } from '../types/visit';

export type FakeApi = {
  postVisit(visit: Visit): Promise<void>;
  setSimulateOffline(isOffline: boolean): void;
  getReceivedIds(): ReadonlySet<string>;
};

export type FakeApiOptions = {
  failureRate?: number;
  failAfterReceive?: boolean;
  random?: () => number;
  sleep?: (milliseconds: number) => Promise<void>;
};

const DEFAULT_FAILURE_RATE = 0.3;
const MIN_LATENCY_MS = 300;
const MAX_LATENCY_MS = 1500;

const defaultSleep = (milliseconds: number): Promise<void> =>
  new Promise(resolve => setTimeout(resolve, milliseconds));

const normalizeRandom = (value: number): number =>
  Math.min(1, Math.max(0, value));

export const createFakeApi = (options: FakeApiOptions = {}): FakeApi => {
  const failureRate = options.failureRate ?? DEFAULT_FAILURE_RATE;
  const failAfterReceive = options.failAfterReceive ?? false;
  const random = options.random ?? Math.random;
  const sleep = options.sleep ?? defaultSleep;
  const receivedIds = new Set<string>();
  const failedAfterReceiveIds = new Set<string>();
  let simulateOffline = false;

  return {
    async postVisit(visit: Visit): Promise<void> {
      if (simulateOffline) {
        throw new Error('Network offline');
      }

      if (receivedIds.has(visit.id)) {
        return;
      }

      const latency =
        MIN_LATENCY_MS +
        Math.floor(
          normalizeRandom(random()) * (MAX_LATENCY_MS - MIN_LATENCY_MS + 1),
        );
      await sleep(latency);

      if (normalizeRandom(random()) < failureRate) {
        throw new Error('Fake API request failed');
      }

      receivedIds.add(visit.id);

      if (failAfterReceive && !failedAfterReceiveIds.has(visit.id)) {
        failedAfterReceiveIds.add(visit.id);
        throw new Error('Fake API response lost after receive');
      }
    },
    setSimulateOffline(isOffline: boolean): void {
      simulateOffline = isOffline;
    },
    getReceivedIds(): ReadonlySet<string> {
      return new Set(receivedIds);
    },
  };
};

export const fakeApi = createFakeApi();
