# Winterwish • Christmas 2026 (`xmas.thecottageudon.com`)

เว็บการ์ดคริสต์มาสภาษาไทยบน **Cloudflare Workers + D1** ออกแบบมาสำหรับแชร์ทาง LINE โดยเฉพาะ

## ฟีเจอร์หลัก
- **ลิงก์ตัวเลขประจำผู้รับ** เช่น `https://xmas.thecottageudon.com/140985` เก็บข้อมูลชื่อผู้รับ คำอวยพร ชื่อผู้ส่ง และภาพ Thumbnail บน **Cloudflare D1**
- **แสดงผลเต็มจอใน LINE In-App Browser** พร้อมแอนิเมชันไฟต้นคริสต์มาสและซานต้ายื่นของขวัญ
- **ผู้รับเปิดได้เฉพาะการ์ดของตัวเอง** ไม่มีปุ่มสร้างหรือส่งการ์ดต่อ และหน้าแรก `/` ไม่เปิดให้บุคคลทั่วไปสร้างการ์ด
- **ภาพ Thumbnail ในแชท LINE เฉพาะรายบุคคล** (`og:image` ขนาด `1200×630` JPEG ที่ `/og/<id>.jpg`) แสดงชื่อผู้รับ คำอวยพร และชื่อผู้ส่งบนฉากหมู่บ้านคริสต์มาสและซานต้า
- **ระบบแอดมิน (`/admin`)** ล็อกด้วยรหัสผ่าน (`ADMIN_PASSWORD`) สำหรับสร้าง แก้ไข ลบ ค้นหาการ์ด คัดลอกลิงก์ และดูตัวอย่างภาพ LINE Thumbnail

## รันทดสอบบนเครื่อง

```sh
npm install
printf 'ADMIN_PASSWORD=<your-admin-password>\n' > .dev.vars
npm run db:migrate:local
npm run dev
```

- หน้าแอดมิน: `http://127.0.0.1:8787/admin`
- หน้าการ์ดผู้รับ: `http://127.0.0.1:8787/<เลขการ์ด>`

## Deploy ขึ้น Cloudflare

```sh
npx wrangler d1 create xmascard-db
# นำ database_id ที่ได้ไปใส่ใน wrangler.jsonc
npm run db:migrate:remote
printf '<your-admin-password>' | npx wrangler secret put ADMIN_PASSWORD
npm run deploy
```
