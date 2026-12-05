import { NextResponse } from 'next/server';

export async function GET() {
  return NextResponse.json({ ok: true, service: 'myday-app', timestamp: new Date().toISOString() });
}
