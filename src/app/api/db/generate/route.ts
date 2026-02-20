import { NextRequest, NextResponse } from 'next/server';
import { generateFakeData, previewFakeData } from '@/lib/db/data-generator';
import { GenerateRequest } from '@/types/database';

export async function POST(req: NextRequest) {
    try {
        const body = await req.json() as GenerateRequest & { preview?: boolean };

        if (body.preview) {
            const data = previewFakeData(body);
            return NextResponse.json({ success: true, data });
        }

        const taskId = await generateFakeData(body);
        return NextResponse.json({ success: true, data: { taskId, message: 'Generation started' } });
    } catch (error) {
        return NextResponse.json({ success: false, error: error instanceof Error ? error.message : 'Generation failed' }, { status: 500 });
    }
}
