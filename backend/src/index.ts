import express from 'express'
import helmet from 'helmet'
import cookieParser from 'cookie-parser'
import { resolve } from 'node:path'
import { ZodError } from 'zod'
import { query, one } from './db'
import { admissions } from './admissions'
import { exams, expire } from './exams'
import { computer, digest, permit, staff } from './common'
export const app = express()
app.disable('x-powered-by')
app.use(helmet(), cookieParser(), express.json({ limit: '40kb' }))
app.use('/api', (req, res, next) => {
  res.set('Cache-Control', 'no-store')
  if (
    req.method !== 'GET' &&
    (!req.is('application/json') || req.get('sec-fetch-site') === 'cross-site')
  ) {
    res.status(403).json({ error: 'Send JSON from this portal.' })
    return
  }
  next()
})
app.use('/api', admissions, exams)
app.get(
  '/api/dashboard',
  permit(['Student', 'Admin', 'Principal'], async (req, res, user) => {
    await expire()
    const mine = user.role === 'Student'
    const students = await query(
      'SELECT * FROM roster ' + (mine ? 'WHERE id=? ' : '') + 'ORDER BY merit IS NULL,merit,id',
      mine ? [user.student] : [],
    )
    for (const s of students) {
      s.preferences = s.preferences.split(',')
      if (mine) delete s.note
    }
    const schedule = await query(
      `SELECT id,title,bank,opens,closes,minutes,published,JSON_LENGTH(paper) AS total,
 CASE WHEN published=0 THEN 'Draft' WHEN opens>NOW() THEN 'Scheduled' WHEN closes<=NOW() THEN 'Closed' ELSE 'Open' END AS status
 FROM exams ` +
        (mine ? ' WHERE published AND (id=? OR (? IS NULL AND closes>NOW())) ' : '') +
        'ORDER BY opens DESC',
      mine ? [students[0].exam, students[0].exam] : [],
    )
    if (mine) {
      const device = await one('SELECT status FROM devices WHERE student=? AND digest=?', [
        user.student,
        digest(req.cookies.computer || ''),
      ])
      const notices = await query(
        'SELECT id,message,created FROM notifications WHERE student=? ORDER BY id DESC',
        [user.student],
      )
      return {
        user,
        students,
        schedule: students[0].verification === 'Verified' ? schedule : [],
        notices,
        computer: computer(req),
        device: device?.status || 'Unregistered',
      }
    }
    const seats = await query(
      "SELECT * FROM availability ORDER BY FIELD(code,'CSE','IT','ECE','EEE','CIVIL','AIDS','MECH')",
    )
    const activity = await query(
      "SELECT h.id,h.student,h.created,h.message,COALESCE(a.display_name,'System') AS actor FROM activity h LEFT JOIN accounts a ON h.account=a.id ORDER BY h.id DESC",
    )
    const devices = await query(
      'SELECT id,student,browser,status,requested FROM devices ORDER BY requested DESC',
    )
    const questions =
      user.role === 'Admin' ? await query('SELECT * FROM questions ORDER BY bank,id') : []
    return { user, students, schedule, seats, activity, devices, questions }
  }),
)
app.get(
  '/api/report',
  staff(async (req, res) => {
    const rows = await query(
      'SELECT merit,number,name,marks,cutoff,preferences,verification,seat,department,submitted FROM roster ORDER BY merit IS NULL,merit,id',
    )
    const safe = (v: unknown) => {
      const value = v instanceof Date ? v.toISOString() : String(v ?? '')
      return '"' + (/^[\s]*[=+@-]/.test(value) ? "'" : '') + value.replaceAll('"', '""') + '"'
    }
    const data = rows.map((r) =>
      [
        r.merit,
        r.number,
        r.name,
        r.marks,
        r.cutoff,
        ...r.preferences.split(','),
        r.verification,
        r.seat,
        r.department,
        r.submitted,
      ]
        .map(safe)
        .join(','),
    )
    res
      .attachment('admissions.csv')
      .type('text/csv')
      .send(
        [
          'Rank,Student ID,Name,Exam Marks,Cutoff,Preference 1,Preference 2,Preference 3,Preference 4,Verification,Seat Status,Department,Submitted UTC',
          ...data,
        ].join('\r\n'),
      )
  }),
)
app.use('/api', (_, res) => {
  res.status(404).json({ error: 'Unknown endpoint.' })
})
const frontend = resolve(import.meta.dirname, '../../frontend/dist')
app.use(express.static(frontend))
app.get('/{*path}', (_, res) => res.sendFile(resolve(frontend, 'index.html')))
const handle: express.ErrorRequestHandler = (err, req, res, next) => {
  if (err instanceof ZodError) {
    const issue = err.issues[0]
    res.status(400).json({ error: issue.path.join(' ') + ' · ' + issue.message })
    return
  }
  if (err.code === 'ER_DUP_ENTRY') {
    res.status(409).json({ error: 'This record already exists. Check your email or refresh the page.' })
    return
  }
  const code = err.status || 500
  if (code >= 500) console.error(err.code || err.name, err.sqlMessage || err.message)
  res
    .status(code)
    .json({
      error:
        code >= 500
          ? 'Service unavailable. Check the MySQL connection and try again.'
          : err.type === 'entity.parse.failed'
            ? 'Invalid JSON'
            : err.message,
    })
}
app.use(handle)
if (process.env.NODE_ENV !== 'test') {
  await one('SELECT 1 FROM workflow_lock')
  await expire()
  setInterval(() => expire().catch((e) => console.error(e.code)), 2000).unref()
  setInterval(
    () => query('DELETE FROM sessions WHERE expires<=NOW()').catch((e) => console.error(e.code)),
    3600000,
  ).unref()
  const port = Number(process.env.PORT || 4000)
  app.listen(port, '127.0.0.1', () => console.log('Admission portal · http://127.0.0.1:' + port))
}
