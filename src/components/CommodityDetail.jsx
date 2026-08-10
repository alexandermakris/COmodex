// CommodityDetail.jsx — per-market drill-down, per design/references/
// 09_Commodity_Detail_Brent_Crude.png (scaled onto the app canvas).
// Mounted from the Markets Overview row click. Every panel is computed
// from live state: price/volume history (the chart's volume bars are the
// engine's real per-day volumes), rolling volatility, classic pivot
// levels, same-group related markets, the trader's own exposure, the
// engine's clearest-signal read as sentiment, and the event log as
// recent catalysts. "Prepare trade thesis" opens the real ticket for
// this market.

import React, { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { useStore } from '../state/store.jsx'
import { RefIcon, ref, RefLabel, RefRing, RefCard, RefLinkRow, RefFooter } from './shared/RefKit.jsx'
import { sfx } from '../utils/sound.js'
import { COMMODITIES, EXCHANGES } from '../engine/commodities.js'
import { extractSignal } from '../engine/brief.js'
import { isMarketOpen } from '../data/citiesV2.js'
import { rankById } from '../engine/ranks.js'
import { motion as mo } from '../styles/tokens.js'

const GREEN = '#52BD82'
const RED = '#E0564C'
const GROUP_LABEL = { energy: 'Energy', metals: 'Metals', grains: 'Agriculture', softs: 'Softs' }
const GROUP_ICONS = { energy: 'flame', metals: 'ingot', grains: 'leaf', softs: 'leaf' }

function stdev(xs) {
  if (xs.length < 2) return 0
  const m = xs.reduce((a, b) => a + b, 0) / xs.length
  return Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / (xs.length - 1))
}

export default function CommodityDetail({ commodityId, onBack, onTrade, onOpenDesk, onNav }) {
  const { state } = useStore()
  const rank = rankById(state.rank)
  const cm = COMMODITIES[commodityId] || {}
  const [range, setRange] = useState('3M')

  const hist = state.history?.priceHistory?.[commodityId] || []
  // Memoized on [hist] (stable across renders within a day — only the
  // day-step reducer replaces the array) so vol30/vol7ago/volSpark below,
  // which key their own memos on this array's identity, actually cache
  // instead of recomputing their O(N) rolling-stdev work on every render.
  const prices = useMemo(() => hist.map(p => p.price), [hist])
  const price = state.prices?.[commodityId] ?? prices[prices.length - 1] ?? cm.base ?? 0
  const prev = prices[prices.length - 2] ?? price
  const wk = prices[prices.length - 8] ?? prev
  const d = prev ? ((price - prev) / prev) * 100 : 0
  const w = wk ? ((price - wk) / wk) * 100 : 0
  const open = state.cityId ? isMarketOpen(state.cityId) : true

  // Chart data with real volumes.
  const RANGE_POINTS = { '1D': 2, '1W': 7, '1M': 22, '3M': 66, 'YTD': 120, '1Y': 252, '5Y': 900 }
  const chart = useMemo(() => {
    const tail = hist.slice(-(RANGE_POINTS[range] || 66))
    if (tail.length < 2) return null
    const W = 900, H = 210, VH = 40
    const ps = tail.map(p => p.price)
    const vs = tail.map(p => p.volume || 0)
    const lo = Math.min(...ps), hi = Math.max(...ps)
    const vmax = Math.max(...vs, 1)
    const span = hi - lo || 1
    const line = ps.map((p, i) => `${(i / (ps.length - 1)) * W},${H - ((p - lo) / span) * (H - 10)}`).join(' ')
    const endY = H - ((ps[ps.length - 1] - lo) / span) * (H - 10)
    return { line, endY, lo, hi, W, H, VH, vs, vmax, days: [tail[0].day, tail[tail.length - 1].day], n: tail.length }
  }, [hist, range])

  // Exposure in this market.
  const mine = (state.positions || []).filter(p => p.commodityId === commodityId)
  const netQty = mine.reduce((a, p) => a + (p.qty || 0) * (p.direction === 'short' ? -1 : 1), 0)
  const avg = mine.length ? mine.reduce((a, p) => a + (p.entryPrice || 0) * Math.abs(p.qty || 0), 0) / mine.reduce((a, p) => a + Math.abs(p.qty || 0), 0) : 0
  const upnl = mine.reduce((a, p) => a + (price - (p.entryPrice || 0)) * (p.qty || 0) * (p.direction === 'short' ? -1 : 1), 0)
  const exposureAll = (state.positions || []).reduce((a, p) => a + Math.abs(p.notional ?? 0), 0)
  const maxAllow = ((typeof state.bookSize === 'number' ? state.bookSize : rank?.bookSize) || 1) * (rank?.maxLeverage || 1)
  const riskPct = Math.min(99, Math.round((exposureAll / maxAllow) * 100))

  // Sentiment from the engine's clearest signal + momentum.
  const signal = useMemo(() => { try { return extractSignal(state) } catch { return null } }, [state.dayIndex])
  const momentum = prices.length > 8 ? ((price - prices[prices.length - 8]) / prices[prices.length - 8]) : 0
  const senti = Math.max(5, Math.min(95, Math.round(50 + momentum * 600 + (signal?.commodity === commodityId ? (signal.direction === 'long' ? 15 : -15) : 0))))
  const sentiLabel = senti >= 60 ? 'Bullish' : senti <= 40 ? 'Bearish' : 'Neutral'

  // Thesis context bullets (trend / vol / next catalyst).
  const vol30 = useMemo(() => {
    const rets = []
    const tail = prices.slice(-31)
    for (let i = 1; i < tail.length; i++) rets.push((tail[i] - tail[i - 1]) / tail[i - 1])
    return stdev(rets) * Math.sqrt(252) * 100
  }, [prices])
  const vol7ago = useMemo(() => {
    const rets = []
    const tail = prices.slice(-38, -7)
    for (let i = 1; i < tail.length; i++) rets.push((tail[i] - tail[i - 1]) / tail[i - 1])
    return stdev(rets) * Math.sqrt(252) * 100
  }, [prices])
  const bullets = [
    `${cm.name || commodityId} ${w >= 0 ? 'has firmed' : 'has softened'} ${Math.abs(w).toFixed(1)}% on the week.`,
    `Realised volatility is running ${vol30.toFixed(1)}% annualised.`,
    signal?.commodity === commodityId ? `Desk signal: ${signal.label} — ${signal.reason}.` : 'No dominant desk signal — trade the levels.',
  ]

  // Catalysts from the event log.
  const catalysts = (state.eventLog || []).slice(-3).reverse().map(e => ({
    day: e.day ?? e.dayIndex ?? state.dayIndex,
    text: e.text || e.log || 'Desk event logged.',
  }))

  // Recent closes + classic pivots.
  const closes = hist.slice(-5).reverse()
  const lastN = prices.slice(-15)
  const hiN = Math.max(...(lastN.length ? lastN : [price]))
  const loN = Math.min(...(lastN.length ? lastN : [price]))
  const pivot = (hiN + loN + price) / 3
  const r1 = 2 * pivot - loN, s1 = 2 * pivot - hiN
  const r2 = pivot + (hiN - loN), s2 = pivot - (hiN - loN)
  const yr = prices.slice(-252)
  const yrLo = Math.min(...(yr.length ? yr : [price])), yrHi = Math.max(...(yr.length ? yr : [price]))

  const related = Object.values(COMMODITIES)
    .filter(c => c.group === cm.group && c.id !== commodityId)
    .slice(0, 5)
    .map(c => {
      const h = state.history?.priceHistory?.[c.id] || []
      const p = state.prices?.[c.id] ?? h[h.length - 1]?.price ?? c.base ?? 0
      const pv = h[h.length - 2]?.price ?? p
      return { id: c.id, name: c.name, exch: EXCHANGES[c.id] || 'ICE', p, d: pv ? ((p - pv) / pv) * 100 : 0 }
    })

  const volSpark = useMemo(() => {
    const rets = []
    for (let i = 1; i < prices.length; i++) rets.push((prices[i] - prices[i - 1]) / prices[i - 1])
    const roll = []
    for (let i = 10; i < rets.length; i++) roll.push(stdev(rets.slice(i - 10, i)))
    return roll.slice(-40)
  }, [prices])

  const fmtP = (n) => `$${n.toLocaleString('en-US', { maximumFractionDigits: 2, minimumFractionDigits: 2 })}`
  const pct = (n) => `${n >= 0 ? '+' : ''}${n.toFixed(2)}%`
  const pc = (n) => (n >= 0 ? GREEN : RED)

  return (
    <div className="relative mx-auto w-full" style={{ maxWidth: 1448, minHeight: 990, background: ref.bg }}>
      <motion.div {...mo.fadeUp} className="absolute inset-0">
        {/* Breadcrumb + identity */}
        <div className="absolute flex items-center" style={{ left: 58, top: 92, gap: 8, fontSize: 13, lineHeight: 1 }}>
          <button onClick={() => { sfx.click(); onBack && onBack() }} style={{ color: ref.gold }}>Markets</button>
          <span style={{ color: '#5F6165' }}>›</span>
          <span style={{ color: '#9B9BA0' }}>{GROUP_LABEL[cm.group] || 'Markets'}</span>
          <span style={{ color: '#5F6165' }}>›</span>
          <span style={{ color: '#9B9BA0' }}>{cm.name || commodityId}</span>
        </div>
        <h1 className="absolute" style={{ top: 118, left: 57, fontFamily: ref.serif, color: '#FCFBFA', fontSize: 38, fontWeight: 600, lineHeight: 1, whiteSpace: 'nowrap' }}>
          {cm.name || commodityId} <span style={{ fontSize: 24, color: '#B9B8B6' }}>({EXCHANGES[commodityId] || 'ICE'})</span>
        </h1>
        <div className="absolute flex items-center" style={{ left: 58, top: 172, gap: 10 }}>
          <span style={{ color: ref.gold }}><RefIcon name={GROUP_ICONS[cm.group] || 'droplet'} size={16} stroke={1.6} /></span>
          <span style={{ fontSize: 13.5, color: '#9B9BA0', lineHeight: 1 }}>Front Month</span>
          <span style={{ color: ref.gold, fontSize: 11 }}>•</span>
          <span style={{ fontSize: 13.5, color: '#9B9BA0', lineHeight: 1 }}>{cm.symbol || commodityId}</span>
          <span style={{ color: ref.gold, fontSize: 11 }}>•</span>
          <span style={{ fontSize: 13.5, color: open ? GREEN : '#9B9BA0', lineHeight: 1 }}>{open ? 'Open' : 'Closed'}</span>
        </div>

        <div className="absolute" style={{ left: 540, top: 108, fontFamily: ref.serif, fontSize: 42, fontWeight: 500, color: '#FCFBFA', lineHeight: 1 }}>{fmtP(price)}</div>
        {[{ v: d, l: 'Today', x: 730 }, { v: w, l: 'This week', x: 850 }].map((c, i) => (
          <React.Fragment key={c.l}>
            {i === 1 && <span className="absolute" style={{ left: 830, top: 112, width: 1, height: 42, background: 'rgba(255,255,255,0.14)' }} />}
            <div className="absolute" style={{ left: c.x, top: 110, fontSize: 15.5, color: pc(c.v), lineHeight: '21px' }}>
              {pct(c.v)}
            </div>
            <div className="absolute" style={{ left: c.x, top: 148, fontSize: 12.5, color: '#85858A', lineHeight: 1 }}>{c.l}</div>
          </React.Fragment>
        ))}
        <div className="absolute" style={{ left: 540, top: 172, fontSize: 12.5, color: '#85858A', lineHeight: 1 }}>
          As of Day {state.dayIndex} · Desk feed
        </div>

        {/* Chart card */}
        <RefCard left={57} top={210} width={950} height={330} />
        <div className="absolute flex" style={{ left: 77, top: 228, gap: 16 }}>
          {Object.keys(RANGE_POINTS).map(r => (
            <button key={r} onClick={() => { sfx.click(); setRange(r) }}
              style={{ fontSize: 13, paddingBottom: 6, lineHeight: 1, color: r === range ? ref.gold : '#85858A', borderBottom: r === range ? `2px solid ${ref.gold}` : '2px solid transparent' }}>
              {r}
            </button>
          ))}
        </div>
        {chart ? (
          <svg className="absolute" style={{ left: 77, top: 262 }} width={chart.W} height={chart.H + chart.VH + 20} viewBox={`0 0 ${chart.W} ${chart.H + chart.VH + 20}`}>
            <defs>
              <linearGradient id="cdFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={ref.gold} stopOpacity="0.20" />
                <stop offset="100%" stopColor={ref.gold} stopOpacity="0" />
              </linearGradient>
            </defs>
            {[0.15, 0.4, 0.65, 0.9].map(f => (
              <line key={f} x1="0" x2={chart.W} y1={chart.H * f} y2={chart.H * f} stroke="rgba(255,255,255,0.06)" strokeWidth="1" />
            ))}
            <polygon points={`0,${chart.H} ${chart.line} ${chart.W},${chart.H}`} fill="url(#cdFill)" />
            <polyline points={chart.line} fill="none" stroke={ref.gold} strokeWidth="1.7" strokeLinejoin="round" />
            {chart.vs.map((v, i) => (
              <rect key={i} x={(i / chart.vs.length) * chart.W} y={chart.H + 8 + (1 - v / chart.vmax) * chart.VH} width={Math.max(1, chart.W / chart.vs.length - 1.5)} height={(v / chart.vmax) * chart.VH} fill="rgba(238,183,101,0.35)" />
            ))}
            {[chart.hi, (chart.hi + chart.lo) / 2, chart.lo].map((v, i) => (
              <text key={i} x={chart.W - 4} y={14 + i * (chart.H - 26) / 2} fill="#85858A" fontSize="11" textAnchor="end">{v.toFixed(2)}</text>
            ))}
            <text x="0" y={chart.H + chart.VH + 18} fill="#5F6165" fontSize="11">Day {chart.days[0]}</text>
            <text x={chart.W - 60} y={chart.H + chart.VH + 18} fill="#5F6165" fontSize="11">Day {chart.days[1]}</text>
            <rect x={chart.W - 58} y={Math.max(2, chart.endY - 10)} width="56" height="18" rx="3" fill={ref.gold} />
            <text x={chart.W - 52} y={Math.max(2, chart.endY - 10) + 13} fill="#0A0E14" fontSize="11" fontWeight="700">{price.toFixed(2)}</text>
          </svg>
        ) : (
          <div className="absolute" style={{ left: 77, top: 330, fontSize: 13.5, color: '#5F6165' }}>No price history yet for this market.</div>
        )}

        {/* Right column */}
        <RefCard left={1023} top={92} width={368} height={168} />
        <RefLabel top={112} left={1043}>Thesis context</RefLabel>
        {bullets.map((b, i) => (
          <React.Fragment key={i}>
            <span className="absolute rounded-full" style={{ left: 1045, top: 140 + i * 26 + 4, width: 4, height: 4, background: '#85858A' }} />
            <span className="absolute" style={{ left: 1060, top: 140 + i * 26, fontSize: 12.5, color: '#B9B8B6', lineHeight: '17px', maxWidth: 315, maxHeight: 17, overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis' }}>{b}</span>
          </React.Fragment>
        ))}
        <RefLinkRow left={1043} top={226} size={14} onClick={() => { onTrade && onTrade(commodityId) }}>Prepare trade thesis</RefLinkRow>

        <RefCard left={1023} top={276} width={368} height={168} />
        <RefRing left={1043} top={294} size={30} icon="wallet" iconSize={13} />
        <RefLabel top={302} left={1084}>Your exposure</RefLabel>
        {[
          { l: 'Net position', v: mine.length ? `${Math.round(netQty).toLocaleString('en-US')} ${cm.unit || 'lots'}` : '—' },
          { l: 'Avg. price', v: mine.length ? fmtP(avg) : '—' },
          { l: 'Unrealized P&L', v: mine.length ? `${upnl >= 0 ? '+' : '−'}$${Math.round(Math.abs(upnl)).toLocaleString('en-US')}` : '—', c: mine.length ? pc(upnl) : undefined },
          { l: 'Risk limit used', v: `${riskPct}%` },
        ].map((r, i) => (
          <React.Fragment key={r.l}>
            <span className="absolute" style={{ left: 1043, top: 336 + i * 22, fontSize: 12.5, color: '#9B9BA0', lineHeight: 1 }}>{r.l}</span>
            <span className="absolute text-right" style={{ right: 77, top: 336 + i * 22, fontSize: 12.5, color: r.c || '#EFEFEB', fontVariantNumeric: 'tabular-nums', lineHeight: 1 }}>{r.v}</span>
          </React.Fragment>
        ))}
        <RefLinkRow left={1043} top={414} size={13.5} onClick={() => { onOpenDesk && onOpenDesk() }}>Manage exposure</RefLinkRow>

        <RefCard left={1023} top={460} width={368} height={160} />
        <RefLabel top={480} left={1043}>Positioning & sentiment</RefLabel>
        <div className="absolute" style={{ left: 1043, top: 508, fontSize: 12.5, color: '#9B9BA0', lineHeight: 1 }}>Desk signal</div>
        <div className="absolute" style={{ left: 1043, top: 526, fontSize: 13.5, fontWeight: 500, color: signal?.commodity === commodityId ? (signal.direction === 'long' ? GREEN : RED) : '#D3D2D2', lineHeight: 1, whiteSpace: 'nowrap', maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {signal?.commodity === commodityId ? `${signal.label} · ${signal.strength}` : 'No dominant signal'}
        </div>
        <div className="absolute" style={{ left: 1043, top: 552, fontSize: 12.5, color: '#9B9BA0', lineHeight: 1 }}>7-day momentum</div>
        <div className="absolute" style={{ left: 1043, top: 570, fontSize: 13.5, color: pc(momentum), lineHeight: 1 }}>{pct(momentum * 100)}</div>
        {/* Gauge */}
        <svg className="absolute" style={{ left: 1252, top: 500 }} width="120" height="76" viewBox="0 0 120 76">
          <path d="M10 66 A50 50 0 0 1 110 66" fill="none" stroke="rgba(255,255,255,0.10)" strokeWidth="7" strokeLinecap="round" />
          <path d="M10 66 A50 50 0 0 1 110 66" fill="none" stroke={senti >= 60 ? GREEN : senti <= 40 ? RED : ref.gold} strokeWidth="7" strokeLinecap="round" strokeDasharray={`${(senti / 100) * 157} 157`} />
          <text x="60" y="52" fill="#FCFBFA" fontSize="20" fontWeight="600" textAnchor="middle" fontFamily="Playfair Display, serif">{senti}</text>
          <text x="60" y="70" fill={senti >= 60 ? GREEN : senti <= 40 ? RED : '#B9B8B6'} fontSize="11" textAnchor="middle">{sentiLabel}</text>
        </svg>

        {/* Bottom cards */}
        {(() => {
          const top = 644
          return (
            <>
              <RefCard left={57} top={top} width={276} height={230} />
              <RefLabel top={top + 20} left={77} color="#D3D2D2">Recent catalysts</RefLabel>
              {catalysts.map((c, i) => (
                <React.Fragment key={i}>
                  <RefRing left={77} top={top + 46 + i * 52} size={26} icon="doc" iconSize={12} />
                  <span className="absolute" style={{ left: 115, top: top + 48 + i * 52, fontSize: 11.5, color: '#85858A', lineHeight: 1 }}>Day {c.day}</span>
                  <span className="absolute" style={{ left: 115, top: top + 63 + i * 52, fontSize: 12, color: '#C9C7C5', lineHeight: '16px', maxWidth: 196, maxHeight: 32, overflow: 'hidden' }}>{c.text}</span>
                </React.Fragment>
              ))}
              {!catalysts.length && <div className="absolute" style={{ left: 77, top: top + 52, fontSize: 12.5, color: '#5F6165' }}>No logged catalysts yet.</div>}
              <RefLinkRow left={77} top={top + 202} size={13.5} onClick={() => onNav && onNav('times')}>View all catalysts</RefLinkRow>

              <RefCard left={349} top={top} width={240} height={230} />
              <RefLabel top={top + 20} left={369} color="#D3D2D2">Volatility</RefLabel>
              <span className="absolute" style={{ left: 369, top: top + 48, fontSize: 12.5, color: '#9B9BA0' }}>30D historical vol</span>
              <span className="absolute text-right" style={{ right: 889 - 570 + 20, top: top + 48, fontSize: 13.5, color: '#FCFBFA' }}>{vol30.toFixed(1)}%</span>
              <span className="absolute" style={{ left: 369, top: top + 72, fontSize: 12.5, color: '#9B9BA0' }}>vs 30D a week ago</span>
              <span className="absolute text-right" style={{ right: 889 - 570 + 20, top: top + 72, fontSize: 13.5, color: pc(vol30 - vol7ago) }}>{pct(vol30 - vol7ago)}</span>
              <span className="absolute" style={{ left: 369, top: top + 100 }}>
                {volSpark.length > 2 && (
                  <svg width="200" height="44" viewBox="0 0 200 44">
                    <polyline
                      points={volSpark.map((v, i) => `${(i / (volSpark.length - 1)) * 200},${42 - (v / Math.max(...volSpark)) * 38}`).join(' ')}
                      fill="none" stroke={ref.gold} strokeWidth="1.4" />
                  </svg>
                )}
              </span>
              <span className="absolute" style={{ left: 369, top: top + 156, fontSize: 12.5, color: '#9B9BA0' }}>52W range</span>
              <span className="absolute" style={{ left: 369, top: top + 174, fontSize: 13, color: '#D3D2D2', fontVariantNumeric: 'tabular-nums' }}>{yrLo.toFixed(2)} — {yrHi.toFixed(2)}</span>
              <RefLinkRow left={369} top={top + 202} size={13.5} onClick={() => { onOpenDesk && onOpenDesk() }}>View volatility</RefLinkRow>

              <RefCard left={605} top={top} width={260} height={230} />
              <RefLabel top={top + 20} left={625} color="#D3D2D2">Recent closes</RefLabel>
              <RefLabel top={top + 48} left={625} color="#85858A" size={10.5}>Day</RefLabel>
              <RefLabel top={top + 48} left={705} color="#85858A" size={10.5}>Close</RefLabel>
              <RefLabel top={top + 48} left={790} color="#85858A" size={10.5}>Change</RefLabel>
              {closes.map((c, i) => {
                const prior = hist[hist.length - 1 - i - 1]?.price ?? c.price
                const ch = prior ? ((c.price - prior) / prior) * 100 : 0
                return (
                  <React.Fragment key={c.day}>
                    <span className="absolute" style={{ left: 625, top: top + 68 + i * 22, fontSize: 12.5, color: '#9B9BA0', fontVariantNumeric: 'tabular-nums' }}>D{c.day}{i === 0 ? ' (last)' : ''}</span>
                    <span className="absolute" style={{ left: 705, top: top + 68 + i * 22, fontSize: 12.5, color: '#EFEFEB', fontVariantNumeric: 'tabular-nums' }}>{c.price.toFixed(2)}</span>
                    <span className="absolute" style={{ left: 790, top: top + 68 + i * 22, fontSize: 12.5, color: pc(ch), fontVariantNumeric: 'tabular-nums' }}>{pct(ch)}</span>
                  </React.Fragment>
                )
              })}
              <RefLinkRow left={625} top={top + 202} size={13.5} onClick={() => { onOpenDesk && onOpenDesk() }}>View full history</RefLinkRow>

              <RefCard left={881} top={top} width={250} height={230} />
              <RefLabel top={top + 20} left={901} color="#D3D2D2">Related markets</RefLabel>
              {related.map((r, i) => (
                <React.Fragment key={r.id}>
                  <span className="absolute" style={{ left: 901, top: top + 50 + i * 26, fontSize: 12.5, color: '#D3D2D2', whiteSpace: 'nowrap', maxWidth: 84, overflow: 'hidden', textOverflow: 'ellipsis' }}>{r.name}</span>
                  <span className="absolute text-right" style={{ right: 1448 - 881 - 250 + 70, top: top + 50 + i * 26, fontSize: 12.5, color: '#FCFBFA', fontVariantNumeric: 'tabular-nums' }}>{fmtP(r.p)}</span>
                  <span className="absolute text-right" style={{ right: 1448 - 881 - 250 + 20, top: top + 50 + i * 26, fontSize: 12, color: pc(r.d) }}>{pct(r.d)}</span>
                </React.Fragment>
              ))}
              {!related.length && <div className="absolute" style={{ left: 901, top: top + 56, fontSize: 12.5, color: '#5F6165' }}>No listed peers.</div>}
              <RefLinkRow left={901} top={top + 202} size={13.5} onClick={() => { sfx.click(); onBack && onBack() }}>View all markets</RefLinkRow>

              <RefCard left={1147} top={top} width={244} height={230} />
              <RefLabel top={top + 20} left={1167} color="#D3D2D2">Key levels</RefLabel>
              {[
                { l: 'Resistance 2', v: r2 }, { l: 'Resistance 1', v: r1 },
                { l: 'Pivot', v: pivot, gold: true },
                { l: 'Support 1', v: s1 }, { l: 'Support 2', v: s2 },
              ].map((r, i) => (
                <React.Fragment key={r.l}>
                  <span className="absolute" style={{ left: 1167, top: top + 50 + i * 26, fontSize: 12.5, color: r.gold ? ref.gold : '#9B9BA0' }}>{r.l}</span>
                  <span className="absolute text-right" style={{ right: 1448 - 1147 - 244 + 20, top: top + 50 + i * 26, fontSize: 12.5, color: r.gold ? ref.gold : '#EFEFEB', fontVariantNumeric: 'tabular-nums' }}>{r.v.toFixed(2)}</span>
                </React.Fragment>
              ))}
              <RefLinkRow left={1167} top={top + 202} size={13.5} onClick={() => { onOpenDesk && onOpenDesk() }}>View chart levels</RefLinkRow>

              <RefFooter top={top + 262} />
            </>
          )
        })()}
      </motion.div>
    </div>
  )
}
