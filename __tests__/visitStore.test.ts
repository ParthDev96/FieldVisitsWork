import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  createAsyncStorageVisitStore,
  InMemoryVisitStore,
} from '../src/storage/visitStore';
import type {Visit} from '../src/types/visit';

const makeVisit = (id: string, createdAt = 1): Visit => ({
  id,
  shopName: `Shop ${id}`,
  outcome: 'order_placed',
  note: '',
  createdAt,
  syncStatus: 'pending',
  attempts: 0,
  nextRetryAt: null,
  lastError: null,
});

describe('VisitStore', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it('serializes concurrent upserts and updates without losing visits', async () => {
    const store = createAsyncStorageVisitStore();
    const visits = Array.from({length: 5}, (_, index) => makeVisit(`${index}`));

    await Promise.all([
      store.upsert(visits[0]),
      store.upsert(visits[1]),
      store.upsert(visits[2]),
      store.update(visits[0].id, {syncStatus: 'synced'}),
      store.update(visits[1].id, {attempts: 2}),
      store.update(visits[2].id, {lastError: 'temporary failure'}),
    ]);

    const stored = await store.getAll();

    expect(stored).toHaveLength(3);
    expect(stored).toEqual(
      expect.arrayContaining([
        expect.objectContaining({id: '0', syncStatus: 'synced'}),
        expect.objectContaining({id: '1', attempts: 2}),
        expect.objectContaining({id: '2', lastError: 'temporary failure'}),
      ]),
    );
  });

  it('notifies subscribers after every write and supports unsubscribe', async () => {
    const store = new InMemoryVisitStore();
    const listener = jest.fn();
    const unsubscribe = store.subscribe(listener);
    const visit = makeVisit('subscribed');

    await store.upsert(visit);
    await store.update(visit.id, {syncStatus: 'synced'});
    unsubscribe();
    await store.update(visit.id, {attempts: 1});

    expect(listener).toHaveBeenCalledTimes(2);
  });

  it('persists visits across new AsyncStorage store instances', async () => {
    const firstStore = createAsyncStorageVisitStore();
    const visit = makeVisit('persisted', 123);

    await firstStore.upsert(visit);

    const restartedStore = createAsyncStorageVisitStore();

    await expect(restartedStore.getAll()).resolves.toEqual([visit]);
  });
});
