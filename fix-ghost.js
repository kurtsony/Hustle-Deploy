import fs from "fs";
import pg from "pg";


const localEnvFile = fs.readFileSync(".env", "utf-8");
let activeDatabaseUrl = "";

for (const lineEntry of localEnvFile.split("\n")) {
  if (lineEntry.startsWith("DATABASE_URL=")) {
    activeDatabaseUrl = lineEntry.split("=").slice(1).join("=").trim().replace(/['"]/g, "");
  }
}

const { Pool } = pg;
// Verify remote certificates. Use NODE_EXTRA_CA_CERTS for private CAs.
const databaseUrl = (() => {
  try {
    return new URL(activeDatabaseUrl);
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
const cleanupPool = new Pool({
  connectionString: databaseUrl.toString(),
  max: 1
});

async function runCleanupOperation() {
  const activeClient = await cleanupPool.connect();
  try {
    await activeClient.query("BEGIN");
    console.log("Initiating database correction...");

    await activeClient.query(`
        UPDATE zones
        SET gds_score = 0, status = 'normal'
        WHERE id = 'koramangala'
    `);

    await activeClient.query("COMMIT");
    console.log("Correction applied successfully. The map should now reflect normal status.");
  } catch (executionError) {
    await activeClient.query("ROLLBACK");
    console.error("Cleanup failed during execution:", executionError);
  } finally {
    activeClient.release();
    process.exit(0);
  }
}

runCleanupOperation();