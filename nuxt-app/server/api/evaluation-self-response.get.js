// ========== API ดึงการประเมินตนเอง ==========
// GET /api/evaluation-self-response
// ดึงการตอบสนองการประเมินตนเองของเจ้าของการประเมิน

import { getDb } from '../db.js';

export default defineEventHandler(async (event) => {
  try {
    // ========== ดึง evaluationId จาก Query ==========
    const { evaluationId, evalId, id } = getQuery(event) || {};
    const evalId_ = evaluationId || evalId || id;
    
    if (!evalId_) {
      setResponseStatus(event, 400);
      return { error: 'ต้องระบุ evaluationId' };
    }

    // ========== ค้นหาเจ้าของการประเมิน ==========
    const db = await getDb();
    const [evRows] = await db.query('SELECT user_id FROM evaluation WHERE id = ? LIMIT 1', [evalId_]);
    
    if (!evRows || evRows.length === 0) {
      setResponseStatus(event, 404);
      return { error: 'ไม่พบการประเมิน' };
    }

    const ownerId = evRows[0].user_id;

    // ========== ดึงการตอบสนองตนเอง ==========
    const [rows] = await db.query(
      'SELECT id, answers, comment, created_at FROM evaluation_responses WHERE evaluation_id = ? AND director_id = ? LIMIT 1',
      [evalId_, ownerId]
    );

    if (!rows || rows.length === 0) {
      return { found: false };
    }

    // ========== ประมวลผลข้อมูล ==========
    const r = rows[0];
    let answers = [];
    try { answers = JSON.parse(r.answers || '[]'); } catch (e) { answers = []; }

    // ========== ดึงไฟล์ประกอบ ==========
    const [files] = await db.query(
      'SELECT id, topic_id, indicator_index, filename, mime, size FROM evaluation_response_files WHERE response_id = ?',
      [r.id]
    );

    return {
      found: true,
      id: r.id,
      evaluationId: Number(evalId_),
      answers,
      comment: r.comment || '',
      created_at: r.created_at,
      files: Array.isArray(files) ? files : []
    };
  } catch (err) {
    console.error('evaluation-self-response.get error:', err);
    setResponseStatus(event, 500);
    return { error: 'เกิดข้อผิดพลาด' };
  }
});