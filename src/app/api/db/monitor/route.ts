import { NextRequest, NextResponse } from 'next/server';
import { getPoolStats } from '@/lib/db/connection';
import { getRecentQueries } from '@/lib/db/query-logger';
import { getTasks } from '@/lib/db/data-generator';

export async function GET(req: NextRequest) {
    try {
        const { searchParams } = new URL(req.url);
        const page = parseInt(searchParams.get('page') || '1');
        const pageSize = parseInt(searchParams.get('pageSize') || '10');

        const pool = getPoolStats();
        const pendingTasks = getTasks();
        const recentQueries = getRecentQueries(page, pageSize);

        return NextResponse.json({
            success: true,
            data: { pool, pendingTasks, recentQueries },
        });
    } catch (error) {
        return NextResponse.json({ success: false, error: error instanceof Error ? error.message : 'Monitor failed' }, { status: 500 });
    }
}
