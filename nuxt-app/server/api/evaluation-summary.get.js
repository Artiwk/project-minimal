// ========================================
// IMPORTS - นำเข้า Modules
// ========================================
import { getDb } from '../db.js';

// ========================================
// HANDLER - ฟังก์ชันจัดการ GET /api/evaluation-summary
// ========================================
/**
 * API สำหรับดึงสรุปการประเมินทั้งหมด
 * GET /api/evaluation-summary
 *
 * คำนวณ:
 * - avgScore: คะแนนเฉลี่ย (exclude self-evaluation)
 * - scoreCount: จำนวนคะแนนที่คำนวณ
 * - responses: จำนวนการตอบสนอง (director responses)
 *
 * Responses:
 * - 200: ดึงข้อมูลสำเร็จ
 *   {
 *     summaries: [
 *       {
 *         evaluationId,
 *         name,
 *         department,
 *         image,
 *         avgScore,
 *         scoreCount,
 *         responses
 *       }
 *     ]
 *   }
 * - 500: ข้อผิดพลาดเซิร์ฟเวอร์
 */
export default defineEventHandler(async (event) => {
  try {
    // ========================================
    // 1. เตรียมการเชื่อมต่อฐานข้อมูล
    // ========================================
    const db = await getDb();

    // ========================================
    // 2. ดึงข้อมูลการประเมิน
    // ========================================
    /**
     * SELECT จากตาราง evaluation
     * Fields: id, user_id, name, department, image, created_at
     * ORDER BY created_at DESC (ล่าสุดก่อน)
     */
    // Use LEFT JOIN with users and COALESCE so missing evaluation fields fall back to users table
    const [evalRows] = await db.query(
      `SELECT e.id,
              e.user_id,
              COALESCE(NULLIF(e.name, ''), CONCAT(u.firstname, ' ', u.lastname)) AS name,
              COALESCE(NULLIF(e.department, ''), u.department) AS department,
              COALESCE(NULLIF(e.image, ''), u.image) AS image,
              e.created_at
       FROM evaluation e
       LEFT JOIN users u ON u.id = e.user_id
       ORDER BY e.created_at DESC`
    );

    // ========================================
    // 3. ดึงข้อมูลคำตอบการประเมิน
    // ========================================
    /**
     * SELECT จากตาราง evaluation_responses
     * Fields: id, evaluation_id, answers (JSON), comment, created_at
     */
    // Only select responses submitted by directors (exclude any responses from users where director_id is NULL)
    const [respRows] = await db.query(
      'SELECT id, evaluation_id, director_id, answers, comment, created_at FROM evaluation_responses WHERE director_id IS NOT NULL'
    );

    // ========================================
    // 4. สร้างแผนที่สรุปการประเมิน (Summary Map)
    // ========================================
    /**
     * สร้าง object สำหรับเก็บข้อมูลเบื้องต้นของแต่ละการประเมิน
     * Fields: evaluationId, userId, name, department, image, totalScore, count, responses
     */
    const summaryMap = {};
    for (const r of evalRows) {
      summaryMap[r.id] = {
        evaluationId: r.id,
        userId: r.user_id,
        name: r.name,
        department: r.department,
        image: r.image,
        totalScore: 0,
        count: 0,
        responses: 0,
      };
    }

    // ========================================
    // 5. ประมวลผลคำตอบการประเมิน
    // ========================================
    /**
     * วนลูปทั้งหมด responses และคำนวณ:
     * - ข้ามการประเมินตัวเองของเจ้าของการประเมิน (Self-evaluation excluded)
     * - รวมคะแนนจากทุก answer ในแต่ละ response
     * - นับจำนวน score และจำนวน responses
     */
    for (const resp of respRows) {
      const sid = resp.evaluation_id;
      if (!summaryMap[sid]) continue;

      // ========================================
      // 5a. ข้ามการประเมินตัวเอง
      // ========================================
      /**
       * ถ้า director_id (ผู้ตอบสนอง) เป็นเจ้าของการประเมิน (userId)
       * → ข้ามแถวนี้ (self-evaluation)
       */
      const directorId = resp.director_id;
      if (directorId && Number(directorId) === Number(summaryMap[sid].userId)) {
        continue;
      }

      // ========================================
      // 5b. แยกวิเคราะห์ JSON Answers
      // ========================================
      /**
       * answers อาจเป็น string (JSON) หรือ object แล้ว
       * ถ้า parse ล้มเหลว → ใช้ array ว่าง
       */
      let answers = [];
      try {
        answers = typeof resp.answers === 'string' ? JSON.parse(resp.answers) : resp.answers || [];
      } catch (e) {
        answers = [];
      }

      // ========================================
      // 5c. รวมคะแนน
      // ========================================
      /**
       * สำหรับแต่ละ answer ในการตอบสนอง:
       * - ดึง score (ค่าเริ่มต้น 0)
       * - บวกเข้า totalScore
       * - เพิ่ม count (จำนวนคะแนน)
       */
      for (const a of answers) {
        const s = Number(a.score || 0);
        if (!isNaN(s)) {
          summaryMap[sid].totalScore += s;
          summaryMap[sid].count += 1;
        }
      }

      // ========================================
      // 5d. นับจำนวนการตอบสนอง
      // ========================================
      /**
       * เพิ่มจำนวน responses (การตอบสนองของ director)
       */
      summaryMap[sid].responses += 1;
    }

    // ========================================
    // 6. สร้างผลลัพธ์สุดท้าย
    // ========================================
    /**
     * แปลงแผนที่สรุปเป็น array
     * คำนวณ avgScore = totalScore / count (ปัดเศษ 2 ตำแหน่ง)
     * เลือกเฉพาะ fields ที่ต้องการ
     */
    const result = Object.values(summaryMap).map((s) => ({
      evaluationId: s.evaluationId,
      name: s.name,
      department: s.department,
      image: s.image,
      avgScore: s.count > 0 ? +(s.totalScore / s.count).toFixed(2) : null,
      scoreCount: s.count,
      responses: s.responses,
    }));

    // ========================================
    // 7. ส่งข้อมูลกลับ
    // ========================================
    /**
     * ส่ง response 200 พร้อม array ของสรุป
     */
    return { summaries: result };
  } catch (err) {
    // ========================================
    // 8. จัดการข้อผิดพลาด
    // ========================================
    /**
     * ถ้ามี error ที่ไม่คาดคิด → ส่ง 500 error
     */
    console.error('evaluation-summary.get error', err);
    throw createError({ statusCode: 500, statusMessage: 'Server error' });
  }
});
