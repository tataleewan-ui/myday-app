import { NextResponse } from 'next/server';
import { sendPushToAll } from '@/lib/pushStore';

export async function POST() {
  try {
    const res = await sendPushToAll({
      title: 'MyDay • แจ้งเตือนพร้อมใช้งานแล้ว!',
      body: 'ระบบจะเตือนก่อนเข้าเรียน 10 นาที, เมื่อถึงเวลา To-Do และสรุปการบ้าน/สอบตอนเช้าให้คุณอัตโนมัติ',
      url: '/',
    });
    if (!res.configured) {
      return NextResponse.json({ error: 'ยังไม่ได้ตั้งค่า VAPID Keys บนเซิร์ฟเวอร์' }, { status: 400 });
    }
    if (res.total === 0) {
      return NextResponse.json({ error: 'ยังไม่มีอุปกรณ์ที่เปิดแจ้งเตือน กรุณากดเปิดแจ้งเตือนก่อน' }, { status: 400 });
    }
    return NextResponse.json({ ok: true, sent: res.sent, total: res.total });
  } catch (err) {
    console.error('POST /api/push/test error:', err);
    return NextResponse.json({ error: 'ส่งแจ้งเตือนทดสอบไม่สำเร็จ' }, { status: 500 });
  }
}
