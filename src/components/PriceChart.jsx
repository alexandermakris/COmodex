import React, { useId, useMemo, useState } from 'react'
import { Area, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine, ReferenceDot, CartesianGrid, ComposedChart } from 'recharts'
import { COMMODITIES } from '../engine/commodities.js'
import { useStore } from '../state/store.jsx'
import { gold, surface, text as ink, status as st, type as type_, cls } from '../styles/tokens.js'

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

// Marker shapes take their colours as props so every value stays token-sourced
// at the call site — nothing here hardcodes a hex.
function EntryShape({ cx, cy, fill, labelFill }) {
  // Up-triangle for trade entry (long) — pointing up, placed below the price point
  return (
    <g>
      <polygon points={`${cx},${cy - 4} ${cx - 4},${cy + 4} ${cx + 4},${cy + 4}`} fill={fill} opacity="0.9" />
      <text x={cx} y={cy + 14} textAnchor="middle" fontSize="7" fill={labelFill}>IN</text>
    </g>
  )
}

function EntryShortShape({ cx, cy, fill, labelFill }) {
  // Down-triangle for trade entry (short) — pointing down, placed above the price point
  return (
    <g>
      <polygon points={`${cx},${cy + 4} ${cx - 4},${cy - 4} ${cx + 4},${cy - 4}`} fill={fill} opacity="0.9" />
      <text x={cx} y={cy - 8} textAnchor="middle" fontSize="7" fill={labelFill}>IN</text>
    </g>
  )
}

function ExitShape({ cx, cy, fill, labelFill }) {
  return (
    <g>
      <circle cx={cx} cy={cy} r="3.5" fill={fill} opacity="0.8" />
      <text x={cx} y={cy - 8} textAnchor="middle" fontSize="7" fill={labelFill}>OUT</text>
    </g>
  )
}

// Emphasised last-price dot: gold core inside a soft gold halo. It marks the
// real final data point — no extrapolation, no promise the engine doesn't keep.
function EndpointDot({ cx, cy, core, halo }) {
  if (!Number.isFinite(cx) || !Number.isFinite(cy)) return null
  return (
    <g>
      <circle cx={cx} cy={cy} r="7" fill={halo} />
      <circle cx={cx} cy={cy} r="3" fill={core} />
    </g>
  )
}

function PriceChartInner({ commodityId, height = 280, showVariableOverlay = false, dataProp = null, color, events = [], entryExits = [] }) {
  const { state } = useStore()
  const [tf, setTf] = useState(0)
  const [ma, setMa] = useState(0)
  const gradId = `pc-fill-${useId().replace(/:/g, '')}`
  const c = COMMODITIES[commodityId] || { symbol: commodityId, name: commodityId, unit: '', colour: ink.muted }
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
  const lineColour = color || c.colour
  // Compact segmented chip — the shared recipe's shape/transition, sized down
  // for a control row that carries six timeframes.
  const segStyle = (active) => ({
    fontFamily: type_.mono,
    fontSize: type_.micro,
    padding: '4px 10px',
    background: active ? gold.base : 'transparent',
    color: active ? surface.deep : ink.faint,
  })

  return (
    <div className="card p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-text-secondary text-micro uppercase tracking-wider">{c.symbol} · {c.unit}</div>
          <div className="text-h font-semibold">{c.name}</div>
        </div>
        <div className="text-right">
          {/* Data readout, not a hero — the surface's serif hero lives in CommodityHeader. */}
          <div className="mono text-data tabular-nums" style={{ color: lineColour }}>{lastPrice != null ? lastPrice.toFixed(2) : '—'}</div>
          <PriceDeltas data={data} />
        </div>
      </div>

      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className={cls.segmentGroup} style={{ display: 'flex' }}>
          {TIMEFRAMES.map((t, i) => (
            <button key={t.label} onClick={() => setTf(i)} className={cls.segmentItem} style={segStyle(i === tf)}>{t.label}</button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <span className="mono text-micro uppercase tracking-wider" style={{ color: ink.ghost }}>MA</span>
          <div className={cls.segmentGroup} style={{ display: 'flex' }}>
            {MA_OPTIONS.map((m, i) => (
              <button key={m.label} onClick={() => setMa(i)} className={cls.segmentItem} style={segStyle(i === ma)}>{m.label}</button>
            ))}
          </div>
        </div>
      </div>

      <div style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 10, right: 20, bottom: 0, left: 0 }}>
            <defs>
              {/* Tokens-only exception: gradient stops are derived from the
                  commodity's own token colour, faded 18% → 0%. */}
              <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={lineColour} stopOpacity={0.18} />
                <stop offset="100%" stopColor={lineColour} stopOpacity={0} />
              </linearGradient>
            </defs>
            {/* Faint horizontal-only grid — three bands, no dashes */}
            <CartesianGrid stroke={surface.border} vertical={false} />
            <XAxis dataKey="day" tickFormatter={(d) => `D${d}`} stroke={surface.border} tickLine={false} axisLine={false} tick={{ fill: ink.muted, fontFamily: type_.mono, fontSize: 10 }}/>
            <YAxis stroke={surface.border} tickLine={false} axisLine={false} tickCount={4} tick={{ fill: ink.muted, fontFamily: type_.mono, fontSize: 10 }} domain={['auto','auto']} />
            <Tooltip
              contentStyle={{ background: surface.deep, border: `1px solid ${surface.borderHi}`, borderRadius: 12, fontFamily: type_.mono, fontSize: 12, color: ink.hi }}
              labelFormatter={(d) => `Day ${d}`}
              formatter={(val, name) => [val, name]}
            />
            {/* Volume bar is intentionally hidden — removed yAxisId to avoid Recharts invariant crash */}
            <Area dataKey="price" stroke="none" fill={`url(#${gradId})`} activeDot={false} tooltipType="none" legendType="none" isAnimationActive={false} />
            <Line dataKey="price" stroke={lineColour} dot={false} strokeWidth={2} />
            {ma > 0 && <Line dataKey="ma" stroke={ink.muted} dot={false} strokeWidth={1.2} strokeDasharray="3 3" />}
            {lastPrice != null && last?.day != null && (
              <ReferenceDot x={last.day} y={lastPrice} r={0} isFront shape={<EndpointDot core={gold.bright} halo={gold.glow} />} />
            )}
            {(data.length > 0 ? markers.filter(m => m && data[0] && m.day >= data[0].day) : []).map(m => (
              <ReferenceLine key={m.day} x={m.day} stroke={gold.base} strokeDasharray="2 2" label={{ value: m.label, fill: gold.base, fontSize:9 }} />
            ))}
            {/* F12: Open position entry lines */}
            {openPos.map(p => (
              <ReferenceLine key={`open-${p.id}`} y={p.entryPrice}
                stroke={p.direction === 'long' ? st.profit : st.loss}
                strokeDasharray="4 3" strokeWidth={1.5}
                label={{ value: `${p.direction === 'long' ? 'L' : 'S'} ${p.entryPrice.toFixed(2)}`, fill: p.direction === 'long' ? st.profit : st.loss, fontSize: 9, position: 'insideTopRight' }}
              />
            ))}
            {/* F12: Recent closed trade entries (within visible window) */}
            {recentClosed.filter(p => data.length > 0 && p.openedDay >= data[0].day).map(p => (
              <ReferenceLine key={`closed-${p.id}`} x={p.exitDay}
                stroke={p.pnl >= 0 ? st.profit : st.loss}
                strokeDasharray="2 2" strokeWidth={1}
                label={{ value: p.pnl >= 0 ? 'W' : 'L', fill: p.pnl >= 0 ? st.profit : st.loss, fontSize: 10 }}
              />
            ))}
            {/* Trade entry/exit markers from entryExits prop */}
            {(entryExits || [])
              .filter(item => item && data.length > 0 && item.day >= data[0].day && item.day <= data[data.length - 1].day)
              .map((item, i) => {
                if (item.type === 'entry') {
                  const ShapeComponent = item.direction === 'short' ? EntryShortShape : EntryShape
                  return (
                    <ReferenceDot key={`ee-${i}`} x={item.day} y={item.price} r={0}
                      shape={<ShapeComponent fill={item.direction === 'short' ? st.loss : st.profit} labelFill={ink.ghost} />} />
                  )
                }
                // exit — profit-tinted if pnl positive, loss-tinted if not (loss tint is the fallback)
                return (
                  <ReferenceDot key={`ee-${i}`} x={item.day} y={item.price} r={0}
                    shape={<ExitShape fill={item.pnl != null && item.pnl >= 0 ? st.profit : st.loss} labelFill={ink.ghost} />} />
                )
              })
            }
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
