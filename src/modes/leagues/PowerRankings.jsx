/**
 * PowerRankings.jsx — Sunday auto-commentary screen for a league.
 *
 * Renders the FT-style Power Rankings post produced by
 * src/engine/powerRankings.js. Locks until Sunday 19:00 UTC, then unlocks
 * and stays available for the week. Shares the same render-to-PNG
 * approach as LeagueReveal's Friday digest.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { loadLeague } from '../../engine/leagues.js'
import {
  generatePowerRankings,
  lastSundayPowerTime,
  nextSundayPowerTime,
} from '../../engine/powerRankings.js'
import { getTheme } from '../../engine/leagueThemes.js'
import { loadProfile } from '../../state/playerProfile.js'

function fmtPnL(n) {
  if (!Number.isFinite(n)) return '$0'
  const sign = n >= 0 ? '+' : '−'
  const abs = Math.abs(Math.round(n))
  return `${sign}$${abs.toLocaleString('en-US')}`
}

function fmtPct(n) {
  if (!Number.isFinite(n)) return '0.0%'
  const sign = n >= 0 ? '+' : ''
  return `${sign}${n.toFixed(1)}%`
}

function formatDate(d) {
  return new Date(d).toLocaleDateString('en-GB', {
    day: 'numeric', month: 'short', year: 'numeric',
  })
}

export default function PowerRankings({ leagueId, onExit }) {
  const [league, setLeague] = useState(() => loadLeague(leagueId))
  const [forceReveal, setForceReveal] = useState(false)
  const [now, setNow] = useState(() => new Date())
  const [exportMsg, setExportMsg] = useState('')
  const cardRef = useRef(null)

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30_000)
    return () => clearInterval(id)
  }, [])

  useEffect(() => {
    if (leagueId) setLeague(loadLeague(leagueId))
  }, [leagueId])

  const profile = useMemo(() => loadProfile(), [])
  const selfName = profile?.name || null

  const lastSunday = useMemo(() => lastSundayPowerTime(now), [now])
  const nextSunday = useMemo(() => nextSundayPowerTime(now), [now])
  const isUnlocked = forceReveal || now >= lastSunday

  const ranking = useMemo(() => {
    if (!league || !isUnlocked) return null
    return generatePowerRankings(league, {
      now,
      selfName,
      revealTs: forceReveal ? now.getTime() : lastSunday.getTime(),
    })
  }, [league, now, selfName, isUnlocked, forceReveal, lastSunday])

  if (!league) {
    return (
      <div className="min-h-screen bg-[#0A0E1A] flex items-center justify-center text-[#A0AEC0]">
        <div className="text-center">
          <div className="text-[#C8A84B]/40 text-sm mb-3">League not found.</div>
          <button onClick={onExit} className="text-[#C8A84B] text-sm hover:underline">← Back</button>
        </div>
      </div>
    )
  }

  const theme = getTheme(league.themeId || league.options?.themeId)

  const handleExport = async () => {
    if (!ranking) return
    try {
      const blob = await renderPowerRankingsPng(ranking, theme, league)
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `comodex-${league.name.replace(/\s+/g, '-').toLowerCase()}-power-rankings.png`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
      setExportMsg('Image downloaded')
    } catch (err) {
      setExportMsg('Export failed — try again')
    }
    setTimeout(() => setExportMsg(''), 2500)
  }

  return (
    <div className="min-h-screen bg-[#0A0E1A] text-[#F7FAFC]">
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
        <div className="flex items-center justify-between mb-6">
          <button
            onClick={onExit}
            className="text-[#8899AA] hover:text-[#C8A84B] text-sm transition-colors"
          >
            ← Back
          </button>
          <button
            onClick={() => setForceReveal(v => !v)}
            className="text-[10px] uppercase tracking-widest text-[#8899AA] hover:text-[#C8A84B] transition-colors px-3 py-1 rounded-md border border-[#2D3748] hover:border-[#C8A84B]/40"
            title="Debug: bypass Sunday gate"
          >
            {forceReveal ? 'Debug: forced' : 'Force unlock'}
          </button>
        </div>

        {!isUnlocked ? (
          <Locked nextSunday={nextSunday} theme={theme} league={league} />
        ) : ranking ? (
          <Open
            ranking={ranking}
            theme={theme}
            league={league}
            cardRef={cardRef}
            onExport={handleExport}
            exportMsg={exportMsg}
            forceReveal={forceReveal}
          />
        ) : (
          <div className="text-[#A0AEC0] text-sm text-center py-12">
            Not enough data yet — trade something this week and check back.
          </div>
        )}
      </div>
    </div>
  )
}

function Locked({ nextSunday, theme, league }) {
  const dateStr = nextSunday.toLocaleString('en-GB', {
    weekday: 'long', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
  })
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl bg-[#0D1220] border border-[#2D3748] p-8 text-center"
      style={{ boxShadow: `inset 4px 0 0 ${theme.accent}` }}
    >
      <div className="text-[10px] uppercase tracking-[0.4em] text-[#C8A84B]/50 mb-2">Power Rankings</div>
      <h1
        className="font-serif text-[#C8A84B] mb-3"
        style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: 'clamp(1.6rem, 5vw, 2.2rem)' }}
      >
        {league.name}
      </h1>
      <div
        className="font-serif mb-5 select-none mx-auto"
        style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: 'clamp(2.4rem, 7vw, 3.6rem)', color: theme.accent }}
      >
        {theme.glyph}
      </div>
      <p className="text-[#A0AEC0] text-sm mb-2">
        The desk files the league rankings every Sunday evening.
      </p>
      <p className="text-[#F7FAFC] text-base font-semibold mb-1">{dateStr}</p>
      <p className="text-[10px] text-[#8899AA] uppercase tracking-widest mb-6">Sunday · 19:00 UK</p>
      <p className="text-[#8899AA] text-xs leading-relaxed max-w-md mx-auto">
        Top three movers, biggest blow-up, trade of the week, role MVPs, and one line per member.
      </p>
    </motion.div>
  )
}

function Open({ ranking, theme, league, cardRef, onExport, exportMsg, forceReveal }) {
  return (
    <div>
      <div className="text-center mb-5">
        <div className="text-[10px] uppercase tracking-[0.4em] text-[#C8A84B]/50 mb-1">
          Power Rankings · {formatDate(ranking.revealTs)}
        </div>
        <h1
          className="font-serif text-[#C8A84B]"
          style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: 'clamp(1.8rem, 5.5vw, 2.6rem)' }}
        >
          {league.name}
        </h1>
        <div className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-widest px-2.5 py-1 rounded-full border mt-2"
          style={{ borderColor: `${theme.accent}66`, color: theme.accent }}
        >
          <span>{theme.glyph}</span>
          <span>{theme.name}</span>
        </div>
        {forceReveal && (
          <div className="mt-2 text-[10px] text-red-400/80 uppercase tracking-widest">Debug mode — Sunday gate bypassed</div>
        )}
      </div>

      <div ref={cardRef} className="space-y-3">
        <div className="rounded-2xl bg-[#0D1220] border border-[#2D3748] p-4 sm:p-5"
          style={{ boxShadow: `inset 4px 0 0 ${theme.accent}` }}
        >
          <div className="text-[10px] uppercase tracking-[0.3em] text-[#C8A84B]/60 mb-3">The lead</div>
          <p className="text-[#F7FAFC] text-sm leading-relaxed whitespace-pre-line">{ranking.body}</p>
        </div>

        {ranking.top3.length > 0 && (
          <div className="rounded-2xl bg-[#0D1220] border border-[#2D3748] p-4 sm:p-5"
            style={{ boxShadow: `inset 4px 0 0 ${theme.accent}aa` }}
          >
            <div className="text-[10px] uppercase tracking-[0.3em] text-[#C8A84B]/60 mb-3">Top movers</div>
            <div className="space-y-2.5">
              {ranking.top3.map((m, i) => (
                <div key={m.id} className="flex items-center justify-between">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-mono text-[#C8A84B] w-5 text-right">{i + 1}</span>
                    <span className="font-serif text-[#F7FAFC] text-base truncate"
                      style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
                    >{m.name}</span>
                  </div>
                  <div className={`font-mono text-sm ${m.weekPnLPct >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                    {fmtPct(m.weekPnLPct)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {ranking.blowUp && ranking.blowUp.weekPnLPct < -0.3 && (
          <div className="rounded-2xl bg-[#0D1220] border border-red-500/30 p-4 sm:p-5"
            style={{ boxShadow: `inset 4px 0 0 #f87171` }}
          >
            <div className="text-[10px] uppercase tracking-[0.3em] text-red-400/70 mb-1">Biggest blow-up</div>
            <div className="flex items-center justify-between">
              <span className="font-serif text-[#F7FAFC] text-lg"
                style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
              >{ranking.blowUp.name}</span>
              <span className="font-mono text-red-400 text-sm">{fmtPct(ranking.blowUp.weekPnLPct)}</span>
            </div>
          </div>
        )}

        {ranking.tradeOfWeek && (
          <div className="rounded-2xl bg-[#0D1220] border border-[#2D3748] p-4 sm:p-5"
            style={{ boxShadow: `inset 4px 0 0 ${theme.accent}88` }}
          >
            <div className="text-[10px] uppercase tracking-[0.3em] text-[#C8A84B]/60 mb-1">Trade of the week</div>
            {ranking.tradeOfWeek.attributed ? (
              <div className="text-[#F7FAFC] text-sm">
                <span className="font-serif" style={{ fontFamily: "'Playfair Display', Georgia, serif" }}>
                  {ranking.tradeOfWeek.player}
                </span>
                {' · '}
                <span className="text-[#A0AEC0]">
                  {ranking.tradeOfWeek.direction} {ranking.tradeOfWeek.commodityId}
                </span>
                {' · '}
                <span className={`font-mono ${ranking.tradeOfWeek.pnl >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                  {fmtPnL(ranking.tradeOfWeek.pnl)}
                </span>
              </div>
            ) : (
              <div className="text-[#A0AEC0] text-xs italic">
                {ranking.tradeOfWeek.player}'s book moved hardest — only they know what hit.
              </div>
            )}
          </div>
        )}

        {ranking.role && (
          <div className="rounded-2xl bg-[#0D1220] border border-[#2D3748] p-4 sm:p-5"
            style={{ boxShadow: `inset 4px 0 0 ${theme.accent}aa` }}
          >
            <div className="text-[10px] uppercase tracking-[0.3em] text-[#C8A84B]/60 mb-1">Your role this week</div>
            <div className="font-serif text-[#F7FAFC] text-lg"
              style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
            >{ranking.role.name}</div>
            <div className="text-[#A0AEC0] text-xs mt-1">
              {ranking.role.stats.tradeCount} trade{ranking.role.stats.tradeCount === 1 ? '' : 's'} ·
              {' '}{(ranking.role.stats.winRate * 100).toFixed(0)}% win rate
            </div>
          </div>
        )}

        <div className="rounded-2xl bg-[#0D1220] border border-[#2D3748] p-4 sm:p-5"
          style={{ boxShadow: `inset 4px 0 0 ${theme.accent}55` }}
        >
          <div className="text-[10px] uppercase tracking-[0.3em] text-[#C8A84B]/60 mb-3">Member headlines</div>
          <div className="space-y-2.5">
            {ranking.members.map(m => (
              <div key={m.id} className="flex items-start gap-3">
                <div className={`text-xs font-mono pt-0.5 ${m.weekPnL > 0 ? 'text-emerald-400' : m.weekPnL < 0 ? 'text-red-400' : 'text-[#8899AA]'}`}>
                  {fmtPnL(m.weekPnL)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className={`text-sm ${m.isMe ? 'text-[#C8A84B] font-semibold' : 'text-[#F7FAFC]'}`}>
                    {m.name}
                    {m.isMe && <span className="ml-2 text-[9px] text-[#C8A84B]/70 uppercase tracking-widest">You</span>}
                  </div>
                  <div className="text-[#A0AEC0] text-xs leading-relaxed">{m.headline}</div>
                </div>
                <div className={`text-[11px] font-mono pt-0.5 ${m.weekPnLPct >= 0 ? 'text-emerald-400/70' : 'text-red-400/70'}`}>
                  {fmtPct(m.weekPnLPct)}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2">
        <button
          onClick={onExport}
          className="px-4 py-2.5 rounded-xl bg-[#C8A84B] hover:bg-[#E8C56B] text-[#0A0E1A] text-xs font-bold uppercase tracking-widest active:scale-95 transition-all"
        >
          Share as image
        </button>
        {exportMsg && (
          <span className="text-[11px] text-[#8899AA]">{exportMsg}</span>
        )}
      </div>
    </div>
  )
}

// ─── Canvas image export — mirrors LeagueReveal's renderDigestPng ───────────

function clipText(s, max) {
  if (!s) return ''
  if (s.length <= max) return s
  return s.slice(0, max - 1) + '…'
}

function wrapLines(ctx, text, maxWidth) {
  const words = text.split(' ')
  const lines = []
  let current = ''
  for (const w of words) {
    const test = current ? current + ' ' + w : w
    if (ctx.measureText(test).width > maxWidth) {
      if (current) lines.push(current)
      current = w
    } else {
      current = test
    }
  }
  if (current) lines.push(current)
  return lines
}

async function renderPowerRankingsPng(ranking, theme, league) {
  const W = 1080
  const H = 1350
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')

  ctx.fillStyle = '#0A0E1A'
  ctx.fillRect(0, 0, W, H)
  ctx.fillStyle = theme.accent
  ctx.fillRect(0, 0, 12, H)

  ctx.fillStyle = '#C8A84B'
  ctx.font = '24px Georgia, serif'
  ctx.fillText('COMODEX · POWER RANKINGS', 60, 80)

  ctx.fillStyle = '#F7FAFC'
  ctx.font = 'bold 52px Georgia, serif'
  ctx.fillText(clipText(league.name, 30), 60, 150)

  ctx.fillStyle = theme.accent
  ctx.font = '22px Georgia, serif'
  ctx.fillText(`${theme.glyph}  ${theme.name}`, 60, 195)

  ctx.fillStyle = '#8899AA'
  ctx.font = '20px Georgia, serif'
  const date = new Date(ranking.revealTs).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
  ctx.fillText(`Week ending ${date}`, 60, 230)

  let y = 290
  ctx.fillStyle = '#C8A84B'
  ctx.font = '18px Georgia, serif'
  ctx.fillText('THE LEAD', 60, y)
  y += 28
  ctx.fillStyle = '#F7FAFC'
  ctx.font = '22px Georgia, serif'
  const bodyLines = wrapLines(ctx, ranking.body, W - 120)
  for (const line of bodyLines.slice(0, 8)) {
    ctx.fillText(line, 60, y)
    y += 32
  }

  y += 20
  ctx.fillStyle = '#C8A84B'
  ctx.font = '18px Georgia, serif'
  ctx.fillText('TOP MOVERS', 60, y)
  y += 32
  ctx.font = 'bold 24px Georgia, serif'
  for (let i = 0; i < ranking.top3.length; i++) {
    if (y > H - 80) break
    const m = ranking.top3[i]
    const pctColor = m.weekPnLPct >= 0 ? '#34d399' : '#f87171'
    ctx.fillStyle = '#C8A84B'
    ctx.fillText(`${i + 1}.`, 60, y)
    ctx.fillStyle = '#F7FAFC'
    ctx.fillText(clipText(m.name, 26), 110, y)
    ctx.fillStyle = pctColor
    ctx.textAlign = 'right'
    ctx.fillText(fmtPct(m.weekPnLPct), W - 60, y)
    ctx.textAlign = 'left'
    y += 38
  }

  if (ranking.blowUp && ranking.blowUp.weekPnLPct < -0.3) {
    y += 20
    ctx.fillStyle = '#f87171'
    ctx.font = '18px Georgia, serif'
    ctx.fillText('BIGGEST BLOW-UP', 60, y)
    y += 30
    ctx.fillStyle = '#F7FAFC'
    ctx.font = 'bold 26px Georgia, serif'
    ctx.fillText(clipText(ranking.blowUp.name, 26), 60, y)
    ctx.fillStyle = '#f87171'
    ctx.textAlign = 'right'
    ctx.fillText(fmtPct(ranking.blowUp.weekPnLPct), W - 60, y)
    ctx.textAlign = 'left'
    y += 30
  }

  if (ranking.tradeOfWeek && ranking.tradeOfWeek.attributed) {
    y += 30
    ctx.fillStyle = '#C8A84B'
    ctx.font = '18px Georgia, serif'
    ctx.fillText('TRADE OF THE WEEK', 60, y)
    y += 30
    ctx.fillStyle = '#F7FAFC'
    ctx.font = '22px Georgia, serif'
    const trade = `${ranking.tradeOfWeek.player} · ${ranking.tradeOfWeek.direction} ${ranking.tradeOfWeek.commodityId}`
    ctx.fillText(clipText(trade, 40), 60, y)
    ctx.fillStyle = ranking.tradeOfWeek.pnl >= 0 ? '#34d399' : '#f87171'
    ctx.textAlign = 'right'
    ctx.fillText(fmtPnL(ranking.tradeOfWeek.pnl), W - 60, y)
    ctx.textAlign = 'left'
  }

  ctx.fillStyle = '#8899AA'
  ctx.font = '16px Georgia, serif'
  ctx.fillText('comodex · exeter commodity trading society', 60, H - 40)

  return new Promise(resolve => canvas.toBlob(b => resolve(b), 'image/png'))
}
