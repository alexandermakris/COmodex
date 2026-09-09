// MarketsPage.jsx — the MARKETS category hub, per the approved design
// (design/references/06_Markets_Hub.png), adapted to the CareerShell
// content zone (the shell chrome is shared and locked).
//
// Every tile is live DOM, drawn in the same gold/dark language as the rest
// of the shell (no photographic art — see the CommodEx palette in
// CareerShell.jsx):
//   WATCHLIST          starred markets (desk coverage until you star any):
//                      real prices, day change, sparklines from price history
//   FIND A MARKET      door to the trading floor
//   TODAY'S CATALYSTS  the scheduled events that move markets — each row
//                      opens the affected market's floor page
//   GLOBAL INTEL       door to the trade globe
//   SECTORS TODAY      group day moves + biggest mover — rows open the
//                      floor with that sector filter set
// (The trade archive lives in MY BOOK — past trading is the book's story.)

import React from 'react'
import { useStore } from '../../state/store.jsx'
import { COMMODITIES, EXCHANGES, COMMODITY_GROUPS } from '../../engine/commodities.js'
import { deskPoolForFirm } from '../../data/firms.js'
import { eventsFiringOn } from '../../state/calendar.js'
import { SERIF, SANS, INK } from './CareerShell.jsx'
import { Tile } from './DeskHub.jsx'
import { sfx } from '../../utils/sound.js'

const GREEN = '#5FA463'
const RED = '#D9403D'
const CHIP = {
  energy: '#8FBB86', metals: '#D9A85C', grains: '#C9C27C',
  softs: '#C98A63', livestock: '#B89A8A',
}

// Card glyphs cropped from the mock; anything uncovered falls back to the
// commodity's ticker symbol in a gold ring.
function glyphFor(id, group) {
  if (id === 'NATGAS' || id === 'TTF_GAS') return '/career/markets/glyph_gas.png'
  if (group === 'energy') return '/career/markets/glyph_oil.png'
  if (group === 'metals') return '/career/markets/glyph_metal.png'
  return null
}

function Spark({ points, color, w = 150, h = 62 }) {
  if (!points || points.length < 2) return null
  const min = Math.min(...points), max = Math.max(...points)
  const span = max - min || 1
  const pts = points.map((p, i) =>
    `${(i / (points.length - 1)) * w},${h - 4 - ((p - min) / span) * (h - 8)}`).join(' ')
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} fill="none" aria-hidden="true">
      <polyline points={pts} stroke={color} strokeWidth="1.6" strokeLinejoin="round" />
    </svg>
  )
}

// FIND A MARKET — door to the trading floor. A quiet ticker-line motif
// stands in for the old stock photo, drawn from the same sparkline
// language as the WATCHLIST cards above.
function FindMarketDoor({ x, y, w, h, onClick }) {
  const pts = [22, 34, 28, 44, 38, 30, 52, 40, 60, 74, 68, 84]
  const path = pts.map((p, i) => `${(i / (pts.length - 1)) * 100},${100 - p}`).join(' ')
  return (
    <Tile x={x} y={y} w={w} h={h} onClick={onClick} title="Trade, follow, or research a specific market">
      <div style={{ padding: '26px 30px 0' }}>
        <span style={{ fontFamily: SERIF, fontSize: 26, letterSpacing: '0.05em', color: INK.headline }}>
          FIND A MARKET
        </span>
        <div style={{ fontFamily: SERIF, fontSize: 15.5, color: INK.body, marginTop: 10, lineHeight: '21px' }}>
          Trade, follow, or research a specific market.
        </div>
      </div>
      <svg className="absolute" style={{ left: 0, bottom: 64, opacity: 0.28 }} width={w} height={150}
        viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <polyline points={path} fill="none" stroke={INK.gold} strokeWidth="1.4" strokeLinejoin="round" />
      </svg>
      <span className="absolute flex items-center justify-center rounded-full"
        style={{ right: 30, bottom: 26, width: 44, height: 44, border: `1.5px solid ${INK.gold}` }}>
        <svg width="17" height="17" viewBox="0 0 17 17" fill="none" aria-hidden="true">
          <path d="M3 8.5h11M9 3.5l5 5-5 5" stroke={INK.goldBright} strokeWidth="1.6" />
        </svg>
      </span>
    </Tile>
  )
}

// GLOBAL INTEL NETWORK — door to the trade globe. An abstract route graph
// (gold nodes + arcs) replaces the old world-map photo; the four category
// glyphs are drawn inline instead of baked into the art.
function RouteGraph({ w, h }) {
  const nodes = [[10, 60], [26, 30], [40, 68], [55, 22], [66, 52], [80, 34], [92, 58]]
  const arcs = [[0, 1], [1, 2], [1, 3], [3, 4], [4, 5], [5, 6], [2, 4]]
  return (
    <svg className="absolute" style={{ right: 0, top: 0, opacity: 0.32 }} width={w} height={h}
      viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      {arcs.map(([a, b], i) => {
        const [x1, y1] = nodes[a], [x2, y2] = nodes[b]
        const mx = (x1 + x2) / 2, my = Math.min(y1, y2) - 12
        return <path key={i} d={`M${x1},${y1} Q${mx},${my} ${x2},${y2}`} stroke={INK.gold}
          strokeWidth="0.5" fill="none" />
      })}
      {nodes.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i === 4 ? 2.2 : 1.3} fill={INK.goldBright} />)}
    </svg>
  )
}

function NetworkGlyph({ kind }) {
  const s = { stroke: INK.gold, strokeWidth: 1.5, fill: 'none' }
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
      {kind === 'ports' && <>
        <path d="M4 16h12M6 16V9l4-2 4 2v7M10 7V3" {...s} />
      </>}
      {kind === 'refining' && <>
        <path d="M5 17V9h3V6h2V3h2v3h2v3h1v8H5z" {...s} />
      </>}
      {kind === 'shipping' && <>
        <rect x="3" y="8" width="14" height="8" {...s} />
        <path d="M3 12h14M7 8V5h6v3" {...s} />
      </>}
      {kind === 'storage' && <>
        <ellipse cx="10" cy="6" rx="7" ry="2.6" {...s} />
        <path d="M3 6v8c0 1.4 3.1 2.6 7 2.6s7-1.2 7-2.6V6" {...s} />
      </>}
    </svg>
  )
}

const NETWORK_CATS = [
  { kind: 'ports', label: 'PORTS' },
  { kind: 'refining', label: 'REFINING' },
  { kind: 'shipping', label: 'SHIPPING' },
  { kind: 'storage', label: 'STORAGE' },
]

function GlobalIntelDoor({ x, y, w, h, onClick }) {
  return (
    <Tile x={x} y={y} w={w} h={h} onClick={onClick} title="Track regional flows — explore the network">
      <RouteGraph w={w} h={h} />
      <div style={{ padding: '26px 32px 0', position: 'relative' }}>
        <span style={{ fontFamily: SERIF, fontSize: 26, letterSpacing: '0.05em', color: INK.headline }}>
          GLOBAL INTEL NETWORK
        </span>
        <div style={{ fontFamily: SERIF, fontSize: 15.5, color: INK.body, marginTop: 10, lineHeight: '21px',
          maxWidth: 360 }}>
          Track regional flows and unlock deeper market intel.
        </div>
      </div>
      <span className="absolute" style={{ left: 32, top: 138, fontFamily: SANS, fontSize: 11.5,
        fontWeight: 600, letterSpacing: '0.2em', color: INK.goldBright }}>
        EXPLORE NETWORK →
      </span>
      <div className="absolute flex" style={{ left: 32, bottom: 22, gap: 32 }}>
        {NETWORK_CATS.map(c => (
          <span key={c.kind} className="flex items-center" style={{ gap: 9 }}>
            <NetworkGlyph kind={c.kind} />
            <span style={{ fontFamily: SANS, fontSize: 11.5, fontWeight: 600, letterSpacing: '0.12em',
              color: INK.body }}>{c.label}</span>
          </span>
        ))}
      </div>
    </Tile>
  )
}

function MarketCard({ x, y, w, h, row, onOpen }) {
  const glyph = glyphFor(row.id, row.group)
  const up = row.d >= 0
  const chipColor = CHIP[row.group] || INK.gold
  return (
    <button onClick={() => { sfx.click(); onOpen() }} className="absolute text-left"
      style={{ left: x, top: y, width: w, height: h, background: 'rgba(255,255,255,0.015)',
        border: `1px solid ${INK.panelBorder}`, cursor: 'pointer', padding: 0 }}>
      <div className="absolute inset-0">
        {glyph ? (
          <img src={glyph} alt="" draggable="false" className="absolute select-none rounded-full"
            style={{ left: 16, top: 14, width: 46, height: 46 }} />
        ) : (
          <span className="absolute flex items-center justify-center rounded-full"
            style={{ left: 16, top: 14, width: 46, height: 46, border: `1.5px solid ${INK.gold}`,
              fontFamily: SERIF, fontSize: 15, color: INK.goldBright }}>
            {row.symbol}
          </span>
        )}
        <span className="absolute" style={{ left: 76, top: 13, fontFamily: SERIF, fontSize: 21.5,
          color: '#EDE8DE', whiteSpace: 'nowrap', maxWidth: w - 90, overflow: 'hidden',
          textOverflow: 'ellipsis' }}>
          {row.name}
        </span>
        <span className="absolute flex" style={{ left: 76, top: 46, gap: 7 }}>
          <span style={{ fontFamily: SANS, fontSize: 10, letterSpacing: '0.1em', color: '#C9C4BA',
            border: `1px solid ${INK.panelBorder}`, padding: '2px 7px' }}>{row.exchange}</span>
          <span style={{ fontFamily: SANS, fontSize: 10, letterSpacing: '0.1em', color: chipColor,
            border: `1px solid ${chipColor}55`, padding: '2px 7px' }}>{row.groupLabel}</span>
        </span>
        <span className="absolute" style={{ left: 16, top: h - 62, fontFamily: SERIF, fontSize: 26,
          color: '#EFEAE0' }}>
          {row.price >= 1000 ? row.price.toLocaleString('en-US', { maximumFractionDigits: 2 })
            : row.price.toFixed(2)}
        </span>
        <span className="absolute" style={{ left: 16, top: h - 26, fontFamily: SANS, fontSize: 13.5,
          fontWeight: 600, color: up ? GREEN : RED }}>
          {up ? '+' : '−'}{Math.abs(row.d).toFixed(2)}% {up ? '▲' : '▼'}
        </span>
        <span className="absolute" style={{ right: 12, top: h - 76 }}>
          <Spark points={row.spark} color={up ? GREEN : RED} w={Math.min(150, w - 190)} h={62} />
        </span>
      </div>
    </button>
  )
}

// Which market a scheduled catalyst trades through — the row's click target.
const CATALYST_MARKET = {
  opec_meeting: 'CRUDE', eia_weekly: 'CRUDE', gas_storage_weekly: 'NATGAS',
  fed_decision: 'GOLD', boe_decision: 'GOLD', china_pmi: 'COPPER',
  blacksea_harvest: 'WHEAT', sing_lng_auction: 'NATGAS', asean_pmi: 'COPPER',
  dubai_opec_rumour: 'CRUDE', dubai_sovereign_fund: 'GOLD',
}

export default function MarketsPage({ onNav, onOpenMarket, onOpenSector }) {
  const { state } = useStore()

  // Starred markets; the desk's own coverage until the player stars any.
  // The grid holds four — pad with the day's biggest movers so the tile
  // always reads like a working screen, never a stub.
  const chosen = (state.watchlist?.length ? state.watchlist : deskPoolForFirm(state.firmId)).slice(0, 4)
  const changeFor = (id) => {
    const price = state.prices?.[id]
    const h = (state.history?.priceHistory?.[id] || []).map(p => p.price)
    const prev = h[h.length - 2] ?? price
    return price && prev ? Math.abs((price - prev) / prev) : 0
  }
  const extras = Object.keys(COMMODITIES)
    .filter(id => !chosen.includes(id) && state.prices?.[id] != null)
    .sort((a, b) => changeFor(b) - changeFor(a))
  const ids = [...chosen, ...extras].slice(0, 4)
  const rows = ids.map(id => {
    const c = COMMODITIES[id]
    if (!c) return null
    const price = state.prices?.[id]
    if (price == null) return null
    const h = (state.history?.priceHistory?.[id] || []).map(p => p.price)
    const prev = h[h.length - 2] ?? price
    const spark = h.slice(-30)
    if (spark[spark.length - 1] !== price) spark.push(price)
    return {
      id, name: c.name, symbol: c.symbol, group: c.group,
      groupLabel: (COMMODITY_GROUPS.find(g => g.id === c.group)?.label || c.group).toUpperCase(),
      exchange: EXCHANGES[id] || '—',
      price, d: prev ? ((price - prev) / prev) * 100 : 0, spark,
    }
  }).filter(Boolean)

  const movers = rows.filter(r => Math.abs(r.d) >= 1).length
  const catalysts = (eventsFiringOn(state, state.dayIndex) || []).length

  // TODAY'S CATALYSTS — the schedule's next market-movers, deduped by event.
  const upcoming = state.calendar?.upcoming || []
  const seen = new Set()
  const catalystRows = upcoming.filter(u => {
    if (seen.has(u.id)) return false
    seen.add(u.id)
    return true
  }).slice(0, 5)

  // SECTORS TODAY — each group's average day move and its biggest mover.
  const signedMove = (id) => {
    const price = state.prices?.[id]
    const h = (state.history?.priceHistory?.[id] || []).map(p => p.price)
    const prev = h[h.length - 2] ?? price
    return price && prev ? ((price - prev) / prev) * 100 : 0
  }
  const sectors = COMMODITY_GROUPS.map(g => {
    const members = Object.values(COMMODITIES)
      .filter(c => c.group === g.id && state.prices?.[c.id] != null)
      .map(c => ({ id: c.id, name: c.name, d: signedMove(c.id) }))
    if (!members.length) return null
    const avg = members.reduce((a, m) => a + m.d, 0) / members.length
    const top = [...members].sort((a, b) => Math.abs(b.d) - Math.abs(a.d))[0]
    return { id: g.id, label: g.label, avg, top, n: members.length }
  }).filter(Boolean)

  // Watchlist card grid: 2×2 inside the hero tile.
  const CW = (753 - 28 * 2 - 14) / 2
  const CH = 130

  return (
    <>
      {/* ── WATCHLIST ── */}
      <Tile x={62} y={228} w={753} h={384}>
        <div className="flex items-baseline justify-between" style={{ padding: '24px 28px 0' }}>
          <span style={{ fontFamily: SERIF, fontSize: 30, letterSpacing: '0.06em', color: INK.headline }}>
            WATCHLIST
          </span>
          <span className="flex items-center" style={{ gap: 14, fontFamily: SANS, fontSize: 11.5,
            fontWeight: 600, letterSpacing: '0.14em', color: INK.body }}>
            <span className="flex items-center" style={{ gap: 7 }}>
              <span className="rounded-full" style={{ width: 8, height: 8,
                background: movers > 0 ? GREEN : INK.faint }} />
              {movers} {movers === 1 ? 'MOVER' : 'MOVERS'}
            </span>
            <span style={{ width: 1, height: 14, background: INK.rule }} />
            <span className="flex items-center" style={{ gap: 7 }}>
              <svg width="13" height="13" viewBox="0 0 13 13" fill="none" aria-hidden="true">
                <rect x="0.5" y="0.5" width="12" height="12" stroke={INK.gold} />
                <path d="M6.5 3.5v6M3.5 6.5h6" stroke={INK.gold} />
              </svg>
              {catalysts} {catalysts === 1 ? 'CATALYST' : 'CATALYSTS'} TODAY
            </span>
          </span>
        </div>
        {rows.map((r, i) => (
          <MarketCard key={r.id} row={r}
            onOpen={() => (onOpenMarket ? onOpenMarket(r.id) : onNav('market'))}
            x={28 + (i % 2) * (CW + 14)} y={82 + Math.floor(i / 2) * (CH + 14)} w={CW} h={CH} />
        ))}
        {!rows.length && (
          <div className="absolute" style={{ left: 28, top: 100, fontFamily: SANS, fontSize: 13,
            color: INK.dim }}>
            Star a market in the screener to keep it here.
          </div>
        )}
      </Tile>

      {/* ── FIND A MARKET ── */}
      <FindMarketDoor x={831} y={228} w={366} h={384}
        onClick={() => (onOpenMarket ? onOpenMarket(null) : onNav('market'))} />
      {/* ── TODAY'S CATALYSTS ── */}
      <Tile x={1213} y={228} w={403} h={384}>
        <div className="flex items-baseline justify-between" style={{ padding: '24px 30px 0' }}>
          <span style={{ fontFamily: SERIF, fontSize: 26, letterSpacing: '0.05em',
            color: INK.headline }}>TODAY&rsquo;S CATALYSTS</span>
        </div>
        <div className="absolute" style={{ left: 30, right: 30, top: 80 }}>
          {catalystRows.map(u => {
            const cid = CATALYST_MARKET[u.id]
            const sym = cid ? COMMODITIES[cid]?.symbol : null
            const when = u.daysAway === 0 ? 'TODAY' : u.daysAway === 1 ? 'TMRW' : `+${u.daysAway}D`
            return (
              <button key={u.id} onClick={() => {
                  sfx.click()
                  if (cid && onOpenMarket) onOpenMarket(cid)
                  else onNav('calendar')
                }}
                className="w-full text-left"
                style={{ padding: '11px 0', cursor: 'pointer', background: 'transparent',
                  border: 'none', borderBottom: `1px solid ${INK.rule}` }}>
                <div className="flex items-baseline justify-between" style={{ gap: 10 }}>
                  <span style={{ fontFamily: SANS, fontSize: 10.5, fontWeight: 700,
                    letterSpacing: '0.16em', width: 46, flexShrink: 0,
                    color: u.daysAway === 0 ? INK.goldBright : INK.faint }}>{when}</span>
                  <span style={{ fontFamily: SERIF, fontSize: 15.5, color: '#D8D3C9', flex: 1,
                    lineHeight: '21px' }}>{u.title}</span>
                  {sym && (
                    <span style={{ fontFamily: SANS, fontSize: 10, letterSpacing: '0.1em',
                      color: INK.gold, border: `1px solid ${INK.panelBorder}`, padding: '2px 7px',
                      flexShrink: 0 }}>{sym}</span>
                  )}
                </div>
              </button>
            )
          })}
          {!catalystRows.length && (
            <div style={{ fontFamily: SANS, fontSize: 13, color: INK.dim, paddingTop: 14 }}>
              A quiet stretch — nothing scheduled this fortnight.
            </div>
          )}
        </div>
        <button onClick={() => { sfx.click(); onNav('calendar') }} className="absolute"
          style={{ left: 30, bottom: 20, fontFamily: SANS, fontSize: 11.5, fontWeight: 600,
            letterSpacing: '0.2em', color: INK.goldBright, background: 'transparent',
            border: 'none', cursor: 'pointer', padding: 0 }}>
          FULL CALENDAR →
        </button>
      </Tile>
      <GlobalIntelDoor x={62} y={628} w={753} h={280} onClick={() => onNav('map')} />

      {/* ── SECTORS TODAY ── */}
      <Tile x={831} y={628} w={785} h={280}>
        <div className="flex items-baseline justify-between" style={{ padding: '24px 36px 0' }}>
          <span style={{ fontFamily: SERIF, fontSize: 30, letterSpacing: '0.06em',
            color: INK.headline }}>SECTORS TODAY</span>
          <span style={{ fontFamily: SANS, fontSize: 11, fontWeight: 600, letterSpacing: '0.16em',
            color: INK.faint }}>AVG MOVE · BIGGEST MOVER</span>
        </div>
        <div className="absolute" style={{ left: 36, right: 36, top: 78 }}>
          {sectors.map(sec => {
            const up = sec.avg >= 0
            const tUp = sec.top.d >= 0
            return (
              <button key={sec.id}
                onClick={() => { sfx.click(); onOpenSector ? onOpenSector(sec.id) : onNav('market') }}
                className="w-full flex items-center"
                title={`Open the floor — ${sec.label} board`}
                style={{ height: 37, cursor: 'pointer', background: 'transparent', border: 'none',
                  borderBottom: `1px solid ${INK.rule}`, padding: 0, gap: 0 }}>
                <span style={{ fontFamily: SERIF, fontSize: 17, color: '#E2DDD3', width: 150,
                  textAlign: 'left' }}>{sec.label}</span>
                <span style={{ fontFamily: SANS, fontSize: 13, fontWeight: 600, width: 92,
                  textAlign: 'left', color: up ? GREEN : RED }}>
                  {up ? '+' : '−'}{Math.abs(sec.avg).toFixed(2)}%
                </span>
                <span style={{ fontFamily: SANS, fontSize: 12, color: INK.dim, flex: 1,
                  textAlign: 'left', whiteSpace: 'nowrap', overflow: 'hidden',
                  textOverflow: 'ellipsis' }}>
                  {sec.top.name}
                </span>
                <span style={{ fontFamily: SANS, fontSize: 13, fontWeight: 600, width: 84,
                  textAlign: 'right', color: tUp ? GREEN : RED }}>
                  {tUp ? '+' : '−'}{Math.abs(sec.top.d).toFixed(2)}%
                </span>
                <span style={{ fontFamily: SANS, fontSize: 12, color: INK.faint, width: 26,
                  textAlign: 'right' }}>→</span>
              </button>
            )
          })}
        </div>
      </Tile>
    </>
  )
}
