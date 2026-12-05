import { NextResponse } from 'next/server';
import fs from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';

function getDataFilePath() {
  const dir = process.env.DATA_DIR || (existsSync('/data') ? '/data' : path.join(process.cwd(), '.data'));
  return path.join(dir, 'myday-state.json');
}

export async function GET() {
  try {
    const filePath = getDataFilePath();
    if (!existsSync(filePath)) {
      return NextResponse.json({ exists: false, data: null });
    }
    const raw = await fs.readFile(filePath, 'utf-8');
    const data = JSON.parse(raw);
    return NextResponse.json({ exists: true, data });
  } catch (err) {
    console.error('GET /api/state error:', err);
    return NextResponse.json({ exists: false, data: null }, { status: 200 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: 'Invalid state payload' }, { status: 400 });
    }
    const filePath = getDataFilePath();
    const dir = path.dirname(filePath);
    await fs.mkdir(dir, { recursive: true });

    const payload = {
      ...body,
      updatedAt: new Date().toISOString(),
    };
    const tmpPath = `${filePath}.tmp`;
    await fs.writeFile(tmpPath, JSON.stringify(payload, null, 2), 'utf-8');
    await fs.rename(tmpPath, filePath);

    return NextResponse.json({ ok: true, updatedAt: payload.updatedAt });
  } catch (err) {
    console.error('POST /api/state error:', err);
    return NextResponse.json({ error: 'Failed to save state' }, { status: 500 });
  }
}
