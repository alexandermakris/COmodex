/**
 * LeagueReveal.jsx — Friday-reveal digest screen.
 *
 * Trades made through the week are hidden from other members' views; on
 * Friday 5pm UK the digest unlocks and shows the biggest winner / loser /
 * gutsiest position + one headline per member.
 *
 * The "force reveal" toggle is the debug/demo path for testing without
 * waiting for Friday.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { loadLeague } from '../../engine/leagues.js'
import {
  computeWeekDigest,
  lastRevealTime,
  nextRevealTime,
} from '../../engine/leagueDigest.js'
import { getTheme } from '../../engine/leagueThemes.js'
import { loadProfile } from '../../state/playerProfile.js'

function fmtUSD(n) {
  if (typeof n !== 'number' || !Number.isFinite(n)) return '$0'
  const abs = Math.abs(Math.round(n))
  const sign = n < 0 ? '-' : ''
  return `${sign}$${abs.toLocaleString('en-US')}`
}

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

export default function LeagueReveal({ leagueId, onExit }) {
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

  const selfState = useMemo(() => {
    if (!league) return null
    try {
      const raw = localStorage.getItem(`commodex_competition_${league.seasonYear}`)
      if (raw) return JSON.parse(raw)
    } catch {}
    return null
  }, [league])

  const lastReveal = useMemo(() => lastRevealTime(now), [now])
  const nextReveal = useMemo(() => nextRevealTime(now), [now])
  const isRevealUnlocked = forceReveal || now >= lastReveal

  const digest = useMemo(() => {
    if (!league) return null
    return computeWeekDigest(league, { now, selfName, selfState })
  }, [league, now, selfName, selfState])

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
    if (!digest) return
    try {
      const blob = await renderDigestPng(digest, theme)
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `comodex-${league.name.replace(/\s+/g, '-').toLowerCase()}-reveal.png`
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
            title="Debug: bypass Friday gate"
          >
            {forceReveal ? 'Debug: forced' : 'Force reveal'}
          </button>
        </div>

        {!isRevealUnlocked ? (
          <RevealLocked nextReveal={nextReveal} theme={theme} league={league} />
        ) : (
          <RevealOpen
            digest={digest}
            theme={theme}
            league={league}
            cardRef={cardRef}
            lastReveal={lastReveal}
            onExport={handleExport}
            exportMsg={exportMsg}
            forceReveal={forceReveal}
          />
        )}
      </div>
    </div>
  )
}

function RevealLocked({ nextReveal, theme, league }) {
  const dateStr = nextReveal.toLocaleString('en-GB', {
    weekday: 'long', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
  })
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl bg-[#0D1220] border border-[#2D3748] p-8 text-center"
      style={{ boxShadow: `inset 4px 0 0 ${theme.accent}` }}
    >
      <div className="text-[10px] uppercase tracking-[0.4em] text-[#C8A84B]/50 mb-2">Weekly reveal</div>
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
        This week's trades are hidden from the league until reveal.
      </p>
      <p className="text-[#F7FAFC] text-base font-semibold mb-1">{dateStr}</p>
      <p className="text-[10px] text-[#8899AA] uppercase tracking-widest mb-6">Friday · 17:00 UK</p>
      <p className="text-[#8899AA] text-xs leading-relaxed max-w-md mx-auto">
        At the reveal, you'll see the week's biggest winner, biggest loser, and one headline per member.
      </p>
    </motion.div>
  )
}

function RevealOpen({ digest, theme, league, cardRef, lastReveal, onExport, exportMsg, forceReveal }) {
  if (!digest) return null
  const dateStr = formatDate(lastReveal)
  return (
    <div>
      <div className="text-center mb-5">
        <div className="text-[10px] uppercase tracking-[0.4em] text-[#C8A84B]/50 mb-1">
          Weekly reveal · {dateStr}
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
          <div className="mt-2 text-[10px] text-red-400/80 uppercase tracking-widest">Debug mode — Friday gate bypassed</div>
        )}
      </div>

      <div ref={cardRef} className="space-y-3">
        <HeroRow label="Biggest winner" member={digest.biggestWinner} accent="emerald" theme={theme} />
        {digest.biggestLoser && digest.biggestLoser.id !== digest.biggestWinner?.id && (
          <HeroRow label="Biggest loser" member={digest.biggestLoser} accent="red" theme={theme} />
        )}
        <GutsiestRow gutsy={digest.gutsiest} theme={theme} />

        <div className="rounded-2xl bg-[#0D1220] border border-[#2D3748] p-4 sm:p-5"
          style={{ boxShadow: `inset 4px 0 0 ${theme.accent}55` }}
        >
          <div className="text-[10px] uppercase tracking-[0.3em] text-[#C8A84B]/60 mb-3">Member headlines</div>
          <div className="space-y-2.5">
            {digest.members.map(m => (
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

function HeroRow({ label, member, accent, theme }) {
  if (!member) return null
  const pnlColor = accent === 'emerald' ? '#34d399' : accent === 'red' ? '#f87171' : '#C8A84B'
  return (
    <div className="rounded-2xl bg-[#0D1220] border border-[#2D3748] p-4 sm:p-5"
      style={{ boxShadow: `inset 4px 0 0 ${theme.accent}` }}
    >
      <div className="flex items-center justify-between mb-1">
        <div className="text-[10px] uppercase tracking-[0.3em] text-[#C8A84B]/60">{label}</div>
        <div className="text-xs font-mono" style={{ color: pnlColor }}>
          {fmtPnL(member.weekPnL)} · {fmtPct(member.weekPnLPct)}
        </div>
      </div>
      <div className="font-serif text-[#F7FAFC] text-lg" style={{ fontFamily: "'Playfair Display', Georgia, serif" }}>
        {member.name}
        {member.isMe && <span className="ml-2 text-[9px] text-[#C8A84B] uppercase tracking-widest">You</span>}
      </div>
      <div className="text-[#A0AEC0] text-xs mt-1">{member.headline}</div>
    </div>
  )
}

function GutsiestRow({ gutsy, theme }) {
  if (!gutsy) return null
  return (
    <div className="rounded-2xl bg-[#0D1220] border border-[#2D3748] p-4 sm:p-5"
      style={{ boxShadow: `inset 4px 0 0 ${theme.accent}aa` }}
    >
      <div className="flex items-center justify-between mb-1">
        <div className="text-[10px] uppercase tracking-[0.3em] text-[#C8A84B]/60">Gutsiest position</div>
        {gutsy.bookRatio != null && (
          <div className="text-xs font-mono text-[#C8A84B]">{(gutsy.bookRatio * 100).toFixed(0)}% of book</div>
        )}
        {gutsy.isProxy && Number.isFinite(gutsy.weekPnLPct) && (
          <div className={`text-xs font-mono ${gutsy.weekPnLPct >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
            {fmtPct(gutsy.weekPnLPct)} swing
          </div>
        )}
      </div>
      <div className="font-serif text-[#F7FAFC] text-lg" style={{ fontFamily: "'Playfair Display', Georgia, serif" }}>
        {gutsy.name}
      </div>
      <div className="text-[#A0AEC0] text-xs mt-1">
        {gutsy.isProxy
          ? 'Biggest equity swing of the week — read into that what you will.'
          : `Held a large position in ${gutsy.commodityId} — ${fmtUSD(gutsy.positionSize)} notional.`}
      </div>
    </div>
  )
}

// ─── Canvas image export ─────────────────────────────────────────────────────

async function renderDigestPng(digest, theme) {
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
  ctx.fillText('COMODEX · WEEKLY REVEAL', 60, 80)

  ctx.fillStyle = '#F7FAFC'
  ctx.font = 'bold 56px Georgia, serif'
  ctx.fillText(digest.league.name, 60, 150)

  ctx.fillStyle = theme.accent
  ctx.font = '22px Georgia, serif'
  ctx.fillText(`${theme.glyph}  ${digest.league.themeName}`, 60, 195)

  ctx.fillStyle = '#8899AA'
  ctx.font = '20px Georgia, serif'
  ctx.fillText(`Week ending ${formatDate(digest.revealTs)}`, 60, 230)

  let y = 320
  if (digest.biggestWinner) {
    y = drawHero(ctx, 60, y, W - 120, 'BIGGEST WINNER', digest.biggestWinner, '#34d399', theme.accent)
  }
  if (digest.biggestLoser && digest.biggestLoser.id !== digest.biggestWinner?.id) {
    y = drawHero(ctx, 60, y + 20, W - 120, 'BIGGEST LOSER', digest.biggestLoser, '#f87171', theme.accent)
  }
  if (digest.gutsiest) {
    y = drawGutsiest(ctx, 60, y + 20, W - 120, digest.gutsiest, theme.accent)
  }

  y += 30
  ctx.fillStyle = '#C8A84B'
  ctx.font = '18px Georgia, serif'
  ctx.fillText('MEMBER HEADLINES', 60, y)
  y += 30
  ctx.font = '20px Georgia, serif'
  for (const m of digest.members.slice(0, 8)) {
    if (y > H - 80) break
    const pnlColor = m.weekPnL > 0 ? '#34d399' : m.weekPnL < 0 ? '#f87171' : '#8899AA'
    ctx.fillStyle = pnlColor
    ctx.fillText(fmtPnL(m.weekPnL), 60, y)
    ctx.fillStyle = m.isMe ? '#C8A84B' : '#F7FAFC'
    ctx.font = 'bold 20px Georgia, serif'
    ctx.fillText(m.name, 220, y)
    ctx.font = '18px Georgia, serif'
    ctx.fillStyle = '#A0AEC0'
    const headline = clipText(m.headline, 60)
    ctx.fillText(headline, 220, y + 26)
    y += 64
  }

  ctx.fillStyle = '#8899AA'
  ctx.font = '16px Georgia, serif'
  ctx.fillText('comodex · exeter commodity trading society', 60, H - 40)

  return new Promise(resolve => canvas.toBlob(b => resolve(b), 'image/png'))
}

function drawHero(ctx, x, y, w, label, member, valueColor, accent) {
  const h = 130
  ctx.strokeStyle = '#2D3748'
  ctx.lineWidth = 2
  ctx.strokeRect(x, y, w, h)
  ctx.fillStyle = accent
  ctx.fillRect(x, y, 6, h)

  ctx.fillStyle = '#C8A84B'
  ctx.font = '18px Georgia, serif'
  ctx.fillText(label, x + 24, y + 32)

  ctx.fillStyle = '#F7FAFC'
  ctx.font = 'bold 32px Georgia, serif'
  ctx.fillText(member.name, x + 24, y + 70)

  ctx.fillStyle = valueColor
  ctx.font = '22px Georgia, serif'
  ctx.textAlign = 'right'
  ctx.fillText(`${fmtPnL(member.weekPnL)} · ${fmtPct(member.weekPnLPct)}`, x + w - 24, y + 32)
  ctx.textAlign = 'left'

  ctx.fillStyle = '#A0AEC0'
  ctx.font = '18px Georgia, serif'
  ctx.fillText(clipText(member.headline || '', 70), x + 24, y + 105)
  return y + h
}

function drawGutsiest(ctx, x, y, w, gutsy, accent) {
  const h = 110
  ctx.strokeStyle = '#2D3748'
  ctx.lineWidth = 2
  ctx.strokeRect(x, y, w, h)
  ctx.fillStyle = `${accent}aa`
  ctx.fillRect(x, y, 6, h)

  ctx.fillStyle = '#C8A84B'
  ctx.font = '18px Georgia, serif'
  ctx.fillText('GUTSIEST POSITION', x + 24, y + 30)

  ctx.fillStyle = '#F7FAFC'
  ctx.font = 'bold 30px Georgia, serif'
  ctx.fillText(gutsy.name, x + 24, y + 65)

  ctx.fillStyle = '#A0AEC0'
  ctx.font = '18px Georgia, serif'
  const detail = gutsy.isProxy
    ? `Biggest equity swing of the week (${fmtPct(gutsy.weekPnLPct)}).`
    : `${gutsy.commodityId} — ${fmtUSD(gutsy.positionSize)} notional, ${(gutsy.bookRatio * 100).toFixed(0)}% of book.`
  ctx.fillText(clipText(detail, 70), x + 24, y + 95)
  return y + h
}

function clipText(s, max) {
  if (!s) return ''
  if (s.length <= max) return s
  return s.slice(0, max - 1) + '…'
}
