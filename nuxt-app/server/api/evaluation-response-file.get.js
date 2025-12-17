import { getDb } from '../db.js';

export default defineEventHandler(async (event) => {
  try {
    const query = getQuery(event);
    const { id } = query;
    if (!id) {
      setResponseStatus(event, 400);
      return { error: 'id is required' };
    }

    const db = await getDb();
    const [rows] = await db.query('SELECT id, filename, mime, size, content FROM evaluation_response_files WHERE id = ? LIMIT 1', [id]);
    if (!rows || rows.length === 0) {
      setResponseStatus(event, 404);
      return { error: 'file not found' };
    }

    const f = rows[0];
    // return binary as base64 in JSON — convenient for client consumption
    const contentBase64 = f.content ? Buffer.from(f.content).toString('base64') : null;
    return {
      id: f.id,
      filename: f.filename,
      mime: f.mime,
      size: f.size,
      content: contentBase64,
    };
  } catch (err) {
    console.error('evaluation-response-file.get error', err);
    setResponseStatus(event, 500);
    return { error: 'Server error' };
  }
});
