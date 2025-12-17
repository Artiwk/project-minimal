// ========================================
// IMPORTS - นำเข้า Modules
// ========================================
import { getDb } from "../db";
import { readBody } from "h3";
import jwt from "jsonwebtoken";

// ========================================
// HANDLER - ฟังก์ชันจัดการ POST /api/evaluation
// ========================================
/**
 * API สำหรับสร้างการประเมินใหม่
 * POST /api/evaluation
 *
 * Headers required:
 * - Authorization: Bearer <token>
 *
 * Request body:
 * {
 *   name: string (required) - ชื่อการประเมิน,
 *   department: string (optional) - แผนก,
 *   image: string (optional) - รูปภาพ URL
 * }
 *
 * Responses:
 * - 201: สร้างสำเร็จ
 *   {
 *     id: number (insertId),
 *     message: "เพิ่มข้อมูลการประเมินสำเร็จ"
 *   }
 * - 400: ไม่มีข้อมูลชื่อ (name)
 * - 401: Token ไม่พบหรือหมดเวลาหรือไม่ถูกต้อง
 * - 500: ข้อผิดพลาดเซิร์ฟเวอร์
 */
export default defineEventHandler(async (event) => {
  try {
    // ========================================
    // 1. อ่านข้อมูลจาก Request Body
    // ========================================
    const body = await readBody(event);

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
    // 4. ตรวจสอบข้อมูลที่จำเป็น
    // ========================================
    /**
     * name เป็นข้อมูลที่จำเป็น
     * ถ้าไม่มี name → ส่ง error 400
     */
    const { name, department, image } = body || {};
    if (!name) {
      setResponseStatus(event, 400);
      return { error: "ข้อมูลชื่อต้องระบุ" };
    }

    // ========================================
    // 5. บันทึกการประเมินลงฐานข้อมูล
    // ========================================
    /**
     * INSERT ข้อมูลการประเมินลงตาราง evaluation
     * Fields:
     * - user_id: ผู้ใช้ที่สร้าง (จาก token)
     * - name: ชื่อการประเมิน (required)
     * - department: แผนก (optional, null ถ้าไม่มี)
     * - image: รูปภาพ (optional, null ถ้าไม่มี)
     * - created_at: วันที่สร้าง (auto = NOW())
     */
    const db = await getDb();
    const [result] = await db.query(
      "INSERT INTO evaluation (user_id, name, department, image, created_at) VALUES (?, ?, ?, ?, NOW())",
      [userId, name, department || null, image || null]
    );

    // ========================================
    // 6. ส่งข้อมูลกลับ
    // ========================================
    /**
     * ส่ง response 201 (Created) พร้อม:
     * - id: ID ของการประเมินที่สร้างใหม่
     * - message: ข้อความแจ้งว่าสำเร็จ
     */
    setResponseStatus(event, 201);
    return { id: result.insertId, message: "เพิ่มข้อมูลการประเมินสำเร็จ" };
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
