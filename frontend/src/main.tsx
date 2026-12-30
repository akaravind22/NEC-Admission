import { useState, useEffect, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import { Icon } from './ims/Icon'
import '@fontsource-variable/archivo'
import './ims/design.css'
import './style.css'
import './ims/admission.css'
import { api, type Data } from './shared'
import { ConfirmationProvider } from './ims/Confirmation'
import { SignIn } from './Public'
import { StudentArea } from './Student'
import { StaffArea } from './Staff'
const icons = {
  Overview: 'dashboard',
  'My application': 'file',
  'Entrance exam': 'marks',
  Results: 'results',
  Notifications: 'notification',
  Students: 'student',
  'Question banks': 'book',
  Examinations: 'calendar',
  Computers: 'nptel',
  'Rank list': 'trophy',
  'Seat allocation': 'allocate',
  'Waiting list': 'pending',
  Activity: 'history',
}
function App() {
  const [data, setData] = useState<Data>(),
    [page, navigate] = useState('Overview'),
    [busy, setBusy] = useState(false),
    [error, fail] = useState(''),
    [loading, load] = useState(true),
    [menu, toggle] = useState(false),
    [openApplicationEditor, setOpenApplicationEditor] = useState(false),
    [collapsed, setCollapsed] = useState(false)
  const content = useRef<HTMLElement>(null)
  const signedIn = Boolean(data)
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const animation = content.current?.animate(
      [
        { opacity: 0, transform: 'translateY(6px)' },
        { opacity: 1, transform: 'translateY(0)' },
      ],
      { duration: 180, easing: 'ease-out' },
    )
    return () => animation?.cancel()
  }, [page, signedIn])

  function go(next: string, editApplication = false) {
    setOpenApplicationEditor(editApplication)
    navigate(next)
    toggle(false)
    fail('')
    window.scrollTo(0, 0)
  }
  async function refresh() {
    try {
      setData(await api('dashboard'))
    } catch (e) {
      if ((e as any).status === 401) {
        setData(undefined)
        go('Overview')
      } else throw e
    }
  }
  async function run(task: () => Promise<unknown>) {
    setBusy(true)
    fail('')
    try {
      await task()
    } catch (e) {
      fail((e as Error).message)
      if ((e as any).status === 401 && data) setData(undefined)
    } finally {
      setBusy(false)
    }
  }
  useEffect(() => {
    run(refresh).finally(() => load(false))
  }, [])
  useEffect(() => {
    if (!data || data.user.role === 'Student') return
    const timer = setInterval(() => {
      if (!document.hidden) refresh().catch(() => fail('Refresh failed. Check your connection.'))
    }, 15000)
    return () => clearInterval(timer)
  }, [data?.user.role])
  if (loading) return <div className="loading">Opening admission portal…</div>
  const user = data?.user,
    student = user?.role === 'Student'
  const pages: (keyof typeof icons)[] = student
    ? ['Overview', 'My application', 'Entrance exam', 'Results', 'Notifications']
    : user?.role === 'Admin'
      ? ['Overview', 'Students', 'Question banks', 'Examinations', 'Computers', 'Rank list', 'Activity']
      : [
          'Overview',
          'Students',
          'Examinations',
          'Rank list',
          'Seat allocation',
          'Waiting list',
          'Activity',
        ]
  const Area = student ? StudentArea : StaffArea
  return (
    <>
      {error && (
        <div className="toast row" role="alert">
          {error}
          <button className="icon" aria-label="Dismiss" onClick={() => fail('')}>
            <Icon name="close" />
          </button>
        </div>
      )}
      {data && user ? (
        <div className="shell" data-collapsed={collapsed}>
          <aside className="ds-menu" data-open={menu} data-collapsed={collapsed} id="admission-menu">
            <div className="ds-menu-head">
              <div className="ds-menu-profile">
                <span className="ds-avatar">{user.name.slice(0, 1)}</span>
                <div className="ds-menu-person">
                  <strong className="ds-menu-name">{user.name}</strong>
                  <small className="ds-menu-role">{user.role}</small>
                </div>
              </div>
              <button
                className="ds-menu-toggle ds-menu-collapse"
                aria-label={collapsed ? 'Expand navigation' : 'Collapse navigation'}
                onClick={() => setCollapsed(!collapsed)}
              >
                <Icon name={collapsed ? 'right' : 'left'} />
              </button>
              <button
                className="ds-menu-toggle ds-menu-close"
                aria-label="Close menu"
                onClick={() => toggle(false)}
              >
                <Icon name="close" />
              </button>
            </div>
            <nav className="ds-menu-nav" aria-label="Admission navigation">
              {pages.map((key) => {
                return (
                  <button
                    key={key}
                    className="ds-menu-item"
                    aria-label={key}
                    aria-current={page === key ? 'page' : undefined}
                    onClick={() => go(key)}
                  >
                    <Icon name={icons[key]} size={20} />
                    <span>{key}</span>
                  </button>
                )
              })}
            </nav>
            <button
              className="ds-menu-item signout"
              aria-label="Sign out"
              onClick={() =>
                run(async () => {
                  await api('logout', {})
                  setData(undefined)
                  go('Overview')
                })
              }
            >
              <Icon name="logout" size={20} />
              <span>Sign out</span>
            </button>
          </aside>
          {menu && (
            <button className="scrim" aria-label="Close navigation" onClick={() => toggle(false)} />
          )}
          <div className="workspace">
            <header className="ds-masthead">
              <button
                className="icon burger"
                aria-label="Menu"
                aria-expanded={menu}
                aria-controls="admission-menu"
                onClick={() => toggle(!menu)}
              >
                <Icon name="menu" size={22} />
              </button>
              <div className="masthead-title">
                <small>Admission portal</small>
                <h1 className="ds-title">{page === 'Overview' ? user.role + ' dashboard' : page}</h1>
              </div>
              <div className="row">
                <button
                  className="icon"
                  disabled={busy}
                  aria-label="Refresh"
                  onClick={() => run(refresh)}
                >
                  <Icon name="refresh" className={busy ? 'spin' : ''} size={20} />
                </button>
              </div>
            </header>
            <main id="admission-content" ref={content}>
              <Area
                key={student ? page : user.role}
                {...{ page, go, data, refresh, busy, run, openApplicationEditor }}
              />
            </main>
          </div>
        </div>
      ) : (
        <SignIn {...{ run, busy, refresh }} />
      )}
    </>
  )
}
createRoot(document.getElementById('root')!).render(
  <div className="ds">
    <ConfirmationProvider>
      <App />
    </ConfirmationProvider>
  </div>,
)
