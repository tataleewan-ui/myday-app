# กฎเหล็กบังคับใช้สกิลอัตโนมัติ — โปรเจกต์ `My Day` (MyDay App)

> [!IMPORTANT]
> **กฎการใช้สกิลอัตโนมัติอย่างชาญฉลาด (SMART CONTEXT-AWARE SKILL SELECTION):**
> สกิลทั้งหมดใน `.agents/skills/` คือ **ตัวช่วยหลักประจำโปรเจกต์ `D:\งาน\My Day`** ที่ AI ต้องเรียกใช้โดยอัตโนมัติโดยที่ผู้ใช้ไม่ต้องบอก แต่ **ต้องวิเคราะห์สถานการณ์จริงและเลือกหยิบเฉพาะสกิลที่เหมาะสมกับงานตรงหน้ามากที่สุดเท่านั้น** ห้ามฝืนใช้ทุกสกิลพร้อมกันในงานที่ไม่เกี่ยวข้อง (เช่น สร้างหน้าใหม่ใช้ `hallmark` + `ui-ux-pro-max`, แก้หน้าเดิมใช้ `unslop`, แก้ฐานข้อมูลใช้ `supabase`, แก้บั๊กทั่วไปใช้ `ponytail`)

## สกิลบังคับประจำโปรเจกต์ (อยู่ใน `.agents/skills/`)

1. **`supabase`** (`.agents/skills/supabase/SKILL.md`)
   - **ใช้เมื่อ:** ออกแบบตารางฐานข้อมูล, เขียน Migration, ตั้งค่า Row Level Security (RLS), Auth, Realtime หรือ Query ข้อมูล Supabase
2. **`vercel-react-best-practices`** (`.agents/skills/vercel-react-best-practices/SKILL.md`)
   - **ใช้เมื่อ:** เขียนหรือรีแฟกเตอร์โค้ด React 19 และ Next.js 15 (App Router, Server/Client Components, Data Fetching, Caching, Bundle Optimization)
3. **`ui-ux-pro-max`**, **`design-system`**, และ **`ui-styling`** (`.agents/skills/ui-ux-pro-max/SKILL.md` ฯลฯ)
   - **ใช้เมื่อ:** ออกแบบธีมสี, วาง Design Tokens, ตัวแปร CSS และสร้าง Component ด้วย Tailwind/shadcn
4. **`hallmark`** (`.agents/skills/hallmark/SKILL.md`)
   - **ใช้เมื่อ:** สร้างหน้าใหม่หรือโมดูล UI ใหม่ตั้งแต่ต้น เพื่อให้ได้งานที่ดูเหมือนนักออกแบบทำจริง ไม่ดูเหมือนเว็บ AI สำเร็จรูป (ยึดกฎ The Floor 16 ข้อ)
5. **`unslop`** (`.agents/skills/unslop/SKILL.md` และ `references/signs.th.md`)
   - **ใช้เมื่อ:** ปรับปรุงหรือตรวจสอบหน้า UI ที่มีอยู่แล้ว ให้ปลอดจาก AI Slop 30 จุด (ระยะห่างตาราง 4px, ไอคอนเส้นชุดเดียวกัน, ไม่มีแสงนีออน/ไล่สีม่วง, ข้อความเรียบง่ายไม่ตะโกน)
6. **`ponytail`** (`.agents/skills/ponytail/SKILL.md`)
   - **ใช้เมื่อ:** เขียนโค้ด แก้บั๊ก หรือรีแฟกเตอร์ทุกครั้ง ให้ได้โค้ดที่สั้น ตรงจุด และไม่ Over-engineer

## สไตล์การออกแบบประจำโปรเจกต์
- อ่านและยึดตาม `DESIGN.md` ที่รากโปรเจกต์เสมอ (Dual Mode: Calm Light Default, Accent Slate Blue/Cobalt, Microcopy กระชับสุภาพ, IBM Plex Sans Thai + Inter tabular-nums)
