// ========== API สร้าง/อัปเดตผู้ใช้ตามบทบาท ==========
// POST /api/user-role
// สร้างหรืออัปเดตผู้ใช้พร้อมระดับบทบาท (director, admin, user)

import { getDb } from '../db.js';
import { readBody } from 'h3';

// ========================================
// HANDLER - ฟังก์ชันจัดการ POST /api/user-role
// ========================================
/**
 * API สำหรับสร้างหรืออัปเดตผู้ใช้พร้อมระดับบทบาท
 * POST /api/user-role
 *
 * Request body:
 * {
 *   email: string (required),
 *   role: string (required) - 'admin', 'director', 'user', etc.
 *   firstname: string (optional),
 *   lastname: string (optional),
 *   idcard: string (optional),
 *   password: string (optional)
 * }
 *
 * Responses:
 * - 200: สร้างหรืออัปเดตสำเร็จ
 * - 400: ไม่มี email หรือ role
 * - 500: ข้อผิดพลาดเซิร์ฟเวอร์
 */
export default defineEventHandler(async (event) => {
  try {
    // ========== ดึงและตรวจสอบข้อมูลที่จำเป็น ==========
    const body = await readBody(event);
    const { email, role, firstname, lastname, idcard, password, passwordConfirm, image } = body;

    if (!email || !role) {
      throw createError({ statusCode: 400, statusMessage: 'ต้องระบุ email และ role' });
    }

    // ========== ตรวจสอบรูปแบบ email ==========
    const emailRe = /^\S+@\S+\.\S+$/;
    if (!emailRe.test(email)) {
      throw createError({ statusCode: 400, statusMessage: 'รูปแบบ email ไม่ถูกต้อง' });
    }

    // ========== ตรวจสอบ idcard (ไม่สามารถซ้ำกันได้) ==========
    const db = await getDb();
    if (idcard) {
      if (!/^\d{13}$/.test(idcard)) {
        throw createError({ statusCode: 400, statusMessage: 'เลขบัตรประชาชนต้องเป็นตัวเลข 13 หลัก' });
      }
      
      // ตรวจสอบว่า idcard นี้มีอยู่แล้วหรือไม่
      const [existingIdCard] = await db.query('SELECT id FROM users WHERE idcard = ?', [idcard]);
      if (existingIdCard.length > 0) {
        throw createError({ statusCode: 400, statusMessage: 'เลขบัตรประชาชนนี้มีอยู่แล้ว' });
      }
    }

    // ========== ตรวจสอบ password & passwordConfirm (ถ้าระบุ) ==========
    if (password) {
      if (password.length < 6) {
        throw createError({ statusCode: 400, statusMessage: 'รหัสผ่านต้องมีความยาวอย่างน้อย 6 ตัวอักษร' });
      }
      if (password !== passwordConfirm) {
        throw createError({ statusCode: 400, statusMessage: 'รหัสผ่านและการยืนยันไม่ตรงกัน' });
      }
    }

    // ========== ค้นหาผู้ใช้ตาม email ==========
    const [rows] = await db.query('SELECT id FROM users WHERE email = ?', [email]);

    if (rows.length > 0) {
      // ========== ถ้าพบผู้ใช้ → อัปเดต ==========
      const id = rows[0].id;
      const updates = [];
      const params = [];

      updates.push('role = ?');
      params.push(role);

      if (firstname) { updates.push('firstname = ?'); params.push(firstname); }
      if (lastname) { updates.push('lastname = ?'); params.push(lastname); }
      if (idcard) { updates.push('idcard = ?'); params.push(idcard); }
      if (password) { updates.push('password = ?'); params.push(password); }
      if (image !== undefined) { updates.push('image = ?'); params.push(image); }

      params.push(id);

      await db.query(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`, params);
      return { id, email, role, message: 'อัปเดตผู้ใช้สำเร็จ' };
    } else {
      // ========== ถ้าไม่พบผู้ใช้ → สร้างใหม่ ==========
      const [result] = await db.query(
        'INSERT INTO users (firstname, lastname, idcard, email, password, role, image) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [firstname || '', lastname || '', idcard || '', email, password || '', role, image || null]
      );

      return { id: result.insertId, email, role, message: 'สร้างผู้ใช้สำเร็จ' };
    }
  } catch (err) {
    console.error('user-role.post error:', err);
    if (err.statusCode) throw err;
    throw createError({ statusCode: 500, statusMessage: 'เกิดข้อผิดพลาด' });
  }
});
