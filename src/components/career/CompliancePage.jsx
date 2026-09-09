// CompliancePage.jsx — the OFFICE compliance ledger. Every notice is
// derived live from the book (engine/compliance.js); a clean book shows a
// clean page. No stored records, nothing to drift.

import React from 'react'
import { useStore } from '../../state/store.jsx'
import { complianceNotices, riskUsage } from '../../engine/compliance.js'
import { SERIF, SANS, INK } from './CareerShell.jsx'
import { sfx } from '../../utils/sound.js'

const AMBER = '#D9A85C'

export default function CompliancePage({ onNav }) {
  const { state } = useStore()
  const notices = complianceNotices(state)
  const { pct } = riskUsage(state)

  return (
    <>
      <span className="absolute" style={{ left: 62, top: 232, fontFamily: SERIF, fontSize: 30,
        letterSpacing: '0.06em', color: INK.headline }}>COMPLIANCE</span>
      <div className="absolute overflow-y-auto" style={{ left: 62, right: 56, top: 290, bottom: 60,
        background: INK.panel, border: `1px solid ${INK.panelBorder}`, padding: '34px 46px' }}>
        <div style={{ fontFamily: SANS, fontSize: 10.5, fontWeight: 700, letterSpacing: '0.22em',
          color: INK.gold }}>COMMODEX · RISK & COMPLIANCE</div>
        <div style={{ fontFamily: SANS, fontSize: 13, color: INK.dim, marginTop: 12 }}>
          Position limits, the drawdown protocol, and the communications log are reviewed here.
          Risk currently deployed: {pct}% of the permitted book.
        </div>
        <div style={{ height: 1, background: INK.rule, margin: '24px 0' }} />

        {notices.map(n => (
          <div key={n.id} style={{ padding: '20px 0', borderBottom: `1px solid ${INK.rule}` }}>
            <div className="flex items-center" style={{ gap: 12 }}>
              <span style={{ fontFamily: SANS, fontSize: 10, fontWeight: 700, letterSpacing: '0.16em',
                color: n.severity === 'action' ? '#14110C' : AMBER,
                background: n.severity === 'action' ? INK.gold : 'transparent',
                border: n.severity === 'action' ? 'none' : `1px solid ${AMBER}66`,
                padding: '3px 9px' }}>
                {n.severity === 'action' ? 'ACTION' : 'WATCH'}
              </span>
              <span style={{ fontFamily: SERIF, fontSize: 21, color: '#EDE8DE' }}>{n.title}</span>
            </div>
            <div style={{ fontFamily: SERIF, fontSize: 16, lineHeight: '26px', color: INK.body,
              marginTop: 10 }}>
              {n.detail}
            </div>
          </div>
        ))}

        {!notices.length && (
          <div style={{ padding: '28px 0' }}>
            <div style={{ fontFamily: SERIF, fontSize: 22, color: '#D8D4CC' }}>
              Clean book. No actions required.
            </div>
            <div style={{ fontFamily: SERIF, fontSize: 16, lineHeight: '26px', color: INK.dim,
              marginTop: 10 }}>
              Keep it that way. Breaches surface here before they surface in the MD's office.
            </div>
          </div>
        )}
      </div>
    </>
  )
}
