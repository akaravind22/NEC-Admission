import { useState, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import {
  LayoutDashboard,
  FileText,
  Users,
  BookOpen,
  CalendarDays,
  MonitorCheck,
  Trophy,
  Armchair,
  Clock,
  Activity,
  Bell,
  Menu,
  LogOut,
  RefreshCw,
  X,
} from 'lucide-react'
import '@fontsource-variable/inter/index.css'
import './style.css'
import { api, Brand, type Data } from './shared'
import { SignIn } from './Public'
import { StudentArea } from './Student'
import { StaffArea } from './Staff'
const icons = {
  Overview: LayoutDashboard,
  'My application': FileText,
  'Entrance exam': MonitorCheck,
  Results: Trophy,
  Notifications: Bell,
  Students: Users,
  'Question banks': BookOpen,
  Examinations: CalendarDays,
  Computers: MonitorCheck,
  'Rank list': Trophy,
  'Seat allocation': Armchair,
  'Waiting list': Clock,
  Activity,
}
function App() {
  const [data, setData] = useState<Data>(),
    [page, navigate] = useState('Overview'),
    [busy, setBusy] = useState(false),
    [error, fail] = useState(''),
    [loading, load] = useState(true),
    [menu, toggle] = useState(false)
  function go(next: string) {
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
            <X />
          </button>
        </div>
      )}
      {data && user ? (
        <div className="shell">
          <aside className={menu ? 'expanded' : ''}>
            <Brand />
            <nav>
              {pages.map((key) => {
                const Icon = icons[key]
                return (
                  <button key={key} className={page === key ? 'current' : ''} onClick={() => go(key)}>
                    <Icon />
                    {key}
                  </button>
                )
              })}
            </nav>
            <button
              className="logout"
              onClick={() =>
                run(async () => {
                  await api('logout', {})
                  setData(undefined)
                  go('Overview')
                })
              }
            >
              <LogOut />
              Sign out
            </button>
          </aside>
          {menu && (
            <button className="scrim" aria-label="Close navigation" onClick={() => toggle(false)} />
          )}
          <div className="workspace">
            <header>
              <button
                className="icon burger"
                aria-label="Menu"
                aria-expanded={menu}
                onClick={() => toggle(!menu)}
              >
                <Menu />
              </button>
              <span className="crumb">Admission portal &nbsp; / &nbsp; 2027–28</span>
              <div className="row">
                <button
                  className="icon"
                  disabled={busy}
                  aria-label="Refresh"
                  onClick={() => run(refresh)}
                >
                  <RefreshCw className={busy ? 'spin' : ''} size={18} />
                </button>
                <span className="avatar">{user.name.slice(0, 1)}</span>
                <div>
                  <strong>{user.name}</strong>
                  <small>{user.role}</small>
                </div>
              </div>
            </header>
            <main>
              <h1>{page === 'Overview' ? user.role + ' dashboard' : page}</h1>
              <Area key={student ? page : user.role} {...{ page, go, data, refresh, busy, run }} />
            </main>
          </div>
        </div>
      ) : (
        <SignIn {...{ run, busy, refresh }} />
      )}
    </>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
