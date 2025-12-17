// ========== API ดึงข้อมูลการตอบสนองการประเมิน ==========
// GET /api/evaluation-response
// ดึงข้อมูลการตอบสนองของกรรมการสำหรับการประเมินเฉพาะตัว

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
    const query = getQuery(event) || {};
    const evaluationId = query.evaluationId || query.evalId || query.id;
    
    if (!evaluationId) {
      setResponseStatus(event, 400);
      return { error: 'evaluationId is required' };
    }

    // ========== ดึงข้อมูลการตอบสนอง ==========
    const db = await getDb();
    const [rows] = await db.query(
      'SELECT id, answers, comment, created_at FROM evaluation_responses WHERE evaluation_id = ? AND director_id = ? LIMIT 1',
      [evaluationId, directorId]
    );

    if (!rows || rows.length === 0) {
      setResponseStatus(event, 404);
      return { error: 'ไม่พบการตอบสนอง' };
    }

    // ========== ประมวลผล Answers ==========
    const r = rows[0];
    let answers = [];
    try {
      answers = JSON.parse(r.answers || '[]');
    } catch (e) {
      answers = [];
    }

    // ========== ดึงไฟล์ประกอบการตอบสนอง ==========
    const [files] = await db.query(
      'SELECT id, topic_id, indicator_index, filename, mime, size FROM evaluation_response_files WHERE response_id = ?',
      [r.id]
    );

    return {
      id: r.id,
      evaluationId: Number(evaluationId),
      answers,
      comment: r.comment || '',
      created_at: r.created_at,
      files: Array.isArray(files) ? files : []
    };
  } catch (err) {
    console.error('evaluation-response.get error:', err);
    setResponseStatus(event, 500);
    return { error: 'Server error' };
  }
});

