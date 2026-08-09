// MarketsOverview.jsx — the Markets tab landing, per design/references/
// 08_Markets_Overview.png (1586×992, scaled ×0.913). Hosts the market
// table, top movers, desk watchlist, computed correlations, group
// indices and the catalyst list — every number derived from live game
// state (prices, price history, the firm's commodity pool, and the
// scheduled-event calendar). The old MarketsPage stays reachable as the
// full desk view (charting + trading) via the table's footer link and
// the row click-through.

import React, { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { useStore } from '../state/store.jsx'
import { RefIcon, ref, RefLabel, RefCard, RefLinkRow, RefFooter } from './shared/RefKit.jsx'
import { sfx } from '../utils/sound.js'
import { COMMODITIES, COMMODITY_LIST, EXCHANGES } from '../engine/commodities.js'
import { deskPoolForFirm } from '../data/firms.js'
import { SCHEDULED_EVENTS } from '../engine/events.js'
import { motion as mo } from '../styles/tokens.js'

const GREEN = '#52BD82'
const RED = '#E0564C'
const GROUP_ICONS = { energy: 'flame', metals: 'ingot', grains: 'leaf', softs: 'leaf' }
const GROUP_LABEL = { energy: 'Energy', metals: 'Metals', grains: 'Agriculture', softs: 'Softs' }

function pearson(a, b) {
  const n = Math.min(a.length, b.length)
  if (n < 3) return null
  const as = a.slice(-n), bs = b.slice(-n)
  const ma = as.reduce((x, y) => x + y, 0) / n
  const mb = bs.reduce((x, y) => x + y, 0) / n
  let num = 0, da = 0, db = 0
  for (let i = 0; i < n; i++) {
    num += (as[i] - ma) * (bs[i] - mb)
    da += (as[i] - ma) ** 2
    db += (bs[i] - mb) ** 2
  }
  const den = Math.sqrt(da * db)
  return den ? num / den : null
}

function Spark({ pts, w = 96, h = 26, color }) {
  if (!pts || pts.length < 2) return null
  const lo = Math.min(...pts), hi = Math.max(...pts)
  const span = hi - lo || 1
  const path = pts.map((p, i) => `${(i / (pts.length - 1)) * w},${h - 3 - ((p - lo) / span) * (h - 6)}`).join(' ')
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
      <polyline points={path} fill="none" stroke={color} strokeWidth="1.4" strokeLinejoin="round" />
    </svg>
  )
}

export default function MarketsOverview({ onOpenDetail, onOpenDesk, onOpenFlows, onNav }) {
  const { state } = useStore()
  const [filter, setFilter] = useState('All')

  // Market rows: every listed market the engine simulates, with live
  // stats. The desk's own pool stays surfaced via the watchlist and
  // quick filters.
  const rows = useMemo(() => {
    const pool = COMMODITY_LIST.map(c => c.id)
    return pool.map(id => {
      const cm = COMMODITIES[id] || {}
      const h = (state.history?.priceHistory?.[id] || []).map(p => p.price)
      const price = state.prices?.[id] ?? h[h.length - 1] ?? cm.base ?? 0
      const prev = h[h.length - 2] ?? price
      const wk = h[h.length - 8] ?? prev
      return {
        id, cm,
        name: cm.name || id,
        group: GROUP_LABEL[cm.group] || 'Energy',
        icon: GROUP_ICONS[cm.group] || 'droplet',
        exch: EXCHANGES[id] || 'ICE',
        unit: cm.unit || 'lot',
        price,
        d: prev ? ((price - prev) / prev) * 100 : 0,
        w: wk ? ((price - wk) / wk) * 100 : 0,
        spark: h.slice(-14),
      }
    })
  }, [state.firmId, state.prices, state.history])

  const groups = ['All', ...new Set(rows.map(r => r.group))]
  const visible = rows.filter(r => filter === 'All' || r.group === filter)
  const movers = [...rows].sort((a, b) => b.d - a.d)
  const gainers = movers.filter(m => m.d > 0).slice(0, 4)
  const losers = movers.filter(m => m.d < 0).slice(-3).reverse()

  // Watchlist = the desk's own markets.
  const watch = deskPoolForFirm(state.firmId).slice(0, 5).map(id => rows.find(r => r.id === id)).filter(Boolean)

  // 30-day correlations between the desk's lead markets and the wider
  // board (biggest movers outside the desk).
  const corr = useMemo(() => {
    const lead = (watch.length >= 3 ? watch : rows).slice(0, 3)
    const leadIds = new Set(lead.map(l => l.id))
    const others = [...rows].filter(r => !leadIds.has(r.id))
      .sort((a, b) => Math.abs(b.d) - Math.abs(a.d)).slice(0, 5)
    const series = (id) => (state.history?.priceHistory?.[id] || []).slice(-30).map(p => p.price)
    return {
      cols: lead,
      rows: others.map(o => ({
        name: o.name,
        vals: lead.map(l => pearson(series(o.id), series(l.id))),
      })),
    }
  }, [rows, watch, state.history])

  // Group indices: average of pool prices normalized to 1,000 thirty days back.
  const indices = useMemo(() => {
    const byGroup = {}
    for (const r of rows) {
      const h = (state.history?.priceHistory?.[r.id] || []).map(p => p.price)
      if (h.length < 2) continue
      const base = h[Math.max(0, h.length - 31)]
      const lvl = base ? (r.price / base) : 1
      const prevLvl = base ? ((h[h.length - 2] ?? r.price) / base) : 1
      ;(byGroup[r.group] ||= []).push({ lvl, prevLvl })
    }
    const mk = (name, arr) => {
      const lvl = 1000 * arr.reduce((a, x) => a + x.lvl, 0) / arr.length
      const prev = 1000 * arr.reduce((a, x) => a + x.prevLvl, 0) / arr.length
      return { name, lvl, chg: prev ? ((lvl - prev) / prev) * 100 : 0 }
    }
    const all = Object.values(byGroup).flat()
    return [
      all.length ? mk('Commodity Index (CCI)', all) : null,
      ...Object.entries(byGroup).map(([g, arr]) => mk(`${g} Index`, arr)),
    ].filter(Boolean).slice(0, 5)
  }, [rows, state.history])

  // Catalysts: coming scheduled events with a coarse impact read.
  const catalysts = useMemo(() => {
    const out = []
    const today = state.calendar?.day
    if (today == null) return out
    const times = ['08:30', '10:00', '14:30', '15:45', '20:30']
    for (let offset = 0; offset <= 31 && out.length < 5; offset++) {
      const probe = { ...state, calendar: { ...state.calendar, day: ((today - 1 + offset) % 31) + 1 } }
      for (const ev of SCHEDULED_EVENTS) {
        try {
          if (ev.fires(probe) && !out.some(o => o.title === ev.title)) {
            const impact = /opec|fed|fomc|rate/i.test(ev.title) ? 'High' : /inventor|storage|pmi/i.test(ev.title) ? 'Medium' : 'Low'
            out.push({ time: times[out.length], title: ev.title, impact })
          }
        } catch { /* needs richer state */ }
      }
    }
    return out
  }, [state.dayIndex])

  const fmtP = (n) => n >= 100 ? `$${n.toLocaleString('en-US', { maximumFractionDigits: 2, minimumFractionDigits: 2 })}` : `$${n.toFixed(2)}`
  const pct = (n) => `${n >= 0 ? '+' : ''}${n.toFixed(2)}%`
  const pc = (n) => (n >= 0 ? GREEN : RED)
  const open = (id) => { sfx.click(); onOpenDetail && onOpenDetail(id) }

  const ROW_H = 32.5
  const bottomTop = Math.max(244 + visible.length * ROW_H + 74, 674) + 24

  return (
    <div className="relative mx-auto w-full" style={{ maxWidth: 1448, minHeight: Math.max(900, bottomTop + 186 + 110), background: ref.bg }}>
      <motion.div {...mo.fadeUp} className="absolute inset-0">
        <RefLabel top={92} left={58}>Career mode</RefLabel>
        <h1 className="absolute" style={{ top: 112, left: 57, fontFamily: ref.serif, color: '#FCFBFA', fontSize: 42, fontWeight: 600, lineHeight: 1, whiteSpace: 'nowrap' }}>
          Markets Overview
        </h1>
        <div className="absolute" style={{ top: 168, left: 58, fontSize: 15, color: '#9B9BA0', lineHeight: 1 }}>Real markets. Real data. Real decisions.</div>

        {/* Group filter pills */}
        <div className="absolute flex" style={{ left: 58, top: 196, gap: 8 }}>
          {groups.map(g => (
            <button key={g} onClick={() => { sfx.click(); setFilter(g) }}
              style={{
                height: 32, padding: '0 16px', borderRadius: 8, fontSize: 13.5, lineHeight: '30px',
                color: filter === g ? '#0A0E14' : '#A6A5A9', fontWeight: filter === g ? 600 : 400,
                background: filter === g ? '#EEB765' : 'transparent',
                border: `1px solid ${filter === g ? '#EEB765' : 'rgba(255,255,255,0.14)'}`,
              }}>
              {g}
            </button>
          ))}
        </div>
        <div className="absolute flex items-center" style={{ right: 53, top: 200, gap: 8 }}>
          <span style={{ fontSize: 13, color: '#85858A' }}>Quick filters:</span>
          {watch.slice(0, 4).map(w => (
            <button key={w.id} onClick={() => open(w.id)}
              style={{ height: 26, padding: '0 12px', borderRadius: 7, fontSize: 12.5, lineHeight: '24px', color: '#B9B8B6', border: '1px solid rgba(255,255,255,0.14)' }}>
              {w.name.split(' ')[0]}
            </button>
          ))}
        </div>

        {/* ── Market table ─────────────────────────────────────────── */}
        <RefCard left={57} top={244} width={950} height={visible.length * ROW_H + 74} />
        {['Commodity', 'Category', 'Last price', 'Daily change', 'Weekly change', 'Trend (7d)'].map((h, i) => (
          <RefLabel key={h} top={266} left={[93, 320, 430, 585, 725, 862][i]} color="#85858A" size={11.5}>{h}</RefLabel>
        ))}
        {visible.map((r, i) => {
          const y = 292 + i * ROW_H
          return (
            <button key={r.id} onClick={() => open(r.id)} className="absolute text-left group"
              style={{ left: 70, top: y, width: 925, height: ROW_H }}>
              <span className="absolute rounded-full flex items-center justify-center"
                style={{ left: 4, top: 3.5, width: 25, height: 25, border: '1px solid rgba(232,175,98,0.7)', color: ref.gold }}>
                <RefIcon name={r.icon} size={12} stroke={1.6} />
              </span>
              <span className="absolute group-hover:text-white" style={{ left: 42, top: 3, fontSize: 13.5, fontWeight: 500, color: '#EFEFEB', lineHeight: 1, whiteSpace: 'nowrap' }}>{r.name}</span>
              <span className="absolute" style={{ left: 42, top: 19, fontSize: 10.5, color: '#5F6165', letterSpacing: '0.06em', lineHeight: 1 }}>{r.exch}</span>
              <span className="absolute" style={{ left: 250, top: 9, fontSize: 13, color: '#9B9BA0', lineHeight: 1 }}>{r.group}</span>
              <span className="absolute text-right" style={{ left: 300, top: 9, width: 110, fontSize: 13.5, fontWeight: 500, color: '#FCFBFA', fontVariantNumeric: 'tabular-nums', lineHeight: 1 }}>{fmtP(r.price)}</span>
              <span className="absolute" style={{ left: 416, top: 10, fontSize: 11, color: '#5F6165', lineHeight: 1 }}>/{r.unit}</span>
              <span className="absolute" style={{ left: 520, top: 9, fontSize: 13.5, color: pc(r.d), fontVariantNumeric: 'tabular-nums', lineHeight: 1 }}>{pct(r.d)}</span>
              <span className="absolute" style={{ left: 660, top: 9, fontSize: 13.5, color: pc(r.w), fontVariantNumeric: 'tabular-nums', lineHeight: 1 }}>{pct(r.w)}</span>
              <span className="absolute" style={{ left: 790, top: 2 }}><Spark pts={r.spark} color={pc(r.w)} /></span>
            </button>
          )
        })}
        <RefLinkRow left={93} top={292 + visible.length * ROW_H + 10} size={14} onClick={() => { onOpenDesk && onOpenDesk() }}>Open full desk view</RefLinkRow>
        <RefLinkRow left={300} top={292 + visible.length * ROW_H + 10} size={14} onClick={() => { onOpenFlows && onOpenFlows() }}>Physical flows</RefLinkRow>

        {/* ── Top movers ───────────────────────────────────────────── */}
        <RefCard left={1023} top={244} width={368} height={430} />
        <RefLabel top={266} left={1043} color="#D3D2D2">Top movers (today)</RefLabel>
        {[...gainers, ...losers].map((m, i) => {
          const y = 296 + i * 41 + (i >= gainers.length ? 14 : 0)
          return (
            <button key={m.id} onClick={() => open(m.id)} className="absolute text-left" style={{ left: 1043, top: y, width: 328, height: 38 }}>
              <span className="absolute rounded-full flex items-center justify-center"
                style={{ left: 0, top: 2, width: 28, height: 28, border: '1px solid rgba(232,175,98,0.7)', color: ref.gold }}>
                <RefIcon name={m.icon} size={13} stroke={1.6} />
              </span>
              <span className="absolute" style={{ left: 44, top: 2, fontSize: 13.5, fontWeight: 500, color: '#EFEFEB', lineHeight: 1, whiteSpace: 'nowrap' }}>{m.name}</span>
              <span className="absolute" style={{ left: 44, top: 19, fontSize: 10.5, color: '#5F6165', letterSpacing: '0.06em', lineHeight: 1 }}>{m.exch}</span>
              <span className="absolute text-right" style={{ right: 26, top: 8, fontSize: 13.5, color: pc(m.d), lineHeight: 1 }}>{pct(m.d)}</span>
              <span className="absolute" style={{ right: 0, top: 6, fontSize: 14, color: pc(m.d) }}>{m.d >= 0 ? '↗' : '↓'}</span>
            </button>
          )
        })}
        {gainers.length > 0 && losers.length > 0 && (
          <span className="absolute" style={{ left: 1043, top: 296 + gainers.length * 41 + 4, width: 328, height: 1, background: 'rgba(255,255,255,0.08)' }} />
        )}
        <RefLinkRow left={1043} top={296 + (gainers.length + losers.length) * 41 + 24} size={14} onClick={() => { onOpenDesk && onOpenDesk() }}>View all movers</RefLinkRow>

        {/* ── Bottom cards ─────────────────────────────────────────── */}
        {(() => {
          const top = Math.max(244 + visible.length * ROW_H + 74, 674) + 24
          return (
            <>
              {/* My watchlist */}
              <RefCard left={57} top={top} width={318} height={186} />
              <RefLabel top={top + 20} left={77} color="#D3D2D2">My watchlist</RefLabel>
              {watch.map((w, i) => (
                <button key={w.id} onClick={() => open(w.id)} className="absolute text-left" style={{ left: 77, top: top + 46 + i * 24, width: 278, height: 22 }}>
                  <span className="absolute" style={{ left: 0, top: 4, fontSize: 12.5, color: '#D3D2D2', lineHeight: 1, whiteSpace: 'nowrap', maxWidth: 140, overflow: 'hidden', textOverflow: 'ellipsis' }}>{w.name}</span>
                  <span className="absolute text-right" style={{ right: 62, top: 4, fontSize: 12.5, color: '#FCFBFA', fontVariantNumeric: 'tabular-nums', lineHeight: 1 }}>{fmtP(w.price)}</span>
                  <span className="absolute text-right" style={{ right: 0, top: 4, fontSize: 12.5, color: pc(w.d), lineHeight: 1 }}>{pct(w.d)}</span>
                </button>
              ))}
              <RefLinkRow left={77} top={top + 158} size={13.5} onClick={() => { onOpenDesk && onOpenDesk() }}>Go to watchlist</RefLinkRow>

              {/* Correlated markets */}
              <RefCard left={391} top={top} width={330} height={186} />
              <RefLabel top={top + 20} left={411} color="#D3D2D2">Correlated markets (30d)</RefLabel>
              {corr.cols.map((c, i) => (
                <RefLabel key={c.id} top={top + 46} left={531 + i * 58} color="#85858A" size={10.5}>{c.name.split(' ')[0]}</RefLabel>
              ))}
              {corr.rows.map((r, i) => (
                <React.Fragment key={r.name}>
                  <span className="absolute" style={{ left: 411, top: top + 64 + i * 21, fontSize: 12, color: '#9B9BA0', lineHeight: 1, whiteSpace: 'nowrap', maxWidth: 112, overflow: 'hidden', textOverflow: 'ellipsis' }}>{r.name}</span>
                  {r.vals.map((v, j) => (
                    <span key={j} className="absolute" style={{ left: 531 + j * 58, top: top + 64 + i * 21, fontSize: 12, color: v == null ? '#5F6165' : v >= 0 ? GREEN : RED, fontVariantNumeric: 'tabular-nums', lineHeight: 1 }}>
                      {v == null ? '—' : v.toFixed(2)}
                    </span>
                  ))}
                </React.Fragment>
              ))}
              <RefLinkRow left={411} top={top + 158} size={13.5} onClick={() => { onOpenDesk && onOpenDesk() }}>View correlations</RefLinkRow>

              {/* Market snapshot */}
              <RefCard left={737} top={top} width={318} height={186} />
              <RefLabel top={top + 20} left={757} color="#D3D2D2">Market snapshot</RefLabel>
              {indices.map((ix, i) => (
                <React.Fragment key={ix.name}>
                  <span className="absolute" style={{ left: 757, top: top + 48 + i * 24, fontSize: 12.5, color: '#9B9BA0', lineHeight: 1, whiteSpace: 'nowrap' }}>{ix.name}</span>
                  <span className="absolute text-right" style={{ right: 133, top: top + 48 + i * 24, fontSize: 12.5, color: '#FCFBFA', fontVariantNumeric: 'tabular-nums', lineHeight: 1 }}>
                    {ix.lvl.toLocaleString('en-US', { maximumFractionDigits: 2, minimumFractionDigits: 2 })}
                  </span>
                  <span className="absolute text-right" style={{ right: 75, top: top + 48 + i * 24, fontSize: 12.5, color: pc(ix.chg), lineHeight: 1 }}>{pct(ix.chg)}</span>
                </React.Fragment>
              ))}
              <RefLinkRow left={757} top={top + 158} size={13.5} onClick={() => { onOpenDesk && onOpenDesk() }}>Explore indices</RefLinkRow>

              {/* Today's catalysts */}
              <RefCard left={1073} top={top} width={318} height={186} />
              <RefLabel top={top + 20} left={1093} color="#D3D2D2">Today's catalysts</RefLabel>
              {catalysts.map((c, i) => (
                <React.Fragment key={c.title + i}>
                  <span className="absolute" style={{ left: 1093, top: top + 48 + i * 21, fontSize: 12, color: '#85858A', fontFamily: "'JetBrains Mono', monospace", lineHeight: 1 }}>{c.time}</span>
                  <span className="absolute" style={{ left: 1140, top: top + 48 + i * 21, fontSize: 12, color: '#D3D2D2', lineHeight: 1, whiteSpace: 'nowrap', maxWidth: 140, overflow: 'hidden', textOverflow: 'ellipsis' }}>{c.title}</span>
                  <span className="absolute text-right" style={{ right: 104, top: top + 48 + i * 21, fontSize: 11.5, color: '#9B9BA0', lineHeight: 1 }}>{c.impact}</span>
                  <span className="absolute flex" style={{ right: 77, top: top + 49 + i * 21, gap: 2.5 }}>
                    {[0, 1, 2].map(d => (
                      <span key={d} className="rounded-full" style={{ width: 5, height: 5, background: d < ({ High: 3, Medium: 2, Low: 1 }[c.impact] || 1) ? ref.gold : 'rgba(255,255,255,0.15)' }} />
                    ))}
                  </span>
                </React.Fragment>
              ))}
              {!catalysts.length && <div className="absolute" style={{ left: 1093, top: top + 52, fontSize: 12.5, color: '#5F6165' }}>Quiet calendar this month.</div>}
              <RefLinkRow left={1093} top={top + 158} size={13.5} onClick={() => onNav && onNav('weekly')}>View full calendar</RefLinkRow>

              <RefFooter top={top + 218} />
            </>
          )
        })()}
      </motion.div>
    </div>
  )
}
