# Peacetar Pink App Studio — Version 10 Final (V10)

แอปพลิเคชันศิลปิน **Peacetar Pink (พีสต้าร์พิ้ง)** พร้อมแพลตฟอร์มเกม 2 เกมหลักที่แยกไฟล์และโหลดแบบ Lazy Loading เพื่อความเสถียร ปลอดภัย และ **ทำงานฟรี 100% บน GitHub Pages โดยไม่มีค่าเช่าเซิร์ฟเวอร์**

## โครงสร้างไฟล์ V10 (13 ไฟล์ — Static ล้วน 0 บาท)
- `index.html` — หน้าหลักแอป, หน้าเปิดตัว (Splash Screen แบบแตะเพื่อเข้า), แท็บเกม/เพลง/โซเชียล/ติดตั้งแอป, หน้าต่างเซฟเกม
- `app.js` — สคริปต์ควบคุมหน้าหลักของแอป (แยกออกจาก `index.html` เพื่อลด `unsafe-inline` ใน CSP), ระบบเปิด/ปิดเกม, Browser History (`popstate`), และระบบตรวจสอบความถูกต้องของ Save/Import
- `games/climb.html` — เกม **1. ปีนฟ้าไปหาต้าร์** (10 ด่าน, 22 ตัวละคร, 4 จุดพัก, 5 มินิเกม, เช็คอินรายวัน 7 วัน, ปุ่มพักเกม ⏸️, สถิติเวลาเคลียร์ด่าน 10)
- `games/fighter.html` — เกม **2. ต่อสู้กับต้าร์จัง (Beast Fighter)** (1P สู้ AI / Local 2P เครื่องเดียวกัน / Online P2P ฟรีผ่าน PeerJS เมื่อมีเน็ต พร้อมตัวตรวจสถานะออฟไลน์และ Timeout 12 วินาที)
- `pt_studio.js`, `pt_studio.css` — ระบบ Artist Studio (`?studio=1`) และบันทึกปัญหาในอุปกรณ์ (ไม่มีระบบเสียเงิน ไม่มีเซิร์ฟเวอร์)
- `manifest.json`, `sw.js`, `icon-192.png`, `icon-512.png`, `apple-touch-icon.png` — ระบบ PWA สำหรับติดตั้งลงหน้าจอโฮมและเล่นออฟไลน์ (`peacetar-app-v10-free`)

## วิธีทดสอบในเครื่อง (Local)
```bash
python3 -m http.server 8080
```
แล้วเปิดเบราว์เซอร์ไปที่ `http://localhost:8080/`

## วิธีอัปโหลดขึ้น GitHub Pages (ฟรี 0 บาท)
1. แตกไฟล์ `Peacetar-Pink-App-Studio-V10-Final.zip`
2. อัปโหลดไฟล์และโฟลเดอร์ทั้งหมด (`index.html`, `app.js`, โฟลเดอร์ `games/`, `sw.js`, `pt_studio.js`, `pt_studio.css`, `manifest.json`, ไอคอนทั้ง 3 ไฟล์ และ `README-TH.md`) ไปยัง Repository บน GitHub
3. ไปที่ **Settings → Pages** เลือก Branch `main` และโฟลเดอร์ `/ (root)` แล้วกด **Save**
4. รอ 1–2 นาที แล้วเปิดลิงก์ GitHub Pages เล่นได้ทันทีบน iPhone, Android และคอมพิวเตอร์
