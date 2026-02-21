import sql from 'mssql';
import { Pool as PgPool } from 'pg';
import mysql from 'mysql2/promise';
import { DatabaseConfig, DatabaseType, PoolStats } from '@/types/database';
import { logQuery } from './query-logger';

// Ensure singleton behavior in Next.js development (HMR)
const globalDb = global as unknown as {
    __fakeDataState: {
        config: DatabaseConfig | null;
        mssql: sql.ConnectionPool | null;
        pg: PgPool | null;
        mysql: mysql.Pool | null;
    }
};

if (!globalDb.__fakeDataState) {
    globalDb.__fakeDataState = {
        config: null,
        mssql: null,
        pg: null,
        mysql: null
    };
}

export function getCurrentConfig(): DatabaseConfig | null {
    return globalDb.__fakeDataState.config;
}

export function isConnected(): boolean {
    const state = globalDb.__fakeDataState;
    if (!state.config) return false;
    switch (state.config.type) {
        case 'mssql': return state.mssql?.connected ?? false;
        case 'postgresql': return state.pg !== null;
        case 'mysql': return state.mysql !== null;
        default: return false;
    }
}

export async function connectToDatabase(config: DatabaseConfig): Promise<void> {
    const state = globalDb.__fakeDataState;

    // Close existing connections first
    await disconnect();
    state.config = config;

    switch (config.type) {
        case 'mssql': {
            if (config.useConnectionString && config.connectionString) {
                state.mssql = new sql.ConnectionPool(config.connectionString);
            } else {
                state.mssql = new sql.ConnectionPool({
                    server: config.host,
                    port: config.port,
                    user: config.user,
                    password: config.password,
                    database: config.database,
                    options: { encrypt: false, trustServerCertificate: true },
                });
            }
            await state.mssql.connect();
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
            state.pg = new PgPool(connConfig);
            // Test connection
            const client = await state.pg.connect();
            client.release();
            break;
        }
        case 'mysql': {
            if (config.useConnectionString && config.connectionString) {
                state.mysql = mysql.createPool(config.connectionString);
            } else {
                state.mysql = mysql.createPool({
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
            const conn = await state.mysql.getConnection();
            conn.release();
            break;
        }
    }
}

export async function disconnect(): Promise<void> {
    const state = globalDb.__fakeDataState;
    try {
        if (state.mssql) { await state.mssql.close(); state.mssql = null; }
        if (state.pg) { await state.pg.end(); state.pg = null; }
        if (state.mysql) { await state.mysql.end(); state.mysql = null; }
        state.config = null;
    } catch { /* ignore */ }
}

export async function executeQuery(sqlText: string, tableName: string = 'unknown'): Promise<{ rows: Record<string, unknown>[]; rowsAffected: number }> {
    const state = globalDb.__fakeDataState;
    if (!state.config) throw new Error('Not connected to any database');

    const startTime = Date.now();
    try {
        let result: { rows: Record<string, unknown>[]; rowsAffected: number };

        switch (state.config.type) {
            case 'mssql': {
                if (!state.mssql) throw new Error('MSSQL pool not initialized');
                const res = await state.mssql.request().query(sqlText);
                result = { rows: res.recordset || [], rowsAffected: res.rowsAffected?.[0] ?? 0 };
                break;
            }
            case 'postgresql': {
                if (!state.pg) throw new Error('PostgreSQL pool not initialized');
                const res = await state.pg.query(sqlText);
                result = { rows: res.rows || [], rowsAffected: res.rowCount ?? 0 };
                break;
            }
            case 'mysql': {
                if (!state.mysql) throw new Error('MySQL pool not initialized');
                const [rows] = await state.mysql.query(sqlText);
                const arr = Array.isArray(rows) ? rows as Record<string, unknown>[] : [];
                result = { rows: arr, rowsAffected: arr.length };
                break;
            }
            default:
                throw new Error(`Unsupported database type: ${state.config.type}`);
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
    const state = globalDb.__fakeDataState;
    if (!state.config) return { active: 0, idle: 0, total: 0, waiting: 0 };

    switch (state.config.type) {
        case 'mssql': {
            if (!state.mssql) return { active: 0, idle: 0, total: 0, waiting: 0 };
            return {
                active: (state.mssql as unknown as { _acquiredConnections?: { length: number } })._acquiredConnections?.length ?? 0,
                idle: (state.mssql as unknown as { _freeConnections?: { length: number } })._freeConnections?.length ?? 0,
                total: state.mssql.size ?? 0,
                waiting: 0,
            };
        }
        case 'postgresql': {
            if (!state.pg) return { active: 0, idle: 0, total: 0, waiting: 0 };
            return {
                active: state.pg.totalCount - state.pg.idleCount,
                idle: state.pg.idleCount,
                total: state.pg.totalCount,
                waiting: state.pg.waitingCount,
            };
        }
        case 'mysql': {
            if (!state.mysql) return { active: 0, idle: 0, total: 0, waiting: 0 };
            const pool = state.mysql.pool;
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
