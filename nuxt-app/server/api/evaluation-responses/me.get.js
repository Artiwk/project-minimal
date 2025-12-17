// ========================================
// IMPORTS - นำเข้า Modules
// ========================================
import { getDb } from '../../db.js';
import jwt from 'jsonwebtoken';

// ========================================
// HANDLER - ฟังก์ชันจัดการ GET /api/evaluation-responses/me
// ========================================
/**
 * API สำหรับดึงรายชื่อการประเมินที่ผู้บริหาร (Director) ได้ประเมินแล้ว
 * GET /api/evaluation-responses/me
 *
 * Headers required:
 * - Authorization: Bearer <token>
 *
 * Responses:
 * - 200: ดึงข้อมูลสำเร็จ
 *   {
 *     evaluated: Array<number> - Array ของ evaluation IDs ที่ผู้บริหารประเมินแล้ว
 *   }
 * - 401: Token ไม่พบหรือไม่ถูกต้อง
 * - 500: ข้อผิดพลาดเซิร์ฟเวอร์
 */
export default defineEventHandler(async (event) => {
  try {
    // ========================================
    // 1. ดึง Token จาก Request Headers
    // ========================================
    /**
     * Authorization header มีรูปแบบ: "Bearer <token>"
     * ดึง token ส่วนที่ 2 หลังคำว่า "Bearer"
     */
    const token = event.node.req.headers.authorization?.split(' ')[1];
    if (!token) {
      setResponseStatus(event, 401);
      return { error: 'ไม่พบ token' };
    }

    // ========================================
    // 2. ตรวจสอบความถูกต้องของ Token
    // ========================================
    /**
     * ใช้ jsonwebtoken ตรวจสอบ token
     * - ถ้า token ไม่ถูกต้องหรือหมดเวลา → ส่ง 401
     * - ถ้าถูก → ดึง director id จาก decoded payload
     */
    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET || 'mysecret');
    } catch (err) {
      setResponseStatus(event, 401);
      return { error: 'token ไม่ถูกต้อง' };
    }

    // ========================================
    // 3. ดึง Director ID จาก Token
    // ========================================
    /**
     * decoded.id = ID ของผู้บริหาร (director)
     */
    const directorId = decoded.id;

    // ========================================
    // 4. เตรียมการเชื่อมต่อฐานข้อมูล
    // ========================================
    const db = await getDb();

    // ========================================
    // 5. ดึงรายชื่อการประเมินที่ Director ประเมินแล้ว
    // ========================================
    /**
     * SELECT evaluation_id จากตาราง evaluation_responses
     * WHERE director_id = ? (เฉพาะการประเมินของ director นี้)
     * 
     * ดึงข้อมูล evaluation_id ทั้งหมดที่ director ประเมินแล้ว
     */
    const [rows] = await db.query('SELECT evaluation_id FROM evaluation_responses WHERE director_id = ?', [directorId]);

    // ========================================
    // 6. แปลงข้อมูลเป็น Array IDs
    // ========================================
    /**
     * map() ดึง evaluation_id จากแต่ละแถว
     * ผลลัพธ์: [evalId1, evalId2, ...]
     */
    const ids = rows.map(r => r.evaluation_id);

    // ========================================
    // 7. ส่งข้อมูลกลับ
    // ========================================
    /**
     * ส่ง response 200 พร้อมรายชื่อ evaluation IDs
     */
    return { evaluated: ids };
  } catch (err) {
    // ========================================
    // 8. จัดการข้อผิดพลาด
    // ========================================
    /**
     * ถ้ามี error ที่ไม่คาดคิด → ส่ง 500 error
     */
    console.error('evaluation-responses.me.get error', err);
    throw createError({ statusCode: 500, statusMessage: 'Server error' });
  }
});
