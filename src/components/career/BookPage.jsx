// BookPage.jsx — the BOOK category hub, per the approved design
// (design/references/07_Book_Hub.png). Your book is your squad.
//
//   hero   GENEVA DESK BOOK — every open position as a card (live mark,
//          unrealized P&L via the same recipe as BookPortfolio), dashed
//          ⊕ slots for unused capacity, faint locked slots for capacity
//          future ranks grant (maxPositions grows 1 → 6), and the RISK
//          USED meter (same recipe as engine/compliance.js).
//   ledger THE LEDGER — realised and open P&L, win rate, best and worst
//          trade, margin posted, and the recent fills, with the one live
//          door left (RISK LIMITS → compliance).

import React from 'react'
import { useStore } from '../../state/store.jsx'
import { COMMODITIES } from '../../engine/commodities.js'
import { RANKS, rankById } from '../../engine/ranks.js'
import { getMandate } from '../../engine/mandate.js'
import { riskUsage, complianceActionCount, openPnL } from '../../engine/compliance.js'
import { firmById } from '../../data/firms.js'
import { SERIF, SANS, INK } from './CareerShell.jsx'
import { Tile } from './DeskHub.jsx'
import { sfx } from '../../utils/sound.js'

const GREEN = '#5FA463'
const RED = '#D9403D'
const AMBER = '#D9A85C'

const fmt$ = (n) => `$${Math.abs(Math.round(n)).toLocaleString('en-US')}`

function glyphFor(id, group) {
  if (id === 'NATGAS' || id === 'TTF_GAS') return '/career/markets/glyph_gas.png'
  if (group === 'energy') return '/career/markets/glyph_oil.png'
  if (group === 'metals') return '/career/markets/glyph_metal.png'
  return null
}

function artFor(id, group) {
  if (id === 'BRENT') return '/career/book/art_rig.jpg'
  if (group === 'energy' && (id === 'NATGAS' || id === 'TTF_GAS')) return '/career/book/art_flame.jpg'
  if (group === 'energy') return '/career/book/art_pump.jpg'
  if (group === 'metals') return '/career/book/art_copper.jpg'
  return null
}

function DoorIcon({ kind, color }) {
  const s = { stroke: color, strokeWidth: 2, fill: 'none' }
  return (
    <svg width="40" height="40" viewBox="0 0 46 46" aria-hidden="true">
      {kind === 'check' && <>
        <circle cx="23" cy="23" r="17" {...s} />
        <path d="M15 23.5l5.5 5.5L31 17.5" {...s} />
      </>}
      {kind === 'warn' && <>
        <circle cx="23" cy="23" r="17" {...s} />
        <path d="M23 14v12M23 31.5v2.5" {...s} />
      </>}
      {kind === 'lock' && <>
        <rect x="12" y="20" width="22" height="18" {...s} />
        <path d="M16 20v-5a7 7 0 0 1 14 0v5" {...s} />
      </>}
      {kind === 'bars' && <>
        <path d="M9 37V22M17 37V13M25 37V26M33 37V17M41 37V30" {...s} />
      </>}
      {kind === 'shield' && <>
        <path d="M23 5l15 6v11c0 10-6.5 16.5-15 19-8.5-2.5-15-9-15-19V11z" {...s} />
      </>}
      {kind === 'book' && <>
        <path d="M23 10c-4-3-10-3-15-1v26c5-2 11-2 15 1 4-3 10-3 15-1V9c-5-2-11-2-15 1z" {...s} />
        <path d="M23 10v26" {...s} />
      </>}
      {kind === 'pencil' && <>
        <path d="M31 7l8 8L15 39l-9 1 1-9z" {...s} />
        <path d="M27 11l8 8" {...s} />
      </>}
    </svg>
  )
}

// Right-column door, per the mock: icon top-left, serif title, two-line
// copy, arrow bottom-right. `accent` = the gold featured treatment.
export default function BookPage({ onNav }) {
  const { state } = useStore()
  const firm = firmById?.(state.firmId)
  const rank = rankById(state.rank)
  const tier = Math.max(0, RANKS.findIndex(r => r.id === state.rank))
  const { pct } = riskUsage(state)
  // The ledger's own numbers, all from real closed trades and the live book.
  const closed = state.closedTrades || []
  const realised = closed.reduce((a, t) => a + (t.pnl || 0), 0)
  const open = openPnL(state)
  const wins = closed.filter(t => (t.pnl || 0) > 0).length
  const best = closed.length ? closed.reduce((m, t) => (t.pnl || 0) > (m.pnl || 0) ? t : m) : null
  const worst = closed.length ? closed.reduce((m, t) => (t.pnl || 0) < (m.pnl || 0) ? t : m) : null
  const posted = (state.positions || []).reduce((a, p) => a + (p.margin || 0), 0)
  const riskColor = pct >= 100 ? RED : pct >= 85 ? AMBER : INK.gold

  // Position cards — the BookPortfolio recipe, exactly.
  const positions = state.positions || []
  const cards = positions.map(p => {
    if (p.type === 'spread') {
      const curA = state.prices?.[p.legA], curB = state.prices?.[p.legB]
      const pnlA = curA && p.entryPriceA ? ((curA - p.entryPriceA) / p.entryPriceA) * p.notional : 0
      const pnlB = curB && p.entryPriceB ? ((curB - p.entryPriceB) / p.entryPriceB) * p.notional : 0
      return {
        id: p.id, name: `${p.legA}/${p.legB} spread`, chip: 'SPREAD', chipColor: INK.gold,
        glyph: null, art: null, symbol: 'SP',
        size: `$${Math.round(p.notional || 0).toLocaleString('en-US')}`, upnl: pnlA - pnlB,
      }
    }
    const cm = COMMODITIES[p.commodityId] || {}
    const mark = state.prices?.[p.commodityId] ?? p.entryPrice ?? 0
    const dir = p.direction === 'short' ? -1 : 1
    const upnl = (mark - (p.entryPrice || 0)) * (p.qty || 0) * dir
    const q = p.qty || 0
    const qtyLabel = q >= 100 ? Math.round(q).toLocaleString('en-US')
      : q >= 10 ? q.toFixed(1) : q.toFixed(2)
    return {
      id: p.id, name: cm.name || p.commodityId,
      chip: p.direction === 'short' ? 'SHORT' : 'LONG',
      chipColor: p.direction === 'short' ? RED : GREEN,
      glyph: glyphFor(p.commodityId, cm.group), art: artFor(p.commodityId, cm.group),
      symbol: cm.symbol || '—',
      size: `${qtyLabel} ${cm.unit || 'lots'}`, upnl,
    }
  })

  // Slots the player actually has - their live mandate, not the seat's table entry.
  const capacity = getMandate(state).maxPositions || 1
  const openSlots = Math.max(0, Math.min(6, capacity) - cards.length)
  const lockedSlots = Math.max(0, 6 - Math.max(cards.length + openSlots, 0))
  // Which rank grants slot k (1-based): the first tier whose cap reaches k.
  const rankForSlot = (k) => RANKS.find(r => (r.maxPositions || 0) >= k)?.label || RANKS.at(-1).label

  // Card grid inside the hero: 2 × 3.
  const CX = [34, 412], CW = 362, CH = 162
  const rowY = (i) => 128 + i * (CH + 14)

  // Door health check mirrors COMPLIANCE.
  const actions = complianceActionCount(state)
  const hedgesRank = RANKS.find(r => r.options)?.label || 'Senior Trader'

  return (
    <>
      {/* ── the book ── */}
      <Tile x={62} y={228} w={808} h={680}>
        <div style={{ padding: '26px 34px 0' }}>
          <div className="flex items-start justify-between">
            <div>
              <div style={{ fontFamily: SERIF, fontSize: 30, letterSpacing: '0.06em',
                color: INK.headline }}>
                {(state.startingDesk || (firm?.specialtyLabel ? `${firm.specialtyLabel} Desk` : 'Trading Desk')).toUpperCase()} BOOK
              </div>
              <div style={{ fontFamily: SANS, fontSize: 12, fontWeight: 600, letterSpacing: '0.18em',
                color: INK.dim, marginTop: 8 }}>
                {cards.length === 0 ? 'THE BOOK IS FLAT'
                  : `${cards.length} ${cards.length === 1 ? 'POSITION' : 'POSITIONS'} OPEN`}
              </div>
            </div>
            <div style={{ textAlign: 'right', paddingTop: 6 }}>
              <span style={{ fontFamily: SANS, fontSize: 11.5, fontWeight: 600,
                letterSpacing: '0.18em', color: INK.dim }}>RISK USED</span>
              <span style={{ fontFamily: SERIF, fontSize: 27, color: riskColor, marginLeft: 16 }}>
                {pct}%
              </span>
              <div style={{ width: 158, height: 5, background: 'rgba(255,255,255,0.08)',
                marginTop: 8, marginLeft: 'auto' }}>
                <div style={{ width: `${Math.min(100, pct)}%`, height: '100%', background: riskColor }} />
              </div>
            </div>
          </div>
        </div>

        {cards.slice(0, 6).map((c, i) => (
          <div key={c.id} className="absolute overflow-hidden"
            style={{ left: CX[i % 2], top: rowY(Math.floor(i / 2)), width: CW, height: CH,
              background: 'rgba(255,255,255,0.015)', border: `1px solid ${INK.panelBorder}` }}>
            {c.art && (
              <img src={c.art} alt="" draggable="false" className="absolute select-none"
                style={{ right: 0, top: 0, height: '100%', width: 120, objectFit: 'cover',
                  maskImage: 'linear-gradient(90deg, transparent 0%, black 70%)',
                  WebkitMaskImage: 'linear-gradient(90deg, transparent 0%, black 70%)' }} />
            )}
            {c.glyph ? (
              <img src={c.glyph} alt="" draggable="false" className="absolute select-none rounded-full"
                style={{ left: 18, top: 16, width: 44, height: 44 }} />
            ) : (
              <span className="absolute flex items-center justify-center rounded-full"
                style={{ left: 18, top: 16, width: 44, height: 44, border: `1.5px solid ${INK.gold}`,
                  fontFamily: SERIF, fontSize: 14, color: INK.goldBright }}>{c.symbol}</span>
            )}
            <span className="absolute" style={{ left: 76, top: 17, fontFamily: SERIF, fontSize: 21,
              color: '#EDE8DE', whiteSpace: 'nowrap', maxWidth: 210, overflow: 'hidden',
              textOverflow: 'ellipsis' }}>{c.name}</span>
            <span className="absolute" style={{ left: 76, top: 50, fontFamily: SANS, fontSize: 10,
              fontWeight: 700, letterSpacing: '0.14em', color: c.chipColor,
              border: `1px solid ${c.chipColor}77`, padding: '2px 8px' }}>{c.chip}</span>
            <span className="absolute" style={{ left: 18, top: 96, fontFamily: SANS, fontSize: 10.5,
              fontWeight: 600, letterSpacing: '0.16em', color: INK.faint }}>SIZE</span>
            <span className="absolute" style={{ left: 18, top: 116, fontFamily: SERIF, fontSize: 20,
              color: '#E8E3D9', whiteSpace: 'nowrap' }}>{c.size}</span>
            <span className="absolute" style={{ left: 182, top: 96, fontFamily: SANS, fontSize: 10.5,
              fontWeight: 600, letterSpacing: '0.16em', color: INK.faint }}>UNREALIZED P&L</span>
            <span className="absolute" style={{ left: 182, top: 116, fontFamily: SERIF, fontSize: 20,
              color: c.upnl >= 0 ? GREEN : RED, whiteSpace: 'nowrap' }}>
              {c.upnl >= 0 ? '+' : '−'}${Math.abs(Math.round(c.upnl)).toLocaleString('en-US')}
            </span>
          </div>
        ))}

        {Array.from({ length: openSlots }, (_, k) => {
          const i = cards.length + k
          if (i >= 6) return null
          return (
            <button key={`open-${k}`} onClick={() => { sfx.click(); onNav('market') }}
              title="Take a view — open the trading floor" className="absolute"
              style={{ left: CX[i % 2], top: rowY(Math.floor(i / 2)), width: CW, height: CH,
                background: 'transparent', border: `1.5px dashed ${INK.panelBorder}`,
                cursor: 'pointer' }}>
              <span className="absolute flex items-center justify-center rounded-full"
                style={{ left: '50%', top: '50%', transform: 'translate(-50%, -50%)', width: 46,
                  height: 46, border: `1.5px solid ${INK.gold}`, fontFamily: SANS, fontSize: 24,
                  color: INK.gold, opacity: 0.85 }}>+</span>
            </button>
          )
        })}

        {Array.from({ length: lockedSlots }, (_, k) => {
          const i = cards.length + openSlots + k
          if (i >= 6) return null
          return (
            <div key={`locked-${k}`} className="absolute flex flex-col items-center justify-center"
              style={{ left: CX[i % 2], top: rowY(Math.floor(i / 2)), width: CW, height: CH,
                border: `1px dashed rgba(255,255,255,0.06)`, gap: 8, opacity: 0.55 }}>
              <DoorIcon kind="lock" color={INK.faint} />
              <span style={{ fontFamily: SANS, fontSize: 10, fontWeight: 600, letterSpacing: '0.18em',
                color: INK.faint }}>
                AT {rankForSlot(i + 1).toUpperCase()}
              </span>
            </div>
          )
        })}
      </Tile>

      {/* ── THE LEDGER ──
             This column used to be six doors into deep-dive screens. Those
             screens were the blue-era build and are gone, so the column now
             carries the numbers they existed to show — read in place, which
             is what the Book is for. */}
      <Tile x={886} y={228} w={730} h={680}>
        <div className="flex items-baseline justify-between" style={{ padding: '24px 30px 0' }}>
          <span style={{ fontFamily: SERIF, fontSize: 28, letterSpacing: '0.06em',
            color: INK.headline }}>THE LEDGER</span>
          <span style={{ fontFamily: SANS, fontSize: 11, fontWeight: 600, letterSpacing: '0.18em',
            color: INK.faint }}>{closed.length} CLOSED</span>
        </div>

        <div className="grid" style={{ position: 'absolute', left: 30, right: 30, top: 84,
          gridTemplateColumns: '1fr 1fr 1fr', gap: 0, borderTop: `1px solid ${INK.rule}`,
          borderBottom: `1px solid ${INK.rule}` }}>
          {[['REALISED P&L', `${realised >= 0 ? '+' : '−'}${fmt$(realised)}`, realised >= 0 ? GREEN : RED],
            ['OPEN P&L', `${open >= 0 ? '+' : '−'}${fmt$(open)}`, open >= 0 ? GREEN : RED],
            ['WIN RATE', closed.length ? `${Math.round(wins / closed.length * 100)}%` : '—', '#EFEAE0'],
            // Sign from the trade itself: with only losers on the book the
            // "best" trade is still a loss, and printing it as a gain lies.
            ['BEST TRADE', best ? `${(best.pnl || 0) >= 0 ? '+' : '−'}${fmt$(best.pnl)}` : '—',
              !best ? INK.faint : (best.pnl || 0) >= 0 ? GREEN : RED],
            ['WORST TRADE', worst ? `${(worst.pnl || 0) >= 0 ? '+' : '−'}${fmt$(worst.pnl)}` : '—',
              !worst ? INK.faint : (worst.pnl || 0) >= 0 ? GREEN : RED],
            ['MARGIN POSTED', fmt$(posted), '#EFEAE0'],
          ].map(([l, v, c]) => (
            <div key={l} style={{ padding: '16px 4px 16px 0' }}>
              <div style={{ fontFamily: SANS, fontSize: 10, fontWeight: 700, letterSpacing: '0.16em',
                color: INK.faint }}>{l}</div>
              <div style={{ fontFamily: SERIF, fontSize: 25, color: c, marginTop: 6 }}>{v}</div>
            </div>
          ))}
        </div>

        <div className="absolute" style={{ left: 30, right: 30, top: 270 }}>
          <div style={{ fontFamily: SANS, fontSize: 10.5, fontWeight: 700, letterSpacing: '0.2em',
            color: INK.gold, borderBottom: `1px solid ${INK.rule}`, paddingBottom: 9 }}>
            RECENT FILLS
          </div>
          {closed.slice(-7).reverse().map((t, i) => {
            const cm = COMMODITIES[t.commodityId]
            const up = (t.pnl || 0) >= 0
            return (
              <div key={i} className="flex items-baseline justify-between"
                style={{ padding: '9px 0', borderBottom: `1px solid ${INK.rule}` }}>
                <span style={{ fontFamily: SERIF, fontSize: 15.5, color: '#D8D3C9', width: 250,
                  whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {t.lots ? `${t.lots} × ${t.contractCode}` : (cm?.name || t.commodityId)}
                </span>
                <span style={{ fontFamily: SANS, fontSize: 11, fontWeight: 700, letterSpacing: '0.1em',
                  width: 70, color: /short|sell|bear/i.test(t.direction || '') ? RED : GREEN }}>
                  {/short|sell|bear/i.test(t.direction || '') ? 'SELL' : 'BUY'}
                </span>
                <span style={{ fontFamily: SANS, fontSize: 12.5, color: INK.dim, flex: 1 }}>
                  {t.notional ? fmt$(t.notional) : '—'}
                </span>
                <span style={{ fontFamily: SERIF, fontSize: 17, color: up ? GREEN : RED,
                  whiteSpace: 'nowrap' }}>
                  {up ? '+' : '−'}{fmt$(t.pnl || 0)}
                </span>
              </div>
            )
          })}
          {!closed.length && (
            <div style={{ fontFamily: SANS, fontSize: 13, color: INK.dim, paddingTop: 16 }}>
              No closed trades yet. Your first close writes the first line here.
            </div>
          )}
        </div>

        <div className="absolute flex" style={{ left: 30, right: 30, bottom: 22, gap: 12 }}>
          <button onClick={() => { sfx.click(); onNav('office-compliance') }}
            className="flex items-center" style={{ gap: 12,
              background: 'transparent', border: `1px solid #6E5836`, padding: '11px 20px',
              cursor: 'pointer' }}>
            <span style={{ fontFamily: SANS, fontSize: 11.5, fontWeight: 600, letterSpacing: '0.18em',
              color: INK.goldBright }}>RISK LIMITS →</span>
            <span style={{ fontFamily: SANS, fontSize: 11, color: actions > 0 ? AMBER : INK.faint }}>
              {actions > 0 ? `${actions} ACTION${actions === 1 ? '' : 'S'}` : 'CLEAR'}
            </span>
          </button>
          {/* M4 — the door to the delegated cargo, lit while one is live. */}
          {(state.cargoes || []).length > 0 && (() => {
            const c = state.cargoes[state.cargoes.length - 1]
            const live = c.status !== 'settled'
            const hot = c.status === 'decisionPending'
            return (
              <button onClick={() => { sfx.click(); onNav('cargo') }}
                className="flex items-center" style={{ gap: 12, cursor: 'pointer',
                  background: hot ? 'rgba(201,160,99,0.1)' : 'transparent',
                  border: `1px solid ${hot ? INK.gold : '#6E5836'}`, padding: '11px 20px' }}>
                <span style={{ fontFamily: SANS, fontSize: 11.5, fontWeight: 600,
                  letterSpacing: '0.18em', color: INK.goldBright }}>ON THE WATER →</span>
                <span style={{ fontFamily: SANS, fontSize: 11,
                  color: hot ? INK.goldBright : live ? INK.body : INK.faint }}>
                  {hot ? 'THE CALL IS YOURS' : live ? c.vessel.toUpperCase() : 'SETTLED'}
                </span>
              </button>
            )
          })()}
        </div>
      </Tile>

    </>
  )
}
