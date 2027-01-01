import assert from 'node:assert/strict'
import { test, after } from 'node:test'
import { once } from 'node:events'
import { type AddressInfo } from 'node:net'
import { app } from '../src/index'
import { query, pool } from '../src/db'
import { expire } from '../src/exams'
assert.equal(process.env.DB_USER, 'cgtest')
assert.equal(process.env.DB_PORT, '3318')
await import('../scripts/setup')
const http = app.listen(0, '127.0.0.1')
await once(http, 'listening')
after(async () => {
  http.close()
  await pool.end()
})
const base = 'http://127.0.0.1:' + (http.address() as AddressInfo).port + '/api/'
function client() {
  const jar = new Map<string, string>()
  return async (
    path: string,
    body?: object,
    expected = 200,
    ua = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/130',
  ) => {
    const r = await fetch(base + path, {
      method: body ? 'POST' : 'GET',
      headers: {
        cookie: [...jar.values()].join('; '),
        'content-type': 'application/json',
        'user-agent': ua,
        'x-computer': 'desktop',
      },
      body: body ? JSON.stringify(body) : undefined,
    })
    for (const value of r.headers.getSetCookie()) jar.set(value.split('=')[0], value.split(';')[0])
    const data = path === 'report' ? await r.text() : await r.json()
    assert.equal(r.status, expected, path + ' · ' + JSON.stringify(data).slice(0, 250))
    return data
  }
}
const student = client(),
  principal = client(),
  admin = client()
const form = {
  name: 'Maya Test',
  email: 'maya@example.com',
  mobile: '9000001000',
  fatherName: 'Example Parent',
  motherName: 'Example Mother',
  guardianName: 'Example Guardian',
  fatherOccupation: 'Technician',
  motherOccupation: 'Teacher',
  annualIncome: 250000,
  caste: 'Example community',
  city: 'Madurai',
  state: 'Tamil Nadu',
  dob: '2008-01-01',
  board: 'CBSE',
  school: 'Test School',
  passingYear: Number(
    new Intl.DateTimeFormat('en', { year: 'numeric', timeZone: 'Asia/Kolkata' }).format(new Date()),
  ),
  maths: 90,
  physics: 90,
  chemistry: 91,
  preferences: ['IT', 'CSE', 'EEE', 'AIDS'],
}
let id: number
test('role checks, private reports, shared ranks and unranked nonparticipants', async () => {
  await student('dashboard', undefined, 401)
  await admin('login', { type: 'Staff', email: 'admin@nec.example', password: 'Admin@2027' })
  await principal('login', { type: 'Staff', email: 'principal@nec.example', password: 'Principal@2027' })
  const d = await principal('dashboard')
  assert.deepEqual(
    d.students.map((s: any) => s.merit),
    [1, 2, 2, 4, 5, null, null],
  )
  assert.equal(d.questions.length, 0)
  assert.ok(!JSON.stringify(d).includes('password_hash'))
  await admin('decision', { id: 1042, department: 'IT' }, 403)
  await principal('verify', { id: 1083, status: 'Verified' }, 403)
  await principal('question', {}, 403)
  assert.match(await admin('report'), /CG-1042/)
})
test('enquiry, simulated mail, replacement, correction and verification', async () => {
  await student('enquiry', { ...form, maths: 101 }, 400)
  await student('enquiry', { ...form, passingYear: form.passingYear + 1 }, 400)
  await student('enquiry', { ...form, passingYear: form.passingYear - 4 }, 400)
  await student('enquiry', { ...form, preferences: ['IT', 'IT', 'IT', 'IT'] }, 400)
  await student('enquiry', { ...form, annualIncome: -1 }, 400)
  for (const key of [
    'fatherName',
    'motherName',
    'fatherOccupation',
    'motherOccupation',
    'annualIncome',
    'caste',
  ]) {
    await student('enquiry', { ...form, [key]: undefined }, 400)
  }
  const mail = await student('enquiry', { ...form, guardianName: undefined })
  assert.match(mail.loginNumber, /^\d{8}$/)
  id = Number(mail.reference.slice(3))
  await student('enquiry', form, 409)
  await client()('replacement', { email: form.email }, 403)
  const replacement = await student('replacement', { email: form.email })
  const login = { type: 'Student', email: form.email, password: replacement.loginNumber }
  await student('login', { ...login, password: mail.loginNumber }, 401)
  await student('login', login)
  await student('report', undefined, 403)
  await student('decision', { id, department: 'IT' }, 403)
  await student('verify', { id, status: 'Verified' }, 403)
  await student('register-device', {}, 403)
  const d = await student('dashboard')
  assert.equal(d.students.length, 1)
  assert.equal(d.students[0].cutoff, 180.5)
  assert.equal(d.students[0].guardianName, null)
  assert.equal(d.students[0].fatherName, form.fatherName)
  assert.equal(d.students[0].annualIncome, form.annualIncome)
  assert.equal(d.students[0].caste, form.caste)
  assert.deepEqual(d.schedule, [])
  await student('correction', {
    ...form,
    school: 'Updated school',
    guardianName: '',
    annualIncome: 0,
    caste: 'Updated community',
  })
  const updated = (await student('dashboard')).students[0]
  assert.equal(updated.guardianName, null)
  assert.equal(updated.annualIncome, 0)
  assert.equal(updated.caste, 'Updated community')
  assert.equal((await student('dashboard')).students[0].school, 'Updated school')
  await admin('verify', { id, status: 'Correction', reason: 'Please check Maths' })
  await student('correction', { ...form, maths: 95 })
  await admin('verify', { id, status: 'Verified' })
  await student('correction', form, 409)
  assert.equal((await student('dashboard')).students[0].cutoff, 185.5)
})
async function approve(user: ReturnType<typeof client>, sid: number) {
  await user('register-device', {})
  const device = (await admin('dashboard')).devices.find((v: any) => v.student === sid)
  await admin('device', { id: device.id, status: 'Approved' })
}
test('bank CRUD, draft, publication, schedule and device checks', async () => {
  const q = { bank: 'Test bank', prompt: '2 + 2?', choices: ['3', '4', '5', '6'], correct: 1 }
  const saved = await admin('question', q)
  await admin('question', { ...q, id: saved.id, prompt: '2 plus 2?' })
  const schedule = {
    bank: q.bank,
    title: 'Future exam',
    opens: new Date(Date.now() + 360000).toISOString(),
    closes: new Date(Date.now() + 1800000).toISOString(),
    minutes: 15,
    publish: false,
  }
  const draft = await admin('schedule', schedule)
  await admin('schedule', { ...schedule, id: draft.id, publish: true })
  await admin('schedule', { ...schedule, id: draft.id }, 409)
  await admin('remove-question', { id: saved.id })
  await student('register-device', {}, 403, 'Mozilla/5.0 (iPad; CPU OS 17_0) Mobile')
  await student('attempt', { action: 'start', exam: 2 }, 403)
  await approve(student, id)
  await student('attempt', { action: 'start', exam: draft.id }, 409)
  await student('attempt', { action: 'start', exam: 2 }, 403, 'Mozilla/5.0 (Linux; Android 12; Tablet)')
})
test('single attempt, hidden keys, saved review state, automatic evaluation and ranking', async () => {
  const paper = await student('attempt', { action: 'start', exam: 2 })
  assert.equal(paper.questions.length, 5)
  assert.ok(!JSON.stringify(paper).includes('correct'))
  await student('attempt', { action: 'start', exam: 2 }, 409)
  for (const [i, choice] of [1, 0, 2, 3, 0].entries()) {
    await student('attempt', { action: 'save', exam: 2, question: i + 1, choice, review: i === 1 })
  }
  const restored = await student('attempt', { action: 'resume', exam: 2 })
  assert.equal(restored.deadline, paper.deadline)
  assert.equal(restored.answers[2].review, true)
  await student('attempt', { action: 'submit', exam: 2 }, 403, 'Mozilla/5.0 (iPhone) Mobile')
  await student('attempt', { action: 'submit', exam: 2 })
  await student('attempt', { action: 'submit', exam: 2 }, 409)
  const s = (await student('dashboard')).students[0]
  assert.equal(s.marks, 100)
  assert.equal(s.merit, 2)
})
test('waiting list, confirmation, notification, duplicate guard and concurrent last seat', async () => {
  await principal('decision', { id, department: null })
  assert.equal((await student('dashboard')).students[0].seat, 'Waiting')
  await principal('decision', { id, department: 'IT' })
  await principal('decision', { id, department: 'EEE' }, 409)
  const d = await student('dashboard')
  assert.equal(d.students[0].department, 'IT')
  assert.match(d.notices[0].message, /IT/)
  await principal('decision', { id: 1042, department: 'IT' }, 409)
  const results = await Promise.allSettled(
    [1042, 1058].map((id) => principal('decision', { id, department: 'IT', note: 'Reviewed tie' })),
  )
  assert.equal(results.filter((r) => r.status === 'fulfilled').length, 1)
  const blocked = results.find((r) => r.status === 'rejected')
  assert.match(String(blocked?.reason), /department is full/)
  assert.equal((await principal('dashboard')).seats.find((x: any) => x.code === 'IT').remaining, 0)
})
test('server expires a disconnected attempt without client submission', async () => {
  const user = client()
  await user('login', { type: 'Student', email: 'malini@example.com', password: '76543210' })
  await approve(user, 1082)
  await user('attempt', { action: 'start', exam: 2 })
  await user('attempt', { action: 'save', exam: 2, question: 3, choice: 2, review: false })
  await query('UPDATE attempts SET deadline=NOW()-INTERVAL 1 SECOND WHERE student=1082')
  await user('attempt', { action: 'save', exam: 2, question: 1, choice: 1, review: false }, 409)
  await expire()
  const s = (await user('dashboard')).students[0]
  assert.equal(s.marks, 20)
  assert.ok(s.merit)
  await admin('close', { id: 2 })
  await student('logout', {})
  await student('dashboard', undefined, 401)
})
