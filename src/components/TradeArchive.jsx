// TradeArchive.jsx — the trade archive & journal, per design/references/
// 14_Trade_Archive_Journal.png. Fully live: the ledger is the closed-
// trade list (entries, exits, P&L, dates), the stat band is computed
// from it (win rate, average win/loss, expectancy), thesis scores are a
// transparent read of each trade's written reasoning depth, and the
// journal panel surfaces the latest real entry with derived lesson tags.

import React, { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { useStore } from '../state/store.jsx'
import { RefIcon, ref, RefLabel, RefCard, RefLinkRow, RefFooter } from './shared/RefKit.jsx'
import { sfx } from '../utils/sound.js'
import { COMMODITIES } from '../engine/commodities.js'
import { motion as mo } from '../styles/tokens.js'

const GREEN = '#52BD82'
const RED = '#E0564C'
const GROUP_ICONS = { energy: 'flame', metals: 'ingot', grains: 'leaf', softs: 'leaf' }
const PAGE = 6

export default function TradeArchive({ onOpenBook, onNav }) {
  const { state } = useStore()
  const [filter, setFilter] = useState('All trades')
  const [page, setPage] = useState(0)

  const trades = useMemo(() => (state.closedTrades || []).slice().reverse().map(t => {
    const cm = COMMODITIES[t.commodityId] || {}
    const day = t.exitDay ?? t.day ?? 0
    const yr = Math.floor(day / 252) + 1
    const reasoning = t.reasoning || ''
    return {
      id: t.id || `${t.commodityId}-${day}`,
      // `day % 252` alone is already correct (0-based within-year day,
      // matching ObjectivesPromotion's convention) — an `|| day` fallback
      // here would misfire on exact multiples of 252, since 0 is the
      // right value there, not a falsy result to paper over.
      date: `Day ${day % 252}, Yr ${yr}`,
      name: cm.name || t.commodityId,
      icon: GROUP_ICONS[cm.group] || 'droplet',
      group: cm.group,
      dir: t.direction === 'short' ? 'Short' : 'Long',
      entry: t.entryPrice ?? 0,
      exit: t.exitPrice ?? 0,
      pnl: t.pnl ?? 0,
      // Thesis depth: written reasoning length, capped — the same signal
      // the engine's knowledge bonus reads.
      thesis: Math.min(95, 35 + Math.round(reasoning.length / 2)),
      reasoning,
    }
  }), [state.closedTrades])

  const filters = ['All trades', 'Winners', 'Losers', 'Energy', 'Metals']
  const visible = trades.filter(t =>
    filter === 'All trades' ? true
      : filter === 'Winners' ? t.pnl > 0
      : filter === 'Losers' ? t.pnl < 0
      : filter === 'Energy' ? t.group === 'energy'
      : t.group === 'metals')
  const pages = Math.max(1, Math.ceil(visible.length / PAGE))
  const shown = visible.slice(page * PAGE, page * PAGE + PAGE)
  // Sliding window of page-number buttons around the current page — a
  // hard cap here (the reference showed at most 8 numbers, no prev/next)
  // made trades beyond page 8 permanently unreachable once a career had
  // more than 48 trades in the active filter.
  const PAGE_WINDOW = 5
  const pageStart = Math.max(0, Math.min(page - Math.floor(PAGE_WINDOW / 2), pages - PAGE_WINDOW))
  const pageButtons = Array.from({ length: Math.min(PAGE_WINDOW, pages) }, (_, i) => pageStart + i)

  const wins = trades.filter(t => t.pnl > 0)
  const losses = trades.filter(t => t.pnl < 0)
  const winRate = trades.length ? Math.round((wins.length / trades.length) * 100) : 0
  const avgWin = wins.length ? wins.reduce((a, t) => a + t.pnl, 0) / wins.length : 0
  const avgLoss = losses.length ? losses.reduce((a, t) => a + t.pnl, 0) / losses.length : 0
  const netPnl = trades.reduce((a, t) => a + t.pnl, 0)
  const expectancy = trades.length ? netPnl / trades.length : 0

  const latest = trades[0]

  // Latest journal entry — the store's real narrative log ({day, kind,
  // text}), not a synthesized line. Falls back to the last closed trade
  // when the log is empty.
  const KIND_TITLES = { open: 'Position opened', close: 'Position closed', situation: 'Desk situation' }
  const entry = useMemo(() => {
    const j = state.journal || []
    const e = j[j.length - 1]
    if (e) {
      const day = e.day ?? 0
      return {
        title: KIND_TITLES[e.kind] || 'Career note',
        text: e.text || '',
        date: `Day ${day % 252}, Yr ${Math.floor(day / 252) + 1}`,
      }
    }
    if (latest) return {
      title: `${latest.dir} ${latest.name} — ${latest.pnl >= 0 ? 'winner' : 'loss'} on the book`,
      text: latest.reasoning || 'No written reasoning was recorded for this trade.',
      date: latest.date,
    }
    return null
  }, [state.journal, latest])

  const lessons = useMemo(() => {
    if (!latest) return []
    const out = []
    if (latest.reasoning.length >= 60) out.push({ t: 'Thesis fully written', tone: GREEN })
    else if (latest.reasoning.length >= 20) out.push({ t: 'Thesis noted', tone: ref.gold })
    else out.push({ t: 'No written thesis', tone: RED })
    out.push(latest.pnl >= 0 ? { t: 'Let the winner work', tone: GREEN } : { t: 'Review the exit', tone: RED })
    return out
  }, [latest])

  const fmtN = (n) => `${n < 0 ? '−' : '+'}$${Math.round(Math.abs(n)).toLocaleString('en-US')}`
  const stats = [
    { l: 'Total trades', v: String(trades.length), icon: 'doc' },
    { l: 'Win rate', v: `${winRate}%`, icon: 'globe' },
    { l: 'Avg win', v: fmtN(avgWin), c: GREEN, icon: 'trend' },
    { l: 'Avg loss', v: fmtN(avgLoss), c: RED, icon: 'trend' },
    { l: 'Net P&L', v: fmtN(netPnl), c: netPnl >= 0 ? GREEN : RED, icon: 'trend' },
    { l: 'Expectancy', v: fmtN(expectancy), c: expectancy >= 0 ? GREEN : RED, icon: 'pie' },
  ]

  return (
    <div className="relative mx-auto w-full" style={{ maxWidth: 1448, minHeight: 940, background: ref.bg }}>
      <motion.div {...mo.fadeUp} className="absolute inset-0">
        <RefLabel top={92} left={58}>Career record</RefLabel>
        <h1 className="absolute" style={{ top: 112, left: 57, fontFamily: ref.serif, color: '#FCFBFA', fontSize: 42, fontWeight: 600, lineHeight: 1, whiteSpace: 'nowrap' }}>
          Trade Archive & Journal
        </h1>
        <div className="absolute" style={{ top: 168, left: 58, fontSize: 15, color: '#9B9BA0', lineHeight: 1 }}>
          Review your decisions. Refine your edge.
        </div>
        <RefLinkRow right={53} top={118} size={15} onClick={() => { onOpenBook && onOpenBook() }}>Book / portfolio</RefLinkRow>

        {/* Stat band */}
        <RefCard left={57} top={200} width={1334} height={96} />
        {stats.map((s, i) => (
          <React.Fragment key={s.l}>
            {i > 0 && <span className="absolute" style={{ left: 57 + i * 222, top: 222, width: 1, height: 52, background: 'rgba(255,255,255,0.08)' }} />}
            <RefLabel top={222} left={87 + i * 222} size={11.5} color="#9B9BA0">{s.l}</RefLabel>
            <span className="absolute" style={{ left: 87 + i * 222, top: 244, fontFamily: ref.serif, fontSize: 24, fontWeight: 500, color: s.c || '#FCFBFA', lineHeight: 1, whiteSpace: 'nowrap' }}>{s.v}</span>
            <span className="absolute" style={{ left: 87 + i * 222 + 140, top: 248, color: ref.gold }}><RefIcon name={s.icon} size={16} stroke={1.5} /></span>
          </React.Fragment>
        ))}

        {/* Filters */}
        <div className="absolute flex" style={{ left: 57, top: 320, gap: 10 }}>
          {filters.map(f => (
            <button key={f} onClick={() => { sfx.click(); setFilter(f); setPage(0) }}
              style={{
                height: 34, padding: '0 16px', borderRadius: 17, fontSize: 13.5, lineHeight: '32px',
                color: filter === f ? ref.gold : '#A6A5A9',
                border: `1px solid ${filter === f ? 'rgba(238,183,101,0.8)' : 'rgba(255,255,255,0.14)'}`,
                background: filter === f ? 'rgba(238,183,101,0.06)' : 'transparent',
              }}>
              {f}
            </button>
          ))}
        </div>

        {/* Archive table */}
        <RefCard left={57} top={372} width={950} height={470} />
        <RefLabel top={394} left={77} color="#D3D2D2">Trade archive</RefLabel>
        {['Date', 'Market', 'Direction', 'Entry', 'Exit', 'P&L', 'Thesis score'].map((h, i) => (
          <RefLabel key={h} top={428} left={[77, 230, 420, 520, 610, 700, 820][i]} color="#85858A" size={11}>{h}</RefLabel>
        ))}
        {shown.map((t, i) => {
          const y = 456 + i * 52
          return (
            <React.Fragment key={t.id}>
              <span className="absolute" style={{ left: 77, top: y + 8, fontSize: 13, color: '#9B9BA0', lineHeight: 1, whiteSpace: 'nowrap' }}>{t.date}</span>
              <span className="absolute" style={{ left: 230, top: y + 3, color: ref.gold }}><RefIcon name={t.icon} size={15} stroke={1.6} /></span>
              <span className="absolute" style={{ left: 256, top: y + 8, fontSize: 13.5, fontWeight: 500, color: '#EFEFEB', lineHeight: 1, whiteSpace: 'nowrap', maxWidth: 150, overflow: 'hidden', textOverflow: 'ellipsis' }}>{t.name}</span>
              <span className="absolute" style={{ left: 420, top: y + 8, fontSize: 13, color: t.dir === 'Long' ? GREEN : RED, lineHeight: 1 }}>{t.dir}</span>
              <span className="absolute" style={{ left: 520, top: y + 8, fontSize: 13, color: '#D3D2D2', fontVariantNumeric: 'tabular-nums', lineHeight: 1 }}>${t.entry.toFixed(2)}</span>
              <span className="absolute" style={{ left: 610, top: y + 8, fontSize: 13, color: '#D3D2D2', fontVariantNumeric: 'tabular-nums', lineHeight: 1 }}>${t.exit.toFixed(2)}</span>
              <span className="absolute" style={{ left: 700, top: y + 8, fontSize: 13, color: t.pnl >= 0 ? GREEN : RED, fontVariantNumeric: 'tabular-nums', lineHeight: 1 }}>{fmtN(t.pnl)}</span>
              <span className="absolute" style={{ left: 820, top: y + 2, fontSize: 12, color: '#C4C4C0', lineHeight: 1 }}>{t.thesis}%</span>
              <div className="absolute" style={{ left: 820, top: y + 17, width: 100, height: 2.5, borderRadius: 2, background: 'rgba(255,255,255,0.10)' }}>
                <div style={{ width: `${t.thesis}%`, height: 2.5, borderRadius: 2, background: ref.gold }} />
              </div>
              <span className="absolute" style={{ left: 77, right: 460, top: y + 44, height: 1, background: 'rgba(255,255,255,0.05)' }} />
            </React.Fragment>
          )
        })}
        {!shown.length && <div className="absolute" style={{ left: 77, top: 470, fontSize: 13.5, color: '#5F6165' }}>No closed trades match this filter yet.</div>}
        <span className="absolute" style={{ left: 77, top: 800, fontSize: 12.5, color: '#85858A', lineHeight: 1 }}>
          Showing {shown.length} of {visible.length} trades
        </span>
        <div className="absolute flex items-center" style={{ right: 460, top: 792, gap: 6 }}>
          <button onClick={() => { sfx.click(); setPage(p => Math.max(0, p - 1)) }} disabled={page === 0}
            style={{ width: 28, height: 28, borderRadius: 7, fontSize: 12.5, color: page === 0 ? '#454545' : '#A6A5A9', border: '1px solid rgba(255,255,255,0.12)', lineHeight: 1, cursor: page === 0 ? 'default' : 'pointer' }}>
            ‹
          </button>
          {pageButtons.map(i => (
            <button key={i} onClick={() => { sfx.click(); setPage(i) }}
              style={{ width: 28, height: 28, borderRadius: 7, fontSize: 12.5, color: i === page ? ref.gold : '#85858A', border: `1px solid ${i === page ? 'rgba(238,183,101,0.8)' : 'rgba(255,255,255,0.12)'}`, lineHeight: 1 }}>
              {i + 1}
            </button>
          ))}
          <button onClick={() => { sfx.click(); setPage(p => Math.min(pages - 1, p + 1)) }} disabled={page === pages - 1}
            style={{ width: 28, height: 28, borderRadius: 7, fontSize: 12.5, color: page === pages - 1 ? '#454545' : '#A6A5A9', border: '1px solid rgba(255,255,255,0.12)', lineHeight: 1, cursor: page === pages - 1 ? 'default' : 'pointer' }}>
            ›
          </button>
        </div>

        {/* Journal */}
        <RefCard left={1023} top={372} width={368} height={470} />
        <RefLabel top={394} left={1043} color="#D3D2D2">Journal</RefLabel>
        <RefLinkRow right={77} top={392} size={13.5} onClick={() => onNav && onNav('journal')}>New entry</RefLinkRow>
        {entry ? (
          <>
            <RefLabel top={432} left={1043} size={11} color="#85858A">Latest entry</RefLabel>
            <span className="absolute text-right" style={{ right: 77, top: 432, fontSize: 12, color: '#9B9BA0' }}>{entry.date}</span>
            <div className="absolute" style={{ left: 1043, top: 454, fontFamily: ref.serif, fontSize: 17.5, fontWeight: 500, color: '#EFEFEB', lineHeight: '23px', maxWidth: 315, maxHeight: 46, overflow: 'hidden' }}>
              {entry.title}
            </div>
            <div className="absolute" style={{ left: 1043, top: 508, fontSize: 13, color: '#B9B8B6', lineHeight: '20px', maxWidth: 315, maxHeight: 80, overflow: 'hidden' }}>
              {entry.text}
            </div>
            <RefLabel top={604} left={1043} size={12}>Key takeaway</RefLabel>
            <div className="absolute" style={{ left: 1043, top: 626, fontSize: 13, color: '#D3D2D2', lineHeight: '19px', maxWidth: 315, maxHeight: 38, overflow: 'hidden' }}>
              {!latest
                ? 'Every trade you close writes the next page of this journal.'
                : latest.pnl >= 0
                  ? 'The plan worked — repeat the process, not the trade.'
                  : 'The loss is tuition — write down what the tape disproved.'}
            </div>
            {lessons.length > 0 && <RefLabel top={678} left={1043} size={11} color="#85858A">Lessons tagged</RefLabel>}
            {lessons.map((l, i) => (
              <span key={l.t} className="absolute" style={{ left: 1043 + i * 0, top: 700 + i * 34, fontSize: 12, color: l.tone, border: `1px solid ${l.tone}55`, borderRadius: 7, padding: '6px 10px', lineHeight: 1, whiteSpace: 'nowrap' }}>{l.t}</span>
            ))}
          </>
        ) : (
          <div className="absolute" style={{ left: 1043, top: 440, fontSize: 13, color: '#5F6165', lineHeight: '19px', maxWidth: 315 }}>
            Close your first trade and the journal starts writing itself.
          </div>
        )}
        <RefLinkRow left={1043} top={806} size={14} onClick={() => onNav && onNav('journal')}>View full journal</RefLinkRow>

        <RefFooter top={880} />
      </motion.div>
    </div>
  )
}
