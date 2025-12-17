// ========================================
// IMPORTS - นำเข้า Modules
// ========================================
import { getDb } from "../db";
import jwt from "jsonwebtoken";

// ========================================
// HANDLER - ฟังก์ชันจัดการ GET /api/user
// ========================================
/**
 * API สำหรับดึงข้อมูลผู้ใช้ปัจจุบัน
 * GET /api/user
 * 
 * Headers required:
 * - Authorization: Bearer <token>
 *
 * Responses:
 * - 200: ดึงข้อมูลสำเร็จ
 *   {
 *     user: {
 *       id, email, firstname, lastname, role, department
 *     }
 *   }
 * - 401: Token ไม่พบหรือหมดเวลาหรือไม่ถูกต้อง
 * - 404: ไม่พบผู้ใช้ในฐานข้อมูล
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
     * - ถ้าถูก → ดึง user id จาก decoded payload
     */
    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET || "mysecret");
    } catch (err) {
      // ตรวจสอบว่า token หมดเวลาหรือไม่
      if (err && err.name === "TokenExpiredError") {
        setResponseStatus(event, 401);
        return { error: "หมดเวลาของ token (Token expired)" };
      }
      setResponseStatus(event, 401);
      return { error: "token ไม่ถูกต้อง" };
    }
    const userId = decoded.id;

    // ========================================
    // 3. ดึงข้อมูลผู้ใช้จากฐานข้อมูล
    // ========================================
    /**
     * Query ดึงข้อมูล: id, email, firstname, lastname, role, department, image
     * WHERE id = userId (จาก token)
     */
    const db = await getDb();
    const [rows] = await db.query(
      "SELECT id, email, firstname, lastname, role, department, image FROM users WHERE id = ?",
      [userId]
    );

    // ========================================
    // 4. ตรวจสอบว่าพบผู้ใช้หรือไม่
    // ========================================
    /**
     * ถ้าไม่พบข้อมูลผู้ใช้ในฐานข้อมูล → ส่ง 404
     * เหตุการณ์นี้ผิดปกติ (token ถูกต้องแต่ผู้ใช้ถูกลบแล้ว)
     */
    if (rows.length === 0) {
      setResponseStatus(event, 404);
      return { error: "ไม่พบผู้ใช้" };
    }

    // ========================================
    // 5. ดึงข้อมูล Department และ Image จากตาราง users
    // ========================================
    /**
     * ดึง department และ image จากตาราง users โดยตรง
     */
    const user = rows[0];

    // ========================================
    // 6. ส่งข้อมูลผู้ใช้กลับ
    // ========================================
    /**
     * ส่ง response 200 พร้อมข้อมูลผู้ใช้ทั้งหมด รวมถึง department และ image
     */
    setResponseStatus(event, 200);
    return {
      user: {
        id: user.id,
        email: user.email,
        firstname: user.firstname || "",
        lastname: user.lastname || "",
        role: user.role,
        department: user.department || "",
        image: user.image || "",
      },
    };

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
