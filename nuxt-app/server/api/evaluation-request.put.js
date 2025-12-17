// ========== API อัปเดตสถานะคำขอการประเมิน ==========
// PUT /api/evaluation-request
// อัปเดตสถานะของคำขอการประเมิน (pending, approved, rejected)

import { getDb } from '../db.js';
import { readBody } from 'h3';

export default defineEventHandler(async (event) => {
  try {
    // ========== ดึง id และ status จาก Body ==========
    const { id, status } = await readBody(event) || {};
    
    if (!id || !status) {
      setResponseStatus(event, 400);
      return { error: 'ต้องระบุ id และ status' };
    }

    // ========== อัปเดตสถานะในฐานข้อมูล ==========
    const db = await getDb();
    const [result] = await db.query(
      'UPDATE evaluation_requests SET status = ? WHERE id = ?',
      [status, id]
    );

    // ========== ตรวจสอบผลลัพธ์ ==========
    if (result.affectedRows === 0) {
      setResponseStatus(event, 404);
      return { error: 'ไม่พบคำขอการประเมิน' };
    }

    return { message: 'อัปเดตสถานะสำเร็จ' };
  } catch (err) {
    console.error('evaluation-request.put error:', err);
    setResponseStatus(event, 500);
    return { error: 'เกิดข้อผิดพลาด' };
  }
});
