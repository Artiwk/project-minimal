// ========== API ลบข้อมูลการประเมินของผู้ใช้ ==========
// DELETE /api/evaluation
// ลบข้อมูลการประเมิน responses, requests และ evaluation ตามลำดับ

import { getDb } from '../db.js';
import { readBody } from 'h3';

export default defineEventHandler(async (event) => {
  try {
    // ========== ดึง user_id จาก Body ==========
    const { user_id } = await readBody(event) || {};
    
    if (!user_id) {
      setResponseStatus(event, 400);
      return { error: 'Missing user_id' };
    }

    // ========== ลบข้อมูลตามลำดับ (FK Constraint) ==========
    const db = await getDb();
    const [responsesResult] = await db.query(
      'DELETE FROM evaluation_responses WHERE evaluation_id IN (SELECT id FROM evaluation WHERE user_id = ?)',
      [user_id]
    );
    
    const [requestsResult] = await db.query(
      'DELETE FROM evaluation_requests WHERE user_id = ?',
      [user_id]
    );
    
    const [evaluationResult] = await db.query(
      'DELETE FROM evaluation WHERE user_id = ?',
      [user_id]
    );

    // ========== ส่งผลลัพธ์กลับ ==========
    return { 
      message: 'ลบข้อมูลสำเร็จ',
      deletedResponses: responsesResult.affectedRows,
      deletedRequests: requestsResult.affectedRows,
      deletedEvaluations: evaluationResult.affectedRows
    };
  } catch (err) {
    console.error('evaluation.delete error:', err);
    setResponseStatus(event, 500);
    return { error: 'เกิดข้อผิดพลาด' };
  }
});
