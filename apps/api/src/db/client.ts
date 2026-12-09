import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import { env } from "../env";
import * as schema from "./schema";

export type Db = PostgresJsDatabase<typeof schema>;

/** İki sürücüde de ortak minimum bağlantı arayüzü */
export interface Conn {
  /** Ham SQL çalıştırır (çoklu ifade destekli) */
  unsafe(query: string): Promise<unknown>;
  end(): Promise<void>;
}

/**
 * DB_DRIVER=postgres: postgres-js ile Postgres sunucusu (geliştirme).
 * DB_DRIVER=pglite: PGlite (WASM Postgres) ile sunucusuz, klasörde saklanan veritabanı (yerel paket).
 * Her iki sürücü de aynı Drizzle sorgu arayüzünü sunar; yalnızca bağlantı farklıdır.
 */
async function connect(): Promise<{ db: Db; conn: Conn; migrate: (folder: string) => Promise<void> }> {
  if (env.DB_DRIVER === "pglite") {
    const { PGlite } = await import("@electric-sql/pglite");
    const { drizzle } = await import("drizzle-orm/pglite");
    const { migrate } = await import("drizzle-orm/pglite/migrator");
    const client = new PGlite(env.PGLITE_DIR);
    await client.waitReady;
    const db = drizzle(client, { schema });
    return {
      db: db as unknown as Db,
      conn: { unsafe: (q) => client.exec(q), end: () => client.close() },
      migrate: (folder) => migrate(db, { migrationsFolder: folder }),
    };
  }
  const { drizzle } = await import("drizzle-orm/postgres-js");
  const { migrate } = await import("drizzle-orm/postgres-js/migrator");
  const postgres = (await import("postgres")).default;
  const client = postgres(env.DATABASE_URL, { max: 10 });
  const db = drizzle(client, { schema });
  return {
    db,
    conn: { unsafe: (q) => client.unsafe(q) as unknown as Promise<unknown>, end: () => client.end() },
    migrate: (folder) => migrate(db, { migrationsFolder: folder }),
  };
}

const c = await connect();

export const db = c.db;
/** Ham bağlantı: sağlık kontrolü, sıfırlama, kapatma */
export const sql = c.conn;
export const runMigrations = c.migrate;
