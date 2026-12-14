import mysql from "mysql2/promise";

const globalForDb = globalThis;

function buildPoolConfig() {
  const databaseUrl = process.env.DATABASE_URL;
  const useSsl = process.env.TIDB_SSL !== "false";
  const sslConfig = useSsl
    ? {
        minVersion: "TLSv1.2",
        rejectUnauthorized: process.env.TIDB_SSL_REJECT_UNAUTHORIZED !== "false",
      }
    : undefined;

  if (databaseUrl) {
    return {
      uri: databaseUrl,
      ssl: sslConfig,
      waitForConnections: true,
      connectionLimit: Number(process.env.TIDB_POOL_LIMIT || 5),
      maxIdle: 5,
      idleTimeout: 60000,
      enableKeepAlive: true,
      dateStrings: true,
      decimalNumbers: true,
    };
  }

  const host = process.env.TIDB_HOST;
  const port = Number(process.env.TIDB_PORT || 4000);
  const user = process.env.TIDB_USER;
  const password = process.env.TIDB_PASSWORD;
  const database = process.env.TIDB_DATABASE || "qhse_dashboard";

  if (!host || !user || password === undefined) {
    throw new Error(
      "TiDB environment variables missing. Set TIDB_HOST, TIDB_USER, TIDB_PASSWORD, TIDB_DATABASE (or DATABASE_URL)."
    );
  }

  return {
    host,
    port,
    user,
    password,
    database,
    ssl: sslConfig,
    waitForConnections: true,
    connectionLimit: Number(process.env.TIDB_POOL_LIMIT || 5),
    maxIdle: 5,
    idleTimeout: 60000,
    enableKeepAlive: true,
    dateStrings: true,
    decimalNumbers: true,
  };
}

export function getPool() {
  if (!globalForDb.__tidbPool) {
    globalForDb.__tidbPool = mysql.createPool(buildPoolConfig());
  }

  return globalForDb.__tidbPool;
}

export async function query(sql, params = []) {
  const pool = getPool();
  const [rows] = await pool.execute(sql, params);
  return rows;
}

export async function queryOne(sql, params = []) {
  const rows = await query(sql, params);
  return Array.isArray(rows) && rows.length > 0 ? rows[0] : null;
}
