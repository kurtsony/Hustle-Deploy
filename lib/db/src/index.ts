import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "./schema";
const { Pool } = pg;

export let pool: pg.Pool;
export let db: any;

if (!process.env.DATABASE_URL) {
  console.warn("⚠️ DATABASE_URL is not set. Running in Demo/Mock Mode. Database queries will fail.");
  // Provide a dummy pool to prevent immediate startup crashes
  pool = new Pool();
  db = drizzle(pool, { schema });
} else {
  // Verify remote certificates. Use NODE_EXTRA_CA_CERTS for private CAs.
  const databaseUrl = (() => {
    try {
      return new URL(process.env.DATABASE_URL);
    } catch {
      throw new Error("Invalid DATABASE_URL configuration");
    }
  })();
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(databaseUrl.hostname)
    && !databaseUrl.searchParams.has("host");
  if (!local || process.env.NODE_ENV === "production") {
    databaseUrl.searchParams.delete("ssl");
    databaseUrl.searchParams.set("sslmode", "verify-full");
  }
  pool = new Pool({ connectionString: databaseUrl.toString() });
  db = drizzle(pool, { schema });
}

export * from "./schema";
