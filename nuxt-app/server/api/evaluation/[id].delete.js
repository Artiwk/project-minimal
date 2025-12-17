// ========================================
// IMPORTS - นำเข้า Modules
// ========================================
import { getDb } from "../../db";
import jwt from "jsonwebtoken";

// ========================================
// HANDLER - ฟังก์ชันจัดการ DELETE /api/evaluation/[id]
// ========================================
/**
 * API สำหรับลบการประเมิน
 * DELETE /api/evaluation/[id]
 *
 * Route parameters:
 * - id: number (required) - ID ของการประเมินที่ต้องการลบ
 *
 * Headers required:
 * - Authorization: Bearer <token>
 *
 * หมายเหตุ: ผู้ใช้สามารถลบได้เฉพาะการประเมินของตัวเองเท่านั้น
 * (ownership check: user_id from token = owner of evaluation)
 *
 * Responses:
 * - 200: ลบสำเร็จ
 *   { message: "ลบข้อมูลการประเมินสำเร็จ" }
 * - 400: ไม่มี id ในพารามิเตอร์
 * - 401: Token ไม่พบหรือหมดเวลาหรือไม่ถูกต้อง
 * - 404: ไม่พบรายการ หรือ ไม่มีสิทธิ์ในการลบ
 * - 500: ข้อผิดพลาดเซิร์ฟเวอร์
 */
export default defineEventHandler(async (event) => {
  try {
    // ========================================
    // 1. ดึง ID จาก Route Parameters
    // ========================================
    /**
     * [id] คือ Dynamic Route Parameter
     * ดึงจาก event.context.params.id
     * เช่น: DELETE /api/evaluation/123 → id = 123
     */
    const id = event.context.params?.id;
    if (!id) {
      setResponseStatus(event, 400);
      return { error: "ไม่พบ id ของรายการที่จะลบ" };
    }

    // ========================================
    // 2. ดึง Token จาก Request Headers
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
    // 3. ตรวจสอบความถูกต้องของ Token
    // ========================================
    /**
     * ใช้ jsonwebtoken ตรวจสอบ token
     * - ถ้า token หมดเวลา → ส่ง 401
     * - ถ้า token ไม่ถูกต้อง → ส่ง 401
     * - ถ้าถูก → ดึง user id จาก decoded payload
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

    const userId = decoded.id;

    // ========================================
    // 4. เตรียมการเชื่อมต่อฐานข้อมูล
    // ========================================
    const db = await getDb();

    // ========================================
    // 5. ลบการประเมิน (with Ownership Check)
    // ========================================
    /**
     * DELETE FROM evaluation WHERE id = ? AND user_id = ?
     * 
     * เงื่อนไข AND user_id = userId:
     * - เพื่อให้ผู้ใช้สามารถลบได้เฉพาะการประเมินของตัวเองเท่านั้น
     * - ป้องกันการลบการประเมินของผู้อื่น
     */
    const [result] = await db.query(
      "DELETE FROM evaluation WHERE id = ? AND user_id = ?",
      [id, userId]
    );

    // ========================================
    // 6. ตรวจสอบผลการลบ
    // ========================================
    /**
     * affectedRows > 0 หมายความว่าลบสำเร็จ
     * affectedRows = 0 หมายความว่า:
     * - ไม่พบรายการ (id ไม่มีจริง), หรือ
     * - ผู้ใช้ไม่มีสิทธิ์ (user_id ไม่ตรงกัน)
     */
    if (result && result.affectedRows && result.affectedRows > 0) {
      setResponseStatus(event, 200);
      return { message: "ลบข้อมูลการประเมินสำเร็จ" };
    }

    // ========================================
    // 7. ไม่พบรายการหรือไม่มีสิทธิ์
    // ========================================
    setResponseStatus(event, 404);
    return { error: "ไม่พบรายการ หรือ ไม่มีสิทธิ์ในการลบ" };
  } catch (error) {
    // ========================================
    // 8. จัดการข้อผิดพลาด
    // ========================================
    /**
     * ถ้ามี error ที่ไม่คาดคิด → ส่ง 500 error
     */
    console.error(error);
    setResponseStatus(event, 500);
    return { message: "เกิดข้อผิดพลาดภายในเซิร์ฟเวอร์" };
  }
});
