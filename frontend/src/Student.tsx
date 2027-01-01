import { useConfirmation } from './ims/Confirmation'
import { useEffect, useRef, useState } from 'react'
import { Clock3, Circle, CheckCircle2, Flag, MonitorCheck, ArrowRight } from 'lucide-react'
import { api, stamp, Events, Badge, familyFacts, type Props, type Question, type Student } from './shared'
import { Enquiry } from './Public'
import './student-application.css'
type Answer = { choice: number | null; review: boolean }
type Attempt = {
  exam: number
  questions: Question[]
  answers: Record<number, Answer>
  deadline: string
  serverTime: string
  title: string
}
type ApplicationFact = [label: string, value: string | number | null | undefined]

function ApplicationFacts({ title, facts }: { title: string; facts: ApplicationFact[] }) {
  return (
    <section className="student-application-section">
      <h3>{title}</h3>
      <dl>
        {facts.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value == null || value === '' ? '-' : value}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

function ApplicationRecord({ student: s, onEdit }: { student: Student; onEdit?: () => void }) {
  return (
    <div className="student-application">
      <section className="student-application-summary">
        <div>
          <p>Application {s.number}</p>
          <h2>{s.name}</h2>
          <p>Submitted {stamp(s.created)}</p>
        </div>
        <div className="student-application-actions">
          <Badge value={s.verification} />
          {onEdit && (
            <button className="primary" type="button" onClick={onEdit}>
              {s.verification === 'Correction' ? 'Correct application' : 'Edit application'}
            </button>
          )}
        </div>
      </section>

      {s.reason && <p className="alert">{s.reason}</p>}
      {s.note && <p className="student-application-note">{s.note}</p>}

      <div className="student-application-grid">
        <ApplicationFacts title="Personal information" facts={[
          ['Registered email', s.email], ['Mobile', s.mobile], ['Date of birth', s.dob],
          ['City', s.city], ['State', s.state],
        ]} />
        <ApplicationFacts title="Family details" facts={familyFacts(s)} />
        <ApplicationFacts title="Academic record" facts={[
          ['School', s.school], ['Board', s.board], ['Passing year', s.passingYear],
          ['Class 12 cutoff', s.cutoff + ' / 200'],
          ['Mathematics', s.maths], ['Physics', s.physics], ['Chemistry', s.chemistry],
        ]} />
        <section className="student-application-section">
          <h3>Department preferences</h3>
          {s.preferences?.length ? (
            <ol aria-label="Departments in preference order">
              {s.preferences.map((department, index) => <li key={index}>{department}</li>)}
            </ol>
          ) : <p>No preferences submitted.</p>}
        </section>
        <ApplicationFacts title="Application status" facts={[
          ['Verification', s.verification], ['Last review', stamp(s.updated)],
          ['Entrance exam marks', s.marks == null ? 'Awaiting results' : s.marks + ' / 100'],
          ['Rank', s.merit ?? 'Awaiting rank'],
          ['Seat status', s.department || s.seat],
          ['Seat decision', s.decided ? stamp(s.decided) : 'Awaiting decision'],
        ]} />
      </div>
    </div>
  )
}

export function StudentArea(props: Props & { openApplicationEditor?: boolean }) {
  const confirmAction = useConfirmation()
  const { data, page, run, refresh, busy, go } = props
  const s = data.students[0]
  const [edit, setEdit] = useState(Boolean(props.openApplicationEditor)),
    [attempt, open] = useState<Attempt>()
  const verified = s.verification === 'Verified'
  useEffect(() => {
    if (attempt || page !== 'Entrance exam') return
    const timer = setInterval(() => void refresh().catch(() => {}), 10000)
    return () => clearInterval(timer)
  }, [page, attempt])
  if (page === 'Entrance exam' && attempt)
    return (
      <Paper
        attempt={attempt}
        finish={() => {
          open(undefined)
          go('Results')
          run(refresh)
        }}
      />
    )
  if (page === 'My application') {
    const canEdit = s.verification === 'Pending' || s.verification === 'Correction'
    if (edit && canEdit)
      return (
        <Enquiry
          {...props}
          s={s}
          cancel={() => setEdit(false)}
          done={() => {
            setEdit(false)
            run(refresh)
          }}
        />
      )
    return <ApplicationRecord student={s} onEdit={canEdit ? () => setEdit(true) : undefined} />
  }
  if (page === 'Notifications')
    return (
      <section className="panel">
        <Events items={data.notices} />
      </section>
    )
  if (page === 'Results')
    return (
      <div className="stack">
        <div className="stats">
          {[
            ['Exam marks', s.marks == null ? '—' : s.marks + ' / 100'],
            ['Cutoff', s.cutoff + ' / 200'],
            ['Rank', s.merit || '—'],
            ['Seat status', s.department || s.seat],
          ].map(([k, v]) => (
            <div key={k}>
              <small>{k}</small>
              <h2>{v}</h2>
            </div>
          ))}
        </div>
        <div className="panel">
          <h2>
            {s.department
              ? 'Seat confirmed in ' + s.department
              : s.seat === 'Waiting'
                ? 'You are on the waiting list'
                : s.merit
                  ? 'Awaiting a seat decision'
                  : 'No submitted exam yet'}
          </h2>
          {s.decided && <p>{stamp(s.decided)}</p>}
          {s.merit && (
            <p>
              Ranks update as submissions are evaluated. Equal exam marks and cutoff scores share a rank.
            </p>
          )}
          <h3>Department preferences</h3>
          <div className="row wrap">
            {s.preferences.map((v, i) => (
              <Badge key={v} value={i + 1 + ' · ' + v} />
            ))}
          </div>
        </div>
      </div>
    )
  if (page === 'Entrance exam')
    return (
      <div className="stack">
        {s.submitted ? (
          <div className="panel">
            <h2>Exam submitted</h2>
            <p>{stamp(s.submitted)}</p>
            <button className="primary" onClick={() => go('Results')}>
              View results
            </button>
          </div>
        ) : !verified ? (
          <div className="alert">Your application must be verified before exam access.</div>
        ) : (
          <>
            <div className="panel">
              <h2 className="row">
                <MonitorCheck />
                Computer approval
              </h2>
              {!data.computer ? (
                <p className="alert">
                  Phones and tablets are blocked. Open this page on a laptop or desktop.
                </p>
              ) : (
                <>
                  <p>
                    This browser · <Badge value={data.device} />
                  </p>
                  {['Revoked', 'Unregistered'].includes(data.device) && (
                    <button
                      className="primary"
                      disabled={busy}
                      onClick={() =>
                        run(async () => {
                          await api('register-device', {})
                          await refresh()
                        })
                      }
                    >
                      Request computer approval
                    </button>
                  )}
                  {data.device === 'Pending' && (
                    <p>Waiting for Admin approval. Keep this browser and its cookies.</p>
                  )}
                </>
              )}
              <p>
                Use the same approved computer throughout. Your answers save as you go. The timer
                continues during disconnections. The exam ends at the earlier of the time limit or
                scheduled close.
              </p>
            </div>
            {!data.schedule.length && <div className="panel">No upcoming exam has been published.</div>}
            {data.schedule.map((e) => (
              <div className="panel" key={e.id}>
                <div className="row between">
                  <h2>{e.title}</h2>
                  <Badge value={e.status} />
                </div>
                <p>
                  {stamp(e.opens)} – {stamp(e.closes)}
                </p>
                <p>
                  {e.total} questions · {e.minutes} minutes · 100 marks · No negative marking
                </p>
                <button
                  disabled={!data.computer || data.device !== 'Approved' || e.status !== 'Open' || busy}
                  className="primary"
                  onClick={async () => {
                    if (
                      s.started ||
                      (await confirmAction(
                        'Start your only attempt? Your timer will begin immediately.',
                      ))
                    )
                      run(async () => {
                        open(
                          await api('attempt', { exam: e.id, action: s.started ? 'resume' : 'start' }),
                        )
                        await refresh()
                      })
                  }}
                >
                  {s.started ? 'Resume exam' : 'Start exam'}
                </button>
              </div>
            ))}
          </>
        )}
      </div>
    )
  const correcting = s.verification === 'Correction'
  const latest =
    data.schedule.find((exam) => exam.status === 'Open') ||
    data.schedule
      .filter((exam) => exam.status === 'Scheduled')
      .sort((a, b) => Date.parse(a.opens) - Date.parse(b.opens))[0]
  const steps = [
    { label: 'Enquiry submitted', done: true, time: s.created },
    { label: correcting ? 'Correction requested' : 'Application verification', done: verified },
    { label: 'Entrance exam', done: Boolean(s.submitted), time: s.submitted },
    { label: 'Merit rank', done: s.merit != null },
    { label: 'Seat allocation', done: Boolean(s.department) },
  ]
  const current = steps.findIndex((step) => !step.done)
  const next = s.department
    ? {
        title: 'Seat confirmed',
        text: 'Your allotted department is ' + s.department + '.',
        page: 'Results',
        label: 'View results',
      }
    : s.merit != null
      ? {
          title: s.seat === 'Waiting' ? 'On the waiting list' : 'Awaiting seat allocation',
          text: 'Your merit rank is ' + s.merit + '.',
          page: 'Results',
          label: 'View results',
        }
      : s.submitted
        ? {
            title: 'Exam submitted',
            text: 'Your result will appear once evaluation is complete.',
            page: 'Results',
            label: 'View results',
          }
        : verified
          ? {
              title: latest ? 'Entrance exam' : 'Awaiting exam schedule',
              text: latest ? latest.title : 'Your exam schedule will appear after it is published.',
              page: 'Entrance exam',
              label: 'View exam schedule',
            }
          : {
              title: correcting ? 'Correction requested' : 'Awaiting verification',
              text: s.reason || 'You can update your application while it is under review.',
              page: 'My application',
              label: correcting ? 'Correct application' : 'Edit application',
            }
  return (
    <div className="stack">
      <section className="student-welcome">
        <div>
          <small>{s.number} / B.E. / B.Tech.</small>
          <h2>Welcome, {s.name.split(' ')[0]}</h2>
          <Badge value={s.verification} />
        </div>
        <img src="/nec-campus.jpg" alt="National Engineering College campus" />
      </section>
      <div className="grid split student-overview">
        <section className="panel">
          <h2>Application progress</h2>
          <ol className="admission-timeline">
            {steps.map((step, index) => (
              <li
                key={step.label}
                data-complete={step.done}
                aria-current={index === current ? 'step' : undefined}
              >
                <span className="timeline-marker" aria-hidden="true">
                  {step.done ? <CheckCircle2 size={20} /> : <Circle size={16} />}
                </span>
                <div>
                  <strong>{step.label}</strong>
                  <small>
                    {step.time
                      ? stamp(step.time)
                      : step.done
                        ? 'Complete'
                        : index === current
                          ? 'Current stage'
                          : 'Upcoming'}
                  </small>
                </div>
              </li>
            ))}
          </ol>
        </section>
        <section className="panel student-next">
          <small>Next action</small>
          <h2>{next.title}</h2>
          <p>{next.text}</p>
          {verified && !s.submitted && latest && (
            <p>
              {stamp(latest.opens)} ? {stamp(latest.closes)}
            </p>
          )}
          <dl>
            <div>
              <dt>Class 12 cutoff</dt>
              <dd>{s.cutoff} / 200</dd>
            </div>
          </dl>
          <button className="primary" onClick={() => go(next.page, next.page === 'My application')}>
            {next.label}
            <ArrowRight size={17} />
          </button>
        </section>
      </div>
      <section className="panel">
        <h2>Latest notifications</h2>
        <Events items={data.notices.slice(0, 3)} />
      </section>
    </div>
  )
}
function Paper({ attempt: a, finish }: { attempt: Attempt; finish: () => void }) {
  const confirmAction = useConfirmation()
  const [index, move] = useState(0),
    [answers, set] = useState(a.answers),
    [msg, status] = useState('Ready'),
    [sending, submit] = useState(false)
  const [end] = useState(() => Date.now() + Date.parse(a.deadline) - Date.parse(a.serverTime))
  const [seconds, tick] = useState(Math.max(0, Math.ceil((end - Date.now()) / 1000)))
  const pending = useRef(new Map<number, Answer>()),
    saving = useRef(false)
  const done = useRef(false)
  function complete() {
    if (!done.current) {
      done.current = true
      finish()
    }
  }
  const q = a.questions[index],
    answer = answers[q.id] || { choice: null, review: false }
  async function flush() {
    if (saving.current) return
    saving.current = true
    try {
      while (pending.current.size) {
        const [question, v] = pending.current.entries().next().value!
        status('Saving…')
        await api('attempt', { action: 'save', exam: a.exam, question, ...v })
        if (pending.current.get(question) === v) pending.current.delete(question)
      }
      status('All answers saved')
    } catch (e) {
      status('Unsaved · ' + (e as Error).message + ' Retrying…')
    } finally {
      saving.current = false
    }
  }
  function change(v: Answer) {
    set({ ...answers, [q.id]: v })
    pending.current.set(q.id, v)
    void flush()
  }
  useEffect(() => {
    const timer = setInterval(() => {
      const left = Math.max(0, Math.ceil((end - Date.now()) / 1000))
      tick(left)
      if (!left) {
        clearInterval(timer)
        setTimeout(complete, 1100)
      } else if (pending.current.size) void flush()
    }, 1000)
    const guard = (e: BeforeUnloadEvent) => {
      if (pending.current.size) e.preventDefault()
    }
    const sync = setInterval(async () => {
      try {
        const d = await api('dashboard')
        if (d.students[0].submitted) complete()
      } catch {
        /* Keep the server deadline during a disconnection. */
      }
    }, 15000)
    window.addEventListener('beforeunload', guard)
    return () => {
      done.current = true
      clearInterval(sync)
      clearInterval(timer)
      window.removeEventListener('beforeunload', guard)
    }
  }, [])
  const count = Object.values(answers).filter((v) => v.choice !== null).length
  return (
    <div className="stack">
      <div className="row between">
        <h2>{a.title}</h2>
        <span className="timer">
          <Clock3 size={18} />
          {new Date(seconds * 1000).toISOString().slice(11, 19)}
        </span>
      </div>
      <fieldset className="panel" disabled={!seconds || sending}>
        <div className="row between">
          <strong>
            Question {index + 1} of {a.questions.length}
          </strong>
          <span>{count} answered</span>
        </div>
        <progress max={a.questions.length} value={index + 1} />
        <h2>{q.prompt}</h2>
        <div className="grid">
          {q.choices.map((v, i) => (
            <button
              className={'option ' + (answer.choice === i ? 'selected' : '')}
              key={i}
              onClick={() => change({ ...answer, choice: i })}
            >
              {'ABCD'[i]}. {v}
            </button>
          ))}
        </div>
        <div className="row between wrap">
          <p aria-live="polite">{msg}</p>
          <button className="link" onClick={() => change({ ...answer, choice: null })}>
            Clear answer
          </button>
        </div>
        <div className="row wrap between actions">
          <button className="secondary" disabled={!index} onClick={() => move(index - 1)}>
            Back
          </button>
          <button className="soft" onClick={() => change({ ...answer, review: !answer.review })}>
            <Flag size={16} />
            {answer.review ? 'Remove review' : 'Mark for review'}
          </button>
          <button
            className="primary"
            disabled={index === a.questions.length - 1}
            onClick={() => move(index + 1)}
          >
            Save and next
          </button>
        </div>
      </fieldset>
      <div className="panel">
        <h3>Question navigation</h3>
        <div className="row wrap">
          {a.questions.map((item, i) => (
            <button
              key={item.id}
              className={
                i === index ? 'primary' : answers[item.id]?.choice != null ? 'soft' : 'secondary'
              }
              onClick={() => move(i)}
            >
              {i + 1}
              {answers[item.id]?.review && <Flag size={15} />}
            </button>
          ))}
        </div>
        <button
          className="primary actions"
          disabled={!seconds || sending || msg.startsWith('Saving') || pending.current.size > 0}
          onClick={async () => {
            if (!(await confirmAction('Submit ' + count + ' answered questions? This is final.'))) return
            submit(true)
            try {
              await api('attempt', { action: 'submit', exam: a.exam })
              complete()
            } catch (e) {
              status((e as Error).message)
              submit(false)
            }
          }}
        >
          Submit exam
        </button>
      </div>
    </div>
  )
}
