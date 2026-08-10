// BookPortfolio.jsx — the book screen, per design/references/
// 11_Book_Portfolio.png. Everything is the live book: the stat tiles,
// the positions table (entry/mark/unrealised/stops from each position),
// realised P&L from the closed-trade ledger, the asset-class donut and
// risk concentrations from real notionals, and detected offsetting
// pairs as hedges. Row "Close" buttons dispatch the store's real
// CLOSE_POSITION action.

import React, { useMemo } from 'react'
import { motion } from 'framer-motion'
import { useStore, currentPnL } from '../state/store.jsx'
import { RefIcon, ref, RefLabel, RefCard, RefLinkRow, RefFooter } from './shared/RefKit.jsx'
import { sfx } from '../utils/sound.js'
import { COMMODITIES } from '../engine/commodities.js'
import { rankById } from '../engine/ranks.js'
import { deskLabelForFirm } from '../data/firms.js'
import { motion as mo } from '../styles/tokens.js'

const GREEN = '#52BD82'
const RED = '#E0564C'
const GROUP_ICONS = { energy: 'flame', metals: 'ingot', grains: 'leaf', softs: 'leaf' }
const GROUP_LABEL = { energy: 'Energy', metals: 'Metals', grains: 'Agriculture', softs: 'Softs' }
const DONUT_COLORS = ['#EEB765', '#C98A45', '#8A6B3A', '#63B3ED', '#5F6165']

export default function BookPortfolio({ onOpenStats, onOpenArchive, onNav }) {
  const { state, dispatch } = useStore()
  const rank = rankById(state.rank)
  const positions = state.positions || []
  const statSum = Object.values(state.stats || {}).reduce((a, b) => a + (b || 0), 0)
  const level = Math.max(1, Math.floor(statSum / 10))
  const careerYear = Math.floor((state.daysPlayed || 0) / 252) + 1

  const rows = useMemo(() => positions.map(p => {
    const cm = COMMODITIES[p.commodityId] || {}
    const mark = state.prices?.[p.commodityId] ?? p.entryPrice ?? 0
    const dir = p.direction === 'short' ? -1 : 1
    const upnl = (mark - (p.entryPrice || 0)) * (p.qty || 0) * dir
    return {
      id: p.id, name: cm.name || p.commodityId, code: cm.symbol || p.commodityId,
      icon: GROUP_ICONS[cm.group] || 'droplet', group: cm.group,
      dir: p.direction === 'short' ? 'SHORT' : 'LONG',
      size: `${Math.round(p.qty || 0).toLocaleString('en-US')} ${cm.unit || 'lots'}`,
      entry: p.entryPrice || 0, mark, upnl,
      stop: p.stopLoss != null ? (p.entryPrice * (1 + (p.direction === 'short' ? 1 : -1) * p.stopLoss)) : null,
      notional: Math.abs(p.notional ?? (p.qty || 0) * (p.entryPrice || 0)),
    }
  }), [positions, state.prices])

  const gross = rows.reduce((a, r) => a + r.notional, 0)
  const upnlRaw = currentPnL(state)
  const upnl = Number.isFinite(upnlRaw) ? upnlRaw : rows.reduce((a, r) => a + r.upnl, 0)
  const realized = (state.closedTrades || []).reduce((a, t) => a + (t.pnl || 0), 0)
  const bookCap = (typeof state.bookSize === 'number' ? state.bookSize : rank?.bookSize) || 0
  const maxAllow = bookCap * (rank?.maxLeverage || 1)
  const riskPct = maxAllow ? Math.min(99, Math.round((gross / maxAllow) * 100)) : 0
  const availRisk = Math.max(0, maxAllow - gross)

  // Exposure by asset class.
  const byGroup = useMemo(() => {
    const m = new Map()
    for (const r of rows) m.set(r.group, (m.get(r.group) || 0) + r.notional)
    const total = gross || 1
    return [...m.entries()].sort((a, b) => b[1] - a[1]).map(([g, v], i) => ({
      label: GROUP_LABEL[g] || 'Other', pct: Math.round((v / total) * 100), color: DONUT_COLORS[i % DONUT_COLORS.length],
    }))
  }, [rows, gross])

  // Top concentrations by single-line share of the book.
  const conc = rows.map(r => ({ name: r.name, pct: gross ? Math.round((r.notional / gross) * 100) : 0 }))
    .sort((a, b) => b.pct - a.pct).slice(0, 3)

  // Hedge detection: same commodity, opposite directions.
  const hedges = useMemo(() => {
    const out = []
    const byId = new Map()
    for (const r of rows) {
      const prev = byId.get(r.name)
      if (prev && prev.dir !== r.dir) out.push({ pair: `${r.name} long vs short`, size: r.size })
      else byId.set(r.name, r)
    }
    return out
  }, [rows])

  const fmtN = (n) => `$${Math.round(Math.abs(n)).toLocaleString('en-US')}`
  const signed = (n) => `${n >= 0 ? '+' : '−'}${fmtN(n)}`
  const fmtBig = (n) => (n >= 1e6 ? `$${(n / 1e6).toFixed(1)}m` : fmtN(n))
  const closeRow = (id) => { sfx.click(); dispatch({ type: 'CLOSE_POSITION', id }) }

  // Donut geometry.
  const donut = useMemo(() => {
    let acc = 0
    return byGroup.map(g => {
      const a0 = (acc / 100) * Math.PI * 2 - Math.PI / 2
      acc += g.pct
      const a1 = (acc / 100) * Math.PI * 2 - Math.PI / 2
      const large = g.pct > 50 ? 1 : 0
      const r = 52, cx = 60, cy = 60
      return { ...g, d: `M${cx + r * Math.cos(a0)},${cy + r * Math.sin(a0)} A${r},${r} 0 ${large} 1 ${cx + r * Math.cos(a1)},${cy + r * Math.sin(a1)}` }
    })
  }, [byGroup])

  const tiles = [
    { l: 'Book capital', v: fmtN(bookCap), icon: 'doc' },
    { l: 'Gross notional', v: fmtBig(gross), icon: 'wallet' },
    { l: 'Unrealised P&L', v: signed(upnl), icon: 'trend', c: upnl >= 0 ? GREEN : RED },
    { l: 'Realised P&L', v: signed(realized), icon: 'pie', c: realized >= 0 ? GREEN : RED },
    { l: 'Risk limit used', v: `${riskPct}%`, icon: 'pie' },
    { l: 'Available risk', v: fmtN(availRisk), icon: 'shield' },
  ]

  const ROW_H = 52
  const tableH = Math.max(1, rows.length) * ROW_H + 118

  return (
    <div className="relative mx-auto w-full" style={{ maxWidth: 1448, minHeight: Math.max(900, 470 + tableH + 120), background: ref.bg }}>
      <motion.div {...mo.fadeUp} className="absolute inset-0">
        <RefLabel top={92} left={58}>Career mode</RefLabel>
        <h1 className="absolute" style={{ top: 112, left: 57, fontFamily: ref.serif, color: '#FCFBFA', fontSize: 42, fontWeight: 600, lineHeight: 1, whiteSpace: 'nowrap' }}>
          Book / Portfolio
        </h1>
        <div className="absolute" style={{ top: 168, left: 58, fontSize: 15, color: '#9B9BA0', lineHeight: 1 }}>
          Manage your positions. Control your risk. Grow your book.
        </div>
        <RefLinkRow right={53} top={118} size={15} onClick={() => { onOpenArchive && onOpenArchive() }}>Trade archive & journal</RefLinkRow>
        <div className="absolute flex items-center" style={{ top: 196, left: 58, color: '#9B9BA0', fontSize: 13.5, gap: 12, lineHeight: 1 }}>
          <span>Year {careerYear}</span>
          <span style={{ color: ref.gold, fontSize: 11 }}>•</span>
          <span>{deskLabelForFirm(state.firmId)}</span>
          <span style={{ color: ref.gold, fontSize: 11 }}>•</span>
          <span>Level {level}</span>
        </div>

        {/* Stat tiles */}
        {tiles.map((t, i) => (
          <React.Fragment key={t.l}>
            <RefCard left={57 + i * 226} top={232} width={210} height={78} />
            <span className="absolute" style={{ left: 77 + i * 226, top: 252, fontSize: 12.5, color: '#9B9BA0', lineHeight: 1, whiteSpace: 'nowrap' }}>{t.l}</span>
            <span className="absolute" style={{ left: 77 + i * 226, top: 272, fontFamily: ref.serif, fontSize: 21, fontWeight: 500, color: t.c || '#FCFBFA', lineHeight: 1, whiteSpace: 'nowrap' }}>{t.v}</span>
            <span className="absolute" style={{ right: 1448 - (57 + i * 226) - 210 + 18, top: 264, color: ref.gold }}><RefIcon name={t.icon} size={18} stroke={1.5} /></span>
          </React.Fragment>
        ))}

        {/* Positions table */}
        <RefCard left={57} top={334} width={1010} height={tableH} />
        <RefLabel top={356} left={77} color="#D3D2D2">Positions</RefLabel>
        <RefLinkRow right={420} top={352} size={14} onClick={() => { onOpenStats && onOpenStats() }}>Review positions</RefLinkRow>
        {['Instrument', 'Direction', 'Size', 'Entry', 'Mark', 'Unrealised P&L', 'Stop', ''].map((h, i) => (
          h && <RefLabel key={h} top={392} left={[77, 320, 430, 560, 660, 760, 920][i]} color="#85858A" size={11}>{h}</RefLabel>
        ))}
        {rows.map((r, i) => {
          const y = 418 + i * ROW_H
          return (
            <React.Fragment key={r.id}>
              <span className="absolute rounded-full flex items-center justify-center"
                style={{ left: 77, top: y + 4, width: 32, height: 32, border: '1px solid rgba(232,175,98,0.7)', color: ref.gold }}>
                <RefIcon name={r.icon} size={14} stroke={1.6} />
              </span>
              <span className="absolute" style={{ left: 122, top: y + 4, fontSize: 14, fontWeight: 500, color: '#EFEFEB', lineHeight: 1, whiteSpace: 'nowrap', maxWidth: 175, overflow: 'hidden', textOverflow: 'ellipsis' }}>{r.name}</span>
              <span className="absolute" style={{ left: 122, top: y + 23, fontSize: 11, color: '#5F6165', letterSpacing: '0.06em', lineHeight: 1 }}>{r.code}</span>
              <span className="absolute" style={{ left: 320, top: y + 8, fontSize: 10.5, fontWeight: 700, letterSpacing: '0.08em', color: r.dir === 'LONG' ? GREEN : RED, border: `1px solid ${r.dir === 'LONG' ? 'rgba(82,189,130,0.5)' : 'rgba(224,86,76,0.5)'}`, borderRadius: 5, padding: '4px 8px', lineHeight: 1 }}>{r.dir}</span>
              <span className="absolute" style={{ left: 430, top: y + 11, fontSize: 13.5, color: '#D3D2D2', fontVariantNumeric: 'tabular-nums', lineHeight: 1, whiteSpace: 'nowrap' }}>{r.size}</span>
              <span className="absolute" style={{ left: 560, top: y + 11, fontSize: 13.5, color: '#D3D2D2', fontVariantNumeric: 'tabular-nums', lineHeight: 1 }}>${r.entry.toFixed(2)}</span>
              <span className="absolute" style={{ left: 660, top: y + 11, fontSize: 13.5, color: '#FCFBFA', fontVariantNumeric: 'tabular-nums', lineHeight: 1 }}>${r.mark.toFixed(2)}</span>
              <span className="absolute" style={{ left: 760, top: y + 11, fontSize: 13.5, color: r.upnl >= 0 ? GREEN : RED, fontVariantNumeric: 'tabular-nums', lineHeight: 1 }}>{signed(r.upnl)}</span>
              <span className="absolute" style={{ left: 920, top: y + 11, fontSize: 13.5, color: '#9B9BA0', fontVariantNumeric: 'tabular-nums', lineHeight: 1 }}>{r.stop != null ? `$${r.stop.toFixed(2)}` : '—'}</span>
              <button onClick={() => closeRow(r.id)}
                className="absolute" style={{ right: 400, top: y + 8, fontSize: 11.5, color: '#A6A5A9', border: '1px solid rgba(255,255,255,0.16)', borderRadius: 6, padding: '4px 10px', lineHeight: 1 }}
                onMouseEnter={e => (e.currentTarget.style.color = RED)}
                onMouseLeave={e => (e.currentTarget.style.color = '#A6A5A9')}>
                Close
              </button>
              <span className="absolute" style={{ left: 77, right: 400, top: y + ROW_H - 6, height: 1, background: 'rgba(255,255,255,0.06)' }} />
            </React.Fragment>
          )
        })}
        {!rows.length && <div className="absolute" style={{ left: 77, top: 430, fontSize: 13.5, color: '#5F6165' }}>No open positions — the book is flat.</div>}
        <span className="absolute" style={{ left: 77, top: 418 + Math.max(1, rows.length) * ROW_H + 16, fontSize: 12.5, color: '#85858A', lineHeight: 1 }}>
          Showing {rows.length} position{rows.length === 1 ? '' : 's'}
        </span>
        <span className="absolute" style={{ left: 560, top: 418 + Math.max(1, rows.length) * ROW_H + 12, fontFamily: ref.serif, fontSize: 17, fontWeight: 500, color: '#FCFBFA', lineHeight: 1 }}>{fmtBig(gross)}</span>
        <span className="absolute" style={{ left: 760, top: 418 + Math.max(1, rows.length) * ROW_H + 12, fontFamily: ref.serif, fontSize: 17, fontWeight: 500, color: upnl >= 0 ? GREEN : RED, lineHeight: 1 }}>{signed(upnl)}</span>

        {/* Right column */}
        <RefCard left={1083} top={334} width={308} height={196} />
        <RefLabel top={356} left={1103} color="#D3D2D2">Exposure by asset class</RefLabel>
        <svg className="absolute" style={{ left: 1103, top: 386 }} width="120" height="120" viewBox="0 0 120 120">
          {donut.length ? donut.map(g => (
            // A single group at 100% has coincident arc endpoints — SVG
            // draws nothing for those, so render a full ring instead.
            g.pct >= 100
              ? <circle key={g.label} cx="60" cy="60" r="52" fill="none" stroke={g.color} strokeWidth="15" />
              : <path key={g.label} d={g.d} fill="none" stroke={g.color} strokeWidth="15" />
          )) : <circle cx="60" cy="60" r="52" fill="none" stroke="rgba(255,255,255,0.10)" strokeWidth="15" />}
        </svg>
        {byGroup.map((g, i) => (
          <React.Fragment key={g.label}>
            <span className="absolute rounded-full" style={{ left: 1245, top: 394 + i * 24, width: 8, height: 8, background: g.color }} />
            <span className="absolute" style={{ left: 1261, top: 392 + i * 24, fontSize: 12.5, color: '#D3D2D2', lineHeight: 1 }}>{g.label}</span>
            <span className="absolute text-right" style={{ right: 73, top: 392 + i * 24, fontSize: 12.5, color: '#9B9BA0', lineHeight: 1 }}>{g.pct}%</span>
          </React.Fragment>
        ))}
        {!byGroup.length && <div className="absolute" style={{ left: 1245, top: 400, fontSize: 12.5, color: '#5F6165' }}>Flat book.</div>}

        <RefCard left={1083} top={546} width={308} height={168} />
        <RefLabel top={568} left={1103} color="#D3D2D2">Top risk concentrations</RefLabel>
        {conc.map((c, i) => (
          <React.Fragment key={`${c.name}-${i}`}>
            <span className="absolute" style={{ left: 1103, top: 596 + i * 32, fontSize: 12.5, color: '#D3D2D2', lineHeight: 1, whiteSpace: 'nowrap', maxWidth: 190, overflow: 'hidden', textOverflow: 'ellipsis' }}>{c.name}</span>
            <span className="absolute text-right" style={{ right: 73, top: 596 + i * 32, fontSize: 12.5, color: '#9B9BA0', lineHeight: 1 }}>{c.pct}%</span>
            <div className="absolute" style={{ left: 1103, top: 610 + i * 32, width: 250, height: 2.5, borderRadius: 2, background: 'rgba(255,255,255,0.10)' }}>
              <div style={{ width: `${c.pct}%`, height: 2.5, borderRadius: 2, background: ref.gold }} />
            </div>
          </React.Fragment>
        ))}
        {!conc.length && <div className="absolute" style={{ left: 1103, top: 600, fontSize: 12.5, color: '#5F6165' }}>No concentrations.</div>}
        <RefLinkRow left={1103} top={682} size={13.5} onClick={() => { onOpenStats && onOpenStats() }}>View full risk breakdown</RefLinkRow>

        <RefCard left={1083} top={730} width={308} height={140} />
        <RefLabel top={752} left={1103} color="#D3D2D2">Hedges</RefLabel>
        {hedges.slice(0, 3).map((h, i) => (
          <React.Fragment key={`${h.pair}-${i}`}>
            <span className="absolute" style={{ left: 1103, top: 780 + i * 24, fontSize: 12.5, color: '#D3D2D2', lineHeight: 1, whiteSpace: 'nowrap', maxWidth: 190, overflow: 'hidden', textOverflow: 'ellipsis' }}>{h.pair}</span>
            <span className="absolute text-right" style={{ right: 73, top: 780 + i * 24, fontSize: 12, color: '#9B9BA0', lineHeight: 1 }}>{h.size}</span>
          </React.Fragment>
        ))}
        {!hedges.length && <div className="absolute" style={{ left: 1103, top: 784, fontSize: 12.5, color: '#5F6165', lineHeight: '17px', maxWidth: 260 }}>No offsetting pairs — the book is outright.</div>}
        <RefLinkRow left={1103} top={838} size={13.5} onClick={() => onNav && onNav('markets')}>Manage hedges</RefLinkRow>

        <RefFooter top={Math.max(900, 470 + tableH + 120) - 60} />
      </motion.div>
    </div>
  )
}
