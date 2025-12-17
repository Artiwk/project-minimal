CREATE TABLE IF NOT EXISTS `evaluation_response_files` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `response_id` INT NOT NULL,
  `evaluation_id` INT NOT NULL,
  `director_id` INT NOT NULL,
  `topic_id` INT NULL,
  `indicator_index` VARCHAR(50) NULL,
  `filename` VARCHAR(255) NOT NULL,
  `mime` VARCHAR(100) DEFAULT NULL,
  `size` INT DEFAULT NULL,
  `content` LONGBLOB NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  CONSTRAINT `fk_eval_resp_files_response` FOREIGN KEY (`response_id`) REFERENCES `evaluation_responses`(`id`) ON DELETE CASCADE
);
