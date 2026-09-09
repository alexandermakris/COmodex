// TenderPage.jsx — THE SEALED BID (M5). One number, committed before the
// answer is known. The builder assembles the price from components the game
// makes real — live flat price, quoted freight, the ops guess for the port
// — and the player chooses how much margin to carry into a blind auction.
// Rivals are pricing the same barrels. Lowest delivered offer takes it.

import React, { useState } from 'react'
import { useStore } from '../../state/store.jsx'
import { latestTender, bidComponents, TENDER } from '../../engine/tender.js'
import { SERIF, SANS, INK, careerDate } from './CareerShell.jsx'
import { Tile } from './DeskHub.jsx'
import { sfx } from '../../utils/sound.js'

const GREEN = '#5FA463'
const RED = '#D98A80'

function EconRow({ label, value, note, strong = false }) {
  return (
    <div className="flex items-baseline justify-between"
      style={{ padding: '11px 0', borderBottom: `1px solid ${INK.rule}` }}>
      <span>
        <span style={{ fontFamily: SANS, fontSize: 10.5, fontWeight: 700, letterSpacing: '0.18em',
          color: strong ? INK.goldBright : INK.dim }}>{label}</span>
        {note && <span style={{ fontFamily: SANS, fontSize: 10, color: INK.faint, marginLeft: 12 }}>
          {note}</span>}
      </span>
      <span style={{ fontFamily: SERIF, fontSize: strong ? 24 : 19,
        color: strong ? INK.goldBright : '#EFEAE0' }}>{value}</span>
    </div>
  )
}

function Nudge({ label, onClick }) {
  return (
    <button onClick={() => { sfx.click(); onClick() }}
      style={{ fontFamily: SANS, fontSize: 12, fontWeight: 700, letterSpacing: '0.08em',
        width: 64, padding: '10px 0', cursor: 'pointer', background: 'transparent',
        border: `1px solid ${INK.panelBorder}`, color: INK.body }}>
      {label}
    </button>
  )
}

export default function TenderPage({ onNav }) {
  const { state, dispatch } = useStore()
  const t = latestTender(state)
  const comp = bidComponents(state)
  const [bid, setBid] = useState(() =>
    t?.playerBid ?? +(comp.breakeven + 0.6).toFixed(2))

  if (!t) {
    return (
      <div className="absolute" style={{ left: 62, top: 206 }}>
        <div style={{ fontFamily: SANS, fontSize: 11, fontWeight: 700, letterSpacing: '0.26em',
          color: INK.gold }}>COMMERCIAL</div>
        <div style={{ fontFamily: SERIF, fontSize: 34, color: INK.headline, marginTop: 6 }}>
          THE TENDER BOOK
        </div>
        <div style={{ fontFamily: SERIF, fontSize: 16, color: INK.dim, marginTop: 16 }}>
          No live tenders. Buyers come to desks that deliver — shepherd the work you have.
        </div>
      </div>
    )
  }

  const open = t.status === 'open'
  const margin = +(bid - comp.breakeven).toFixed(2)
  const chip = open
    ? (t.playerBid != null ? 'BID IN — AMENDABLE'
      : state.dayIndex >= t.closeDay ? 'CLOSES TODAY' : `CLOSES IN ${t.closeDay - state.dayIndex}D`)
    : t.status === 'closed' ? 'AWAITING AWARD'
    : t.status === 'awarded' ? (t.outcome?.won ? 'AWARDED — YOURS' : 'AWARDED — LOST')
    : 'PASSED'

  return (
    <>
      {/* ── header ── */}
      <div className="absolute" style={{ left: 62, top: 206 }}>
        <div style={{ fontFamily: SANS, fontSize: 11, fontWeight: 700, letterSpacing: '0.26em',
          color: INK.gold }}>
          SEALED TENDER · {t.buyerName.toUpperCase()}
        </div>
        <div style={{ fontFamily: SERIF, fontSize: 34, letterSpacing: '0.04em',
          color: INK.headline, marginTop: 6 }}>
          {(t.qtyBbl / 1000).toFixed(0)},000 BBL — CIF ROTTERDAM
        </div>
      </div>
      <div className="absolute" style={{ right: 62, top: 232 }}>
        <span style={{ fontFamily: SANS, fontSize: 10.5, fontWeight: 700, letterSpacing: '0.2em',
          padding: '6px 14px',
          border: `1px solid ${open || t.status === 'closed' ? INK.gold : INK.panelBorder}`,
          color: open ? INK.goldBright : INK.body,
          background: open ? 'rgba(201,160,99,0.1)' : 'transparent' }}>
          {chip}
        </span>
      </div>

      {/* ── the builder ── */}
      <Tile x={62} y={286} w={1030} h={686}>
        <div className="flex flex-col" style={{ height: '100%', padding: '26px 34px' }}>
          <div style={{ fontFamily: SANS, fontSize: 10.5, fontWeight: 700, letterSpacing: '0.24em',
            color: INK.gold }}>
            WHAT A DELIVERED BARREL COSTS TODAY
          </div>
          <div style={{ marginTop: 6, maxWidth: 560 }}>
            <EconRow label="WTI FLAT PRICE" note="LIVE — THE SCREEN" value={comp.wti.toFixed(2)} />
            <EconRow label="FREIGHT, US GULF → ROTTERDAM" note="QUOTED TODAY" value={comp.freight.toFixed(2)} />
            <EconRow label="PORT, QUEUE & SUNDRIES" note="OPS ESTIMATE" value={comp.portEst.toFixed(2)} />
            <EconRow label="BREAKEVEN, DELIVERED" value={comp.breakeven.toFixed(2)} strong />
          </div>

          {open ? (
            <>
              <div style={{ fontFamily: SANS, fontSize: 10.5, fontWeight: 700,
                letterSpacing: '0.24em', color: INK.gold, marginTop: 30 }}>
                YOUR SEALED BID — $/BBL DELIVERED
              </div>
              <div className="flex items-center" style={{ gap: 14, marginTop: 14 }}>
                <Nudge label="−0.25" onClick={() => setBid(b => +(b - 0.25).toFixed(2))} />
                <Nudge label="−0.05" onClick={() => setBid(b => +(b - 0.05).toFixed(2))} />
                <span style={{ fontFamily: SERIF, fontSize: 52, color: '#EFEAE0', width: 210,
                  textAlign: 'center' }}>
                  {bid.toFixed(2)}
                </span>
                <Nudge label="+0.05" onClick={() => setBid(b => +(b + 0.05).toFixed(2))} />
                <Nudge label="+0.25" onClick={() => setBid(b => +(b + 0.25).toFixed(2))} />
              </div>
              <div className="flex items-baseline" style={{ gap: 14, marginTop: 12 }}>
                <span style={{ fontFamily: SANS, fontSize: 10.5, fontWeight: 600,
                  letterSpacing: '0.18em', color: INK.dim }}>MARGIN OVER TODAY'S COST</span>
                <span style={{ fontFamily: SERIF, fontSize: 24, color: margin >= 0 ? GREEN : RED }}>
                  {margin >= 0 ? '+' : '−'}{Math.abs(margin).toFixed(2)}/bbl
                </span>
                <span style={{ fontFamily: SERIF, fontSize: 15, color: INK.dim }}>
                  ≈ {margin >= 0 ? '+' : '−'}${Math.abs(Math.round(margin * t.qtyBbl / 1000))}k on the deal
                </span>
              </div>
              <div style={{ fontFamily: SERIF, fontSize: 14.5, marginTop: 10, maxWidth: 620,
                lineHeight: '21px', color: margin < 0 ? RED : margin < 0.2 ? '#D9A85C' : INK.dim }}>
                {margin < 0
                  ? 'You are bidding below what the barrels cost to deliver. Winning this loses money on day one — and the queue can only make it worse.'
                  : margin < 0.2
                  ? 'Razor thin. One slow berth eats this whole margin.'
                  : 'The fatter the margin, the safer the voyage — and the likelier someone hungrier takes it.'}
              </div>
              <div className="flex" style={{ gap: 12, marginTop: 'auto' }}>
                <button onClick={() => { sfx.click(); dispatch({ type: 'TENDER_SUBMIT_BID', price: bid }) }}
                  style={{ fontFamily: SANS, fontSize: 12, fontWeight: 700, letterSpacing: '0.22em',
                    padding: '15px 30px', cursor: 'pointer', background: 'rgba(201,160,99,0.1)',
                    border: `1px solid ${INK.gold}`, color: INK.goldBright }}>
                  {t.playerBid != null ? 'AMEND SEALED BID →' : 'SUBMIT SEALED BID →'}
                </button>
                <button onClick={() => { sfx.click(); dispatch({ type: 'TENDER_DECLINE' }) }}
                  style={{ fontFamily: SANS, fontSize: 12, fontWeight: 600, letterSpacing: '0.22em',
                    padding: '15px 26px', cursor: 'pointer', background: 'transparent',
                    border: `1px solid ${INK.panelBorder}`, color: INK.dim }}>
                  PASS — NO BID
                </button>
              </div>
              {t.playerBid != null && (
                <div style={{ fontFamily: SANS, fontSize: 11, color: INK.dim, marginTop: 12 }}>
                  Bid in at {t.playerBid.toFixed(2)}/bbl. You can amend until the close,
                  {` ${careerDate(state, t.closeDay)}.`}
                </div>
              )}
            </>
          ) : t.outcome ? (
            <div style={{ marginTop: 30, borderTop: `2px solid ${INK.gold}`, paddingTop: 18,
              maxWidth: 620 }}>
              <div style={{ fontFamily: SANS, fontSize: 10.5, fontWeight: 700,
                letterSpacing: '0.24em', color: t.outcome.won ? INK.goldBright : INK.dim }}>
                {t.outcome.won ? 'AWARDED — THE BARRELS ARE YOURS' : 'AWARDED ELSEWHERE'}
              </div>
              <div className="flex items-baseline" style={{ gap: 34, marginTop: 14 }}>
                {[['YOUR BID', t.outcome.playerBid, '#EFEAE0'],
                  ['WINNING OFFER', t.outcome.winnerBid, t.outcome.won ? GREEN : RED],
                  ['COST AT AWARD', t.outcome.trueCost, INK.dim]].map(([l, v, c]) => (
                  <span key={l}>
                    <span style={{ fontFamily: SANS, fontSize: 9.5, fontWeight: 600,
                      letterSpacing: '0.14em', color: INK.faint, display: 'block' }}>{l}</span>
                    <span style={{ fontFamily: SERIF, fontSize: 27, color: c }}>
                      {v != null ? (+v).toFixed(2) : '—'}
                    </span>
                  </span>
                ))}
              </div>
              <div style={{ fontFamily: SERIF, fontSize: 15, color: INK.body, lineHeight: '23px',
                marginTop: 14 }}>
                {t.outcome.won
                  ? `Locked ${t.outcome.margin >= 0 ? '+' : ''}${t.outcome.margin.toFixed(2)}/bbl over the cost of delivery. A vessel is being fixed — from here the voyage decides what your number was worth.`
                  : `Beaten by ${(t.outcome.playerBid - t.outcome.winnerBid).toFixed(2)}/bbl. In a sealed tender nobody pays for your margin — the low delivered offer takes it. The next brief comes to desks that keep showing up.`}
              </div>
            </div>
          ) : (
            <div style={{ fontFamily: SERIF, fontSize: 15.5, color: INK.dim, marginTop: 30 }}>
              {t.status === 'closed'
                ? `Bids are sealed. ${t.buyerName} awards ${careerDate(state, t.awardDay)}.`
                : 'The desk passed on this one.'}
            </div>
          )}
        </div>
      </Tile>

      {/* ── how the game is played ── */}
      <Tile x={1108} y={286} w={508} h={686}>
        <div className="flex flex-col" style={{ height: '100%', padding: '24px 30px' }}>
          <div style={{ fontFamily: SANS, fontSize: 10.5, fontWeight: 700, letterSpacing: '0.24em',
            color: INK.gold }}>
            HOW A SEALED TENDER WORKS
          </div>
          <div style={{ fontFamily: SERIF, fontSize: 14.5, color: INK.body, lineHeight: '22px',
            marginTop: 12 }}>
            One number, one envelope, no second looks. {TENDER.RIVALS} other houses are pricing
            the same barrels off the same screen — the lowest delivered offer wins the business.
          </div>
          <div style={{ fontFamily: SERIF, fontSize: 14.5, color: INK.body, lineHeight: '22px',
            marginTop: 12 }}>
            Bid fat and someone hungrier takes it. Bid thin and you win a voyage that has to go
            perfectly. Bid below cost and you have bought the winner's curse: congratulations,
            every barrel loses money.
          </div>
          <div style={{ fontFamily: SERIF, fontSize: 14.5, color: INK.dim, lineHeight: '22px',
            marginTop: 12 }}>
            Your cost basis moves with the market until the award — the breakeven on this page is
            today's, not tomorrow's.
          </div>
          <div style={{ fontFamily: SANS, fontSize: 10.5, fontWeight: 700, letterSpacing: '0.22em',
            color: INK.gold, marginTop: 26, borderBottom: `1px solid ${INK.rule}`,
            paddingBottom: 9 }}>
            THE PAPER TRAIL
          </div>
          <div style={{ overflow: 'hidden' }}>
            {[...t.events].reverse().slice(0, 6).map((e, i) => (
              <div key={`${e.day}-${i}`} className="flex" style={{ gap: 14, padding: '10px 0',
                borderBottom: `1px solid ${INK.rule}` }}>
                <span style={{ fontFamily: SANS, fontSize: 9.5, fontWeight: 700,
                  letterSpacing: '0.08em', color: INK.faint, width: 78, flexShrink: 0,
                  paddingTop: 2 }}>
                  {careerDate(state, e.day).toUpperCase()}
                </span>
                <span style={{ fontFamily: SERIF, fontSize: 13.5,
                  color: i === 0 ? '#E0DBD1' : INK.body, lineHeight: '19px' }}>
                  {e.text}
                </span>
              </div>
            ))}
          </div>
        </div>
      </Tile>
    </>
  )
}
