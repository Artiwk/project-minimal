// ========================================
// IMPORTS - นำเข้า Modules
// ========================================
import { getDb } from "../../db";

// ========================================
// HANDLER - ฟังก์ชันจัดการ POST /api/evaluation/[id]
// ========================================
/**
 * API สำหรับดึงข้อมูลการประเมินของผู้ใช้ตามไฟล์ ID
 * POST /api/evaluation/[id]
 *
 * Route parameters:
 * - id: number - ID ของผู้ใช้
 *
 * Responses:
 * - 200: ดึงข้อมูลสำเร็จ
 *   {
 *     name: string,
 *     department: string,
 *     image: string
 *   }
 *   ถ้าไม่มีข้อมูล: {}
 * - 500: ข้อผิดพลาดเซิร์ฟเวอร์
 */
export default defineEventHandler(async (event) => {
  // ========================================
  // 1. ดึง ID จาก Route Parameters
  // ========================================
  /**
   * [id] คือ Dynamic Route Parameter
   * ดึงจาก event.context.params.id
   * เช่น: POST /api/evaluation/123 → id = 123
   */
  const id = event.context.params.id;

  // ========================================
  // 2. เตรียมการเชื่อมต่อฐานข้อมูล
  // ========================================
  const db = await getDb();

  // ========================================
  // 3. ดึงข้อมูลการประเมินของผู้ใช้
  // ========================================
  /**
   * SELECT name, department, image จากตาราง evaluation
   * WHERE user_id = id (เฉพาะการประเมินของผู้ใช้ที่ระบุ)
   * LIMIT 1 (เอาแถวแรกเท่านั้น)
   */
  const [rows] = await db.query(
    "SELECT name, department, image FROM evaluation WHERE user_id = ? LIMIT 1",
    [id]
  );

  // ========================================
  // 4. ส่งข้อมูลกลับ
  // ========================================
  /**
   * ส่ง response 200 พร้อมข้อมูลการประเมิน
   * ถ้าไม่มีข้อมูล → ส่ง object ว่าง {}
   */
  return rows[0] || {};
});
