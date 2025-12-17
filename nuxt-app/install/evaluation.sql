CREATE TABLE `evaluation` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT UNSIGNED NOT NULL,
  `name` VARCHAR(255) NOT NULL,
  `department` VARCHAR(255) DEFAULT NULL,
  `image` LONGTEXT DEFAULT NULL, -- store base64 data URL (for prototype). For production, store file path instead.
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_user_id` (`user_id`)
);

INSERT INTO `evaluation` (`user_id`, `name`, `department`, `image`)
VALUES
(1, 'ธีราพาเทอร์ ขอนไม้', 'เทคโนโลยีสารสนเทศ', NULL),
(2, 'ข้าวปั้น ภูกระดึง', 'เทคโนโลยีสารสนเทศ', NULL),
(3, 'จิงโจ้ โอลิโอ้', 'เทคโนโลยีสารสนเทศ', NULL),
(4, 'กอลั่ม ศูนย์ศูนย์แปด', 'เทคโนโลยีสารสนเทศ', NULL);


