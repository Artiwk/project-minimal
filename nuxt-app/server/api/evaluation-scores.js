// ========================================
// IMPORTS - นำเข้า Modules
// ========================================
import { getDb } from '../db.js';

// ========================================
// HANDLER - ฟังก์ชันจัดการ /api/evaluation-scores
// ========================================
/**
 * API Route สำหรับจัดการคะแนนการประเมิน
 * 
 * Method ที่สนับสนุน:
 * - GET /api/evaluation-scores: ดึงรายชื่อคะแนนทั้งหมด
 * - POST /api/evaluation-scores: แทนที่คะแนนทั้งหมด (transaction-based)
 *
 * Responses:
 * - 200: สำเร็จ
 * - 400: ข้อมูลไม่ถูกต้อง
 * - 405: Method ไม่ได้รับการสนับสนุน
 * - 500: ข้อผิดพลาดเซิร์ฟเวอร์
 */
export default defineEventHandler(async (event) => {
  const db = await getDb();
  const method = event.node.req.method;

  // ========================================
  // GET - ดึงรายชื่อคะแนนทั้งหมด
  // ========================================
  /**
   * GET /api/evaluation-scores
   * 
   * Response:
   * [
   *   { id, value, label },
   *   ...
   * ]
   * (sorted by value ASC)
   */
  if (method === 'GET') {
    const [rows] = await db.query('SELECT id, `value`, `label` FROM evaluation_scores ORDER BY `value` ASC');
    return rows;
  }

  // ========================================
  // POST - แทนที่คะแนนทั้งหมด
  // ========================================
  /**
   * POST /api/evaluation-scores
   * 
   * Request body: Array ของ score objects
   * [
   *   { value: number, label: string },
   *   ...
   * ]
   * 
   * Process:
   * 1. ลบคะแนนเก่าทั้งหมด
   * 2. เพิ่มคะแนนใหม่
   * 3. ใช้ transaction เพื่อรักษาความสอดคล้อง (atomicity)
   * 
   * Response:
   * { success: true }
   */
  if (method === 'POST') {
    // ========================================
    // 1. ตรวจสอบข้อมูล Request Body
    // ========================================
    /**
     * Expect: Request body ต้องเป็น Array
     * ถ้าไม่เป็น Array → ส่ง 400 error
     */
    const body = await readBody(event);
    if (!Array.isArray(body)) throw createError({ statusCode: 400, statusMessage: 'Invalid payload' });

    // ========================================
    // 2. เริ่ม Database Transaction
    // ========================================
    /**
     * START TRANSACTION เพื่อให้ทั้ง DELETE และ INSERT
     * เป็นการทำงาน Atomic (ทั้งสำเร็จหรือล้มเหลวไปด้วยกัน)
     */
    await db.query('START TRANSACTION');
    try {
      // ========================================
      // 3. ลบคะแนนเก่า
      // ========================================
      /**
       * ลบทั้งหมดจากตาราง evaluation_scores
       */
      await db.query('DELETE FROM evaluation_scores');

      // ========================================
      // 4. เพิ่มคะแนนใหม่
      // ========================================
      /**
       * วนลูปแต่ละ score object ในอาร์เรย์
       * - ตรวจสอบ value (ต้องเป็นตัวเลข)
       * - ตรวจสอบ label (ต้องมีข้อความ, max 255 chars)
       * - ข้ามถ้าข้อมูลไม่ถูกต้อง
       * - INSERT ถ้าถูกต้อง
       */
      for (const s of body) {
        const val = Number(s.value) || 0;
        const label = (s.label || '').toString().slice(0, 255);
        if (!val || !label) continue;
        await db.query('INSERT INTO evaluation_scores (`value`,`label`) VALUES (?, ?)', [val, label]);
      }

      // ========================================
      // 5. Commit Transaction
      // ========================================
      /**
       * Commit เมื่อทั้งหมดสำเร็จ
       */
      await db.query('COMMIT');
      return { success: true };
    } catch (e) {
      // ========================================
      // 6. Rollback หากเกิด Error
      // ========================================
      /**
       * ถ้าเกิด error ระหว่าง transaction
       * → Rollback ทั้งหมด (ยกเลิกการเปลี่ยนแปลง)
       */
      await db.query('ROLLBACK');
      throw e;
    }
  }

  // ========================================
  // Method ไม่ได้รับการสนับสนุน
  // ========================================
  throw createError({ statusCode: 405, statusMessage: 'Method Not Allowed' });
});
