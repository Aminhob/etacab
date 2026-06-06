import { create } from "zustand";

import {
  createTransactionLocal,
  deleteRecordLocal,
  loadFinanceSnapshot,
  upsertCategoryLocal,
  upsertBudgetLocal,
  upsertSavingsGoalLocal
} from "@/lib/database";
import { offlineSyncService, type SyncState } from "@/services/offlineSyncService";
import type { Budget, Category, SavingsGoal, Transaction } from "@/types/finance";

type TransactionInput = Pick<Transaction, "type" | "amount" | "categoryId" | "note" | "occurredAt">;
type CategoryInput = Pick<Category, "id" | "name" | "type" | "color" | "icon">;
type BudgetInput = Pick<Budget, "id" | "categoryId" | "name" | "limitAmount" | "period" | "startsAt" | "endsAt">;
type SavingsGoalInput = Pick<SavingsGoal, "id" | "name" | "targetAmount" | "currentAmount" | "targetDate">;

interface FinanceState {
  transactions: Transaction[];
  categories: Category[];
  budgets: Budget[];
  savingsGoals: SavingsGoal[];
  sync: SyncState;
  isHydrated: boolean;
  error: string | null;
  hydrate: () => Promise<void>;
  addTransaction: (input: TransactionInput) => Promise<void>;
  saveCategory: (input: CategoryInput) => Promise<void>;
  saveBudget: (input: BudgetInput) => Promise<void>;
  saveSavingsGoal: (input: SavingsGoalInput) => Promise<void>;
  deleteCategory: (id: string) => Promise<void>;
  deleteTransaction: (id: string) => Promise<void>;
  deleteBudget: (id: string) => Promise<void>;
  deleteSavingsGoal: (id: string) => Promise<void>;
  syncNow: () => Promise<void>;
}

let syncUnsubscribe: (() => void) | null = null;

export const useFinanceStore = create<FinanceState>((set, get) => ({
  transactions: [],
  categories: [],
  budgets: [],
  savingsGoals: [],
  sync: {
    isSyncing: false,
    pendingCount: 0,
    lastSyncedAt: null,
    lastError: null
  },
  isHydrated: false,
  error: null,

  async hydrate() {
    try {
      if (!syncUnsubscribe) {
        syncUnsubscribe = offlineSyncService.subscribe((sync) => set({ sync }));
        offlineSyncService.start();
      }

      const snapshot = await loadFinanceSnapshot();
      set({ ...snapshot, isHydrated: true, error: null });
      await offlineSyncService.refreshPendingCount();
      offlineSyncService.scheduleSync();
    } catch (error) {
      set({ error: error instanceof Error ? error.message : "Could not load local finance data" });
    }
  },

  async addTransaction(input) {
    const transaction = await createTransactionLocal(input, null);
    set((state) => ({
      transactions: [transaction, ...state.transactions],
      error: null
    }));
    await offlineSyncService.refreshPendingCount();
    offlineSyncService.scheduleSync();
  },

  async saveCategory(input) {
    const category = await upsertCategoryLocal(input, null);
    set((state) => ({
      categories: [category, ...state.categories.filter((item) => item.id !== category.id)],
      error: null
    }));
    await offlineSyncService.refreshPendingCount();
    offlineSyncService.scheduleSync();
  },

  async saveBudget(input) {
    const budget = await upsertBudgetLocal(input, null);
    set((state) => ({
      budgets: [budget, ...state.budgets.filter((item) => item.id !== budget.id)],
      error: null
    }));
    await offlineSyncService.refreshPendingCount();
    offlineSyncService.scheduleSync();
  },

  async saveSavingsGoal(input) {
    const goal = await upsertSavingsGoalLocal(input, null);
    set((state) => ({
      savingsGoals: [goal, ...state.savingsGoals.filter((item) => item.id !== goal.id)],
      error: null
    }));
    await offlineSyncService.refreshPendingCount();
    offlineSyncService.scheduleSync();
  },

  async deleteTransaction(id) {
    await deleteRecordLocal("transactions", id);
    set((state) => ({
      transactions: state.transactions.filter((transaction) => transaction.id !== id)
    }));
    await offlineSyncService.refreshPendingCount();
    offlineSyncService.scheduleSync();
  },

  async deleteCategory(id) {
    await deleteRecordLocal("categories", id);
    set((state) => ({
      categories: state.categories.filter((category) => category.id !== id),
      transactions: state.transactions.map((transaction) =>
        transaction.categoryId === id ? { ...transaction, categoryId: null } : transaction
      )
    }));
    await offlineSyncService.refreshPendingCount();
    offlineSyncService.scheduleSync();
  },

  async deleteBudget(id) {
    await deleteRecordLocal("budgets", id);
    set((state) => ({
      budgets: state.budgets.filter((budget) => budget.id !== id)
    }));
    await offlineSyncService.refreshPendingCount();
    offlineSyncService.scheduleSync();
  },

  async deleteSavingsGoal(id) {
    await deleteRecordLocal("savings_goals", id);
    set((state) => ({
      savingsGoals: state.savingsGoals.filter((goal) => goal.id !== id)
    }));
    await offlineSyncService.refreshPendingCount();
    offlineSyncService.scheduleSync();
  },

  async syncNow() {
    const sync = await offlineSyncService.syncNow();
    set({ sync });
    const snapshot = await loadFinanceSnapshot();
    set({ ...snapshot });
  }
}));

export function getFinanceSnapshotForDebug() {
  const state = useFinanceStore.getState();
  return {
    transactions: state.transactions.length,
    categories: state.categories.length,
    budgets: state.budgets.length,
    savingsGoals: state.savingsGoals.length,
    pendingSync: state.sync.pendingCount
  };
}
