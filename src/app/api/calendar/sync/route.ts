import { NextResponse } from 'next/server';
import { createServerSupabase } from '@/lib/supabase/server';

export async function POST(request: Request) {
  const supabase = await createServerSupabase();
  if (!supabase) {
    return NextResponse.json({ error: 'ยังไม่ได้ตั้งค่า Supabase ใน .env.local' }, { status: 400 });
  }

  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.user) {
    return NextResponse.json({ error: 'กรุณาล็อกอินด้วยบัญชี Google ก่อนซิงค์' }, { status: 401 });
  }

  const body = await request.json().catch(() => ({}));
  const providerToken = body.providerToken || session.provider_token;
  if (!providerToken) {
    return NextResponse.json({
      error: 'ไม่พบสิทธิ์เข้าถึง Google Calendar กรุณากดออกจากระบบแล้วล็อกอินด้วย Google ใหม่อีกครั้ง',
    }, { status: 403 });
  }

  const userId = session.user.id;
  const nowIso = new Date().toISOString();
  const nextWeekIso = new Date(Date.now() + 7 * 86400000).toISOString();
  let pulledCount = 0;
  let pushedCount = 0;

  // 1. ดึง Event จาก Google Calendar (7 วันข้างหน้า)
  const calRes = await fetch(
    `https://www.googleapis.com/calendar/v3/calendars/primary/events?timeMin=${encodeURIComponent(nowIso)}&timeMax=${encodeURIComponent(nextWeekIso)}&singleEvents=true&orderBy=startTime`,
    { headers: { Authorization: `Bearer ${providerToken}` } }
  );

  if (calRes.ok) {
    const calData = await calRes.json();
    const items = Array.isArray(calData.items) ? calData.items : [];
    for (const item of items) {
      if (!item.start?.dateTime || !item.end?.dateTime || !item.summary) continue;
      const startDt = new Date(item.start.dateTime);
      const endDt = new Date(item.end.dateTime);
      const { data: existing } = await supabase
        .from('schedule_events')
        .select('id')
        .eq('user_id', userId)
        .eq('google_event_id', item.id)
        .maybeSingle();

      if (!existing) {
        await supabase.from('schedule_events').insert({
          user_id: userId,
          day_of_week: startDt.getDay(),
          start_time: startDt.toTimeString().slice(0, 5),
          end_time: endDt.toTimeString().slice(0, 5),
          title: item.summary,
          room: item.location || '',
          category: 'study',
          google_event_id: item.id,
          synced: true,
        });
        pulledCount++;
      }
    }
  }

  // 2. ส่งเดดไลน์คลิปและวันสอบที่ยังไม่มี google_event_id กลับไปลง Google Calendar
  const { data: pendingVideos } = await supabase
    .from('videos')
    .select('*')
    .eq('user_id', userId)
    .eq('synced', true)
    .is('google_event_id', null)
    .neq('stage', 'done');

  for (const vid of pendingVideos || []) {
    const isGoogle = vid.channel === 'google';
    const startISO = `${vid.due_date}T${isGoogle ? '22:30:00' : '18:00:00'}+07:00`;
    const endISO = `${vid.due_date}T${isGoogle ? '23:59:00' : '19:00:00'}+07:00`;
    const pushRes = await fetch('https://www.googleapis.com/calendar/v3/calendars/primary/events', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${providerToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        summary: `${isGoogle ? '[Google Ambassador]' : '[YouTube]'} ${vid.title}`,
        description: vid.notes || 'สร้างจากเว็บแอป MyDay',
        start: { dateTime: startISO },
        end: { dateTime: endISO },
        reminders: { useDefault: false, overrides: [{ method: 'popup', minutes: 120 }, { method: 'popup', minutes: 1440 }] },
      }),
    });

    if (pushRes.ok) {
      const created = await pushRes.json();
      await supabase.from('videos').update({ google_event_id: created.id }).eq('id', vid.id);
      pushedCount++;
    }
  }

  return NextResponse.json({
    ok: true,
    pulledCount,
    pushedCount,
    syncedAt: new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' }),
  });
}
