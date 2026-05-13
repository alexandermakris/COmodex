// Archive of every weekly report ever generated in this career.
// Lets the player scroll through past Monday reports and reopen any of them
// in the full WeeklyReport reader.

import React, { useState } from 'react'
import { useStore } from '../state/store.jsx'
import WeeklyReport from './WeeklyReport.jsx'
import { fmtUSD, fmtPct } from '../utils/format.js'

export default function WeeklyReportsArchive() {
  const { state } = useStore()
  const reports = (state.weeklyReports || []).slice().reverse()   // newest first
  const [openReport, setOpenReport] = useState(null)

  if (openReport) {
    return <WeeklyReport report={openReport} onDismiss={() => setOpenReport(null)} />
  }

  return (
    <div className="p-4 max-w-5xl mx-auto pb-24">
      <div className="card p-5">
        <div className="flex items-baseline justify-between">
          <div>
            <div className="text-text-secondary text-micro uppercase tracking-[0.3em]">Archive</div>
            <div className="text-cinema font-semibold text-gold">Weekly Reports</div>
          </div>
          <div className="text-data text-text-secondary mono">{reports.length} report{reports.length === 1 ? '' : 's'}</div>
        </div>
        <div className="text-data text-text-secondary mt-1">
          Every Monday desk summary since you picked up this career. Click any card to reopen the full report.
        </div>
      </div>

      {reports.length === 0 && (
        <div className="card p-6 mt-4 text-center text-text-secondary text-data">
          No weekly reports yet — the first one generates on your first in-game Monday.
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-4">
        {reports.map(r => {
          const gl = r.glance || {}
          const realised = gl.realised ?? 0
          return (
            <button key={r.id} onClick={() => setOpenReport(r)}
              className="card p-4 text-left hover:border-gold transition-all">
              <div className="flex items-baseline justify-between">
                <div className="text-text-secondary text-micro uppercase tracking-wider">Week of</div>
                <div className="text-micro text-text-secondary mono">Day {r.triggeredDay}</div>
              </div>
              <div className="text-h font-semibold text-text-primary mt-1">{r.weekLabel || r.dateLabel || `Week ${r.id}`}</div>
              <div className="grid grid-cols-3 gap-2 mt-3 text-data">
                <Mini label="Realised" value={fmtUSD(realised, { sign: true, decimals: 0 })}
                      colour={realised >= 0 ? 'text-profit' : 'text-loss'} />
                <Mini label="Win rate" value={gl.winRate != null ? fmtPct(gl.winRate) : '—'} />
                <Mini label="Trades"   value={gl.tradesClosed ?? (r.trades?.length || 0)} />
              </div>
              {r.mdNote && (
                <div className="mt-3 text-micro text-text-secondary italic line-clamp-2">"{r.mdNote}"</div>
              )}
              <div className="mt-3 text-micro text-gold">Open report →</div>
            </button>
          )
        })}
      </div>
    </div>
  )
}

function Mini({ label, value, colour }) {
  return (
    <div className="bg-bg-secondary rounded-lg p-2 border border-border">
      <div className="text-micro text-text-secondary uppercase">{label}</div>
      <div className={`mono text-data ${colour || ''}`}>{value}</div>
    </div>
  )
}
