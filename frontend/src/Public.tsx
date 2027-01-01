import { useConfirmation } from './ims/Confirmation'
import { useState } from 'react'
import {
  GraduationCap,
  BriefcaseBusiness,
  KeyRound,
  Mail,
  Eye,
  EyeOff,
  ArrowRight,
  CircleHelp,
  ArrowLeft,
  Check,
  ShieldCheck,
} from 'lucide-react'
import { api, Brand, Details, departments, Modal, type Student, type Props } from './shared'
type Receipt = { reference: string; loginNumber: string; to: string }
type PublicProps = Pick<Props, 'run' | 'busy' | 'refresh'>
export function SignIn({ run, busy, refresh }: PublicProps) {
  const [applying, apply] = useState(false),
    [staff, setStaff] = useState(false),
    [show, reveal] = useState(false),
    [help, setHelp] = useState(false),
    [reset, setReset] = useState(false)
  const [email, setEmail] = useState(''),
    [password, setPassword] = useState(''),
    [receipt, received] = useState<Receipt>()
  function mail(r: Receipt) {
    received(r)
    setEmail(r.to)
    setPassword('')
    setStaff(false)
    setReset(false)
    apply(false)
  }
  return (
    <div className={applying ? 'public public-enquiry' : 'public public-auth'}>
      {applying && (
        <header>
          <Brand />
          <button className="link" onClick={() => setHelp(true)}>
            <CircleHelp size={18} />
            Help
          </button>
        </header>
      )}
      <div className="public-main">
        {applying ? (
          <Enquiry busy={busy} run={run} cancel={() => apply(false)} done={mail} />
        ) : (
          <section className="ds-auth">
            <div className="ds-auth-side">
              <img
                src="/nec-campus.jpg"
                alt="National Engineering College campus"
                className="ds-auth-photo"
              />
              <div className="ds-auth-name">
                <strong>National Engineering College</strong>
                <span>K.R. Nagar, Kovilpatti</span>
              </div>
            </div>
            <main className="ds-auth-main">
              <div className="ds-auth-form signin">
                <div className="row between auth-brand">
                  <img src="/nec-seal.png" alt="" className="ds-auth-seal" />
                  <button className="link" onClick={() => setHelp(true)}>
                    Help
                  </button>
                </div>
                <h1 className="ds-title">{reset ? 'New login number' : 'Admission portal'}</h1>
                <p>
                  {reset
                    ? 'Use the same browser you applied from.'
                    : 'Sign in to your admission portal.'}
                </p>
                {!reset && (
                  <div className="tabs">
                    {['Student', 'Staff'].map((t, i) => (
                      <button
                        key={t}
                        aria-pressed={staff === !!i}
                        onClick={() => {
                          setStaff(!!i)
                          setPassword('')
                          reveal(false)
                        }}
                      >
                        {i ? <BriefcaseBusiness /> : <GraduationCap />}
                        {t}
                      </button>
                    ))}
                  </div>
                )}
                <form
                  onSubmit={(e) => {
                    e.preventDefault()
                    run(async () => {
                      if (reset) return mail(await api('replacement', { email }))
                      await api('login', { email, password, type: staff ? 'Staff' : 'Student' })
                      await refresh()
                    })
                  }}
                >
                  <label>
                    {staff ? 'Staff email' : 'Registered email'}
                    <span className="field">
                      <Mail />
                      <input
                        required
                        type="email"
                        autoComplete="username"
                        placeholder="Enter your email address"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                      />
                    </span>
                  </label>
                  {!reset && (
                    <label>
                      {staff ? 'Password' : 'Generated login number'}
                      <span className="field">
                        <KeyRound />
                        <input
                          required
                          type={show ? 'text' : 'password'}
                          autoComplete="current-password"
                          inputMode={staff ? 'text' : 'numeric'}
                          pattern={staff ? undefined : '[0-9]{8}'}
                          maxLength={staff ? 72 : 8}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder={staff ? 'Enter your password' : 'Enter your 8-digit number'}
                        />
                        <button
                          className="icon"
                          type="button"
                          aria-label={show ? 'Hide password' : 'Show password'}
                          onClick={() => reveal(!show)}
                        >
                          {show ? <EyeOff /> : <Eye />}
                        </button>
                      </span>
                    </label>
                  )}
                  <button disabled={busy} className="primary wide">
                    {busy ? 'Please wait…' : reset ? 'Request new number' : 'Sign in'}
                    <ArrowRight size={18} />
                  </button>
                </form>
                {!staff ? (
                  <button className="link center" onClick={() => setReset(!reset)}>
                    {reset ? 'Back to sign in' : 'Request a new login number'}
                  </button>
                ) : (
                  <p className="center">For Admin and Principal accounts</p>
                )}
                <button className="secondary wide enquiry-link" onClick={() => apply(true)}>
                  Student enquiry form
                </button>
              </div>
            </main>
          </section>
        )}
      </div>
      {applying && (
        <footer>
          <span>© 2027 National engineering College</span>
          <span>
            <ShieldCheck size={16} /> Admissions 2027–28
          </span>
        </footer>
      )}
      {help && (
        <Modal title="Admission help" close={() => setHelp(false)}>
          <h3>New students</h3>
          <p>
            Open the student enquiry form. Enter your personal details, Class 12 marks and four different
            departments in order of preference. Save the eight-digit number from the simulated email.
          </p>
          <h3>Returning students</h3>
          <p>
            Use the Student tab. Your CG reference is a public student ID. Sign in with your email and
            private login number. For a replacement, use the browser where you first applied.
          </p>
          <h3>Entrance exam</h3>
          <p>
            After verification, request computer approval in Entrance exam. Use that browser on a laptop
            or desktop to sit the test.
          </p>
          <h3>College staff</h3>
          <p>Choose Staff for both Admin and Principal sign-in.</p>
        </Modal>
      )}
      {receipt && (
        <Modal title="Simulated email" close={() => received(undefined)}>
          <p>To {receipt.to}</p>
          <h3>Admission login details</h3>
          <p>
            Student ID <strong>{receipt.reference}</strong>
          </p>
          <div className="info">
            Private login number<h2 className="digits">{receipt.loginNumber}</h2>
          </div>
          <p>Save this number before closing. Use it with your registered email to sign in.</p>
          <button
            className="primary"
            onClick={() => {
              setPassword(receipt.loginNumber)
              received(undefined)
            }}
          >
            Use login details
          </button>
        </Modal>
      )}
    </div>
  )
}
const steps = ['Personal', 'Family', 'Academics', 'Preferences', 'Review']
const markPattern = '[0-9]{2}|100'
const validMark = new RegExp('^(?:' + markPattern + ')$')
const examBoards = ['State Board', 'CBSE', 'ICSE', 'JKBOSE']
const familyFields = [
  ['fatherName', 'Father’s name'],
  ['motherName', 'Mother’s name'],
  ['guardianName', 'Guardian’s name (optional)'],
  ['fatherOccupation', 'Father’s occupation'],
  ['motherOccupation', 'Mother’s occupation'],
  ['annualIncome', 'Annual family income (₹)', 'number'],
  ['caste', 'Caste'],
]
const fields = [
  ['name', 'Full name'],
  ['dob', 'Date of birth', 'date'],
  ['email', 'Registered email', 'email'],
  ['mobile', 'Mobile number', 'tel'],
  ['city', 'City'],
  ['state', 'State'],
  ['school', 'School name'],
  ['board', 'Class 12 board'],
  ['passingYear', 'Passing year', 'number'],
  ['maths', 'Mathematics', 'number'],
  ['physics', 'Physics', 'number'],
  ['chemistry', 'Chemistry', 'number'],
]
export function Enquiry({
  s,
  run,
  busy,
  cancel,
  done,
}: { s?: Student; cancel: () => void; done: (r: Receipt) => void } & Pick<Props, 'run' | 'busy'>) {
  const confirmAction = useConfirmation()
  const [step, next] = useState(0),
    [values, set] = useState<Record<string, string | number>>(() =>
      Object.fromEntries(
        [...fields, ...familyFields].map(([k]) => [
          k,
          k === 'maths' || k === 'physics' || k === 'chemistry'
            ? s?.[k] == null
              ? ''
              : String(s[k]).padStart(2, '0')
            : ((s?.[k as keyof Student] ?? '') as string | number),
        ]),
      ),
    ),
    [prefs, choose] = useState(s?.preferences || ['', '', '', ''])
  const allMarksValid = ['maths', 'physics', 'chemistry'].every((field) =>
    validMark.test(String(values[field])),
  )
  const cutoff = Number(values.maths) + (Number(values.physics) + Number(values.chemistry)) / 2
  const currentYear = Number(
    new Intl.DateTimeFormat('en', { year: 'numeric', timeZone: 'Asia/Kolkata' }).format(new Date()),
  )
  const passingYears = Array.from({ length: 4 }, (_, offset) => currentYear - offset)
  const annualIncome = values.annualIncome === '' ? null : Number(values.annualIncome)
  const data = {
    ...values,
    annualIncome,
    cutoff,
    preferences: prefs,
    passingYear: Number(values.passingYear),
    maths: Number(values.maths),
    physics: Number(values.physics),
    chemistry: Number(values.chemistry),
  }
  return (
    <section className="panel enquiry">
      <div className="row between">
        <button className="link" onClick={cancel}>
          <ArrowLeft size={16} />
          {s ? 'Cancel' : 'Sign in'}
        </button>
        <strong>
          Step {step + 1} of {steps.length}
        </strong>
      </div>
      <h2>
        {s
          ? s.verification === 'Correction'
            ? 'Correct application'
            : 'Edit application'
          : 'Student enquiry form'}
      </h2>
      {s?.reason && <p className="alert">{s.reason}</p>}
      <div className="steps">
        {steps.map((t, i) => (
          <button
            key={t}
            className={i <= step ? 'active' : ''}
            aria-current={i === step ? 'step' : undefined}
            disabled={i >= step}
            onClick={() => next(i)}
          >
            {t}
          </button>
        ))}
      </div>
      <form
        onSubmit={async (e) => {
          e.preventDefault()
          if (step >= 2 && !allMarksValid) return next(2)
          if (step < 4) return next(step + 1)
          if (await confirmAction('Submit this application for verification?'))
            run(async () => done(await api(s ? 'correction' : 'enquiry', data)))
        }}
      >
        {step < 3 && (
          <>
            <h3>{['Personal details', 'Family details', 'Class 12 details'][step]}</h3>
            <div className="grid">
              {(step === 1 ? familyFields : step === 0 ? fields.slice(0, 6) : fields.slice(6)).map(
                ([k, title, type]) => (
                  <label key={k}>
                    {title}
                    {type === 'number' && step === 2 && k !== 'passingYear' ? ' / 100' : ''}
                    {k === 'board' ? (
                      <select
                        required
                        value={examBoards.includes(String(values[k])) ? values[k] : ''}
                        onChange={(e) => set({ ...values, board: e.target.value })}
                      >
                        <option value="" disabled>
                          Select board
                        </option>
                        {examBoards.map((board) => (
                          <option key={board}>{board}</option>
                        ))}
                      </select>
                    ) : k === 'passingYear' ? (
                      <select
                        required
                        value={passingYears.includes(Number(values[k])) ? values[k] : ''}
                        onChange={(e) => set({ ...values, passingYear: Number(e.target.value) })}
                      >
                        <option value="" disabled>
                          Select passing year
                        </option>
                        {passingYears.map((year) => (
                          <option key={year}>{year}</option>
                        ))}
                      </select>
                    ) : step === 2 && type === 'number' ? (
                      <>
                        <input
                          required
                          inputMode="numeric"
                          pattern={markPattern}
                          title="Enter a mark from 00 to 100"
                          aria-invalid={values[k] !== '' && !validMark.test(String(values[k]))}
                          aria-describedby={
                            values[k] !== '' && !validMark.test(String(values[k]))
                              ? k + '-mark-error'
                              : undefined
                          }
                          value={values[k]}
                          onChange={(e) => set({ ...values, [k]: e.target.value })}
                        />
                        {values[k] !== '' && !validMark.test(String(values[k])) && (
                          <span id={k + '-mark-error'} className="ds-status ds-status-error">
                            Enter a mark from 00 to 100.
                          </span>
                        )}
                      </>
                    ) : (
                      <input
                        required={k !== 'guardianName'}
                        maxLength={step === 1 && type !== 'number' ? 100 : undefined}
                        type={type || 'text'}
                        minLength={k === 'name' ? 2 : 1}
                        disabled={!!s && k === 'email'}
                        min={type === 'number' ? (k === 'passingYear' ? 1950 : 0) : undefined}
                        max={
                          type === 'date'
                            ? new Date().toISOString().slice(0, 10)
                            : k === 'passingYear'
                              ? new Date().getFullYear() + 1
                              : k === 'annualIncome'
                                ? 999999999
                                : 100
                        }
                        pattern={
                          k === 'mobile'
                            ? '[0-9]{10}'
                            : step === 1 && type !== 'number'
                              ? '.*\\S.*'
                              : undefined
                        }
                        title={k === 'mobile' ? 'Enter 10 digits' : title}
                        value={values[k]}
                        onChange={(e) =>
                          set({
                            ...values,
                            [k]:
                              type === 'number' && e.target.value !== ''
                                ? Number(e.target.value)
                                : e.target.value,
                          })
                        }
                      />
                    )}
                  </label>
                ),
              )}
            </div>
            {step === 2 && (
              <p className="info">
                Maths + (Physics + Chemistry) / 2 <b> = {allMarksValid ? cutoff + ' / 200' : '-'}</b>
              </p>
            )}
          </>
        )}
        {step === 3 && (
          <>
            <h3>Choose four departments</h3>
            <p>Start with your first choice. Each department can appear once.</p>
            <div className="grid">
              {prefs.map((p, i) => (
                <label key={i}>
                  Preference {i + 1}
                  <select
                    required
                    value={p}
                    onChange={(e) => choose(prefs.map((v, j) => (j === i ? e.target.value : v)))}
                  >
                    <option value="">Select department</option>
                    {departments.map((d) => (
                      <option key={d} disabled={p !== d && prefs.includes(d)}>
                        {d}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
            </div>
            <p>AIDS stands for Artificial Intelligence and Data Science.</p>
          </>
        )}
        {step === 4 && <Details s={data} />}
        <div className="row between actions">
          {step > 0 ? (
            <button type="button" className="secondary" onClick={() => next(step - 1)}>
              Back
            </button>
          ) : (
            <span />
          )}
          <button className="primary" disabled={busy}>
            {step === 4 ? <Check size={17} /> : null}
            {step === 4
              ? s?.verification === 'Pending'
                ? 'Save changes'
                : 'Submit enquiry'
              : step === 3
                ? 'Review enquiry'
                : 'Continue'}
          </button>
        </div>
      </form>
    </section>
  )
}
