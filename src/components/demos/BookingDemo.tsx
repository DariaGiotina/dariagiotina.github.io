import { useMemo, useState } from 'react'
import { ui } from '../../content/site'
import { useLang } from '../../i18n'
import { DemoFrame } from './Frame'

/* Mirrors the Art Club app's external booking flow (ExternalBooking.js): pick a hall and dates,
   the API checks availability including a 1-day buffer around every booking, then a temporary
   guest account is created. Everything here runs in the browser with seeded data. */

const FEE_PER_DAY = 400 // EXTERNAL_FEE_PER_DAY in the app

const HALLS = [
  { id: 1, name: 'Grand Exhibition Hall', type: 'exhibition', capacity: 200 },
  { id: 2, name: 'Conference Room A', type: 'conference', capacity: 50 },
  { id: 3, name: 'Conference Room B', type: 'conference', capacity: 30 },
  { id: 4, name: 'Gallery Space', type: 'exhibition', capacity: 100 },
]

const MEMBERS = ['Ioana Marin', 'Andrei Popa', 'Elena Dumitru']

type Range = [number, number]
const SEED: Record<number, Range[]> = {
  1: [[4, 6], [18, 21]],
  2: [[9, 10], [23, 24]],
  3: [[2, 3], [13, 16], [26, 27]],
  4: [[10, 12], [20, 20]],
}

type DayState = 'reserved' | 'buffer' | 'available'

function dayStates(ranges: Range[], days: number): DayState[] {
  const s: DayState[] = Array(days + 1).fill('available')
  for (const [a, b] of ranges) {
    for (const d of [a - 1, b + 1]) if (d >= 1 && d <= days && s[d] !== 'reserved') s[d] = 'buffer'
    for (let d = a; d <= b; d++) s[d] = 'reserved'
  }
  return s
}

const rand = (n: number, set = 'abcdefghjkmnpqrstuvwxyz23456789') => Array.from({ length: n }, () => set[Math.floor(Math.random() * set.length)]).join('')

type Booking = { hall: number; start: number; end: number; user: string; pass: string; name: string; invited: number }

export function BookingDemo() {
  const { t } = useLang()
  // demo month: always next month, so every date is in the future
  const month = useMemo(() => {
    const n = new Date()
    const first = new Date(n.getFullYear(), n.getMonth() + 1, 1)
    const days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate()
    const lead = (first.getDay() + 6) % 7 // Monday first
    return { first, days, lead }
  }, [])
  const fmt = (d: number, opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' }) =>
    new Date(month.first.getFullYear(), month.first.getMonth(), d).toLocaleDateString('en-GB', opts)
  const monthName = month.first.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })

  const [taken, setTaken] = useState<Record<number, Range[]>>(SEED)
  const [hall, setHall] = useState(0)
  const [start, setStart] = useState<number | null>(null)
  const [end, setEnd] = useState<number | null>(null)
  const [name, setName] = useState('Alex Ionescu')
  const [email, setEmail] = useState('alex@example.com')
  const [invited, setInvited] = useState<number[]>([])
  const [busy, setBusy] = useState(false)
  const [screen, setScreen] = useState<'book' | 'done' | 'dash'>('book')
  const [booking, setBooking] = useState<Booking | null>(null)
  const [unread, setUnread] = useState(1)
  const [bell, setBell] = useState(false)

  const states = hall ? dayStates(taken[hall], month.days) : null
  const dayCount = start && end ? end - start + 1 : 0
  const cost = dayCount * FEE_PER_DAY
  const available = states && start && end ? states.slice(start, end + 1).every((s) => s === 'available') : null
  const canBook = available === true && name.trim() && /.+@.+\..+/.test(email) && !busy

  function pickDay(d: number) {
    if (!start || end) { setStart(d); setEnd(null); return }
    if (d < start) { setStart(d); return }
    setEnd(d)
  }

  function book() {
    if (!canBook || !start || !end) return
    setBusy(true)
    setTimeout(() => {
      const b: Booking = { hall, start, end, user: `guest_${Math.floor(1000 + Math.random() * 9000)}`, pass: rand(10), name: name.trim(), invited: invited.length }
      setTaken((p) => ({ ...p, [hall]: [...p[hall], [start, end]] }))
      setBooking(b)
      setBusy(false)
      setUnread(1)
      setScreen('done')
    }, 700)
  }

  function another() {
    setScreen('book'); setStart(null); setEnd(null); setInvited([])
  }

  function reset() {
    setTaken(SEED); setHall(0); setStart(null); setEnd(null); setInvited([]); setBooking(null)
    setName('Alex Ionescu'); setEmail('alex@example.com'); setScreen('book'); setBell(false); setUnread(1)
  }

  const step = screen === 'dash' ? 3 : screen === 'done' ? 2 : start && end && hall ? 1 : 0
  const hallOf = (id: number) => HALLS.find((h) => h.id === id)!

  return (
    <DemoFrame
      hint={t(ui.demoBookingHint)}
      tabs={[{ key: 'club', icon: '🎨', label: screen === 'dash' ? 'Art Club Management' : 'Book a Hall' }]}
      tab="club"
      url={screen === 'dash' ? 'localhost:3000/' : 'localhost:3000/book'}
      view={screen}
      onReset={reset}
      steps={[t(ui.demoStepHall), t(ui.demoStepDates), t(ui.demoStepConfirm), t(ui.demoStepDash)]}
      step={step}
      caption={t(ui.demoCaption)}
    >
      <div className="bs">
        {screen !== 'dash' && (
          <div className="bs-ext">
            {screen === 'book' && (
              <div className="bs-card">
                <div className="text-center">
                  <h2 className="bs-h2">Book a Hall</h2>
                  <p className="text-muted">External visitor booking - {FEE_PER_DAY}/day</p>
                </div>

                <label className="form-label" htmlFor="bd-hall">Select Hall *</label>
                <select id="bd-hall" className="form-select" value={hall} onChange={(e) => { setHall(Number(e.target.value)); setStart(null); setEnd(null) }}>
                  <option value={0}>Choose a hall...</option>
                  {HALLS.map((h) => <option key={h.id} value={h.id}>{h.name} ({h.type}, capacity: {h.capacity})</option>)}
                </select>

                <div className="bs-dates">
                  <div className={`bs-cal ${hall ? '' : 'off'}`} aria-label={`Availability for ${monthName}`}>
                    <div className="bs-cal__head">{monthName}</div>
                    <div className="bs-cal__grid">
                      {['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map((w) => <b key={w}>{w}</b>)}
                      {Array.from({ length: month.lead }, (_, i) => <span key={`l${i}`} />)}
                      {Array.from({ length: month.days }, (_, i) => {
                        const d = i + 1
                        const st = states?.[d] ?? 'available'
                        const inSel = start && (end ? d >= start && d <= end : d === start)
                        return (
                          <button type="button" key={d} disabled={!hall}
                            className={`calendar-day ${hall ? st : ''} ${inSel ? 'sel' : ''}`}
                            aria-pressed={!!inSel} aria-label={`${fmt(d)}, ${hall ? st : 'choose a hall first'}`}
                            onClick={() => pickDay(d)}>{d}</button>
                        )
                      })}
                    </div>
                    <div className="bs-legend"><span className="reserved">Reserved</span><span className="buffer">Buffer</span><span className="available">Available</span></div>
                  </div>
                  <div className="bs-side">
                    <label className="form-label">Start Date *</label>
                    <div className="form-control ro">{start ? fmt(start, { day: '2-digit', month: '2-digit', year: 'numeric' }) : <span className="ph">dd/mm/yyyy</span>}</div>
                    <label className="form-label">End Date *</label>
                    <div className="form-control ro">{end ? fmt(end, { day: '2-digit', month: '2-digit', year: 'numeric' }) : <span className="ph">dd/mm/yyyy</span>}</div>
                    {!hall && <p className="bs-tip">Choose a hall, then click a start and an end day.</p>}
                    {hall > 0 && !end && <p className="bs-tip">{start ? 'Now click the last day.' : 'Click the first day of your event.'}</p>}
                    {available !== null && (
                      <div className={`alert ${available ? 'alert-success' : 'alert-danger'}`} role="status">
                        {available ? `Hall available! Estimated cost: ${cost} lei` : 'Hall is not available for the selected dates (including 1-day buffer).'}
                      </div>
                    )}
                  </div>
                </div>

                <hr />
                <div className="bs-row">
                  <div>
                    <label className="form-label" htmlFor="bd-name">Full Name *</label>
                    <input id="bd-name" className="form-control" value={name} onChange={(e) => setName(e.target.value)} />
                  </div>
                  <div>
                    <label className="form-label" htmlFor="bd-mail">Email *</label>
                    <input id="bd-mail" type="email" className="form-control" value={email} onChange={(e) => setEmail(e.target.value)} />
                  </div>
                </div>
                <label className="form-label">Invite Club Members <small className="text-muted">(optional)</small></label>
                <div className="bs-checks">
                  {MEMBERS.map((m, i) => (
                    <label key={m} className="form-check">
                      <input type="checkbox" checked={invited.includes(i)} onChange={() => setInvited((p) => (p.includes(i) ? p.filter((x) => x !== i) : [...p, i]))} />{m}
                    </label>
                  ))}
                </div>
                <button type="button" className="btn btn-primary w-100" disabled={!canBook} onClick={book}>
                  {busy ? 'Booking...' : `Book Now (${cost} lei total)`}
                </button>
                <p className="text-center bs-link">Club Member? Login here</p>
              </div>
            )}

            {screen === 'done' && booking && (
              <div className="bs-card text-center bs-pop">
                <h3 className="bs-h3 text-success">Booking Confirmed!</h3>
                <p className="text-muted">Total cost: <strong>{(booking.end - booking.start + 1) * FEE_PER_DAY} lei</strong> ({booking.end - booking.start + 1} days × {FEE_PER_DAY}/day)</p>
                <div className="alert alert-info text-start">
                  <h5>Your Guest Account</h5>
                  <p>A temporary account has been created so you can log in and manage your booking.</p>
                  <hr />
                  <p><strong>Username:</strong> <code>{booking.user}</code></p>
                  <p><strong>Password:</strong> <code>{booking.pass}</code></p>
                  <p className="text-danger"><small>Account expires: {fmt(booking.end + 1, { day: '2-digit', month: '2-digit', year: 'numeric' })} (day after event ends)</small></p>
                </div>
                <p className="text-muted small">Save these credentials — you can log in at the main login page.</p>
                <div className="bs-btns">
                  <button type="button" className="btn btn-primary" onClick={() => setScreen('dash')}>Go to Login</button>
                  <button type="button" className="btn btn-outline-secondary" onClick={another}>Make Another Booking</button>
                </div>
              </div>
            )}
          </div>
        )}

        {screen === 'dash' && booking && (
          <div className="bs-app">
            <nav className="bs-nav">
              <b>Art Club Management</b>
              <span className="bs-nav__links"><a className="on">Dashboard</a><a>Events</a></span>
              <span className="bs-nav__right">
                <span className="bs-drop">
                  <button type="button" className="btn btn-outline-light btn-sm" aria-expanded={bell} onClick={() => setBell((b) => !b)}>
                    Notifications{unread > 0 && <span className="badge">{unread}</span>}
                  </button>
                  {bell && (
                    <div className="bs-menu">
                      <div className="bs-menu__head"><span>Notifications</span>{unread > 0 && <button type="button" onClick={() => setUnread(0)}>Mark all read</button>}</div>
                      <div className={`bs-menu__item ${unread ? 'unread' : ''}`}>
                        <small>Your booking for {hallOf(booking.hall).name} ({fmt(booking.start)} – {fmt(booking.end)}) is confirmed.</small>
                        <small className="text-muted">just now</small>
                      </div>
                    </div>
                  )}
                </span>
                <span className="bs-user">{booking.user} (external)</span>
                <button type="button" className="btn btn-outline-light btn-sm" onClick={another}>Logout</button>
              </span>
            </nav>
            <div className="content-area">
              <h4>Welcome, {booking.name.split(' ')[0]}</h4>
              <p className="text-muted small">Guest account · expires {fmt(booking.end + 1, { day: 'numeric', month: 'long' })}</p>
              <div className="bs-stats">
                <div className="stat-card balance"><small>Booked days</small><b>{booking.end - booking.start + 1}</b></div>
                <div className="stat-card expense"><small>Total cost</small><b>{(booking.end - booking.start + 1) * FEE_PER_DAY} lei</b></div>
                <div className="stat-card members"><small>Invited members</small><b>{booking.invited}</b></div>
              </div>
              <div className="table-container">
                <table>
                  <thead><tr><th>Hall</th><th>Dates</th><th>Cost</th><th>Status</th></tr></thead>
                  <tbody>
                    <tr>
                      <td>{hallOf(booking.hall).name}</td>
                      <td>{fmt(booking.start)} – {fmt(booking.end)}</td>
                      <td>{(booking.end - booking.start + 1) * FEE_PER_DAY} lei</td>
                      <td><span className="badge bg-success">Confirmed</span></td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <p className="bs-tip">The day before and the day after your booking are now buffer days for this hall. Log out and try booking right next to it.</p>
            </div>
          </div>
        )}
      </div>
    </DemoFrame>
  )
}
