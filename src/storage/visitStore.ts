import AsyncStorage from '@react-native-async-storage/async-storage';

import type { Visit, VisitPatch } from '../types/visit';

export type StoreListener = () => void;

export interface VisitStore {
  getAll(): Promise<Visit[]>;
  upsert(visit: Visit): Promise<void>;
  update(id: string, patch: VisitPatch): Promise<void>;
  subscribe(listener: StoreListener): () => void;
}

const STORAGE_KEY = '@field-visits/visits';

type WriteOperation = () => Promise<void>;

const cloneVisits = (visits: Visit[]): Visit[] =>
  visits.map(visit => ({ ...visit }));

const parseVisits = (value: string | null): Visit[] => {
  if (!value) {
    return [];
  }

  try {
    const parsed: unknown = JSON.parse(value);
    return Array.isArray(parsed) ? (parsed as Visit[]) : [];
  } catch {
    return [];
  }
};

class AsyncStorageVisitStore implements VisitStore {
  private writeQueue: Promise<void> = Promise.resolve();
  private readonly listeners = new Set<StoreListener>();

  async getAll(): Promise<Visit[]> {
    return cloneVisits(parseVisits(await AsyncStorage.getItem(STORAGE_KEY)));
  }

  upsert(visit: Visit): Promise<void> {
    return this.enqueueWrite(async () => {
      const visits = await this.getAll();
      const index = visits.findIndex(existing => existing.id === visit.id);

      if (index === -1) {
        visits.push({ ...visit });
      } else {
        visits[index] = { ...visit };
      }

      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(visits));
    });
  }

  update(id: string, patch: VisitPatch): Promise<void> {
    return this.enqueueWrite(async () => {
      const visits = await this.getAll();
      const index = visits.findIndex(visit => visit.id === id);

      if (index === -1) {
        return;
      }

      visits[index] = { ...visits[index], ...patch };
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(visits));
    });
  }

  subscribe(listener: StoreListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private enqueueWrite(operation: WriteOperation): Promise<void> {
    const write = this.writeQueue.then(operation).then(() => {
      this.listeners.forEach(listener => listener());
    });

    this.writeQueue = write.catch(() => undefined);
    return write;
  }
}

export class InMemoryVisitStore implements VisitStore {
  private visits: Visit[] = [];
  private writeQueue: Promise<void> = Promise.resolve();
  private readonly listeners = new Set<StoreListener>();

  async getAll(): Promise<Visit[]> {
    return cloneVisits(this.visits);
  }

  upsert(visit: Visit): Promise<void> {
    return this.enqueueWrite(async () => {
      const index = this.visits.findIndex(existing => existing.id === visit.id);

      if (index === -1) {
        this.visits.push({ ...visit });
      } else {
        this.visits[index] = { ...visit };
      }
    });
  }

  update(id: string, patch: VisitPatch): Promise<void> {
    return this.enqueueWrite(async () => {
      const index = this.visits.findIndex(visit => visit.id === id);

      if (index !== -1) {
        this.visits[index] = { ...this.visits[index], ...patch };
      }
    });
  }

  subscribe(listener: StoreListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private enqueueWrite(operation: WriteOperation): Promise<void> {
    const write = this.writeQueue.then(operation).then(() => {
      this.listeners.forEach(listener => listener());
    });

    this.writeQueue = write.catch(() => undefined);
    return write;
  }
}

export const createAsyncStorageVisitStore = (): VisitStore =>
  new AsyncStorageVisitStore();
