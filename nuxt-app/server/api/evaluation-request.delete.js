// ========== API ลบคำร้องการประเมิน ==========
// DELETE /api/evaluation-request
// ลบคำร้องการประเมินตามรหัส

import { getDb } from '../db.js';

export default defineEventHandler(async (event) => {
  try {
    // ========== ดึง id จาก Query ==========
    const { id, requestId } = getQuery(event) || {};
    const requestId_ = id || requestId;
    
    if (!requestId_) {
      setResponseStatus(event, 400);
      return { error: 'ต้องระบุ id' };
    }

    // ========== ลบคำร้องจากฐานข้อมูล ==========
    const db = await getDb();
    const [result] = await db.query('DELETE FROM evaluation_requests WHERE id = ?', [requestId_]);

    // ========== ตรวจสอบผลลัพธ์ ==========
    if (result.affectedRows === 0) {
      setResponseStatus(event, 404);
      return { error: 'ไม่พบคำร้องการประเมิน' };
    }

    return { message: 'ลบสำเร็จ' };
  } catch (err) {
    console.error('evaluation-request.delete error:', err);
    setResponseStatus(event, 500);
    return { error: 'เกิดข้อผิดพลาด' };
  }
});
