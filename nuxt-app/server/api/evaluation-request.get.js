// ========================================
// IMPORTS - นำเข้า Modules
// ========================================
import { getDb } from '../db.js';

// ========================================
// HANDLER - ฟังก์ชันจัดการ GET /api/evaluation-request
// ========================================
/**
 * API สำหรับดึงรายชื่อคำร้องการประเมินที่รออนุมัติ
 * GET /api/evaluation-request
 *
 * ดึงเฉพาะคำร้องที่มี status = 'pending'
 * เรียงลำดับจากวันที่เก่าสุดก่อน
 *
 * Responses:
 * - 200: ดึงข้อมูลสำเร็จ
 *   [
 *     {
 *       id: number,
 *       user_id: number,
 *       status: string ('pending'),
 *       created_at: datetime,
 *       userName: string (firstname + lastname)
 *     }
 *   ]
 *   ถ้าไม่มีข้อมูล: []
 * - 500: ข้อผิดพลาดเซิร์ฟเวอร์
 */
export default defineEventHandler(async (event) => {
  try {
    // ========================================
    // 1. เตรียมการเชื่อมต่อฐานข้อมูล
    // ========================================
    const db = await getDb();

    // ========================================
    // 2. ดึงคำร้องการประเมินที่รออนุมัติ
    // ========================================
    /**
     * SELECT จากตารางสองตาราง:
     * - evaluation_requests (er): บันทึกคำร้อง
     * - users (u): ข้อมูลผู้ใช้
     * 
     * JOIN: er.user_id = u.id (ผู้ยื่นคำร้อง)
     * WHERE: er.status = 'pending' (เฉพาะรออนุมัติ)
     * ORDER BY: er.created_at ASC (เก่าสุดก่อน)
     * 
     * CONCAT(u.firstname, ' ', u.lastname) as userName
     * → รวมชื่อและนามสกุล
     */
    const [rows] = await db.query(`
      SELECT 
        er.id, 
        er.user_id, 
        er.status, 
        er.created_at,
        CONCAT(u.firstname, ' ', u.lastname) as userName
      FROM evaluation_requests er
      JOIN users u ON er.user_id = u.id
      WHERE er.status = 'pending'
      ORDER BY er.created_at ASC
    `);

    // ========================================
    // 3. ส่งข้อมูลกลับ
    // ========================================
    /**
     * ส่ง response 200 พร้อมข้อมูลคำร้อง
     * ถ้าไม่มีข้อมูล → ส่ง array ว่าง
     */
    return rows || [];
  } catch (err) {
    // ========================================
    // 4. จัดการข้อผิดพลาด
    // ========================================
    /**
     * ถ้ามี error ที่ไม่คาดคิด → ส่ง 500 error
     */
    console.error('evaluation-request.get error', err);
    throw createError({ statusCode: 500, statusMessage: 'Server error' });
  }
});
