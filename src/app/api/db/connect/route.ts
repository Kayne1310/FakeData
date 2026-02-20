import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase, disconnect, isConnected, getCurrentConfig } from '@/lib/db/connection';
import { DatabaseConfig } from '@/types/database';

export async function POST(req: NextRequest) {
    try {
        const body = await req.json() as DatabaseConfig;
        await connectToDatabase(body);
        return NextResponse.json({ success: true, data: { message: 'Connected successfully', type: body.type, database: body.database } });
    } catch (error) {
        return NextResponse.json({ success: false, error: error instanceof Error ? error.message : 'Connection failed' }, { status: 500 });
    }
}

export async function GET() {
    return NextResponse.json({
        success: true,
        data: { connected: isConnected(), config: getCurrentConfig() ? { type: getCurrentConfig()!.type, database: getCurrentConfig()!.database, host: getCurrentConfig()!.host } : null },
    });
}

export async function DELETE() {
    try {
        await disconnect();
        return NextResponse.json({ success: true, data: { message: 'Disconnected' } });
    } catch (error) {
        return NextResponse.json({ success: false, error: error instanceof Error ? error.message : 'Disconnect failed' }, { status: 500 });
    }
}
