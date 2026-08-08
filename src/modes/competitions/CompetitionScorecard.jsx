import React, { useMemo } from 'react'
import { gold, surface, text, status, type } from '../../styles/tokens.js'

function ordinal(n) {
  const s = ['th', 'st', 'nd', 'rd']
  const v = n % 100
  return `${n}${s[(v - 20) % 10] || s[v] || s[0]}`
}

function money(n) {
  const abs = Math.abs(Math.round(n))
  return `${n < 0 ? '-' : ''}$${abs.toLocaleString('en-US')}`
}

function signedMoney(n) {
  return `${n >= 0 ? '+' : ''}${money(n)}`
}

function formatDate(iso) {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
}

// Maps an equity series onto an SVG box: a gold stroke line plus a
// gradient area fill closed to the baseline.
function sparklineGeometry(curve, W, H, pad) {
  const pts = curve.length >= 2 ? curve : [curve[0] ?? 0, curve[0] ?? 0]
  const n = pts.length
  const min = Math.min(...pts)
  const max = Math.max(...pts)
  const range = max - min || 1
  const x = (i) => pad + (i / (n - 1)) * (W - 2 * pad)
  const y = (v) => H - pad - ((v - min) / range) * (H - 2 * pad)
  const line = pts.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ')
  const area = `${x(0).toFixed(1)},${H} ${line} ${x(n - 1).toFixed(1)},${H}`
  return { line, area }
}

function Sparkline({ curve }) {
  const W = 320
  const H = 72
  const { line, area } = useMemo(() => sparklineGeometry(curve || [], W, H, 6), [curve])
  const gradId = 'scorecard-spark-fill'
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H} preserveAspectRatio="none" role="img" aria-label="Equity curve">
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={gold.base} stopOpacity="0.32" />
          <stop offset="100%" stopColor={gold.base} stopOpacity="0" />
        </linearGradient>
      </defs>
      <polygon points={area} fill={`url(#${gradId})`} />
      <polyline
        points={line}
        fill="none"
        stroke={gold.base}
        strokeWidth="2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  )
}

function Metric({ label, value, tone }) {
  return (
    <div className="flex flex-col gap-1">
      <div style={{ fontSize: type.micro, color: text.faint }} className="uppercase tracking-[0.18em]">
        {label}
      </div>
      <div
        className="mono font-bold"
        style={{ fontSize: type.numMd, color: tone || text.hi, fontFamily: type.mono }}
      >
        {value}
      </div>
    </div>
  )
}

export default function CompetitionScorecard({
  playerName,
  competitionName,
  sponsorName = null,
  formatLabel,
  finalRank,
  totalEntrants,
  finalEquity,
  startingCash,
  equityCurve = [],
  biggestTrade = null,
  dateISO,
  onClose,
}) {
  const pnl = finalEquity - startingCash
  const returnPct = startingCash ? (pnl / startingCash) * 100 : 0
  const up = pnl >= 0
  const pnlTone = up ? status.profit : status.loss

  const download = async () => {
    const blob = await renderScorecardCanvas({
      playerName, competitionName, sponsorName, formatLabel,
      finalRank, totalEntrants, finalEquity, startingCash,
      equityCurve, biggestTrade, dateISO, pnl, returnPct,
    })
    if (!blob) return
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `comodex-scorecard-${(playerName || 'trader').replace(/[^\w]+/g, '_').toLowerCase()}.png`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center overflow-y-auto px-4 py-10"
      style={{ background: 'rgba(3, 5, 10, 0.82)', backdropFilter: 'blur(6px)' }}
      onClick={onClose}
    >
      <style>{`
        @media print {
          body * { visibility: hidden !important; }
          .scorecard-print, .scorecard-print * { visibility: visible !important; }
          .scorecard-print {
            position: absolute !important;
            inset: 0 auto auto 0 !important;
            margin: 0 auto !important;
            box-shadow: none !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          .scorecard-noprint { display: none !important; }
          @page { margin: 12mm; }
        }
      `}</style>

      <div className="flex flex-col items-center gap-5" onClick={(e) => e.stopPropagation()}>
        <div
          className="scorecard-print relative w-[420px] max-w-full overflow-hidden rounded-3xl"
          style={{
            aspectRatio: '1 / 1.414',
            background: `linear-gradient(160deg, ${surface.raised} 0%, ${surface.deep} 58%, ${surface.warm} 100%)`,
            border: `1px solid ${gold.edge}`,
            boxShadow: `0 0 0 1px ${gold.faint}, 0 24px 80px -24px rgba(0,0,0,0.8), inset 0 1px 0 ${gold.faint}`,
            WebkitPrintColorAdjust: 'exact',
            printColorAdjust: 'exact',
          }}
        >
          <div
            style={{ height: 3, background: `linear-gradient(90deg, transparent, ${gold.base} 40%, ${gold.warm} 60%, ${gold.base} 80%, transparent)` }}
          />

          <div className="flex h-full flex-col justify-between px-8 py-7">
            <div className="flex flex-col gap-6">
              <div className="flex items-start justify-between">
                <div style={{ fontSize: type.micro, color: text.faint }} className="uppercase tracking-[0.28em]">
                  {sponsorName ? `${sponsorName} · Competition` : 'Competition'}
                </div>
                <div className="font-serif text-lg font-bold" style={{ color: gold.base, fontFamily: type.serif, letterSpacing: '-0.01em' }}>
                  COmodex
                </div>
              </div>

              <div>
                <div style={{ fontSize: type.micro, color: text.faint }} className="uppercase tracking-[0.2em]">
                  Practice result
                </div>
                <div
                  className="mt-1 font-serif leading-[1.05]"
                  style={{ fontSize: 34, color: text.hi, fontFamily: type.serif, fontWeight: 700 }}
                >
                  {playerName || 'Anonymous Trader'}
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <span style={{ fontSize: type.body, color: text.body }}>{competitionName}</span>
                  <span
                    className="rounded-full px-2.5 py-0.5"
                    style={{ fontSize: type.micro, color: gold.warm, background: gold.faint, border: `1px solid ${gold.edge}` }}
                  >
                    {formatLabel}
                  </span>
                </div>
              </div>

              <div className="rounded-2xl px-5 py-4" style={{ background: gold.faint, border: `1px solid ${gold.edge}` }}>
                <div style={{ fontSize: type.micro, color: text.faint }} className="uppercase tracking-[0.2em]">
                  Final standing
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="font-serif" style={{ fontSize: type.numXl, color: gold.base, fontFamily: type.serif, fontWeight: 900 }}>
                    {ordinal(finalRank)}
                  </span>
                  <span style={{ fontSize: type.bodyLg, color: text.muted }}>of {totalEntrants}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <Metric label="Final equity" value={money(finalEquity)} />
                <Metric label="Net P&L" value={signedMoney(pnl)} tone={pnlTone} />
                <Metric label="Return" value={`${up ? '+' : ''}${returnPct.toFixed(1)}%`} tone={pnlTone} />
                <Metric label="Stake" value={money(startingCash)} />
              </div>

              <div>
                <div style={{ fontSize: type.micro, color: text.faint }} className="mb-1 uppercase tracking-[0.18em]">
                  Equity curve
                </div>
                <Sparkline curve={equityCurve} />
              </div>

              {biggestTrade && (
                <div className="flex items-center justify-between border-t pt-3" style={{ borderColor: surface.border }}>
                  <span style={{ fontSize: type.meta, color: text.faint }} className="uppercase tracking-[0.16em]">
                    Biggest trade
                  </span>
                  <span className="mono" style={{ fontSize: type.body, color: text.body, fontFamily: type.mono }}>
                    {biggestTrade.commodity} {biggestTrade.side}{' '}
                    <span style={{ color: biggestTrade.pnl >= 0 ? status.profit : status.loss }}>
                      {signedMoney(biggestTrade.pnl)}
                    </span>
                  </span>
                </div>
              )}
            </div>

            <div>
              <div className="flex items-end justify-between border-t pt-4" style={{ borderColor: surface.border }}>
                <div>
                  <div className="font-serif italic" style={{ fontSize: type.body, color: text.body, fontFamily: type.serif }}>
                    Self-paced · {sponsorName || 'COmodex House'}
                  </div>
                  <div style={{ fontSize: type.micro, color: text.faint }} className="mt-0.5">
                    {formatDate(dateISO)}
                  </div>
                </div>
                <div className="text-right" style={{ fontSize: type.micro, color: text.ghost }}>
                  COmodex
                  <br />
                  <span style={{ letterSpacing: '0.14em' }}>Raw Materials · Refined</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="scorecard-noprint flex items-center gap-3">
          <button
            onClick={download}
            className="inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 font-semibold"
            style={{
              fontSize: 15,
              color: surface.deep,
              background: `linear-gradient(to bottom, ${gold.warm}, ${gold.base})`,
              boxShadow: `0 4px 24px -4px rgba(238,183,101,0.45)`,
            }}
          >
            Download card
          </button>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 font-medium"
            style={{ fontSize: 14, color: gold.warm, background: gold.faint, border: `1px solid ${gold.edge}` }}
          >
            Print / PDF
          </button>
          <button
            onClick={onClose}
            className="inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 font-medium"
            style={{ fontSize: 14, color: text.muted }}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  )
}

// Canvas-based PNG card (no html2canvas dependency) — same mechanism as
// RunSummary's renderShareCanvas: draw to an offscreen canvas, export a blob.
async function renderScorecardCanvas({
  playerName, competitionName, sponsorName, formatLabel,
  finalRank, totalEntrants, finalEquity, startingCash,
  equityCurve, biggestTrade, dateISO, pnl, returnPct,
}) {
  try {
    const W = 1080, H = 1528
    const canvas = document.createElement('canvas')
    canvas.width = W; canvas.height = H
    const ctx = canvas.getContext('2d')
    if (!ctx) return null

    const grad = ctx.createLinearGradient(0, 0, W, H)
    grad.addColorStop(0, surface.raised)
    grad.addColorStop(0.58, surface.deep)
    grad.addColorStop(1, surface.warm)
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, W, H)

    ctx.fillStyle = gold.base
    ctx.fillRect(0, 0, W, 8)

    ctx.strokeStyle = gold.edge
    ctx.lineWidth = 2
    ctx.strokeRect(48, 48, W - 96, H - 96)

    const M = 96
    const up = pnl >= 0
    const pnlColor = up ? status.profit : status.loss

    ctx.textAlign = 'left'
    ctx.fillStyle = text.faint
    ctx.font = '500 22px "JetBrains Mono", monospace'
    ctx.fillText((sponsorName ? `${sponsorName} · COMPETITION` : 'COMPETITION').toUpperCase(), M, 128)
    ctx.textAlign = 'right'
    ctx.fillStyle = gold.base
    ctx.font = '700 34px "Playfair Display", Georgia, serif'
    ctx.fillText('COmodex', W - M, 132)

    ctx.textAlign = 'left'
    ctx.fillStyle = text.faint
    ctx.font = '500 20px "JetBrains Mono", monospace'
    ctx.fillText('CERTIFIED RESULT', M, 210)
    ctx.fillStyle = text.hi
    ctx.font = '700 74px "Playfair Display", Georgia, serif'
    ctx.fillText(playerName || 'Anonymous Trader', M, 288)

    ctx.fillStyle = text.body
    ctx.font = '400 30px Inter, sans-serif'
    ctx.fillText(`${competitionName}   ·   ${formatLabel}`, M, 344)

    // Hero standing block
    ctx.fillStyle = gold.faint
    ctx.fillRect(M, 400, W - 2 * M, 150)
    ctx.strokeStyle = gold.edge
    ctx.lineWidth = 1
    ctx.strokeRect(M, 400, W - 2 * M, 150)
    ctx.fillStyle = text.faint
    ctx.font = '500 20px "JetBrains Mono", monospace'
    ctx.fillText('FINAL STANDING', M + 32, 448)
    ctx.fillStyle = gold.base
    ctx.font = '900 84px "Playfair Display", Georgia, serif'
    ctx.fillText(ordinal(finalRank), M + 32, 528)
    const rankW = ctx.measureText(ordinal(finalRank)).width
    ctx.fillStyle = text.muted
    ctx.font = '400 34px Inter, sans-serif'
    ctx.fillText(`of ${totalEntrants}`, M + 32 + rankW + 24, 528)

    // Metrics row
    const metrics = [
      ['FINAL EQUITY', money(finalEquity), text.hi],
      ['NET P&L', signedMoney(pnl), pnlColor],
      ['RETURN', `${up ? '+' : ''}${returnPct.toFixed(1)}%`, pnlColor],
      ['STAKE', money(startingCash), text.hi],
    ]
    const colW = (W - 2 * M) / 2
    metrics.forEach(([label, value, tone], i) => {
      const cx = M + (i % 2) * colW
      const cy = 640 + Math.floor(i / 2) * 120
      ctx.fillStyle = text.faint
      ctx.font = '500 20px "JetBrains Mono", monospace'
      ctx.fillText(label, cx, cy)
      ctx.fillStyle = tone
      ctx.font = '700 42px "JetBrains Mono", monospace'
      ctx.fillText(value, cx, cy + 48)
    })

    // Sparkline
    const sx = M, sy = 920, sw = W - 2 * M, sh = 150
    ctx.fillStyle = text.faint
    ctx.font = '500 20px "JetBrains Mono", monospace'
    ctx.fillText('EQUITY CURVE', sx, sy - 12)
    const pts = (equityCurve && equityCurve.length >= 2) ? equityCurve : [startingCash, finalEquity]
    const min = Math.min(...pts), max = Math.max(...pts), range = max - min || 1
    const px = (i) => sx + (i / (pts.length - 1)) * sw
    const py = (v) => sy + sh - ((v - min) / range) * sh
    const fill = ctx.createLinearGradient(0, sy, 0, sy + sh)
    fill.addColorStop(0, 'rgba(238,183,101,0.30)')
    fill.addColorStop(1, 'rgba(238,183,101,0)')
    ctx.beginPath()
    ctx.moveTo(px(0), sy + sh)
    pts.forEach((v, i) => ctx.lineTo(px(i), py(v)))
    ctx.lineTo(px(pts.length - 1), sy + sh)
    ctx.closePath()
    ctx.fillStyle = fill
    ctx.fill()
    ctx.beginPath()
    pts.forEach((v, i) => (i ? ctx.lineTo(px(i), py(v)) : ctx.moveTo(px(i), py(v))))
    ctx.strokeStyle = gold.base
    ctx.lineWidth = 3
    ctx.lineJoin = 'round'
    ctx.stroke()

    // Biggest trade
    if (biggestTrade) {
      const by = 1170
      ctx.strokeStyle = surface.border
      ctx.lineWidth = 1
      ctx.beginPath(); ctx.moveTo(M, by - 28); ctx.lineTo(W - M, by - 28); ctx.stroke()
      ctx.textAlign = 'left'
      ctx.fillStyle = text.faint
      ctx.font = '500 20px "JetBrains Mono", monospace'
      ctx.fillText('BIGGEST TRADE', M, by + 4)
      ctx.textAlign = 'right'
      ctx.fillStyle = text.body
      ctx.font = '400 26px "JetBrains Mono", monospace'
      ctx.fillText(`${biggestTrade.commodity} ${biggestTrade.side} ${signedMoney(biggestTrade.pnl)}`, W - M, by + 4)
      ctx.textAlign = 'left'
    }

    // Footer signature
    const fy = H - 150
    ctx.strokeStyle = surface.border
    ctx.lineWidth = 1
    ctx.beginPath(); ctx.moveTo(M, fy); ctx.lineTo(W - M, fy); ctx.stroke()
    ctx.fillStyle = text.body
    ctx.font = 'italic 400 30px "Playfair Display", Georgia, serif'
    ctx.fillText(`Self-paced · ${sponsorName || 'COmodex House'}`, M, fy + 44)
    ctx.fillStyle = text.faint
    ctx.font = '400 20px Inter, sans-serif'
    ctx.fillText(formatDate(dateISO), M, fy + 78)
    ctx.textAlign = 'right'
    ctx.fillStyle = text.ghost
    ctx.font = '400 22px Inter, sans-serif'
    ctx.fillText('COmodex · Raw Materials · Refined', W - M, fy + 44)
    ctx.textAlign = 'left'

    return await new Promise((res) => canvas.toBlob(res, 'image/png'))
  } catch (e) {
    console.warn('scorecard canvas render failed', e)
    return null
  }
}
