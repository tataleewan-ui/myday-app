import { NextResponse } from 'next/server';
import { getSubscriptions, getVapidConfig, removeSubscription, saveSubscription } from '@/lib/pushStore';

export async function GET() {
  const { publicKey, configured } = getVapidConfig();
  const subs = await getSubscriptions();
  return NextResponse.json({
    configured,
    publicKey: configured ? publicKey : null,
    deviceCount: subs.length,
  });
}

export async function POST(request: Request) {
  try {
    const subscription = await request.json();
    if (!subscription?.endpoint) {
      return NextResponse.json({ error: 'Invalid subscription' }, { status: 400 });
    }
    await saveSubscription(subscription);
    const subs = await getSubscriptions();
    return NextResponse.json({ ok: true, deviceCount: subs.length });
  } catch (err) {
    console.error('POST /api/push/subscribe error:', err);
    return NextResponse.json({ error: 'Failed to save subscription' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const body = await request.json();
    if (body?.endpoint) {
      await removeSubscription(body.endpoint);
    }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: true });
  }
}
