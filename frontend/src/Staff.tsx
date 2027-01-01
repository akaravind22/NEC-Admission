import { Icon } from './ims/Icon'
import { useConfirmation } from './ims/Confirmation'
import { useEffect, useState } from 'react'
import {
  Download,
  Search,
  ArrowUpRight,
  Users,
  ClipboardCheck,
  GraduationCap,
  Armchair,
} from 'lucide-react'
import {
  Badge,
  Details,
  Events,
  Modal,
  api,
  departments,
  stamp,
  type Props,
  type Student,
  type Question,
  type Exam,
} from './shared'
export function StaffArea(p: Props) {
  const confirmAction = useConfirmation()
  const { data: d, page, go, busy, run, refresh } = p
  const principal = d.user.role === 'Principal'
  const showSeatActions = principal && (page === 'Seat allocation' || page === 'Waiting list')
  const [search, find] = useState(''),
    [dept, filter] = useState(''),
    [status, setStatus] = useState(''),
    [id, inspect] = useState(0)
  const [reason, describe] = useState(''),
    [department, select] = useState(''),
    [error, fail] = useState('')
  useEffect(() => {
    if (page === 'Overview') {
      setStatus('')
      filter('')
      find('')
    } else if (page !== 'Students' && ['Verified', 'Correction'].includes(status)) setStatus('')
    else if (page === 'Students' && ['Allocated', 'Waiting'].includes(status)) setStatus('')
  }, [page])
  const s = d.students.find((x) => x.id === id)
  const ranked = d.students.filter((x) => x.merit)
  const verified = d.students.filter((x) => x.verification === 'Verified')
  const waiting = page === 'Waiting list'
  const list =
    page === 'Students' ? d.students : waiting ? ranked.filter((x) => x.seat === 'Waiting') : verified
  const visible = list.filter(
    (x) =>
      (x.name + ' ' + x.number).toLowerCase().includes(search.toLowerCase().trim()) &&
      (!dept || x.preferences[0] === dept) &&
      (waiting || !status || (page === 'Students' ? x.verification : x.seat) === status),
  )
  const sum = (k: 'remaining' | 'allocated' | 'capacity') => d.seats.reduce((a, b) => a + b[k], 0)
  async function action(path: string, body: object, msg: string) {
    if (!(await confirmAction(msg))) return
    run(async () => {
      try {
        await api(path, body)
        await refresh()
        inspect(0)
      } catch (e) {
        if (!id) throw e
        fail((e as Error).message)
      }
    })
  }
  if (page === 'Activity')
    return (
      <section className="panel">
        <h2>Admission history</h2>
        <Events items={d.activity} />
      </section>
    )
  if (page === 'Question banks') return <Bank {...p} />
  if (page === 'Examinations') return <Schedule {...p} />
  if (page === 'Computers')
    return (
      <section className="panel">
        <h2>Exam computer requests</h2>
        <p>
          Confirm the student and computer in person before approval. Access applies to this browser
          only.
        </p>
        {!d.devices.length && <p>No requests yet.</p>}
        {d.devices.map((v) => (
          <div className="line" key={v.id}>
            <div className="row between wrap">
              <strong>
                CG-{v.student} · {d.students.find((x) => x.id === v.student)?.name}
              </strong>
              <Badge value={v.status} />
            </div>
            <p>{v.browser}</p>
            <small>{stamp(v.requested)}</small>
            <div className="row actions">
              {v.status === 'Pending' && (
                <button
                  disabled={busy}
                  className="primary"
                  onClick={async () => {
                    if (await confirmAction('Approve this computer for CG-' + v.student + '?'))
                      run(async () => {
                        await api('device', { id: v.id, status: 'Approved' })
                        await refresh()
                      })
                  }}
                >
                  Approve computer
                </button>
              )}
              {v.status !== 'Revoked' && (
                <button
                  disabled={busy}
                  className="secondary"
                  onClick={async () => {
                    if (await confirmAction('Revoke this browser’s exam access?'))
                      run(async () => {
                        await api('device', { id: v.id, status: 'Revoked' })
                        await refresh()
                      })
                  }}
                >
                  Revoke
                </button>
              )}
            </div>
          </div>
        ))}
      </section>
    )
  function openRecord(id: number) {
    describe('')
    select('')
    fail('')
    inspect(id)
  }
  const seats = (
    <section className="panel">
      <div className="row between wrap">
        <h2>Department seats</h2>
        <Badge value={sum('remaining') + ' available'} />
      </div>
      <p>
        {sum('capacity')} seats across {d.seats.length} departments
      </p>
      <ShareBar
        parts={[
          { label: 'Available', value: sum('remaining'), tone: 'good' },
          { label: 'Allocated', value: sum('allocated'), tone: 'none' },
        ]}
      />
      <details className="seat-breakdown" open={page === 'Seat allocation' || undefined}>
        <summary>Department breakdown</summary>
        <div className="seat-breakdown-list">
          {d.seats.map((seat) => (
            <button
              className="secondary"
              key={seat.code}
              aria-label={
                seat.title +
                ', ' +
                seat.remaining +
                ' of ' +
                seat.capacity +
                ' available. View first preferences.'
              }
              onClick={() => {
                filter(seat.code)
                if (page !== 'Seat allocation') go('Rank list')
              }}
            >
              {seat.code}{' '}
              <small>
                {seat.remaining} / {seat.capacity}
              </small>
            </button>
          ))}
        </div>
      </details>
    </section>
  )
  if (page === 'Overview') {
    const stats = [
      { label: 'Enquiries', value: d.students.length, icon: Users, to: 'Students' },
      { label: 'Verified', value: verified.length, icon: ClipboardCheck, to: 'Students' },
      { label: 'Ranked', value: ranked.length, icon: GraduationCap, to: 'Rank list' },
      {
        label: 'Seats allocated',
        value: sum('allocated'),
        icon: Armchair,
        to: principal ? 'Seat allocation' : 'Rank list',
      },
    ]
    return (
      <div className="stack">
        <div className="stats">
          {stats.map((v) => (
            <button
              key={v.label}
              onClick={() => {
                if (v.label === 'Verified') setStatus('Verified')
                if (v.label === 'Seats allocated') setStatus('Allocated')
                go(v.to)
              }}
            >
              <span className="row between">
                <v.icon />
                <ArrowUpRight size={16} />
              </span>
              <h2>{v.value}</h2>
              <small>{v.label}</small>
            </button>
          ))}
        </div>
        <div className="grid split">
          {seats}
          <section className="panel">
            <h2>Recent activity</h2>
            <Events items={d.activity.slice(0, 4)} />
            <button className="link" onClick={() => go('Activity')}>
              View all activity <ArrowUpRight size={15} />
            </button>
          </section>
        </div>
        <section className="panel">
          <h2>Application status</h2>
          <ShareBar
            parts={(
              [
                ['Verified', 'good'],
                ['Pending', 'mid'],
                ['Correction', 'bad'],
              ] as const
            ).map(([value, tone]) => ({
              label: value,
              tone,
              value: d.students.filter((student) => student.verification === value).length,
              onSelect: () => {
                setStatus(value)
                go('Students')
              },
            }))}
          />
        </section>
      </div>
    )
  }
  return (
    <div className="stack">
      {page === 'Seat allocation' && seats}
      <section className="panel tablepanel">
        <div className="row between wrap">
          <h2>
            {page === 'Students' ? 'Student records' : waiting ? 'Waiting list' : 'Merit list'}{' '}
            <small>({visible.length})</small>
          </h2>
          <a className="secondary" href="/api/report" download>
            <Download size={16} />
            Download report
          </a>
        </div>
        <div className="filters">
          <span className="field">
            <Search />
            <input
              type="search"
              value={search}
              aria-label="Find student"
              placeholder="Search by student ID or name"
              onChange={(e) => find(e.target.value)}
            />
          </span>
          <select aria-label="First preference" value={dept} onChange={(e) => filter(e.target.value)}>
            <option value="">All first choices</option>
            {departments.map((d) => (
              <option key={d}>{d}</option>
            ))}
          </select>
          {!waiting && (
            <select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">All statuses</option>
              {(page === 'Students'
                ? ['Pending', 'Verified', 'Correction']
                : ['Pending', 'Allocated', 'Waiting']
              ).map((d) => (
                <option key={d}>{d}</option>
              ))}
            </select>
          )}
          <button
            className="link"
            onClick={() => {
              find('')
              filter('')
              setStatus('')
            }}
          >
            Reset
          </button>
        </div>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                {(page === 'Students'
                  ? ['Student ID', 'Name', 'Registered email', 'Class 12 cutoff', 'Verification']
                  : [
                      'Rank',
                      'Student ID',
                      'Name',
                      'Exam Marks',
                      'Cutoff',
                      'Preference 1',
                      'Preference 2',
                      'Preference 3',
                      'Preference 4',
                      'Seat Status',
                      ...(showSeatActions ? ['Seat confirmation'] : []),
                    ]
                ).map((h) => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visible.map((x) => (
                <tr
                  key={x.id}
                  className="student-record-row"
                  onClick={(event) => {
                    if (event.target instanceof Element && event.target.closest('button, a')) return
                    openRecord(x.id)
                  }}
                >
                  {page === 'Students' ? (
                    <>
                      <td>{x.number}</td>
                      <td>
                        <button
                          type="button"
                          className="student-record-name"
                          aria-label={'Inspect ' + x.number + ' ' + x.name}
                          onClick={() => openRecord(x.id)}
                        >
                          {x.name}
                        </button>
                      </td>
                      <td>{x.email}</td>
                      <td>{x.cutoff}</td>
                      <td>
                        <Badge value={x.verification} />
                      </td>
                    </>
                  ) : (
                    <>
                      <td>
                        <b>{x.merit ?? '—'}</b>
                      </td>
                      <td>{x.number}</td>
                      <td>
                        <button
                          type="button"
                          className="student-record-name"
                          aria-label={'Inspect ' + x.number + ' ' + x.name}
                          onClick={() => openRecord(x.id)}
                        >
                          {x.name}
                        </button>
                      </td>
                      <td>{x.marks ?? '—'}</td>
                      <td>{x.cutoff}</td>
                      {x.preferences.map((v) => (
                        <td key={v}>{v}</td>
                      ))}
                      <td>
                        <Badge
                          value={
                            x.department ? 'Allocated · ' + x.department : x.merit ? x.seat : 'Unranked'
                          }
                        />
                      </td>
                    </>
                  )}
                  {showSeatActions && (
                    <SeatActions
                      student={x}
                      busy={busy}
                      onConfirm={() => openRecord(x.id)}
                      onWait={() =>
                        action(
                          'decision',
                          { id: x.id, department: null, note: '' },
                          'Add ' + x.name + ' to the waiting list?',
                        )
                      }
                    />
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!visible.length && <p>No students match this view.</p>}
      </section>
      {s && (
        <Modal title={s.name + ' · ' + s.number} close={() => inspect(0)}>
          <Details s={s} />
          {!principal && s.verification === 'Pending' && (
            <div className="line">
              <label>
                Correction reason
                <textarea
                  maxLength={500}
                  value={reason}
                  onChange={(e) => describe(e.target.value)}
                  placeholder="Identify the fields to change"
                />
              </label>
              <div className="row actions between wrap">
                <button
                  disabled={busy || !reason.trim()}
                  className="secondary"
                  onClick={() =>
                    action(
                      'verify',
                      { id, status: 'Correction', reason },
                      'Send this correction request?',
                    )
                  }
                >
                  Request correction
                </button>
                <button
                  disabled={busy}
                  className="primary"
                  onClick={() =>
                    action('verify', { id, status: 'Verified' }, 'Verify these marks and preferences?')
                  }
                >
                  Verify application
                </button>
              </div>
            </div>
          )}
          {principal && s.merit !== null && !s.department && (
            <div className="line">
              <h3>Allocate a seat</h3>
              <div className="grid">
                {s.preferences.map((v, i) => {
                  const left = d.seats.find((b) => b.code === v)!.remaining
                  return (
                    <button
                      key={v}
                      className={'option ' + (department === v ? 'selected' : '')}
                      disabled={!left}
                      onClick={() => select(v)}
                    >
                      {i + 1}. {v} · {left ? left + ' left' : 'Full'}
                    </button>
                  )
                })}
              </div>
              {ranked.some(
                (b) =>
                  b.id !== id &&
                  b.merit === s.merit &&
                  !b.department &&
                  b.preferences.includes(department),
              ) && (
                <p className="alert">
                  Shared rank and department choice. Explain any last-seat decision or keep this student
                  waiting.
                </p>
              )}
              <label>
                Decision note
                <textarea maxLength={500} value={reason} onChange={(e) => describe(e.target.value)} />
              </label>
              <div className="row actions between wrap">
                <button
                  disabled={busy || s.seat === 'Waiting'}
                  className="secondary"
                  onClick={() =>
                    action(
                      'decision',
                      { id, department: null, note: reason },
                      'Add to the waiting list?',
                    )
                  }
                >
                  Keep waiting
                </button>
                <button
                  disabled={busy || !department}
                  className="primary"
                  onClick={() =>
                    action(
                      'decision',
                      { id, department, note: reason },
                      'Confirm ' + department + ' for ' + s.name + '?',
                    )
                  }
                >
                  Confirm allocation
                </button>
              </div>
            </div>
          )}
          {error && (
            <p role="alert" className="alert">
              {error}
            </p>
          )}
          <h3>Activity history</h3>
          <Events items={d.activity.filter((v) => v.student === id)} />
        </Modal>
      )}
    </div>
  )
}
function SeatActions({
  student,
  busy,
  onConfirm,
  onWait,
}: {
  student: Student
  busy: boolean
  onConfirm: () => void
  onWait: () => void
}) {
  if (student.department) return <td />

  const eligible = student.verification === 'Verified' && student.merit != null
  const reason = eligible ? '' : 'Student must be verified and ranked'
  return (
    <td>
      <div className="row seat-actions">
        <button
          type="button"
          className="icon ds-status-success"
          disabled={busy || !eligible}
          aria-label={'Confirm seat for ' + student.number}
          title={reason || 'Choose a department and confirm seat'}
          onClick={onConfirm}
        >
          <Icon name="check" size={20} />
        </button>
        <button
          type="button"
          className="icon ds-status-error"
          disabled={busy || !eligible || student.seat === 'Waiting'}
          aria-label={'Add ' + student.number + ' to waiting list'}
          title={
            reason ||
            (student.seat === 'Waiting' ? 'Already on the waiting list' : 'Add to waiting list')
          }
          onClick={onWait}
        >
          <Icon name="close" size={20} />
        </button>
      </div>
    </td>
  )
}

type SharePart = {
  label: string
  value: number
  tone: 'good' | 'mid' | 'bad' | 'none'
  onSelect?: () => void
}

function ShareBar({ parts }: { parts: SharePart[] }) {
  return (
    <div className="ds-share admission-share">
      <div className="ds-share-bar" aria-hidden="true">
        {parts
          .filter(({ value }) => value > 0)
          .map(({ label, value, tone }) => (
            <span key={label} data-tone={tone} style={{ flexGrow: value }} />
          ))}
      </div>
      <dl>
        {parts.map(({ label, value, tone, onSelect }) => (
          <div key={label}>
            <dt data-tone={tone}>
              {onSelect ? (
                <button className="link" onClick={onSelect}>
                  {label}
                </button>
              ) : (
                label
              )}
            </dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

function Bank({ data, run, refresh, busy }: Props) {
  const confirmAction = useConfirmation()
  const blank = { id: 0, bank: '', prompt: '', choices: ['', '', '', ''], correct: 0 }
  const [q, set] = useState<Question>(blank),
    [bank, filter] = useState('')
  const banks = [...new Set(data.questions.map((v) => v.bank))]
  return (
    <div className="grid split">
      <form
        className="panel"
        onSubmit={(e) => {
          e.preventDefault()
          run(async () => {
            await api('question', q)
            set({ ...blank, bank: q.bank })
            filter(q.bank)
            await refresh()
          })
        }}
      >
        <h2>{q.id ? 'Edit question' : 'New question'}</h2>
        <label>
          Bank name
          <input
            required
            list="banks"
            value={q.bank}
            onChange={(e) => set({ ...q, bank: e.target.value })}
            placeholder="Enter or choose a bank"
          />
        </label>
        <datalist id="banks">
          {banks.map((b) => (
            <option key={b}>{b}</option>
          ))}
        </datalist>
        <label>
          Question
          <textarea required value={q.prompt} onChange={(e) => set({ ...q, prompt: e.target.value })} />
        </label>
        {q.choices.map((v, i) => (
          <label key={i}>
            Option {'ABCD'[i]}
            <input
              required
              value={v}
              onChange={(e) =>
                set({ ...q, choices: q.choices.map((c, j) => (i === j ? e.target.value : c)) })
              }
            />
          </label>
        ))}
        <label>
          Correct option
          <select value={q.correct} onChange={(e) => set({ ...q, correct: Number(e.target.value) })}>
            {q.choices.map((_, i) => (
              <option key={i} value={i}>
                {'ABCD'[i]}
              </option>
            ))}
          </select>
        </label>
        <div className="row actions">
          <button className="primary" disabled={busy}>
            Save question
          </button>
          <button type="button" className="link" onClick={() => set(blank)}>
            Clear
          </button>
        </div>
      </form>
      <section className="panel">
        <h2>Question library</h2>
        <p>Changes apply to future publications.</p>
        <select aria-label="Filter bank" value={bank} onChange={(e) => filter(e.target.value)}>
          <option value="">All banks</option>
          {banks.map((b) => (
            <option key={b}>{b}</option>
          ))}
        </select>
        {data.questions
          .filter((v) => !bank || bank === v.bank)
          .map((v) => (
            <div key={v.id} className="line">
              <small>{v.bank}</small>
              <h3>{v.prompt}</h3>
              <p>Answer · {v.choices[v.correct]}</p>
              <div className="row">
                <button
                  className="soft"
                  onClick={() => {
                    set(v)
                    window.scrollTo(0, 0)
                  }}
                >
                  Edit
                </button>
                <button
                  className="link"
                  onClick={async () => {
                    if (await confirmAction('Remove this question from the bank?'))
                      run(async () => {
                        await api('remove-question', { id: v.id })
                        set(blank)
                        filter('')
                        await refresh()
                      })
                  }}
                >
                  Remove
                </button>
              </div>
            </div>
          ))}
      </section>
    </div>
  )
}
const ist = (date: string) => new Date(Date.parse(date) + 19800000).toISOString().slice(0, 16)
function Schedule({ data: d, run, busy, refresh }: Props) {
  const confirmAction = useConfirmation()
  const [draft, edit] = useState<Exam>(),
    [watch, monitor] = useState<number>()
  const admin = d.user.role === 'Admin'
  const banks = [...new Set(d.questions.map((v) => v.bank))]
  return (
    <div className="stack">
      {admin && (
        <form
          className="panel"
          key={draft?.id || 0}
          onSubmit={async (e) => {
            e.preventDefault()
            const form = e.currentTarget
            const f = new FormData(form)
            const publish = (e.nativeEvent as SubmitEvent).submitter?.getAttribute('value') === 'publish'
            if (publish && !(await confirmAction('Publish this schedule and lock the question paper?')))
              return
            const time = (k: string) => new Date(f.get(k) + '+05:30').toISOString()
            run(async () => {
              await api('schedule', {
                ...Object.fromEntries(f),
                id: draft?.id,
                opens: time('opens'),
                closes: time('closes'),
                publish,
              })
              edit(undefined)
              form.reset()
              await refresh()
            })
          }}
        >
          <h2>{draft ? 'Edit draft' : 'Schedule examination'}</h2>
          <div className="grid">
            <label>
              Exam title
              <input name="title" required defaultValue={draft?.title} />
            </label>
            <label>
              Question bank
              <select name="bank" required defaultValue={draft?.bank}>
                <option value="">Choose a bank</option>
                {banks.map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </label>
            <label>
              Opens · IST
              <input
                type="datetime-local"
                name="opens"
                required
                defaultValue={draft && ist(draft.opens)}
              />
            </label>
            <label>
              Closes · IST
              <input
                type="datetime-local"
                name="closes"
                required
                defaultValue={draft && ist(draft.closes)}
              />
            </label>
            <label>
              Duration in minutes
              <input
                name="minutes"
                type="number"
                min="1"
                max="360"
                required
                defaultValue={draft?.minutes || 60}
              />
            </label>
          </div>
          <div className="row wrap actions">
            {draft && (
              <button type="button" className="link" onClick={() => edit(undefined)}>
                Cancel
              </button>
            )}
            <button className="secondary" disabled={busy}>
              Save draft
            </button>
            <button value="publish" className="primary" disabled={busy}>
              Publish schedule
            </button>
          </div>
        </form>
      )}
      {d.schedule.map((e) => {
        const rows = d.students.filter(
          (s) =>
            s.exam === e.id ||
            (!s.exam && s.verification === 'Verified' && Date.parse(s.updated) <= Date.parse(e.closes)),
        )
        const status = (s: Student) =>
          s.submitted
            ? 'Submitted'
            : s.started
              ? 'Started'
              : e.status === 'Closed'
                ? 'Absent'
                : 'Eligible'
        return (
          <section key={e.id} className="panel">
            <div className="row between wrap">
              <h2>{e.title}</h2>
              <Badge value={e.status} />
            </div>
            <p>
              {e.bank} · {e.minutes} minutes · {stamp(e.opens)} – {stamp(e.closes)}
            </p>
            <div className="row wrap">
              {admin && e.status === 'Draft' && (
                <button
                  className="secondary"
                  onClick={() => {
                    edit(e)
                    window.scrollTo(0, 0)
                  }}
                >
                  Edit draft
                </button>
              )}
              {e.status !== 'Draft' && (
                <button className="soft" onClick={() => monitor(watch === e.id ? undefined : e.id)}>
                  {watch === e.id ? 'Hide attempts' : 'Monitor attempts'}
                </button>
              )}
              {admin && e.status === 'Open' && (
                <button
                  className="secondary"
                  onClick={async () => {
                    if (await confirmAction('Close now and submit all active attempts?'))
                      run(async () => {
                        await api('close', { id: e.id })
                        await refresh()
                      })
                  }}
                >
                  Close exam
                </button>
              )}
            </div>
            {watch === e.id && (
              <div className="scroll actions">
                <table>
                  <thead>
                    <tr>
                      <th>Student ID</th>
                      <th>Name</th>
                      <th>Status</th>
                      <th>Started</th>
                      <th>Submitted</th>
                      <th>Marks</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((s) => (
                      <tr key={s.id}>
                        <td>{s.number}</td>
                        <td>{s.name}</td>
                        <td>
                          <Badge value={status(s)} />
                        </td>
                        <td>{s.started ? stamp(s.started) : '—'}</td>
                        <td>{s.submitted ? stamp(s.submitted) : '—'}</td>
                        <td>{s.marks ?? '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )
      })}
    </div>
  )
}
