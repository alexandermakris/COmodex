// IntelPage.jsx — GLOBAL INTEL (M3): the firm's view of the physical world,
// replacing the old 3D globe. Route 'map' (MARKETS → GLOBAL INTEL NETWORK).
//
// This screen renders BELIEF, never truth: everything it shows comes through
// engine/firmIntel.js's intelView() — ranges, confidence, staleness, source —
// plus genuinely public facts (chokepoint news, quoted freight, ship
// tracking, the public price tape). It must never import the physical chain.
//
// Three layers, per the locked M3 rules:
//   SURFACE    header chips — the print countdown, freight, chokepoint news
//   BELIEF     the network board: the crude complex as the firm sees it
//   DEEP       the detail rail: why a node matters, sources, and the two
//              ways to dig (Operations: accurate, lands tomorrow · Broker:
//              instant, talks their book) — plus the EIA watch strip, where
//              belief meets the tape every Wednesday.

import React, { useState } from 'react'
import { useStore } from '../../state/store.jsx'
import { intelView } from '../../engine/firmIntel.js'
import { SERIF, SANS, INK } from './CareerShell.jsx'
import { Tile } from './DeskHub.jsx'
import { RED, fmtRange, ageLabel, ConfidenceDots, HeaderChips, NodeRail } from './IntelShared.jsx'
import { sfx } from '../../utils/sound.js'

function MetricLine({ m, compact = false }) {
  if (!m) return null
  return (
    <div style={{ marginTop: compact ? 8 : 0 }}>
      <div className="flex items-baseline" style={{ gap: 8 }}>
        <span style={{ fontFamily: SERIF, fontSize: compact ? 21 : 25, color: '#EDE8DE' }}>
          {fmtRange(m)}
        </span>
        <span style={{ fontFamily: SANS, fontSize: 10, letterSpacing: '0.1em', color: INK.dim }}>
          {m.unit.toUpperCase()}
        </span>
      </div>
      <div className="flex items-center" style={{ gap: 8, marginTop: 3 }}>
        <ConfidenceDots level={m.confidence} />
        <span style={{ fontFamily: SANS, fontSize: 9.5, fontWeight: 600, letterSpacing: '0.12em',
          color: INK.faint }}>
          {ageLabel(m.ageDays)}
        </span>
      </div>
    </div>
  )
}

function NodeCard({ x, y, w, h, node, view, selected, onSelect }) {
  const primary = view.metrics[node.metrics[0]]
  const secondary = node.metrics[1] ? view.metrics[node.metrics[1]] : null
  return (
    <button onClick={() => { sfx.click(); onSelect() }}
      className="absolute text-left"
      style={{ left: x, top: y, width: w, height: h, cursor: 'pointer',
        background: selected ? 'rgba(201,160,99,0.07)' : 'rgba(255,255,255,0.015)',
        border: `1px solid ${selected ? INK.gold : INK.panelBorder}`, padding: '14px 18px' }}>
      <div style={{ fontFamily: SANS, fontSize: 11, fontWeight: 700, letterSpacing: '0.22em',
        color: selected ? INK.goldBright : INK.gold }}>
        {node.label}
      </div>
      <div style={{ fontFamily: SANS, fontSize: 9.5, letterSpacing: '0.08em', color: INK.faint,
        marginTop: 2, marginBottom: 10 }}>
        {node.sub.toUpperCase()}
      </div>
      <MetricLine m={primary} />
      {secondary && (
        <div className="flex items-baseline" style={{ gap: 7, marginTop: 8 }}>
          <span style={{ fontFamily: SANS, fontSize: 9.5, letterSpacing: '0.1em', color: INK.dim }}>
            RUNS
          </span>
          <span style={{ fontFamily: SERIF, fontSize: 16, color: '#D8D3C9' }}>
            {fmtRange(secondary)}%
          </span>
          <ConfidenceDots level={secondary.confidence} />
        </div>
      )}
    </button>
  )
}

export default function IntelPage({ onNav }) {
  const { state } = useStore()
  const [selected, setSelected] = useState('cushing')
  const view = intelView(state)
  if (!view) return null

  // Public tape: the crude move on the last print day (prices are public).
  const printMove = (() => {
    if (!view.lastPrint) return null
    const h = state.history?.priceHistory?.CRUDE || []
    const i = h.findIndex(p => p.day === view.lastPrint.day + 1)
    if (i < 1) return null
    return ((h[i].price - h[i - 1].price) / h[i - 1].price) * 100
  })()
  const lp = view.lastPrint
  const missGap = lp && lp.firmEstimate != null ? lp.actual - lp.firmEstimate : null
  const desk = view.metrics.weeklyDelta
  const anyClosed = view.public.hormuz.closed || view.public.suez.closed

  return (
    <>
      {/* ── header: the surface layer (content coords sit 64px high on
          tabs-less pages — everything below clears the shell plaque) ── */}
      <div className="absolute" style={{ left: 62, top: 206 }}>
        <div style={{ fontFamily: SANS, fontSize: 11, fontWeight: 700, letterSpacing: '0.26em',
          color: INK.gold }}>
          GLOBAL INTEL · WHAT THE FIRM BELIEVES
        </div>
        <div style={{ fontFamily: SERIF, fontSize: 34, letterSpacing: '0.05em',
          color: INK.headline, marginTop: 6 }}>
          INTEL BOARD — CRUDE COMPLEX
        </div>
      </div>
      <div className="absolute flex items-center" style={{ right: 62, top: 232, gap: 10 }}>
        <HeaderChips view={view} />
      </div>

      {/* ── the network board: the belief layer ── */}
      <Tile x={62} y={286} w={1042} h={478}>
        <div className="flex items-baseline justify-between" style={{ padding: '20px 28px 0' }}>
          <span style={{ fontFamily: SANS, fontSize: 10.5, fontWeight: 700, letterSpacing: '0.24em',
            color: anyClosed ? RED : INK.dim }}>
            {anyClosed ? 'DISRUPTION LIVE — SUPPLY REROUTING' : 'THE CHAIN, AS THE DESK SEES IT'}
          </span>
          <span style={{ fontFamily: SANS, fontSize: 10, fontWeight: 600, letterSpacing: '0.18em',
            color: INK.faint }}>
            EVERY NUMBER IS A BELIEF — SELECT A NODE
          </span>
        </div>

        {/* connective tissue under the cards */}
        <svg className="absolute" style={{ left: 0, top: 0 }} width={1042} height={478}
          viewBox="0 0 1042 478" fill="none" aria-hidden="true">
          {/* pipeline spine */}
          <path d="M258 135h84M528 135h84" stroke={INK.gold} strokeWidth="1.2" opacity="0.5" />
          {/* the Atlantic: US Gulf → Rotterdam */}
          <path d="M745 201 C 850 230, 880 270, 900 316" stroke={INK.gold} strokeWidth="1.2"
            opacity="0.5" strokeDasharray="1 6" strokeLinecap="round" />
          {/* Middle East seaborne leg → Rotterdam */}
          <path d="M268 392 h520" stroke={view.public.hormuz.closed || view.public.suez.closed ? RED : INK.gold}
            strokeWidth="1.2" opacity={view.public.hormuz.closed || view.public.suez.closed ? 0.7 : 0.45}
            strokeDasharray="1 6" strokeLinecap="round" />
          <text x="298" y="122" fill={INK.faint} fontFamily="Inter, sans-serif" fontSize="9"
            letterSpacing="2">PIPELINE</text>
          <text x="566" y="122" fill={INK.faint} fontFamily="Inter, sans-serif" fontSize="9"
            letterSpacing="2">PIPELINE</text>
          <text x="470" y="384" fill={INK.faint} fontFamily="Inter, sans-serif" fontSize="9"
            letterSpacing="2">SEABORNE</text>
        </svg>

        {/* the US spine */}
        <NodeCard x={38} y={70} w={220} h={130} node={view.nodes.permian} view={view}
          selected={selected === 'permian'} onSelect={() => setSelected('permian')} />
        <NodeCard x={342} y={70} w={186} h={130} node={view.nodes.cushing} view={view}
          selected={selected === 'cushing'} onSelect={() => setSelected('cushing')} />
        <NodeCard x={612} y={70} w={220} h={162} node={view.nodes.usgc} view={view}
          selected={selected === 'usgc'} onSelect={() => setSelected('usgc')} />
        {/* across the water */}
        <NodeCard x={796} y={316} w={208} h={130} node={view.nodes.rotterdam} view={view}
          selected={selected === 'rotterdam'} onSelect={() => setSelected('rotterdam')} />

        {/* Atlantic caption (ship tracking is public) */}
        <div className="absolute" style={{ left: 800, top: 238, fontFamily: SANS, fontSize: 9.5,
          fontWeight: 600, letterSpacing: '0.14em', color: INK.faint }}>
          ATLANTIC · {view.public.enRouteCargoes} {view.public.enRouteCargoes === 1 ? 'CARGO' : 'CARGOES'} AT SEA
        </div>

        {/* Middle East supply leg */}
        <div className="absolute" style={{ left: 38, top: 348, width: 220 }}>
          <div style={{ fontFamily: SANS, fontSize: 11, fontWeight: 700, letterSpacing: '0.22em',
            color: INK.gold }}>MIDDLE EAST SUPPLY</div>
          <div style={{ fontFamily: SANS, fontSize: 9.5, letterSpacing: '0.08em', color: INK.faint,
            marginTop: 2 }}>SEABORNE · VIA HORMUZ / SUEZ</div>
          <div style={{ fontFamily: SERIF, fontSize: 14.5, color: INK.body, marginTop: 8,
            lineHeight: '20px' }}>
            {view.public.hormuz.closed
              ? 'Hormuz shut — Gulf barrels are not sailing.'
              : view.public.suez.closed
              ? 'Suez blocked — cargoes rerouting the Cape.'
              : 'Flowing normally, per tanker tracking.'}
          </div>
        </div>
      </Tile>

      {/* ── detail rail: the deep layer (shared with the WORLD view) ── */}
      <Tile x={1120} y={286} w={496} h={478}>
        <NodeRail view={view} nodeId={selected} />
      </Tile>

      {/* ── EIA WATCH: where belief meets the tape ── */}
      <Tile x={62} y={780} w={1554} h={192}>
        <div className="absolute" style={{ left: 34, top: 24, width: 420 }}>
          <div style={{ fontFamily: SANS, fontSize: 10.5, fontWeight: 700, letterSpacing: '0.24em',
            color: INK.gold }}>
            NEXT PRINT
          </div>
          <div style={{ fontFamily: SERIF, fontSize: 24, color: INK.headline, marginTop: 8 }}>
            US EIA Weekly Inventories
          </div>
          <div style={{ fontFamily: SANS, fontSize: 11.5, fontWeight: 600, letterSpacing: '0.18em',
            color: view.public.nextPrintInDays === 0 ? INK.goldBright : INK.body, marginTop: 6 }}>
            {view.public.nextPrintInDays === 0 ? 'PRINTS TODAY'
              : `WEDNESDAY — IN ${view.public.nextPrintInDays} ${view.public.nextPrintInDays === 1 ? 'DAY' : 'DAYS'}`}
          </div>
          {desk && (
            <div className="flex items-center" style={{ gap: 10, marginTop: 12 }}>
              <span style={{ fontFamily: SANS, fontSize: 10, fontWeight: 600, letterSpacing: '0.16em',
                color: INK.dim }}>DESK CALL</span>
              <span style={{ fontFamily: SERIF, fontSize: 19, color: '#EDE8DE' }}>
                {desk.lo > 0 ? '+' : ''}{desk.lo.toFixed(1)} to {desk.hi > 0 ? '+' : ''}{desk.hi.toFixed(1)}m bbl
              </span>
              <ConfidenceDots level={desk.confidence} />
            </div>
          )}
        </div>

        <div className="absolute" style={{ left: 520, top: 24, width: 620,
          borderLeft: `1px solid ${INK.rule}`, paddingLeft: 40 }}>
          <div style={{ fontFamily: SANS, fontSize: 10.5, fontWeight: 700, letterSpacing: '0.24em',
            color: INK.gold }}>
            LAST PRINT — THE TAPE VS THE DESK
          </div>
          {lp ? (
            <>
              <div className="flex items-baseline" style={{ gap: 26, marginTop: 12 }}>
                {[
                  ['PRINTED', lp.actual, '#EFEAE0'],
                  ['DESK BELIEVED', lp.firmEstimate, INK.body],
                  ['CONSENSUS', lp.expected, INK.dim],
                ].map(([label, v, color]) => (
                  <span key={label}>
                    <span style={{ fontFamily: SANS, fontSize: 9.5, fontWeight: 600,
                      letterSpacing: '0.14em', color: INK.faint, display: 'block' }}>{label}</span>
                    <span style={{ fontFamily: SERIF, fontSize: 25, color }}>
                      {v == null ? '—' : `${v > 0 ? '+' : ''}${(+v).toFixed(1)}m`}
                    </span>
                  </span>
                ))}
                {printMove != null && (
                  <span>
                    <span style={{ fontFamily: SANS, fontSize: 9.5, fontWeight: 600,
                      letterSpacing: '0.14em', color: INK.faint, display: 'block' }}>WTI ON THE DAY</span>
                    <span style={{ fontFamily: SERIF, fontSize: 25,
                      color: printMove >= 0 ? '#A5BD9F' : RED }}>
                      {printMove >= 0 ? '+' : '−'}{Math.abs(printMove).toFixed(1)}%
                    </span>
                  </span>
                )}
              </div>
              <div style={{ fontFamily: SERIF, fontSize: 14.5, color: INK.body, marginTop: 12 }}>
                {missGap == null ? 'The desk had no number on the board.'
                  : Math.abs(missGap) < 0.8 ? 'The desk had it — belief and tape agreed.'
                  : `The desk ${missGap < 0 ? 'under-called the draw' : 'over-called the tightness'} by ${Math.abs(missGap).toFixed(1)}m bbl. The market trades the surprise.`}
              </div>
            </>
          ) : (
            <div style={{ fontFamily: SERIF, fontSize: 15.5, color: INK.dim, marginTop: 14,
              lineHeight: '23px' }}>
              No print on your watch yet. Wednesday, the desk's number meets the
              tape — and you find out how good your firm's eyes really are.
            </div>
          )}
        </div>

        <div className="absolute" style={{ left: 1200, top: 24, width: 320,
          borderLeft: `1px solid ${INK.rule}`, paddingLeft: 40 }}>
          <div style={{ fontFamily: SANS, fontSize: 10.5, fontWeight: 700, letterSpacing: '0.24em',
            color: INK.faint }}>
            WHY IT MOVES OIL
          </div>
          <div style={{ fontFamily: SERIF, fontSize: 14, color: INK.body, lineHeight: '21px',
            marginTop: 9 }}>
            Storage is where supply meets demand and leaves a receipt. A draw
            the desk didn't see coming means the world is tighter than believed.
          </div>
          <button onClick={() => { sfx.click(); onNav('calendar') }}
            style={{ fontFamily: SANS, fontSize: 10.5, fontWeight: 600, letterSpacing: '0.2em',
              color: INK.goldBright, background: 'transparent', border: 'none', cursor: 'pointer',
              padding: 0, marginTop: 9 }}>
            FULL CALENDAR →
          </button>
        </div>
      </Tile>
    </>
  )
}
