import React, { useMemo, useState } from 'react'
import { Line, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine, ReferenceDot, CartesianGrid, ComposedChart } from 'recharts'
import { COMMODITIES } from '../engine/commodities.js'
import { useStore } from '../state/store.jsx'

class ChartErrorBoundary extends React.Component {
  constructor(p) { super(p); this.state = { err: null } }
  static getDerivedStateFromError(err) { return { err } }
  componentDidCatch(err) { console.warn('[PriceChart] chart error recovered:', err?.message) }
  render() {
    if (this.state.err) {
      return (
        <div className="card p-4 text-data text-text-secondary">
          <div className="text-micro uppercase tracking-wider">{this.props.commodityId}</div>
          <div className="mt-2">Chart temporarily unavailable. History will repopulate after the next day advances.</div>
        </div>
      )
    }
    return this.props.children
  }
}

const TIMEFRAMES = [
  { label: '1W', days: 7 },
  { label: '1M', days: 30 },
  { label: '3M', days: 90 },
  { label: '6M', days: 180 },
  { label: '1Y', days: 365 },
  { label: 'ALL', days: 9999 }
]

const MA_OPTIONS = [
  { label: 'Off', n: 0 },
  { label: '7d',  n: 7 },
  { label: '30d', n: 30 },
  { label: '90d', n: 90 }
]

function withMA(data, n) {
  if (!n) return data
  const out = []
  for (let i = 0; i < data.length; i++) {
    if (i < n - 1) { out.push({ ...data[i], ma: null }); continue }
    const slice = data.slice(i - n + 1, i + 1)
    const avg = slice.reduce((s,x) => s + x.price, 0) / n
    out.push({ ...data[i], ma: +avg.toFixed(3) })
  }
  return out
}

function PriceDeltas({ data }) {
  if (!data || data.length < 2) return null
  const last = data[data.length - 1]?.price
  const prev = data[data.length - 2]?.price
  const weekAgo = data[Math.max(0, data.length - 8)]?.price
  if (!Number.isFinite(last)) return null
  const d1 = Number.isFinite(prev) ? (last - prev) / prev : null
  const d7 = Number.isFinite(weekAgo) ? (last - weekAgo) / weekAgo : null
  return (
    <div className="mono text-micro">
      {d1 != null && <span className={d1 >= 0 ? 'text-profit' : 'text-loss'}>{(d1 * 100).toFixed(2)}%d</span>}
      {d1 != null && d7 != null && <span className="text-text-secondary"> · </span>}
      {d7 != null && <span className={d7 >= 0 ? 'text-profit' : 'text-loss'}>{(d7 * 100).toFixed(2)}%w</span>}
    </div>
  )
}

export default function PriceChart({ commodityId, height = 280, showVariableOverlay = false, data: dataProp = null, color, events = [], entryExits = [] }) {
  return (
    <ChartErrorBoundary commodityId={commodityId}>
      <PriceChartInner commodityId={commodityId} height={height} showVariableOverlay={showVariableOverlay} dataProp={dataProp} color={color} events={events} entryExits={entryExits} />
    </ChartErrorBoundary>
  )
}

function EntryShape({ cx, cy }) {
  // Green up-triangle for trade entry (long) — pointing up, placed below the price point
  return (
    <g>
      <polygon points={`${cx},${cy - 4} ${cx - 4},${cy + 4} ${cx + 4},${cy + 4}`} fill="#1F7A43" opacity="0.9" />
      <text x={cx} y={cy + 14} textAnchor="middle" fontSize="7" fill="#586A5B">IN</text>
    </g>
  )
}

function EntryShortShape({ cx, cy }) {
  // Red down-triangle for trade entry (short) — pointing down, placed above the price point
  return (
    <g>
      <polygon points={`${cx},${cy + 4} ${cx - 4},${cy - 4} ${cx + 4},${cy - 4}`} fill="#BE3A2B" opacity="0.9" />
      <text x={cx} y={cy - 8} textAnchor="middle" fontSize="7" fill="#586A5B">IN</text>
    </g>
  )
}

function ExitShape({ cx, cy, fill }) {
  return (
    <g>
      <circle cx={cx} cy={cy} r="3.5" fill={fill || '#BE3A2B'} opacity="0.8" />
      <text x={cx} y={cy - 8} textAnchor="middle" fontSize="7" fill="#586A5B">OUT</text>
    </g>
  )
}

function PriceChartInner({ commodityId, height = 280, showVariableOverlay = false, dataProp = null, color, events = [], entryExits = [] }) {
  const { state } = useStore()
  const [tf, setTf] = useState(0)
  const [ma, setMa] = useState(0)
  const c = COMMODITIES[commodityId] || { symbol: commodityId, name: commodityId, unit: '', colour: '#586A5B' }
  const history = dataProp !== null ? dataProp : (state?.history?.priceHistory?.[commodityId] || [])
  const markers = state?.history?.eventMarkers || []

  // F12: Trade annotations — open positions + recent closed trades for this commodity
  const openPos = (state?.positions || []).filter(p => p.commodityId === commodityId)
  const recentClosed = (state?.closedTrades || [])
    .filter(p => p.commodityId === commodityId)
    .slice(-5)

  const data = useMemo(() => {
    const days = TIMEFRAMES[tf].days
    const slice = history.slice(-days)
    return withMA(slice, MA_OPTIONS[ma].n)
  }, [history, tf, ma])

  // Graceful placeholder when a commodity has no history yet (e.g. new save, migration gap)
  if (!history.length) {
    return (
      <div className="card p-4">
        <div className="text-text-secondary text-micro uppercase tracking-wider">{c.symbol} · {c.unit}</div>
        <div className="text-h font-semibold">{c.name}</div>
        <div className="mt-4 text-data text-text-secondary">No price history yet. Advance a day and this chart will populate.</div>
      </div>
    )
  }

  const last = data[data.length - 1]
  const lastPrice = Number.isFinite(last?.price) ? last.price : null

  return (
    <div className="card p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-text-secondary text-micro uppercase tracking-wider">{c.symbol} · {c.unit}</div>
          <div className="text-h font-semibold">{c.name}</div>
        </div>
        <div className="text-right">
          <div className="mono text-h" style={{ color: c.colour }}>{lastPrice != null ? lastPrice.toFixed(2) : '—'}</div>
          <PriceDeltas data={data} />
        </div>
      </div>

      <div className="flex items-center justify-between text-micro">
        <div className="flex gap-1">
          {TIMEFRAMES.map((t, i) => (
            <button key={t.label} onClick={() => setTf(i)} className={`px-2 py-1 rounded mono ${i===tf ? 'bg-gold text-bg-primary' : 'bg-bg-secondary text-text-secondary'}`}>{t.label}</button>
          ))}
        </div>
        <div className="flex gap-1 items-center">
          <span className="text-text-secondary mr-1">MA</span>
          {MA_OPTIONS.map((m, i) => (
            <button key={m.label} onClick={() => setMa(i)} className={`px-2 py-1 rounded mono ${i===ma ? 'bg-gold text-bg-primary' : 'bg-bg-secondary text-text-secondary'}`}>{m.label}</button>
          ))}
        </div>
      </div>

      <div style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 10, right: 20, bottom: 0, left: 0 }}>
            <CartesianGrid stroke="#D9CDAC" strokeDasharray="2 4" />
            <XAxis dataKey="day" tickFormatter={(d) => `D${d}`} stroke="#D9CDAC" tick={{ fill: '#586A5B', fontFamily: 'JetBrains Mono', fontSize: 10 }}/>
            <YAxis stroke="#D9CDAC" tick={{ fill: '#586A5B', fontFamily: 'JetBrains Mono', fontSize: 10 }} domain={['auto','auto']} />
            <Tooltip
              contentStyle={{ background: '#F5EEDC', border: '1px solid #D9CDAC', fontFamily: 'JetBrains Mono', fontSize: 12, color: '#17271B' }}
              labelFormatter={(d) => `Day ${d}`}
              formatter={(val, name) => [val, name]}
            />
            {/* Volume bar is intentionally hidden — removed yAxisId to avoid Recharts invariant crash */}
            <Line dataKey="price" stroke={color || c.colour} dot={false} strokeWidth={2} />
            {ma > 0 && <Line dataKey="ma" stroke="#586A5B" dot={false} strokeWidth={1.2} strokeDasharray="3 3" />}
            {(data.length > 0 ? markers.filter(m => m && data[0] && m.day >= data[0].day) : []).map(m => (
              <ReferenceLine key={m.day} x={m.day} stroke="#A07D18" strokeDasharray="2 2" label={{ value: m.label, fill:'#A07D18', fontSize:9 }} />
            ))}
            {/* F12: Open position entry lines */}
            {openPos.map(p => (
              <ReferenceLine key={`open-${p.id}`} y={p.entryPrice}
                stroke={p.direction === 'long' ? '#1F7A43' : '#BE3A2B'}
                strokeDasharray="4 3" strokeWidth={1.5}
                label={{ value: `${p.direction === 'long' ? 'L' : 'S'} ${p.entryPrice.toFixed(2)}`, fill: p.direction === 'long' ? '#1F7A43' : '#BE3A2B', fontSize: 9, position: 'insideTopRight' }}
              />
            ))}
            {/* F12: Recent closed trade entries (within visible window) */}
            {recentClosed.filter(p => data.length > 0 && p.openedDay >= data[0].day).map(p => (
              <ReferenceLine key={`closed-${p.id}`} x={p.exitDay}
                stroke={p.pnl >= 0 ? '#1F7A43' : '#BE3A2B'}
                strokeDasharray="2 2" strokeWidth={1}
                label={{ value: p.pnl >= 0 ? '✓' : '✗', fill: p.pnl >= 0 ? '#1F7A43' : '#BE3A2B', fontSize: 10 }}
              />
            ))}
            {/* Trade entry/exit markers from entryExits prop */}
            {(entryExits || [])
              .filter(item => item && data.length > 0 && item.day >= data[0].day && item.day <= data[data.length - 1].day)
              .map((item, i) => {
                if (item.type === 'entry') {
                  const ShapeComponent = item.direction === 'short' ? EntryShortShape : EntryShape
                  return (
                    <ReferenceDot key={`ee-${i}`} x={item.day} y={item.price} r={0} shape={<ShapeComponent />} />
                  )
                }
                // exit — color green if pnl positive, red if not (best effort; use neutral color as fallback)
                return (
                  <ReferenceDot key={`ee-${i}`} x={item.day} y={item.price} r={0} shape={<ExitShape fill={item.pnl != null ? (item.pnl >= 0 ? '#1F7A43' : '#BE3A2B') : '#BE3A2B'} />} />
                )
              })
            }
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
