import React, { useMemo } from 'react'
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'
import { fmtUSD } from '../utils/format.js'

const MAX_DAYS = 30

// Derives a cumulative equity curve from dailyPnLHistory — no separate
// state field to maintain, no migration, works on every existing save.
function buildCurve(dailyPnLHistory, initialCash) {
  const slice = (dailyPnLHistory || []).slice(-MAX_DAYS)
  if (slice.length < 2) return null
  let cumulative = initialCash || 0
  return slice.map(({ dayIndex, pnl }) => {
    cumulative += pnl
    return { dayIndex, equity: Math.round(cumulative) }
  })
}

function CurveTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-bg-secondary border border-border rounded-lg px-3 py-2 text-micro shadow-lg">
      <div className="text-text-secondary mb-1">Day {label}</div>
      <div className="mono text-gold">{fmtUSD(payload[0].value, { decimals: 0 })}</div>
    </div>
  )
}

export default function EquitySparkline({ dailyPnLHistory, initialCash }) {
  const data = useMemo(() => buildCurve(dailyPnLHistory, initialCash), [dailyPnLHistory, initialCash])
  if (!data) return null

  const last = data[data.length - 1].equity
  const first = data[0].equity
  const up = last >= first

  return (
    <div className="mt-4">
      <div className="text-micro text-text-secondary uppercase tracking-wider mb-1">
        Equity — last {data.length} days
      </div>
      <ResponsiveContainer width="100%" height={90}>
        <AreaChart data={data} margin={{ top: 6, right: 6, bottom: 0, left: 0 }}>
          <defs>
            <linearGradient id="equityFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={up ? '#EEB765' : '#FC8181'} stopOpacity={0.35} />
              <stop offset="100%" stopColor={up ? '#EEB765' : '#FC8181'} stopOpacity={0} />
            </linearGradient>
          </defs>
          <XAxis dataKey="dayIndex" hide />
          <YAxis domain={['dataMin', 'dataMax']} hide />
          <Tooltip content={<CurveTooltip />} />
          <Area
            type="monotone"
            dataKey="equity"
            stroke={up ? '#EEB765' : '#FC8181'}
            strokeWidth={2}
            fill="url(#equityFill)"
            dot={false}
            activeDot={{ r: 3 }}
            animationDuration={900}
            animationEasing="ease-out"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
