# MyDay — เว็บแอปตารางเรียน การบ้าน และติดตามคลิป (PWA)

โปรเจกต์ระบบจริงสำหรับใช้งานข้าม **iPhone, iPad และ Windows** พร้อมซิงค์ออนไลน์ผ่าน Supabase, เชื่อม **Google Calendar แบบ 2 ทาง**, แจ้งเตือน **Smart Rescue** และรีเซ็ตโควต้าอัตโนมัติทุกวันจันทร์

## ขั้นตอนที่ 1: รันทดสอบบนเครื่อง Windows ทันที
1. แตกไฟล์ `myday-app.zip` แล้วเปิดโฟลเดอร์ด้วย Terminal / VS Code
2. รันคำสั่ง:
   ```bash
   npm install
   npm run dev
   ```
3. เปิดเบราว์เซอร์ไปที่ `http://localhost:3000` (ใช้งานแบบเก็บข้อมูลในเครื่องได้ทันทีแม้ยังไม่ได้ใส่คีย์คลาวด์)

## ขั้นตอนที่ 2: ตั้งค่าซิงค์ออนไลน์ฟรี (Supabase + Google Login)
1. สมัครและสร้างโปรเจกต์ฟรีที่ **Supabase** (supabase.com)
2. ไปที่ **SQL Editor** แล้วคัดลอกโค้ดทั้งหมดในไฟล์ `supabase/schema.sql` ไปกด **Run**
3. ไปที่ **Project Settings → API** แล้วคัดลอก `Project URL`, `anon key` และ `service_role key` มาใส่ในไฟล์ `.env.local` (คัดลอกโครงจาก `.env.example`)
4. เปิดใช้ **Google Provider** ใน Supabase (**Authentication → Providers → Google**) และเปิด **Google Calendar API** ใน Google Cloud Console พร้อมใส่ Redirect URL ของ Supabase

## ขั้นตอนที่ 3: สร้างคีย์แจ้งเตือน Push Notification ฟรี
รันคำสั่งใน Terminal:
```bash
npx web-push generate-vapid-keys
```
แล้วนำ `Public Key` และ `Private Key` ไปใส่ใน `.env.local`

## ขั้นตอนที่ 4: ขึ้นเว็บฟรีด้วย Vercel และติดตั้งบน iPhone / iPad
1. อัปโหลดโปรเจกต์ขึ้น GitHub แล้วเชื่อมต่อกับ **Vercel** (vercel.com) พร้อมใส่ Environment Variables จาก `.env.local`
2. ไฟล์ `vercel.json` ตั้งเวลาอัตโนมัติไว้ให้แล้ว:
   - เตือน **Smart Rescue** วันศุกร์ 19:00 น. และวันเสาร์ 10:00 น. (เวลาไทย)
   - รีเซ็ตโควต้าและบันทึก **Streak** อัตโนมัติหลังวันอาทิตย์ 23:59 (วันจันทร์ 00:05 น. เวลาไทย)
3. เปิดลิงก์เว็บแอปด้วย **Safari บน iPhone หรือ iPad** → กดปุ่ม **Share → Add to Home Screen** → เปิดแอปจากหน้าจอโฮมแล้วกดไอคอนกระดิ่งเพื่ออนุญาตแจ้งเตือนได้เลย
