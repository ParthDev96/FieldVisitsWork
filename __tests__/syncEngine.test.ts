import {InMemoryVisitStore} from '../src/storage/visitStore';
import {backoff} from '../src/sync/backoff';
import {createSyncEngine} from '../src/sync/syncEngine';
import type {Visit} from '../src/types/visit';

const makeVisit = (id: string, overrides: Partial<Visit> = {}): Visit => ({
  id,
  shopName: `Shop ${id}`,
  outcome: 'order_placed',
  note: '',
  createdAt: 1,
  syncStatus: 'pending',
  attempts: 0,
  nextRetryAt: null,
  lastError: null,
  ...overrides,
});

const setup = (api: {postVisit(visit: Visit): Promise<void>}, now = 1000) => {
  const store = new InMemoryVisitStore();
  const engine = createSyncEngine({store, api, now: () => now});
  return {store, engine};
};

describe('createSyncEngine', () => {
  it('moves a pending visit to synced on success', async () => {
    const api = {postVisit: jest.fn().mockResolvedValue(undefined)};
    const {store, engine} = setup(api);
    await store.upsert(makeVisit('success'));

    await engine.syncPending();

    await expect(store.getAll()).resolves.toEqual([
      expect.objectContaining({
        id: 'success',
        syncStatus: 'synced',
        nextRetryAt: null,
        lastError: null,
      }),
    ]);
    expect(api.postVisit).toHaveBeenCalledTimes(1);
  });

  it('marks a failure with incremented attempts and retry metadata', async () => {
    const api = {postVisit: jest.fn().mockRejectedValue(new Error('server down'))};
    const {store, engine} = setup(api, 2000);
    await store.upsert(makeVisit('failure'));

    await engine.syncPending();

    await expect(store.getAll()).resolves.toEqual([
      expect.objectContaining({
        id: 'failure',
        syncStatus: 'failed',
        attempts: 1,
        nextRetryAt: 2000 + backoff(1),
        lastError: 'server down',
      }),
    ]);
  });

  it('does not retry before nextRetryAt but retries after it', async () => {
    const api = {postVisit: jest.fn().mockResolvedValue(undefined)};
    let now = 5000;
    const store = new InMemoryVisitStore();
    const engine = createSyncEngine({store, api, now: () => now});
    await store.upsert(
      makeVisit('scheduled', {
        syncStatus: 'failed',
        attempts: 1,
        nextRetryAt: 6000,
        lastError: 'temporary',
      }),
    );

    await engine.syncPending();
    expect(api.postVisit).not.toHaveBeenCalled();

    now = 6000;
    await engine.syncPending();
    expect(api.postVisit).toHaveBeenCalledTimes(1);
  });

  it('succeeds after multiple API failures', async () => {
    const api = {
      postVisit: jest
        .fn()
        .mockRejectedValueOnce(new Error('failure 1'))
        .mockRejectedValueOnce(new Error('failure 2'))
        .mockResolvedValue(undefined),
    };
    let now = 1000;
    const store = new InMemoryVisitStore();
    const engine = createSyncEngine({store, api, now: () => now});
    await store.upsert(makeVisit('eventual'));

    await engine.syncPending();
    now += backoff(1);
    await engine.syncPending();
    now += backoff(2);
    await engine.syncPending();

    await expect(store.getAll()).resolves.toEqual([
      expect.objectContaining({
        id: 'eventual',
        syncStatus: 'synced',
        attempts: 2,
      }),
    ]);
  });

  it('shares the in-flight promise so concurrent calls send once', async () => {
    let resolveRequest: (() => void) | undefined;
    const request = new Promise<void>(resolve => {
      resolveRequest = resolve;
    });
    const api = {postVisit: jest.fn(() => request)};
    const {store, engine} = setup(api);
    await store.upsert(makeVisit('concurrent'));

    const first = engine.syncPending();
    const second = engine.syncPending();
    while (api.postVisit.mock.calls.length === 0) {
      await Promise.resolve();
    }
    resolveRequest?.();
    await Promise.all([first, second]);

    expect(api.postVisit).toHaveBeenCalledTimes(1);
    await expect(store.getAll()).resolves.toEqual([
      expect.objectContaining({id: 'concurrent', syncStatus: 'synced'}),
    ]);
  });

  it('recovers visits left in syncing state', async () => {
    const api = {postVisit: jest.fn().mockResolvedValue(undefined)};
    const {store, engine} = setup(api);
    await store.upsert(makeVisit('stuck', {syncStatus: 'syncing'}));

    await engine.recoverStuck();

    await expect(store.getAll()).resolves.toEqual([
      expect.objectContaining({id: 'stuck', syncStatus: 'pending'}),
    ]);
  });

});
