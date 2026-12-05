# DESIGN.md — My Day (`D:\งาน\My Day`)

> มาตรฐานการออกแบบ UI/UX ประจำโปรเจกต์ **MyDay App** (ยึดกฎ Anti-Slop 30 จุดของ `unslop`, กฎ The Floor 16 ข้อของ `hallmark`, และ Design Tokens จาก `ui-ux-pro-max`)

## 1. บรรยากาศและธีมสี (Dual Mode — Calm Light Mode Default)
รองรับทั้ง **Light Mode** และ **Dark Mode** โดยตั้งค่า **Light Mode สบายตาเป็นค่าเริ่มต้น**

### Light Mode (Default)
- **Background (Canvas):** `#FAFAFA` (Quiet Neutral Off-White)
- **Surface (Cards / Panels):** `#FFFFFF`
- **Surface Hover / Secondary:** `#F3F4F6`
- **Hairline Border:** `rgba(0, 0, 0, 0.07)`
- **Text Primary:** `#111827`
- **Text Secondary / Muted:** `#6B7280`

### Dark Mode
- **Background (Canvas):** `#111317` (Soft Charcoal)
- **Surface (Cards / Panels):** `#181B21`
- **Surface Hover / Secondary:** `#21252E`
- **Hairline Border:** `rgba(255, 255, 255, 0.08)`
- **Text Primary:** `#F3F4F6`
- **Text Secondary / Muted:** `#9CA3AF`

### สีเด่นประจำแอป (Accent Color — ใช้ 1–2 จุดต่อหน้าเท่านั้น)
- **Slate Blue / Cobalt (สุขุม มืออาชีพ):** `#2563EB` (Light) / `#3B82F6` (Dark)
- **Soft Accent Tint (เฉพาะพื้นหลังสถานะ Active/Selected):** `rgba(37, 99, 235, 0.08)`

## 2. ตัวอักษรและระยะห่าง (Typography & Spacing)
- **ภาษาไทย:** `IBM Plex Sans Thai` (ห้ามถ่าง letter-spacing ภาษาไทยเด็ดขาด)
- **ภาษาอังกฤษ & ตัวเลข:** `Inter` + `font-variant-numeric: tabular-nums` สำหรับเวลา, วันที่, ตัวนับงาน
- **น้ำหนักตัวอักษร:** ใช้ `400` และ `500` เป็นหลัก แล้วใช้ขนาด (Scale) แบ่งลำดับความสำคัญ
- **Spacing Scale:** ตารางระยะห่างทีละ **4px** (`4, 8, 12, 16, 24, 32px`), แถวในลิสต์งานสูงเท่ากัน, ในกลุ่มชิด ระหว่างกลุ่มห่าง
- **Border Radius:** ปุ่ม `8–10px`, การ์ด `12–16px`

## 3. โทนภาษาและข้อความ (Copywriting & Microcopy)
- **สไตล์ภาษา:** เรียบง่าย สุภาพ กระชับ ตรงประเด็น
- **หัวข้อหน้า:** ใช้ชื่อหน้าหรือวัน/วันที่จริง เช่น `"ศุกร์ที่ 27 พฤศจิกายน"` หรือ `"งานวันนี้"` — **ห้ามใช้คำทักทายโหลๆ** (เช่น `"ยินดีต้อนรับกลับมา! 👋"`)
- **ไม่มีการตะโกน:** ห้ามใส่เครื่องหมาย `!` หรือ `!!` ในปุ่ม ป้าย หรือข้อความแจ้งเตือน, ช่องค้นหาใช้แค่ `"ค้นหา"`
- **ไอคอน:** ใช้ `lucide-react` ชุดเดียว ขนาด `16–18px` เส้น `1.5` ห้ามใช้อีโมจิแทนไอคอนเมนู/สถานะ และเอา ✨ ออกจากทุกฟีเจอร์ AI

## 4. ข้อห้ามเด็ดขาด (Strict Anti-Slop)
- ห้ามพื้นหลัง/ปุ่มไล่สีม่วง-น้ำเงิน-ชมพู, ห้ามตัวหนังสือไล่สี, ห้ามแสงเรืองนีออน (`box-shadow` เรืองแสง), ห้ามป้าย PRO/New/Beta กระจายทั้งหน้า, ห้ามแอนิเมชันเต้นวนไม่หยุดหรือขยายตัวพร่ำเพรื่อเมื่อเอาเมาส์ชี้
