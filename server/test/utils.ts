import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { eq } from "drizzle-orm";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { setDatabase, type AppDatabase } from "../src/application/database";
import * as schema from "../src/schema";
import { sessions, users } from "../src/schema";
import { seedDatabase } from "../src/seeder";

let pgliteClient: PGlite | null = null;
let initialized = false;

export class Utils {
  static async setupTestDb(options?: { withKatalog?: boolean }): Promise<AppDatabase> {
    if (!initialized || !pgliteClient) {
      pgliteClient = new PGlite();
      const root = resolve(import.meta.dir, "..");
      const initSql = readFileSync(
        resolve(root, "drizzle/0000_init.sql"),
        "utf8"
      );
      const integritySql = readFileSync(
        resolve(root, "drizzle/0001_integrity.sql"),
        "utf8"
      );
      await pgliteClient.exec(initSql);
      await pgliteClient.exec(integritySql);

      const testDb = drizzle(pgliteClient, {
        schema,
      }) as unknown as AppDatabase;
      setDatabase(testDb);
      await seedDatabase(testDb, {
        passwordCost: 4,
        skipKatalog: !options?.withKatalog,
      });
      initialized = true;
      return testDb;
    }

    const testDb = drizzle(pgliteClient, { schema }) as unknown as AppDatabase;
    setDatabase(testDb);
    return testDb;
  }

  static async clearSessions() {
    const db = await Utils.setupTestDb();
    await db.delete(sessions);
  }

  static async setUserActive(username: string, aktif: boolean) {
    const db = await Utils.setupTestDb();
    await db
      .update(users)
      .set({ aktif })
      .where(eq(users.username, username));
  }

  static extractSessionCookie(response: Response): string | null {
    const setCookie = response.headers.get("set-cookie");
    if (!setCookie) return null;
    const match = setCookie.match(/kelurahan_session=([^;]+)/);
    return match?.[1] ? `kelurahan_session=${match[1]}` : null;
  }
}
