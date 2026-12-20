export const VISIT_OUTCOMES = [
  'order_placed',
  'no_order',
  'follow_up',
  'shop_closed',
] as const;

export type VisitOutcome = (typeof VISIT_OUTCOMES)[number];

export type SyncStatus = 'pending' | 'syncing' | 'synced' | 'failed';

export type Visit = {
  id: string;
  shopName: string;
  outcome: VisitOutcome;
  note: string;
  createdAt: number;
  syncStatus: SyncStatus;
  attempts: number;
  nextRetryAt: number | null;
  lastError: string | null;
};

export type VisitPatch = Partial<Omit<Visit, 'id'>>;
