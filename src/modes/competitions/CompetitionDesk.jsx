// CompetitionDesk — the refreshed trading view used inside Competitions.
//
// Why this exists:
//   The shared <DailyLoop /> is the Career-mode trading screen and is
//   ~1800 lines of Career flow (weekly recap, situation cards, mood,
//   storylines, monthly check-in...). Competitions don't need any of that —
//   they need a clean trading desk: chart, trade, advance day.
//
//   This component talks to the exact same store/dispatch via the existing
//   useStore() hook, so all engine state (prices, positions, P&L, event
//   logging, leaderboards) keeps working. CompetitionGameView still owns
//   the date-lock / format-end / time-travel-event logic in its useEffects.
//
// Scope: visual presentation only. No game mechanics changed.

import React, { useEffect, useMemo, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip,
  CartesianGrid, ReferenceLine,
} from 'recharts'
import { useStore, totalEquity } from '../../state/store.jsx'
import { COMMODITIES } from '../../engine/commodities.js'
import { fmtUSD, fmtPct } from '../../utils/format.js'
import {
  gold, surface, text as ink, status as st, type as type_, motion as mo, cls,
} from '../../styles/tokens.js'

// Default trade-able set on the desk. Focus commodity is always pinned first.
const DEFAULT_SYMBOLS = ['CRUDE', 'BRENT', 'NATGAS', 'GOLD', 'COPPER', 'WHEAT']

// Chart timeframe presets (in trading days).
const TIMEFRAMES = [
  { label: '1W', days: 7 },
  { label: '1M', days: 30 },
  { label: '3M', days: 90 },
  { label: 'All', days: 9999 },
]

// ─── Utility: derive 1d / 1w / 1m delta from a price series ──────────────────

function deltas(series) {
  if (!series || series.length < 2) return { d1: null, d7: null, d30: null }
  const last = series[series.length - 1]?.price
  const back = (n) => series[Math.max(0, series.length - 1 - n)]?.price
  const dn = (n) => {
    const p = back(n)
    if (!Number.isFinite(p) || !Number.isFinite(last) || p === 0) return null
    return (last - p) / p
  }
  return { d1: dn(1), d7: dn(7), d30: dn(30) }
}

// ─── Hero chart ──────────────────────────────────────────────────────────────

function HeroChart({ commodityId, openPositions, onChangeCommodity, symbols }) {
  const { state } = useStore()
  const [tf, setTf] = useState(1)  // default 1M
  const c = COMMODITIES[commodityId] || {}
  const history = state?.history?.priceHistory?.[commodityId] || []
  const data = useMemo(() => {
    const days = TIMEFRAMES[tf].days
    return history.slice(-days)
  }, [history, tf])

  const lastPrice = data.length ? data[data.length - 1].price : null
  const dlt = useMemo(() => deltas(data), [data])
  const openHere = (openPositions || []).filter(p => p.commodityId === commodityId)

  // Subtle area-fill gradient ID has to be unique per commodity instance.
  const gradId = `grad-${commodityId}`

  return (
    <div
      className="rounded-3xl overflow-hidden"
      style={{
        background: `linear-gradient(180deg, ${surface.raised} 0%, ${surface.deep} 100%)`,
        border: `1px solid ${surface.borderHi}`,
        boxShadow: '0 24px 60px -32px rgba(0,0,0,0.55), 0 1px 0 0 rgba(255,255,255,0.025) inset',
      }}
    >
      {/* Commodity tab strip */}
      <div
        className="flex gap-1 px-5 pt-5 overflow-x-auto"
        style={{ scrollbarWidth: 'none' }}
      >
        {symbols.map(id => {
          const def = COMMODITIES[id] || { symbol: id, name: id }
          const active = id === commodityId
          return (
            <button
              key={id}
              onClick={() => onChangeCommodity(id)}
              className="px-4 py-2 rounded-xl text-sm font-medium transition-all duration-200 shrink-0"
              style={{
                background: active ? gold.faint : 'transparent',
                border: `1px solid ${active ? gold.edge : 'transparent'}`,
                color: active ? gold.warm : ink.muted,
                fontFamily: type_.mono,
              }}
            >
              {def.symbol}
            </button>
          )
        })}
      </div>

      {/* Headline price block */}
      <div className="flex items-start justify-between px-6 pt-5 pb-2 gap-4 flex-wrap">
        <div>
          <div
            className="mb-1"
            style={{
              color: ink.hi,
              fontFamily: type_.serif,
              fontSize: 24,
              fontWeight: 500,
              letterSpacing: '-0.01em',
            }}
          >
            {c.name || commodityId}
          </div>
          <div className="text-[12px]" style={{ color: ink.faint, fontFamily: type_.mono }}>
            {c.symbol} · {c.unit}
          </div>
        </div>
        <div className="text-right">
          <div
            className="tabular-nums leading-none"
            style={{
              color: c.colour || gold.base,
              fontFamily: type_.mono,
              fontSize: 36,
              fontWeight: 600,
              letterSpacing: '-0.01em',
            }}
          >
            {Number.isFinite(lastPrice) ? lastPrice.toFixed(2) : '—'}
          </div>
          <div className="mt-2 flex items-center justify-end gap-3 text-[12px]" style={{ fontFamily: type_.mono }}>
            {dlt.d1 != null && (
              <span style={{ color: dlt.d1 >= 0 ? st.profit : st.loss }}>
                {dlt.d1 >= 0 ? '+' : ''}{(dlt.d1 * 100).toFixed(2)}% d
              </span>
            )}
            {dlt.d7 != null && (
              <span style={{ color: dlt.d7 >= 0 ? st.profit : st.loss, opacity: 0.85 }}>
                {dlt.d7 >= 0 ? '+' : ''}{(dlt.d7 * 100).toFixed(2)}% w
              </span>
            )}
            {dlt.d30 != null && (
              <span style={{ color: dlt.d30 >= 0 ? st.profit : st.loss, opacity: 0.7 }}>
                {dlt.d30 >= 0 ? '+' : ''}{(dlt.d30 * 100).toFixed(2)}% m
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Timeframe pills */}
      <div className="flex gap-1 px-6 pb-3">
        {TIMEFRAMES.map((t, i) => {
          const active = i === tf
          return (
            <button
              key={t.label}
              onClick={() => setTf(i)}
              className="px-3 py-1 rounded-full text-[12px] font-medium transition-all duration-150"
              style={{
                background: active ? gold.base : 'transparent',
                color: active ? surface.deep : ink.faint,
                fontFamily: type_.mono,
              }}
            >
              {t.label}
            </button>
          )
        })}
      </div>

      {/* The chart — hero size */}
      <div className="px-2 pb-4" style={{ height: 'clamp(320px, 48vw, 420px)' }}>
        {data.length === 0 ? (
          <div className="h-full flex items-center justify-center text-[14px]" style={{ color: ink.faint }}>
            Advance a day to populate the chart.
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 8, right: 16, left: 0, bottom: 4 }}>
              <defs>
                <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={c.colour || gold.base} stopOpacity={0.32} />
                  <stop offset="100%" stopColor={c.colour || gold.base} stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke={surface.border} strokeDasharray="2 6" vertical={false} />
              <XAxis
                dataKey="day"
                tickFormatter={(d) => `D${d}`}
                stroke={surface.borderHi}
                tick={{ fill: ink.faint, fontFamily: type_.mono, fontSize: 10 }}
                tickLine={false}
                axisLine={false}
                minTickGap={32}
              />
              <YAxis
                stroke={surface.borderHi}
                tick={{ fill: ink.faint, fontFamily: type_.mono, fontSize: 10 }}
                tickLine={false}
                axisLine={false}
                domain={['auto', 'auto']}
                width={48}
                tickFormatter={(v) => Number(v).toFixed(v < 10 ? 2 : 0)}
              />
              <Tooltip
                contentStyle={{
                  background: surface.deep,
                  border: `1px solid ${surface.borderHi}`,
                  fontFamily: type_.mono,
                  fontSize: 12,
                  color: ink.hi,
                  borderRadius: 12,
                  boxShadow: '0 12px 30px -10px rgba(0,0,0,0.7)',
                }}
                labelFormatter={(d) => `Day ${d}`}
                formatter={(val) => [Number(val).toFixed(2), c.symbol || commodityId]}
              />
              <Area
                type="monotone"
                dataKey="price"
                stroke={c.colour || gold.base}
                strokeWidth={2}
                fill={`url(#${gradId})`}
                isAnimationActive={true}
                animationDuration={420}
              />
              {openHere.map(p => (
                <ReferenceLine
                  key={p.id}
                  y={p.entryPrice}
                  stroke={p.direction === 'long' ? st.profit : st.loss}
                  strokeDasharray="4 4"
                  strokeWidth={1.4}
                  label={{
                    value: `${p.direction === 'long' ? 'LONG' : 'SHORT'} ${p.entryPrice.toFixed(2)}`,
                    fill: p.direction === 'long' ? st.profit : st.loss,
                    fontSize: 10,
                    position: 'insideTopRight',
                  }}
                />
              ))}
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  )
}

// ─── Trade entry ─────────────────────────────────────────────────────────────

function Slider({ value, min, max, step, onChange, format, suffix, accent }) {
  // Modern, draggable range input. Uses a CSS gradient track + a single thumb.
  // Tailwind doesn't natively style range thumbs reliably across browsers, so
  // we hand-roll the visuals via inline styles + an injected stylesheet block.
  const pct = ((value - min) / (max - min)) * 100
  return (
    <div className="w-full">
      <div className="flex items-baseline justify-between mb-2.5">
        <span className="text-[13px] font-medium" style={{ color: ink.muted }}>
          {suffix}
        </span>
        <span
          className="tabular-nums"
          style={{
            color: ink.hi,
            fontFamily: type_.mono,
            fontSize: 22,
            fontWeight: 600,
            letterSpacing: '-0.01em',
          }}
        >
          {format ? format(value) : value}
        </span>
      </div>
      <div className="relative h-7 flex items-center">
        <div
          className="absolute inset-x-0 h-1.5 rounded-full"
          style={{ background: surface.border }}
        />
        <div
          className="absolute h-1.5 rounded-full pointer-events-none"
          style={{
            left: 0,
            width: `${pct}%`,
            background: `linear-gradient(90deg, ${accent || gold.base} 0%, ${gold.warm} 100%)`,
            boxShadow: `0 0 14px -2px ${accent || gold.glow}`,
          }}
        />
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          className="w-full appearance-none bg-transparent cursor-pointer focus:outline-none range-modern"
          style={{ height: 28, zIndex: 2 }}
        />
      </div>
      <style>{`
        .range-modern::-webkit-slider-thumb {
          appearance: none;
          width: 22px;
          height: 22px;
          border-radius: 9999px;
          background: #050B13;
          border: 2px solid ${accent || gold.base};
          box-shadow: 0 4px 18px -2px ${accent || gold.glow}, 0 0 0 4px rgba(238,183,101,0.08);
          cursor: grab;
          transition: transform 0.12s ease, box-shadow 0.12s ease;
        }
        .range-modern::-webkit-slider-thumb:hover {
          transform: scale(1.10);
        }
        .range-modern::-webkit-slider-thumb:active {
          cursor: grabbing;
          transform: scale(1.04);
        }
        .range-modern::-moz-range-thumb {
          width: 22px;
          height: 22px;
          border-radius: 9999px;
          background: #050B13;
          border: 2px solid ${accent || gold.base};
          box-shadow: 0 4px 18px -2px ${accent || gold.glow};
          cursor: grab;
        }
      `}</style>
    </div>
  )
}

function TradeEntry({ commodityId, onPlaced, allInLocked, pairsConstraint, marketClosed, marketClosedLabel }) {
  const { state, dispatch } = useStore()
  const [direction, setDirection] = useState('long')
  const [sizePct, setSizePct] = useState(5)
  const [leverage, setLeverage] = useState(2)
  const [typedMode, setTypedMode] = useState(false)
  const [reasoning, setReasoning] = useState('')
  const [confirmFlash, setConfirmFlash] = useState(false)

  const equity = totalEquity(state)
  const c = COMMODITIES[commodityId] || {}
  const entryPrice = state.prices?.[commodityId]
  const notional = equity * (sizePct / 100) * leverage

  const directionBlocked = pairsConstraint && pairsConstraint !== direction
  const disabled = allInLocked || !Number.isFinite(entryPrice) || directionBlocked || marketClosed

  // When Pairs Week forces a specific side, snap the toggle.
  useEffect(() => {
    if (pairsConstraint && pairsConstraint !== direction) setDirection(pairsConstraint)
  }, [pairsConstraint])

  function placeTrade() {
    if (disabled) return
    dispatch({
      type: 'OPEN_POSITION',
      payload: {
        commodityId,
        direction,
        sizePct,
        leverage,
        reasoning: reasoning?.trim() || `Quick ${direction} on ${c.symbol || commodityId}`,
      },
    })
    setReasoning('')
    setConfirmFlash(true)
    setTimeout(() => setConfirmFlash(false), 1400)
    onPlaced && onPlaced()
  }

  return (
    <div
      className="rounded-3xl p-6 sm:p-7"
      style={{
        background: surface.raised,
        border: `1px solid ${surface.borderHi}`,
        boxShadow: '0 1px 0 0 rgba(255,255,255,0.02) inset',
      }}
    >
      <div className="flex items-baseline justify-between mb-5 flex-wrap gap-2">
        <h3
          style={{
            color: ink.hi,
            fontFamily: type_.serif,
            fontSize: 22,
            fontWeight: 500,
          }}
        >
          Place a trade
        </h3>
        <div className="text-[12px]" style={{ color: ink.faint }}>
          Equity{' '}
          <span style={{ color: ink.hi, fontFamily: type_.mono }}>
            {fmtUSD(equity, { decimals: 0 })}
          </span>
        </div>
      </div>

      {/* Direction segmented toggle */}
      <div className={`${cls.segmentGroup} w-full mb-6`} style={{ display: 'flex' }}>
        {['long', 'short'].map(side => {
          const active = direction === side
          const blocked = pairsConstraint && pairsConstraint !== side
          const tint = side === 'long' ? st.profit : st.loss
          return (
            <button
              key={side}
              onClick={() => !blocked && setDirection(side)}
              disabled={blocked || allInLocked}
              className="flex-1 px-4 py-2.5 rounded-full text-[14px] font-medium transition-all duration-200 capitalize"
              style={{
                background: active ? tint : 'transparent',
                color: active ? surface.deep : (blocked ? ink.ghost : ink.muted),
                opacity: blocked ? 0.4 : 1,
                cursor: blocked || allInLocked ? 'not-allowed' : 'pointer',
              }}
            >
              {side === 'long' ? '↑ Long' : '↓ Short'}
            </button>
          )
        })}
      </div>

      {/* Size slider — or typed fallback */}
      {typedMode ? (
        <div className="mb-5">
          <div className="flex items-baseline justify-between mb-2">
            <span className="text-[13px] font-medium" style={{ color: ink.muted }}>
              Size (% of equity)
            </span>
            <button
              onClick={() => setTypedMode(false)}
              className="text-[12px] underline"
              style={{ color: gold.warm }}
            >
              Use slider
            </button>
          </div>
          <input
            type="number"
            min={1}
            max={50}
            step={1}
            value={sizePct}
            onChange={e => setSizePct(Math.max(1, Math.min(50, Number(e.target.value) || 1)))}
            className={cls.input}
            style={{ fontFamily: type_.mono }}
          />
        </div>
      ) : (
        <div className="mb-5">
          <Slider
            value={sizePct}
            min={1}
            max={25}
            step={1}
            onChange={setSizePct}
            suffix="Size of equity"
            format={(v) => `${v}%`}
          />
          <div className="mt-1 text-right">
            <button
              onClick={() => setTypedMode(true)}
              className="text-[11px]"
              style={{ color: ink.faint }}
            >
              Type exact
            </button>
          </div>
        </div>
      )}

      {/* Leverage */}
      <div className="mb-5">
        <Slider
          value={leverage}
          min={1}
          max={5}
          step={1}
          onChange={setLeverage}
          suffix="Leverage"
          format={(v) => `${v}×`}
        />
      </div>

      {/* Notional + entry preview */}
      <div
        className="rounded-xl px-4 py-3 mb-5 flex items-center justify-between flex-wrap gap-3"
        style={{
          background: surface.deep,
          border: `1px solid ${surface.border}`,
        }}
      >
        <div>
          <div className="text-[11px] uppercase tracking-wider mb-0.5" style={{ color: ink.faint }}>
            Notional
          </div>
          <div
            className="tabular-nums"
            style={{ color: ink.hi, fontFamily: type_.mono, fontSize: 20, fontWeight: 600 }}
          >
            {fmtUSD(notional, { decimals: 0 })}
          </div>
        </div>
        <div className="text-right">
          <div className="text-[11px] uppercase tracking-wider mb-0.5" style={{ color: ink.faint }}>
            Entry · {c.symbol}
          </div>
          <div
            className="tabular-nums"
            style={{ color: c.colour || gold.base, fontFamily: type_.mono, fontSize: 20, fontWeight: 600 }}
          >
            {Number.isFinite(entryPrice) ? entryPrice.toFixed(2) : '—'}
          </div>
        </div>
      </div>

      {/* Optional reasoning — quiet, collapsed-feeling. */}
      <input
        type="text"
        value={reasoning}
        onChange={e => setReasoning(e.target.value)}
        placeholder="Why? (optional)"
        className={cls.input + ' mb-5'}
        style={{ fontFamily: type_.serif, fontSize: 14, fontStyle: reasoning ? 'normal' : 'italic' }}
      />

      {/* Primary CTA — pill, gold, hero */}
      <motion.button
        onClick={placeTrade}
        disabled={disabled}
        whileHover={disabled ? {} : { scale: 1.015 }}
        whileTap={disabled ? {} : { scale: 0.97 }}
        transition={{ type: 'spring', stiffness: 380, damping: 22 }}
        className={cls.ctaPrimary + ' w-full'}
        style={{ fontSize: 16, paddingTop: 16, paddingBottom: 16 }}
      >
        {marketClosed
          ? (marketClosedLabel || 'Market closed')
          : allInLocked
          ? 'Locked — All-in already placed'
          : directionBlocked
          ? `Next opening must be ${pairsConstraint}`
          : confirmFlash
          ? '✓ Trade placed'
          : `Place ${direction === 'long' ? 'long' : 'short'} on ${c.symbol || commodityId}`}
      </motion.button>
    </div>
  )
}

// ─── Open positions ─────────────────────────────────────────────────────────

function PositionsPanel({ inverse }) {
  const { state, dispatch } = useStore()
  const positions = state.positions || []
  const open = positions.filter(p => !p.type || p.type === 'normal' || true)  // include all visible
  // Compute live P&L per position.
  return (
    <div
      className="rounded-3xl p-6 sm:p-7"
      style={{
        background: surface.raised,
        border: `1px solid ${surface.borderHi}`,
        boxShadow: '0 1px 0 0 rgba(255,255,255,0.02) inset',
      }}
    >
      <div className="flex items-baseline justify-between mb-5">
        <h3
          style={{
            color: ink.hi,
            fontFamily: type_.serif,
            fontSize: 22,
            fontWeight: 500,
          }}
        >
          Open positions
        </h3>
        <div className="text-[12px]" style={{ color: ink.faint }}>
          {open.length} open
        </div>
      </div>

      {open.length === 0 ? (
        <div
          className="rounded-xl px-4 py-8 text-center text-[14px]"
          style={{
            color: ink.faint,
            background: surface.deep,
            border: `1px dashed ${surface.border}`,
            fontFamily: type_.serif,
            fontStyle: 'italic',
          }}
        >
          No positions yet. Pick a direction, drag the slider, place a trade.
        </div>
      ) : (
        <div className="flex flex-col gap-2.5">
          <AnimatePresence initial={false}>
            {open.map(p => {
              const def = COMMODITIES[p.commodityId] || {}
              const cur = state.prices?.[p.commodityId]
              let pnl = 0
              if (p.type === 'spread') {
                const cA = state.prices?.[p.legA]
                const cB = state.prices?.[p.legB]
                if (cA && p.entryPriceA) pnl += ((cA - p.entryPriceA) / p.entryPriceA) * p.notional
                if (cB && p.entryPriceB) pnl -= ((cB - p.entryPriceB) / p.entryPriceB) * p.notional
              } else if (p.type === 'option') {
                if (cur && p.entryPrice) {
                  const sign = p.optionKind === 'call' ? 1 : -1
                  const intrinsic = Math.max(0, (cur - p.strike) * sign)
                  pnl = (intrinsic / p.entryPrice) * p.notional * 5 - (p.premium || 0)
                }
              } else if (cur && p.entryPrice) {
                const move = (cur - p.entryPrice) / p.entryPrice
                pnl = move * p.notional * (p.direction === 'long' ? 1 : -1)
              }
              const pnlGood = inverse ? pnl < 0 : pnl > 0
              const pnlColor = pnlGood ? st.profit : (pnl === 0 ? ink.muted : st.loss)
              const movePct = cur && p.entryPrice ? ((cur - p.entryPrice) / p.entryPrice) * 100 : 0

              return (
                <motion.div
                  key={p.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{ duration: 0.25 }}
                  className="rounded-xl px-4 py-3.5 flex items-center justify-between gap-3"
                  style={{
                    background: surface.deep,
                    border: `1px solid ${surface.border}`,
                  }}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span
                        className="px-2 py-0.5 rounded-full text-[11px] font-semibold uppercase"
                        style={{
                          background: p.direction === 'long' ? 'rgba(72,187,120,0.12)' : 'rgba(252,129,129,0.12)',
                          color: p.direction === 'long' ? st.profit : st.loss,
                          border: `1px solid ${p.direction === 'long' ? 'rgba(72,187,120,0.3)' : 'rgba(252,129,129,0.3)'}`,
                          letterSpacing: '0.08em',
                          fontSize: 10,
                        }}
                      >
                        {p.type === 'spread' ? 'Spread' : p.type === 'option' ? p.optionKind || 'Option' : p.direction}
                      </span>
                      <span
                        style={{
                          color: ink.hi,
                          fontFamily: type_.serif,
                          fontSize: 17,
                          fontWeight: 500,
                        }}
                      >
                        {def.name || p.commodityId}
                      </span>
                    </div>
                    <div className="text-[12px] tabular-nums" style={{ color: ink.faint, fontFamily: type_.mono }}>
                      {p.type === 'spread'
                        ? `${p.legA} / ${p.legB} · ${fmtUSD(p.notional, { decimals: 0 })}`
                        : `${p.sizePct || '—'}% · ${p.leverage || 1}× · ${fmtUSD(p.notional, { decimals: 0 })}`}
                    </div>
                  </div>
                  <div className="text-right">
                    <div
                      className="tabular-nums"
                      style={{ color: pnlColor, fontFamily: type_.mono, fontSize: 17, fontWeight: 600 }}
                    >
                      {pnl >= 0 ? '+' : ''}{fmtUSD(pnl, { decimals: 0 })}
                    </div>
                    <div className="text-[11px] tabular-nums mt-0.5" style={{ color: ink.faint, fontFamily: type_.mono }}>
                      {movePct >= 0 ? '+' : ''}{movePct.toFixed(2)}%
                    </div>
                  </div>
                  <button
                    onClick={() => dispatch({ type: 'CLOSE_POSITION', id: p.id })}
                    className="px-3 py-2 rounded-xl text-[12px] font-medium transition-colors shrink-0"
                    style={{
                      background: 'transparent',
                      border: `1px solid ${surface.borderHi}`,
                      color: ink.muted,
                    }}
                    onMouseEnter={e => {
                      e.currentTarget.style.borderColor = st.loss
                      e.currentTarget.style.color = st.loss
                    }}
                    onMouseLeave={e => {
                      e.currentTarget.style.borderColor = surface.borderHi
                      e.currentTarget.style.color = ink.muted
                    }}
                  >
                    Close
                  </button>
                </motion.div>
              )
            })}
          </AnimatePresence>
        </div>
      )}
    </div>
  )
}

// ─── Activity ticker ────────────────────────────────────────────────────────

function ActivityTicker() {
  const { state } = useStore()
  const items = useMemo(() => {
    const ev = (state.eventLog || []).slice(-6).reverse()
    return ev
  }, [state.eventLog])
  if (items.length === 0) return null
  return (
    <div
      className="rounded-2xl p-5"
      style={{
        background: surface.raised,
        border: `1px solid ${surface.border}`,
      }}
    >
      <div className="text-[13px] font-medium mb-3" style={{ color: ink.muted }}>
        Recent activity
      </div>
      <ul className="flex flex-col gap-2">
        {items.map((ev, i) => (
          <li
            key={i}
            className="flex items-start gap-3 text-[13px]"
            style={{ color: ink.body, fontFamily: type_.serif }}
          >
            <span
              className="shrink-0 tabular-nums text-[11px] mt-1"
              style={{ color: ink.faint, fontFamily: type_.mono }}
            >
              D{ev.day ?? state.dayIndex}
            </span>
            <span className="leading-snug">{ev.label || ev.text || ev.source}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

// ─── Live equity / P&L pill (sticky right rail header) ─────────────────────

function EquityCard({ inverse, target }) {
  const { state } = useStore()
  const equity = totalEquity(state)
  const start = state.initialCash || 50000
  const pnl = equity - start
  const pnlGood = inverse ? pnl < 0 : pnl > 0
  const pnlColor = pnlGood ? st.profit : (pnl === 0 ? ink.muted : st.loss)
  const pct = (pnl / start) * 100
  return (
    <div
      className="rounded-3xl p-6"
      style={{
        background: `linear-gradient(160deg, ${surface.warm} 0%, ${surface.raised} 100%)`,
        border: `1px solid ${gold.edge}`,
        boxShadow: '0 16px 40px -20px rgba(238,183,101,0.20)',
      }}
    >
      <div className="text-[12px] font-medium mb-2" style={{ color: gold.warm, letterSpacing: '0.02em' }}>
        Your equity
      </div>
      <div
        className="tabular-nums leading-none mb-2"
        style={{
          color: ink.hi,
          fontFamily: type_.mono,
          fontSize: 'clamp(28px, 5vw, 38px)',
          fontWeight: 600,
          letterSpacing: '-0.02em',
        }}
      >
        {fmtUSD(equity, { decimals: 0 })}
      </div>
      <div className="flex items-baseline gap-2" style={{ fontFamily: type_.mono }}>
        <span style={{ color: pnlColor, fontSize: 16, fontWeight: 600 }}>
          {pnl >= 0 ? '+' : ''}{fmtUSD(pnl, { decimals: 0 })}
        </span>
        <span className="text-[13px]" style={{ color: pnlColor, opacity: 0.7 }}>
          ({pnl >= 0 ? '+' : ''}{pct.toFixed(2)}%)
        </span>
      </div>
      {target && (
        <div className="mt-4">
          <div className="flex items-baseline justify-between text-[11px] mb-1.5">
            <span style={{ color: ink.faint }}>Target</span>
            <span style={{ color: ink.muted, fontFamily: type_.mono }}>
              {fmtUSD(target, { decimals: 0 })}
            </span>
          </div>
          <div className="h-1.5 rounded-full overflow-hidden" style={{ background: surface.border }}>
            <motion.div
              className="h-full"
              initial={{ width: 0 }}
              animate={{ width: `${Math.min(100, Math.max(0, ((equity - start) / (target - start)) * 100))}%` }}
              transition={{ type: 'spring', stiffness: 120, damping: 20 }}
              style={{
                background: `linear-gradient(90deg, ${gold.base} 0%, ${gold.warm} 100%)`,
              }}
            />
          </div>
        </div>
      )}
    </div>
  )
}

// ─── Live market status panel ─────────────────────────────────────────────
// Used in place of AdvanceDay when the desk is rendered inside a real-time
// league. Shows market open/closed state + countdown to next tick or open.

function MarketStatus({ liveMarket }) {
  const open = liveMarket.isOpen
  const accent = open ? st.profit : st.warn
  return (
    <div
      className="rounded-full px-5 py-4 flex items-center justify-between"
      style={{
        background: open
          ? `linear-gradient(180deg, rgba(72,187,120,0.10) 0%, rgba(72,187,120,0.04) 100%)`
          : surface.raised,
        border: `1px solid ${open ? 'rgba(72,187,120,0.40)' : surface.borderHi}`,
        boxShadow: open ? '0 8px 24px -10px rgba(72,187,120,0.30)' : 'none',
      }}
    >
      <div className="flex items-center gap-2.5">
        <motion.span
          animate={open ? { opacity: [0.5, 1, 0.5] } : { opacity: 0.5 }}
          transition={{ duration: 1.6, repeat: Infinity }}
          className="w-2 h-2 rounded-full shrink-0"
          style={{ background: accent }}
        />
        <div>
          <div
            style={{
              color: accent,
              fontSize: 11,
              letterSpacing: '0.16em',
              textTransform: 'uppercase',
              fontWeight: 600,
              lineHeight: 1,
            }}
          >
            {open ? 'Market open' : 'Market closed'}
          </div>
          <div
            className="mt-1"
            style={{
              color: ink.muted,
              fontSize: 12,
              fontFamily: type_.mono,
            }}
          >
            {open
              ? `Next tick in ${liveMarket.nextTickIn}`
              : `Opens in ${liveMarket.opensIn}`}
          </div>
        </div>
      </div>
      <div className="text-right">
        <div className="text-[11px]" style={{ color: ink.faint }}>
          {liveMarket.windowLabel}
        </div>
        <div className="text-[11px] tabular-nums mt-0.5" style={{ color: ink.muted, fontFamily: type_.mono }}>
          {liveMarket.dayLabel}
        </div>
      </div>
    </div>
  )
}

// ─── Advance day pill ──────────────────────────────────────────────────────

function AdvanceDay({ dayInComp, totalDays, disabled, onAdvance }) {
  return (
    <motion.button
      onClick={onAdvance}
      disabled={disabled}
      whileHover={disabled ? {} : { scale: 1.02 }}
      whileTap={disabled ? {} : { scale: 0.97 }}
      transition={{ type: 'spring', stiffness: 360, damping: 22 }}
      className="w-full"
      style={{
        padding: '18px 24px',
        borderRadius: 9999,
        background: disabled
          ? surface.raised
          : `linear-gradient(180deg, ${gold.warm} 0%, ${gold.base} 100%)`,
        color: disabled ? ink.faint : surface.deep,
        border: disabled ? `1px solid ${surface.borderHi}` : 'none',
        fontFamily: type_.serif,
        fontSize: 17,
        fontWeight: 600,
        letterSpacing: '0.01em',
        cursor: disabled ? 'not-allowed' : 'pointer',
        boxShadow: disabled
          ? 'none'
          : '0 12px 36px -8px rgba(238,183,101,0.40), 0 0 0 1px rgba(255,224,102,0.30) inset',
      }}
    >
      Advance to day {Math.min(dayInComp + 1, totalDays)} of {totalDays} →
    </motion.button>
  )
}

// ─── Root desk ──────────────────────────────────────────────────────────────

// `liveMarket` (optional): when provided, swaps the click-to-advance pill
// for a live market-status panel and disables trade entry while closed.
// Shape: { isOpen, nextTickIn, opensIn, windowLabel, dayLabel,
//          marketClosedLabel }
export default function CompetitionDesk({ scenario, dayInComp, meta, liveMarket }) {
  const { state, dispatch } = useStore()
  const [activeSymbol, setActiveSymbol] = useState(scenario.focusCommodity || DEFAULT_SYMBOLS[0])

  // Build the trade-able commodity set: pin focusCommodity first.
  const symbols = useMemo(() => {
    const set = []
    const focus = scenario.focusCommodity
    if (focus && COMMODITIES[focus]) set.push(focus)
    for (const id of DEFAULT_SYMBOLS) {
      if (!set.includes(id) && COMMODITIES[id]) set.push(id)
    }
    return set
  }, [scenario.id])

  // Format gating mirrors what middleware in CompetitionGameView enforces.
  const positions = state.positions || []
  const closed = state.closedTrades || []
  const allInLocked =
    scenario.format === 'all-in' && (positions.length > 0 || closed.length > 0)

  // Pairs Week: figure out which side the next open MUST be (if any).
  let pairsConstraint = null
  if (scenario.format === 'pairs-week') {
    let longs = 0, shorts = 0
    for (const p of positions) {
      if (p.type === 'spread' || p.type === 'option') continue
      if (p.direction === 'long') longs++
      else if (p.direction === 'short') shorts++
    }
    if (longs - shorts > 0) pairsConstraint = 'short'
    else if (shorts - longs > 0) pairsConstraint = 'long'
  }

  const inverse = scenario.format === 'inverse-week'
  const target = scenario.format === 'speedrun' ? (scenario.speedrunTargetEquity || 100000) : null

  const atEnd = dayInComp >= scenario.durationDays

  function advanceDay() {
    dispatch({ type: 'STEP_MARKET' })
  }

  return (
    <div className="px-4 sm:px-6 py-5 sm:py-7 max-w-6xl mx-auto">
      {/* Two-column on desktop: chart hero (left, wide), equity rail (right) */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-5 mb-5">
        <motion.div {...mo.fadeUp}>
          <HeroChart
            commodityId={activeSymbol}
            openPositions={positions}
            onChangeCommodity={setActiveSymbol}
            symbols={symbols}
          />
        </motion.div>

        <motion.div
          {...mo.fadeUp}
          transition={{ ...mo.fadeUp.transition, delay: 0.05 }}
          className="flex flex-col gap-4"
        >
          <EquityCard inverse={inverse} target={target} />
          {liveMarket ? (
            <MarketStatus liveMarket={liveMarket} />
          ) : (
            <AdvanceDay
              dayInComp={dayInComp}
              totalDays={scenario.durationDays}
              disabled={atEnd}
              onAdvance={advanceDay}
            />
          )}
          <ActivityTicker />
        </motion.div>
      </div>

      {/* Trade controls + open positions, side-by-side on desktop */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <motion.div
          {...mo.fadeUp}
          transition={{ ...mo.fadeUp.transition, delay: 0.1 }}
        >
          <TradeEntry
            commodityId={activeSymbol}
            allInLocked={allInLocked}
            pairsConstraint={pairsConstraint}
            marketClosed={liveMarket && !liveMarket.isOpen}
            marketClosedLabel={liveMarket?.marketClosedLabel}
          />
        </motion.div>

        <motion.div
          {...mo.fadeUp}
          transition={{ ...mo.fadeUp.transition, delay: 0.15 }}
        >
          <PositionsPanel inverse={inverse} />
        </motion.div>
      </div>
    </div>
  )
}
