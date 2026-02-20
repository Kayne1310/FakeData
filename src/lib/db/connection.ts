import sql from 'mssql';
import { Pool as PgPool } from 'pg';
import mysql from 'mysql2/promise';
import { DatabaseConfig, DatabaseType, PoolStats } from '@/types/database';
import { logQuery } from './query-logger';

// Global connection state
let currentConfig: DatabaseConfig | null = null;
let mssqlPool: sql.ConnectionPool | null = null;
let pgPool: PgPool | null = null;
let mysqlPool: mysql.Pool | null = null;

export function getCurrentConfig(): DatabaseConfig | null {
    return currentConfig;
}

export function isConnected(): boolean {
    if (!currentConfig) return false;
    switch (currentConfig.type) {
        case 'mssql': return mssqlPool?.connected ?? false;
        case 'postgresql': return pgPool !== null;
        case 'mysql': return mysqlPool !== null;
        default: return false;
    }
}

export async function connectToDatabase(config: DatabaseConfig): Promise<void> {
    // Close existing connections first
    await disconnect();
    currentConfig = config;

    switch (config.type) {
        case 'mssql': {
            if (config.useConnectionString && config.connectionString) {
                mssqlPool = new sql.ConnectionPool(config.connectionString);
            } else {
                mssqlPool = new sql.ConnectionPool({
                    server: config.host,
                    port: config.port,
                    user: config.user,
                    password: config.password,
                    database: config.database,
                    options: { encrypt: false, trustServerCertificate: true },
                });
            }
            await mssqlPool.connect();
            break;
        }
        case 'postgresql': {
            const connConfig = config.useConnectionString && config.connectionString
                ? { connectionString: config.connectionString }
                : {
                    host: config.host,
                    port: config.port,
                    user: config.user,
                    password: config.password,
                    database: config.database,
                };
            pgPool = new PgPool(connConfig);
            // Test connection
            const client = await pgPool.connect();
            client.release();
            break;
        }
        case 'mysql': {
            if (config.useConnectionString && config.connectionString) {
                mysqlPool = mysql.createPool(config.connectionString);
            } else {
                mysqlPool = mysql.createPool({
                    host: config.host,
                    port: config.port,
                    user: config.user,
                    password: config.password,
                    database: config.database,
                    waitForConnections: true,
                    connectionLimit: 10,
                });
            }
            // Test connection
            const conn = await mysqlPool.getConnection();
            conn.release();
            break;
        }
    }
}

export async function disconnect(): Promise<void> {
    try {
        if (mssqlPool) { await mssqlPool.close(); mssqlPool = null; }
        if (pgPool) { await pgPool.end(); pgPool = null; }
        if (mysqlPool) { await mysqlPool.end(); mysqlPool = null; }
        currentConfig = null;
    } catch { /* ignore */ }
}

export async function executeQuery(sqlText: string, tableName: string = 'unknown'): Promise<{ rows: Record<string, unknown>[]; rowsAffected: number }> {
    if (!currentConfig) throw new Error('Not connected to any database');

    const startTime = Date.now();
    try {
        let result: { rows: Record<string, unknown>[]; rowsAffected: number };

        switch (currentConfig.type) {
            case 'mssql': {
                if (!mssqlPool) throw new Error('MSSQL pool not initialized');
                const res = await mssqlPool.request().query(sqlText);
                result = { rows: res.recordset || [], rowsAffected: res.rowsAffected?.[0] ?? 0 };
                break;
            }
            case 'postgresql': {
                if (!pgPool) throw new Error('PostgreSQL pool not initialized');
                const res = await pgPool.query(sqlText);
                result = { rows: res.rows || [], rowsAffected: res.rowCount ?? 0 };
                break;
            }
            case 'mysql': {
                if (!mysqlPool) throw new Error('MySQL pool not initialized');
                const [rows] = await mysqlPool.query(sqlText);
                const arr = Array.isArray(rows) ? rows as Record<string, unknown>[] : [];
                result = { rows: arr, rowsAffected: arr.length };
                break;
            }
            default:
                throw new Error(`Unsupported database type: ${currentConfig.type}`);
        }

        logQuery({
            sql: sqlText.length > 500 ? sqlText.substring(0, 500) + '...' : sqlText,
            tableName,
            duration: Date.now() - startTime,
            rowsAffected: result.rowsAffected,
            status: 'success',
        });

        return result;
    } catch (error) {
        const errMsg = error instanceof Error ? error.message : String(error);
        logQuery({
            sql: sqlText.length > 500 ? sqlText.substring(0, 500) + '...' : sqlText,
            tableName,
            duration: Date.now() - startTime,
            rowsAffected: 0,
            status: 'error',
            error: errMsg,
        });
        throw error;
    }
}

export function getPoolStats(): PoolStats {
    if (!currentConfig) return { active: 0, idle: 0, total: 0, waiting: 0 };

    switch (currentConfig.type) {
        case 'mssql': {
            if (!mssqlPool) return { active: 0, idle: 0, total: 0, waiting: 0 };
            return {
                active: (mssqlPool as unknown as { _acquiredConnections?: { length: number } })._acquiredConnections?.length ?? 0,
                idle: (mssqlPool as unknown as { _freeConnections?: { length: number } })._freeConnections?.length ?? 0,
                total: mssqlPool.size ?? 0,
                waiting: 0,
            };
        }
        case 'postgresql': {
            if (!pgPool) return { active: 0, idle: 0, total: 0, waiting: 0 };
            return {
                active: pgPool.totalCount - pgPool.idleCount,
                idle: pgPool.idleCount,
                total: pgPool.totalCount,
                waiting: pgPool.waitingCount,
            };
        }
        case 'mysql': {
            if (!mysqlPool) return { active: 0, idle: 0, total: 0, waiting: 0 };
            const pool = mysqlPool.pool;
            return {
                active: (pool as unknown as { _allConnections?: { length: number } })?._allConnections?.length ?? 0,
                idle: (pool as unknown as { _freeConnections?: { length: number } })?._freeConnections?.length ?? 0,
                total: (pool as unknown as { _allConnections?: { length: number } })?._allConnections?.length ?? 0,
                waiting: (pool as unknown as { _connectionQueue?: { length: number } })?._connectionQueue?.length ?? 0,
            };
        }
        default:
            return { active: 0, idle: 0, total: 0, waiting: 0 };
    }
}
