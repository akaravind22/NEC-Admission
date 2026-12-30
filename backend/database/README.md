# Database guide

One MySQL 8 server holds two schemas. Every application write uses InnoDB. Run the SQL files on the same connection in numeric order. Use UTC in that session. The API sets each pooled session to UTC and displays dates in India Standard Time.

## Entity relationship diagram

```mermaid
erDiagram
  accounts ||--o| students : "student login"
  accounts ||--o{ sessions : authenticates
  accounts ||--o| recovery : replaces
  students ||--|| applications : "same student ID"
  students ||--|{ preferences : orders
  departments ||--o{ preferences : selected
  applications ||--o{ devices : registers
  applications ||--o| attempts : sits
  exams ||--o{ attempts : evaluates
  devices o|--o{ attempts : authorizes
  attempts ||--o| decisions : receives
  preferences o|--o| decisions : "selected seat"
  accounts ||--o{ decisions : confirms
  applications ||--o{ notifications : receives
  applications o|--o{ activity : concerns
  accounts o|--o{ activity : performs
  accounts {
    int id PK
    varchar email UK
    char password_hash
    enum actor
  }
  students {
    int id PK
    int account FK,UK
    decimal cutoff
  }
  preferences {
    int student PK,FK
    tinyint priority PK
    varchar department FK
  }
  applications {
    int student PK,FK
    enum verification
    varchar reason
  }
  questions {
    int id PK
    varchar bank
    json choices
    tinyint correct
  }
  exams {
    int id PK
    varchar bank
    json paper
    datetime opens
    datetime closes
  }
  attempts {
    int student PK,FK
    int exam FK
    int device FK
    datetime deadline
    json answers
    decimal marks
    int merit
  }
  decisions {
    int student PK,FK
    varchar department FK
    int principal FK
    datetime decided
  }
  departments {
    varchar code PK
    int capacity
  }
  workflow_lock {
    int id PK
  }
```

## Schema ownership

| Schema | Table | Purpose and constraints |
|---|---|---|
| campusgate_student | students | Contact, school and Class 12 data. A unique account maps to a numeric student ID displayed as CG- plus the ID. MySQL stores the generated cutoff with one decimal place. |
| campusgate_student | preferences | Four rows written together per student, priorities 1 through 4. Composite keys prevent repeat priorities or repeat departments. |
| campusgate_college | accounts, sessions, recovery | Unique emails across roles. bcrypt hashes for credentials. Only token digests persist in these tables. Seeded students have no browser recovery token. |
| campusgate_college | applications | One verification status per student, with a correction reason and timestamp. A returned enquiry can be resubmitted with the same registered email. |
| campusgate_college | questions, exams | Bank name groups questions. Publishing copies question IDs, prompts, four options and the key to an immutable JSON paper. This is an intentional snapshot with no live foreign key to editable questions. |
| campusgate_college | devices | Student-scoped browser registration with approval or revocation, request date and browser description. |
| campusgate_college | attempts | Student primary key allows one attempt across this cycle. Question IDs key the answer JSON. Each answer stores the option index and review flag. A nullable device supports preloaded historical results. |
| campusgate_college | departments, decisions | Capacity per department. A null department in a decision means waiting. A seat requires a matching student preference. No decision means pending. One decision per student. |
| campusgate_college | workflow_lock | A single row serializes rank-changing and allocation workflows. Per-answer saves lock the attempt instead. |
| campusgate_college | notifications, activity | Student-visible messages and staff history. Internal Principal notes stay in staff records. |

## Rules and queries

- `roster` joins the two schemas through student ID and orders preferences by priority. Student API responses filter by the authenticated student. The public reference differs from the randomly generated eight-digit credential.
- Cutoff equals Maths + (Physics + Chemistry) / 2. Each whole subject score must be between 0 and 100. Questions have equal weight. Scores are rounded to two decimals out of 100. Blanks and wrong answers earn zero.
- `03-rank.sql` updates submitted attempts using MySQL RANK() over marks descending, then cutoff descending. A tie produces 1, 2, 2, 4. Ranks can change until all submissions finish. The application recalculates on submission and expiry.
- The Principal decision transaction locks the workflow row and application, checks eligibility and existing decisions, locks the chosen department, checks remaining capacity, and records the decision, activity and notification together. A tie for the last available preference requires a recorded reason. A waiting student can later receive a seat. Confirmed seats are final in this application.
- `availability` derives remaining seats from capacity minus confirmed decisions. A waiting record consumes no seat. Use the application for decisions. Direct database edits bypass API permission checks and transaction rules.
- Indexes support unique email lookup, student history, device status, exam windows, unsubmitted deadline scans, department totals and rank lookup. See [01-schema.sql](01-schema.sql) for every column, check, index and cross-schema foreign key.

```sql
USE campusgate_college;
SELECT number, name, verification, marks, cutoff, merit, preferences, seat, department
FROM roster ORDER BY merit IS NULL, merit, id;
SELECT * FROM availability ORDER BY code;
SELECT id, student, message, created FROM activity ORDER BY id DESC LIMIT 20;
```

Back up and restore both schemas together. Protect the MySQL data directory, environment file, recovery cookies, reports and backups. The example data is fictional.