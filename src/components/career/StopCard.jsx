// StopCard.jsx — the Advance runner's interruption. When simulated days hit
// something that concerns this player (engine/advance.js classifyDay), time
// stops and this card presents the moment, career-mode style: the date, why
// the desk paused, and what the player can do about it.
//
// Two registers, per the tier contract:
//   notable — informational. HOLD HERE (stay on this day, free to act),
//             CONTINUE (resolve today and keep advancing), and, when the
//             stop points at a market, a door straight onto its floor.
//   action  — the career is waiting (annual review). The only ways out are
//             the event's own resolution or NOT NOW — which closes the card
//             but leaves Advance blocked. There is no generic continue.

import React from 'react'
import { motion } from 'framer-motion'
import { useStore } from '../../state/store.jsx'
import { SERIF, SANS, INK, careerDate } from './CareerShell.jsx'
import { COMMODITIES } from '../../engine/commodities.js'
import { sfx } from '../../utils/sound.js'

function ReasonGlyph({ kind }) {
  const s = { stroke: INK.gold, strokeWidth: 1.6, fill: 'none' }
  return (
    <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true" style={{ flexShrink: 0 }}>
      {kind === 'catalyst' && <>
        <rect x="3" y="5" width="16" height="14" {...s} />
        <path d="M3 9.5h16M7.5 3v4M14.5 3v4" {...s} />
        <circle cx="11" cy="14" r="1.4" fill={INK.gold} stroke="none" />
      </>}
      {kind === 'book-move' && <>
        <path d="M3 17l5-6 4 3 6-9" {...s} />
        <path d="M14 5h4v4" {...s} />
      </>}
      {kind === 'annual-review' && <>
        <path d="M5 3h9l3 3v13H5z" {...s} />
        <path d="M8 10h6M8 13.5h6" {...s} />
      </>}
      {(kind === 'cargo' || kind === 'cargo-decision') && <>
        <path d="M3 14h16l-2.5 4h-11z" {...s} />
        <path d="M6 14v-3h10v3M11 11V4M11 4l4.5 4.5" {...s} />
      </>}
      {(kind === 'tender' || kind === 'tender-close') && <>
        <path d="M4 6h14v12H4z" {...s} />
        <path d="M4 6l7 6 7-6M8 15h6" {...s} />
      </>}
      {kind === 'trip' && <>
        <rect x="4" y="8" width="14" height="10" {...s} />
        <path d="M8.5 8V5.5h5V8M11 11v4M8 13h6" {...s} />
      </>}
      {kind === 'mark' && <>
        <path d="M4 18V10M8.5 18V6M13 18v-7M17.5 18V8" {...s} />
      </>}
      {kind === 'quarter' && <>
        <path d="M5 3h9l3 3v13H5z" {...s} />
        <path d="M8 9h6M8 12.5h4M14.5 14.5l1.6 1.6 2.6-3" {...s} />
      </>}
    </svg>
  )
}

function ActionButton({ children, primary = false, ghost = false, onClick }) {
  return (
    <button onClick={() => { sfx.click(); onClick() }}
      style={{
        fontFamily: SANS, fontSize: 11.5, fontWeight: 600, letterSpacing: '0.2em',
        padding: '12px 22px', cursor: 'pointer', background: 'transparent',
        color: primary ? INK.goldBright : ghost ? INK.dim : INK.body,
        border: `1px solid ${primary ? INK.gold : ghost ? 'transparent' : INK.panelBorder}`,
      }}>
      {children}
    </button>
  )
}

export default function StopCard({ tier, reasons, onContinue, onDismiss, onRoute, onOpenMarket, onPlaySession }) {
  const playable = !!onPlaySession
    && (reasons || []).some(r => r.kind === 'catalyst' && r.eventId === 'eia_weekly')
  const { state } = useStore()
  const action = tier === 'action'
  const lead = reasons[0]
  // The market door: the first stop reason that points at a commodity.
  const marketReason = reasons.find(r => r.commodityId)
  const marketName = marketReason ? (COMMODITIES[marketReason.commodityId]?.name || marketReason.commodityId) : null

  return (
    <motion.div className="fixed inset-0 z-[95] flex items-center justify-center"
      initial={{ opacity: 0 }} animate={{ opacity: 1 }}
      style={{ background: 'rgba(8,7,6,0.84)', backdropFilter: 'blur(3px)' }}>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: 'easeOut' }}
        style={{ width: 640, maxWidth: '92vw', background: INK.panel,
          border: `1px solid ${INK.panelBorder}`, borderTop: `2px solid ${INK.gold}` }}>

        {/* ── header ── */}
        <div className="flex items-baseline justify-between"
          style={{ padding: '26px 38px 0' }}>
          <span style={{ fontFamily: SANS, fontSize: 11, fontWeight: 700,
            letterSpacing: '0.3em', color: INK.gold }}>
            {action ? 'THE DESK NEEDS YOU' : 'ADVANCE PAUSED'}
          </span>
          <span style={{ fontFamily: SANS, fontSize: 11, fontWeight: 600,
            letterSpacing: '0.18em', color: INK.faint }}>
            {careerDate(state, state.dayIndex).toUpperCase()}
          </span>
        </div>
        <div style={{ padding: '14px 38px 0', fontFamily: SERIF, fontSize: 32,
          lineHeight: 1.15, color: INK.headline }}>
          {action ? (lead?.kind === 'annual-review' ? 'Annual Review' : lead?.label)
            : lead?.label || 'Something is moving'}
        </div>

        {/* ── the reasons ── */}
        <div style={{ padding: '20px 38px 0' }}>
          {(action
            ? [{ ...lead, label: lead?.body
                || 'The year is closed. Your performance, your standing, and what the firm does with you next.' }]
            : reasons
          ).map((r, i) => (
            <div key={`${r.kind}-${r.eventId || r.commodityId || i}`}
              className="flex" style={{ gap: 16, padding: '13px 0',
                borderTop: i > 0 || action ? `1px solid ${INK.rule}` : 'none' }}>
              <ReasonGlyph kind={r.kind} />
              <div style={{ flex: 1 }}>
                {!action && i === 0 && reasons.length === 1 && r.hint ? null : (
                  <div style={{ fontFamily: SERIF, fontSize: 16.5, color: '#D8D3C9',
                    lineHeight: '23px' }}>
                    {r.label}
                  </div>
                )}
                {r.hint && (
                  <div style={{ fontFamily: SANS, fontSize: 12.5, color: INK.dim,
                    lineHeight: '19px', marginTop: (!action && i === 0 && reasons.length === 1) ? 0 : 5 }}>
                    {r.hint}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* ── actions ── */}
        <div className="flex items-center justify-end"
          style={{ gap: 12, padding: '22px 38px 30px' }}>
          {action ? (
            <>
              <ActionButton ghost onClick={onDismiss}>NOT NOW</ActionButton>
              <ActionButton primary onClick={() => onRoute(lead?.route || 'day')}>
                {lead?.cta || 'ENTER ANNUAL REVIEW →'}
              </ActionButton>
            </>
          ) : (
            <>
              {reasons.some(r => r.kind === 'cargo') && (
                <ActionButton onClick={() => onRoute('cargo')}>
                  GO TO THE SHIP →
                </ActionButton>
              )}
              {reasons.some(r => r.kind === 'tender') && (
                <ActionButton onClick={() => onRoute('tender')}>
                  OPEN THE TENDER →
                </ActionButton>
              )}
              {reasons.some(r => r.kind === 'trip') && (
                <ActionButton onClick={() => onRoute('trip')}>
                  THE TRAVEL DESK →
                </ActionButton>
              )}
              {marketReason && !reasons.some(r => ['cargo', 'tender', 'trip'].includes(r.kind)) && (
                <ActionButton onClick={() => onOpenMarket(marketReason.commodityId)}>
                  OPEN {marketName?.toUpperCase()} →
                </ActionButton>
              )}
              <ActionButton ghost onClick={onDismiss}>HOLD HERE</ActionButton>
              {playable ? (
                <>
                  <ActionButton onClick={onContinue}>SIM THE DAY →</ActionButton>
                  <ActionButton primary onClick={onPlaySession}>PLAY THE PRINT →</ActionButton>
                </>
              ) : (
                <ActionButton primary onClick={onContinue}>CONTINUE →</ActionButton>
              )}
            </>
          )}
        </div>
      </motion.div>
    </motion.div>
  )
}
