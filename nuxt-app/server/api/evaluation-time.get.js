// ========================================
// IMPORTS - นำเข้า Modules
// ========================================
import { getDb } from '../db.js';

// ========================================
// HANDLER - ฟังก์ชันจัดการ GET /api/evaluation-time
// ========================================
/**
 * API สำหรับดึงช่วงเวลาการประเมินปัจจุบัน
 * GET /api/evaluation-time
 *
 * Responses:
 * - 200: ดึงข้อมูลสำเร็จ
 *   {
 *     start: string/datetime,
 *     end: string/datetime
 *   }
 *   ถ้าไม่มีข้อมูล:
 *   {
 *     start: null,
 *     end: null
 *   }
 * - 500: ข้อผิดพลาดเซิร์ฟเวอร์
 */
export default defineEventHandler(async (event) => {
  try {
    // ========================================
    // 1. เตรียมการเชื่อมต่อฐานข้อมูล
    // ========================================
    const db = await getDb();

    // ========================================
    // 2. ดึงข้อมูล Evaluation Time ล่าสุด
    // ========================================
    /**
     * SELECT * FROM evaluation_time ORDER BY id DESC LIMIT 1
     * 
     * ดึงแถวล่าสุดจากตาราง evaluation_time
     * (เรียงลำดับจาก id สูงสุดก่อน แล้วเอาแถวแรก)
     */
    const result = await db.query('SELECT * FROM evaluation_time ORDER BY id DESC LIMIT 1');
    const rows = Array.isArray(result[0]) ? result[0] : [];

    // ========================================
    // 3. ตรวจสอบว่ามีข้อมูลหรือไม่
    // ========================================
    /**
     * ถ้าไม่มีข้อมูล evaluation time ในตาราง
     * → ส่ง { start: null, end: null }
     */
    if (!rows || rows.length === 0) {
      return { start: null, end: null };
    }

    // ========================================
    // 4. ส่งข้อมูลกลับ
    // ========================================
    /**
     * ส่ง response 200 พร้อม start และ end
     */
    return { start: rows[0].start, end: rows[0].end };
  } catch (e) {
    // ========================================
    // 5. จัดการข้อผิดพลาด
    // ========================================
    /**
     * ถ้ามี error ที่ไม่คาดคิด → ส่ง error message
     */
    return { error: e.message };
  }
});
