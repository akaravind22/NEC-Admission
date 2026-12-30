# National engineering College - Admission portal

One responsive website for B.E. / B.Tech. admissions. React, TypeScript and Vite provide the browser interface. Express on Node.js handles authentication, college operations and the exam clock. MySQL 8 stores data in two linked schemas. All accounts, seats, paper content and applications in the demonstration are fictional.

## IMS interface

The portal uses the supplied NEC IMS UI Kit as its visual reference. The canonical stylesheet and typed icon registry are in `frontend/src/ims/`, with the kit's campus photo and seal in `frontend/public/`. The kit identifies reference commit `bf9ff698782eafa8a447aa449c5dce150c6a59a0` and includes local changes from December 2026.

The portal adapts the kit's default theme to its student, admin, and principal screens. It uses its own sign-in and admission workflows, with native HTML dialogs styled to match the kit. The original CampusGate PDFs document the admission workflow.

## Project folders

| Folder | Contents | Development URL |
|---|---|---|
| [frontend](frontend) | React components in `src/`, static assets in `public/`, Vite configuration and production output in `dist/` | http://127.0.0.1:5173 |
| [backend](backend) | Express API in `src/`, MySQL scripts in `database/`, setup tools, automated tests and server-only `.env` | http://127.0.0.1:4000/api/dashboard (sign-in required) |

Each folder has its own package.json and tsconfig.json. npm workspaces share the root package-lock.json and installed dependencies. Run `npm.cmd ci` once at the project root on a fresh installation. The root `.local/` directory holds private MySQL data and stays outside both apps.

## Run this workspace in Windows PowerShell

This workspace already has dependencies, an ignored `backend/.env`, and initialized MySQL data under `.local`. If [the running site](http://127.0.0.1:5173) loads, use it directly. Avoid starting duplicate processes. After restarting Windows, use these steps.

1. Open the folder in VS Code. On this machine the first `code` command points to Cursor. This launches VS Code directly.

```powershell
Set-Location -LiteralPath 'D:\project\Admission Portal'
& "$env:LOCALAPPDATA\Programs\Microsoft VS Code\Code.exe" .
```

2. In VS Code choose **Terminal → New Terminal** and select PowerShell. Start the dedicated MySQL instance. Leave this terminal open.

```powershell
Set-Location -LiteralPath 'D:\project\Admission Portal'
npm.cmd run db:local
```

3. When MySQL logs `ready for connections` on port 3317, open a second PowerShell terminal with the plus button.

```powershell
Set-Location -LiteralPath 'D:\project\Admission Portal'
npm.cmd run db:setup
npm.cmd run dev
```

4. Open **http://127.0.0.1:5173**. The Vite server proxies `/api` to Express at `127.0.0.1:4000`. Keep both terminals running. Use Ctrl+C in the web terminal first, then the database terminal when finished.

### Start the backend and frontend in separate terminals

Keep MySQL running from step 2. In place of the combined `npm.cmd run dev` command in step 3, run these in two separate terminals. Run the database setup once before the first start on a new machine.

**Terminal 2 - Express API**

```powershell
Set-Location -LiteralPath 'D:\project\Admission Portal\backend'
npm.cmd run dev
```

**Terminal 3 - React frontend**

```powershell
Set-Location -LiteralPath 'D:\project\Admission Portal\frontend'
npm.cmd run dev
```

Open http://127.0.0.1:5173. Leave all three terminals open. Use the same browser address for the entire session so the browser keeps the login and computer approval cookies.

### Fresh installation

Use Node.js 22.12+ with npm and MySQL Community Server 8.0.16+ (tested with Node 22.23.3 and MySQL 8.0.46 on Windows). Workbench is a client. The server executable must also be installed. Use a clean project copy without `backend/.env`, `.local`, `node_modules`, `dist` and `tmp`. Before step 2 run the following in the first VS Code terminal.

```powershell
Set-Location -LiteralPath 'D:\project\Admission Portal'
node --version
npm.cmd --version
$env:MYSQLD = 'C:\Program Files\MySQL\MySQL Server 8.0\bin\mysqld.exe'
& $env:MYSQLD --version
npm.cmd ci
```

The bundled `db:local` script uses the installed MySQL executable. It creates the data directory, local-only credentials and `backend/.env` on first run. It binds to loopback on **3317**, separate from any Windows service on 3306. The first-run initialization sets a random root password and grants the application account access to the two schemas. Keep `.local` and `backend/.env` private and backed up together. The script refuses to overwrite an existing configuration. Use the alternate setup below for an existing server.

## MySQL Workbench

### Inspect this workspace

1. Launch **MySQL Workbench 8.0**. Click **+** beside MySQL Connections. Choose **Standard (TCP/IP)**.
2. Enter connection name **NEC Admissions**, hostname **127.0.0.1**, port **3317**, username **campusgate**. Leave Default Schema blank.
3. Copy the value of `DB_PASSWORD` from this project's local `backend/.env` to the Workbench password prompt. Choose **Test Connection**, then **OK**. Keep the database terminal open.
4. Open the connection. Refresh **Schemas**. Expand **campusgate_student** and **campusgate_college**. If either is missing, run `npm.cmd run db:setup` once.
5. Open a SQL tab and run the checks below with the lightning button.

```sql
SELECT VERSION(), @@port;
SELECT number, name, verification, marks, cutoff, merit, preferences, seat, department
FROM campusgate_college.roster ORDER BY merit IS NULL, merit, id;
SELECT * FROM campusgate_college.availability;
SELECT COUNT(*) AS enquiries FROM campusgate_student.students;
```

Use **Database → Reverse Engineer** and select both schemas to see the linked tables in Workbench. The [database guide and ER diagram](backend/database/README.md) explain the constraints and transactions.

### Alternative for an existing MySQL server

Use a fresh project copy and an empty pair of schemas. Skip `db:local`. Connect in Workbench as a database administrator. Choose your own local password in place of the example below. Use a dedicated server or confirm no unrelated schemas have these names.

```sql
CREATE DATABASE campusgate_student CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
CREATE DATABASE campusgate_college CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
CREATE USER 'campusgate'@'127.0.0.1' IDENTIFIED BY 'replace_with_your_mysql_password';
GRANT ALL ON `campusgate\_student`.* TO 'campusgate'@'127.0.0.1';
GRANT ALL ON `campusgate\_college`.* TO 'campusgate'@'127.0.0.1';
```

```powershell
Set-Location -LiteralPath 'D:\project\Admission Portal'
npm.cmd ci
Copy-Item -LiteralPath 'backend\.env.example' -Destination 'backend\.env'
notepad.exe backend\.env
```

Set `DB_HOST=127.0.0.1`, the correct `DB_PORT` (usually 3306), `DB_USER=campusgate` and the same `DB_PASSWORD`. Save and close the editor. Then run `npm.cmd run db:setup` and `npm.cmd run dev`. For manual initialization instead, use **File → Open SQL Script** in Workbench and execute the following complete scripts in order against the new server.

1. [01-schema.sql](backend/database/01-schema.sql) creates schemas, tables and views.
2. [02-sample.sql](backend/database/02-sample.sql) inserts fictional records. Only use this file once on an empty installation.
3. [03-rank.sql](backend/database/03-rank.sql) stores the initial merit positions. Select `campusgate_college` as the default schema when running this file separately.

The automated setup loads examples only if the accounts table is empty. Re-running it preserves enquiries and decisions. Make schema changes during downtime.

## Demonstration accounts

Select **Student** for student emails or **Staff** for both staff roles. The server determines the dashboard. All credentials are for local demonstration only.

| Role / status | Registered email | Number or password |
|---|---|---|
| Student, verified and ready to request computer approval | malini@example.com | `76543210` |
| Student, rank 2 | arun@example.com | `48271536` |
| Student, awaiting review | kavin@example.com | `94325671` |
| Admin | admin@nec.example | `Admin@2027` |
| Principal | principal@nec.example | `Principal@2027` |

## Try an admission

1. Choose **Student enquiry form** before login. Supply a new fictional email, personal and school details, marks out of 100 and four different preferences. Review the cutoff and submit. Save both the public CG ID and the eight-digit login number shown in the simulated email. Choose **Use login details**, then **Sign in**.
2. Use separate browser profiles for simultaneous roles. In **Staff → Admin → Students**, search by CG ID and choose **Inspect**. For a correction, add a reason and choose **Request correction**. The student can use **My application → Correct application** and resubmit. Reopen the record as Admin and choose **Verify application**. Use the circular refresh button after switching roles.
3. Admin can add four-option questions under **Question banks**, edit or remove questions and publish a schedule under **Examinations**. Dates are in IST. The seeded Round 2 stays open for seven days from first setup. If it has closed, publish a new exam using Set A with an opening time in the past and a closing time in the future. Publication freezes that paper.
4. On a laptop or desktop, use **Student → Entrance exam → Request computer approval**. An Admin should verify the applicant and machine before selecting **Computers → Approve computer**. Keep the student browser profile and cookies. Reload the schedule or wait for the approval status to update.
5. Start the exam. Answer questions, mark some for review, wait for the save confirmation, then reload and use **Resume exam**. The original deadline stays in force. Submit once, or let the server submit at expiry. The Admin can monitor attempts and close a live exam early.
6. Open **Rank list** in either staff dashboard. Inspect shared ranks, first-choice filters and CSV download. Finalize decisions after the exam window if a stable ranking is required. The Admin has no allocation endpoint access.
7. In **Principal → Seat allocation**, inspect a ranked student and select an available preference. Record a reason for contested last seats. Confirm, or use **Keep waiting**. Waiting students can later be selected under **Waiting list**. The student sees decisions in **Results** and **Notifications**.
8. A replacement number is available through **Request a new login number** in the original application browser for 90 days. The original credential and active sessions are invalidated. Preloaded accounts have no application-browser receipt.

## Build and test

Run the test commands sequentially. They create and shut down a separate MySQL instance on port 3318 and remove the generated test data. They require `mysqld.exe` on PATH or `$env:MYSQLD` in that terminal. The browser test requires Google Chrome installed.

```powershell
npm.cmd test
npm.cmd run test:browser
```

The integration suite checks role denial, private reports, corrections, unique preferences, ranking, schedule and device checks, saved answers, expiry, duplicate attempts and simultaneous allocation of the last seat. The Chrome test builds the production bundle, uses separate role profiles and exercises a complete admission plus the phone restriction.

To serve the production bundle locally from Express, stop the development server, leave MySQL running and run these commands. Open **http://127.0.0.1:4000**.

```powershell
npm.cmd run build
npm.cmd start
```

## Operating assumptions

- The reference intake is 2027–28. One installation represents one admission cycle. Each student can take one exam across its available sittings. A fresh cycle needs separate data or a cycle migration. Submitted attempts rank immediately. Confirmed seats are final.
- The portal is web only. Phone and tablet browsers can access the portal and schedule. Exam access requires an Admin-approved, student-specific browser cookie plus desktop browser signals checked on the server. These checks cannot prove physical hardware identity. Use managed computers and device attestation for high-stakes deployment.
- The simulated email is shown only to the submitting browser. No SMTP messages leave the machine. Setting `DEMO_MAIL=false` disables simulated delivery and new enrolment until a real delivery integration is provided.
- Use fictional data locally. Before public deployment replace demonstration users, provision least-privilege runtime credentials, use HTTPS with secure cookies, configure trusted recovery and real mail, review student-data retention, and validate the college’s admission rules. The local setup account has schema management permissions.
- The named prompt file and design folder were absent in the provided directory. The written requirements and both available CampusGate PDFs informed this implementation. The original campus illustration is extracted from the workflow PDF. The database identifiers retain their requested names.