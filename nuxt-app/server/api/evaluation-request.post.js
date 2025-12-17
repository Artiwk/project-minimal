// ========== API ยื่นคำร้องการประเมิน ==========
// POST /api/evaluation-request
// บันทึกคำร้องการประเมินลงในฐานข้อมูล

import { getDb } from "../db";
import { readBody } from "h3";
import jwt from "jsonwebtoken";

export default defineEventHandler(async (event) => {
  try {
    // ========== ตรวจสอบ Token ==========
    const token = event.node.req.headers.authorization?.split(" ")[1];
    if (!token) {
      setResponseStatus(event, 401);
      return { error: "ไม่พบ token" };
    }

    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET || "mysecret");
    } catch (err) {
      setResponseStatus(event, 401);
      return { error: err.name === "TokenExpiredError" ? "หมดเวลา token" : "token ไม่ถูกต้อง" };
    }

    // ========== ดึง evaluations จาก Body ==========
    const { evaluations } = await readBody(event) || {};
    
    if (!evaluations || !Array.isArray(evaluations) || evaluations.length === 0) {
      setResponseStatus(event, 400);
      return { error: "ต้องระบุ evaluations เป็น Array" };
    }

    // ========== บันทึกคำร้องลงฐานข้อมูล ==========
    const db = await getDb();
    const [result] = await db.query(
      "INSERT INTO evaluation_requests (user_id, payload, status, created_at) VALUES (?, ?, 'pending', NOW())",
      [decoded.id, JSON.stringify({ evaluations })]
    );

    setResponseStatus(event, 201);
    return { id: result.insertId, message: "ยื่นคำร้องเรียบร้อย" };
  } catch (error) {
    console.error('evaluation-request.post error:', error);
    setResponseStatus(event, 500);
    return { message: "เกิดข้อผิดพลาด" };
  }
});
