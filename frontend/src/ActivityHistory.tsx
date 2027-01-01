import { useState } from 'react'
import { Icon } from './ims/Icon'
import type { EventRow } from './shared'

const categories = {
  Applications: { icon: 'file', tone: 'neutral' },
  Verification: { icon: 'approvals', tone: 'pending' },
  Exams: { icon: 'calendar', tone: 'neutral' },
  Seats: { icon: 'allocate', tone: 'success' },
  Access: { icon: 'lock', tone: 'neutral' },
  Other: { icon: 'history', tone: 'neutral' },
} as const

type Category = keyof typeof categories

function categoryOf(message: string): Category {
  if (/^(allocated|seat confirmed|added to (the )?waiting list)/i.test(message)) return 'Seats'
  if (/^(application verified|correction requested)/i.test(message)) return 'Verification'
  if (/^(enquiry|application updated)/i.test(message)) return 'Applications'
  if (/^(replacement login|computer approval|exam computer access)/i.test(message)) return 'Access'
  if (
    /^(saved question|removed question|published|saved draft|closed|started|exam submitted|deadline reached)/i.test(
      message,
    )
  )
    return 'Exams'
  return 'Other'
}

const dateFormat = new Intl.DateTimeFormat('en-IN', {
  dateStyle: 'long',
  timeZone: 'Asia/Kolkata',
})
const timeFormat = new Intl.DateTimeFormat('en-IN', {
  hour: 'numeric',
  minute: '2-digit',
  timeZone: 'Asia/Kolkata',
})

export function ActivityHistory({ events }: { events: EventRow[] }) {
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('All')
  const groups = new Map<string, { event: EventRow; category: Category }[]>()
  let count = 0
  const term = search.trim().toLowerCase()

  for (const event of events) {
    const kind = categoryOf(event.message)
    if (category !== 'All' && category !== kind) continue
    const reference = event.student ? 'CG-' + event.student : ''
    if (
      term &&
      ![event.message, event.actor, reference].some((value) => value?.toLowerCase().includes(term))
    )
      continue
    const date = dateFormat.format(new Date(event.created))
    const group = groups.get(date) ?? []
    group.push({ event, category: kind })
    groups.set(date, group)
    count++
  }

  return (
    <section className="panel activity-history">
      <h2>Admission history</h2>
      <div className="activity-filters">
        <label>
          Search activity
          <input
            type="search"
            placeholder="Action, person, or student ID"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </label>
        <label>
          Event type
          <select value={category} onChange={(event) => setCategory(event.target.value)}>
            <option value="All">All event types</option>
            {Object.keys(categories).map((kind) => (
              <option key={kind}>{kind}</option>
            ))}
          </select>
        </label>
        {(search || category !== 'All') && (
          <button
            type="button"
            className="secondary"
            onClick={() => {
              setSearch('')
              setCategory('All')
            }}
          >
            Clear filters
          </button>
        )}
      </div>
      <p role="status">
        {count} of {events.length} events
      </p>
      {!count && <p>{events.length ? 'No events match your filters.' : 'No admission activity yet.'}</p>}
      {[...groups].map(([date, items]) => (
        <section key={date} className="activity-day">
          <h3>{date}</h3>
          <ol>
            {items.map(({ event, category: kind }) => (
              <li key={event.id}>
                <time dateTime={event.created}>{timeFormat.format(new Date(event.created))} IST</time>
                <div>
                  <span className={'ds-status ds-status-' + categories[kind].tone}>
                    <Icon name={categories[kind].icon} />
                    {kind}
                  </span>
                  <strong>{event.message}</strong>
                  <small>
                    {event.actor || 'System'}
                    {event.student ? ' · CG-' + event.student : ''}
                  </small>
                </div>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </section>
  )
}
