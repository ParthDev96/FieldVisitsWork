import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { AppState, type AppStateStatus } from 'react-native';
import NetInfo from '@react-native-community/netinfo';
import { v4 as uuidv4 } from 'uuid';

import { fakeApi } from '../api/fakeApi';
import {
  createAsyncStorageVisitStore,
  type VisitStore,
} from '../storage/visitStore';
import { createSyncEngine } from '../sync/syncEngine';
import type { Visit } from '../types/visit';

const store: VisitStore = createAsyncStorageVisitStore();
const syncEngine = createSyncEngine({ store, api: fakeApi, now: Date.now });

type NewVisit = Pick<Visit, 'shopName' | 'outcome' | 'note'>;
type VisitsContextValue = {
  visits: Visit[];
  isLoading: boolean;
  isOnline: boolean;
  isSimulateOffline: boolean;
  unsyncedCount: number;
  addVisit(input: NewVisit): Promise<void>;
  refresh(): Promise<void>;
  setSimulateOffline(isOffline: boolean): void;
};

const VisitsContext = createContext<VisitsContextValue | undefined>(undefined);

export function VisitsProvider({ children }: { children: React.ReactNode }) {
  const [visits, setVisits] = useState<Visit[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isOnline, setIsOnline] = useState(true);
  const [isSimulateOffline, setIsSimulateOffline] = useState(false);

  useEffect(() => {
    let mounted = true;
    const loadVisits = async () => {
      const nextVisits = await store.getAll();
      if (mounted) {
        setVisits(nextVisits);
        setIsLoading(false);
      }
    };
    const sync = () => {
      syncEngine.syncPending().catch(() => undefined);
    };
    const unsubscribeStore = store.subscribe(() => {
      loadVisits().catch(() => undefined);
    });
    const unsubscribeNetInfo = NetInfo.addEventListener(state => {
      const online = state.isConnected !== false;
      setIsOnline(online);
      if (online) sync();
    });
    const appStateSubscription = AppState.addEventListener(
      'change',
      (state: AppStateStatus) => {
        if (state === 'active') sync();
      },
    );
    const interval = setInterval(sync, 15000);
    NetInfo.fetch().then(state => {
      if (mounted) setIsOnline(state.isConnected !== false);
    });
    loadVisits()
      .then(() => syncEngine.recoverStuck())
      .then(() => syncEngine.syncPending())
      .catch(() => undefined);
    return () => {
      mounted = false;
      unsubscribeStore();
      unsubscribeNetInfo();
      appStateSubscription.remove();
      clearInterval(interval);
    };
  }, []);

  const addVisit = useCallback(async (input: NewVisit) => {
    await store.upsert({
      id: uuidv4(),
      shopName: input.shopName.trim(),
      outcome: input.outcome,
      note: input.note.trim(),
      createdAt: Date.now(),
      syncStatus: 'pending',
      attempts: 0,
      nextRetryAt: null,
      lastError: null,
    });
    // await syncEngine.syncPending();
    syncEngine.syncPending().catch(() => undefined);
  }, []);

  const refresh = useCallback(async () => {
    await syncEngine.syncPending();
    setVisits(await store.getAll());
  }, []);

  const setSimulateOffline = useCallback((offline: boolean) => {
    fakeApi.setSimulateOffline(offline);
    setIsSimulateOffline(offline);
    if (!offline) syncEngine.syncPending().catch(() => undefined);
  }, []);

  const value = useMemo(
    () => ({
      visits,
      isLoading,
      isOnline: isOnline && !isSimulateOffline,
      isSimulateOffline,
      unsyncedCount: visits.filter(visit => visit.syncStatus !== 'synced')
        .length,
      addVisit,
      refresh,
      setSimulateOffline,
    }),
    [
      addVisit,
      isLoading,
      isOnline,
      isSimulateOffline,
      refresh,
      setSimulateOffline,
      visits,
    ],
  );

  return (
    <VisitsContext.Provider value={value}>{children}</VisitsContext.Provider>
  );
}

export const useVisits = (): VisitsContextValue => {
  const context = useContext(VisitsContext);
  if (!context) throw new Error('useVisits must be used inside VisitsProvider');
  return context;
};

export const outcomeLabels = {
  order_placed: 'Order placed',
  no_order: 'No order',
  follow_up: 'Follow-up',
  shop_closed: 'Shop closed',
} as const;
