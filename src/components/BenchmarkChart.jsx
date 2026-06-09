import React, { useMemo } from 'react'
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ReferenceLine,
} from 'recharts'
import { mulberry32 } from '../engine/prng.js'
import { useStore } from '../state/store.jsx'

const MIN_ENTRIES = 5
const MAX_DAYS = 90

function buildChartData(dailyPnLHistory, initialCash, seed) {
  const slice = dailyPnLHistory.slice(-MAX_DAYS)
  if (slice.length < MIN_ENTRIES) return null

  // Seeded PRNG for deterministic index walk
  const prng = mulberry32((seed ^ 0xDEADBEEF) >>> 0)

  // Burn a few calls so the walk doesn't always start the same
  for (let i = 0; i < 8; i++) prng()

  let cumulativePnL = 0
  let indexAccum = 0

  return slice.map(({ dayIndex, pnl }) => {
    cumulativePnL += pnl
    const portfolioReturn = initialCash > 0
      ? (cumulativePnL / initialCash) * 100
      : 0

    // Small deterministic random walk for the market index
    const delta = (prng() - 0.5) * 0.8
    indexAccum += delta

    return {
      dayIndex,
      portfolio: +portfolioReturn.toFixed(2),
      index: +indexAccum.toFixed(2),
    }
  })
}

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-bg-secondary border border-border rounded-lg px-3 py-2 text-micro shadow-lg">
      <div className="text-text-secondary mb-1">Day {label}</div>
      {payload.map((p) => (
        <div key={p.dataKey} style={{ color: p.color }} className="mono">
          {p.name}: {p.value > 0 ? '+' : ''}{p.value}%
        </div>
      ))}
    </div>
  )
}

export default function BenchmarkChart() {
  const { state } = useStore()
  const { dailyPnLHistory, initialCash, seed } = state

  const chartData = useMemo(
    () => buildChartData(dailyPnLHistory || [], initialCash, seed),
    [dailyPnLHistory, initialCash, seed]
  )

  return (
    <div className="card p-4">
      <div className="mb-3">
        <div className="text-data font-semibold text-sm">Performance vs Market Index</div>
        <div className="text-micro text-text-secondary">cumulative return % since first trade</div>
      </div>

      {!chartData ? (
        <div className="flex items-center justify-center py-10 text-text-secondary text-micro text-center">
          Not enough data — keep trading for {MIN_ENTRIES}+ days
        </div>
      ) : (
        <LineChart
          width={480}
          height={220}
          data={chartData}
          margin={{ top: 4, right: 12, bottom: 4, left: 0 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />

          <XAxis
            dataKey="dayIndex"
            tick={{ fill: '#718096', fontSize: 10 }}
            tickLine={false}
            axisLine={false}
            interval={14}
            label={undefined}
          />

          <YAxis
            tick={{ fill: '#718096', fontSize: 10 }}
            tickLine={false}
            axisLine={false}
            tickFormatter={(v) => `${v}%`}
            width={40}
          />

          <Tooltip content={<CustomTooltip />} />

          <Legend
            wrapperStyle={{ fontSize: 11, paddingTop: 8 }}
            formatter={(value) =>
              value === 'portfolio' ? 'Your Portfolio' : 'Market Index'
            }
          />

          <ReferenceLine y={0} stroke="#4A5568" strokeDasharray="2 2" />

          <Line
            type="monotone"
            dataKey="portfolio"
            name="portfolio"
            stroke="#A07D18"
            strokeWidth={2}
            dot={false}
            activeDot={{ r: 3, fill: '#A07D18' }}
          />

          <Line
            type="monotone"
            dataKey="index"
            name="index"
            stroke="#718096"
            strokeWidth={1}
            strokeDasharray="4 4"
            dot={false}
            activeDot={{ r: 3, fill: '#718096' }}
          />
        </LineChart>
      )}
    </div>
  )
}
