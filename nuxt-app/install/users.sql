CREATE TABLE IF NOT EXISTS `users` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `firstname` VARCHAR(100) NOT NULL,
  `lastname` VARCHAR(100) NOT NULL,
  `idcard` CHAR(13) NOT NULL,
  `email` VARCHAR(255) NOT NULL,
  `password` VARCHAR(255) NOT NULL,
  `department` VARCHAR(255) NOT NULL DEFAULT '',
  `image` LONGTEXT DEFAULT NULL,
  `role` ENUM('user','director','admin') NOT NULL DEFAULT 'user',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

INSERT INTO `users` (`firstname`, `lastname`, `idcard`, `email`, `password`, `department`, `image`, `role`) VALUES 
('เจได', 'ไข่ดำ', '1111111111111', 'a@gmail.com', ('123456'), 'เทคโนโลยีสารสนเทศ', NULL, 'admin'),

('มาโนชญ์', 'มาโนชญ์', '1111111111112', 'd1@gmail.com', ('123456'), 'เทคโนโลยีสารสนเทศ', NULL, 'director'),
('สาริศา', 'ยาดี', '1111111111113', 'd2@gmail.com', ('123456'), 'เทคโนโลยีสารสนเทศ', NULL, 'director'),
('อารีรัตน์', 'พานิชย์', '1111111111114', 'd3@gmail.com', ('123456'), 'เทคโนโลยีสารสนเทศ', NULL, 'director'),
('อนงค์ภรณ์', 'สุริยันต์', '1111111111115', 'd4@gmail.com', ('123456'), 'เทคโนโลยีสารสนเทศ', NULL, 'director'),
('กรรณิกา', 'อุ่นคำ', '1111111111116', 'd5@gmail.com', ('123456'), 'เทคโนโลยีสารสนเทศ', NULL, 'director'),

('ธีราพาเทอร์', 'ขอนไม้', '1111111111117', 't1@gmail.com', ('123456'), 'เทคโนโลยีสารสนเทศ', NULL, 'user'),
('ข้าวปั้น', 'ภูกระดึง', '1111111111118', 't2@gmail.com', ('123456'), 'เทคโนโลยีสารสนเทศ', NULL, 'user'),
('จิงโจ้', 'โอลิโอ้', '1111111111119', 't3@gmail.com', ('123456'), 'เทคโนโลยีสารสนเทศ', NULL, 'user'),
('กอลั่ม', 'ศูนย์ศูนย์แปด', '1111111111110', 't4@gmail.com', ('123456'), 'เทคโนโลยีสารสนเทศ', NULL, 'user');
