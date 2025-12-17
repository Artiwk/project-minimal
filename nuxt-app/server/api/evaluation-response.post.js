// ========================================
// IMPORTS - นำเข้า Modules
// ========================================
import { getDb } from '../db.js';
import { readBody } from 'h3';
import jwt from 'jsonwebtoken';

// ========================================
// HANDLER - ฟังก์ชันจัดการ POST /api/evaluation-response
// ========================================
/**
 * API สำหรับบันทึกผลการประเมิน (Director Response)
 * POST /api/evaluation-response
 *
 * Headers required:
 * - Authorization: Bearer <token>
 *
 * Request body:
 * {
 *   evaluationId: number (required),
 *   answers: Array<{score, topicId}> (required),
 *   comment: string (optional)
 * }
 *
 * Responses:
 * - 201: บันทึกสำเร็จ
 *   { id: number, message: "บันทึกผลการประเมินเรียบร้อย" }
 * - 400: ไม่มี evaluationId หรือ answers
 * - 401: Token ไม่พบหรือหมดเวลาหรือไม่ถูกต้อง
 * - 409: Conflict - ผู้ประเมินได้ประเมินการประเมินนี้แล้ว (ห้ามประเมินซ้ำ)
 * - 500: ข้อผิดพลาดเซิร์ฟเวอร์
 */
export default defineEventHandler(async (event) => {
  try {
    // ========================================
    // 1. ดึง Token จาก Request Headers
    // ========================================
    /**
     * Authorization header มีรูปแบบ: "Bearer <token>"
     * ดึง token ส่วนที่ 2 หลังคำว่า "Bearer"
     */
    const token = event.node.req.headers.authorization?.split(' ')[1];
    if (!token) {
      setResponseStatus(event, 401);
      return { error: 'ไม่พบ token' };
    }

    // ========================================
    // 2. ตรวจสอบความถูกต้องของ Token
    // ========================================
    /**
     * ใช้ jsonwebtoken ตรวจสอบ token
     * - ถ้า token หมดเวลา → ส่ง 401
     * - ถ้า token ไม่ถูกต้อง → ส่ง 401
     * - ถ้าถูก → ดึง director id จาก decoded payload
     */
    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET || 'mysecret');
    } catch (err) {
      if (err && err.name === 'TokenExpiredError') {
        setResponseStatus(event, 401);
        return { error: 'หมดเวลาของ token (Token expired)' };
      }
      setResponseStatus(event, 401);
      return { error: 'token ไม่ถูกต้อง' };
    }

    const directorId = decoded.id;

    // ========================================
    // 3. อ่านข้อมูลจาก Request Body
    // ========================================
    const body = await readBody(event);
    const { evaluationId, answers, comment } = body || {};

    // ========================================
    // 4. ตรวจสอบข้อมูลที่จำเป็น
    // ========================================
    /**
     * evaluationId และ answers เป็นข้อมูลที่จำเป็น
     * - evaluationId ต้องมีค่า
     * - answers ต้องเป็น Array
     * ถ้าไม่ครบ → ส่ง error 400
     */
    if (!evaluationId || !Array.isArray(answers)) {
      setResponseStatus(event, 400);
      return { error: 'Missing evaluationId or answers' };
    }

    // ========================================
    // 5. เตรียมการเชื่อมต่อฐานข้อมูล
    // ========================================
    const db = await getDb();

    // ========================================
    // 6. สร้างตาราง evaluation_responses (ถ้ายังไม่มี)
    // ========================================
    /**
     * CREATE TABLE IF NOT EXISTS evaluation_responses
     * 
     * Columns:
     * - id: INT AUTO_INCREMENT (Primary Key)
     * - evaluation_id: INT (Foreign Key)
     * - director_id: INT (ID ของผู้ประเมิน)
     * - answers: JSON (คำตอบการประเมิน)
     * - comment: TEXT (ความเห็นเพิ่มเติม)
     * - created_at: TIMESTAMP DEFAULT CURRENT_TIMESTAMP
     * 
     * Constraint:
     * - UNIQUE (evaluation_id, director_id): ห้ามประเมินซ้ำ
     *   (ผู้ประเมิน 1 คนต่อการประเมิน 1 ครั้ง)
     */
    await db.query(`
      CREATE TABLE IF NOT EXISTS evaluation_responses (
        id INT NOT NULL AUTO_INCREMENT,
        evaluation_id INT NOT NULL,
        director_id INT NOT NULL,
        answers JSON NOT NULL,
        comment TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        UNIQUE KEY uq_eval_director (evaluation_id, director_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    // ========================================
    // 6b. (Attachments) create attachments table if it doesn't exist
    await db.query(`
      CREATE TABLE IF NOT EXISTS evaluation_response_files (
        id INT NOT NULL AUTO_INCREMENT,
        response_id INT NOT NULL,
        evaluation_id INT NOT NULL,
        director_id INT NOT NULL,
        topic_id INT NULL,
        indicator_index VARCHAR(50) NULL,
        filename VARCHAR(255) NOT NULL,
        mime VARCHAR(100) DEFAULT NULL,
        size INT DEFAULT NULL,
        content LONGBLOB NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        CONSTRAINT fk_eval_resp_files_response FOREIGN KEY (response_id) REFERENCES evaluation_responses(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    // Ensure expected columns exist (handle DBs created before schema changes)
    // Some MySQL installations may not support ADD COLUMN IF NOT EXISTS; check information_schema instead
    const ensureColumn = async (columnName, definition) => {
      const [rows] = await db.query(
        'SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?',
        ['evaluation_response_files', columnName]
      );
      if (!rows || rows.length === 0) {
        // column is missing - try to add it
        try {
          await db.query(`ALTER TABLE evaluation_response_files ADD COLUMN ${columnName} ${definition}`);
        } catch (err) {
          // If alter fails, log and continue — attachments are best-effort
          console.warn(`Failed to add column ${columnName} to evaluation_response_files:`, err);
        }
      }
    };

    await ensureColumn('evaluation_id', 'INT NULL');
    await ensureColumn('director_id', 'INT NULL');
    await ensureColumn('topic_id', 'INT NULL');
    await ensureColumn('indicator_index', 'VARCHAR(50) NULL');
    // ensure content column exists for file attachments (buffer blob)
    await ensureColumn('content', 'LONGBLOB NULL');

    // ========================================
    // 7. ตรวจสอบว่าผู้ประเมินได้ประเมินแล้วหรือไม่
    // ========================================
    /**
     * ค้นหา existing record โดย:
     * WHERE evaluation_id = ? AND director_id = ?
     * 
     * ถ้าพบ → ส่ง 409 Conflict (ห้ามประเมินซ้ำ)
     */
    const [existing] = await db.query(
      'SELECT id FROM evaluation_responses WHERE evaluation_id = ? AND director_id = ? LIMIT 1',
      [evaluationId, directorId]
    );
    if (existing && existing.length > 0) {
      setResponseStatus(event, 409);
      return { error: 'คุณได้ประเมินผู้ใช้นี้แล้ว ไม่สามารถประเมินซ้ำได้' };
    }

    // ========================================
    // 8. บันทึกผลการประเมิน
    // ========================================
    /**
     * INSERT ข้อมูลการประเมินลงตาราง evaluation_responses
     * 
     * Fields:
     * - evaluation_id: ID ของการประเมิน
     * - director_id: ID ของผู้ประเมิน (จาก token)
     * - answers: คำตอบ (stringify to JSON)
     * - comment: ความเห็นเพิ่มเติม (optional, null ถ้าไม่มี)
     */
    const [result] = await db.query(
      'INSERT INTO evaluation_responses (evaluation_id, director_id, answers, comment) VALUES (?, ?, ?, ?)',
      [evaluationId, directorId, JSON.stringify(answers), comment || null]
    );

    // ========================================
    // 8b. Handle attachments (optional) — body.files
    // Expect: files = [{ filename, mime, size, content(base64), topic_id, indicator_index }, ...]
    // If any answer contains indicator_index, require a file for that (validation).
    const files = Array.isArray(body.files) ? body.files : [];

    // Build required indicator map from answers
    const requiredIndicators = new Set();
    for (const a of answers) {
      if (a && a.indicator_index !== undefined && a.indicator_index !== null) {
        // topic id may be present, fall back to topic index
        requiredIndicators.add(`${String(a.topic_id || '')}:${String(a.indicator_index)}`);
      }
    }

    // Previously we enforced that answers which include indicator_index must have
    // corresponding attachments. Attachments are optional now so we do not reject
    // the response when files for indicators are missing. Any files provided in
    // the request will still be saved below.

    // Maximum allowed attachment size configured by env (in bytes)
    const MAX_ATTACHMENT_BYTES = Number(process.env.MAX_ATTACHMENT_BYTES || 8 * 1024 * 1024);

    // Insert files (if any)
    for (const f of files) {
      try {
        const buffer = f.content ? Buffer.from(f.content, 'base64') : null;
        // Validate size before attempting insert so we don't hit MySQL packet limits
        if (buffer && buffer.length > MAX_ATTACHMENT_BYTES) {
          console.warn('Attachment too large for response', result.insertId, f.filename, buffer.length);
          // rollback response entry because we can't store attachments that were required
          try {
            await db.query('DELETE FROM evaluation_responses WHERE id = ?', [result.insertId]);
          } catch (delErr) {
            console.error('Failed to rollback evaluation_responses after oversized attachment', delErr);
          }
          const msg = `Attachment \"${f.filename || 'file'}\" is too large (${buffer.length} bytes). Max allowed ${MAX_ATTACHMENT_BYTES} bytes.`;
          setResponseStatus(event, 413);
          return { error: msg };
        }
        await db.query(
          'INSERT INTO evaluation_response_files (response_id, evaluation_id, director_id, topic_id, indicator_index, filename, mime, size, content) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
          [result.insertId, evaluationId, directorId, f.topic_id || null, f.indicator_index !== undefined ? f.indicator_index : null, f.filename || null, f.mime || null, f.size || null, buffer]
        );
      } catch (e) {
        // Handle specific MySQL packet size error
        if (e && e.message && /max_allowed_packet/i.test(e.message)) {
          console.warn('Failed to store attachment due to MySQL packet size for response', result.insertId, e.message);
          try {
            await db.query('DELETE FROM evaluation_responses WHERE id = ?', [result.insertId]);
          } catch (delErr) {
            console.error('Failed to rollback evaluation_responses after packet size error', delErr);
          }
          setResponseStatus(event, 413);
          return { error: 'Attachment too large for the database (max_allowed_packet). Increase MySQL max_allowed_packet or upload smaller files.' };
        }

        console.warn('Failed to store attachment for response', result.insertId, e);
        // If the failure looks like a connection problem, try one more time with a new pool/connection
        const isConnectionError = e && (e.code === 'ECONNRESET' || e.code === 'PROTOCOL_CONNECTION_LOST' || /closed/i.test(e.message || ''));
        if (isConnectionError) {
          try {
            const db2 = await getDb();
            const buffer = f.content ? Buffer.from(f.content, 'base64') : null;
            await db2.query(
              'INSERT INTO evaluation_response_files (response_id, evaluation_id, director_id, topic_id, indicator_index, filename, mime, size, content) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
              [result.insertId, evaluationId, directorId, f.topic_id || null, f.indicator_index !== undefined ? f.indicator_index : null, f.filename || null, f.mime || null, f.size || null, buffer]
            );
            continue; // next file
          } catch (retryErr) {
            console.warn('Retry to store attachment failed for response', result.insertId, retryErr);
          }
        }
        // continue — attachments are best-effort, but we already validated presence above
      }
    }

    // ========================================
    // 9. ส่งข้อมูลกลับ
    // ========================================
    /**
     * ส่ง response 201 (Created) พร้อม:
     * - id: ID ของการประเมินที่สร้างใหม่
     * - message: ข้อความแจ้งสำเร็จ
     */
    setResponseStatus(event, 201);
    return { id: result.insertId, message: 'บันทึกผลการประเมินเรียบร้อย' };
  } catch (err) {
    // ========================================
    // 10. จัดการข้อผิดพลาด
    // ========================================
    /**
     * ถ้ามี error ที่ไม่คาดคิด → ส่ง 500 error
     */
    console.error('evaluation-response.post error', err);
    setResponseStatus(event, 500);
    return { error: 'เกิดข้อผิดพลาด' };
  }
});
