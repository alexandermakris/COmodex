// CareerMemoirExport.jsx
// Career bible Feature 4 — The Career Memoir.
//
// A printable HTML-styled summary of the player's career. Uses the
// browser's window.print() (with CSS @media print rules baked into the
// component) so users get a "Save as PDF" option in their print dialog
// without us shipping a JS PDF library.
//
// Reachable from RetirementScreen and (later) any "view memoir" surface.
// Self-contained — pulls everything from state.

import React, { useMemo } from 'react'
import { motion } from 'framer-motion'
import { useStore } from '../state/store.jsx'
import { CITIES } from '../data/cities.js'
import { getEra } from '../data/eras.js'

function dollars(n) {
  if (!Number.isFinite(n)) return '$0'
  const abs = Math.abs(n)
  const sign = n >= 0 ? '+$' : '−$'
  if (abs >= 1_000_000) return `${sign}${(abs / 1_000_000).toFixed(2)}m`
  if (abs >= 1_000) return `${sign}${(abs / 1000).toFixed(0)}k`
  return `${sign}${abs.toFixed(0)}`
}

function buildMemoirData(state) {
  const trades = state.closedTrades || []
  const wins = trades.filter(t => (t.pnl || 0) > 0)
  const losses = trades.filter(t => (t.pnl || 0) < 0)
  const winRate = trades.length ? Math.round((wins.length / trades.length) * 100) : 0
  const totalPnL = trades.reduce((s, t) => s + (t.pnl || 0), 0)
  const biggestWin = wins.reduce((b, t) => (!b || t.pnl > b.pnl ? t : b), null)
  const biggestLoss = losses.reduce((b, t) => (!b || t.pnl < b.pnl ? t : b), null)

  // Commodity distribution
  const commodityCounts = {}
  for (const t of trades) {
    const cid = t.commodityId
    commodityCounts[cid] = (commodityCounts[cid] || 0) + 1
  }
  const topCommodities = Object.entries(commodityCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)

  // Cities visited
  const cities = new Set((state.careerTimeline || [])
    .filter(e => e.cityId)
    .map(e => e.cityId))
  cities.add(state.cityId)

  // Named trades (Feature 19)
  const namedTrades = (state.careerTimeline || [])
    .filter(e => e.tradeName)
    .slice(-5)

  // Where Were You moments seen
  const flagsSeen = Object.entries(state.flags || {})
    .filter(([k, v]) => v && k.endsWith('Seen'))

  return {
    name: state.name || 'Trader',
    cityName: CITIES[state.cityId]?.name || state.cityId,
    era: getEra(state.era),
    rank: state.rank || 'analyst',
    daysPlayed: state.daysPlayed || 0,
    totalPnL,
    tradeCount: trades.length,
    winRate,
    biggestWin,
    biggestLoss,
    topCommodities,
    cities: Array.from(cities),
    namedTrades,
    flagsSeen,
    peakEquity: state.peakEquity || 0,
    initialCash: state.initialCash || 50000,
  }
}

export default function CareerMemoirExport({ onClose }) {
  const { state } = useStore()
  const m = useMemo(() => buildMemoirData(state), [state])

  function printMemoir() {
    window.print()
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="fixed inset-0 z-[90] bg-black/85 overflow-y-auto p-6 print:bg-white print:p-0"
    >
      <style>{`
        @media print {
          .no-print { display: none !important; }
          body { background: white !important; }
          .memoir-doc {
            background: white !important;
            color: black !important;
            box-shadow: none !important;
            border: none !important;
            max-width: none !important;
          }
          .memoir-doc * {
            color: black !important;
            background: white !important;
            border-color: #ccc !important;
          }
          .memoir-accent {
            color: #8b6f1a !important;
          }
        }
      `}</style>

      <div className="max-w-3xl mx-auto">
        {/* Top bar (hidden in print) */}
        <div className="no-print flex items-center justify-between mb-4">
          <button
            onClick={onClose}
            className="text-[13px] text-[#586A5B] hover:text-[#A07D18]"
          >
            ← Back
          </button>
          <button
            onClick={printMemoir}
            className="rounded-full px-5 py-2.5 font-semibold text-[14px]"
            style={{
              background: 'linear-gradient(180deg, #B8922F, #A07D18)',
              color: '#F5EEDC',
              border: 'none',
              boxShadow: '0 8px 24px -8px rgba(200,168,75,0.40)',
            }}
          >
            Print / Save as PDF
          </button>
        </div>

        {/* The memoir document */}
        <div
          className="memoir-doc rounded-3xl p-10 sm:p-14"
          style={{
            background: 'linear-gradient(180deg, #F3E9CE 0%, #FCF8EE 100%)',
            border: '1px solid rgba(200,168,75,0.30)',
            boxShadow: '0 24px 60px -16px rgba(0,0,0,0.5)',
          }}
        >
          {/* Header */}
          <div className="text-center mb-12">
            <div
              className="memoir-accent mb-2"
              style={{ color: '#B8922F', fontSize: 11, fontWeight: 700, letterSpacing: '0.36em', textTransform: 'uppercase' }}
            >
              The career of
            </div>
            <h1
              style={{
                color: '#17271B',
                fontFamily: "'Playfair Display', Georgia, serif",
                fontSize: 'clamp(40px, 6vw, 64px)',
                lineHeight: 1.05,
                fontWeight: 500,
                letterSpacing: '-0.02em',
                marginBottom: 12,
              }}
            >
              {m.name}
            </h1>
            <div style={{ color: '#2E3C30', fontStyle: 'italic', fontFamily: "'Playfair Display', serif", fontSize: 16 }}>
              {m.daysPlayed} days on the desk · {m.cityName}{m.era ? ` · ${m.era.name}` : ''}
            </div>
            <div className="memoir-accent mt-4" style={{ height: 1, background: '#A07D18', maxWidth: 100, margin: '24px auto 0' }} />
          </div>

          {/* The numbers */}
          <Section title="The Numbers">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <Stat label="Total P&L" value={dollars(m.totalPnL)} accent={m.totalPnL >= 0 ? '#1F7A43' : '#BE3A2B'} />
              <Stat label="Trades" value={m.tradeCount.toString()} />
              <Stat label="Win rate" value={`${m.winRate}%`} />
              <Stat label="Peak equity" value={dollars(m.peakEquity - m.initialCash)} accent="#A07D18" />
            </div>
          </Section>

          {/* The signature trades */}
          {(m.biggestWin || m.biggestLoss) && (
            <Section title="Signature Trades">
              {m.biggestWin && (
                <Bullet>
                  <span style={{ color: '#1F7A43' }}>Best:</span>{' '}
                  {m.biggestWin.direction === 'long' ? 'Long' : 'Short'} {m.biggestWin.commodityId} for{' '}
                  <strong>{dollars(m.biggestWin.pnl)}</strong>.
                  {m.biggestWin.tradeName && <em> "{m.biggestWin.tradeName}." </em>}
                </Bullet>
              )}
              {m.biggestLoss && (
                <Bullet>
                  <span style={{ color: '#BE3A2B' }}>Worst:</span>{' '}
                  {m.biggestLoss.direction === 'long' ? 'Long' : 'Short'} {m.biggestLoss.commodityId} for{' '}
                  <strong>{dollars(m.biggestLoss.pnl)}</strong>.
                </Bullet>
              )}
            </Section>
          )}

          {/* Named trades from Feature 19 */}
          {m.namedTrades.length > 0 && (
            <Section title="On the Floor's Lips">
              {m.namedTrades.map((t, i) => (
                <Bullet key={i}>
                  <em>"{t.tradeName}"</em> — {t.text}
                </Bullet>
              ))}
            </Section>
          )}

          {/* Commodity specialism */}
          {m.topCommodities.length > 0 && (
            <Section title="Where the Trades Sat">
              <div className="flex flex-wrap gap-2">
                {m.topCommodities.map(([cid, count]) => (
                  <div
                    key={cid}
                    className="rounded-full px-3 py-1"
                    style={{
                      background: 'rgba(200,168,75,0.10)',
                      border: '1px solid rgba(200,168,75,0.30)',
                      color: '#B8922F',
                      fontSize: 12,
                      fontFamily: "'JetBrains Mono', monospace",
                    }}
                  >
                    {cid} · {count}
                  </div>
                ))}
              </div>
            </Section>
          )}

          {/* Cities */}
          {m.cities.length > 0 && (
            <Section title="The Map">
              <Bullet>
                {m.cities.map(c => CITIES[c]?.name || c).join(' · ')}
              </Bullet>
            </Section>
          )}

          {/* The moments — pull from Feature 8 flags */}
          {m.flagsSeen.length > 0 && (
            <Section title="Moments You Will Not Forget">
              <Bullet>
                {m.flagsSeen.length} scripted moment{m.flagsSeen.length === 1 ? '' : 's'} lived through across the career.
              </Bullet>
            </Section>
          )}

          {/* Closing */}
          <div className="text-center mt-14 pt-8" style={{ borderTop: '1px solid rgba(200,168,75,0.20)' }}>
            <div
              className="memoir-accent"
              style={{ color: '#B8922F', fontFamily: "'Playfair Display', Georgia, serif", fontSize: 17, fontStyle: 'italic' }}
            >
              "A career is a thousand decisions. These were yours."
            </div>
            <div className="mt-3" style={{ color: '#7B8B7C', fontSize: 11, letterSpacing: '0.32em', textTransform: 'uppercase' }}>
              COmodex · the trading desk
            </div>
          </div>
        </div>

        <div className="no-print text-center text-[11px] mt-6" style={{ color: '#7B8B7C' }}>
          Tip: in the print dialog, choose "Save as PDF" as the destination.
        </div>
      </div>
    </motion.div>
  )
}

function Section({ title, children }) {
  return (
    <div className="mb-10">
      <div
        className="memoir-accent mb-4"
        style={{
          color: '#A07D18',
          fontSize: 10,
          fontWeight: 700,
          letterSpacing: '0.36em',
          textTransform: 'uppercase',
        }}
      >
        {title}
      </div>
      {children}
    </div>
  )
}

function Stat({ label, value, accent = '#17271B' }) {
  return (
    <div
      className="rounded-xl px-4 py-3 text-center"
      style={{ background: '#F5EEDC', border: '1px solid #D9CDAC' }}
    >
      <div style={{ color: '#7B8B7C', fontSize: 10, letterSpacing: '0.18em', textTransform: 'uppercase', marginBottom: 6 }}>
        {label}
      </div>
      <div
        className="tabular-nums"
        style={{ color: accent, fontFamily: "'JetBrains Mono', monospace", fontSize: 22, fontWeight: 700 }}
      >
        {value}
      </div>
    </div>
  )
}

function Bullet({ children }) {
  return (
    <div
      className="mb-2"
      style={{ color: '#2E3C30', fontFamily: "'Playfair Display', Georgia, serif", fontSize: 15, lineHeight: 1.55 }}
    >
      {children}
    </div>
  )
}
