import { NextRequest, NextResponse } from 'next/server';
import { getTableData } from '../../../../lib/db/schema-reader';

export async function POST(req: NextRequest) {
    try {
        const { tableName, columns, limit = 100 } = await req.json();
        if (!tableName) {
            return NextResponse.json({ success: false, error: 'tableName is required' }, { status: 400 });
        }
        const rows = await getTableData(tableName, columns, limit);
        return NextResponse.json({ success: true, data: rows });
    } catch (error) {
        return NextResponse.json({ success: false, error: error instanceof Error ? error.message : 'Failed to fetch table data' }, { status: 500 });
    }
}
