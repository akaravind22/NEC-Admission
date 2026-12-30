USE campusgate_college;
SET time_zone='+00:00';
START TRANSACTION;
INSERT INTO departments VALUES ('CSE','Computer Science and Engineering',1),('IT','Information Technology',2),('ECE','Electronics and Communication Engineering',4),('EEE','Electrical and Electronics Engineering',3),('CIVIL','Civil Engineering',6),('AIDS','Artificial Intelligence and Data Science',5),('MECH','Mechanical Engineering',5);
INSERT INTO accounts VALUES
(1,'admin@nec.example','$2b$10$Qm.yMx5Z0rhp29g9J2nnd.9Wqm3.W7ePwnpLKpt56.6FtY.PJ7QQy','Admin','Priya Rao'),
(2,'principal@nec.example','$2b$10$KwA6YWVoHiFLf1jz3p0RNuO2nJ95eomLlZWRvzKeK6NK.T2hNeZ3O','Principal','Dr. Ravi Anand'),
(1031,'meera@example.com','$2b$10$jYqa21kQKQgewwK/6u7LG.b63aeeMByPTJm7J5wIXA73ixCVS1/P2','Student','Meera Iyer'),
(1042,'arun@example.com','$2b$10$P6dp6DnQmuPtOSWtQ4Mz5OQqaPuh0yjhrab42jPEmJD434atop4ja','Student','Arun Das'),
(1058,'nila@example.com','$2b$10$sEmo40TxWgZdroHFGmoRbuulNyWOeHUTEtatUYnvUVZdTMcJ3WSTy','Student','Nila Kumar'),
(1066,'dev@example.com','$2b$10$KrwkAT2NGptBpyyE7YwNTeJ5eKFfDxndKO.cAIb1V6Fn.AJv8nLF.','Student','Dev Raj'),
(1073,'sara@example.com','$2b$10$QRzyEDsvWDIgrYJ2DaqgAO57x9kPDyyLMtFqXXQcD9HFPzvwxdp.m','Student','Sara Ali'),
(1082,'malini@example.com','$2b$10$dxAMqEBo85HAqAlJIqhGQO4P0WpspAlD4KW1RVKhcmfcxcM7VG4ny','Student','Malini V'),
(1083,'kavin@example.com','$2b$10$kV00f7ZyKbiMc5BLE8Q74OU1YANdqiVYuu5CW6X74Uf84ogpkeiLq','Student','Kavin Roy');
INSERT INTO campusgate_student.students (id,account,dob,mobile,city,state,school,board,passing_year,maths,physics,chemistry)
 SELECT id,id,'2008-03-10',CONCAT('900000',id),'Madurai','Tamil Nadu','Valley Higher Secondary School','State Board',2026,
 CASE id WHEN 1031 THEN 98 WHEN 1066 THEN 88 WHEN 1073 THEN 99 WHEN 1082 THEN 91 ELSE 94 END,
 IF(id=1031,95,90),CASE id WHEN 1031 THEN 95 WHEN 1082 THEN 91 ELSE 90 END FROM accounts WHERE actor='Student';
INSERT INTO applications(student,verification) SELECT id,IF(id=1083,'Pending','Verified') FROM campusgate_student.students;
INSERT INTO campusgate_student.preferences(student,priority,department) VALUES
(1031,1,'CSE'),(1031,2,'IT'),(1031,3,'ECE'),(1031,4,'AIDS'),
(1042,1,'CSE'),(1042,2,'IT'),(1042,3,'ECE'),(1042,4,'EEE'),
(1058,1,'ECE'),(1058,2,'IT'),(1058,3,'CSE'),(1058,4,'AIDS'),
(1066,1,'MECH'),(1066,2,'EEE'),(1066,3,'CIVIL'),(1066,4,'IT'),
(1073,1,'CIVIL'),(1073,2,'IT'),(1073,3,'CSE'),(1073,4,'MECH'),
(1082,1,'AIDS'),(1082,2,'IT'),(1082,3,'ECE'),(1082,4,'CSE'),
(1083,1,'EEE'),(1083,2,'AIDS'),(1083,3,'MECH'),(1083,4,'CSE');
INSERT INTO questions(bank,prompt,choices,correct) VALUES
('Set A','What is the derivative of x² with respect to x?','["x","2x","2","x³"]',1),
('Set A','Which element has atomic number 8?','["Oxygen","Carbon","Helium","Nitrogen"]',0),
('Set A','Which unit measures electric current?','["Volt","Watt","Ampere","Ohm"]',2),
('Set A','What is the value of sin(90°)?','["0","1/2","−1","1"]',3),
('Set A','Which particle has a negative electric charge?','["Electron","Proton","Neutron","Photon"]',0);
SET @paper=(SELECT JSON_ARRAYAGG(JSON_OBJECT('id',id,'prompt',prompt,'choices',choices,'correct',correct)) FROM questions);
INSERT INTO exams VALUES(1,'Engineering entrance exam • Round 1','Set A',NOW()-INTERVAL 2 DAY,NOW()-INTERVAL 1 DAY,60,1,@paper),
(2,'Engineering entrance exam • Round 2','Set A',NOW()-INTERVAL 1 HOUR,NOW()+INTERVAL 7 DAY,60,1,@paper);
INSERT INTO attempts(student,exam,started,deadline,submitted,answers,marks)
 SELECT id,1,NOW()-INTERVAL 36 HOUR,NOW()-INTERVAL 35 HOUR,NOW()-INTERVAL 35 HOUR,
 JSON_OBJECT('1',JSON_OBJECT('choice',1),'2',JSON_OBJECT('choice',0),'3',JSON_OBJECT('choice',2),'4',JSON_OBJECT('choice',IF(id=1073,0,3)),'5',JSON_OBJECT('choice',IF(id=1031,0,1))),
 CASE id WHEN 1031 THEN 100 WHEN 1073 THEN 60 ELSE 80 END FROM campusgate_student.students WHERE id<1082;
INSERT INTO decisions(student,department,principal,note) VALUES(1031,'CSE',2,'First preference confirmed'),(1073,NULL,2,'Awaiting review');
INSERT INTO activity(account,student,message) SELECT 1,student,'Application verified' FROM applications WHERE verification='Verified';
INSERT INTO activity(account,student,message) VALUES(1,NULL,'Published Round 2'),(2,1031,'Allocated CSE'),(2,1073,'Added to waiting list');
INSERT INTO notifications(student,message) SELECT student,'Your application has been verified.' FROM applications WHERE verification='Verified';
INSERT INTO notifications(student,message) VALUES (1031,'Your seat in CSE is confirmed.'),(1073,'You are on the waiting list.');
COMMIT;