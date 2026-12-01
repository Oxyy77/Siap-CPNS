import { Pool, type PoolClient, type QueryResult, type QueryResultRow } from "pg";

const globalForPg = globalThis as unknown as { __siapCpnsPool?: Pool };

function shouldUseSsl(connectionString: string): boolean {
  if (process.env.DATABASE_SSL === "false") return false;
  if (process.env.DATABASE_SSL === "true") return true;
  if (/sslmode=(require|verify-ca|verify-full)/i.test(connectionString)) return true;
  // Auto-enable SSL for cloud Postgres providers like Supabase when not localhost
  return !/@(localhost|127\.0\.0\.1)(:|\/)/i.test(connectionString);
}

function getPool(): Pool {
  if (!globalForPg.__siapCpnsPool) {
    const connectionString =
      process.env.DATABASE_URL ||
      "postgres://postgres:password@localhost:5432/siap_cpns";
    const useSsl = shouldUseSsl(connectionString);

    globalForPg.__siapCpnsPool = new Pool({
      connectionString,
      ssl: useSsl ? { rejectUnauthorized: false } : undefined,
      max: useSsl ? 5 : 15,
      idleTimeoutMillis: 20_000,
      connectionTimeoutMillis: 10_000,
      allowExitOnIdle: true,
    });
  }
  return globalForPg.__siapCpnsPool;
}

export async function query<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params?: unknown[]
): Promise<QueryResult<T>> {
  return getPool().query<T>(text, params);
}

export async function withTransaction<T>(
  fn: (client: PoolClient) => Promise<T>
): Promise<T> {
  const client = await getPool().connect();
  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}
