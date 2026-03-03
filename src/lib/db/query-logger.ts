import { QueryLog } from '@/types/database';

// Circular buffer to store recent queries
const MAX_ENTRIES = 10000;
const MAX_SQL_LENGTH = 2000; // Truncate SQL khi lưu để tránh tốn bộ nhớ

// Dùng globalThis để tránh mất data khi Next.js HMR hot-reload module
const globalStore = global as unknown as {
    __queryLogs: QueryLog[];
    __fullSqlMap: Map<string, string>;
    __queryIdCounter: number;
};
if (!globalStore.__queryLogs) globalStore.__queryLogs = [];
if (!globalStore.__fullSqlMap) globalStore.__fullSqlMap = new Map();
if (!globalStore.__queryIdCounter) globalStore.__queryIdCounter = 0;

const queryLogs = globalStore.__queryLogs;
const fullSqlMap = globalStore.__fullSqlMap;

export function logQuery(entry: Omit<QueryLog, 'id' | 'executedAt'>): QueryLog {
    const id = String(++globalStore.__queryIdCounter);
    const isLong = entry.sql.length > MAX_SQL_LENGTH;
    const sql = isLong
        ? entry.sql.substring(0, MAX_SQL_LENGTH) + `... [truncated, total ${entry.sql.length} chars]`
        : entry.sql;

    const log: QueryLog = {
        ...entry,
        sql,
        id,
        executedAt: new Date().toISOString(),
    };

    // Lưu full SQL riêng để có thể xem lại
    if (isLong) {
        fullSqlMap.set(id, entry.sql);
    }

    queryLogs.unshift(log); // newest first
    if (queryLogs.length > MAX_ENTRIES) {
        const removed = queryLogs.pop();
        if (removed) fullSqlMap.delete(removed.id);
    }

    return log;
}

export function getQueryById(id: string): { log: QueryLog | undefined; fullSql: string | undefined } {
    const log = queryLogs.find(q => q.id === id);
    const fullSql = fullSqlMap.get(id);
    return { log, fullSql };
}

export function getRecentQueries(page: number = 1, pageSize: number = 10, search: string = '') {
    let filtered = queryLogs;
    if (search) {
        const lowerSearch = search.toLowerCase();
        filtered = queryLogs.filter(q =>
            q.sql.toLowerCase().includes(lowerSearch) ||
            q.tableName.toLowerCase().includes(lowerSearch)
        );
    }

    const start = (page - 1) * pageSize;
    const end = start + pageSize;
    return {
        items: filtered.slice(start, end),
        total: filtered.length,
        page,
        pageSize,
    };
}

export function clearQueryLogs() {
    queryLogs.length = 0;
}
