import { QueryLog } from '@/types/database';

// Circular buffer to store recent queries
const MAX_ENTRIES = 10000;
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
