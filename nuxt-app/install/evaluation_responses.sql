CREATE TABLE `evaluation_responses` (
	`id` INT(11) NOT NULL AUTO_INCREMENT,
	`evaluation_id` INT(11) NOT NULL,
	`director_id` INT(11) NOT NULL,
	`answers` LONGTEXT NOT NULL COLLATE 'utf8mb4_bin',
	`comment` TEXT NULL DEFAULT NULL COLLATE 'utf8mb4_general_ci',
    `content` TEXT NULL DEFAULT NULL COLLATE 'utf8mb4_general_ci',
	`created_at` TIMESTAMP NOT NULL DEFAULT current_timestamp(),
	PRIMARY KEY (`id`) USING BTREE,
	CONSTRAINT `answers` CHECK (json_valid(`answers`))
);