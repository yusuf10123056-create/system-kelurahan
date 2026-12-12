import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "../schema";
import { createDrizzleLogger } from "../utils/logger";

export type AppDatabase = PostgresJsDatabase<typeof schema>;

let currentDb: AppDatabase | null = null;
let currentSqlClient: postgres.Sql | null = null;

export function isSqlLogEnabled(): boolean {
  if (Bun.env.NODE_ENV === "test") return false;
  if (Bun.env.LOG_SQL === "false") return false;
  if (Bun.env.LOG_SQL === "true") return true;
  return Bun.env.NODE_ENV !== "production";
}

function createDefaultDb(): AppDatabase {
  const connectionString =
    Bun.env.DATABASE_URL ??
    "postgres://postgres:postgres@localhost:5432/kelurahan";
  currentSqlClient = postgres(connectionString);
  return drizzle(currentSqlClient, {
    schema,
    logger: isSqlLogEnabled() ? createDrizzleLogger() : false,
  });
}

export function getDb(): AppDatabase {
  if (!currentDb) {
    currentDb = createDefaultDb();
  }
  return currentDb;
}

export function setDatabase(customDb: AppDatabase): void {
  currentDb = customDb;
}

export async function closeDatabase(): Promise<void> {
  if (currentSqlClient) {
    await currentSqlClient.end();
    currentSqlClient = null;
  }
  currentDb = null;
}

export const db: AppDatabase = new Proxy({} as AppDatabase, {
  get(_target, prop, receiver) {
    const instance = getDb();
    const value = Reflect.get(instance as object, prop, instance);
    if (typeof value === "function") {
      return value.bind(instance);
    }
    return value;
  },
});
