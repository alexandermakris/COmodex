import React, { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { fmtUSD } from '../../utils/format.js'
import { FORMAT_LABEL } from './scenarios/index.js'
import { competitionLeaderboard, loadCompetitionCareer } from './competitionState.js'

function buildShareString(scenario, finalEquity, position, total, meta) {
  const sign = finalEquity >= 50_000 ? '+' : ''
  const pnl = finalEquity - 50_000
  const tag = FORMAT_LABEL[scenario.format]
  if (meta.eliminated) {
    return `COmodex · ${scenario.title} (${tag}) · Eliminated Day ${meta.eliminatedAtDay} · Final equity ${fmtUSD(finalEquity, { decimals: 0 })} (${sign}${fmtUSD(pnl, { decimals: 0 })})`
  }
  if (meta.speedrunWin) {
    return `COmodex · ${scenario.title} (${tag}) · Hit target on Day ${meta.speedrunDay} · Final equity ${fmtUSD(finalEquity, { decimals: 0 })}`
  }
  return `COmodex · ${scenario.title} (${tag}) · Finished #${position}/${total} · Final equity ${fmtUSD(finalEquity, { decimals: 0 })} (${sign}${fmtUSD(pnl, { decimals: 0 })})`
}

export default function CompetitionEnd({ scenario, meta, unlocks = [], onBackToList }) {
  const [copied, setCopied] = useState(false)

  const career = useMemo(() => loadCompetitionCareer(scenario.id), [scenario.id])
  const finalEquity = meta.finalEquity ?? 50_000
  const playerName = career?.name || 'You'

  const board = useMemo(() => {
    return competitionLeaderboard(scenario, finalEquity, scenario.durationDays, playerName)
  }, [scenario.id, finalEquity, playerName])

  const me = board.find(m => m.isPlayer)
  const position = me?.position || board.length
  const total = board.length

  const pnl = finalEquity - 50_000
  const pnlPct = (pnl / 50_000) * 100
  const pnlPositive = pnl >= 0
  const inverse = scenario.format === 'inverse-week'
  // For Inverse Week, losses help you — flip the success colour.
  const pnlGood = inverse ? !pnlPositive : pnlPositive

  const handleCopy = () => {
    const text = buildShareString(scenario, finalEquity, position, total, meta)
    navigator.clipboard?.writeText(text).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }).catch(() => {
      window.prompt('Copy your result:', text)
    })
  }

  // Show top 10 + always include the player if they're outside it.
  const visible = useMemo(() => {
    const top = board.slice(0, 10)
    if (!top.some(m => m.isPlayer) && me) {
      return [...top, { ...me, isFiller: true }]
    }
    return top
  }, [board, me])

  return (
    <div className="min-h-screen bg-[#0A0E1A] text-[#F7FAFC]">
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
        <div className="flex items-center justify-between mb-6">
          <button
            onClick={onBackToList}
            className="text-[#8899AA] hover:text-[#C8A84B] text-sm transition-colors"
          >
            ← All competitions
          </button>
          <div className="text-[10px] uppercase tracking-[0.3em] text-[#C8A84B]/50">COmodex</div>
        </div>

        {/* Result card */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="bg-gradient-to-br from-[#0D1220] to-[#0A0E1A] border-2 border-[#C8A84B]/30 rounded-3xl p-8 mb-8 shadow-2xl"
        >
          <div className="text-[10px] uppercase tracking-[0.4em] text-[#C8A84B]/60 mb-2">
            {FORMAT_LABEL[scenario.format]} · {scenario.durationDays} days
          </div>
          <h1
            className="font-serif text-[#C8A84B] mb-1"
            style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: 'clamp(1.8rem, 5vw, 2.6rem)', lineHeight: 1.1 }}
          >
            {scenario.title}
          </h1>
          <div className="text-[#8899AA] italic text-sm mb-6">{scenario.tagline}</div>

          {scenario.format === 'inverse-week' && !meta.eliminated && (
            <div className="text-[10px] uppercase tracking-[0.3em] text-fuchsia-300 mb-3">
              Inverse format · Lowest equity wins
            </div>
          )}
          {scenario.format === 'speedrun' && meta.speedrunWin && (
            <div className="text-[10px] uppercase tracking-[0.3em] text-lime-300 mb-3">
              Target hit · Day {meta.speedrunDay}
            </div>
          )}

          {meta.eliminated ? (
            <div className="space-y-3">
              <div className="text-rose-400 text-[10px] uppercase tracking-[0.3em]">Eliminated</div>
              <div
                className="font-serif text-rose-300"
                style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: 'clamp(2rem, 6vw, 3rem)' }}
              >
                Out · Day {meta.eliminatedAtDay}
              </div>
              <div className="text-[#A0AEC0] text-sm">
                Bottom 10% — back to the bench. Try another format.
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="text-[#C8A84B]/60 text-[10px] uppercase tracking-[0.3em]">Final standing</div>
              <div className="flex items-baseline gap-3">
                <div
                  className="font-serif text-[#C8A84B]"
                  style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: 'clamp(2.5rem, 8vw, 3.6rem)', lineHeight: 1 }}
                >
                  #{position}
                </div>
                <div className="text-[#8899AA] text-base">/ {total}</div>
              </div>
              <div className="flex items-baseline gap-3 pt-2 border-t border-[#1C2333]">
                <div>
                  <div className="text-[10px] uppercase tracking-widest text-[#8899AA] mb-0.5">Final equity</div>
                  <div className="font-mono text-white text-2xl font-semibold">{fmtUSD(finalEquity, { decimals: 0 })}</div>
                </div>
                <div className="ml-auto text-right">
                  <div className="text-[10px] uppercase tracking-widest text-[#8899AA] mb-0.5">P&amp;L</div>
                  <div className={`font-mono text-2xl font-semibold ${pnlGood ? 'text-emerald-400' : 'text-red-400'}`}>
                    {pnlPositive ? '+' : ''}{fmtUSD(pnl, { decimals: 0 })}
                    <span className="text-sm ml-1 opacity-70">({pnlPositive ? '+' : ''}{pnlPct.toFixed(1)}%)</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          <button
            onClick={handleCopy}
            className="mt-6 w-full py-3 rounded-xl bg-[#C8A84B]/15 border border-[#C8A84B]/40 text-[#C8A84B] text-sm font-semibold hover:bg-[#C8A84B]/25 transition-colors"
          >
            {copied ? '✓ Copied!' : 'Copy result card'}
          </button>
        </motion.div>

        {/* Newly unlocked badges */}
        {unlocks.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.15 }}
            className="mb-8 bg-[#0D1220] border-2 border-[#C8A84B]/40 rounded-2xl p-5"
          >
            <div className="text-[10px] uppercase tracking-[0.4em] text-[#C8A84B] mb-3">
              {unlocks.length === 1 ? 'Badge unlocked' : `${unlocks.length} badges unlocked`}
            </div>
            <div className="space-y-3">
              {unlocks.map(b => (
                <div key={b.id} className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-[#C8A84B]/15 border border-[#C8A84B]/40 flex items-center justify-center text-xl text-[#C8A84B]">
                    {b.icon}
                  </div>
                  <div>
                    <div className="text-[#F7FAFC] font-semibold text-sm">{b.label}</div>
                    <div className="text-[#8899AA] text-xs">{b.description}</div>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {/* Leaderboard */}
        <div className="mb-3 text-[10px] uppercase tracking-[0.3em] text-[#C8A84B]/60">Final leaderboard</div>
        <div className="bg-[#0D1220] border border-[#2D3748] rounded-2xl overflow-hidden">
          {visible.map((m, i) => (
            <div
              key={`${m.position}-${m.name}`}
              className={`flex items-center gap-4 px-4 py-2.5 border-b border-[#1C2333] last:border-0
                ${m.isPlayer ? 'bg-[#C8A84B]/8 border-l-2 border-l-[#C8A84B]' : ''}
                ${m.isFiller ? 'opacity-90 border-t border-t-[#2D3748]' : ''}`}
            >
              <div className={`w-8 text-right font-mono text-sm ${m.isPlayer ? 'text-[#C8A84B] font-semibold' : 'text-[#8899AA]'}`}>
                {m.position}
              </div>
              <div className={`flex-1 truncate text-sm ${m.isPlayer ? 'text-white font-semibold' : 'text-[#A0AEC0]'}`}>
                {m.name} {m.isPlayer && <span className="text-[10px] uppercase tracking-widest text-[#C8A84B]/70 ml-1">You</span>}
              </div>
              <div className={`font-mono text-sm tabular-nums ${m.isPlayer ? 'text-white' : 'text-[#A0AEC0]'}`}>
                {fmtUSD(m.equity, { decimals: 0 })}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-6 text-center">
          <button
            onClick={onBackToList}
            className="text-[#C8A84B] hover:text-[#E8C56B] text-sm font-semibold transition-colors"
          >
            Back to competitions →
          </button>
        </div>
      </div>
    </div>
  )
}
