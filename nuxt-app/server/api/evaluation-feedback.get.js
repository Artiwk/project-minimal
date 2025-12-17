// ========================================
// IMPORTS - นำเข้า Modules
// ========================================
import { getDb } from '../db.js';

// ========================================
// HANDLER - ฟังก์ชันจัดการ GET /api/evaluation-feedback
// ========================================
/**
 * API สำหรับดึงความเห็นเพิ่มเติม (feedback/comment) ของการประเมิน
 * GET /api/evaluation-feedback
 *
 * Query parameters:
 * - evalId: number (required) - ID ของการประเมิน
 *
 * Responses:
 * - 200: ดึงข้อมูลสำเร็จ
 *   [
 *     { comment: string, created_at: datetime },
 *     ...
 *   ]
 *   ถ้าไม่มีข้อมูล: []
 * - 400: ไม่มี evalId
 * - 500: ข้อผิดพลาดเซิร์ฟเวอร์
 */
export default defineEventHandler(async (event) => {
  try {
    // ========================================
    // 1. อ่าน Query Parameters
    // ========================================
    /**
     * ดึง evalId จาก query string
     * เช่น: /api/evaluation-feedback?evalId=123
     */
    const query = getQuery(event);
    const { evalId } = query;

    // ========================================
    // 2. ตรวจสอบข้อมูลที่จำเป็น
    // ========================================
    /**
     * evalId เป็นข้อมูลที่จำเป็น
     * ถ้าไม่มี → ส่ง error 400
     */
    if (!evalId) {
      setResponseStatus(event, 400);
      return { error: 'evalId is required' };
    }

    // ========================================
    // 3. เตรียมการเชื่อมต่อฐานข้อมูล
    // ========================================
    const db = await getDb();

    // ========================================
    // 4. ดึงความเห็นเพิ่มเติม (Feedback/Comment)
    // ========================================
    /**
     * SELECT comment และ created_at จากตาราง evaluation_responses
     * WHERE evaluation_id = evalId
     * AND comment IS NOT NULL (ต้องมีความเห็น)
     * AND comment != "" (ต้องไม่ว่างเปล่า)
     * 
     * ดึงเฉพาะ response ที่มี comment เท่านั้น
     */
    const [responses] = await db.query(
      'SELECT id, comment, created_at FROM evaluation_responses WHERE evaluation_id = ? AND comment IS NOT NULL AND comment != ""',
      [evalId]
    );

    // attach file metadata from evaluation_response_files (without binary content)
    if (responses && responses.length > 0) {
      const ids = responses.map((r) => r.id);
      const placeholders = ids.map(() => '?').join(',');

      // Some older DBs may not have topic_id/indicator_index columns - detect and select safely
      const [cols] = await db.query(
        "SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'evaluation_response_files' AND COLUMN_NAME IN ('topic_id','indicator_index')"
      );
      const hasTopic = cols.some((c) => c.COLUMN_NAME === 'topic_id');
      const hasIndicator = cols.some((c) => c.COLUMN_NAME === 'indicator_index');

      const selectCols = [
        'response_id',
        'id AS file_id',
        'filename',
        'mime',
        'size',
        hasTopic ? 'topic_id' : 'NULL AS topic_id',
        hasIndicator ? 'indicator_index' : 'NULL AS indicator_index',
        'created_at',
      ].join(', ');

      const [files] = await db.query(
        `SELECT ${selectCols} FROM evaluation_response_files WHERE response_id IN (${placeholders})`,
        ids
      );

      const filesMap = {};
      for (const f of files || []) {
        filesMap[f.response_id] = filesMap[f.response_id] || [];
        filesMap[f.response_id].push({
          id: f.file_id,
          filename: f.filename,
          mime: f.mime,
          size: f.size,
          topic_id: f.topic_id,
          indicator_index: f.indicator_index,
          created_at: f.created_at,
        });
      }

      // attach files to each response object
      for (const r of responses) {
        r.files = filesMap[r.id] || [];
      }
    }

    // ========================================
    // 5. ส่งข้อมูลกลับ
    // ========================================
    /**
     * ส่ง response 200 พร้อมข้อมูล feedback
     * ถ้าไม่มีข้อมูล → ส่ง array ว่าง
     */
    return responses || [];
  } catch (err) {
    // ========================================
    // 6. จัดการข้อผิดพลาด
    // ========================================
    /**
     * ถ้ามี error ที่ไม่คาดคิด → ส่ง 500 error
     */
    console.error('evaluation-feedback.get error', err);
    setResponseStatus(event, 500);
    return { error: 'Server error' };
  }
});
