import { NextResponse } from 'next/server';
import { readSchema } from '@/lib/db/schema-reader';

export async function GET() {
    try {
        const schema = await readSchema();
        return NextResponse.json({ success: true, data: schema });
    } catch (error) {
        return NextResponse.json({ success: false, error: error instanceof Error ? error.message : 'Failed to read schema' }, { status: 500 });
    }
}
