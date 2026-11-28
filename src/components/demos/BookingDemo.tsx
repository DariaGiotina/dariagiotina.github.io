import { useMemo, useState } from 'react'
import { ui } from '../../content/site'
import { useLang } from '../../i18n'
import { DemoFrame } from './Frame'

/* Mirrors the Art Club app's external booking flow (ExternalBooking.js): pick a hall and dates,
   the availability check includes a 1-day buffer around every booking, then book.
   Everything here runs in the browser with seeded data. */

const FEE_PER_DAY = 400 // EXTERNAL_FEE_PER_DAY in the app

const HALLS = [
  { id: 1, name: 'Grand Exhibition Hall', type: 'exhibition', capacity: 200 },
  { id: 2, name: 'Conference Room A', type: 'conference', capacity: 50 },
  { id: 3, name: 'Conference Room B', type: 'conference', capacity: 30 },
  { id: 4, name: 'Gallery Space', type: 'exhibition', capacity: 100 },
]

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

type Booking = { hall: number; start: number; end: number }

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
  const [busy, setBusy] = useState(false)
  const [booking, setBooking] = useState<Booking | null>(null)

  const states = hall ? dayStates(taken[hall], month.days) : null
  const dayCount = start && end ? end - start + 1 : 0
  const cost = dayCount * FEE_PER_DAY
  const available = states && start && end ? states.slice(start, end + 1).every((s) => s === 'available') : null
  const canBook = available === true && !busy

  function pickDay(d: number) {
    if (!start || end) { setStart(d); setEnd(null); return }
    if (d < start) { setStart(d); return }
    setEnd(d)
  }

  function book() {
    if (!canBook || !start || !end) return
    setBusy(true)
    setTimeout(() => {
      setTaken((p) => ({ ...p, [hall]: [...p[hall], [start, end]] }))
      setBooking({ hall, start, end })
      setBusy(false)
    }, 700)
  }

  function another() {
    setBooking(null); setStart(null); setEnd(null)
  }

  function reset() {
    setTaken(SEED); setHall(0); setStart(null); setEnd(null); setBooking(null)
  }

  const step = booking ? 2 : hall ? 1 : 0
  const hallOf = (id: number) => HALLS.find((h) => h.id === id)!

  return (
    <DemoFrame
      hint={t(ui.demoBookingHint)}
      tabs={[{ key: 'club', icon: '🎨', label: 'Book a Hall' }]}
      tab="club"
      url="localhost:3000/book"
      view={booking ? 'done' : 'book'}
      onReset={reset}
      steps={[t(ui.demoStepHall), t(ui.demoStepDates), t(ui.demoStepConfirm)]}
      step={step}
      caption={t(ui.demoCaption)}
    >
      <div className="bs">
        <div className="bs-ext">
          {!booking && (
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

              <button type="button" className="btn btn-primary w-100" disabled={!canBook} onClick={book}>
                {busy ? 'Booking...' : cost ? `Book Now (${cost} lei total)` : 'Book Now'}
              </button>
            </div>
          )}

          {booking && (
            <div className="bs-card text-center bs-pop">
              <h3 className="bs-h3 text-success">Booking Confirmed!</h3>
              <p><strong>{hallOf(booking.hall).name}</strong></p>
              <p className="text-muted">{fmt(booking.start, { day: 'numeric', month: 'long' })} – {fmt(booking.end, { day: 'numeric', month: 'long', year: 'numeric' })}</p>
              <p className="text-muted">Total cost: <strong>{(booking.end - booking.start + 1) * FEE_PER_DAY} lei</strong> ({booking.end - booking.start + 1} days × {FEE_PER_DAY}/day)</p>
              <p className="bs-tip">The day before and the day after are now buffer days for this hall. Try booking right next to it.</p>
              <div className="bs-btns">
                <button type="button" className="btn btn-outline-secondary" onClick={another}>Make Another Booking</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </DemoFrame>
  )
}
