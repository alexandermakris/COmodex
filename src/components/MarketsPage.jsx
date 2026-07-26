// Markets page. Hardened against blank-screen failures:
//  - If COMMODITY_LIST is empty (migration edge) we show a placeholder, not a crash.
//  - The selected commodity falls back to the first available.
//  - Wrapped in an inline error boundary so one bad chart can't blank the page.

import React, { useMemo, useState } from 'react'
import { COMMODITY_LIST, COMMODITIES, COMMODITY_GROUPS } from '../engine/commodities.js'
import PriceChart from './PriceChart.jsx'
import Markets from './Markets.jsx'
import Positions from './Positions.jsx'
import { useStore } from '../state/store.jsx'
import { deskPoolForFirm } from '../data/firms.js'
import { fmtUSD } from '../utils/format.js'
import Sparkline from './Sparkline.jsx'
import { gold, surface, text as ink, type as type_, cls } from '../styles/tokens.js'

// Compact segmented chip — the shared recipe's shape/transition, sized down for
// the dense group/symbol filter rows.
const chipStyle = (active, size = type_.micro) => ({
  fontFamily: type_.mono,
  fontSize: size,
  padding: '4px 12px',
  background: active ? gold.base : 'transparent',
  color: active ? surface.deep : ink.faint,
})

// Inline compact commodity list with expandable price charts
function CommodityChartList() {
  const { state } = useStore()
  const [expandedChart, setExpandedChart] = useState(null)

  // Career v2 — show only commodities in your firm's pool. Older saves
  // without a firmId get the default 6-commodity pool.
  const pool = deskPoolForFirm(state.firmId)
  const listed = COMMODITY_LIST.filter(c => pool.includes(c.id))

  const closedTrades = state.closedTrades || []
  const getMarkers = (commodityId) => {
    return closedTrades
      .filter(t => t.commodityId === commodityId)
      .map(t => ([
        t.openedDay != null ? { day: t.openedDay, type: 'entry', direction: t.direction, price: t.entryPrice } : null,
        t.exitDay != null ? { day: t.exitDay, type: 'exit', direction: t.direction, price: t.exitPrice, pnl: t.pnl } : null,
      ])).flat().filter(Boolean)
  }

  return (
    <div className="card p-3 space-y-1">
      <div className="text-text-secondary text-micro uppercase tracking-wider mb-2">Price Charts · your desk</div>
      {listed.map(c => {
        const commodityId = c.id
        return (
          <div key={commodityId}>
            <button
              onClick={() => setExpandedChart(expandedChart === commodityId ? null : commodityId)}
              className="w-full min-h-[44px] lg:min-h-0 flex items-center justify-between bg-bg-secondary rounded px-2 py-1 text-left"
              title="Price chart"
            >
              <span className="mono text-data" style={{ color: c.colour }}>{c.symbol}</span>
              <span className={`mono text-micro uppercase tracking-wider ml-2 ${expandedChart === commodityId ? 'text-gold' : 'text-text-secondary'}`}>
                {expandedChart === commodityId ? 'Hide' : 'Chart'}
              </span>
            </button>
            {expandedChart === commodityId && (
              <div className="mt-3 mb-1">
                <PriceChart
                  data={(state.history?.priceHistory?.[commodityId] || []).slice(-60)}
                  commodityId={commodityId}
                  entryExits={getMarkers(commodityId)}
                />
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}

class ErrorBoundary extends React.Component {
  constructor(p) { super(p); this.state = { err: null } }
  static getDerivedStateFromError(err) { return { err } }
  componentDidCatch(err, info) { console.warn('[MarketsPage] recovered from render error:', err, info) }
  render() {
    if (this.state.err) {
      return (
        <div className="card p-6 m-4 text-data text-text-secondary">
          <div className="text-text-secondary text-micro uppercase tracking-wider">Markets unavailable</div>
          <div className="text-h font-semibold text-text-primary mt-1">We couldn't render this panel.</div>
          <div className="mt-2">A chart component threw an error. Your data is intact — refreshing the page or navigating away and back should resolve this.</div>
          <div className="mt-2 mono text-micro text-loss">{String(this.state.err?.message || this.state.err)}</div>
        </div>
      )
    }
    return this.props.children
  }
}

export default function MarketsPage() {
  return <ErrorBoundary><MarketsPageBody /></ErrorBoundary>
}

const MOBILE_PANES = [
  { id: 'watchlist', label: 'Watchlist' },
  { id: 'chart', label: 'Chart' },
  { id: 'positions', label: 'Positions' },
]

function MarketsPageBody() {
  const { state } = useStore()
  // Career v2 — Markets panel only shows your firm's pool.
  const pool = deskPoolForFirm(state.firmId)
  const list = useMemo(() => (COMMODITY_LIST || []).filter(c => pool.includes(c.id)), [pool])
  const [pick, setPick] = useState(list[0]?.id)
  const [groupFilter, setGroupFilter] = useState('all')
  const [pane, setPane] = useState('chart')
  const filteredList = useMemo(() => {
    if (groupFilter === 'all') return list
    return list.filter(c => c.group === groupFilter)
  }, [list, groupFilter])

  const closedTrades = state.closedTrades || []
  const getMarkers = (commodityId) => {
    return closedTrades
      .filter(t => t.commodityId === commodityId)
      .map(t => ([
        t.openedDay != null ? { day: t.openedDay, type: 'entry', direction: t.direction, price: t.entryPrice } : null,
        t.exitDay != null ? { day: t.exitDay, type: 'exit', direction: t.direction, price: t.exitPrice, pnl: t.pnl } : null,
      ])).flat().filter(Boolean)
  }

  if (!list.length) {
    return (
      <div className="p-4 max-w-5xl mx-auto">
        <div className="card p-6 text-data text-text-secondary">
          <div className="text-text-secondary text-micro uppercase tracking-wider">Markets</div>
          <div className="text-h font-semibold text-text-primary mt-1">No commodities configured.</div>
        </div>
      </div>
    )
  }

  const active = pick || list[0].id
  return (
    <div className="min-w-0">
      <div
        className="lg:hidden sticky top-0 z-30 px-3 pt-3 pb-2"
        style={{ backgroundColor: `${surface.deep}F0`, backdropFilter: 'blur(10px)', WebkitBackdropFilter: 'blur(10px)' }}
      >
        <div
          className="grid grid-cols-3 gap-1 p-1 rounded-xl border"
          style={{ backgroundColor: surface.raised, borderColor: surface.border }}
        >
          {MOBILE_PANES.map(p => (
            <button
              key={p.id}
              onClick={() => setPane(p.id)}
              className={`min-h-[44px] rounded-lg mono text-micro uppercase tracking-wider transition-colors ${
                pane === p.id ? 'bg-gold text-bg-primary font-semibold' : 'text-text-secondary'
              }`}
              style={pane === p.id ? { boxShadow: `0 0 14px ${gold.glow}` } : undefined}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-[280px_minmax(0,1fr)_320px] gap-3 p-3 pb-24">
        <div className={`space-y-3 min-w-0 ${pane === 'watchlist' ? '' : 'hidden'} lg:block`}>
          <Markets compact />
          <CommodityChartList />
        </div>
        <div className={`space-y-3 min-w-0 ${pane === 'chart' ? '' : 'hidden'} lg:block`}>
          <div className="space-y-2 lg:space-y-0">
            <select
              value={groupFilter}
              onChange={e => setGroupFilter(e.target.value)}
              className="lg:hidden w-full min-h-[44px] px-3 rounded-md bg-bg-secondary border border-border text-text-primary mono text-data uppercase tracking-wider focus:outline-none focus:border-gold"
            >
              <option value="all">All groups</option>
              {COMMODITY_GROUPS.map(g => (
                <option key={g.id} value={g.id}>{g.label}</option>
              ))}
            </select>
            <div
              className="flex gap-1 items-center flex-nowrap overflow-x-auto -mx-3 px-3 lg:mx-0 lg:px-0 lg:flex-wrap lg:overflow-visible"
              style={{ WebkitOverflowScrolling: 'touch' }}
            >
              <div className={`${cls.segmentGroup} hidden lg:inline-flex shrink-0 mr-2`}>
                <button
                  onClick={() => setGroupFilter('all')}
                  className={`${cls.segmentItem} uppercase tracking-wider`}
                  style={chipStyle(groupFilter === 'all')}>
                  All
                </button>
                {COMMODITY_GROUPS.map(g => (
                  <button key={g.id} onClick={() => setGroupFilter(g.id)}
                    className={`${cls.segmentItem} uppercase tracking-wider`}
                    style={chipStyle(groupFilter === g.id)}>
                    {g.label}
                  </button>
                ))}
              </div>
              <div className={`${cls.segmentGroup} shrink-0 ${filteredList.length ? '' : 'hidden'}`}>
                {filteredList.map(c => (
                  <button key={c.id} onClick={() => setPick(c.id)}
                    className={`${cls.segmentItem} shrink-0 whitespace-nowrap min-h-[44px] lg:min-h-0`}
                    style={chipStyle(active === c.id, type_.meta)}>
                    {c.symbol}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <CommodityHeader commodityId={active} />
          <PriceChart commodityId={active} height={360} entryExits={getMarkers(active)} />
          <ActiveEventsForCommodity commodityId={active} />
        </div>
        <div className={`min-w-0 ${pane === 'positions' ? '' : 'hidden'} lg:block`}>
          <Positions />
        </div>
      </div>
    </div>
  )
}

// A compact header that pulls price/variable/position context for the picked commodity.
// Everything is optional-chained so a half-populated state still renders.
function CommodityHeader({ commodityId }) {
  const { state } = useStore()
  const c = COMMODITIES[commodityId]
  if (!c) return null
  const price = state?.prices?.[commodityId]
  const hist = state?.history?.priceHistory?.[commodityId] || []
  const prev = hist.length > 1 ? hist[hist.length - 2]?.price : null
  const d1 = (Number.isFinite(price) && Number.isFinite(prev) && prev !== 0) ? (price - prev) / prev : null
  const weekAgo = hist.length > 7 ? hist[hist.length - 8]?.price : null
  const d7 = (Number.isFinite(price) && Number.isFinite(weekAgo) && weekAgo !== 0) ? (price - weekAgo) / weekAgo : null
  const openPos = (state?.positions || []).find(p => p.commodityId === commodityId)

  return (
    <div className="card p-4 flex flex-wrap items-baseline gap-6">
      <div>
        <div className="text-text-secondary text-micro uppercase tracking-wider">{c.name}</div>
        {/* The one hero numeral on this surface: serif, tabular, commodity-tinted. */}
        <div className="font-serif tabular-nums" style={{ color: c.colour, fontSize: type_.numLg, lineHeight: 1.15 }}>
          {Number.isFinite(price) ? price.toFixed(2) : '—'}
        </div>
        <div className="text-micro text-text-secondary mono">per {c.unit}</div>
      </div>
      <Sparkline data={hist.slice(-30).map(d => d?.price ?? d)} color={c.colour} width={72} height={28} />
      <Delta label="1d" value={d1} />
      <Delta label="1w" value={d7} />
      {openPos && (
        <div>
          <div className="text-text-secondary text-micro uppercase tracking-wider">Your position</div>
          <div className="mono text-data">{(openPos.direction || openPos.side)?.toUpperCase?.()} {openPos.qty?.toFixed?.(2) || openPos.qty} {c.unit}</div>
          <div className="text-micro text-text-secondary mono">
            Entry {Number.isFinite(openPos.entryPrice) ? openPos.entryPrice.toFixed(2) : '—'}
            {Number.isFinite(price) && Number.isFinite(openPos.entryPrice) && (() => {
              const dir = openPos.direction || openPos.side
              const sign = dir === 'short' ? -1 : 1
              const move = (price - openPos.entryPrice) / openPos.entryPrice
              const pnl = move * (openPos.notional || 0) * sign
              return <> · open PnL {fmtUSD(pnl, { sign: true, decimals: 0 })}</>
            })()}
          </div>
        </div>
      )}
    </div>
  )
}

function Delta({ label, value }) {
  if (value == null) return (
    <div>
      <div className="text-text-secondary text-micro uppercase tracking-wider">{label}</div>
      <div className="mono text-data text-text-secondary">—</div>
    </div>
  )
  const cls = value >= 0 ? 'text-profit' : 'text-loss'
  return (
    <div>
      <div className="text-text-secondary text-micro uppercase tracking-wider">{label}</div>
      <div className={`mono text-data ${cls}`}>{(value * 100).toFixed(2)}%</div>
    </div>
  )
}

// List events in the log whose text mentions this commodity name/symbol. Best-effort;
// degrades to empty rather than crashing if the log is malformed.
function ActiveEventsForCommodity({ commodityId }) {
  const { state } = useStore()
  const c = COMMODITIES[commodityId]
  if (!c) return null
  const log = state?.eventLog || []
  const needle = [c.name, c.symbol, commodityId].filter(Boolean).map(s => s.toLowerCase())
  const hits = log.slice(-20).reverse().filter(ev => {
    const t = `${ev?.label || ''} ${ev?.detail || ''}`.toLowerCase()
    return needle.some(n => t.includes(n))
  }).slice(0, 5)
  return (
    <div className="card p-4">
      <div className="text-text-secondary text-micro uppercase tracking-wider">Active Events</div>
      {hits.length === 0 ? (
        <div className="text-data text-text-secondary mt-2">No recent events tagged for {c.symbol}.</div>
      ) : (
        <div className="mt-2 space-y-1">
          {hits.map((h, i) => (
            <div key={i} className="text-data">
              <span className="mono text-gold mr-2">D{h.day ?? '—'}</span>
              <span className="text-text-primary">{h.label || 'event'}</span>
              {h.detail && <span className="text-text-secondary"> — {h.detail}</span>}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
