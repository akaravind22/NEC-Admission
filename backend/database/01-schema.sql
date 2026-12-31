CREATE DATABASE IF NOT EXISTS campusgate_student CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
CREATE DATABASE IF NOT EXISTS campusgate_college CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
USE campusgate_college;
CREATE TABLE IF NOT EXISTS departments (
 code VARCHAR(6) PRIMARY KEY, title VARCHAR(90) NOT NULL, capacity INT UNSIGNED NOT NULL
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS accounts (
 id INT PRIMARY KEY AUTO_INCREMENT, email VARCHAR(180) NOT NULL UNIQUE, password_hash CHAR(60) NOT NULL,
 actor ENUM('Student','Admin','Principal') NOT NULL, display_name VARCHAR(100) NOT NULL
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS sessions (
 digest CHAR(64) PRIMARY KEY, account INT NOT NULL, expires DATETIME NOT NULL,
 FOREIGN KEY(account) REFERENCES accounts(id) ON DELETE CASCADE, INDEX(expires)
);
USE campusgate_student;
CREATE TABLE IF NOT EXISTS students (
 id INT PRIMARY KEY AUTO_INCREMENT, account INT NOT NULL UNIQUE, dob DATE NOT NULL,
 mobile CHAR(10) NOT NULL, city VARCHAR(100) NOT NULL, state VARCHAR(100) NOT NULL,
 school VARCHAR(150) NOT NULL, board VARCHAR(100) NOT NULL, passing_year SMALLINT NOT NULL,
 maths TINYINT UNSIGNED NOT NULL CHECK(maths <=100), physics TINYINT UNSIGNED NOT NULL CHECK(physics <=100),
 chemistry TINYINT UNSIGNED NOT NULL CHECK(chemistry <=100),
 cutoff DECIMAL(4,1) GENERATED ALWAYS AS (maths + (physics+chemistry)/2) STORED,
 created DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY(account) REFERENCES campusgate_college.accounts(id), INDEX(cutoff), INDEX(created)
) ENGINE=InnoDB AUTO_INCREMENT=1001;
CREATE TABLE IF NOT EXISTS family_details (
 student INT PRIMARY KEY,
 father_name VARCHAR(100), mother_name VARCHAR(100), guardian_name VARCHAR(100),
 father_occupation VARCHAR(100), mother_occupation VARCHAR(100),
 annual_income INT UNSIGNED, caste VARCHAR(100),
 FOREIGN KEY(student) REFERENCES students(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS preferences (
 student INT NOT NULL, name VARCHAR(100) NOT NULL DEFAULT '', priority TINYINT UNSIGNED NOT NULL CHECK(priority BETWEEN 1 AND 4), department VARCHAR(6) NOT NULL,
 PRIMARY KEY(student,priority), UNIQUE(student,department),
 FOREIGN KEY(student) REFERENCES students(id), FOREIGN KEY(department) REFERENCES campusgate_college.departments(code)
);
SET @add_name = IF(EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema='campusgate_student' AND table_name='preferences' AND column_name='name'), 'DO 0', 'ALTER TABLE preferences ADD COLUMN name VARCHAR(100) NOT NULL DEFAULT '''' AFTER student');
PREPARE add_name FROM @add_name;
EXECUTE add_name;
DEALLOCATE PREPARE add_name;
DROP TRIGGER IF EXISTS preference_name_insert;
CREATE TRIGGER preference_name_insert BEFORE INSERT ON preferences FOR EACH ROW
 SET NEW.name=(SELECT a.display_name FROM students s JOIN campusgate_college.accounts a ON a.id=s.account WHERE s.id=NEW.student);
USE campusgate_college;
DROP TRIGGER IF EXISTS preference_name_change;
CREATE TRIGGER preference_name_change AFTER UPDATE ON accounts FOR EACH ROW
 UPDATE campusgate_student.preferences p JOIN campusgate_student.students s ON s.id=p.student
 SET p.name=NEW.display_name WHERE s.account=NEW.id AND BINARY NEW.display_name<>BINARY OLD.display_name;
UPDATE campusgate_student.preferences p JOIN campusgate_student.students s ON s.id=p.student JOIN accounts a ON a.id=s.account
 SET p.name=a.display_name WHERE BINARY p.name<>BINARY a.display_name;
CREATE TABLE IF NOT EXISTS applications (
 student INT PRIMARY KEY, verification ENUM('Pending','Correction','Verified') NOT NULL DEFAULT 'Pending',
 reason VARCHAR(500), updated DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
 FOREIGN KEY(student) REFERENCES campusgate_student.students(id), INDEX(verification)
);
CREATE TABLE IF NOT EXISTS devices (
 id INT PRIMARY KEY AUTO_INCREMENT, student INT NOT NULL, digest CHAR(64) NOT NULL, browser VARCHAR(255) NOT NULL,
 status ENUM('Pending','Approved','Revoked') NOT NULL DEFAULT 'Pending', requested DATETIME DEFAULT CURRENT_TIMESTAMP,
 UNIQUE(student,digest), FOREIGN KEY(student) REFERENCES applications(student), INDEX(status)
);
CREATE TABLE IF NOT EXISTS questions (
 id INT PRIMARY KEY AUTO_INCREMENT, bank VARCHAR(100) NOT NULL, prompt VARCHAR(1000) NOT NULL,
 choices JSON NOT NULL, correct TINYINT UNSIGNED NOT NULL CHECK(correct<4),
 CHECK(JSON_LENGTH(choices)=4), INDEX(bank)
);
CREATE TABLE IF NOT EXISTS exams (
 id INT PRIMARY KEY AUTO_INCREMENT, title VARCHAR(120) NOT NULL, bank VARCHAR(100) NOT NULL,
 opens DATETIME NOT NULL, closes DATETIME NOT NULL, minutes SMALLINT UNSIGNED NOT NULL CHECK(minutes BETWEEN 1 AND 360),
 published BOOLEAN NOT NULL DEFAULT FALSE, paper JSON, CHECK(closes>opens), INDEX(published,opens,closes)
);
CREATE TABLE IF NOT EXISTS attempts (
 student INT PRIMARY KEY, exam INT NOT NULL, device INT,
 started DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, deadline DATETIME NOT NULL, submitted DATETIME,
 answers JSON NOT NULL, marks DECIMAL(5,2), merit INT,
 FOREIGN KEY(student) REFERENCES applications(student), FOREIGN KEY(exam) REFERENCES exams(id),
 FOREIGN KEY(device) REFERENCES devices(id), CHECK(marks BETWEEN 0 AND 100), INDEX(submitted,deadline), INDEX(merit)
);
CREATE TABLE IF NOT EXISTS decisions (
 student INT PRIMARY KEY, department VARCHAR(6), principal INT NOT NULL, note VARCHAR(500) NOT NULL,
 decided DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY(student) REFERENCES attempts(student),
 FOREIGN KEY(student,department) REFERENCES campusgate_student.preferences(student,department),
 FOREIGN KEY(principal) REFERENCES accounts(id), INDEX(department)
);
CREATE TABLE IF NOT EXISTS activity (
 id INT PRIMARY KEY AUTO_INCREMENT, account INT, student INT, message VARCHAR(600) NOT NULL, created DATETIME DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY(account) REFERENCES accounts(id), FOREIGN KEY(student) REFERENCES applications(student), INDEX(student,created)
);
CREATE TABLE IF NOT EXISTS notifications (
 id INT PRIMARY KEY AUTO_INCREMENT, student INT NOT NULL, message VARCHAR(600) NOT NULL, created DATETIME DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY(student) REFERENCES applications(student), INDEX(student,created)
);
CREATE TABLE IF NOT EXISTS workflow_lock (id INT PRIMARY KEY);
INSERT IGNORE INTO workflow_lock VALUES (1);
CREATE OR REPLACE VIEW availability AS
 SELECT d.code,d.title,d.capacity,COUNT(s.student) AS allocated,d.capacity-COUNT(s.student) AS remaining
 FROM departments d LEFT JOIN decisions s ON s.department=d.code GROUP BY d.code,d.title,d.capacity;
CREATE OR REPLACE VIEW roster AS
 SELECT s.id,CONCAT('CG-',s.id) AS number,a.display_name AS name,a.email,DATE_FORMAT(s.dob,'%Y-%m-%d') AS dob,
 s.mobile,s.city,s.state,s.school,s.board,s.passing_year AS passingYear,s.maths,s.physics,s.chemistry,s.cutoff,s.created,
 x.verification,x.reason,x.updated,p.choices AS preferences,t.exam,t.started,t.deadline,t.submitted,t.marks,t.merit,
 d.department,d.note,d.decided,CASE WHEN d.department IS NOT NULL THEN 'Allocated' WHEN d.student IS NOT NULL THEN 'Waiting' ELSE 'Pending' END AS seat,
 f.father_name AS fatherName,f.mother_name AS motherName,f.guardian_name AS guardianName,
 f.father_occupation AS fatherOccupation,f.mother_occupation AS motherOccupation,
 f.annual_income AS annualIncome,f.caste
 FROM campusgate_student.students s JOIN accounts a ON a.id=s.account JOIN applications x ON x.student=s.id
 JOIN (SELECT student,GROUP_CONCAT(department ORDER BY priority) AS choices FROM campusgate_student.preferences GROUP BY student) p ON p.student=s.id
 LEFT JOIN campusgate_student.family_details f ON f.student=s.id
 LEFT JOIN attempts t ON t.student=s.id LEFT JOIN decisions d ON d.student=s.id;
CREATE TABLE IF NOT EXISTS recovery (
 account INT PRIMARY KEY, digest CHAR(64) NOT NULL,
 FOREIGN KEY(account) REFERENCES accounts(id) ON DELETE CASCADE
);
