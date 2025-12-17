CREATE TABLE IF NOT EXISTS `evaluation_scores` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `value` INT NOT NULL,
  `label` VARCHAR(255) NOT NULL,
  PRIMARY KEY (`id`)
);

INSERT INTO evaluation_scores (`value`,`label`) VALUES (1,'ต่ำกว่าระดับที่คาดหวังมาก (1)'),(2,'ปฏิบัติได้ต่ำกว่าระดับที่คาดหวัง (2)'),(3,'ปฏิบัติได้ตามระดับที่คาดหวัง (3)'),(4,'ปฏิบัติได้สูงกว่าระดับที่คาดหวัง (4)');