import { useEffect, useRef, type ReactNode } from 'react'
import { Icon } from './ims/Icon'
import { X } from 'lucide-react'
export type Student = {
  fatherName?: string | null
  motherName?: string | null
  guardianName?: string | null
  fatherOccupation?: string | null
  motherOccupation?: string | null
  annualIncome?: number | null
  caste?: string | null
  id: number
  number: string
  name: string
  email: string
  mobile: string
  dob: string
  city: string
  state: string
  school: string
  board: string
  passingYear: number
  maths: number
  physics: number
  chemistry: number
  cutoff: number
  preferences: string[]
  verification: string
  reason: string
  seat: string
  department: string
  note: string
  marks: number | null
  merit: number | null
  started: string
  deadline: string
  submitted: string
  exam: number
  created: string
  updated: string
  decided: string
}
export type Exam = {
  id: number
  title: string
  bank: string
  opens: string
  closes: string
  minutes: number
  status: string
  total: number
}
export type Question = { id: number; prompt: string; choices: string[]; bank: string; correct: number }
export type EventRow = { id: number; student: number; message: string; actor: string; created: string }
export type Data = {
  user: { role: string; name: string; email: string }
  students: Student[]
  schedule: Exam[]
  notices: EventRow[]
  computer: boolean
  device: string
  seats: { code: string; title: string; capacity: number; allocated: number; remaining: number }[]
  activity: EventRow[]
  questions: Question[]
  devices: { id: number; student: number; browser: string; status: string; requested: string }[]
}
export type Props = {
  data: Data
  page: string
  go: (page: string, editApplication?: boolean) => void
  refresh: () => Promise<void>
  run: (fn: () => Promise<unknown>) => Promise<void>
  busy: boolean
}
export const departments = ['CSE', 'IT', 'ECE', 'EEE', 'CIVIL', 'AIDS', 'MECH']
export const stamp = (s: string) =>
  new Date(s).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'Asia/Kolkata',
  }) + ' IST'
export async function api(path: string, body?: unknown) {
  const mobile =
    /Mobi|Android|Tablet|iPad|iPhone/i.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) ||
    matchMedia('(pointer:coarse) and (hover:none)').matches
  const res = await fetch('/api/' + path, {
    method: body ? 'POST' : 'GET',
    headers: { 'Content-Type': 'application/json', 'X-Computer': mobile ? 'mobile' : 'desktop' },
    body: body ? JSON.stringify(body) : undefined,
  })
  const result = await res.json().catch(() => ({ error: 'The server is unavailable. Try again.' }))
  if (!res.ok) throw Object.assign(new Error(result.error), { status: res.status })
  return result
}
export function Brand() {
  return (
    <div className="brand">
      <img src="/nec-seal.png" alt="" />
      <div>
        National engineering College<small>Admission portal</small>
      </div>
    </div>
  )
}
export function Modal({
  title,
  close,
  children,
}: {
  title: string
  close: () => void
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current!
    el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog ref={ref} onCancel={close} aria-label={title}>
      <div className="row between">
        <h2>{title}</h2>
        <button className="icon" aria-label="Close" onClick={close}>
          <X />
        </button>
      </div>
      {children}
    </dialog>
  )
}
export function Badge({ value }: { value: string }) {
  const status = value.split(' ')[0]
  const tone = ['Verified', 'Approved', 'Allocated', 'Open', 'Submitted'].includes(status)
    ? 'success'
    : ['Pending', 'Waiting', 'Scheduled', 'Correction', 'Started'].includes(status)
      ? 'pending'
      : ['Rejected', 'Revoked', 'Failed'].includes(status)
        ? 'error'
        : 'neutral'
  const icon = tone === 'neutral' ? 'info' : tone
  const className = 'ds-status ds-status-' + tone
  const content = (
    <>
      <Icon name={icon} />
      {value}
    </>
  )
  return <span className={className}>{content}</span>
}
export function familyFacts(s: Partial<Student>): [string, string | null | undefined][] {
  return [
    ['Father’s name', s.fatherName],
    ['Mother’s name', s.motherName],
    ['Guardian’s name', s.guardianName],
    ['Father’s occupation', s.fatherOccupation],
    ['Mother’s occupation', s.motherOccupation],
    [
      'Annual family income',
      s.annualIncome == null
        ? undefined
        : new Intl.NumberFormat('en-IN', {
            style: 'currency',
            currency: 'INR',
            maximumFractionDigits: 0,
          }).format(s.annualIncome),
    ],
    ['Caste', s.caste],
  ]
}

export function Details({ s }: { s: Partial<Student> }) {
  const pairs: [string, string | null | undefined][] = [
    ['Name', s.name],
    ['Registered email', s.email],
    ['Date of birth', s.dob],
    ['Mobile', s.mobile],
    ['City', s.city],
    ['State', s.state],
    ['School', s.school],
    ['Board and passing year', s.board + ' · ' + s.passingYear],
    ['Maths / Physics / Chemistry', [s.maths, s.physics, s.chemistry].join(' / ')],
    ['Class 12 cutoff', s.cutoff + ' / 200'],
  ]
  if (!s.number) pairs.push(...familyFacts(s).filter(([, value]) => value != null && value !== ''))
  if (s.number)
    pairs.push(
      ['Student ID', s.number],
      ['Verification', s.verification],
      ['Enquiry submitted', stamp(s.created!)],
      ['Last review', stamp(s.updated!)],
      ['Exam marks', s.marks == null ? '—' : s.marks + ' / 100'],
      ['Rank', s.merit?.toString() || '—'],
      ['Seat status', s.department || s.seat],
      ['Seat decision', s.decided ? stamp(s.decided) : '—'],
    )
  return (
    <>
      <dl>
        {pairs.map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      {s.number && (
        <section className="line" aria-label="Family details">
          <h3>Family details</h3>
          <dl>
            {familyFacts(s).map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value || '-'}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}
      <div className="row wrap">
        {s.preferences?.map((p, i) => (
          <Badge key={i} value={i + 1 + ' · ' + p} />
        ))}
      </div>
      {s.reason && <p className="alert">{s.reason}</p>}
      {s.note && <p>{s.note}</p>}
    </>
  )
}
export function Events({ items }: { items: EventRow[] }) {
  return (
    <div className="events">
      {items.length ? (
        items.map((e) => (
          <div key={e.id}>
            <strong>{e.message}</strong>
            <small>
              {e.actor && e.actor + ' · '}
              {e.student && 'CG-' + e.student + ' · '}
              {stamp(e.created)}
            </small>
          </div>
        ))
      ) : (
        <p>No updates yet.</p>
      )}
    </div>
  )
}
