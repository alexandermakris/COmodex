// QuarterReview.jsx — the quarterly check-in (M7). Thirteen weeks, one
// room, one verdict. The desk head reads the quarter back to you from the
// real record — trades, barrels, tenders, travel, what the cast now thinks —
// and the sleeve widens, holds, or goes on watch. This is progression in
// COMMODEX: not points, authority.

import React, { useMemo } from 'react'
import { useStore } from '../../state/store.jsx'
import { pendingQuarter, quarterAssessment, QUARTER } from '../../engine/quarter.js'
import { getMandate } from '../../engine/mandate.js'
import { personFor } from '../../engine/people.js'
import { SERIF, SANS, INK, careerDate } from './CareerShell.jsx'
import { Tile } from './DeskHub.jsx'
import { sfx } from '../../utils/sound.js'

const GREEN = '#5FA463'

export default function QuarterReview({ onNav }) {
  const { state, dispatch } = useStore()
  const boundary = pendingQuarter(state)
  const assessment = useMemo(
    () => boundary != null ? quarterAssessment(state, boundary) : null,
  // eslint-disable-next-line react-hooks/exhaustive-deps
    [boundary])
  const deskHead = personFor(state, 'deskHead')

  if (boundary == null || !assessment) {
    return (
      <div className="absolute" style={{ left: 62, top: 206 }}>
        <div style={{ fontFamily: SANS, fontSize: 11, fontWeight: 700, letterSpacing: '0.26em',
          color: INK.gold }}>THE REVIEW ROOM</div>
        <div style={{ fontFamily: SERIF, fontSize: 34, color: INK.headline, marginTop: 6 }}>
          NOTHING ON THE CALENDAR
        </div>
        <div style={{ fontFamily: SERIF, fontSize: 16, color: INK.dim, marginTop: 16 }}>
          The next check-in comes when the quarter does.
        </div>
      </div>
    )
  }

  const q = QUARTER.OFFSETS.indexOf((boundary - 365) % 365) + 1
  const { grade, sleeveDelta, lines } = assessment
  const gradeColor = grade === 'WIDENED' ? INK.goldBright : grade === 'HELD' ? INK.gold : '#D98A80'

  const ack = () => {
    sfx.click()
    dispatch({ type: 'QUARTER_ACK', boundary, grade, sleeveDelta })
    dispatch({ type: 'LOG_PLAY', entry: { t: 'quarter', grade } })
    onNav('hub')
  }

  return (
    <>
      <div className="absolute" style={{ left: 62, top: 206 }}>
        <div style={{ fontFamily: SANS, fontSize: 11, fontWeight: 700, letterSpacing: '0.26em',
          color: INK.gold }}>
          QUARTERLY CHECK-IN · {careerDate(state, boundary).toUpperCase()}
        </div>
        <div style={{ fontFamily: SERIF, fontSize: 34, letterSpacing: '0.05em',
          color: INK.headline, marginTop: 6 }}>
          Q{q || '?'} — THIRTEEN WEEKS ON THE RECORD
        </div>
      </div>
      <div className="absolute" style={{ right: 62, top: 240, fontFamily: SANS, fontSize: 10.5,
        fontWeight: 600, letterSpacing: '0.18em', color: INK.dim }}>
        {(deskHead?.name || 'THE DESK HEAD').toUpperCase()} · FILE OPEN
      </div>

      {/* ── the record ── */}
      <Tile x={62} y={286} w={1030} h={686}>
        <div className="flex flex-col" style={{ height: '100%', padding: '26px 34px' }}>
          <div style={{ fontFamily: SANS, fontSize: 10.5, fontWeight: 700, letterSpacing: '0.24em',
            color: INK.gold }}>
            READ BACK TO YOU
          </div>
          <div style={{ marginTop: 8 }}>
            {lines.map(l => (
              <div key={l.label} className="flex items-center justify-between"
                style={{ padding: '17px 0', borderBottom: `1px solid ${INK.rule}` }}>
                <span style={{ fontFamily: SANS, fontSize: 11, fontWeight: 700,
                  letterSpacing: '0.2em', color: INK.gold, width: 170 }}>
                  {l.label}
                </span>
                <span style={{ fontFamily: SERIF, fontSize: 19, color: '#E5E0D6', flex: 1 }}>
                  {l.value}
                </span>
                {l.good ? (
                  <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
                    <circle cx="10" cy="10" r="8.5" stroke={GREEN} strokeWidth="1.6" fill="none" />
                    <path d="M6 10.4l2.8 2.8 5.2-6" stroke={GREEN} strokeWidth="1.6" fill="none" />
                  </svg>
                ) : (
                  <span className="rounded-full" style={{ width: 11, height: 11,
                    border: `1.5px solid ${INK.faint}` }} />
                )}
              </div>
            ))}
          </div>
          <div style={{ fontFamily: SERIF, fontSize: 15, color: INK.dim, lineHeight: '23px',
            marginTop: 'auto', maxWidth: 720 }}>
            "{grade === 'WIDENED'
              ? 'The record argues for itself. I am widening the sleeve — spend it like someone who wants it widened again.'
              : grade === 'HELD'
              ? 'A quarter, not a case. The sleeve holds. Give me a reason next time.'
              : 'I have seen quieter quarters, but not many. The sleeve holds and the file stays open on my desk.'}"
            <span style={{ fontFamily: SANS, fontSize: 10.5, letterSpacing: '0.16em',
              color: INK.faint }}> — {deskHead?.name || 'HEAD OF DESK'}</span>
          </div>
        </div>
      </Tile>

      {/* ── the verdict ── */}
      <Tile x={1108} y={286} w={508} h={686}>
        <div className="flex flex-col" style={{ height: '100%', padding: '26px 30px',
          borderTop: `2px solid ${gradeColor}` }}>
          <div style={{ fontFamily: SANS, fontSize: 10.5, fontWeight: 700, letterSpacing: '0.24em',
            color: INK.faint }}>
            THE VERDICT
          </div>
          <div style={{ fontFamily: SERIF, fontSize: 46, letterSpacing: '0.04em',
            color: gradeColor, marginTop: 12 }}>
            {grade === 'WIDENED' ? 'THE SLEEVE WIDENS' : grade === 'HELD' ? 'THE SLEEVE HOLDS' : 'ON WATCH'}
          </div>
          <div className="flex items-baseline" style={{ gap: 16, marginTop: 22 }}>
            <span style={{ fontFamily: SANS, fontSize: 10, fontWeight: 600, letterSpacing: '0.18em',
              color: INK.dim }}>YOUR BOOK</span>
            <span style={{ fontFamily: SERIF, fontSize: 26, color: '#EFEAE0' }}>
              ${(getMandate(state).bookSize || 0).toLocaleString('en-US')}
            </span>
            {sleeveDelta > 0 && (
              <span style={{ fontFamily: SERIF, fontSize: 20, color: GREEN }}>
                → ${((getMandate(state).bookSize || 0) + sleeveDelta).toLocaleString('en-US')}
              </span>
            )}
          </div>
          <div style={{ fontFamily: SERIF, fontSize: 14.5, color: INK.body, lineHeight: '22px',
            marginTop: 18 }}>
            {grade === 'WIDENED'
              ? 'More book is more rope: bigger positions, bigger windows, bigger consequences. The mentor still countersigns — from further away.'
              : 'Authority in this business is lent, not given. The way to more of it is on the other side of this door.'}
          </div>
          <button onClick={ack}
            className="w-full" style={{ fontFamily: SANS, fontSize: 12, fontWeight: 700,
              letterSpacing: '0.24em', padding: '16px 0', marginTop: 'auto', cursor: 'pointer',
              background: 'rgba(201,160,99,0.1)', border: `1px solid ${INK.gold}`,
              color: INK.goldBright }}>
            BACK TO THE DESK →
          </button>
        </div>
      </Tile>
    </>
  )
}
