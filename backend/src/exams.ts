import { Router } from 'express'
import { z } from 'zod'
import { tx, query, one, log, notify, lock, sql, insert, type Conn } from './db'
import { line, positive, admin, student, check, computer, digest, cookie, token } from './common'
export const exams = Router()
const rank = sql('03-rank')
const choice = z.number().int().min(0).max(3)
const item = z.object({
  bank: line(),
  prompt: line(1000),
  choices: z
    .array(line(250))
    .length(4)
    .refine((a) => new Set(a).size === 4, 'Options must be different'),
  correct: choice,
})
type Item = z.infer<typeof item> & { id: number }
exams.post(
  '/question',
  admin(async (req, res, u) => {
    const f = item.parse(req.body)
    const values = [f.bank, f.prompt, JSON.stringify(f.choices), f.correct]
    return tx(async (c) => {
      const id = req.body.id
        ? positive.parse(req.body.id)
        : await insert('INSERT INTO questions(bank,prompt,choices,correct) VALUES(?,?,?,?)', values, c)
      if (req.body.id)
        await query(
          'UPDATE questions SET bank=?,prompt=?,choices=?,correct=? WHERE id=?',
          [...values, id],
          c,
        )
      await log(c, u.id, null, 'Saved question ' + id + ' in ' + f.bank)
      return { id }
    })
  }),
)
exams.post(
  '/remove-question',
  admin(async (req, res, u) => {
    const id = positive.parse(req.body.id)
    await tx(async (c) => {
      await query('DELETE FROM questions WHERE id=?', [id], c)
      await log(c, u.id, null, 'Removed question ' + id + ' from bank')
    })
  }),
)
exams.post(
  '/schedule',
  admin(async (req, res, u) => {
    const f = z
      .object({
        id: positive.optional(),
        title: line(120),
        bank: line(),
        opens: z.string().datetime(),
        closes: z.string().datetime(),
        minutes: positive.max(360),
        publish: z.boolean(),
      })
      .parse(req.body)
    const start = new Date(f.opens),
      end = new Date(f.closes)
    check(
      end > start && end.getTime() > Date.now(),
      'Choose a closing time after opening and in the future.',
    )
    return tx(async (c) => {
      await lock(c)
      if (f.id) {
        const old = await one('SELECT * FROM exams WHERE id=? FOR UPDATE', [f.id], c)
        check(old && !old.published, 'Published papers are locked. Create a new schedule.', 409)
      }
      const paper = await query(
        'SELECT id,prompt,choices,correct FROM questions WHERE bank=? ORDER BY id',
        [f.bank],
        c,
      )
      check(paper.length, 'Add questions to this bank first.')
      const fields = 'title=?,bank=?,opens=?,closes=?,minutes=?,published=?,paper=?'
      const vals = [
        f.title,
        f.bank,
        start,
        end,
        f.minutes,
        f.publish,
        f.publish ? JSON.stringify(paper) : null,
      ]
      let id = f.id
      if (id) await query('UPDATE exams SET ' + fields + ' WHERE id=?', [...vals, id], c)
      else id = await insert('INSERT INTO exams SET ' + fields, vals, c)
      const msg = (f.publish ? 'Published exam · ' : 'Saved draft · ') + f.title
      await log(c, u.id, null, msg)
      if (f.publish)
        await query(
          "INSERT INTO notifications(student,message) SELECT student,? FROM applications WHERE verification='Verified' AND student NOT IN (SELECT student FROM attempts)",
          [msg + '. Check your exam schedule.'],
          c,
        )
      return { id }
    })
  }),
)
exams.post(
  '/close',
  admin(async (req, res, u) => {
    const id = positive.parse(req.body.id)
    await tx(async (c) => {
      await lock(c)
      const exam = await one(
        'SELECT * FROM exams WHERE id=? AND published AND opens<NOW() AND closes>NOW() FOR UPDATE',
        [id],
        c,
      )
      check(exam, 'Only an open examination can be closed.', 409)
      await query('UPDATE exams SET closes=NOW() WHERE id=?', [id], c)
      await query(
        'UPDATE attempts SET deadline=LEAST(deadline,NOW()) WHERE exam=? AND submitted IS NULL',
        [id],
        c,
      )
      await log(c, u.id, null, 'Closed ' + exam.title)
    })
    await expire()
  }),
)
exams.post(
  '/register-device',
  student(async (req, res, u) => {
    check(computer(req), 'Use a desktop or laptop browser.', 403)
    const key = req.cookies.computer || token()
    const label = (req.get('user-agent') || '').slice(0, 255)
    await tx(async (c) => {
      await lock(c)
      const row = await one('SELECT verification FROM applications WHERE student=?', [u.student], c)
      check(row.verification === 'Verified', 'Wait for application verification.', 403)
      await query(
        "INSERT INTO devices(student,digest,browser) VALUES(?,?,?) ON DUPLICATE KEY UPDATE status=IF(status='Revoked','Pending',status),requested=NOW()",
        [u.student, digest(key), label],
        c,
      )
      await log(c, u.id, u.student, 'Computer approval requested')
    })
    res.cookie('computer', key, { ...cookie, maxAge: 90 * 86400000 })
  }),
)
exams.post(
  '/device',
  admin(async (req, res, u) => {
    const { id, status } = z
      .object({ id: positive, status: z.enum(['Approved', 'Revoked']) })
      .parse(req.body)
    await tx(async (c) => {
      await lock(c)
      const row = await one('SELECT student FROM devices WHERE id=? FOR UPDATE', [id], c)
      check(row, 'Computer request not found.', 404)
      await query('UPDATE devices SET status=? WHERE id=?', [status, id], c)
      const msg = 'Exam computer access · ' + status
      await log(c, u.id, row.student, msg)
      await notify(c, row.student, msg)
    })
  }),
)
async function finish(c: Conn, id: number, actor: number | null) {
  const a = await one(
    'SELECT t.answers,e.paper FROM attempts t JOIN exams e ON t.exam=e.id WHERE t.student=? AND submitted IS NULL FOR UPDATE',
    [id],
    c,
  )
  if (!a) return
  const right = a.paper.filter((q: Item) => a.answers[q.id]?.choice === q.correct).length
  const marks = Math.round((10000 * right) / a.paper.length) / 100
  await query(
    'UPDATE attempts SET submitted=LEAST(NOW(),deadline),marks=? WHERE student=?',
    [marks, id],
    c,
  )
  await log(c, actor, id, actor ? 'Exam submitted' : 'Deadline reached. Exam automatically submitted.')
  await notify(c, id, 'Exam evaluated. Score · ' + marks + ' / 100')
}
export async function expire() {
  if (!(await one('SELECT student FROM attempts WHERE submitted IS NULL AND deadline<=NOW() LIMIT 1')))
    return
  await tx(async (c) => {
    await lock(c)
    const due = await query(
      'SELECT student FROM attempts WHERE submitted IS NULL AND deadline<=NOW() FOR UPDATE',
      [],
      c,
    )
    for (const a of due) await finish(c, a.student, null)
    if (due.length) await query(rank, [], c)
  })
}
exams.post(
  '/attempt',
  student(async (req, res, u) => {
    check(computer(req), 'Exam access requires an approved laptop or desktop.', 403)
    const { action, exam } = z
      .object({ action: z.enum(['start', 'resume', 'save', 'submit']), exam: positive })
      .parse(req.body)
    const id = u.student
    return tx(async (c) => {
      if (action !== 'save') await lock(c)
      const auth = await one(
        `SELECT d.id FROM devices d JOIN applications a ON d.student=a.student
 WHERE a.verification='Verified' AND d.student=? AND d.digest=? AND d.status='Approved' FOR SHARE`,
        [id, digest(req.cookies.computer || '')],
        c,
      )
      check(auth, 'Verification and computer approval are required.', 403)
      const e = await one(
        'SELECT * FROM exams WHERE id=? AND published AND opens<=NOW() AND closes>NOW() FOR SHARE',
        [exam],
        c,
      )
      check(e, 'The exam is outside its scheduled window.', 409)
      if (action === 'start') {
        check(
          !(await one('SELECT student FROM attempts WHERE student=?', [id], c)),
          'An attempt already exists. Resume it or check results.',
          409,
        )
        await query(
          'INSERT INTO attempts(student,exam,device,answers,deadline) VALUES(?,?,?,JSON_OBJECT(),LEAST(?,TIMESTAMPADD(MINUTE,?,NOW())))',
          [id, exam, auth.id, e.closes, e.minutes],
          c,
        )
        await log(c, u.id, id, 'Started ' + e.title)
      }
      const a = await one(
        'SELECT *,NOW(3) AS serverTime FROM attempts WHERE student=? AND exam=? FOR UPDATE',
        [id, exam],
        c,
      )
      check(
        a && !a.submitted && a.deadline > a.serverTime,
        'Attempt unavailable or already submitted.',
        409,
      )
      check(a.device === auth.id, 'Resume on the original approved computer.', 403)
      if (action === 'submit') {
        await finish(c, id, u.id)
        await query(rank, [], c)
        return { submitted: true }
      }
      if (action === 'save') {
        const f = z
          .object({ question: positive, choice: choice.nullable(), review: z.boolean() })
          .parse(req.body)
        check(
          e.paper.some((q: Item) => q.id === f.question),
          'Invalid question.',
        )
        a.answers[f.question] = { choice: f.choice, review: f.review }
        await query('UPDATE attempts SET answers=? WHERE student=?', [JSON.stringify(a.answers), id], c)
        return { saved: true }
      }
      return {
        exam,
        title: e.title,
        deadline: a.deadline,
        serverTime: a.serverTime,
        answers: a.answers,
        questions: e.paper.map(({ id, prompt, choices }: Item) => ({ id, prompt, choices })),
      }
    })
  }),
)
