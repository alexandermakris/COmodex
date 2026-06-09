// PartnerArcsPanel.jsx — Career v2 Phase 8: Partner-rank waiting-room content.
//
// Visible at VP+ rank only. Surfaces:
//   • The named partners above you at your firm + their ages + retirement
//     probability rough indicator
//   • Your active LP relationship arcs (sentiment, stage, last contact)
//
// The data is informational — gives the player something to read while
// waiting for the Partner slot to open.

import React, { useMemo } from 'react'
import { motion } from 'framer-motion'
import { useStore } from '../state/store.jsx'
import { partnersAtFirm, NAMED_LPS, getLpArcState } from '../engine/partnerArcs.js'

const RANK_ORDER = ['intern','graduate','analyst','junior','trader','senior','vp','partner']

function retirementHint(age) {
  if (age < 55) return 'Settled. No retirement signals.'
  if (age < 60) return 'Comfortable. Could go any year.'
  if (age < 65) return 'Eyeing the exit. Slot could open soon.'
  if (age < 70) return 'On notice. Retirement likely within a year.'
  return 'Past the window. The seat opens any day now.'
}

function sentimentLabel(n) {
  if (n >= 75) return { label: 'Warm', colour: '#1F7A43' }
  if (n >= 50) return { label: 'Steady', colour: '#586A5B' }
  if (n >= 25) return { label: 'Cooling', colour: '#F6AD55' }
  return { label: 'Pressure', colour: '#BE3A2B' }
}

export default function PartnerArcsPanel() {
  const { state } = useStore()
  const rankIdx = RANK_ORDER.indexOf(state.rank || 'intern')
  const isVpPlus = rankIdx >= RANK_ORDER.indexOf('vp')
  if (!isVpPlus) return null

  const partners = useMemo(() => partnersAtFirm(state.firmId), [state.firmId])

  return (
    <motion.div
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl overflow-hidden"
      style={{ background: '#FCF8EE', border: '1px solid #D9CDAC' }}
    >
      <div className="px-3 py-2.5" style={{ borderBottom: '1px solid #FCF8EE' }}>
        <span style={{ color: '#B8922F', fontSize: 10, fontWeight: 700, letterSpacing: '0.22em', textTransform: 'uppercase', fontFamily: 'JetBrains Mono, monospace' }}>
          👑 The Wait · Partner watch
        </span>
      </div>

      {/* Partners above you */}
      <div className="px-3 py-2">
        <div className="text-[9px] mb-1.5" style={{ color: '#7B8B7C', fontFamily: 'JetBrains Mono, monospace', letterSpacing: '0.18em', textTransform: 'uppercase' }}>
          Seats above you
        </div>
        {partners.length === 0 ? (
          <div className="text-[11px] italic" style={{ color: '#586A5B' }}>
            No named partners on file for this firm.
          </div>
        ) : (
          <div className="flex flex-col gap-1.5">
            {partners.map(p => (
              <div key={p.id} className="px-2 py-1.5 rounded" style={{ background: 'rgba(0,0,0,0.18)' }}>
                <div className="flex items-baseline justify-between">
                  <span style={{ color: '#17271B', fontFamily: 'Playfair Display, serif', fontSize: 13 }}>
                    {p.name}
                  </span>
                  <span className="text-[10px]" style={{ color: '#7B8B7C', fontFamily: 'JetBrains Mono, monospace' }}>
                    age {p.age}
                  </span>
                </div>
                <div className="text-[10px] italic mt-0.5" style={{ color: '#586A5B', fontFamily: 'Playfair Display, serif' }}>
                  {retirementHint(p.age)}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* LP relationships */}
      <div className="px-3 pb-3" style={{ borderTop: '1px solid #FCF8EE', paddingTop: 8 }}>
        <div className="text-[9px] mb-1.5" style={{ color: '#7B8B7C', fontFamily: 'JetBrains Mono, monospace', letterSpacing: '0.18em', textTransform: 'uppercase' }}>
          Your LP relationships
        </div>
        <div className="flex flex-col gap-1.5">
          {NAMED_LPS.map(lp => {
            const arc = getLpArcState(state, lp.id)
            const sent = arc ? sentimentLabel(arc.sentiment) : { label: 'Cold', colour: '#A2AE9F' }
            return (
              <div key={lp.id} className="px-2 py-1.5 rounded" style={{ background: 'rgba(0,0,0,0.18)' }}>
                <div className="flex items-baseline justify-between">
                  <span style={{ color: '#17271B', fontFamily: 'Playfair Display, serif', fontSize: 12 }}>
                    {lp.name}
                  </span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded-full" style={{ color: sent.colour, background: `${sent.colour}1a`, border: `1px solid ${sent.colour}44`, fontFamily: 'JetBrains Mono, monospace' }}>
                    {sent.label}
                  </span>
                </div>
                <div className="text-[10px] italic mt-0.5" style={{ color: '#586A5B', fontFamily: 'Playfair Display, serif' }}>
                  {arc?.stage ? `Stage: ${arc.stage}` : lp.flavour}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      <div className="px-3 py-1.5 text-[9px] italic" style={{ color: '#A2AE9F', borderTop: '1px solid #FCF8EE' }}>
        Partner-slot openings + LP arc progression land in the upcoming engine pass.
      </div>
    </motion.div>
  )
}
