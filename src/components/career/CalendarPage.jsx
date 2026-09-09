// CalendarPage.jsx — the desk calendar, per the approved design: the
// current month as a grid of real catalysts, a day-detail side panel with
// the icon legend, and ADVANCE TO DATE — which sims quiet days one by one
// and stops the moment a day needs the player (engine/advance.js).
//
// Every marker is derived: eventsFiringOn() per day for scheduled
// catalysts, plus the fixed rhythm (Friday desk reviews, the annual
// review at the year boundary).

import React, { useMemo, useState } from 'react'
import { useStore } from '../../state/store.jsx'
import { calendarFor, eventsFiringOn } from '../../state/calendar.js'
import { firmById } from '../../data/firms.js'
import { SERIF, SANS, INK, eraBaseYear } from './CareerShell.jsx'
import { Tile } from './DeskHub.jsx'
import { sfx } from '../../utils/sound.js'

const MONTHS = ['JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE', 'JULY', 'AUGUST',
  'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER']
const MON_SHORT = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC']
const DOW = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT']

// Marker icon per event, by title. The legend below mirrors these.
function kindFor(title = '') {
  if (/inventor|storage|stock|EIA/i.test(title)) return 'inventory'
  if (/OPEC/i.test(title)) return 'opec'
  if (/rate|FOMC|ECB|BoE|bank/i.test(title)) return 'bank'
  if (/jobs|payroll|PMI|CPI|GDP|WASDE|report|data/i.test(title)) return 'macro'
  return 'review'
}

function Icon({ kind, size = 20, color = INK.gold }) {
  const s = { stroke: color, strokeWidth: 1.5, fill: 'none' }
  return (
    <svg width={size} height={size} viewBox="0 0 22 22" aria-hidden="true">
      {kind === 'inventory' && <>
        <ellipse cx="11" cy="5.5" rx="6.5" ry="2.6" {...s} />
        <path d="M4.5 5.5v11c0 1.4 2.9 2.6 6.5 2.6s6.5-1.2 6.5-2.6v-11M4.5 11c0 1.4 2.9 2.6 6.5 2.6s6.5-1.2 6.5-2.6" {...s} />
      </>}
      {kind === 'opec' && <>
        <circle cx="11" cy="6" r="2.6" {...s} /><circle cx="5.5" cy="14" r="2.6" {...s} />
        <circle cx="16.5" cy="14" r="2.6" {...s} />
        <path d="M9.5 8.2L7 11.8M12.5 8.2l2.5 3.6M8.1 14h5.8" {...s} />
      </>}
      {kind === 'bank' && <>
        <path d="M2.5 8.5L11 3l8.5 5.5M4 8.5h14M5.5 8.5V16M9.2 8.5V16M12.8 8.5V16M16.5 8.5V16M3.5 16h15v2.5h-15z" {...s} />
      </>}
      {kind === 'macro' && <>
        <path d="M4 18V11M9 18V5M14 18v-8M19 18v-4" {...s} strokeWidth="2" />
      </>}
      {kind === 'review' && <>
        <rect x="3" y="3.5" width="16" height="15" {...s} />
        <path d="M6 14l3.5-4 2.5 2 4-5" {...s} />
      </>}
      {kind === 'quarter' && <>
        <circle cx="11" cy="11" r="8" {...s} />
        <path d="M11 5.5V11l3.8 2.6" {...s} />
      </>}
      {kind === 'promotion' && <>
        <circle cx="11" cy="7" r="3.4" {...s} />
        <path d="M4 19c0-4.4 3.1-7 7-7s7 2.6 7 7" {...s} />
      </>}
      {kind === 'holiday' && <>
        <rect x="3" y="4.5" width="16" height="14" {...s} />
        <path d="M3 9h16M7.5 2.5v4M14.5 2.5v4" {...s} />
      </>}
    </svg>
  )
}

const LEGEND = [
  ['inventory', 'INVENTORY REPORT'], ['opec', 'OPEC MEETING'],
  ['bank', 'CENTRAL BANK DECISION'], ['macro', 'MACRO DATA RELEASE'],
  ['review', 'DESK REVIEW'], ['quarter', 'QUARTER END'],
  ['promotion', 'PROMOTION REVIEW'],
]

export default function CalendarPage({ onNav, onAdvanceTo, advancing }) {
  const { state } = useStore()
  const firm = firmById?.(state.firmId)
  const today = state.dayIndex || 0
  const cal = calendarFor(today)
  const [selected, setSelected] = useState(today)

  // The month grid: absolute day of the 1st, leading/trailing spill dimmed.
  const firstAbs = today - (cal.day - 1)
  const firstDow = calendarFor(firstAbs).dayOfWeek
  const daysInMonth = useMemo(() => {
    let n = 0
    while (calendarFor(firstAbs + n).month === cal.month && n < 32) n += 1
    return n
  }, [firstAbs, cal.month])
  const rows = Math.ceil((firstDow + daysInMonth) / 7)

  // One derived marker per day (first firing event wins the cell label);
  // the annual review marks the year boundary.
  const markerFor = useMemo(() => (abs) => {
    const evs = eventsFiringOn(state, abs) || []
    if (evs.length) return { kind: kindFor(evs[0].title), label: evs[0].title, events: evs }
    // Year boundaries from year two on — day 365 is the career's first day.
    if (abs % 365 === 0 && abs > 365) {
      return { kind: 'promotion', label: 'Annual Review', events: [] }
    }
    return null
  }, [state])

  const selCal = calendarFor(selected)
  const selMarker = markerFor(selected)
  const selEvents = (eventsFiringOn(state, selected) || []).map(e => e.title)
  if (selected % 365 === 0 && selected > 365) selEvents.push('Annual Review')
  if (selCal.dayOfWeek === 5) selEvents.push('Weekly Desk Review')

  const year = eraBaseYear(state) + cal.year
  const canAdvance = selected > today && !advancing

  const GRID_X = 26, GRID_TOP = 158
  const CW = (1134 - GRID_X * 2) / 7
  const CH = rows > 5 ? 78 : 94

  const cell = (abs, inMonth, i) => {
    const d = calendarFor(abs)
    const m = inMonth ? markerFor(abs) : null
    const isToday = abs === today
    const isSel = abs === selected
    return (
      <button key={i} onClick={inMonth ? () => { sfx.click(); setSelected(abs) } : undefined}
        className="absolute text-left"
        style={{ left: GRID_X + (i % 7) * CW, top: GRID_TOP + Math.floor(i / 7) * CH,
          width: CW - 4, height: CH - 4,
          background: isSel ? 'rgba(201,160,99,0.10)' : 'transparent',
          border: isToday ? `1.5px solid ${INK.gold}` : `1px solid ${INK.rule}`,
          cursor: inMonth ? 'pointer' : 'default', padding: 0 }}>
        <div className="absolute inset-0">
          <span className="absolute" style={{ left: 9, top: 5, fontFamily: SERIF, fontSize: 18,
            color: inMonth ? (isToday ? INK.goldBright : '#D8D3C9') : INK.faint }}>
            {d.day}
            {isToday && <span style={{ display: 'block', width: 20, height: 2,
              background: INK.gold, marginTop: 2 }} />}
          </span>
          {m && (
            <span className="absolute flex flex-col items-center" style={{ left: 4, right: 4,
              bottom: 6, gap: 3 }}>
              <Icon kind={m.kind} size={17} />
              <span style={{ fontFamily: SANS, fontSize: 7.5, fontWeight: 700,
                letterSpacing: '0.08em', color: '#C9C4BA', textAlign: 'center',
                lineHeight: '9px', maxHeight: 18, overflow: 'hidden' }}>
                {m.label.toUpperCase()}
              </span>
            </span>
          )}
        </div>
      </button>
    )
  }

  const cells = []
  for (let i = 0; i < rows * 7; i += 1) {
    const abs = firstAbs + (i - firstDow)
    cells.push(cell(abs, i >= firstDow && i < firstDow + daysInMonth, i))
  }

  return (
    <>
      {/* ── the month ── */}
      <Tile x={62} y={228} w={1134} h={680}>
        <div style={{ padding: '18px 26px 0', textAlign: 'center', fontFamily: SERIF, fontSize: 27,
          letterSpacing: '0.14em', color: INK.headline }}>
          CALENDAR
        </div>
        <div className="absolute flex items-center" style={{ left: 26, right: 26, top: 66, height: 34,
          background: 'linear-gradient(90deg, rgba(201,160,99,0.16) 0%, rgba(201,160,99,0.03) 70%)',
          border: `1px solid ${INK.panelBorder}`, paddingLeft: 16 }}>
          <span style={{ fontFamily: SERIF, fontSize: 17, letterSpacing: '0.12em',
            color: INK.goldBright }}>
            {MONTHS[cal.month]} {year}
          </span>
        </div>
        <div className="absolute flex" style={{ left: GRID_X, right: GRID_X, top: 116 }}>
          {DOW.map(d => (
            <span key={d} style={{ width: CW, fontFamily: SANS, fontSize: 11, fontWeight: 600,
              letterSpacing: '0.22em', color: INK.dim, textAlign: 'center' }}>{d}</span>
          ))}
        </div>
        {cells}
        <div className="absolute flex items-center" style={{ left: 26, bottom: 14, gap: 14 }}>
          <button onClick={canAdvance ? () => { sfx.click(); onAdvanceTo(selected) } : undefined}
            style={{ fontFamily: SANS, fontSize: 11, fontWeight: 600, letterSpacing: '0.16em',
              color: canAdvance ? '#14110C' : INK.faint,
              background: canAdvance ? INK.gold : 'transparent',
              border: `1px solid ${canAdvance ? INK.gold : INK.panelBorder}`,
              padding: '8px 18px', cursor: canAdvance ? 'pointer' : 'default' }}>
            {advancing ? 'ADVANCING…' : 'ADVANCE TO DATE →'}
          </button>
          {advancing && (
            <span style={{ fontFamily: SANS, fontSize: 11, letterSpacing: '0.1em', color: INK.dim }}>
              Stops at anything that needs you.
            </span>
          )}
        </div>
      </Tile>

      {/* ── day detail + legend ── */}
      <Tile x={1212} y={228} w={404} h={680}>
        <div className="absolute inset-0" style={{ clipPath:
          'polygon(0 0, calc(100% - 26px) 0, 100% 26px, 100% 100%, 0 100%)',
          border: `1px solid ${INK.panelBorder}` }} />
        <div style={{ padding: '26px 30px 0', textAlign: 'center' }}>
          <div style={{ fontFamily: SERIF, fontSize: 20, letterSpacing: '0.1em', color: INK.headline }}>
            {(state.startingDesk || (firm?.specialtyLabel ? `${firm.specialtyLabel} Desk` : 'Trading Desk')).toUpperCase()} CALENDAR
          </div>
          <div style={{ fontFamily: SERIF, fontSize: 25, letterSpacing: '0.08em', color: '#EDE8DE',
            marginTop: 34 }}>
            {String(selCal.day).padStart(2, '0')} {MON_SHORT[selCal.month]} {eraBaseYear(state) + selCal.year}
          </div>
          <div style={{ width: 40, height: 2, background: INK.gold, margin: '12px auto 0' }} />
          <div style={{ marginTop: 22, minHeight: 66 }}>
            {selEvents.length === 0 && (
              <div style={{ fontFamily: SANS, fontSize: 14, fontWeight: 600, letterSpacing: '0.22em',
                color: '#D8D3C9' }}>NO CATALYST TODAY</div>
            )}
            {selEvents.map(t => (
              <div key={t} className="flex items-center justify-center" style={{ gap: 9, marginTop: 7 }}>
                <Icon kind={kindFor(t)} size={16} />
                <span style={{ fontFamily: SANS, fontSize: 12.5, fontWeight: 600,
                  letterSpacing: '0.14em', color: '#D8D3C9' }}>{t.toUpperCase()}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="absolute" style={{ left: 34, right: 34, top: 300 }}>
          <div style={{ height: 1, background: INK.rule, marginBottom: 22 }} />
          {LEGEND.map(([k, label]) => (
            <div key={k} className="flex items-center" style={{ gap: 14, marginBottom: 17 }}>
              <Icon kind={k} size={19} />
              <span style={{ fontFamily: SANS, fontSize: 12, fontWeight: 600,
                letterSpacing: '0.16em', color: INK.body }}>{label}</span>
            </div>
          ))}
        </div>
      </Tile>
    </>
  )
}
