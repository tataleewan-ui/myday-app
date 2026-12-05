import { NextResponse } from 'next/server';
import webpush from 'web-push';
import { createClient } from '@supabase/supabase-js';

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const auth = request.headers.get('authorization');
  if (secret && auth !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const pubKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privKey = process.env.VAPID_PRIVATE_KEY;

  if (!url || !serviceKey || !pubKey || !privKey) {
    return NextResponse.json({ skipped: true, reason: 'Missing env vars' });
  }

  webpush.setVapidDetails(process.env.VAPID_SUBJECT || 'mailto:admin@example.com', pubKey, privKey);
  const admin = createClient(url, serviceKey);

  const { data: users } = await admin.from('user_stats').select('user_id, push_subscription').not('push_subscription', 'is', null);
  let sent = 0;

  for (const row of users || []) {
    const { data: vids } = await admin
      .from('videos')
      .select('stage')
      .eq('user_id', row.user_id)
      .eq('channel', 'google');

    const doneCount = (vids || []).filter((v) => v.stage === 'done').length;
    if (doneCount < 2) {
      const payload = JSON.stringify({
        title: 'MyDay • Smart Rescue Alert',
        body: `สัปดาห์นี้ส่งคลิป Google แล้ว ${doneCount}/3 คลิป (ขาดอีก ${2 - doneCount} คลิปขั้นต่ำก่อนวันอาทิตย์ 23:59)`,
        url: '/',
      });
      try {
        await webpush.sendNotification(row.push_subscription, payload);
        sent++;
      } catch {
        // Subscription expired
      }
    }
  }

  return NextResponse.json({ ok: true, sent });
}
