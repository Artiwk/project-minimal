// ========================================
// IMPORTS - นำเข้า Modules
// ========================================
import { getDb } from "../db";
import { readBody, setResponseStatus } from "h3";

// ========================================
// HANDLER - ฟังก์ชันจัดการ POST /api/register
// ========================================
/**
 * API สำหรับสมัครสมาชิกใหม่
 * POST /api/register
 *
 * Request body:
 * {
 *   firstname: string,
 *   lastname: string,
 *   idcard: string (13 digits),
 *   email: string,
 *   password: string,
 *   confirmpassword: string
 * }
 *
 * Responses:
 * - 201: สมัครสำเร็จ
 * - 400: ข้อมูลไม่ครบหรือไม่ถูกต้อง
 * - 409: ข้อมูลซ้ำ (อีเมลหรือบัตรประชาชน)
 * - 500: ข้อผิดพลาดเซิร์ฟเวอร์
 */
export default defineEventHandler(async (event) => {
  // ========================================
  // 1. อ่านข้อมูลจาก Request Body (JSON)
  // ========================================
  const body = await readBody(event);
  const { firstname, lastname, idcard, email, password, confirmpassword, department, image } = body;

  // ========================================
  // 2. ตรวจสอบความครบถ้วนของข้อมูล
  // ========================================
  if (!firstname || !lastname || !idcard || !email || !password || !confirmpassword || !department) {
    setResponseStatus(event, 400);
    return { error: "กรอกข้อมูลให้ครบถ้วน" };
  }

  // ========================================
  // 3. ตรวจสอบรูปแบบบัตรประชาชน
  // ========================================
  /**
   * บัตรประชาชนต้องเป็นตัวเลข 13 หลักเท่านั้น
   * regex: /^\d{13}$/ - ^ = เริ่ม, \d{13} = ตัวเลข 13 ตัว, $ = จบ
   */
  if (idcard && !/^\d{13}$/.test(idcard)) {
    setResponseStatus(event, 400);
    return { error: "บัตรประชาชนต้องเป็นตัวเลข 13 หลัก" };
  }

  // ========================================
  // 4. ตรวจสอบรหัสผ่าน
  // ========================================
  /**
   * รหัสผ่านและยืนยันรหัสผ่านต้องตรงกัน
   */
  if (password !== confirmpassword) {
    setResponseStatus(event, 400);
    return { error: "รหัสผ่านกับยืนยันรหัสผ่านไม่ตรงกัน" };
  }

  try {
    // ========================================
    // 5. ตรวจสอบข้อมูลซ้ำในฐานข้อมูล
    // ========================================
    const db = await getDb();

    /**
     * ค้นหาผู้ใช้ที่มีอีเมลหรือบัตรประชาชนเดียวกัน
     * ถ้าพบ ให้ส่ง error กลับ
     */
    const [rows] = await db.query(
      "SELECT * FROM users WHERE email = ? OR idcard = ?",
      [email, idcard]
    );

    if (rows.length > 0) {
      for (const row of rows) {
        if (row.email === email) {
          setResponseStatus(event, 409);
          return { error: "อีเมลนี้ถูกใช้แล้ว" };
        }
        if (row.idcard === idcard) {
          setResponseStatus(event, 409);
          return { error: "บัตรประชาชนนี้ถูกใช้แล้ว" };
        }
      }
    }

    // ========================================
    // 6. บันทึกข้อมูลลงฐานข้อมูล
    // ========================================
    // เก็บ password เป็นข้อความธรรมชาติ (plaintext)
    const [result] = await db.query(
      "INSERT INTO users (firstname, lastname, idcard, email, password, department, image) VALUES (?, ?, ?, ?, ?, ?, ?)",
      [firstname, lastname, idcard, email, password, department || '', image || null]
    );

    // ========================================
    // 7. สร้าง record ในตาราง evaluation สำหรับผู้ใช้ใหม่ (self-evaluation)
    // ========================================
    try {
      const userId = result.insertId;
      const evalName = `${firstname} ${lastname}`.trim();
      // make sure evaluation table exists; insert new evaluation row linked to the user
      await db.query(
        'INSERT INTO evaluation (user_id, name, department, image) VALUES (?, ?, ?, ?)',
        [userId, evalName, department || '', image || null]
      );
    } catch (e) {
      // Non-fatal: don't block registration if evaluation insert fails
      console.warn('Failed to auto-create evaluation for new user', e);
    }

    // ========================================
    // 8. ส่งผลลัพธ์สำเร็จ
    // ========================================
    setResponseStatus(event, 201);
    return { message: "สมัครสมาชิกสำเร็จ" };
  } catch (error) {
    // ========================================
    // 8. จัดการข้อผิดพลาด
    // ========================================
    console.error(error);
    setResponseStatus(event, 500);
    return { error: "เกิดข้อผิดพลาดในการทำงานของเซิร์ฟเวอร์" };
  }
});
