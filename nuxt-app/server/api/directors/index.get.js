// ========== API ดึงข้อมูลกรรมการทั้งหมด ==========
// GET /api/directors
// ส่งคืนรายชื่อผู้ใช้ที่มี role = 'director'

import { getDb } from '../../db.js';

export default defineEventHandler(async (event) => {
  try {
    const db = await getDb();

    // ========== ดึงข้อมูลกรรมการจากฐานข้อมูล ==========
    // ดึงเฉพาะฟิลด์ที่ปลอดภัย (ไม่ส่งรหัสผ่าน)
    const [rows] = await db.query(
      "SELECT id, firstname, lastname, email, department FROM users WHERE role = ?",
      ['director']
    );

    setResponseStatus(event, 200);
    return Array.isArray(rows) ? rows : [];
  } catch (err) {
    console.error('Directors API error:', err);
    setResponseStatus(event, 500);
    return { error: 'ไม่สามารถดึงข้อมูลกรรมการได้' };
  }
});

