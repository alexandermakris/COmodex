// LeagueWeeklyAwards.jsx
// Online Phase 6-3 (MVP awards) + Phase 6-4 (Friday digest).
//
// Always-on leaderboard-rail panel showing the league's current MVPs:
//   - 🥇 Leader (highest equity, or lowest if Inverse Week)
//   - 📈 Biggest mover (largest absolute equity delta from start)
//   - 🥄 Wooden Spoon (lowest equity, or highest if Inverse Week)
//
// On Fridays (in the trader's local timezone) the same component morphs
// into a "Friday digest" with a top-strip headline + the same 3 awards
// + a "Power rankings" mini-section beneath. This is the Phase 6-4
// digest in its minimum-viable form — no email delivery yet.

import React, { useMemo } from 'react'
import { motion } from 'framer-motion'
import { fmtUSD } from '../../utils/format.js'
import {
  gold, surface, text as ink, status as st, type as type_,
} from '../../styles/tokens.js'
import { commentaryFor } from '../../engine/leagueCommentary.js'
import { topRivalry } from '../../engine/leagueRivalries.js'

function dollars(n) {
  return fmtUSD(n, { decimals: 0, sign: true })
}

function dollarsAbs(n) {
  return fmtUSD(Math.abs(n), { decimals: 0 })
}

function startingCashFor(league) {
  return league?.config?.starting_cash || 50000
}

// Pick the 3 awards from the members list + league config.
function computeAwards(members, league) {
  if (!members || members.length === 0) return null
  const startCash = startingCashFor(league)
  const inverse = league.format === 'inverse-week'

  // Leader / Wooden Spoon
  const sortedDesc = [...members].sort((a, b) => (b.equity || 0) - (a.equity || 0))
  const sortedAsc = [...members].sort((a, b) => (a.equity || 0) - (b.equity || 0))
  const leader = inverse ? sortedAsc[0] : sortedDesc[0]
  const woodenSpoon = inverse ? sortedDesc[0] : sortedAsc[0]

  // Biggest mover (absolute delta from start)
  const withDelta = members.map(m => ({
    ...m,
    delta: (m.equity || 0) - startCash,
    absDelta: Math.abs((m.equity || 0) - startCash),
  }))
  const biggestMover = [...withDelta].sort((a, b) => b.absDelta - a.absDelta)[0]

  return { leader, woodenSpoon, biggestMover, startCash, inverse }
}

function isFridayLocal() {
  // Friday = day 5 in JS getDay() (Sun=0)
  const d = new Date()
  return d.getDay() === 5
}

// F7: Monday = Power Rankings morph.
function isMondayLocal() {
  const d = new Date()
  return d.getDay() === 1
}

function AwardRow({ icon, label, name, value, accent, sub }) {
  return (
    <div
      className="flex items-center gap-3 px-3 py-2.5 rounded-lg"
      style={{ background: surface.deep, border: `1px solid ${accent}33` }}
    >
      <div
        className="shrink-0 inline-flex items-center justify-center rounded-full"
        style={{
          width: 28,
          height: 28,
          background: `${accent}1a`,
          border: `1px solid ${accent}66`,
          fontSize: 14,
        }}
      >
        {icon}
      </div>
      <div className="flex-1 min-w-0">
        <div
          className="truncate"
          style={{
            color: accent,
            fontSize: 9,
            fontWeight: 700,
            letterSpacing: '0.18em',
            textTransform: 'uppercase',
            marginBottom: 2,
          }}
        >
          {label}
        </div>
        <div className="truncate" style={{ color: ink.hi, fontSize: 13, fontFamily: type_.serif }}>
          {name}
        </div>
      </div>
      <div className="text-right shrink-0">
        <div
          className="tabular-nums"
          style={{ color: ink.hi, fontFamily: type_.mono, fontSize: 13, fontWeight: 600 }}
        >
          {value}
        </div>
        {sub && (
          <div className="text-[10px] tabular-nums" style={{ color: ink.faint, fontFamily: type_.mono }}>
            {sub}
          </div>
        )}
      </div>
    </div>
  )
}

export default function LeagueWeeklyAwards({ members, league }) {
  const awards = useMemo(() => computeAwards(members, league), [members, league])
  const friday = isFridayLocal()
  const monday = isMondayLocal()
  // F7: build power rankings on Monday.
  const ranked = useMemo(() => {
    if (!monday || !members || members.length === 0) return null
    const inverseSort = league.format === 'inverse-week'
    const sorted = [...members].sort((a, b) =>
      inverseSort ? (a.equity || 0) - (b.equity || 0) : (b.equity || 0) - (a.equity || 0),
    ).map((m, i) => ({ ...m, position: i + 1 }))
    return commentaryFor(sorted, { startCash: startingCashFor(league), weekIndex: Math.floor(Date.now() / (7 * 86400000)) })
  }, [monday, members, league])
  // F15 — algorithmic rivalry callout. Shown always when one is detected.
  const rivalry = useMemo(() => topRivalry(members), [members])
  if (!awards) return null
  const { leader, woodenSpoon, biggestMover, startCash, inverse } = awards
  // Don't show wooden spoon if only 1 member, and skip if same as leader
  const showSpoon = members.length >= 2 && woodenSpoon?.user_id !== leader?.user_id
  const showMover = biggestMover?.absDelta > 0 && biggestMover?.user_id !== leader?.user_id

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="rounded-2xl overflow-hidden"
      style={{
        background: friday
          ? `linear-gradient(165deg, ${gold.faint} 0%, ${surface.raised} 60%, ${surface.deep} 100%)`
          : surface.raised,
        border: `1px solid ${friday ? gold.edge : surface.borderHi}`,
        boxShadow: friday ? '0 12px 28px -12px rgba(238,183,101,0.22)' : '0 1px 0 0 rgba(255,255,255,0.02) inset',
      }}
    >
      {friday && (
        <div
          className="px-5 py-3 flex items-baseline justify-between"
          style={{ borderBottom: `1px solid ${gold.edge}` }}
        >
          <div className="flex items-center gap-2">
            <span style={{ fontSize: 14 }}>📰</span>
            <span
              style={{
                color: gold.warm,
                fontSize: 11,
                fontWeight: 700,
                letterSpacing: '0.28em',
                textTransform: 'uppercase',
              }}
            >
              Friday digest
            </span>
          </div>
          <span className="text-[11px]" style={{ color: ink.faint, fontFamily: type_.mono }}>
            Week in review
          </span>
        </div>
      )}
      {monday && !friday && (
        <div
          className="px-5 py-3 flex items-baseline justify-between"
          style={{ borderBottom: `1px solid ${gold.edge}` }}
        >
          <div className="flex items-center gap-2">
            <span style={{ fontSize: 14 }}>📊</span>
            <span
              style={{
                color: gold.warm,
                fontSize: 11,
                fontWeight: 700,
                letterSpacing: '0.28em',
                textTransform: 'uppercase',
              }}
            >
              Power Rankings · Monday
            </span>
          </div>
        </div>
      )}

      <div className="px-5 py-4">
        {!friday && (
          <div
            className="mb-3 flex items-baseline justify-between"
          >
            <div
              style={{
                color: gold.warm,
                fontSize: 10,
                fontWeight: 700,
                letterSpacing: '0.28em',
                textTransform: 'uppercase',
              }}
            >
              MVPs
            </div>
            <div className="text-[11px]" style={{ color: ink.faint }}>
              Live
            </div>
          </div>
        )}

        <div className="flex flex-col gap-2">
          {leader && (
            <AwardRow
              icon="🥇"
              label={inverse ? 'Lowest equity' : 'Leader'}
              name={leader.display_name}
              value={fmtUSD(leader.equity, { decimals: 0 })}
              accent={gold.base}
              sub={`${dollars(leader.equity - startCash)}`}
            />
          )}
          {showMover && (
            <AwardRow
              icon={biggestMover.delta >= 0 ? '📈' : '📉'}
              label="Biggest mover"
              name={biggestMover.display_name}
              value={dollars(biggestMover.delta)}
              accent={biggestMover.delta >= 0 ? st.profit : st.loss}
              sub={`±${dollarsAbs(biggestMover.delta)}`}
            />
          )}
          {showSpoon && (
            <AwardRow
              icon="🥄"
              label={inverse ? 'Highest equity' : 'Wooden spoon'}
              name={woodenSpoon.display_name}
              value={fmtUSD(woodenSpoon.equity, { decimals: 0 })}
              accent="#85858A"
              sub={`${dollars(woodenSpoon.equity - startCash)}`}
            />
          )}
        </div>

        {rivalry && (
          <div
            className="mt-4 pt-3 px-3 py-2 rounded-lg"
            style={{
              background: `${st.warn}1a`,
              border: `1px solid ${st.warn}55`,
            }}
          >
            <div
              className="mb-1 text-[10px]"
              style={{
                color: st.warn,
                fontFamily: type_.mono,
                letterSpacing: '0.2em',
                textTransform: 'uppercase',
                fontWeight: 700,
              }}
            >
              ⚔️ Rivalry of the week
            </div>
            <div
              className="text-[12px] italic"
              style={{ color: ink.hi, fontFamily: type_.serif, lineHeight: 1.45 }}
            >
              {rivalry.headline}
            </div>
          </div>
        )}

        {friday && (
          <div
            className="mt-4 pt-3 text-[12px] italic"
            style={{
              color: ink.body,
              borderTop: `1px solid ${surface.border}`,
              fontFamily: type_.serif,
              lineHeight: 1.5,
            }}
          >
            {leader && woodenSpoon && leader.user_id !== woodenSpoon.user_id
              ? `${leader.display_name.split(' ')[0]} leads. ${woodenSpoon.display_name.split(' ')[0]} chases. ${members.length} members in. The week resumes Monday.`
              : `${members.length} member${members.length === 1 ? '' : 's'} in the league. The week resumes Monday.`}
          </div>
        )}

        {/* F7 — Monday Power Rankings */}
        {monday && ranked && ranked.length > 0 && (
          <div className="mt-4 pt-3" style={{ borderTop: `1px solid ${surface.border}` }}>
            <div
              className="mb-2"
              style={{
                color: gold.warm,
                fontSize: 10,
                fontWeight: 700,
                letterSpacing: '0.24em',
                textTransform: 'uppercase',
              }}
            >
              Power Rankings
            </div>
            <div className="flex flex-col gap-2">
              {ranked.map(r => (
                <div
                  key={r.user_id}
                  className="px-3 py-2 rounded-lg"
                  style={{ background: surface.deep, border: `1px solid ${surface.border}` }}
                >
                  <div className="flex items-baseline gap-2 mb-1">
                    <span
                      className="tabular-nums"
                      style={{
                        color: r.position === 1 ? gold.warm : ink.faint,
                        fontFamily: type_.mono,
                        fontSize: 11,
                        fontWeight: 600,
                      }}
                    >
                      #{r.position}
                    </span>
                    <span
                      className="truncate"
                      style={{ color: ink.hi, fontSize: 12, fontFamily: type_.serif }}
                    >
                      {r.display_name}
                    </span>
                    <span
                      className="ml-auto tabular-nums text-[10px]"
                      style={{
                        color: r.week_pnl_pct >= 0 ? st.profit : st.loss,
                        fontFamily: type_.mono,
                      }}
                    >
                      {r.week_pnl_label}
                    </span>
                  </div>
                  <div
                    className="text-[11px] italic"
                    style={{ color: ink.body, fontFamily: type_.serif, lineHeight: 1.4 }}
                  >
                    {r.blurb}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </motion.div>
  )
}
