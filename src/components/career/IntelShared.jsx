// IntelShared.jsx — the intel presentation pieces shared between the WORLD
// view (globe) and the INTEL BOARD: confidence language, the node detail
// rail with its two investigation doors, and the header chips. Everything
// here reads only the intelView()/worldView() shape — belief and public
// fact, never physical truth.

import React from 'react'
import { useStore } from '../../state/store.jsx'
import { personFor } from '../../engine/people.js'
import { SERIF, SANS, INK } from './CareerShell.jsx'
import { sfx } from '../../utils/sound.js'

export const RED = '#D98A80'

export const fmtRange = (m) => {
  if (!m) return '—'
  const f = (x) => m.unit === '%' || m.unit === 'mbpd' ? x.toFixed(1) : Math.round(x)
  return `${f(m.lo)}–${f(m.hi)}`
}

export const ageLabel = (d) => d === 0 ? 'TODAY' : d === 1 ? '1D AGO' : `${d}D AGO`

export function ConfidenceDots({ level }) {
  const n = level === 'high' ? 3 : level === 'medium' ? 2 : 1
  return (
    <span className="inline-flex items-center" style={{ gap: 3 }} title={`${level} confidence`}>
      {[0, 1, 2].map(i => (
        <span key={i} className="rounded-full" style={{ width: 5, height: 5,
          background: i < n ? INK.gold : 'transparent',
          border: `1px solid ${i < n ? INK.gold : INK.faint}` }} />
      ))}
    </span>
  )
}

export function ChokepointPill({ name, cp }) {
  const closed = cp?.closed
  return (
    <span style={{ fontFamily: SANS, fontSize: 10, fontWeight: 700, letterSpacing: '0.16em',
      padding: '5px 12px', border: `1px solid ${closed ? RED : INK.panelBorder}`,
      color: closed ? RED : INK.dim }}>
      {name} {closed ? `— CLOSED · ${cp.reopensInDays}D` : '· OPEN'}
    </span>
  )
}

// The surface layer: print countdown, quoted freight, chokepoint news.
export function HeaderChips({ view }) {
  return (
    <>
      <span style={{ fontFamily: SANS, fontSize: 10, fontWeight: 700, letterSpacing: '0.16em',
        padding: '5px 12px',
        border: `1px solid ${view.public.nextPrintInDays === 0 ? INK.gold : INK.panelBorder}`,
        color: view.public.nextPrintInDays === 0 ? INK.goldBright : INK.body }}>
        EIA {view.public.nextPrintInDays === 0 ? '· PRINTS TODAY' : `· ${view.public.nextPrintInDays}D`}
      </span>
      <span style={{ fontFamily: SANS, fontSize: 10, fontWeight: 700, letterSpacing: '0.16em',
        padding: '5px 12px', border: `1px solid ${INK.panelBorder}`, color: INK.body }}>
        FREIGHT {view.public.freightIndex}
      </span>
      <ChokepointPill name="HORMUZ" cp={view.public.hormuz} />
      <ChokepointPill name="SUEZ" cp={view.public.suez} />
    </>
  )
}

export function DigButton({ label, caption, disabled, onClick }) {
  return (
    <button onClick={disabled ? undefined : () => { sfx.click(); onClick() }}
      className="w-full text-left" disabled={disabled}
      style={{ padding: '13px 18px', marginTop: 10, cursor: disabled ? 'default' : 'pointer',
        background: 'transparent', opacity: disabled ? 0.5 : 1,
        border: `1px solid ${disabled ? INK.panelBorder : INK.gold}` }}>
      <div style={{ fontFamily: SANS, fontSize: 11.5, fontWeight: 700, letterSpacing: '0.2em',
        color: disabled ? INK.dim : INK.goldBright }}>
        {label}
      </div>
      <div style={{ fontFamily: SANS, fontSize: 11, color: INK.dim, marginTop: 4 }}>
        {caption}
      </div>
    </button>
  )
}

// The deep layer for one node: what the firm believes, why the place
// matters, and the two ways to dig. Flex column — the host provides the
// framed container (a Tile on the board, the drawer on the world view).
export function NodeRail({ view, nodeId, footer = null }) {
  const { state, dispatch } = useStore()
  const node = view.nodes[nodeId]
  if (!node) return null
  const pendingHere = view.pendingOps?.node === nodeId
  const pendingElsewhere = view.pendingOps && !pendingHere
  // The sources have names (M5) — the same people who sign your mail.
  const opsName = personFor(state, 'ops')?.name?.split(' ')[0]
  const brokerName = personFor(state, 'broker')?.name?.split(' ')[0]

  return (
    <div className="flex flex-col" style={{ height: '100%', padding: '22px 30px 22px' }}>
      <div style={{ fontFamily: SANS, fontSize: 10, fontWeight: 600, letterSpacing: '0.2em',
        color: INK.faint }}>
        {node.sub.toUpperCase()}
      </div>
      <div style={{ fontFamily: SERIF, fontSize: 29, letterSpacing: '0.04em',
        color: INK.headline, marginTop: 4 }}>
        {node.label}
      </div>
      <div style={{ fontFamily: SERIF, fontSize: 14, color: INK.body, lineHeight: '20px',
        marginTop: 8 }}>
        {node.why}
      </div>
      <div style={{ marginTop: 12 }}>
        {node.metrics.map(key => {
          const m = view.metrics[key]
          if (!m) return null
          return (
            <div key={key} style={{ borderTop: `1px solid ${INK.rule}`, padding: '11px 0' }}>
              <div className="flex items-baseline justify-between">
                <span style={{ fontFamily: SANS, fontSize: 10, fontWeight: 700,
                  letterSpacing: '0.2em', color: INK.gold }}>
                  {m.label.toUpperCase()}
                </span>
                <span className="flex items-baseline" style={{ gap: 8 }}>
                  <span style={{ fontFamily: SERIF, fontSize: 24, color: '#EFEAE0' }}>{fmtRange(m)}</span>
                  <span style={{ fontFamily: SANS, fontSize: 10, letterSpacing: '0.1em',
                    color: INK.dim }}>{m.unit.toUpperCase()}</span>
                </span>
              </div>
              <div className="flex items-center" style={{ gap: 10, marginTop: 5 }}>
                <ConfidenceDots level={m.confidence} />
                <span style={{ fontFamily: SANS, fontSize: 10, fontWeight: 600,
                  letterSpacing: '0.14em', color: INK.dim }}>
                  {m.confidence.toUpperCase()} · {ageLabel(m.ageDays)} · {m.source.toUpperCase()}
                </span>
              </div>
            </div>
          )
        })}
      </div>
      <div style={{ marginTop: 'auto' }}>
        <div style={{ fontFamily: SANS, fontSize: 10, fontWeight: 700, letterSpacing: '0.24em',
          color: INK.faint }}>
          DIG DEEPER
        </div>
        <DigButton label={pendingHere ? 'OPERATIONS IN THE FIELD…' : 'ASK OPERATIONS →'}
          caption={pendingHere ? `${opsName ? `${opsName}'s crew` : 'Their'} report lands tomorrow morning.`
            : pendingElsewhere ? `Working your ${view.nodes[view.pendingOps.node]?.label || ''} request first.`
            : `Accurate. ${opsName ? `${opsName}'s crew answers` : 'The answer lands'} tomorrow morning.`}
          disabled={!!view.pendingOps}
          onClick={() => dispatch({ type: 'INTEL_ASK_OPS', node: nodeId })} />
        <DigButton label="CALL BROKER →"
          caption={brokerName ? `Fast — but ${brokerName} talks his book.` : 'Fast — but the desk talks its book.'}
          disabled={false}
          onClick={() => dispatch({ type: 'INTEL_CALL_BROKER', node: nodeId })} />
        {footer}
      </div>
    </div>
  )
}
