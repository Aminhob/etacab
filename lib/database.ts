import * as SQLite from "expo-sqlite";

import { createLocalId, nowIso } from "@/lib/id";
import type {
  Budget,
  Category,
  FinanceSnapshot,
  SavingsGoal,
  SyncEntity,
  SyncOperation,
  SyncQueueItem,
  Transaction,
  TransactionType
} from "@/types/finance";

const DATABASE_NAME = "etacab.db";

let databasePromise: Promise<SQLite.SQLiteDatabase> | null = null;

type Row = Record<string, unknown>;

function text(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function nullableText(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 ? value : null;
}

function numberValue(value: unknown): number {
  return typeof value === "number" ? value : Number(value ?? 0);
}

function parseStatus(value: unknown): "synced" | "pending" | "failed" {
  return value === "synced" || value === "failed" ? value : "pending";
}

function parseTransactionType(value: unknown): TransactionType {
  return value === "income" ? "income" : "expense";
}

function mapCategory(row: Row): Category {
  return {
    id: text(row.id),
    userId: nullableText(row.user_id),
    name: text(row.name),
    type: parseTransactionType(row.type),
    color: text(row.color),
    icon: text(row.icon),
    createdAt: text(row.created_at),
    updatedAt: text(row.updated_at),
    deletedAt: nullableText(row.deleted_at),
    syncStatus: parseStatus(row.sync_status),
    remoteUpdatedAt: nullableText(row.remote_updated_at)
  };
}

function mapTransaction(row: Row): Transaction {
  return {
    id: text(row.id),
    userId: nullableText(row.user_id),
    categoryId: nullableText(row.category_id),
    type: parseTransactionType(row.type),
    amount: numberValue(row.amount),
    note: nullableText(row.note),
    occurredAt: text(row.occurred_at),
    createdAt: text(row.created_at),
    updatedAt: text(row.updated_at),
    deletedAt: nullableText(row.deleted_at),
    syncStatus: parseStatus(row.sync_status),
    remoteUpdatedAt: nullableText(row.remote_updated_at)
  };
}

function mapBudget(row: Row): Budget {
  return {
    id: text(row.id),
    userId: nullableText(row.user_id),
    categoryId: nullableText(row.category_id),
    name: text(row.name),
    limitAmount: numberValue(row.limit_amount),
    period: row.period === "weekly" || row.period === "yearly" ? row.period : "monthly",
    startsAt: text(row.starts_at),
    endsAt: nullableText(row.ends_at),
    createdAt: text(row.created_at),
    updatedAt: text(row.updated_at),
    deletedAt: nullableText(row.deleted_at),
    syncStatus: parseStatus(row.sync_status),
    remoteUpdatedAt: nullableText(row.remote_updated_at)
  };
}

function mapSavingsGoal(row: Row): SavingsGoal {
  return {
    id: text(row.id),
    userId: nullableText(row.user_id),
    name: text(row.name),
    targetAmount: numberValue(row.target_amount),
    currentAmount: numberValue(row.current_amount),
    targetDate: nullableText(row.target_date),
    createdAt: text(row.created_at),
    updatedAt: text(row.updated_at),
    deletedAt: nullableText(row.deleted_at),
    syncStatus: parseStatus(row.sync_status),
    remoteUpdatedAt: nullableText(row.remote_updated_at)
  };
}

function mapQueueItem(row: Row): SyncQueueItem {
  return {
    id: text(row.id),
    entity: text(row.entity) as SyncEntity,
    entityId: text(row.entity_id),
    operation: text(row.operation) as SyncOperation,
    payload: text(row.payload),
    attempts: numberValue(row.attempts),
    lastError: nullableText(row.last_error),
    createdAt: text(row.created_at),
    updatedAt: text(row.updated_at)
  };
}

export async function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  databasePromise ??= SQLite.openDatabaseAsync(DATABASE_NAME);
  const db = await databasePromise;
  await migrateDatabase(db);
  return db;
}

async function migrateDatabase(db: SQLite.SQLiteDatabase): Promise<void> {
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY NOT NULL,
      user_id TEXT,
      name TEXT NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('income', 'expense')),
      color TEXT NOT NULL,
      icon TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      deleted_at TEXT,
      sync_status TEXT NOT NULL DEFAULT 'pending',
      remote_updated_at TEXT
    );

    CREATE TABLE IF NOT EXISTS transactions (
      id TEXT PRIMARY KEY NOT NULL,
      user_id TEXT,
      category_id TEXT,
      type TEXT NOT NULL CHECK(type IN ('income', 'expense')),
      amount REAL NOT NULL CHECK(amount >= 0),
      note TEXT,
      occurred_at TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      deleted_at TEXT,
      sync_status TEXT NOT NULL DEFAULT 'pending',
      remote_updated_at TEXT
    );

    CREATE TABLE IF NOT EXISTS budgets (
      id TEXT PRIMARY KEY NOT NULL,
      user_id TEXT,
      category_id TEXT,
      name TEXT NOT NULL,
      limit_amount REAL NOT NULL CHECK(limit_amount >= 0),
      period TEXT NOT NULL CHECK(period IN ('weekly', 'monthly', 'yearly')),
      starts_at TEXT NOT NULL,
      ends_at TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      deleted_at TEXT,
      sync_status TEXT NOT NULL DEFAULT 'pending',
      remote_updated_at TEXT
    );

    CREATE TABLE IF NOT EXISTS savings_goals (
      id TEXT PRIMARY KEY NOT NULL,
      user_id TEXT,
      name TEXT NOT NULL,
      target_amount REAL NOT NULL CHECK(target_amount >= 0),
      current_amount REAL NOT NULL CHECK(current_amount >= 0),
      target_date TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      deleted_at TEXT,
      sync_status TEXT NOT NULL DEFAULT 'pending',
      remote_updated_at TEXT
    );

    CREATE TABLE IF NOT EXISTS sync_queue (
      id TEXT PRIMARY KEY NOT NULL,
      entity TEXT NOT NULL,
      entity_id TEXT NOT NULL,
      operation TEXT NOT NULL CHECK(operation IN ('create', 'update', 'delete')),
      payload TEXT NOT NULL,
      attempts INTEGER NOT NULL DEFAULT 0,
      last_error TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_transactions_occurred_at ON transactions(occurred_at);
    CREATE INDEX IF NOT EXISTS idx_transactions_deleted_at ON transactions(deleted_at);
    CREATE INDEX IF NOT EXISTS idx_sync_queue_updated_at ON sync_queue(updated_at);
  `);

  await seedDefaultCategories(db);
}

async function seedDefaultCategories(db: SQLite.SQLiteDatabase): Promise<void> {
  const count = await db.getFirstAsync<{ total: number }>("SELECT COUNT(*) AS total FROM categories");
  if ((count?.total ?? 0) > 0) {
    return;
  }

  const timestamp = nowIso();
  const defaults: Array<Pick<Category, "name" | "type" | "color" | "icon">> = [
    { name: "Salary", type: "income", color: "#14b8a6", icon: "cash" },
    { name: "Freelance", type: "income", color: "#0ea5e9", icon: "briefcase" },
    { name: "Food", type: "expense", color: "#f97316", icon: "restaurant" },
    { name: "Transport", type: "expense", color: "#6366f1", icon: "car" },
    { name: "Bills", type: "expense", color: "#ef4444", icon: "receipt" },
    { name: "Health", type: "expense", color: "#22c55e", icon: "fitness" }
  ];

  for (const category of defaults) {
    await db.runAsync(
      `INSERT INTO categories
        (id, user_id, name, type, color, icon, created_at, updated_at, deleted_at, sync_status, remote_updated_at)
       VALUES (?, NULL, ?, ?, ?, ?, ?, ?, NULL, 'synced', NULL)`,
      createLocalId("cat"),
      category.name,
      category.type,
      category.color,
      category.icon,
      timestamp,
      timestamp
    );
  }
}

async function enqueue(
  db: SQLite.SQLiteDatabase,
  entity: SyncEntity,
  entityId: string,
  operation: SyncOperation,
  payload: unknown
): Promise<void> {
  const timestamp = nowIso();
  await db.runAsync(
    `INSERT INTO sync_queue
      (id, entity, entity_id, operation, payload, attempts, last_error, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, 0, NULL, ?, ?)`,
    createLocalId("sync"),
    entity,
    entityId,
    operation,
    JSON.stringify(payload),
    timestamp,
    timestamp
  );
}

export async function loadFinanceSnapshot(): Promise<FinanceSnapshot> {
  const db = await getDatabase();
  const [transactions, categories, budgets, savingsGoals] = await Promise.all([
    db.getAllAsync<Row>("SELECT * FROM transactions WHERE deleted_at IS NULL ORDER BY occurred_at DESC"),
    db.getAllAsync<Row>("SELECT * FROM categories WHERE deleted_at IS NULL ORDER BY type, name"),
    db.getAllAsync<Row>("SELECT * FROM budgets WHERE deleted_at IS NULL ORDER BY starts_at DESC"),
    db.getAllAsync<Row>("SELECT * FROM savings_goals WHERE deleted_at IS NULL ORDER BY updated_at DESC")
  ]);

  return {
    transactions: transactions.map(mapTransaction),
    categories: categories.map(mapCategory),
    budgets: budgets.map(mapBudget),
    savingsGoals: savingsGoals.map(mapSavingsGoal)
  };
}

export async function getPendingQueue(limit = 25): Promise<SyncQueueItem[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<Row>(
    "SELECT * FROM sync_queue ORDER BY created_at ASC LIMIT ?",
    limit
  );
  return rows.map(mapQueueItem);
}

export async function markQueueItemSynced(item: SyncQueueItem): Promise<void> {
  const db = await getDatabase();
  await db.withTransactionAsync(async () => {
    await db.runAsync("DELETE FROM sync_queue WHERE id = ?", item.id);
    await db.runAsync(
      `UPDATE ${item.entity}
       SET sync_status = 'synced', remote_updated_at = ?
       WHERE id = ? AND NOT EXISTS (
        SELECT 1 FROM sync_queue WHERE entity = ? AND entity_id = ?
       )`,
      nowIso(),
      item.entityId,
      item.entity,
      item.entityId
    );
  });
}

export async function markQueueItemFailed(itemId: string, error: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    "UPDATE sync_queue SET attempts = attempts + 1, last_error = ?, updated_at = ? WHERE id = ?",
    error,
    nowIso(),
    itemId
  );
}

export async function pendingSyncCount(): Promise<number> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ total: number }>("SELECT COUNT(*) AS total FROM sync_queue");
  return row?.total ?? 0;
}

export async function createTransactionLocal(
  input: Pick<Transaction, "type" | "amount" | "categoryId" | "note" | "occurredAt">,
  userId: string | null
): Promise<Transaction> {
  const db = await getDatabase();
  const timestamp = nowIso();
  const record: Transaction = {
    id: createLocalId("txn"),
    userId,
    ...input,
    createdAt: timestamp,
    updatedAt: timestamp,
    deletedAt: null,
    syncStatus: "pending",
    remoteUpdatedAt: null
  };

  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `INSERT INTO transactions
        (id, user_id, category_id, type, amount, note, occurred_at, created_at, updated_at, deleted_at, sync_status, remote_updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, 'pending', NULL)`,
      record.id,
      record.userId,
      record.categoryId,
      record.type,
      record.amount,
      record.note,
      record.occurredAt,
      record.createdAt,
      record.updatedAt
    );
    await enqueue(db, "transactions", record.id, "create", record);
  });

  return record;
}

export async function upsertCategoryLocal(
  input: Pick<Category, "id" | "name" | "type" | "color" | "icon">,
  userId: string | null
): Promise<Category> {
  const db = await getDatabase();
  const timestamp = nowIso();
  const id = input.id || createLocalId("cat");
  const existing = await db.getFirstAsync<Row>("SELECT * FROM categories WHERE id = ?", id);
  const record: Category = {
    id,
    userId,
    name: input.name,
    type: input.type,
    color: input.color,
    icon: input.icon,
    createdAt: existing ? text(existing.created_at) : timestamp,
    updatedAt: timestamp,
    deletedAt: null,
    syncStatus: "pending",
    remoteUpdatedAt: existing ? nullableText(existing.remote_updated_at) : null
  };

  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `INSERT OR REPLACE INTO categories
        (id, user_id, name, type, color, icon, created_at, updated_at, deleted_at, sync_status, remote_updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL, 'pending', ?)`,
      record.id,
      record.userId,
      record.name,
      record.type,
      record.color,
      record.icon,
      record.createdAt,
      record.updatedAt,
      record.remoteUpdatedAt
    );
    await enqueue(db, "categories", record.id, existing ? "update" : "create", record);
  });

  return record;
}

export async function deleteRecordLocal(entity: SyncEntity, id: string): Promise<void> {
  const db = await getDatabase();
  const timestamp = nowIso();
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `UPDATE ${entity} SET deleted_at = ?, updated_at = ?, sync_status = 'pending' WHERE id = ?`,
      timestamp,
      timestamp,
      id
    );
    await enqueue(db, entity, id, "delete", { id, deletedAt: timestamp });
  });
}

export async function upsertBudgetLocal(
  input: Pick<Budget, "id" | "categoryId" | "name" | "limitAmount" | "period" | "startsAt" | "endsAt">,
  userId: string | null
): Promise<Budget> {
  const db = await getDatabase();
  const timestamp = nowIso();
  const id = input.id || createLocalId("budget");
  const existing = await db.getFirstAsync<Row>("SELECT * FROM budgets WHERE id = ?", id);
  const record: Budget = {
    id,
    userId,
    categoryId: input.categoryId,
    name: input.name,
    limitAmount: input.limitAmount,
    period: input.period,
    startsAt: input.startsAt,
    endsAt: input.endsAt,
    createdAt: existing ? text(existing.created_at) : timestamp,
    updatedAt: timestamp,
    deletedAt: null,
    syncStatus: "pending",
    remoteUpdatedAt: existing ? nullableText(existing.remote_updated_at) : null
  };

  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `INSERT OR REPLACE INTO budgets
        (id, user_id, category_id, name, limit_amount, period, starts_at, ends_at, created_at, updated_at, deleted_at, sync_status, remote_updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, 'pending', ?)`,
      record.id,
      record.userId,
      record.categoryId,
      record.name,
      record.limitAmount,
      record.period,
      record.startsAt,
      record.endsAt,
      record.createdAt,
      record.updatedAt,
      record.remoteUpdatedAt
    );
    await enqueue(db, "budgets", record.id, existing ? "update" : "create", record);
  });

  return record;
}

export async function upsertSavingsGoalLocal(
  input: Pick<SavingsGoal, "id" | "name" | "targetAmount" | "currentAmount" | "targetDate">,
  userId: string | null
): Promise<SavingsGoal> {
  const db = await getDatabase();
  const timestamp = nowIso();
  const id = input.id || createLocalId("goal");
  const existing = await db.getFirstAsync<Row>("SELECT * FROM savings_goals WHERE id = ?", id);
  const record: SavingsGoal = {
    id,
    userId,
    name: input.name,
    targetAmount: input.targetAmount,
    currentAmount: input.currentAmount,
    targetDate: input.targetDate,
    createdAt: existing ? text(existing.created_at) : timestamp,
    updatedAt: timestamp,
    deletedAt: null,
    syncStatus: "pending",
    remoteUpdatedAt: existing ? nullableText(existing.remote_updated_at) : null
  };

  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `INSERT OR REPLACE INTO savings_goals
        (id, user_id, name, target_amount, current_amount, target_date, created_at, updated_at, deleted_at, sync_status, remote_updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL, 'pending', ?)`,
      record.id,
      record.userId,
      record.name,
      record.targetAmount,
      record.currentAmount,
      record.targetDate,
      record.createdAt,
      record.updatedAt,
      record.remoteUpdatedAt
    );
    await enqueue(db, "savings_goals", record.id, existing ? "update" : "create", record);
  });

  return record;
}
