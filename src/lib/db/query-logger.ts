import { QueryLog } from '@/types/database';

// Circular buffer to store recent queries (max 200 entries)
const MAX_ENTRIES = 200;
const queryLogs: QueryLog[] = [];
let idCounter = 0;

export function logQuery(entry: Omit<QueryLog, 'id' | 'executedAt'>): QueryLog {
    const log: QueryLog = {
        ...entry,
        id: String(++idCounter),
        executedAt: new Date().toISOString(),
    };

    queryLogs.unshift(log); // newest first
    if (queryLogs.length > MAX_ENTRIES) {
        queryLogs.pop();
    }

    return log;
}

export function getRecentQueries(page: number = 1, pageSize: number = 10) {
    const start = (page - 1) * pageSize;
    const end = start + pageSize;
    return {
        items: queryLogs.slice(start, end),
        total: queryLogs.length,
        page,
        pageSize,
    };
}

export function clearQueryLogs() {
    queryLogs.length = 0;
}
