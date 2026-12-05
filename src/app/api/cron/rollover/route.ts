import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const auth = request.headers.get('authorization');
  if (secret && auth !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return NextResponse.json({ skipped: true });

  const admin = createClient(url, serviceKey);
  const { data: statsList } = await admin.from('user_stats').select('user_id, weekly_streak');

  for (const row of statsList || []) {
    const { data: vids } = await admin.from('videos').select('id, channel, stage').eq('user_id', row.user_id);
    const googleDone = (vids || []).filter((v) => v.channel === 'google' && v.stage === 'done').length;
    const ytDone = (vids || []).filter((v) => v.channel === 'youtube' && v.stage === 'done').length;
    const metGoal = googleDone >= 2;

    await admin.from('weekly_history').insert({
      user_id: row.user_id,
      week_label: `สัปดาห์สิ้นสุด ${new Date().toLocaleDateString('th-TH')}`,
      google_done: googleDone,
      yt_done: ytDone,
      met_goal: metGoal,
    });

    await admin.from('user_stats').update({
      weekly_streak: metGoal ? (row.weekly_streak || 0) + 1 : 0,
      updated_at: new Date().toISOString(),
    }).eq('user_id', row.user_id);

    await admin.from('videos').delete().eq('user_id', row.user_id).eq('stage', 'done');
  }

  return NextResponse.json({ ok: true });
}
