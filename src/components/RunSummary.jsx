import React, { useEffect, useMemo, useState, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ARCHETYPES, getArchetype } from '../data/archetypes.js'
import { RUN_MODIFIERS, getModifier } from '../data/runModifiers.js'
import {
  loadMeta,
  recordRunResult,
  getCurrentTierInfo,
  awardPointsForRun
} from '../engine/metaProgression.js'

// Cinematic end-of-run summary screen.
// Props:
//   state — full game state (we read state.runState + run stats)
//   onNewRun() — return to RunSetup
//   onMenu()   — return to MainMenu
export default function RunSummary({ state, onNewRun, onMenu }) {
  const runState = state?.runState || {}
  const archetype = getArchetype(runState.archetypeId)
  const reason = runState.runEndReason || 'quit'
  const reasonLabel = reasonText(reason)

  // ---- Compute run stats ----
  const stats = useMemo(() => computeRunStats(state), [state])

  const runResult = useMemo(() => ({
    archetypeId: runState.archetypeId || 'instinct',
    modifierIds: runState.modifierIds || [],
    cityId: runState.cityId || 'LONDON',
    finalRank: state?.rank || 'intern',
    days: stats.daysSurvived,
    equity: stats.finalEquity,
    startEquity: state?.startingEquity || state?.initialCash || 50_000,
    reason
  }), [state, stats, runState, reason])

  const pointsEarned = useMemo(() => awardPointsForRun(runResult), [runResult])

  // Record the run once on mount
  const recordedRef = useRef(false)
  const [meta, setMeta] = useState(() => loadMeta())
  useEffect(() => {
    if (recordedRef.current) return
    recordedRef.current = true
    const { meta: updated } = recordRunResult(runResult)
    setMeta(updated)
  }, []) // eslint-disable-line

  const tierInfo = useMemo(() => getCurrentTierInfo(meta), [meta])

  // ---- Animated counter for points ----
  const [displayPoints, setDisplayPoints] = useState(0)
  useEffect(() => {
    const dur = 1200
    const start = performance.now()
    let raf
    const tick = (now) => {
      const t = Math.min(1, (now - start) / dur)
      setDisplayPoints(Math.round(pointsEarned * easeOut(t)))
      if (t < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [pointsEarned])

  const cardRef = useRef(null)
  const [shareStatus, setShareStatus] = useState('')

  async function handleShare() {
    try {
      const text = buildShareText({ archetype, runState, stats, reason, pointsEarned, totalPoints: meta.totalCareerPoints })
      // Try canvas-based PNG first
      const blob = await renderShareCanvas({ archetype, runState, stats, reason, pointsEarned, finalRank: state?.rank })
      if (blob && navigator.clipboard && window.ClipboardItem) {
        try {
          await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
          setShareStatus('Card copied to clipboard.')
          setTimeout(() => setShareStatus(''), 2500)
          return
        } catch {}
        // Fallback: trigger download
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `commodex-run-${Date.now()}.png`
        a.click()
        URL.revokeObjectURL(url)
        setShareStatus('Card downloaded.')
        setTimeout(() => setShareStatus(''), 2500)
        return
      }
      // Final fallback: copy text
      await navigator.clipboard.writeText(text)
      setShareStatus('Run summary copied as text.')
      setTimeout(() => setShareStatus(''), 2500)
    } catch (e) {
      console.warn('share failed', e)
      setShareStatus('Share failed.')
      setTimeout(() => setShareStatus(''), 2500)
    }
  }

  return (
    <div
      className="fixed inset-0 z-[100] overflow-y-auto"
      style={{
        background: 'radial-gradient(ellipse at center, #0D1220 0%, #0A0E1A 70%, #05070D 100%)',
        color: '#E5E7EB'
      }}
    >
      {/* Particle layer */}
      <ParticleField />

      <div className="relative max-w-4xl mx-auto px-4 py-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="text-center mb-8"
        >
          <div className="text-xs uppercase tracking-[0.4em] opacity-60 mb-3">Career Run</div>
          <h1
            className="text-6xl sm:text-7xl mb-2"
            style={{ fontFamily: "'Playfair Display', Georgia, serif", color: '#F4ECD8', textShadow: '0 0 40px #C8A84B22' }}
          >
            Run Ended
          </h1>
          <div
            className="text-xl mt-2"
            style={{ color: reasonColor(reason), fontFamily: "'Playfair Display', Georgia, serif", fontStyle: 'italic' }}
          >
            {reasonLabel}
          </div>
        </motion.div>

        {/* Big stats */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4, duration: 0.6 }}
          className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6"
        >
          <BigStat label="Archetype" value={`${archetype.emoji} ${archetype.name.replace('The ', '')}`} />
          <BigStat label="Final Rank" value={(state?.rank || 'intern').toUpperCase()} accent />
          <BigStat label="Days" value={stats.daysSurvived.toLocaleString()} />
          <BigStat label="Final Equity" value={`$${Math.round(stats.finalEquity).toLocaleString()}`} accent />
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6 }}
          className="text-center mb-8"
        >
          <span className="text-xs uppercase tracking-widest opacity-60 mr-3">P&amp;L</span>
          <span
            className="text-2xl"
            style={{
              color: stats.pnlPct >= 0 ? '#10B981' : '#EF4444',
              fontFamily: "'Playfair Display', Georgia, serif"
            }}
          >
            {stats.pnlPct >= 0 ? '+' : ''}{stats.pnlPct.toFixed(1)}%
          </span>
        </motion.div>

        {/* Highlights */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8 }}
          className="p-5 rounded-lg border mb-6"
          style={{ background: '#0D1220', borderColor: '#2D3748' }}
        >
          <div className="text-[11px] uppercase tracking-widest mb-3" style={{ color: '#C8A84B' }}>
            Career Highlights
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <Highlight label="Total Trades" value={stats.totalTrades} />
            <Highlight label="Best Trade" value={`$${Math.round(stats.bestTrade).toLocaleString()}`} pos />
            <Highlight label="Worst Trade" value={`$${Math.round(stats.worstTrade).toLocaleString()}`} neg />
            <Highlight label="Biggest Day" value={`$${Math.round(stats.biggestDay).toLocaleString()}`} pos />
            <Highlight label="Biggest Loss" value={`$${Math.round(stats.biggestLoss).toLocaleString()}`} neg />
            <Highlight label="Win Rate" value={`${stats.winRate.toFixed(0)}%`} />
          </div>
        </motion.div>

        {/* Modifiers */}
        {(runState.modifierIds || []).length > 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.0 }}
            className="p-5 rounded-lg border mb-6"
            style={{ background: '#0D1220', borderColor: '#2D3748' }}
          >
            <div className="text-[11px] uppercase tracking-widest mb-3" style={{ color: '#C8A84B' }}>
              Modifiers
            </div>
            <div className="flex flex-wrap gap-2">
              {(runState.modifierIds || []).map(id => {
                const m = getModifier(id)
                if (!m) return null
                return (
                  <div
                    key={id}
                    className="px-3 py-1.5 rounded text-xs flex items-center gap-2"
                    style={{ background: '#161B22', border: '1px solid #C8A84B33' }}
                  >
                    <span>{m.emoji}</span>
                    <span>{m.name}</span>
                    <span style={{ color: '#C8A84B' }}>+{Math.round((m.scoreMultiplier - 1) * 100)}%</span>
                  </div>
                )
              })}
            </div>
          </motion.div>
        )}

        {/* Points awarded */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 1.1 }}
          className="p-6 rounded-lg border text-center mb-6"
          style={{
            background: 'linear-gradient(180deg, #161B22 0%, #0D1220 100%)',
            borderColor: '#C8A84B66'
          }}
        >
          <div className="text-xs uppercase tracking-[0.3em] opacity-60 mb-2">Career Points Earned</div>
          <div
            className="text-6xl sm:text-7xl"
            style={{ color: '#C8A84B', fontFamily: "'Playfair Display', Georgia, serif", textShadow: '0 0 20px #C8A84B44' }}
          >
            +{displayPoints.toLocaleString()}
          </div>
          <div className="text-xs opacity-60 mt-3">
            Total: {meta.totalCareerPoints.toLocaleString()} pts
            {tierInfo.nextThreshold != null && (
              <> • Next unlock at {tierInfo.nextThreshold.toLocaleString()} ({tierInfo.nextThreshold - meta.totalCareerPoints} to go)</>
            )}
          </div>
        </motion.div>

        {/* Action buttons */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.3 }}
          className="flex flex-wrap gap-3 justify-center"
        >
          <button
            onClick={handleShare}
            className="px-6 py-3 rounded-md text-sm font-semibold border"
            style={{ background: '#161B22', borderColor: '#2D3748', color: '#E5E7EB' }}
          >
            Share Run
          </button>
          <button
            onClick={onNewRun}
            className="px-8 py-3 rounded-md text-sm font-semibold"
            style={{
              background: '#C8A84B',
              color: '#0A0E1A',
              fontFamily: "'Playfair Display', Georgia, serif",
              boxShadow: '0 0 24px #C8A84B33'
            }}
          >
            New Run
          </button>
          <button
            onClick={onMenu}
            className="px-6 py-3 rounded-md text-sm font-semibold border"
            style={{ background: '#0D1220', borderColor: '#2D3748', color: '#E5E7EB' }}
          >
            Main Menu
          </button>
        </motion.div>
        {shareStatus && (
          <div className="text-center text-xs opacity-70 mt-3">{shareStatus}</div>
        )}

        {/* Hidden share card scaffold (kept for future html2canvas swap-in) */}
        <div ref={cardRef} style={{ position: 'fixed', left: -9999, top: -9999 }} aria-hidden />
      </div>
    </div>
  )
}

// ---------- helpers ----------

function easeOut(t) { return 1 - Math.pow(1 - t, 3) }

function reasonText(r) {
  switch (r) {
    case 'bankrupt': return 'Bankrupt — the desk goes quiet.'
    case 'fired':    return 'Fired — security walks you out.'
    case 'retired':  return 'Retired — you walked away on your terms.'
    case 'quit':     return 'Quit — career closed.'
    default:         return 'Career closed.'
  }
}

function reasonColor(r) {
  switch (r) {
    case 'retired':  return '#C8A84B'
    case 'bankrupt': return '#EF4444'
    case 'fired':    return '#F59E0B'
    default:         return '#9CA3AF'
  }
}

function computeRunStats(state) {
  const finalEquity = (state?.cash || 0)
  const startEquity = state?.startingEquity || state?.initialCash || 50_000
  const pnl = finalEquity - startEquity
  const pnlPct = (pnl / startEquity) * 100

  const closed = state?.closedTrades || []
  const totalTrades = closed.length
  const wins = closed.filter(t => (t.pnl || 0) > 0).length
  const winRate = totalTrades > 0 ? (wins / totalTrades) * 100 : 0
  const bestTrade = closed.reduce((m, t) => Math.max(m, t.pnl || 0), 0)
  const worstTrade = closed.reduce((m, t) => Math.min(m, t.pnl || 0), 0)

  const dailyPnL = state?.dailyPnLHistory || []
  const biggestDay = dailyPnL.reduce((m, d) => Math.max(m, d.pnl || 0), 0)
  const biggestLoss = dailyPnL.reduce((m, d) => Math.min(m, d.pnl || 0), 0)

  const runStarted = state?.runState?.runStarted
  const runEnded = state?.runState?.runEnded || Date.now()
  // Prefer in-game daysPlayed; fall back to dayIndex delta.
  const daysSurvived = state?.daysPlayed && state.daysPlayed > 0
    ? state.daysPlayed
    : Math.max(0, (state?.dayIndex || 365) - 365)

  return { finalEquity, pnl, pnlPct, totalTrades, wins, winRate, bestTrade, worstTrade, biggestDay, biggestLoss, daysSurvived, runStarted, runEnded }
}

function buildShareText({ archetype, runState, stats, reason, pointsEarned, totalPoints }) {
  const mods = (runState.modifierIds || []).map(id => getModifier(id)?.name).filter(Boolean).join(', ') || 'None'
  return [
    `COMODEX — Career Run`,
    ``,
    `${archetype.emoji} ${archetype.name}`,
    `City: ${runState.cityId}`,
    `Modifiers: ${mods}`,
    ``,
    `Result: ${reason.toUpperCase()}`,
    `Days: ${stats.daysSurvived}`,
    `Final Equity: $${Math.round(stats.finalEquity).toLocaleString()}`,
    `P&L: ${stats.pnlPct >= 0 ? '+' : ''}${stats.pnlPct.toFixed(1)}%`,
    `Trades: ${stats.totalTrades} (${stats.winRate.toFixed(0)}% win)`,
    ``,
    `Career Points: +${pointsEarned} (Total ${totalPoints.toLocaleString()})`,
  ].join('\n')
}

// Canvas-based PNG card (no html2canvas dependency).
async function renderShareCanvas({ archetype, runState, stats, reason, pointsEarned, finalRank }) {
  try {
    const W = 1080, H = 1350
    const canvas = document.createElement('canvas')
    canvas.width = W; canvas.height = H
    const ctx = canvas.getContext('2d')
    if (!ctx) return null

    // Background
    const grad = ctx.createRadialGradient(W/2, H/2, 100, W/2, H/2, W)
    grad.addColorStop(0, '#0D1220')
    grad.addColorStop(1, '#05070D')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, W, H)

    // Gold border
    ctx.strokeStyle = '#C8A84B'
    ctx.lineWidth = 4
    ctx.strokeRect(40, 40, W - 80, H - 80)

    // Title
    ctx.fillStyle = '#C8A84B'
    ctx.font = '600 28px Georgia, serif'
    ctx.textAlign = 'center'
    ctx.fillText('COMODEX  ·  CAREER RUN', W/2, 110)

    ctx.fillStyle = '#F4ECD8'
    ctx.font = '700 96px Georgia, serif'
    ctx.fillText('RUN ENDED', W/2, 220)

    ctx.fillStyle = '#9CA3AF'
    ctx.font = 'italic 32px Georgia, serif'
    ctx.fillText(reason.toUpperCase(), W/2, 270)

    // Archetype
    ctx.font = '120px sans-serif'
    ctx.fillText(archetype.emoji, W/2, 410)
    ctx.fillStyle = '#F4ECD8'
    ctx.font = '600 44px Georgia, serif'
    ctx.fillText(archetype.name, W/2, 470)

    // Stats grid
    const statsRow = [
      ['Final Rank', (finalRank || 'intern').toUpperCase()],
      ['Days', String(stats.daysSurvived)],
      ['Equity', '$' + Math.round(stats.finalEquity).toLocaleString()],
      ['P&L', (stats.pnlPct >= 0 ? '+' : '') + stats.pnlPct.toFixed(1) + '%']
    ]
    const sy = 600
    const cellW = (W - 160) / 4
    statsRow.forEach(([label, value], i) => {
      const x = 80 + i * cellW + cellW / 2
      ctx.fillStyle = '#9CA3AF'
      ctx.font = '20px sans-serif'
      ctx.fillText(label.toUpperCase(), x, sy)
      ctx.fillStyle = '#F4ECD8'
      ctx.font = '600 36px Georgia, serif'
      ctx.fillText(value, x, sy + 50)
    })

    // Modifiers
    const mods = (runState.modifierIds || []).map(id => getModifier(id)?.name).filter(Boolean)
    ctx.fillStyle = '#9CA3AF'
    ctx.font = '20px sans-serif'
    ctx.fillText('MODIFIERS', W/2, 780)
    ctx.fillStyle = '#F4ECD8'
    ctx.font = '28px Georgia, serif'
    ctx.fillText(mods.length ? mods.join('  ·  ') : 'None', W/2, 820)

    // Points
    ctx.fillStyle = '#9CA3AF'
    ctx.font = '24px sans-serif'
    ctx.fillText('CAREER POINTS EARNED', W/2, 1000)
    ctx.fillStyle = '#C8A84B'
    ctx.font = '700 140px Georgia, serif'
    ctx.fillText('+' + pointsEarned.toLocaleString(), W/2, 1130)

    // Footer
    ctx.fillStyle = '#6B7280'
    ctx.font = '20px sans-serif'
    ctx.fillText('Trade. Survive. Compound.', W/2, 1260)

    const blob = await new Promise(res => canvas.toBlob(res, 'image/png'))
    return blob
  } catch (e) {
    console.warn('canvas render failed', e)
    return null
  }
}

// ---------- subcomponents ----------

function BigStat({ label, value, accent }) {
  return (
    <div
      className="p-3 rounded-lg border text-center"
      style={{ background: '#0D1220', borderColor: '#2D3748' }}
    >
      <div className="text-[10px] uppercase tracking-widest opacity-60">{label}</div>
      <div
        className="text-base sm:text-lg mt-1 truncate"
        style={{ color: accent ? '#C8A84B' : '#F4ECD8', fontFamily: "'Playfair Display', Georgia, serif" }}
      >
        {value}
      </div>
    </div>
  )
}

function Highlight({ label, value, pos, neg }) {
  return (
    <div className="p-2">
      <div className="text-[10px] uppercase tracking-widest opacity-60">{label}</div>
      <div
        className="text-lg mt-0.5"
        style={{
          color: pos ? '#10B981' : neg ? '#EF4444' : '#F4ECD8',
          fontFamily: "'Playfair Display', Georgia, serif"
        }}
      >
        {value}
      </div>
    </div>
  )
}

function ParticleField() {
  // Simple CSS-based ambient drift (no extra deps).
  const particles = useMemo(() => Array.from({ length: 24 }, (_, i) => ({
    id: i,
    x: Math.random() * 100,
    y: Math.random() * 100,
    delay: Math.random() * 6,
    size: 1 + Math.random() * 2.5
  })), [])
  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden">
      {particles.map(p => (
        <motion.div
          key={p.id}
          initial={{ opacity: 0, y: 0 }}
          animate={{ opacity: [0, 0.6, 0], y: [0, -40, -80] }}
          transition={{ duration: 6 + p.delay, repeat: Infinity, delay: p.delay, ease: 'easeOut' }}
          style={{
            position: 'absolute',
            left: `${p.x}%`,
            top: `${p.y}%`,
            width: p.size,
            height: p.size,
            borderRadius: '50%',
            background: '#C8A84B',
            boxShadow: '0 0 6px #C8A84B'
          }}
        />
      ))}
    </div>
  )
}
