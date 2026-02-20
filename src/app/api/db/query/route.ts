import { NextRequest, NextResponse } from 'next/server';
import { getRecentQueries } from '@/lib/db/query-logger';

export async function GET(req: NextRequest) {
    try {
        const { searchParams } = new URL(req.url);
        const page = parseInt(searchParams.get('page') || '1');
        const pageSize = parseInt(searchParams.get('pageSize') || '10');
        const search = searchParams.get('search') || '';

        const recentQueries = getRecentQueries(page, pageSize, search);

        return NextResponse.json({
            success: true,
            data: recentQueries,
        });
    } catch (error) {
        return NextResponse.json({ success: false, error: error instanceof Error ? error.message : 'Failed to fetch queries' }, { status: 500 });
    }
}
