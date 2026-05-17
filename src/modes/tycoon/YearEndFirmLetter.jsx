// YearEndFirmLetter — in-character firm letter from the founder to LPs and
// staff, fired when AUM crosses a major tier. Tone: Berkshire annuals —
// clipped, slightly literary, dry humour. Covers: AUM growth, the best
// hire's contribution, worst trade and what was learned, one LP named,
// one forward-looking note.
//
// Exportable as a shareable image card.

import React, { useMemo } from 'react'
import { motion } from 'framer-motion'
import { fmtCash } from '../../engine/firmEngine.js'
import { lpById } from './lps.js'
import { difficultyTier } from './difficulty.js'

export const YEAR_END_TIERS = [
  { aum: 10_000_000,    label: 'Year I',   subtitle: 'The first ten' },
  { aum: 50_000_000,    label: 'Year II',  subtitle: 'On the boutique map' },
  { aum: 200_000_000,   label: 'Year III', subtitle: 'A firm with a footprint' },
  { aum: 500_000_000,   label: 'Year IV',  subtitle: 'Half a billion in trust' },
  { aum: 1_000_000_000, label: 'Year V',   subtitle: 'A billion in name' },
]

export function tierForAum(aum) {
  for (let i = YEAR_END_TIERS.length - 1; i >= 0; i--) {
    if (aum >= YEAR_END_TIERS[i].aum) return YEAR_END_TIERS[i]
  }
  return null
}

export default function YearEndFirmLetter({ pending, state, onDismiss }) {
  if (!pending) return null
  const tier = YEAR_END_TIERS.find(t => t.aum === pending.aum) || tierForAum(state.aum)
  if (!tier) {
    onDismiss?.()
    return null
  }
  const founderName = state.founderProfile?.name || 'The Founder'
  const firmName = state.firmName
  const today = useMemo(() => new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }), [])

  const letter = useMemo(() => buildYearEndLetter({ state, tier }), [state, tier])

  const handleExport = async () => {
    const blob = await renderYearEndCanvas({ state, tier, founderName, firmName, today, letter })
    if (!blob) return
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${firmName.replace(/[^\w]+/g, '_')}_${tier.label.replace(/\s+/g, '_')}.png`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[55] bg-black/80 backdrop-blur-sm flex items-start justify-center px-4 py-8 overflow-y-auto"
    >
      <motion.div
        initial={{ scale: 0.95, y: 30, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 160, damping: 24 }}
        className="w-full max-w-xl rounded-lg overflow-hidden relative"
        style={{
          background: 'linear-gradient(135deg, #F7F3E8 0%, #ECE5D2 100%)',
          color: '#2A2418',
          boxShadow: '0 40px 100px rgba(0,0,0,0.65)',
          borderLeft: '4px solid #C8A84B',
        }}
      >
        <div
          aria-hidden
          className="absolute inset-0 flex items-center justify-center pointer-events-none select-none overflow-hidden"
          style={{ fontFamily: "'Playfair Display', Georgia, serif", color: 'rgba(42,36,24,0.04)', fontSize: '8rem', transform: 'rotate(-12deg)', whiteSpace: 'nowrap' }}
        >
          {firmName}
        </div>
        <div className="relative px-7 py-6">
          <div className="flex items-baseline justify-between border-b border-[#2A2418]/20 pb-3 mb-4">
            <div>
              <div className="text-base" style={{ fontFamily: "'Playfair Display', Georgia, serif" }}>
                {firmName}
              </div>
              <div className="text-[10px] uppercase tracking-widest mt-0.5 opacity-60">
                Annual letter · {tier.label} · {tier.subtitle}
              </div>
            </div>
            <div className="text-[10px] uppercase tracking-widest opacity-60">
              {today}
            </div>
          </div>

          <div className="text-sm mb-3" style={{ fontFamily: "'Playfair Display', Georgia, serif" }}>
            Dear partners and staff,
          </div>

          <div className="space-y-3 text-[13px] leading-relaxed">
            {letter.paragraphs.map((p, i) => <p key={i}>{p}</p>)}
          </div>

          <div className="mt-6 pt-4 border-t border-[#2A2418]/15 text-[12px] italic opacity-80 whitespace-pre-line">
            {`Yours,\n${founderName}\nFounder & CIO, ${firmName}`}
          </div>

          <div className="mt-5 flex gap-2 justify-end">
            <button
              onClick={handleExport}
              className="text-[11px] uppercase tracking-widest px-3 py-1.5 rounded-md border border-[#2A2418]/30 hover:bg-[#2A2418]/5"
            >
              ↓ Export
            </button>
            <button
              onClick={onDismiss}
              className="text-[11px] uppercase tracking-widest px-4 py-1.5 rounded-md bg-[#C8A84B] text-[#0A0E1A] font-semibold hover:bg-[#d4b860]"
            >
              File it →
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  )
}

// Pick a notable LP (largest active, else most recently named in moves).
function pickNamedLp(state) {
  const slots = (state.lps || [])
  if (slots.length === 0) return null
  return slots.slice().sort((a, b) => b.allocation - a.allocation)[0]
}

// Pick "best hire" — highest skill in current roster.
function pickBestHire(state) {
  const traders = state.traders || []
  if (traders.length === 0) return null
  return traders.slice().sort((a, b) => (b.skill || 0) - (a.skill || 0))[0]
}

// Pick worst-trade narrative — uses pending or last incident if present,
// otherwise narrates a generic "trade that taught us something."
function pickWorstTrade(state) {
  const incidentMove = (state.rivalMoves || []).slice().reverse().find(m => m.kind === 'incident')
  if (incidentMove) return incidentMove.text
  return 'A copper position we held too long into Chinese New Year. The chart told us to fold a week before we did. The lesson cost a quiet sum.'
}

// Build the letter body. 5 paragraphs — AUM growth, hire, worst trade,
// LP namecheck, forward note. Tone is clipped Buffett.
function buildYearEndLetter({ state, tier }) {
  const lpSlot = pickNamedLp(state)
  const lpName = lpSlot ? lpById(lpSlot.id)?.name : 'our anchor allocator'
  const bestHire = pickBestHire(state)
  const tierLabel = difficultyTier(state.aum || 0).label
  const aumStr = fmtCash(state.aum || 0, { decimals: 0 })
  const lpCount = (state.lps || []).length
  const deskCount = (state.offices || []).length
  const tradesLine = pickWorstTrade(state)

  const para1 = `${state.firmName} closed ${tier.label.toLowerCase()} at ${aumStr} in assets. We added ${deskCount === 1 ? 'no new desk' : `${deskCount - 1} new desk${deskCount === 2 ? '' : 's'}`} and ${lpCount === 0 ? 'no new outside capital — we ran it ourselves' : `${lpCount} allocation${lpCount === 1 ? '' : 's'} now sit on our cap table`}. The numbers grew. We grew with them, slowly.`

  const para2 = bestHire
    ? `The desk's quiet star this year was ${bestHire.name}, our ${bestHire.tierLabel.toLowerCase()} on ${bestHire.specializationLabel?.toLowerCase() || 'the desk'}. They worked through a thesis the rest of us were ready to dismiss. They were right, and they did not say so loudly. We are paying them more in the new year.`
    : `Our hires worked through theses the rest of us dismissed. They were right more often than not. They did not say so loudly.`

  const para3 = `Our worst trade of the year is worth naming. ${tradesLine} It is the kind of mistake that compounds if you let it.`

  const para4 = `A word about ${lpName}. ${
    lpSlot
      ? `Their conviction in us when we had less to show for it is the reason we are writing this letter at all. We do not take it lightly.`
      : `Should they read this — and we hope they do — they should know the door is open.`
  }`

  const para5 = `As we enter the next year, we will trade less, not more. We are now operating at the ${tierLabel.toLowerCase()} tier, where the wrong move costs a multiple of what it once did. We will keep what we have built. We will be patient. When something good comes by, we will be ready.`

  return { paragraphs: [para1, para2, para3, para4, para5] }
}

// PNG render of the letter — same canvas pattern as the year-zero letter.
async function renderYearEndCanvas({ state, tier, founderName, firmName, today, letter }) {
  try {
    const W = 1080, H = 1620   // taller — more text than year-zero
    const canvas = document.createElement('canvas')
    canvas.width = W; canvas.height = H
    const ctx = canvas.getContext('2d')
    if (!ctx) return null

    const grad = ctx.createLinearGradient(0, 0, W, H)
    grad.addColorStop(0, '#F7F3E8')
    grad.addColorStop(1, '#ECE5D2')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, W, H)

    ctx.fillStyle = '#C8A84B'
    ctx.fillRect(0, 0, 12, H)

    ctx.save()
    ctx.translate(W/2, H/2)
    ctx.rotate(-12 * Math.PI / 180)
    ctx.font = 'italic 220px Georgia, serif'
    ctx.textAlign = 'center'
    ctx.fillStyle = 'rgba(42,36,24,0.04)'
    ctx.fillText(firmName, 0, 60)
    ctx.restore()

    ctx.fillStyle = '#2A2418'
    ctx.font = '600 42px Georgia, serif'
    ctx.textAlign = 'left'
    ctx.fillText(firmName, 90, 120)
    ctx.font = '20px sans-serif'
    ctx.fillStyle = 'rgba(42,36,24,0.6)'
    ctx.fillText(`ANNUAL LETTER · ${tier.label.toUpperCase()} · ${tier.subtitle.toUpperCase()}`, 90, 160)
    ctx.textAlign = 'right'
    ctx.fillText(today.toUpperCase(), W - 90, 160)

    ctx.strokeStyle = 'rgba(42,36,24,0.2)'
    ctx.lineWidth = 1
    ctx.beginPath(); ctx.moveTo(90, 190); ctx.lineTo(W - 90, 190); ctx.stroke()

    ctx.fillStyle = '#2A2418'
    ctx.font = '500 30px Georgia, serif'
    ctx.textAlign = 'left'
    ctx.fillText('Dear partners and staff,', 90, 250)

    ctx.font = '24px Georgia, serif'
    let y = 310
    const maxWidth = W - 180
    const lineH = 36
    for (const para of letter.paragraphs) {
      const lines = wrapText(ctx, para, maxWidth)
      for (const line of lines) {
        ctx.fillText(line, 90, y)
        y += lineH
      }
      y += 18
    }

    y = Math.max(y + 30, H - 200)
    ctx.strokeStyle = 'rgba(42,36,24,0.15)'
    ctx.beginPath(); ctx.moveTo(90, y); ctx.lineTo(W - 90, y); ctx.stroke()
    y += 35
    ctx.font = 'italic 22px Georgia, serif'
    ctx.fillStyle = 'rgba(42,36,24,0.8)'
    ctx.fillText('Yours,', 90, y); y += 30
    ctx.fillText(founderName, 90, y); y += 28
    ctx.fillText(`Founder & CIO, ${firmName}`, 90, y)

    const blob = await new Promise(res => canvas.toBlob(res, 'image/png'))
    return blob
  } catch (e) {
    console.warn('year-end canvas failed', e)
    return null
  }
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ')
  const lines = []
  let line = ''
  for (const w of words) {
    const test = line ? `${line} ${w}` : w
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line)
      line = w
    } else {
      line = test
    }
  }
  if (line) lines.push(line)
  return lines
}
