import { NextRequest, NextResponse } from 'next/server';
import { getQueryById } from '@/lib/db/query-logger';

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { id } = await params;
        const { log, fullSql } = getQueryById(id);

        if (!log) {
            return NextResponse.json({ success: false, error: 'Query not found' }, { status: 404 });
        }

        return NextResponse.json({
            success: true,
            data: {
                ...log,
                // Trả về full SQL nếu có, ngược lại dùng bản đã truncate
                sql: fullSql ?? log.sql,
                isTruncated: !!fullSql,
            },
        });
    } catch (error) {
        return NextResponse.json(
            { success: false, error: error instanceof Error ? error.message : 'Failed to fetch query' },
            { status: 500 }
        );
    }
}
