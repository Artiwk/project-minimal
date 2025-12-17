// ========================================
// IMPORTS - นำเข้า Modules
// ========================================
import { getDb } from "../db";
import jwt from "jsonwebtoken";

// ========================================
// HANDLER - ฟังก์ชันจัดการ GET /api/evaluation
// ========================================
/**
 * API สำหรับดึงข้อมูลการประเมิน
 * GET /api/evaluation
 * 
 * Headers required:
 * - Authorization: Bearer <token>
 *
 * Query parameters (optional):
 * - evaluation_id หรือ evaluationId: ดึงการประเมินเฉพาะ ID
 * - user_id หรือ userId: ดึงการประเมินทั้งหมดของผู้ใช้
 * - ถ้าไม่มี query params: ดึงการประเมินทั้งหมด (sorted by created_at DESC)
 *
 * Responses:
 * - 200: ดึงข้อมูลสำเร็จ
 *   {
 *     evaluations: [
 *       { id, user_id, name, department, image, created_at }
 *     ]
 *   }
 * - 401: Token ไม่พบหรือหมดเวลาหรือไม่ถูกต้อง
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
    const token = event.node.req.headers.authorization?.split(" ")[1];
    if (!token) {
      setResponseStatus(event, 401);
      return { error: "ไม่พบ token" };
    }

    // ========================================
    // 2. ตรวจสอบความถูกต้องของ Token
    // ========================================
    /**
     * ใช้ jsonwebtoken ตรวจสอบ token
     * - ถ้า token หมดเวลา → ส่ง 401
     * - ถ้า token ไม่ถูกต้อง → ส่ง 401
     * - ถ้าถูก → ประมวลผลต่อ
     */
    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET || "mysecret");
    } catch (err) {
      if (err && err.name === "TokenExpiredError") {
        setResponseStatus(event, 401);
        return { error: "หมดเวลาของ token (Token expired)" };
      }
      setResponseStatus(event, 401);
      return { error: "token ไม่ถูกต้อง" };
    }

    // ========================================
    // 3. เตรียมการเชื่อมต่อฐานข้อมูล
    // ========================================
    const db = await getDb();

    // ========================================
    // 4. อ่าน Query Parameters
    // ========================================
    /**
     * สนับสนุน query parameters สำหรับ filtering:
     * - evaluation_id หรือ evaluationId: ดึงการประเมินเฉพาะ ID
     * - user_id หรือ userId: ดึงการประเมินของผู้ใช้เฉพาะ
     * - ถ้าไม่มี: ดึงทั้งหมด
     */
    const q = getQuery(event) || {};
    const evaluationId = q.evaluation_id || q.evaluationId || null;
    const userIdParam = q.user_id || q.userId || null;

    // ========================================
    // 5. ดึงข้อมูลการประเมินตามเงื่อนไข
    // ========================================
    /**
     * มี 3 กรณี:
     * 1. ถ้ามี evaluationId → ดึงเฉพาะการประเมินนั้น (LIMIT 1)
     * 2. ถ้ามี userIdParam → ดึงการประเมินทั้งหมดของผู้ใช้ (ORDER BY created_at DESC)
     * 3. ถ้าไม่มี → ดึงการประเมินทั้งหมด (ORDER BY created_at DESC)
     */
    let rows = [];
    // Use LEFT JOIN to users and fall back to user.department / user.image when evaluation rows lack them
    // We also fall back to user's name if evaluation.name is empty
    if (evaluationId) {
      const [r] = await db.query(
        `SELECT e.id, e.user_id,
                COALESCE(e.name, CONCAT(u.firstname, ' ', u.lastname)) AS name,
                COALESCE(NULLIF(e.department, ''), u.department) AS department,
                COALESCE(NULLIF(e.image, ''), u.image) AS image,
                e.created_at,
                EXISTS(SELECT 1 FROM evaluation_responses er WHERE er.evaluation_id = e.id AND er.director_id = e.user_id LIMIT 1) AS has_self
         FROM evaluation e
         LEFT JOIN users u ON u.id = e.user_id
         WHERE e.id = ?
         LIMIT 1`,
        [evaluationId]
      );
      rows = r;
    } else if (userIdParam) {
      const [r] = await db.query(
        `SELECT e.id, e.user_id,
                COALESCE(e.name, CONCAT(u.firstname, ' ', u.lastname)) AS name,
                COALESCE(NULLIF(e.department, ''), u.department) AS department,
                COALESCE(NULLIF(e.image, ''), u.image) AS image,
                e.created_at,
                EXISTS(SELECT 1 FROM evaluation_responses er WHERE er.evaluation_id = e.id AND er.director_id = e.user_id LIMIT 1) AS has_self
         FROM evaluation e
         LEFT JOIN users u ON u.id = e.user_id
         WHERE e.user_id = ?
         ORDER BY e.created_at DESC`,
        [userIdParam]
      );
      rows = r;
    } else {
      // ดึงการประเมินทั้งหมด (fallback to users table for missing fields)
      const [r] = await db.query(
        `SELECT e.id, e.user_id,
                COALESCE(e.name, CONCAT(u.firstname, ' ', u.lastname)) AS name,
                COALESCE(NULLIF(e.department, ''), u.department) AS department,
                COALESCE(NULLIF(e.image, ''), u.image) AS image,
                e.created_at,
                EXISTS(SELECT 1 FROM evaluation_responses er WHERE er.evaluation_id = e.id AND er.director_id = e.user_id LIMIT 1) AS has_self
         FROM evaluation e
         LEFT JOIN users u ON u.id = e.user_id
         ORDER BY e.created_at DESC`
      );
      rows = r;
    }

    // ========================================
    // 6. ส่งข้อมูลกลับ
    // ========================================
    /**
     * ส่ง response 200 พร้อมข้อมูลการประเมิน
     */
    setResponseStatus(event, 200);
    return { evaluations: rows };
  } catch (error) {
    // ========================================
    // 7. จัดการข้อผิดพลาด
    // ========================================
    /**
     * ถ้ามี error ที่ไม่คาดคิด → ส่ง 500 error
     */
    console.error(error);
    setResponseStatus(event, 500);
    return { message: "เกิดข้อผิดพลาดภายในเซิร์ฟเวอร์" };
  }
});
