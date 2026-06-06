export type SyncStatus = "synced" | "pending" | "failed";

export type TransactionType = "income" | "expense";

export type SyncEntity =
  | "transactions"
  | "categories"
  | "budgets"
  | "savings_goals";

export type SyncOperation = "create" | "update" | "delete";

export interface LocalRecord {
  id: string;
  userId: string | null;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
  syncStatus: SyncStatus;
  remoteUpdatedAt: string | null;
}

export interface Category extends LocalRecord {
  name: string;
  type: TransactionType;
  color: string;
  icon: string;
}

export interface Transaction extends LocalRecord {
  categoryId: string | null;
  type: TransactionType;
  amount: number;
  note: string | null;
  occurredAt: string;
}

export interface Budget extends LocalRecord {
  categoryId: string | null;
  name: string;
  limitAmount: number;
  period: "weekly" | "monthly" | "yearly";
  startsAt: string;
  endsAt: string | null;
}

export interface SavingsGoal extends LocalRecord {
  name: string;
  targetAmount: number;
  currentAmount: number;
  targetDate: string | null;
}

export interface SyncQueueItem {
  id: string;
  entity: SyncEntity;
  entityId: string;
  operation: SyncOperation;
  payload: string;
  attempts: number;
  lastError: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface FinanceSnapshot {
  transactions: Transaction[];
  categories: Category[];
  budgets: Budget[];
  savingsGoals: SavingsGoal[];
}

export interface AnalyticsSummary {
  income: number;
  expenses: number;
  balance: number;
  savingsProgress: number;
  budgetUsage: Array<{
    budgetId: string;
    name: string;
    spent: number;
    limitAmount: number;
    percentUsed: number;
  }>;
  categorySpend: Array<{
    categoryId: string;
    name: string;
    amount: number;
    color: string;
  }>;
}
