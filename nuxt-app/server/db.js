// ========================================
// IMPORTS - นำเข้า Modules
// ========================================
import mysql from "mysql2/promise";
import dotenv from "dotenv";

// ========================================
// ENVIRONMENT SETUP - ตั้งค่าตัวแปรสภาพแวดล้อม
// ========================================
/**
 * โหลดตัวแปรสภาพแวดล้อมจากไฟล์ .env
 * ตัวแปรที่ต้องใช้:
 * - DB_HOST: ที่อยู่ของเซิร์ฟเวอร์ MySQL
 * - DB_USER: ชื่อผู้ใช้ MySQL
 * - DB_PASS: รหัสผ่าน MySQL
 * - DB_NAME: ชื่อฐานข้อมูล
 * - DB_PORT: พอร์ต MySQL (ค่าเริ่มต้น 3306)
 */
dotenv.config();

// ========================================
// DATABASE CONNECTION - การเชื่อมต่อฐานข้อมูล
// ========================================

/**
 * ตัวแปรเก็บการเชื่อมต่อฐานข้อมูล
 * null จนกว่าจะเรียก getDb() ครั้งแรก
 */
let db;

/**
 * ฟังก์ชันเพื่อรับการเชื่อมต่อฐานข้อมูล
 * ใช้งาน Singleton Pattern - สร้างการเชื่อมต่อเพียงครั้งเดียวเท่านั้น
 *
 * @returns {Promise<Connection>} - อ็อบเจ็กต์ connection ของ MySQL
 */
export async function getDb() {
  if (!db) {
    try {
      db = mysql.createPool({
        host: process.env.DB_HOST,
        user: process.env.DB_USER,
        password: process.env.DB_PASS,
        database: process.env.DB_NAME,
        port: Number(process.env.DB_PORT),
        waitForConnections: true,
        connectionLimit: Number(process.env.DB_CL) || 10,
        queueLimit: 0,
        enableKeepAlive: true,
      });

      console.log("MySQL connected");
    } catch (error) {
      throw error;
    }
  }
  return db;
}
