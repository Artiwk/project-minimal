CREATE TABLE IF NOT EXISTS `evaluation_topics` (
  `id` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `topic` VARCHAR(255) NOT NULL,
  `ref` VARCHAR(500),
  `indicators` JSON DEFAULT NULL COMMENT 'เก็บ [{ text: "ตัวชี้วัด 1" }, ...]',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_topic (`topic`)
);

INSERT INTO `evaluation_topics` (
  `topic`, `ref`, `indicators`
) VALUES
(
  'ด้านการจัดการเรียนการสอน',
  '/uploads/1764523092935-Test.pdf',
  JSON_ARRAY(
      JSON_OBJECT('text', 'การสร้างและพัฒนาหลักสูตร'),
      JSON_OBJECT('text', 'การจัดการเรียนรู้'),
      JSON_OBJECT('text', 'การสร้างและการพัฒนาสื่อฯ'),
      JSON_OBJECT('text', 'การวัดและประเมินผล'),
      JSON_OBJECT('text', 'การวิจัยเพื่อพัฒนาการเรียนรู้')
  )
),
(
  'ด้านการบริหารจัดการชั้นเรียน',
  '/uploads/1764523092935-Test.pdf',
  JSON_ARRAY(
      JSON_OBJECT('text', 'การบริหารจัดการชั้นเรียน'),
      JSON_OBJECT('text', 'การจัดระบบดูแลช่วยเหลือฯ'),
      JSON_OBJECT('text', 'จัดทำข้อมูลสารสนเทศฯ')
  )
),
(
  'ด้านการพัฒนาตนเองและวิชาชีพ',
  '/uploads/1764523092935-Test.pdf',
  JSON_ARRAY(
      JSON_OBJECT('text', 'พัฒนาตนเอง'),
      JSON_OBJECT('text', 'พัฒนาวิชาชีพ')
  )
);
