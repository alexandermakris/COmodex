import React from 'react'
import { motion } from 'framer-motion'

export default function BriefSignalCard({ signal }) {
  if (!signal) return (
    <div className="rounded-lg px-4 py-3 bg-bg-secondary border border-border flex items-center gap-3">
      <span className="text-xl">🟡</span>
      <div>
        <div className="text-micro uppercase tracking-wider text-text-secondary">Today's Signal</div>
        <div className="text-data text-text-primary mt-0.5">Mixed signals — no strong directional bias today. Watch and learn.</div>
      </div>
    </div>
  )

  return (
    <motion.div
      initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }}
      className="rounded-lg px-4 py-3 border"
      style={{ borderColor: signal.colour + '50', background: signal.colour + '12' }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 flex-1 min-w-0">
          <span className="text-2xl flex-shrink-0">{signal.emoji}</span>
          <div className="min-w-0">
            <div className="text-micro uppercase tracking-wider" style={{ color: signal.colour }}>Today's Signal</div>
            <div className="text-data font-semibold text-text-primary mt-0.5">
              {signal.commodity} — <span style={{ color: signal.colour }}>{signal.label}</span>
            </div>
            <div className="text-data text-text-secondary mt-1 leading-snug">{signal.reason}</div>
            {signal.context && (
              <div className="text-[10px] text-text-secondary/70 mono mt-1 leading-relaxed">
                {signal.context}
              </div>
            )}
            <div className="text-[10px] text-text-secondary/50 mt-2 italic">Directional hint only — always form your own view.</div>
          </div>
        </div>
        <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded flex-shrink-0"
          style={{ color: signal.colour, background: signal.colour + '20', border: `1px solid ${signal.colour}40` }}>
          {signal.strength}
        </span>
      </div>
    </motion.div>
  )
}
