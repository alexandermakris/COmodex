// TripPage.jsx — THE TRAVEL DESK (M6). Where the career physically goes.
// Deliberately NOT another desk panel: an establishing shot — horizon
// gradient, a skyline of steel drawn in thin gold, the place name set huge —
// so being at Cushing feels different from reading about it. The data layer
// underneath still speaks firm-intel: while you are on the ground, the
// source under every number becomes YOUR OWN EYES.

import React from 'react'
import { useStore } from '../../state/store.jsx'
import { latestTrip, TRIPS } from '../../engine/trips.js'
import { intelView } from '../../engine/firmIntel.js'
import { personFor } from '../../engine/people.js'
import { SERIF, SANS, INK, careerDate } from './CareerShell.jsx'
import { fmtRange, ConfidenceDots, ageLabel } from './IntelShared.jsx'
import { sfx } from '../../utils/sound.js'

// Thin-gold silhouettes: tank farm for Cushing, dock cranes for the Gulf.
function Skyline({ kind, w = 1554 }) {
  const s = { stroke: 'rgba(201,160,99,0.4)', strokeWidth: 1.2, fill: 'none' }
  return (
    <svg className="absolute pointer-events-none" style={{ left: 62, bottom: 0 }}
      width={w} height={150} viewBox={`0 0 ${w} 150`} aria-hidden="true">
      <path d={`M0 149 H${w}`} stroke="rgba(201,160,99,0.5)" strokeWidth="1" />
      {kind === 'cushing'
        ? Array.from({ length: 11 }, (_, i) => {
            const x = 40 + i * 145, rw = 92 + (i % 3) * 16, h = 52 + (i % 4) * 12
            return <g key={i}>
              <rect x={x} y={149 - h} width={rw} height={h} {...s} />
              <ellipse cx={x + rw / 2} cy={149 - h} rx={rw / 2} ry={7} {...s} />
              <path d={`M${x + 6} ${149 - h + 8} v${h - 12}`} stroke="rgba(201,160,99,0.16)" strokeWidth="1" />
            </g>
          })
        : Array.from({ length: 6 }, (_, i) => {
            const x = 80 + i * 250
            return <g key={i}>
              <path d={`M${x} 149V54h10v95M${x + 5} 54l86 22M${x + 88} 74v18`} {...s} />
              <path d={`M${x - 22} 149V119h54v30`} {...s} />
              {i % 2 === 0 && <path d={`M${x + 130} 149v-26h72v26M${x + 130} 133h72`} {...s} />}
            </g>
          })}
    </svg>
  )
}

function Btn({ children, primary = false, onClick }) {
  return (
    <button onClick={() => { sfx.click(); onClick() }}
      style={{ fontFamily: SANS, fontSize: 12, fontWeight: 700, letterSpacing: '0.22em',
        padding: '15px 28px', cursor: 'pointer',
        background: primary ? 'rgba(201,160,99,0.1)' : 'transparent',
        border: `1px solid ${primary ? INK.gold : INK.panelBorder}`,
        color: primary ? INK.goldBright : INK.dim }}>
      {children}
    </button>
  )
}

export default function TripPage({ onNav }) {
  const { state, dispatch } = useStore()
  const t = latestTrip(state)
  const view = intelView(state)

  if (!t) {
    return (
      <div className="absolute" style={{ left: 62, top: 206 }}>
        <div style={{ fontFamily: SANS, fontSize: 11, fontWeight: 700, letterSpacing: '0.26em',
          color: INK.gold }}>THE TRAVEL DESK</div>
        <div style={{ fontFamily: SERIF, fontSize: 34, color: INK.headline, marginTop: 6 }}>
          NOWHERE TO BE — YET
        </div>
        <div style={{ fontFamily: SERIF, fontSize: 16, color: INK.dim, marginTop: 16, maxWidth: 520 }}>
          The firm sends people it can use out there. Prove yourself on the desk and
          somebody puts your name on a seat.
        </div>
      </div>
    )
  }

  const spec = t.kind === 'site' ? TRIPS.SITE : TRIPS.ASSIGN
  const node = t.node
  const nodeMeta = view?.nodes?.[node]
  const invited = t.status === 'invited'
  const onSite = t.status === 'onSite'
  const done = t.status === 'complete'
  const terminalOp = personFor(state, 'terminalOp')
  const host = t.kind === 'site' ? personFor(state, 'mentor') : personFor(state, 'ops')

  const chip = invited ? `SEAT HELD — LEAVES ${careerDate(state, t.startDay).toUpperCase()}`
    : t.status === 'accepted' ? 'BAGS PACKED'
    : onSite ? `ON THE GROUND · DAY ${Math.max(1, state.dayIndex - t.startDay + 1)} OF ${spec.days}`
    : done ? 'HOME — CHANGED'
    : t.status === 'declined' ? 'REGRETS SENT' : 'THE SEAT LEFT EMPTY'

  return (
    <>
      {/* ── the establishing shot: horizon, steel, the place set huge ── */}
      <div className="absolute pointer-events-none" style={{ left: 0, top: 0, width: 1672, height: 941,
        background: onSite || done
          ? 'radial-gradient(ellipse 90% 55% at 50% 108%, rgba(201,160,99,0.16), transparent 62%)'
          : 'radial-gradient(ellipse 80% 45% at 50% 112%, rgba(201,160,99,0.08), transparent 60%)' }} />
      <Skyline kind={t.kind === 'site' ? 'cushing' : 'usgc'} />

      <div className="absolute" style={{ left: 62, top: 206 }}>
        <div style={{ fontFamily: SANS, fontSize: 11, fontWeight: 700, letterSpacing: '0.26em',
          color: INK.gold }}>
          {t.kind === 'site' ? 'SITE VISIT · STORAGE WALKROUND' : 'OPS SECONDMENT · TWO WEEKS'}
        </div>
        <div style={{ fontFamily: SERIF, fontSize: 58, letterSpacing: '0.06em',
          color: onSite || done ? '#F0EBE1' : INK.headline, marginTop: 8, lineHeight: 1 }}>
          {t.place.toUpperCase()}
        </div>
      </div>
      <div className="absolute" style={{ right: 62, top: 236 }}>
        <span style={{ fontFamily: SANS, fontSize: 10.5, fontWeight: 700, letterSpacing: '0.2em',
          padding: '6px 14px', border: `1px solid ${onSite ? INK.gold : INK.panelBorder}`,
          color: onSite ? INK.goldBright : INK.body,
          background: onSite ? 'rgba(201,160,99,0.1)' : 'transparent' }}>
          {chip}
        </span>
      </div>

      {/* ── the letter / the ground ── */}
      <div className="absolute" style={{ left: 62, top: 340, width: 900 }}>
        {invited ? (
          <>
            <div style={{ fontFamily: SERIF, fontSize: 17, color: INK.body, lineHeight: '27px' }}>
              {t.events[0]?.text}
            </div>
            <div style={{ fontFamily: SANS, fontSize: 11, fontWeight: 600, letterSpacing: '0.16em',
              color: INK.dim, marginTop: 18 }}>
              {careerDate(state, t.startDay).toUpperCase()} — {careerDate(state, t.endDay).toUpperCase()}
              {' '}· {spec.days} DAYS · THE DESK COVERS YOUR BOOK
            </div>
            <div className="flex" style={{ gap: 12, marginTop: 26 }}>
              <Btn primary onClick={() => dispatch({ type: 'TRIP_ACCEPT' })}>TAKE THE SEAT →</Btn>
              <Btn onClick={() => dispatch({ type: 'TRIP_DECLINE' })}>SEND REGRETS</Btn>
            </div>
          </>
        ) : (
          <div>
            {[...t.events].reverse().slice(0, done ? 3 : 4).map((e, i) => (
              <div key={`${e.day}-${i}`} className="flex" style={{ gap: 18, padding: '13px 0',
                borderBottom: `1px solid ${INK.rule}` }}>
                <span style={{ fontFamily: SANS, fontSize: 10, fontWeight: 700,
                  letterSpacing: '0.08em', color: INK.faint, width: 88, flexShrink: 0,
                  paddingTop: 3 }}>
                  {careerDate(state, e.day).toUpperCase()}
                </span>
                <span style={{ fontFamily: SERIF, fontSize: 15.5,
                  color: i === 0 ? '#E8E3D9' : INK.body, lineHeight: '24px' }}>
                  {e.text}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ── what being here does to what you know ── */}
      {(onSite || done) && nodeMeta && (
        <div className="absolute" style={{ right: 62, top: 340, width: 560,
          background: 'rgba(18,16,14,0.82)', border: `1px solid ${onSite ? INK.gold : INK.panelBorder}`,
          padding: '22px 28px' }}>
          <div style={{ fontFamily: SANS, fontSize: 10.5, fontWeight: 700, letterSpacing: '0.24em',
            color: INK.goldBright }}>
            {onSite ? 'WHAT YOUR OWN EYES SEE' : 'WHAT YOU BROUGHT HOME'}
          </div>
          {nodeMeta.metrics.map(key => {
            const m = view.metrics[key]
            if (!m) return null
            return (
              <div key={key} className="flex items-baseline justify-between"
                style={{ padding: '11px 0', borderBottom: `1px solid ${INK.rule}` }}>
                <span style={{ fontFamily: SANS, fontSize: 10.5, fontWeight: 700,
                  letterSpacing: '0.18em', color: INK.gold }}>
                  {m.label.toUpperCase()}
                </span>
                <span className="flex items-baseline" style={{ gap: 10 }}>
                  <span style={{ fontFamily: SERIF, fontSize: 22, color: '#EFEAE0' }}>{fmtRange(m)}</span>
                  <span style={{ fontFamily: SANS, fontSize: 9.5, color: INK.dim }}>{m.unit.toUpperCase()}</span>
                  <ConfidenceDots level={m.confidence} />
                  <span style={{ fontFamily: SANS, fontSize: 9.5, fontWeight: 600,
                    letterSpacing: '0.1em', color: INK.dim }}>
                    {m.source.toUpperCase()} · {ageLabel(m.ageDays)}
                  </span>
                </span>
              </div>
            )
          })}
          <div style={{ fontFamily: SERIF, fontSize: 14, color: INK.body, lineHeight: '21px',
            marginTop: 12 }}>
            {onSite
              ? 'Nothing on the desk beats standing in front of it. Every day here refreshes this place with the best source the firm has: you.'
              : `This place keeps a floor under its intel now — it ages, but never goes fully dark on you again.${done && terminalOp ? ` And ${terminalOp.name} at the terminal takes your calls.` : ''}`}
          </div>
          {done && (
            <button onClick={() => { sfx.click(); onNav('map') }}
              style={{ fontFamily: SANS, fontSize: 10.5, fontWeight: 700, letterSpacing: '0.2em',
                color: INK.goldBright, background: 'transparent', border: 'none',
                cursor: 'pointer', padding: 0, marginTop: 12 }}>
              SEE IT ON THE WORLD →
            </button>
          )}
        </div>
      )}
    </>
  )
}
