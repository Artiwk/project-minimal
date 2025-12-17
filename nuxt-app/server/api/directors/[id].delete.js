// ========================================
// IMPORTS - นำเข้า Modules
// ========================================
import { getDb } from '../../db.js';

// ========================================
// HANDLER - ฟังก์ชันจัดการ DELETE /api/directors/[id]
// ========================================
/**
 * API สำหรับลบกรรมการ (director)
 * DELETE /api/directors/[id]
 *
 * Route params:
 * - id: number (required) - ID ของกรรมการที่จะลบ
 *
 * Responses:
 * - 200: ลบสำเร็จ
 * - 400: ขาดพารามิเตอร์ id
 * - 404: ไม่พบกรรมการ
 * - 500: ข้อผิดพลาดเซิร์ฟเวอร์
 */
export default defineEventHandler(async (event) => {
  try {
    // ========================================
    // 1. ดึง ID จาก Route Parameters
    // ========================================
    const id = event.context.params?.id;
    if (!id) {
      setResponseStatus(event, 400);
      return { error: 'ไม่พบ id ของกรรมการที่จะลบ' };
    }

    // ========================================
    // 2. เตรียมการเชื่อมต่อฐานข้อมูล
    // ========================================
    const db = await getDb();

    // ========================================
    // 3. ดำเนินการลบ (เฉพาะ role = 'director')
    // ========================================
    /**
     * DELETE FROM users WHERE id = ? AND role = 'director'
     * - ตรวจสอบ role เพื่อป้องกันการลบผู้ใช้ประเภทอื่นโดยไม่ได้ตั้งใจ
     */
    const [result] = await db.query('DELETE FROM users WHERE id = ? AND role = ?', [id, 'director']);

    // ========================================
    // 4. ตรวจสอบผลการลบ
    // ========================================
    if (result && result.affectedRows && result.affectedRows > 0) {
      setResponseStatus(event, 200);
      return { message: 'ลบกรรมการเรียบร้อย' };
    }

    // ========================================
    // 5. ไม่พบกรรมการ
    // ========================================
    setResponseStatus(event, 404);
    return { error: 'ไม่พบกรรมการ หรือ ไม่มีสิทธิ์ในการลบ' };
  } catch (err) {
    // ========================================
    // 6. จัดการข้อผิดพลาด
    // ========================================
    console.error('directors.[id].delete error', err);
    setResponseStatus(event, 500);
    return { error: 'เกิดข้อผิดพลาดภายในเซิร์ฟเวอร์' };
  }
});
