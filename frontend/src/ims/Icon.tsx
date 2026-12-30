import { type ReactNode } from 'react'

/*
 * IMS icon set, extended from the mobile app's icons.
 * 24px grid, 1.7 stroke, one solid part that marks what the icon is about.
 * Simple actions (close, add, arrows) are line only.
 */

const solid = { className: 'ds-icon-solid', fill: 'currentColor' }
// Solid shape with a hole in it. No stroke, so the hole stays open at small sizes.
const cut = { ...solid, stroke: 'none', fillRule: 'evenodd' as const }

const box = (x: number, y: number, width: number, height: number, rx = 1.4) => (
  <rect x={x} y={y} width={width} height={height} rx={rx} />
)
const block = (x: number, y: number, width: number, height: number, rx = 1) => (
  <rect {...solid} x={x} y={y} width={width} height={height} rx={rx} />
)
const dot = (cx: number, cy: number, r: number) => <circle {...solid} cx={cx} cy={cy} r={r} />
const ring = (cx: number, cy: number, r: number) => <circle cx={cx} cy={cy} r={r} />

const calendarFrame = (
  <>
    {box(4, 5.5, 16, 15, 2)}
    <path d="M8 3.2v4M16 3.2v4M4 10.2h16" />
  </>
)
const sheet = <path d="M14 3.5H7a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-10z" />
const tray = <path d="M4 16v2.5a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V16" />

export const iconGroups = {
  Academic: {
    dashboard: (
      <>
        {box(4, 4, 6.5, 8.5)}
        {box(4, 16, 6.5, 4)}
        {box(13.5, 11.5, 6.5, 8.5)}
        {block(13.5, 4, 6.5, 4)}
      </>
    ),
    college: (
      <>
        <path d="M6 12.5v5M12 12.5v5M18 12.5v5M3.5 20.5h17" />
        <path {...solid} d="M12 4 20.5 9h-17z" />
      </>
    ),
    department: (
      <>
        <path d="M12 9v3M6 15.5V12h12v3.5" />
        {box(3, 15.5, 6, 5)}
        {box(15, 15.5, 6, 5)}
        {block(8.5, 3.5, 7, 5)}
      </>
    ),
    semester: (
      <>
        <path d="M3 20.5h5.5v-4H14v-4h7M17.8 12.5V3.5" />
        <path {...solid} d="M17.8 3.5h-7l1.9 2.6-1.9 2.6h7z" />
      </>
    ),
    regulation: (
      <>
        <path d="M18.5 20.5h-12a2 2 0 0 1-2-2v-13a2 2 0 0 1 2-2h12zM4.5 18.5a2 2 0 0 1 2-2h12" />
        <path {...solid} d="M10 3.5h4.5V11l-2.25-1.8L10 11z" />
      </>
    ),
    course: (
      <>
        <path d="M12 6.5C10 5 7 4.5 3.5 4.5V18c3.5 0 6.5.5 8.5 2" />
        <path {...solid} d="M12 6.5c2-1.5 5-2 8.5-2V18c-3.5 0-6.5.5-8.5 2z" />
      </>
    ),
    batch: (
      <>
        <path d="m3.5 12.2 8.5 4.3 8.5-4.3M3.5 16.4l8.5 4.3 8.5-4.3" />
        <path {...solid} d="m12 3.5 8.5 4.3-8.5 4.3-8.5-4.3z" />
      </>
    ),
    timetable: (
      <>
        {box(3.5, 4.5, 17, 15.5, 2)}
        <path d="M3.5 9.6h17M3.5 14.8h17M9.2 9.6V20M14.8 9.6V20" />
        {block(9.2, 9.6, 5.6, 5.2, 0)}
      </>
    ),
    attendance: (
      <>
        {box(4.5, 5, 15, 15.5, 2)}
        <path d="m8.6 13.6 2.5 2.5 4.5-5" />
        {block(8.6, 3, 6.8, 3.8)}
      </>
    ),
    shortage: (
      <>
        {box(8, 3, 6.2, 3.2, 0.9)}
        <path d="M8 4.8H6a2 2 0 0 0-2 2v11.7a2 2 0 0 0 2 2h3.2M14.2 4.8h2a2 2 0 0 1 2 2v1.4M7.2 11h5M7.2 14.5h3" />
        <path
          {...cut}
          d="M15.9 11.4Q16.7 9.9 17.5 11.4L21.6 19.3Q22.2 20.6 20.8 20.6H12.6Q11.2 20.6 11.8 19.3ZM16 14h1.4v3H16ZM16 18h1.4v1.4H16Z"
        />
      </>
    ),
    marks: (
      <>
        <path d="M10.5 20.5h-4a2 2 0 0 1-2-2v-13a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v4M8 8h6M8 12h3" />
        <path
          {...cut}
          d="M17 11.5a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM15.4 15.6l1.1 1.1 2.2-2.4 1.1 1-3.3 3.6-2.2-2.2z"
        />
      </>
    ),
    results: (
      <>
        <path d="M4 4v14.5a2 2 0 0 0 2 2h14.5M8 15l3.5-4 3 2.5 4-5.5" />
        {dot(18.8, 7, 1.8)}
      </>
    ),
    reports: (
      <>
        {box(4, 12, 4, 8.5, 1)}
        {box(16, 9, 4, 11.5, 1)}
        {block(10, 4, 4, 16.5)}
      </>
    ),
    cbcs: (
      <>
        <path d="M11.5 6h9M11.5 12h9M11.5 18h9" />
        {ring(5.5, 6, 1.9)}
        {dot(5.5, 12, 1.9)}
        {ring(5.5, 18, 1.9)}
      </>
    ),
    elective: (
      <>
        <path d="M10 19.5H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h11.5a2 2 0 0 1 2 2v4.5M8 8.5h7.5M8 12.3h2" />
        <path {...solid} d="m12.5 12.5 8 3-3.4 1.6-1.6 3.4z" />
      </>
    ),
    nptel: (
      <>
        {box(3, 4.5, 18, 12, 2)}
        <path d="M8 20.5h8M12 16.5v4" />
        <path {...solid} strokeWidth="1" d="M10.2 7.7v5.6l4.8-2.8z" />
      </>
    ),
    leave: (
      <>
        {ring(9, 7.5, 3.6)}
        <path d="M9 20.5H2.8a6.2 6.2 0 0 1 7-6.1" />
        <path
          {...cut}
          d="M16.8 11.2a5.2 5.2 0 1 0 0 10.4 5.2 5.2 0 0 0 0-10.4zM16 13.3h1.6v2.5h2.1v1.6H16z"
        />
      </>
    ),
    holiday: (
      <>
        <path d="M11 11.5 7.8 20.5M3.5 20.5h17" />
        <path {...solid} transform="rotate(20 11 11)" d="M3.5 11a7.5 7.5 0 0 1 15 0z" />
      </>
    ),
    calendar: (
      <>
        {calendarFrame}
        {block(12.8, 13.6, 4, 3.6)}
      </>
    ),
  },
  'People and access': {
    user: (
      <>
        <path d="M4.5 20.5a7.5 7.5 0 0 1 15 0z" />
        {dot(12, 7.5, 3.6)}
      </>
    ),
    student: (
      <>
        <path d="M6.5 12v4.2c1.5 1.4 3.4 2 5.5 2s4-.6 5.5-2V12M21 9.5v5.5" />
        <path {...solid} d="M12 4.5 21 9l-9 4.5L3 9z" />
      </>
    ),
    staff: (
      <>
        <path d="M10 4.5h9a1.5 1.5 0 0 1 1.5 1.5v8a1.5 1.5 0 0 1-1.5 1.5h-5M13 8.5h4M14 12h3" />
        {dot(6.5, 9.5, 2.2)}
        <path {...solid} d="M3 20.5v-2.5a3.5 3.5 0 0 1 7 0v2.5z" />
      </>
    ),
    ward: (
      <>
        {ring(9, 7.5, 3.4)}
        <path d="M12 20.5H3a6 6 0 0 1 9.6-4.8" />
        {dot(17.2, 12.5, 2)}
        <path {...solid} d="M13.8 20.5a3.4 3.4 0 0 1 6.8 0z" />
      </>
    ),
    tutor: (
      <>
        {ring(8.5, 10.5, 3.2)}
        <path d="M2.8 20.5a5.7 5.7 0 0 1 11.4 0z" />
        <path {...solid} d="M14.5 3.5h6.5v5h-3l-2 2v-2h-1.5z" />
      </>
    ),
    allocate: (
      <>
        <path d="M14 12h6.5M17.5 8.8l3.2 3.2-3.2 3.2" />
        {dot(7.5, 8, 2.8)}
        <path {...solid} d="M3 19.5v-1.5a4.5 4.5 0 0 1 9 0v1.5z" />
      </>
    ),
    roles: (
      <>
        <path d="M12 3 4.8 5.7v5.5c0 4.7 3 7.9 7.2 9.6 4.2-1.7 7.2-4.9 7.2-9.6V5.7z" />
        {dot(12, 9.5, 1.7)}
        <path {...solid} strokeWidth="1.2" d="M8.9 15.6a3.1 3.1 0 0 1 6.2 0z" />
      </>
    ),
    id: (
      <>
        {box(3, 5, 18, 14, 2)}
        <path d="M14.5 10h3.5M14.5 14h2.5" />
        {dot(8.6, 9.8, 1.5)}
        <path {...solid} strokeWidth="1.2" d="M5.9 15.3a2.7 2.7 0 0 1 5.4 0z" />
      </>
    ),
    approvals: (
      <path
        {...cut}
        d="M19.4 15.1A3.3 3.3 0 0 1 15.1 19.4A3.3 3.3 0 0 1 8.9 19.4A3.3 3.3 0 0 1 4.6 15.1A3.3 3.3 0 0 1 4.6 8.9A3.3 3.3 0 0 1 8.9 4.6A3.3 3.3 0 0 1 15.1 4.6A3.3 3.3 0 0 1 19.4 8.9A3.3 3.3 0 0 1 19.4 15.1zM8.9 11 11 13.1 15.1 8.7 16.5 10 11.1 15.9 7.5 12.4z"
      />
    ),
    lock: (
      <>
        <path d="M8 10V8a4 4 0 0 1 8 0v2" />
        {box(5, 10, 14, 10.5, 2)}
        {dot(12, 15.2, 1.1)}
      </>
    ),
  },
  'Records and achievements': {
    records: (
      <>
        <path d="M3.5 8.5V18a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2v-7.5a2 2 0 0 0-2-2z" />
        <path {...solid} d="M3.5 8.5v-2a2 2 0 0 1 2-2h4l2.5 4z" />
      </>
    ),
    certificate: (
      <>
        <path d="M12 16.5H5.5a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2V10M7.5 8.5h7M7.5 12h3.5" />
        {dot(17, 14.2, 2.4)}
        <path {...solid} strokeWidth="1.2" d="M15.2 16.5v5l1.8-1.2 1.8 1.2v-5z" />
      </>
    ),
    trophy: (
      <>
        <path d="M7.5 5.5H4.2c0 3 1.3 4.8 3.7 5.2M16.5 5.5h3.3c0 3-1.3 4.8-3.7 5.2M12 14v3.5M8 20.5h8" />
        <path {...solid} d="M7.5 3.5h9v6a4.5 4.5 0 0 1-9 0z" />
      </>
    ),
    scholarship: (
      <>
        <path d="M9.3 6.3h5.4M9.3 9h5.4M9.3 6.3h1.4a2.5 2.5 0 0 1 0 5H9.3" />
        {ring(12, 9.3, 6.3)}
        <path {...solid} d="m8.5 17.2-1 4.3 4.5-1.8 4.5 1.8-1-4.3a9 9 0 0 1-7 0z" />
      </>
    ),
    publication: (
      <>
        <path d="M17 19.5H5.5a2 2 0 0 1-2-2v-13H17zM17 9h3.5v8.5a2 2 0 0 1-2 2H17M7 13h6.5M7 16.2h6.5" />
        {block(7, 7.5, 6.5, 2.3, 0.5)}
      </>
    ),
    book: (
      <>
        {box(3.5, 4, 5, 16.5, 1)}
        {box(8.5, 4, 5, 16.5, 1)}
        <path {...solid} d="m15.2 5.5 2.9-.8 3.4 14.3-2.9.7z" />
      </>
    ),
    patent: (
      <>
        <path d="M9 16.5c0-2.3-3-3.3-3-7a6 6 0 0 1 12 0c0 3.7-3 4.7-3 7z" />
        {block(9.5, 19.3, 5, 1.6)}
      </>
    ),
    proposal: (
      <>
        <path d="M10 20.5H7a2 2 0 0 1-2-2v-13a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2V8M8.5 8h5M8.5 12h3" />
        <path {...solid} d="m13 17.5 5.5-5.5 2.5 2.5-5.5 5.5H13z" />
      </>
    ),
    agreement: (
      <>
        {sheet}
        <path d="M8.5 16.8c1.3-3 2.3-3 2.5-.8.9 1.3 1.7-.5 4.5 0" />
        <path {...solid} d="M14 3.5v5h5z" />
      </>
    ),
    project: (
      <>
        {box(3.5, 4.5, 17, 15.5, 2)}
        <path d="M15.5 8.5v3" />
        {block(7.7, 8.5, 2.2, 7.5, 0.6)}
        {block(14.2, 8.5, 2.2, 4, 0.6)}
      </>
    ),
    event: (
      <>
        <path d="M6 21V3.5" />
        <path {...solid} d="M6 4.5h13l-3 4 3 4H6z" />
      </>
    ),
    talk: (
      <>
        <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5v3M8.5 20.5h7" />
        {block(9.2, 3.5, 5.6, 10, 2.8)}
      </>
    ),
    funding: (
      <>
        <path d="M8.5 7.8h7M8.5 11h7M8.5 7.8h2a3.1 3.1 0 0 1 0 6.2h-2l4.8 3.5" />
        {ring(12, 12, 8.7)}
      </>
    ),
    resume: (
      <>
        {box(5, 3.5, 14, 17, 2)}
        <path d="M8.5 17.3h7" />
        {dot(12, 8, 1.4)}
        <path {...solid} strokeWidth="1.2" d="M9 13.7a3 3 0 0 1 6 0z" />
      </>
    ),
  },
  Placement: {
    placement: (
      <>
        {box(3, 8, 18, 12, 2)}
        <path d="M8.5 8V6a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v2M3 13.5h18" />
        {block(10, 12, 4, 3.4, 0.8)}
      </>
    ),
    company: (
      <>
        <path d="M5 20.5v-15a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v15M3 20.5h18M9 8.5h.5M14.5 8.5h.5M9 12h.5M14.5 12h.5" />
        {block(10, 16.5, 4, 4, 0.5)}
      </>
    ),
    drive: (
      <>
        <path d="M4 9.5v4.5a1 1 0 0 0 1 1h2.5l9.5 4V4.5l-9.5 4H5a1 1 0 0 0-1 1zM20.5 9.8v4" />
        <path {...solid} d="M7.5 15H11v5.5H9z" />
      </>
    ),
    internship: (
      <>
        {box(11.8, 12.2, 9.7, 8.3, 1.4)}
        <path d="M14.4 12.2v-1.4a1.4 1.4 0 0 1 1.4-1.4h1.7a1.4 1.4 0 0 1 1.4 1.4v1.4M11.8 16h9.7" />
        {dot(7, 6.6, 2.6)}
        <path {...solid} d="M2.6 20.5v-3.8a4.3 4.3 0 0 1 5.7-4v7.8z" />
      </>
    ),
    hackathon: (
      <>
        <path d="M5 15V6.5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2V15M10 8l-2 2 2 2M14 8l2 2-2 2" />
        {block(2.8, 16.8, 18.4, 2.7, 1.2)}
      </>
    ),
    coding: (
      <>
        <path d="m7.5 7.5-4.5 4.5 4.5 4.5M16.5 7.5l4.5 4.5-4.5 4.5" />
        <path {...solid} strokeWidth="1" d="M13 5h1.5L11 19H9.5z" />
      </>
    ),
    feedback: (
      <>
        <path d="M5.5 4h13a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H12l-4.5 3.8V17h-2a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z" />
        <path
          {...solid}
          strokeWidth="1"
          d="m12 6.8 1.2 2.4 2.6.4-1.9 1.8.5 2.6-2.4-1.2-2.4 1.2.5-2.6-1.9-1.8 2.6-.4z"
        />
      </>
    ),
  },
  Actions: {
    search: (
      <>
        {ring(10.5, 10.5, 6.5)}
        <path d="m15.3 15.3 5.2 5.2" />
      </>
    ),
    view: (
      <>
        <path d="M2.5 12C4.5 8 8 5.8 12 5.8S19.5 8 21.5 12c-2 4-5.5 6.2-9.5 6.2S4.5 16 2.5 12z" />
        {dot(12, 12, 2.2)}
      </>
    ),
    edit: (
      <>
        <path d="M4 20l1-4.5L16 4.5a2 2 0 0 1 2.8 0l.7.7a2 2 0 0 1 0 2.8L8.5 19z" />
        <path {...solid} d="m4 20 1-4.5L8.5 19z" />
      </>
    ),
    delete: (
      <>
        <path d="m5.8 7.5.9 11a2 2 0 0 0 2 2h6.6a2 2 0 0 0 2-2l.9-11M10 11.5v5M14 11.5v5M3.8 7h16.4" />
        {block(9, 3.5, 6, 3.5)}
      </>
    ),
    download: (
      <>
        {tray}
        <path d="M12 3.5V11" />
        <path {...solid} d="M8 10.5h8l-4 4.8z" />
      </>
    ),
    upload: (
      <>
        {tray}
        <path d="M12 15.5V8.5" />
        <path {...solid} d="M8 8.5h8l-4-4.8z" />
      </>
    ),
    excel: (
      <>
        <path d="M8 6V5.5a2 2 0 0 1 2-2h8.5a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H10a2 2 0 0 1-2-2V18M16 8.5h4.5M16 12h4.5M16 15.5h4.5" />
        <path
          {...cut}
          d="M4 7h8.5a1.5 1.5 0 0 1 1.5 1.5v7a1.5 1.5 0 0 1-1.5 1.5H4a1.5 1.5 0 0 1-1.5-1.5v-7A1.5 1.5 0 0 1 4 7zM5.3 9l1.9 3-1.9 3h1.8l1.1-1.8L9.3 15h1.9l-1.9-3 1.9-3H9.3l-1.1 1.8L7.1 9z"
        />
      </>
    ),
    file: (
      <>
        {sheet}
        <path {...solid} d="M14 3.5v5h5z" />
      </>
    ),
    filter: (
      <>
        <path d="M3.5 4.5h17L14 12.5v7l-4-2.5v-4.5z" />
        <path {...solid} d="M10 12.5h4v7L10 17z" />
      </>
    ),
    columns: (
      <>
        {box(3.5, 4.5, 17, 15, 2)}
        {block(9.2, 4.5, 5.6, 15, 0)}
      </>
    ),
    sort: <path d="M8 19V5M4.5 8.5 8 5l3.5 3.5M16 5v14M12.5 15.5 16 19l3.5-3.5" />,
    refresh: <path d="M20 12a8 8 0 1 1-2.5-5.8L20 8.5M20 4v4.5h-4.5" />,
    history: <path d="M4 12a8 8 0 1 0 2.5-5.8L4 8.5M4 4v4.5h4.5M12 8v4.3l2.8 1.7" />,
    save: (
      <>
        <path d="M4 6a2 2 0 0 1 2-2h10l4 4v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM8 4v4h6V4" />
        {block(8, 13.5, 8, 6.5, 0.5)}
      </>
    ),
    print: (
      <>
        <path d="M7 8.5v-5h10v5M7 17H5.5a2 2 0 0 1-2-2v-4.5a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2V15a2 2 0 0 1-2 2H17" />
        {block(7, 14, 10, 6.5, 0.5)}
      </>
    ),
    settings: (
      <>
        <path d="M3.5 7.5h8.5M18 7.5h2.5M3.5 16.5H6M12 16.5h8.5" />
        {dot(15, 7.5, 2.4)}
        {dot(9, 16.5, 2.4)}
      </>
    ),
    mail: (
      <>
        {box(3, 5, 18, 14, 2)}
        <path d="m3.8 6.5 8.2 6.5 8.2-6.5" />
      </>
    ),
    notification: (
      <>
        <path d="M6 16.5V10.5a6 6 0 0 1 12 0v6l1.5 1.5h-15z" />
        <path {...solid} strokeWidth="1.2" d="M9.8 20.2h4.4a2.2 2.2 0 0 1-4.4 0z" />
      </>
    ),
    external: (
      <path d="M10 5H6a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-4M14 4h6v6M20 4l-8.5 8.5" />
    ),
    palette: (
      <>
        <path d="M12 3.5a8.5 8.5 0 1 0 0 17c1.2 0 1.8-.8 1.8-1.7 0-1.3-1-1.5-1-2.6 0-1 .8-1.7 1.9-1.7h2.1a3.7 3.7 0 0 0 3.7-3.7c0-4.1-3.800-7.3-8.500-7.3z" />
        {dot(8, 11, 1.4)}
        {dot(11.5, 7.8, 1.4)}
        {dot(15.6, 9, 1.4)}
      </>
    ),
    logout: (
      <>
        <path d="M10.5 3.5H6a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h4.5M9.5 12h6" />
        <path {...solid} d="m15.5 8 4.8 4-4.8 4z" />
      </>
    ),
    add: <path strokeWidth="2" d="M12 5v14M5 12h14" />,
    remove: <path strokeWidth="2" d="M5 12h14" />,
    check: <path strokeWidth="2" d="m5 12.5 4.5 4.5L19 7.5" />,
    close: <path strokeWidth="2" d="m6 6 12 12M18 6 6 18" />,
    menu: <path strokeWidth="2" d="M4 6.5h16M4 12h16M4 17.5h16" />,
    left: <path strokeWidth="2" d="m14.5 6-6 6 6 6" />,
    right: <path strokeWidth="2" d="m9.5 6 6 6-6 6" />,
    up: <path strokeWidth="2" d="m6 14.5 6-6 6 6" />,
    down: <path strokeWidth="2" d="m6 9.5 6 6 6-6" />,
  },
  Status: {
    success: (
      <>
        {ring(12, 12, 8.7)}
        <path d="m8 12.3 2.8 2.8L16 9.5" />
      </>
    ),
    error: (
      <>
        {ring(12, 12, 8.7)}
        <path d="m9 9 6 6M15 9l-6 6" />
      </>
    ),
    warning: <path d="M12 4 21 19.5H3zM12 10v4.3M12 16.9v.1" />,
    info: (
      <>
        {ring(12, 12, 8.7)}
        <path d="M12 11.3v5M12 7.9V8" />
      </>
    ),
    help: (
      <>
        {ring(12, 12, 8.7)}
        <path d="M9.6 9.5a2.4 2.4 0 1 1 3.7 2c-.9.6-1.3 1-1.3 2M12 16.4v.1" />
      </>
    ),
    pending: (
      <>
        {ring(12, 12, 8.7)}
        <path d="M12 7.3V12l3.2 2" />
      </>
    ),
  },
}

const glyphs: Record<string, ReactNode> = Object.assign({}, ...Object.values(iconGroups))

// Decorative: the button or link around it carries the label.
export function Icon({
  name,
  size = 16,
  className = '',
}: {
  name: string
  size?: number
  className?: string
}) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`ds-icon ${className}`}
    >
      {glyphs[name]}
    </svg>
  )
}
