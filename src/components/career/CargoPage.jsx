// CargoPage.jsx — ON THE WATER (M4). The player's delegated cargo as a
// place, not a table: the voyage rail, the running log, the money, and —
// when the anchorage forces it — the one call Ops delegated. Reached from
// THE LEDGER's door, cargo mail, stop cards, and the world view's pin.

import React from 'react'
import { useStore } from '../../state/store.jsx'
import { activeCargo, decisionOptions, cargoMilestones, CARGO } from '../../engine/cargo.js'
import { SERIF, SANS, INK, careerDate } from './CareerShell.jsx'
import { Tile } from './DeskHub.jsx'
import { sfx } from '../../utils/sound.js'

const GREEN = '#5FA463'
const RED = '#D98A80'
const fmtK = (n) => `$${Math.round(Math.abs(n) / 1000).toLocaleString('en-US')}k`

function StatusChip({ status }) {
  const label = {
    assigned: 'AWAITING LAYCAN', loading: 'LOADING', atSea: 'AT SEA',
    decisionPending: 'THE CALL IS YOURS', awaitingBerth: 'AT ANCHOR',
    discharging: 'DISCHARGING', settled: 'SETTLED',
  }[status] || status.toUpperCase()
  const hot = status === 'decisionPending'
  return (
    <span style={{ fontFamily: SANS, fontSize: 10.5, fontWeight: 700, letterSpacing: '0.2em',
      padding: '6px 14px', border: `1px solid ${hot ? INK.gold : INK.panelBorder}`,
      color: hot ? INK.goldBright : INK.body,
      background: hot ? 'rgba(201,160,99,0.1)' : 'transparent' }}>
      {label}
    </span>
  )
}

function MoneyRow({ label, value, dim = false, running = false }) {
  return (
    <div className="flex items-baseline justify-between"
      style={{ padding: '10px 0', borderBottom: `1px solid ${INK.rule}` }}>
      <span style={{ fontFamily: SANS, fontSize: 10.5, fontWeight: 600, letterSpacing: '0.16em',
        color: running ? INK.goldBright : INK.dim }}>
        {label}{running ? ' — RUNNING' : ''}
      </span>
      <span style={{ fontFamily: SERIF, fontSize: 19, color: dim ? INK.dim : '#EFEAE0' }}>
        {value}
      </span>
    </div>
  )
}

export default function CargoPage({ onNav }) {
  const { state, dispatch } = useStore()
  const cargoes = state.cargoes || []
  const cargo = activeCargo(state) || cargoes[cargoes.length - 1]

  if (!cargo) {
    return (
      <div className="absolute" style={{ left: 62, top: 206 }}>
        <div style={{ fontFamily: SANS, fontSize: 11, fontWeight: 700, letterSpacing: '0.26em',
          color: INK.gold }}>OPERATIONS</div>
        <div style={{ fontFamily: SERIF, fontSize: 34, color: INK.headline, marginTop: 6 }}>
          ON THE WATER
        </div>
        <div style={{ fontFamily: SERIF, fontSize: 16, color: INK.dim, marginTop: 16 }}>
          No cargo under your care yet. Ops nominates when the desk trusts you with one.
        </div>
      </div>
    )
  }

  const deciding = cargo.status === 'decisionPending'
  const price = state.prices?.CRUDE ?? cargo.loadedPrice ?? 0
  const loadedValue = cargo.loadedPrice != null ? cargo.loadedPrice * cargo.qtyBbl : null
  const valueMove = loadedValue != null ? price * cargo.qtyBbl - loadedValue : null
  const spent = cargo.costs.demurrage + cargo.costs.lightering + cargo.costs.discount
  const totalSoFar = cargo.freightCost + spent
  const overPct = Math.min(140, Math.round(totalSoFar / cargo.budget * 100))
  const milestones = cargoMilestones(cargo).filter(m => !m.span)

  return (
    <>
      {/* ── header ── */}
      <div className="absolute" style={{ left: 62, top: 206 }}>
        <div style={{ fontFamily: SANS, fontSize: 11, fontWeight: 700, letterSpacing: '0.26em',
          color: INK.gold }}>
          OPERATIONS · DELEGATED TO YOU
        </div>
        <div style={{ fontFamily: SERIF, fontSize: 34, letterSpacing: '0.04em',
          color: INK.headline, marginTop: 6 }}>
          {cargo.vessel.toUpperCase()}
        </div>
      </div>
      <div className="absolute flex items-center" style={{ right: 62, top: 232, gap: 10 }}>
        <StatusChip status={cargo.status} />
      </div>

      {/* ── the voyage ── */}
      <Tile x={62} y={286} w={1030} h={686}>
        <div style={{ padding: '26px 34px 0' }}>
          <div style={{ fontFamily: SERIF, fontSize: 22, color: '#EDE8DE' }}>
            {(cargo.qtyBbl / 1000).toFixed(0)},000 bbl WTI — {cargo.origin} → {cargo.destination}
          </div>
          <div style={{ fontFamily: SANS, fontSize: 11, fontWeight: 600, letterSpacing: '0.16em',
            color: INK.dim, marginTop: 8 }}>
            LAYCAN {careerDate(state, cargo.laycanStart).toUpperCase()} – {careerDate(state, cargo.laycanEnd).toUpperCase()}
            {cargo.etaDay != null && cargo.status === 'atSea' &&
              ` · ROTTERDAM ETA ${careerDate(state, cargo.etaDay).toUpperCase()}`}
          </div>
        </div>

        {/* milestone rail */}
        <div className="absolute flex" style={{ left: 34, right: 34, top: 116 }}>
          {milestones.map((m, i) => {
            const current = !m.done && milestones.slice(0, i).every(x => x.done)
            return (
              <div key={m.label} className="flex-1 flex flex-col items-center" style={{ position: 'relative' }}>
                {i > 0 && (
                  <div className="absolute" style={{ left: 0, right: '50%', top: 8, height: 1,
                    background: m.done || current ? INK.gold : INK.rule, opacity: m.done || current ? 0.6 : 1 }} />
                )}
                {i < milestones.length - 1 && (
                  <div className="absolute" style={{ left: '50%', right: 0, top: 8, height: 1,
                    background: milestones[i + 1].done || (!m.done && false) ? INK.gold : INK.rule,
                    opacity: 0.6 }} />
                )}
                <span className="rounded-full" style={{ width: 17, height: 17, zIndex: 1,
                  background: m.done ? INK.gold : '#141210',
                  border: `1.5px solid ${m.done || current ? INK.gold : INK.faint}`,
                  boxShadow: current ? '0 0 10px rgba(201,160,99,0.6)' : 'none' }} />
                <span style={{ fontFamily: SANS, fontSize: 9, fontWeight: 700, letterSpacing: '0.12em',
                  color: m.done ? INK.goldBright : current ? '#EDE8DE' : INK.faint,
                  marginTop: 10, textAlign: 'center', maxWidth: 110, lineHeight: '13px' }}>
                  {m.label}
                </span>
                <span style={{ fontFamily: SANS, fontSize: 9, color: INK.faint, marginTop: 3 }}>
                  {m.day != null ? careerDate(state, m.day).replace(', 20', ' ’') : '—'}
                </span>
              </div>
            )
          })}
        </div>

        {/* voyage log */}
        <div className="absolute" style={{ left: 34, right: 34, top: 226 }}>
          <div style={{ fontFamily: SANS, fontSize: 10.5, fontWeight: 700, letterSpacing: '0.22em',
            color: INK.gold, borderBottom: `1px solid ${INK.rule}`, paddingBottom: 9 }}>
            THE VOYAGE LOG
          </div>
          {[...cargo.events].reverse().slice(0, 8).map((e, i) => (
            <div key={`${e.day}-${i}`} className="flex" style={{ gap: 18, padding: '11px 0',
              borderBottom: `1px solid ${INK.rule}` }}>
              <span style={{ fontFamily: SANS, fontSize: 10, fontWeight: 700, letterSpacing: '0.1em',
                color: INK.faint, width: 86, flexShrink: 0, paddingTop: 2 }}>
                {careerDate(state, e.day).toUpperCase()}
              </span>
              <span style={{ fontFamily: SERIF, fontSize: 14.5, color: i === 0 ? '#E5E0D6' : INK.body,
                lineHeight: '21px' }}>
                {e.text}
              </span>
            </div>
          ))}
        </div>
      </Tile>

      {/* ── the money / the call ── */}
      <Tile x={1108} y={286} w={508} h={686}>
        {deciding ? (
          <div className="flex flex-col" style={{ height: '100%', padding: '24px 30px' }}>
            <div style={{ fontFamily: SANS, fontSize: 10.5, fontWeight: 700, letterSpacing: '0.24em',
              color: INK.goldBright }}>
              THE CALL IS YOURS
            </div>
            <div style={{ fontFamily: SERIF, fontSize: 15, color: INK.body, lineHeight: '22px',
              marginTop: 10 }}>
              The berth queue is {cargo.queueEstimate?.[0]}–{cargo.queueEstimate?.[1]} days by the
              agent's guess — and it is a guess. Demurrage runs at
              ${(CARGO.DEMURRAGE_PER_DAY / 1000).toFixed(0)}k a day while she swings at anchor.
            </div>
            {decisionOptions(cargo).map(opt => (
              <button key={opt.id}
                onClick={() => { sfx.click(); dispatch({ type: 'CARGO_DECISION', choice: opt.id }) }}
                className="text-left" style={{ marginTop: 14, padding: '15px 19px', cursor: 'pointer',
                  background: 'rgba(255,255,255,0.015)', border: `1px solid ${INK.panelBorder}` }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = INK.gold }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = INK.panelBorder }}>
                <div className="flex items-baseline justify-between">
                  <span style={{ fontFamily: SANS, fontSize: 12, fontWeight: 700,
                    letterSpacing: '0.2em', color: INK.goldBright }}>{opt.label} →</span>
                  <span style={{ fontFamily: SERIF, fontSize: 15, color: '#EFEAE0' }}>{opt.cost}</span>
                </div>
                <div style={{ fontFamily: SANS, fontSize: 11.5, color: INK.dim, lineHeight: '18px',
                  marginTop: 7 }}>
                  {opt.body}
                </div>
              </button>
            ))}
            <div style={{ fontFamily: SANS, fontSize: 10.5, color: INK.faint, lineHeight: '17px',
              marginTop: 'auto', paddingTop: 14 }}>
              Sit on it too long and Ops makes the call without you. That gets remembered.
            </div>
          </div>
        ) : (
          <div className="flex flex-col" style={{ height: '100%', padding: '24px 30px' }}>
            <div style={{ fontFamily: SANS, fontSize: 10.5, fontWeight: 700, letterSpacing: '0.24em',
              color: INK.gold }}>
              THE MONEY
            </div>
            <div style={{ marginTop: 8 }}>
              <MoneyRow label="OPS BUDGET" value={fmtK(cargo.budget)} dim />
              <MoneyRow label={`FREIGHT · FIXED AT ${cargo.freightIndex}`} value={fmtK(cargo.freightCost)} />
              <MoneyRow label={`DEMURRAGE · ${cargo.demurrageDays} DAY${cargo.demurrageDays === 1 ? '' : 'S'}`}
                value={cargo.costs.demurrage ? fmtK(cargo.costs.demurrage) : '—'}
                running={['awaitingBerth'].includes(cargo.status)} />
              {cargo.costs.lightering > 0 && <MoneyRow label="LIGHTERING" value={fmtK(cargo.costs.lightering)} />}
              {cargo.costs.discount > 0 && <MoneyRow label="ANCHOR SALE DISCOUNT" value={fmtK(cargo.costs.discount)} />}
            </div>
            <div style={{ marginTop: 14 }}>
              <div className="flex items-baseline justify-between">
                <span style={{ fontFamily: SANS, fontSize: 10, fontWeight: 600, letterSpacing: '0.18em',
                  color: INK.faint }}>VS BUDGET</span>
                <span style={{ fontFamily: SERIF, fontSize: 17,
                  color: totalSoFar <= cargo.budget ? GREEN : RED }}>
                  {totalSoFar <= cargo.budget ? 'INSIDE' : `+${fmtK(totalSoFar - cargo.budget)} OVER`}
                </span>
              </div>
              <div style={{ height: 5, background: 'rgba(255,255,255,0.08)', marginTop: 8 }}>
                <div style={{ height: 5, width: `${Math.min(100, overPct)}%`,
                  background: overPct > 100 ? RED : INK.gold }} />
              </div>
            </div>

            {loadedValue != null && (
              <div style={{ marginTop: 26 }}>
                <div style={{ fontFamily: SANS, fontSize: 10.5, fontWeight: 700,
                  letterSpacing: '0.24em', color: INK.gold }}>
                  THE HEDGE
                </div>
                <MoneyRow label="CARGO VALUE MOVE SINCE LOAD"
                  value={`${valueMove >= 0 ? '+' : '−'}${fmtK(valueMove)}`} />
                <MoneyRow label="DESK FUTURES HEDGE"
                  value={`${valueMove >= 0 ? '−' : '+'}${fmtK(valueMove)}`} />
                <div style={{ fontFamily: SANS, fontSize: 11, color: INK.dim, lineHeight: '18px',
                  marginTop: 10 }}>
                  The desk sold futures the day she loaded — the flat price is not your risk.
                  What the hedge cannot touch is everything on this page: freight, queues,
                  demurrage, the clock.
                </div>
              </div>
            )}

            {cargo.result && (
              <div style={{ marginTop: 'auto', borderTop: `2px solid ${INK.gold}`, paddingTop: 14 }}>
                <div style={{ fontFamily: SANS, fontSize: 10.5, fontWeight: 700,
                  letterSpacing: '0.24em', color: INK.goldBright }}>
                  VOYAGE CLOSED
                </div>
                <div className="flex items-baseline justify-between" style={{ marginTop: 10 }}>
                  <span style={{ fontFamily: SANS, fontSize: 10.5, fontWeight: 600,
                    letterSpacing: '0.14em', color: INK.dim }}>OUTTURN</span>
                  <span style={{ fontFamily: SERIF, fontSize: 17,
                    color: (cargo.outturnDeltaBbl || 0) >= 0 ? GREEN : RED }}>
                    {(cargo.outturnDeltaBbl || 0) >= 0 ? '+' : ''}{(cargo.outturnDeltaBbl || 0).toLocaleString('en-US')} bbl
                  </span>
                </div>
                <div style={{ fontFamily: SERIF, fontSize: 14.5, color: INK.body, lineHeight: '21px',
                  marginTop: 10 }}>
                  {cargo.result.note}
                </div>
              </div>
            )}
          </div>
        )}
      </Tile>
    </>
  )
}
