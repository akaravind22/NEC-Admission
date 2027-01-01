import { Router, type Response } from 'express'
import { z } from 'zod'
import { randomInt } from 'node:crypto'
import bcrypt from 'bcryptjs'
import { rateLimit } from 'express-rate-limit'
import { insert, one, query, tx, log, notify, lock, type Conn } from './db'
import { admin, student, permit, check, line, positive, cookie, digest, token } from './common'
export const admissions = Router()
const limit = rateLimit({
  windowMs: 600000,
  limit: 25,
  skipSuccessfulRequests: true,
  message: { error: 'Too many requests. Try again in ten minutes.' },
})
const email = z.string().trim().email().max(180).toLowerCase()
const mark = z.number().int().min(0).max(100)
const familyColumns = {
  fatherName: 'father_name',
  motherName: 'mother_name',
  guardianName: 'guardian_name',
  fatherOccupation: 'father_occupation',
  motherOccupation: 'mother_occupation',
  annualIncome: 'annual_income',
  caste: 'caste',
} as const

const form = z.object({
  fatherName: line(),
  motherName: line(),
  guardianName: z
    .string()
    .trim()
    .max(100)
    .nullish()
    .transform((value) => value || null),
  fatherOccupation: line(),
  motherOccupation: line(),
  annualIncome: z.number().int().min(0).max(999999999),
  caste: line(),
  email,
  name: line().min(2),
  dob: z
    .string()
    .date()
    .refine((d) => Date.parse(d) < Date.now() && d > '1900-01-01', 'Enter a valid birth date'),
  mobile: z.string().regex(/^\d{10}$/, 'Enter 10 mobile digits'),
  city: line(),
  state: line(),
  school: line(150),
  board: z.enum(['State Board', 'CBSE', 'ICSE', 'JKBOSE']),
  passingYear: z
    .number()
    .int()
    .refine((year) => {
      const currentYear = Number(
        new Intl.DateTimeFormat('en', { year: 'numeric', timeZone: 'Asia/Kolkata' }).format(new Date()),
      )
      return year >= currentYear - 3 && year <= currentYear
    }, 'Choose the current year or one of the previous three years'),
  maths: mark,
  physics: mark,
  chemistry: mark,
  preferences: z
    .array(z.enum(['CSE', 'IT', 'ECE', 'EEE', 'CIVIL', 'AIDS', 'MECH']))
    .length(4)
    .refine((v) => new Set(v).size === 4, 'Choose four different departments'),
})
const newNumber = () => String(randomInt(10000000, 100000000))
async function save(c: Conn, f: z.infer<typeof form>, account: number, id?: number) {
  const values = [
    f.dob,
    f.mobile,
    f.city,
    f.state,
    f.school,
    f.board,
    f.passingYear,
    f.maths,
    f.physics,
    f.chemistry,
  ]
  const fields =
    'dob=?,mobile=?,city=?,state=?,school=?,board=?,passing_year=?,maths=?,physics=?,chemistry=?'
  const updating = id !== undefined
  if (id) {
    const row = await one('SELECT verification FROM applications WHERE student=? FOR UPDATE', [id], c)
    check(
      row?.verification === 'Pending' || row?.verification === 'Correction',
      'Applications can be edited before verification or when corrections are requested.',
      409,
    )
    await query('UPDATE accounts SET display_name=? WHERE id=?', [f.name, account], c)
    await query('UPDATE campusgate_student.students SET ' + fields + ' WHERE id=?', [...values, id], c)
    await query("UPDATE applications SET verification='Pending',reason=NULL WHERE student=?", [id], c)
    await query('DELETE FROM campusgate_student.preferences WHERE student=?', [id], c)
  } else {
    id = await insert(
      'INSERT INTO campusgate_student.students SET ' + fields + ',account=?',
      [...values, account],
      c,
    )
    await query('INSERT INTO applications(student) VALUES(?)', [id], c)
  }
  const family = Object.keys(familyColumns) as (keyof typeof familyColumns)[]
  const assignments = family.map((key) => familyColumns[key] + '=?').join(',')
  const familyValues = family.map((key) => f[key])
  await query(
    'INSERT INTO campusgate_student.family_details SET student=?,' +
      assignments +
      ' ON DUPLICATE KEY UPDATE ' +
      assignments,
    [id, ...familyValues, ...familyValues],
    c,
  )
  for (const [index, dept] of f.preferences.entries())
    await query(
      'INSERT INTO campusgate_student.preferences(student,priority,department) VALUES(?,?,?)',
      [id, index + 1, dept],
      c,
    )
  await log(
    c,
    account,
    id,
    updating ? 'Application updated for verification' : 'Enquiry submitted for verification',
  )
  return id
}
function mail(res: Response, to: string, id: number, number: string) {
  res.json({
    to,
    reference: 'CG-' + id,
    loginNumber: process.env.DEMO_MAIL === 'true' ? number : undefined,
  })
}
admissions.post(
  '/enquiry',
  rateLimit({ windowMs: 600000, limit: 30, message: { error: 'Please wait before submitting again.' } }),
  async (req, res) => {
    check(process.env.DEMO_MAIL === 'true', 'Simulated email is disabled. Contact admissions.', 503)
    const f = form.parse(req.body),
      number = newNumber(),
      hash = await bcrypt.hash(number, 11),
      recovery = token()
    const id = await tx(async (c) => {
      const account = await insert(
        "INSERT INTO accounts(email,password_hash,display_name,actor) VALUES(?,?,?,'Student')",
        [f.email, hash, f.name],
        c,
      )
      const id = await save(c, f, account)
      await query('INSERT INTO recovery VALUES(?,?)', [account, digest(recovery)], c)
      return id
    })
    res.cookie('receipt_' + id, recovery, { ...cookie, maxAge: 90 * 86400000 })
    mail(res, f.email, id, number)
  },
)
admissions.post('/replacement', limit, async (req, res) => {
  const to = email.parse(req.body.email)
  const r = await one(
    'SELECT s.id,s.account,r.digest,a.password_hash FROM accounts a JOIN campusgate_student.students s ON s.account=a.id JOIN recovery r ON r.account=a.id WHERE a.email=?',
    [to],
  )
  check(
    process.env.DEMO_MAIL === 'true' && r && r.digest === digest(req.cookies['receipt_' + r.id] || ''),
    'Use the browser where you applied, or contact admissions.',
    403,
  )
  let number = newNumber()
  while (await bcrypt.compare(number, r.password_hash)) number = newNumber()
  const hash = await bcrypt.hash(number, 11)
  await tx(async (c) => {
    await query('UPDATE accounts SET password_hash=? WHERE id=?', [hash, r.account], c)
    await query('DELETE FROM sessions WHERE account=?', [r.account], c)
    await log(c, r.account, r.id, 'Replacement login number issued')
  })
  mail(res, to, r.id, number)
})
admissions.post('/login', limit, async (req, res) => {
  const f = z.object({ email, password: line(72), type: z.enum(['Student', 'Staff']) }).parse(req.body)
  const row = await one('SELECT * FROM accounts WHERE email=?', [f.email])
  const valid = await bcrypt.compare(
    f.password,
    row?.password_hash || '$2b$10$Qm.yMx5Z0rhp29g9J2nnd.9Wqm3.W7ePwnpLKpt56.6FtY.PJ7QQy',
  )
  check(
    row && valid && (row.actor === 'Student') === (f.type === 'Student'),
    'Check the email, sign-in type and login details.',
    401,
  )
  const session = token()
  await query(
    'INSERT INTO sessions SELECT ?,id,NOW()+INTERVAL 8 HOUR FROM accounts WHERE id=? AND password_hash=?',
    [digest(session), row.id, row.password_hash],
  )
  res.cookie('session', session, { ...cookie, maxAge: 8 * 3600000 }).json({ role: row.actor })
})
admissions.post('/logout', async (req, res) => {
  await query('DELETE FROM sessions WHERE digest=?', [digest(req.cookies.session || '')])
  res.clearCookie('session', cookie).json({ ok: true })
})
admissions.post(
  '/correction',
  student(async (req, res, u) => {
    const f = form.parse(req.body)
    check(f.email === u.email, 'Registered email cannot be changed.')
    await tx((c) => save(c, f, u.id, u.student))
  }),
)
admissions.post(
  '/verify',
  admin(async (req, res, u) => {
    const { id, status, reason } = z
      .object({
        id: positive,
        status: z.enum(['Verified', 'Correction']),
        reason: z.string().trim().max(500).default(''),
      })
      .parse(req.body)
    check(status === 'Verified' || reason, 'Describe the correction needed.')
    await tx(async (c) => {
      await lock(c)
      const a = await one('SELECT * FROM applications WHERE student=? FOR UPDATE', [id], c)
      check(a?.verification === 'Pending', 'This application is not awaiting verification.', 409)
      await query(
        'UPDATE applications SET verification=?,reason=? WHERE student=?',
        [status, reason || null, id],
        c,
      )
      const msg =
        status === 'Verified'
          ? 'Application verified. Check your entrance exam schedule.'
          : 'Correction requested. ' + reason
      await log(c, u.id, id, msg)
      await notify(c, id, msg)
    })
  }),
)
admissions.post(
  '/decision',
  permit(['Principal'], async (req, res, u) => {
    const { id, department, note } = z
      .object({
        id: positive,
        department: z.string().max(6).nullable(),
        note: z.string().trim().max(500).default(''),
      })
      .parse(req.body)
    await tx(async (c) => {
      await lock(c)
      const a = await one('SELECT * FROM applications WHERE student=? FOR UPDATE', [id], c)
      const row = await one('SELECT * FROM roster WHERE id=?', [id], c)
      check(
        a?.verification === 'Verified' && row.merit,
        'Only verified, ranked students are eligible.',
        409,
      )
      check(!row.department, 'A seat is already confirmed.', 409)
      if (department !== null) {
        check(row.preferences.split(',').includes(department), 'Select a listed preference.')
        await one('SELECT code FROM departments WHERE code=? FOR UPDATE', [department], c)
        const seat = await one('SELECT remaining FROM availability WHERE code=?', [department], c)
        check(seat.remaining > 0, 'This department is full.', 409)
        if (seat.remaining === 1) {
          const tied = await one(
            'SELECT id FROM roster WHERE id<>? AND merit=? AND department IS NULL AND FIND_IN_SET(?,preferences)>0',
            [id, row.merit, department],
            c,
          )
          check(
            !tied || note,
            'Another student shares this rank and preference. Record the tie decision or keep waiting.',
            409,
          )
        }
      } else check(row.seat !== 'Waiting', 'This student is already waiting.', 409)
      await query(
        'INSERT INTO decisions(student,department,principal,note) VALUES(?,?,?,?) ON DUPLICATE KEY UPDATE department=?,principal=?,note=?,decided=NOW()',
        [id, department, u.id, note, department, u.id, note],
        c,
      )
      const msg = department ? 'Seat confirmed in ' + department + '.' : 'Added to the waiting list.'
      await log(c, u.id, id, msg + ' ' + note)
      await notify(c, id, msg)
    })
  }),
)
