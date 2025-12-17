// ========================================
// IMPORTS - นำเข้า Modules
// ========================================
import { getDb } from '../db.js';

// ========================================
// HANDLER - ฟังก์ชันจัดการ /api/evaluation-topic
// ========================================
/**
 * API Route Alias สำหรับจัดการ Topics การประเมิน
 * 
 * Method ที่สนับสนุน:
 * - GET /api/evaluation-topic: ดึงรายชื่อ topics ทั้งหมด
 * - POST /api/evaluation-topic: สร้าง topic ใหม่ (รองรับ file upload)
 * - PUT /api/evaluation-topic: อัปเดต topic
 * - DELETE /api/evaluation-topic: ลบ topic
 *
 * Responses:
 * - 200: สำเร็จ
 * - 400: ข้อมูลไม่ครบ
 * - 405: Method ไม่ได้รับการสนับสนุน
 * - 500: ข้อผิดพลาดเซิร์ฟเวอร์
 */
export default defineEventHandler(async (event) => {
  const db = await getDb();
  const method = event.node.req.method;

  // ========================================
  // GET - ดึงรายชื่อ Topics ทั้งหมด
  // ========================================
  /**
   * GET /api/evaluation-topic
   * 
   * Response:
   * [
   *   { id, topic, ref, indicators },
   *   ...
   * ]
   */
  if (method === 'GET') {
    const [rows] = await db.query('SELECT id, topic, ref, indicators FROM evaluation_topics');
    return rows.map(row => ({
      ...row,
      indicators: row.indicators ? JSON.parse(row.indicators) : []
    }));
  }

  // ========================================
  // POST - สร้าง Topic ใหม่
  // ========================================
  /**
   * POST /api/evaluation-topic
   * 
   * รองรับ 2 รูปแบบ:
   * 1. multipart/form-data (มี file upload)
   *    - topic: string (ชื่อ topic)
   *    - file: File object (PDF/document)
   * 
   * 2. application/json
   *    - topic: string (ชื่อ topic เท่านั้น)
   * 
   * Response:
   * { id, topic, ref (file path or empty) }
   */
  if (method === 'POST') {
    const contentType = (event.node.req.headers['content-type'] || '').toLowerCase();
    
    // ========================================
    // POST - case 1: Multipart Form Data (with file)
    // ========================================
    if (contentType.includes('multipart/form-data')) {
      // อ่าน multipart form data
      const parts = await readMultipartFormData(event);
      const topicPart = parts.find(p => p.name === 'topic');
      const indicatorsPart = parts.find(p => p.name === 'indicators');
      const filePart = parts.find(p => p.type && p.filename);
      const topicValue = topicPart && topicPart.data ? topicPart.data.toString() : '';
      const indicatorsValue = indicatorsPart && indicatorsPart.data ? indicatorsPart.data.toString() : '[]';
      
      // ตรวจสอบว่ามี topic หรือไม่
      if (!topicValue) throw createError({ statusCode: 400, statusMessage: 'Missing topic' });

      // ========================================
      // บันทึก File (ถ้ามี)
      // ========================================
      let ref = '';
      if (filePart && filePart.data) {
        const fs = await import('fs');
        const path = await import('path');
        const uploadsDir = path.resolve(process.cwd(), 'public', 'uploads');
        await fs.promises.mkdir(uploadsDir, { recursive: true });
        
        // สร้างชื่อไฟล์ที่ปลอดภัย (timestamp + filename)
        const safeName = Date.now() + '-' + (filePart.filename || 'upload.pdf');
        const dest = path.join(uploadsDir, safeName);
        await fs.promises.writeFile(dest, filePart.data);
        ref = '/uploads/' + safeName;
      }

      // บันทึกลงฐานข้อมูล
      const [result] = await db.query(
        'INSERT INTO evaluation_topics (topic, ref, indicators) VALUES (?, ?, ?)',
        [topicValue, ref, indicatorsValue]
      );
      return { 
        id: result.insertId, 
        topic: topicValue, 
        ref,
        indicators: JSON.parse(indicatorsValue)
      };
    }

    // ========================================
    // POST - case 2: JSON Body (no file)
    // ========================================
    const body = await readBody(event);
    if (!body || !body.topic) throw createError({ statusCode: 400, statusMessage: 'Missing topic' });
    
    // เก็บ indicators เป็น JSON ถ้ามี
    const indicators = body.indicators ? JSON.stringify(body.indicators) : null;
    const [result] = await db.query(
      'INSERT INTO evaluation_topics (topic, ref, indicators) VALUES (?, ?, ?)',
      [body.topic, '', indicators]
    );
    return { 
      id: result.insertId, 
      topic: body.topic,
      indicators: body.indicators || []
    };
  }

  // ========================================
  // PUT - อัปเดต Topic
  // ========================================
  /**
   * PUT /api/evaluation-topic
   * 
   * Request body:
   * {
   *   id: number (required),
   *   topic: string (required) - ชื่อ topic ที่อัปเดต
   *   indicators: array (optional) - ตัวชี้วัด [{ text: "..." }, ...]
   * }
   * 
   * Response:
   * { id, topic, indicators }
   */
  if (method === 'PUT') {
    const body = await readBody(event);
    if (!body || !body.id || !body.topic) throw createError({ statusCode: 400, statusMessage: 'Missing id or topic' });
    
    // เก็บ indicators เป็น JSON ถ้ามี
    const indicators = body.indicators ? JSON.stringify(body.indicators) : null;
    await db.query(
      'UPDATE evaluation_topics SET topic = ?, indicators = ? WHERE id = ?',
      [body.topic, indicators, body.id]
    );
    return { 
      id: body.id, 
      topic: body.topic,
      indicators: body.indicators || []
    };
  }

  // ========================================
  // DELETE - ลบ Topic
  // ========================================
  /**
   * DELETE /api/evaluation-topic
   * 
   * Request body:
   * {
   *   id: number (required)
   * }
   * 
   * Response:
   * { id }
   */
  if (method === 'DELETE') {
    const body = await readBody(event);
    if (!body || !body.id) throw createError({ statusCode: 400, statusMessage: 'Missing id' });
    await db.query('DELETE FROM evaluation_topics WHERE id = ?', [body.id]);
    return { id: body.id };
  }

  // ========================================
  // Method ไม่ได้รับการสนับสนุน
  // ========================================
  throw createError({ statusCode: 405, statusMessage: 'Method Not Allowed' });
});

