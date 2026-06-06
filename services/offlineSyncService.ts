import NetInfo from "@react-native-community/netinfo";

import {
  getPendingQueue,
  markQueueItemFailed,
  markQueueItemSynced,
  pendingSyncCount
} from "@/lib/database";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import type { SyncQueueItem } from "@/types/finance";

export type SyncState = {
  isSyncing: boolean;
  pendingCount: number;
  lastSyncedAt: string | null;
  lastError: string | null;
};

type Listener = (state: SyncState) => void;

const state: SyncState = {
  isSyncing: false,
  pendingCount: 0,
  lastSyncedAt: null,
  lastError: null
};

const listeners = new Set<Listener>();
let syncTimer: ReturnType<typeof setTimeout> | null = null;

function emit(next: Partial<SyncState>): void {
  Object.assign(state, next);
  listeners.forEach((listener) => listener({ ...state }));
}

function tablePayload(item: SyncQueueItem): Record<string, unknown> {
  const payload = JSON.parse(item.payload) as Record<string, unknown>;
  const base = {
    id: payload.id,
    user_id: payload.userId ?? null,
    created_at: payload.createdAt,
    updated_at: payload.updatedAt,
    deleted_at: payload.deletedAt ?? null
  };

  if (item.entity === "transactions") {
    return {
      ...base,
      category_id: payload.categoryId ?? null,
      type: payload.type,
      amount: payload.amount,
      note: payload.note ?? null,
      occurred_at: payload.occurredAt
    };
  }

  if (item.entity === "categories") {
    return {
      ...base,
      name: payload.name,
      type: payload.type,
      color: payload.color,
      icon: payload.icon
    };
  }

  if (item.entity === "budgets") {
    return {
      ...base,
      category_id: payload.categoryId ?? null,
      name: payload.name,
      limit_amount: payload.limitAmount,
      period: payload.period,
      starts_at: payload.startsAt,
      ends_at: payload.endsAt ?? null
    };
  }

  return {
    ...base,
    name: payload.name,
    target_amount: payload.targetAmount,
    current_amount: payload.currentAmount,
    target_date: payload.targetDate ?? null
  };
}

async function pushItem(item: SyncQueueItem): Promise<void> {
  if (item.operation === "delete") {
    const { error } = await supabase
      .from(item.entity)
      .update({ deleted_at: new Date().toISOString() })
      .eq("id", item.entityId);
    if (error) {
      throw error;
    }
    return;
  }

  const { error } = await supabase.from(item.entity).upsert(tablePayload(item), {
    onConflict: "id"
  });
  if (error) {
    throw error;
  }
}

export const offlineSyncService = {
  subscribe(listener: Listener): () => void {
    listeners.add(listener);
    listener({ ...state });
    return () => listeners.delete(listener);
  },

  async refreshPendingCount(): Promise<number> {
    const count = await pendingSyncCount();
    emit({ pendingCount: count });
    return count;
  },

  scheduleSync(delayMs = 1500): void {
    if (syncTimer) {
      clearTimeout(syncTimer);
    }
    syncTimer = setTimeout(() => {
      void this.syncNow();
    }, delayMs);
  },

  start(): () => void {
    void this.refreshPendingCount();
    const unsubscribe = NetInfo.addEventListener((network) => {
      if (network.isConnected && network.isInternetReachable !== false) {
        this.scheduleSync(500);
      }
    });
    this.scheduleSync(1000);
    return () => {
      unsubscribe();
      if (syncTimer) {
        clearTimeout(syncTimer);
      }
    };
  },

  async syncNow(): Promise<SyncState> {
    if (state.isSyncing) {
      return { ...state };
    }

    const network = await NetInfo.fetch();
    if (!network.isConnected || network.isInternetReachable === false || !isSupabaseConfigured) {
      await this.refreshPendingCount();
      return { ...state };
    }

    emit({ isSyncing: true, lastError: null });

    try {
      const queue = await getPendingQueue();
      for (const item of queue) {
        try {
          await pushItem(item);
          await markQueueItemSynced(item);
        } catch (error) {
          await markQueueItemFailed(item.id, error instanceof Error ? error.message : "Sync failed");
        }
      }

      const pendingCountValue = await pendingSyncCount();
      emit({
        isSyncing: false,
        pendingCount: pendingCountValue,
        lastSyncedAt: new Date().toISOString(),
        lastError: null
      });
    } catch (error) {
      emit({
        isSyncing: false,
        lastError: error instanceof Error ? error.message : "Sync failed"
      });
    }

    return { ...state };
  }
};
