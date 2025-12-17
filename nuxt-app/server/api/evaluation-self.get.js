// ========================================
// IMPORTS - นำเข้า Modules
// ========================================
import { getDb } from "../db";
import jwt from "jsonwebtoken";

// ========================================
// HANDLER - ฟังก์ชันจัดการ GET /api/evaluation-self
// ========================================
/**
 * API สำหรับดึงข้อมูลการประเมินตนเองของผู้ใช้ปัจจุบัน
 * ดึงจากข้อมูล users (department, image, firstname, lastname)
 * 
 * GET /api/evaluation-self
 * 
 * Headers required:
 * - Authorization: Bearer <token>
 *
 * Responses:
 * - 200: ดึงข้อมูลสำเร็จ
 *   {
 *     selfEvaluation: {
 *       name: "firstName lastName",
 *       department: "department",
 *       image: "image_url",
 *       userId: 1
 *     }
 *   }
 * - 401: Token ไม่พบหรือหมดเวลา
 * - 404: ไม่พบข้อมูลผู้ใช้
 * - 500: ข้อผิดพลาดเซิร์ฟเวอร์
 */
export default defineEventHandler(async (event) => {
  try {
    // ========================================
    // 1. ดึง Token จาก Request Headers
    // ========================================
    const token = event.node.req.headers.authorization?.split(" ")[1];
    if (!token) {
      setResponseStatus(event, 401);
      return { error: "ไม่พบ token" };
    }

    // ========================================
    // 2. ตรวจสอบความถูกต้องของ Token
    // ========================================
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
    // 3. ดึง user_id จาก decoded token
    // ========================================
    const userId = decoded?.id || decoded?.userId;
    if (!userId) {
      setResponseStatus(event, 401);
      return { error: "ไม่สามารถดึงข้อมูลผู้ใช้จาก token" };
    }

    // ========================================
    // 4. เตรียมการเชื่อมต่อฐานข้อมูล
    // ========================================
    const db = await getDb();

    // ========================================
    // 5. ดึงข้อมูล users
    // ========================================
    const [rows] = await db.query(
      "SELECT id, firstname, lastname, department, image FROM users WHERE id = ? LIMIT 1",
      [userId]
    );

    if (!rows || rows.length === 0) {
      setResponseStatus(event, 404);
      return { error: "ไม่พบข้อมูลผู้ใช้" };
    }

    const user = rows[0];

    // ========================================
    // 6. ส่งข้อมูลกลับ
    // ========================================
    const selfEvaluation = {
      name: `${user.firstname || ''} ${user.lastname || ''}`.trim(),
      department: user.department || '',
      image: user.image || '',
      userId: user.id
    };

    setResponseStatus(event, 200);
    return { selfEvaluation };

  } catch (error) {
    // ========================================
    // 7. จัดการข้อผิดพลาด
    // ========================================
    console.error(error);
    setResponseStatus(event, 500);
    return { error: "เกิดข้อผิดพลาดภายในเซิร์ฟเวอร์" };
  }
});
