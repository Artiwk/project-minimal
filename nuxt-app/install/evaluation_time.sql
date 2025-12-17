CREATE TABLE IF NOT EXISTS `evaluation_time` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `start` DATETIME NOT NULL,
  `end` DATETIME NOT NULL,
  PRIMARY KEY (`id`)
);

INSERT INTO `evaluation_time` (`start`, `end`)
VALUES ('2025-12-01 00:00:00', '2025-12-02 12:00:00');
