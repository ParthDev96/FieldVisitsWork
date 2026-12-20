import type { VisitStore } from '../storage/visitStore';
import type { Visit } from '../types/visit';
import { backoff } from './backoff';

export type SyncApi = {
  postVisit(visit: Visit): Promise<void>;
};

export type SyncEngineOptions = {
  store: VisitStore;
  api: SyncApi;
  now: () => number;
};

export type SyncEngine = {
  syncPending(): Promise<void>;
  recoverStuck(): Promise<void>;
};

const errorMessage = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

export const createSyncEngine = ({
  store,
  api,
  now,
}: SyncEngineOptions): SyncEngine => {
  let inFlight: Promise<void> | null = null;

  const syncPendingRun = async (): Promise<void> => {
    const currentTime = now();
    const visits = await store.getAll();
    const eligibleVisits = visits.filter(
      visit =>
        visit.syncStatus === 'pending' ||
        (visit.syncStatus === 'failed' &&
          visit.nextRetryAt !== null &&
          visit.nextRetryAt <= currentTime),
    );

    for (const visit of eligibleVisits) {
      await store.update(visit.id, { syncStatus: 'syncing' });

      try {
        await api.postVisit(visit);
        await store.update(visit.id, {
          syncStatus: 'synced',
          nextRetryAt: null,
          lastError: null,
        });
      } catch (error) {
        const attempts = visit.attempts + 1;
        await store.update(visit.id, {
          syncStatus: 'failed',
          attempts,
          nextRetryAt: now() + backoff(attempts),
          lastError: errorMessage(error),
        });
      }
    }
  };

  const syncPending = (): Promise<void> => {
    if (inFlight) {
      return inFlight;
    }

    const run = syncPendingRun();
    inFlight = run.finally(() => {
      inFlight = null;
    });
    return inFlight;
  };

  const recoverStuck = async (): Promise<void> => {
    const visits = await store.getAll();
    await Promise.all(
      visits
        .filter(visit => visit.syncStatus === 'syncing')
        .map(visit => store.update(visit.id, { syncStatus: 'pending' })),
    );
  };

  return { syncPending, recoverStuck };
};
