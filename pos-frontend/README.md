# POS Frontend Service

เว็บแอปพลิเคชันส่วนหน้าสำหรับ POS Global Service พัฒนาด้วย **Next.js** framework ร่วมกับสถาปัตยกรรม UI ที่ทันสมัย

## เทคโนโลยีที่ใช้ (Tech Stack)

- **Framework**: Next.js 16 (React 19)
- **Styling**: Tailwind CSS v4
- **State Management & Data Fetching**: React Query (@tanstack/react-query)
- **HTTP Client**: Axios
- **Icons**: Lucide React

## สิ่งที่ต้องเตรียม (Prerequisites)

- Node.js (แนะนำ v20 ขึ้นไป)
- ระบบ Backend ที่กำลังทำงานอยู่เพื่อเรียกใช้ API

## การติดตั้ง (Installation)

1. เข้าสู่โฟลเดอร์ frontend:

   ```bash
   cd pos-frontend
   ```

2. ติดตั้ง Dependencies:

   ```bash
   npm install
   ```

3. สร้างไฟล์ `.env` สำหรับตั้งค่าตัวแปรสภาพแวดล้อม:
   ```env
   # กำหนด URL ของ Backend API
   NEXT_PUBLIC_API_URL=[URL Backend]
   ```

## การรัน Service (Running the app)

```bash
# โหมด Development (จะทำงานที่ http://localhost:3000 หรือพอร์ตถัดไปเช่น 3001 หาก 3000 ถูกใช้งานอยู่)
npm run dev

# สร้าง Production Build
npm run build

# รัน Production Server
npm start
```

## โครงสร้างโฟลเดอร์ที่สำคัญ (Folder Structure)

- `app/`: Next.js App Router (รวบรวมหน้าเว็บ Page และ Layout)
- `components/`: React Components ที่ใช้งานร่วมกัน
- `features/`: โค้ดที่แบ่งย่อยตามฟีเจอร์ของระบบ
- `services/`: ส่วนจัดการ API Calls เพื่อติดต่อกับ Backend
- `public/`: ไฟล์ Static ต่างๆ เช่น รูปภาพ
