import { NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';

export const maxDuration = 60;

const EXTRACTION_SCHEMA = {
  type: 'object',
  properties: {
    summary: {
      type: 'string',
      description: 'สรุปสั้นๆ ภาษาไทยว่าพบข้อมูลอะไรในรูปบ้าง',
    },
    schedule: {
      type: 'array',
      description: 'รายการตารางเรียนหรือตารางประจำสัปดาห์ (ถ้ามี)',
      items: {
        type: 'object',
        properties: {
          day_of_week: {
            type: 'integer',
            description: 'วันในสัปดาห์: 0=อาทิตย์, 1=จันทร์, 2=อังคาร, 3=พุธ, 4=พฤหัสบดี, 5=ศุกร์, 6=เสาร์',
          },
          start_time: { type: 'string', description: 'เวลาเริ่มรูปแบบ 24 ชม. เช่น 09:00' },
          end_time: { type: 'string', description: 'เวลาสิ้นสุดรูปแบบ 24 ชม. เช่น 11:00' },
          title: { type: 'string', description: 'ชื่อวิชา รหัสวิชา หรือชื่อกิจกรรม' },
          room: { type: 'string', description: 'ห้องเรียน อาคาร หรือสถานที่ (ถ้าไม่มีใส่ค่าว่าง)' },
          category: {
            type: 'string',
            enum: ['study', 'google', 'youtube', 'personal'],
            description: 'หมวดหมู่ (วิชาเรียนใช้ study, งาน Google ใช้ google, คลิป YouTube ใช้ youtube, อื่นๆ ใช้ personal)',
          },
        },
        required: ['day_of_week', 'start_time', 'end_time', 'title', 'room', 'category'],
      },
    },
    assignments: {
      type: 'array',
      description: 'รายการการบ้าน งานที่ต้องส่ง หรือกำหนดการที่มีเดดไลน์ (ถ้ามี)',
      items: {
        type: 'object',
        properties: {
          subject: { type: 'string', description: 'รหัสวิชา หรือหมวดหมู่สั้นๆ เช่น CS101 หรือ งานทั่วไป' },
          title: { type: 'string', description: 'รายละเอียดงานหรือการบ้าน' },
          due_date: { type: 'string', description: 'วันครบกำหนดรูปแบบ YYYY-MM-DD (ค.ศ.)' },
        },
        required: ['subject', 'title', 'due_date'],
      },
    },
    exams: {
      type: 'array',
      description: 'ตารางสอบ สอบย่อย สอบกลางภาค หรือสอบปลายภาค (ถ้ามี)',
      items: {
        type: 'object',
        properties: {
          subject: { type: 'string', description: 'ชื่อวิชาและรหัสวิชา' },
          exam_type: { type: 'string', description: 'ประเภทการสอบ เช่น สอบย่อย, สอบกลางภาค, สอบปลายภาค' },
          exam_date: { type: 'string', description: 'วันสอบรูปแบบ YYYY-MM-DD (ค.ศ.)' },
          exam_time: { type: 'string', description: 'เวลาสอบ เช่น 09:00 - 12:00' },
          room: { type: 'string', description: 'ห้องสอบหรือสถานที่ (ถ้าไม่มีใส่ค่าว่าง)' },
        },
        required: ['subject', 'exam_type', 'exam_date', 'exam_time', 'room'],
      },
    },
    todos: {
      type: 'array',
      description: 'รายการสิ่งที่ต้องทำทั่วไปที่ไม่ได้มีตารางเวลาหรือเดดไลน์ชัดเจน (ถ้ามี)',
      items: {
        type: 'object',
        properties: {
          title: { type: 'string', description: 'ชื่องานที่ต้องทำ' },
          category: { type: 'string', enum: ['study', 'google', 'youtube', 'personal'] },
        },
        required: ['title', 'category'],
      },
    },
    videos: {
      type: 'array',
      description: 'แผนถ่ายทำหรือกำหนดส่งคลิป GSA / YouTube / ข่าวหุ้น-ข่าวดัง (ถ้ามี)',
      items: {
        type: 'object',
        properties: {
          title: { type: 'string', description: 'ชื่อคลิปหรือหัวข้อคอนเทนต์' },
          channel: { type: 'string', enum: ['google', 'youtube', 'news'] },
          stage: { type: 'string', enum: ['idea', 'script', 'shoot', 'edit', 'done'] },
          due_date: { type: 'string', description: 'วันครบกำหนดรูปแบบ YYYY-MM-DD (ค.ศ.)' },
          notes: { type: 'string', description: 'หมายเหตุเพิ่มเติม' },
        },
        required: ['title', 'channel', 'stage', 'due_date', 'notes'],
      },
    },
  },
  required: ['summary', 'schedule', 'assignments', 'exams', 'todos', 'videos'],
};

export async function GET() {
  const configured = Boolean(process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY);
  return NextResponse.json({ configured });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { imageBase64, mimeType, hint, apiKey: clientApiKey } = body || {};

    if (!imageBase64 || typeof imageBase64 !== 'string') {
      return NextResponse.json({ error: 'กรุณาเลือกรูปภาพก่อนอัปโหลด' }, { status: 400 });
    }

    const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || (typeof clientApiKey === 'string' ? clientApiKey.trim() : '');
    if (!apiKey) {
      return NextResponse.json(
        {
          code: 'MISSING_API_KEY',
          error: 'ยังไม่ได้ตั้งค่า Gemini API Key (สามารถขอฟรีได้ที่ aistudio.google.com/apikey แล้ววางในช่องด้านล่างได้เลย)',
        },
        { status: 400 }
      );
    }

    const todayISO = new Date().toISOString().slice(0, 10);
    const currentYear = new Date().getFullYear();

    const prompt = [
      'คุณคือผู้ช่วยอัจฉริยะสำหรับแอปจัดตารางชีวิต "MyDay"',
      'จงวิเคราะห์รูปภาพที่แนบมา (อาจเป็นตารางเรียนมหาวิทยาลัย/โรงเรียน, ตารางสอบ, ประกาศกำหนดส่งงาน, แผนคอนเทนต์, หรือรายการนัดหมาย) แล้วดึงข้อมูลทั้งหมดออกมาเป็น JSON ตาม schema ที่กำหนดอย่างละเอียดและแม่นยำ',
      '',
      'กฎสำคัญ:',
      `- วันที่ปัจจุบันคือ ${todayISO} (ปี ค.ศ. ${currentYear} / พ.ศ. ${currentYear + 543})`,
      '- แปลงปี พ.ศ. เป็น ค.ศ. เสมอ (ลบ 543) และใช้วันที่รูปแบบ YYYY-MM-DD',
      '- หากรูปเป็นตารางเรียนประจำสัปดาห์ ให้แปลงวันให้ถูกต้อง: อาทิตย์=0, จันทร์=1, อังคาร=2, พุธ=3, พฤหัสบดี=4, ศุกร์=5, เสาร์=6 (รวมถึงตัวย่อ จ./อ./พ./พฤ./ศ./ส./อา. หรือ Mon/Tue/Wed/Thu/Fri/Sat/Sun)',
      '- เวลาในตารางเรียนต้องเป็นรูปแบบ 24 ชม. HH:MM เสมอ เช่น 08:30, 13:00 (ถ้าช่องตารางกินหลายคาบให้รวมเป็น start_time และ end_time ให้ถูกต้อง)',
      '- ถ้ามีรหัสวิชาและชื่อวิชา ให้ใส่รวมกันใน title เช่น "CS101 พื้นฐานการเขียนโปรแกรม"',
      '- ดึงทุกรายการที่มองเห็นให้ครบถ้วน ห้ามข้ามวิชาหรือรายการใดๆ และไม่ต้องเดาข้อมูลที่ไม่มีในรูป',
      '- หมวดหมู่ที่ไม่มีข้อมูลในรูปให้คืนเป็น array ว่าง []',
      hint ? `\nคำแนะนำเพิ่มเติมจากผู้ใช้: ${hint}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    const ai = new GoogleGenAI({ apiKey, apiVersion: 'v1beta' });
    const models = ['gemini-3.5-flash-lite', 'gemma-4-31b-it', 'gemma-4-26b-a4b-it', 'gemini-4-hydrogen'];
    let interaction = null;
    let lastErr: unknown = null;

    for (const model of models) {
      try {
        interaction = await ai.interactions.create({
          model,
          input: [
            { type: 'text', text: prompt },
            {
              type: 'image',
              data: imageBase64,
              mime_type: typeof mimeType === 'string' && mimeType.startsWith('image/') ? mimeType : 'image/jpeg',
            },
          ],
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: EXTRACTION_SCHEMA,
          },
        });
        break;
      } catch (e) {
        lastErr = e;
        const msg = e instanceof Error ? e.message : String(e);
        if (
          msg.includes('503') ||
          msg.includes('429') ||
          msg.includes('high demand') ||
          msg.includes('service_unavailable') ||
          msg.includes('too_many_requests') ||
          msg.includes('Rate limit') ||
          msg.includes('not found')
        ) {
          console.warn(`Model ${model} unavailable, trying fallback...`);
          continue;
        }
        throw e;
      }
    }

    if (!interaction) {
      throw lastErr || new Error('โมเดล AI ใช้งานหนาแน่นชั่วคราว กรุณาลองใหม่อีกครั้งใน 10 วินาที');
    }

    const rawText = interaction.output_text;
    if (!rawText) {
      return NextResponse.json({ error: 'AI ไม่สามารถอ่านข้อมูลจากรูปนี้ได้ ลองใช้รูปที่คมชัดขึ้นครับ' }, { status: 422 });
    }

    const parsed = JSON.parse(rawText);
    return NextResponse.json({
      summary: typeof parsed.summary === 'string' ? parsed.summary : 'วิเคราะห์รูปภาพเรียบร้อยแล้ว',
      schedule: Array.isArray(parsed.schedule) ? parsed.schedule : [],
      assignments: Array.isArray(parsed.assignments) ? parsed.assignments : [],
      exams: Array.isArray(parsed.exams) ? parsed.exams : [],
      todos: Array.isArray(parsed.todos) ? parsed.todos : [],
      videos: Array.isArray(parsed.videos) ? parsed.videos : [],
    });
  } catch (err: unknown) {
    console.error('POST /api/ai/import-image error:', err);
    const message = err instanceof Error ? err.message : 'เกิดข้อผิดพลาดในการวิเคราะห์รูปภาพ';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
