import { getDb } from '../db.js';
import jwt from 'jsonwebtoken';

export default defineEventHandler(async (event) => {
  try {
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

    const directorId = decoded.id;
    const query = getQuery(event) || {};
    const id = query.id || query.fileId || query.file_id;
    if (!id) {
      setResponseStatus(event, 400);
      return { error: 'file id is required' };
    }

    const db = await getDb();

    // fetch the file and ensure it belongs to a response created by this director
    const [rows] = await db.query('SELECT id, response_id, director_id, indicator_index FROM evaluation_response_files WHERE id = ? LIMIT 1', [id]);
    if (!rows || rows.length === 0) {
      setResponseStatus(event, 404);
      return { error: 'file not found' };
    }

    const file = rows[0];
    // if director_id is set on file rows, ensure it matches the authenticated director
    if (file.director_id && Number(file.director_id) !== Number(directorId)) {
      setResponseStatus(event, 403);
      return { error: 'ไม่อนุญาตให้ลบไฟล์นี้' };
    }

    // Perform deletion
    await db.query('DELETE FROM evaluation_response_files WHERE id = ?', [id]);

    return { success: true, id };
  } catch (err) {
    console.error('evaluation-response-file.delete error', err);
    setResponseStatus(event, 500);
    return { error: 'เกิดข้อผิดพลาด' };
  }
});
