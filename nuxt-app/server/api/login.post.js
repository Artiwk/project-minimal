// ========================================
// IMPORTS - นำเข้า Modules
// ========================================
import { getDb } from "../db";
import jwt from "jsonwebtoken";
import { readBody } from "h3";

// ========================================
// HANDLER - ฟังก์ชันจัดการ POST /api/login
// ========================================
/**
 * API สำหรับเข้าสู่ระบบ
 * POST /api/login
 *
 * Request body:
 * {
 *   email: string,
 *   password: string
 * }
 *
 * Responses:
 * - 200: เข้าสู่ระบบสำเร็จ + token
 * - 400: ไม่ได้กรอกอีเมลหรือรหัสผ่าน
 * - 401: อีเมลหรือรหัสผ่านไม่ถูกต้อง
 * - 500: ข้อผิดพลาดเซิร์ฟเวอร์
 */
export default defineEventHandler(async (event) => {
  // ========================================
  // 1. อ่านข้อมูลจาก Request Body
  // ========================================
  const bodyData = await readBody(event);
  const { email, password } = bodyData;

  // ========================================
  // 2. ตรวจสอบความครบถ้วนของข้อมูล
  // ========================================
  /**
   * ตรวจสอบว่ากรอกอีเมลและรหัสผ่านหรือไม่
   * ถ้าไม่กรอกครบ ให้ส่ง error 400
   */
  if (!email || !password) {
    setResponseStatus(event, 400);
    return {
      error: "กรุณากรอกอีเมลและรหัสผ่าน",
    };
  }

  try {
    // ========================================
    // 3. ค้นหาผู้ใช้ในฐานข้อมูล
    // ========================================
    /**
     * ค้นหา users ที่มี email และ password ตรงกับข้อมูลที่ส่งมา
     * Note: password ควรถูก hash และเปรียบเทียบด้วย bcrypt แทน
     */
    const db = await getDb();
    const [rows] = await db.query(
      "SELECT * FROM users WHERE email = ? AND password = ?",
      [email, password]
    );

    // ========================================
    // 4. ตรวจสอบว่าพบผู้ใช้หรือไม่
    // ========================================
    /**
     * ถ้าไม่พบผู้ใช้ → ส่ง error 401
     * (ไม่บอกว่าอีเมลหรือรหัสผ่าน ด้วยเหตุผลความปลอดภัย)
     */
    if (rows.length === 0) {
      setResponseStatus(event, 401);
      return { error: "อีเมลหรือรหัสผ่านไม่ถูกต้อง" };
    }

    // ========================================
    // 5. สร้าง JWT Token
    // ========================================
    /**
     * สร้าง JWT token สำหรับผู้ใช้ที่เข้าสู่ระบบสำเร็จ
     * - payload: id และ email ของผู้ใช้
     * - secret: จาก environment variable JWT_SECRET (default: 'mysecret')
     * - expiresIn: token หมดอายุใน 1 ชั่วโมง
     */
    const user = rows[0];
    const token = jwt.sign(
      { id: user.id, email: user.email },
      process.env.JWT_SECRET || "mysecret",
      { expiresIn: "1h" }
    );

    // ========================================
    // 6. ส่งผลลัพธ์การเข้าสู่ระบบสำเร็จ
    // ========================================
    /**
     * ส่ง response 200 พร้อมกับ:
     * - token: JWT token สำหรับส่งไปใน Authorization header
     * - user: ข้อมูลผู้ใช้ (id, email, role)
     */
    setResponseStatus(event, 200);
    return {
      message: "เข้าสู่ระบบสำเร็จ",
      token,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
      },
    };
  } catch (err) {
    // ========================================
    // 7. จัดการข้อผิดพลาด
    // ========================================
    /**
     * ถ้ามี error ที่ไม่คาดคิด → ส่ง error 500
     */
    console.error(err);
    setResponseStatus(event, 500);
    return { message: "เกิดข้อผิดพลาดภายในเซิร์ฟเวอร์" };
  }
});
