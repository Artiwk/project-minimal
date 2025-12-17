// ========== API ลบการตอบสนองการประเมิน ==========
// DELETE /api/evaluation-response
// ลบการตอบสนองของกรรมการสำหรับการประเมิน

import { getDb } from '../db.js';
import jwt from 'jsonwebtoken';

export default defineEventHandler(async (event) => {
  try {
    // ========== ตรวจสอบ Token ==========
    const token = event.node.req.headers.authorization?.split(' ')[1];
    if (!token) {
      setResponseStatus(event, 401);
      return { error: 'ไม่พบ token' };
    }

    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET || 'mysecret');
    } catch (err) {
      setResponseStatus(event, 401);
      return { error: 'token ไม่ถูกต้อง' };
    }

    // ========== ดึง Parameters ==========
    const directorId = decoded.id;
    const q = getQuery(event) || {};
    const evaluationId = q.evaluationId || q.evalId || q.id;
    
    if (!evaluationId) {
      setResponseStatus(event, 400);
      return { error: 'evaluationId is required' };
    }

    // ========== ค้นหาการตอบสนอง ==========
    const db = await getDb();
    const [rows] = await db.query(
      'SELECT id FROM evaluation_responses WHERE evaluation_id = ? AND director_id = ? LIMIT 1',
      [evaluationId, directorId]
    );
    
    if (!rows || rows.length === 0) {
      setResponseStatus(event, 404);
      return { error: 'ไม่พบการตอบสนอง' };
    }

    // ========== ลบการตอบสนองและไฟล์ประกอบ ==========
    // หมายเหตุ: ไฟล์ประกอบจะถูกลบอัตโนมัติด้วย FK ON DELETE CASCADE
    const resp = rows[0];
    await db.query('DELETE FROM evaluation_responses WHERE id = ?', [resp.id]);

    return { success: true, id: resp.id };
  } catch (err) {
    console.error('evaluation-response.delete error:', err);
    setResponseStatus(event, 500);
    return { error: 'เกิดข้อผิดพลาด' };
  }
});

