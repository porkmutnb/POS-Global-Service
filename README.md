# POS Global Service

ระบบ POS (Point of Sale) แบบครบวงจรที่พัฒนาด้วยสถาปัตยกรรมสมัยใหม่ แยกส่วน Frontend และ Backend อย่างชัดเจน เพื่อประสิทธิภาพและการขยายระบบในอนาคต

## โครงสร้างโปรเจกต์ (Project Structure)

โปรเจกต์นี้ประกอบด้วย 2 ส่วนหลัก:

- **[`pos-backend/`](./pos-backend/)**: บริการ API พัฒนาด้วย **NestJS** และ **Prisma ORM** ทำหน้าที่จัดการข้อมูลและ Business Logic รวมถึงการยืนยันตัวตนด้วย JWT
- **[`pos-frontend/`](./pos-frontend/)**: เว็บแอปพลิเคชันส่วนหน้า พัฒนาด้วย **Next.js**, **React**, และ **Tailwind CSS** ทำหน้าที่ติดต่อกับผู้ใช้งาน

## สถาปัตยกรรมและเทคโนโลยีที่ใช้ (Tech Stack)

- **Frontend**: Next.js 16, React 19, Tailwind CSS 4, React Query, Axios
- **Backend**: NestJS 11, Prisma ORM, PostgreSQL, Passport/JWT
- **Database**: PostgreSQL
- **Deployment**: Docker & Docker Compose

## วิธีการ Build และใช้งาน Service บน Docker

ในการรันระบบทั้งหมด (Frontend, Backend, และ Database) ผ่าน Docker แนะนำให้ใช้ `docker-compose` เพื่อความสะดวกในการเชื่อมต่อแต่ละคอนเทนเนอร์เข้าด้วยกัน

### 1. เตรียมไฟล์ Environment
ตรวจสอบให้แน่ใจว่าได้ตั้งค่าไฟล์ `.env` ในโฟลเดอร์ `pos-backend/` และ `pos-frontend/` เรียบร้อยแล้ว (ดูรายละเอียดตัวแปรที่ต้องใช้ใน README ของแต่ละโฟลเดอร์)

### 2. คำสั่งรัน Docker
เมื่อมีไฟล์ `Dockerfile` ในแต่ละเซอร์วิสและ `docker-compose.yml` ที่ root directory แล้ว คุณสามารถใช้คำสั่งนี้เพื่อสร้าง image และเริ่มการทำงานของ container ทั้งหมด:

```bash
# Build และรันคอนเทนเนอร์ทั้งหมดในโหมด Background
docker-compose up -d --build
```

### 3. การตรวจสอบสถานะ
```bash
# ดูสถานะของคอนเทนเนอร์ที่ทำงานอยู่
docker-compose ps

# ดู Logs ของระบบ
docker-compose logs -f
```

### 4. การปิดการทำงาน
```bash
# ปิดการทำงานและลบ Container
docker-compose down
```

> **หมายเหตุสำหรับการเขียน `docker-compose.yml`**: คุณควรตั้งค่า Network ให้ Frontend (ใช้งานพอร์ต 3001) และ Backend (ใช้งานพอร์ต 3000) อยู่ในวงเดียวกัน และตั้งค่า Database (PostgreSQL บนพอร์ต 5432) พร้อมกับสร้าง Volume เก็บข้อมูลเพื่อไม่ให้ข้อมูลสูญหายเมื่อคอนเทนเนอร์ถูกลบ
