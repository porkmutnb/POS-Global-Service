# POS Backend Service

ระบบ Backend API สำหรับ POS Global Service พัฒนาบน **NestJS** framework ร่วมกับ **Prisma ORM** และใช้ฐานข้อมูล **PostgreSQL**

## คุณสมบัติหลัก (Features)

- RESTful API สร้างด้วยโครงสร้างที่แข็งแกร่งของ NestJS (v11)
- Database ORM ด้วย Prisma สำหรับจัดการ PostgreSQL
- ระบบ Authentication และ Authorization ด้วย JWT (JSON Web Token) และ Passport
- รองรับการทำ Data Validation และ Transformation ผ่าน `class-validator` และ `class-transformer`

## สิ่งที่ต้องเตรียม (Prerequisites)

- Node.js (แนะนำ v20 ขึ้นไป)
- PostgreSQL (ทำงานในเครื่อง หรือรันผ่าน Docker)

## การติดตั้ง (Installation)

1. เข้าสู่โฟลเดอร์ backend:

   ```bash
   cd pos-backend
   ```

2. ติดตั้ง Dependencies:

   ```bash
   npm install
   ```

3. ตั้งค่า Environment Variables:
   สร้างไฟล์ `.env` และกำหนดค่าให้ตรงกับ Database ของคุณ ดังตัวอย่าง:
   ```env
   PORT=3000
   DATABASE_URL="postgresql://[USER]:[PASSWORD]@localhost:5432/[DBNAME]?schema=public"
   SUPER_ADMIN_USERNAME=[USERNAME_SUPER_ADMIN]
   SUPER_ADMIN_PASSWORD=[PASSWORD_SUPER_ADMIN]
   SUPER_ADMIN_EMAIL=[EMAIL_SUPER_ADMIN]
   JWT_SECRET=[JWT_SALT]
   ```

## การจัดการฐานข้อมูล (Database Management)

ก่อนรัน Service ต้องซิงค์ Schema ของ Prisma เข้ากับฐานข้อมูล:

```bash
# สร้าง Prisma Client
npx prisma generate

# อัปเดตโครงสร้างฐานข้อมูล
npx prisma db push
# หรือใช้ migrate (สำหรับโปรดักชั่น)
npx prisma migrate dev
```

(ทางเลือก) หากมีไฟล์ Seed สามารถรันเพื่อสร้างข้อมูลเริ่มต้น:

```bash
npm run prisma:seed
```

## การรัน Service (Running the app)

```bash
# โหมด Development
npm run start

# โหมด Development แบบ Watch (ทำงานและรีเฟรชเมื่อมีการแก้โค้ด)
npm run start:dev

# โหมด Production
npm run build
npm run start:prod
```

## การทดสอบ (Testing)

```bash
# Unit tests
npm run test

# e2e tests
npm run test:e2e

# test coverage
npm run test:cov
```
