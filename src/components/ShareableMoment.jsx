import React, { useState } from 'react'
import { motion } from 'framer-motion'

function formatCurrency(n) {
  const abs = Math.abs(n)
  const sign = n >= 0 ? '+' : '-'
  return `${sign}£${abs.toLocaleString('en-GB', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`
}

function formatPct(n) {
  const sign = n >= 0 ? '+' : ''
  return `${sign}${n.toFixed(1)}%`
}

function capitalize(str) {
  return str ? str.charAt(0).toUpperCase() + str.slice(1).toUpperCase() : ''
}

export default function ShareableMoment({ trade, playerName, rank, onDismiss }) {
  if (!trade) return null

  const pnl = trade.pnl || 0
  const returnPct = trade.entryPrice
    ? ((trade.exitPrice - trade.entryPrice) / trade.entryPrice * 100 * (trade.direction === 'short' ? -1 : 1))
    : 0

  // Only show for exceptional trades
  if (pnl < 300 && Math.abs(returnPct) < 15) return null

  const daysDuration = (trade.exitDay || 0) - (trade.openedDay || 0)
  const daysLabel = daysDuration === 1 ? '1 day' : `${daysDuration} days`
  const commodityName = trade.commodity ? trade.commodity.replace(/_/g, ' ') : 'COMMODITY'
  const directionLabel = trade.direction === 'short' ? 'SHORT' : 'LONG'
  const thesis = trade.thesis ? trade.thesis.slice(0, 100) + (trade.thesis.length > 100 ? '…' : '') : null

  const rankLabel = rank
    ? rank.charAt(0).toUpperCase() + rank.slice(1).replace(/_/g, ' ')
    : 'Trader'

  const [shareStatus, setShareStatus] = useState('')

  const handleShare = async () => {
    const text = `I just made ${formatCurrency(pnl)} on ${commodityName} (${formatPct(returnPct)}) in COmodex!`
    try {
      if (navigator.share) {
        await navigator.share({ title: 'COmodex Trade', text, url: 'https://comodex.app' })
        return
      }
      await navigator.clipboard.writeText(text)
      setShareStatus('Copied to clipboard.')
      setTimeout(() => setShareStatus(''), 2500)
    } catch (e) {
      if (e?.name === 'AbortError') return  // user cancelled the share sheet
      setShareStatus('Could not share — try copying the card by hand.')
      setTimeout(() => setShareStatus(''), 2500)
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[90] flex items-center justify-center bg-black/70 p-4"
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 260, damping: 22 }}
        className="w-full max-w-sm"
      >
        {/* Shareable card */}
        <div
          style={{
            background: 'linear-gradient(160deg, #0D1117 0%, #0C141C 100%)',
            border: '1px solid #EEB765',
            borderRadius: 12,
            overflow: 'hidden',
            boxShadow: '0 0 40px rgba(238,183,101,0.15), 0 20px 60px rgba(0,0,0,0.6)',
          }}
        >
          {/* Header */}
          <div
            style={{
              background: 'linear-gradient(90deg, #1a1408 0%, #221c0a 100%)',
              borderBottom: '1px solid rgba(238,183,101,0.3)',
              padding: '12px 16px',
              display: 'flex',
              alignItems: 'center',
              gap: 10,
            }}
          >
            <span style={{ fontSize: 20 }}>🏆</span>
            <span style={{ color: '#EEB765', fontWeight: 700, fontSize: 13, letterSpacing: '0.08em' }}>
              COmodex Trading
            </span>
          </div>

          {/* Main content */}
          <div style={{ padding: '20px 16px 16px' }}>
            {/* Trade headline */}
            <div style={{ color: '#68D391', fontSize: 13, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: 4 }}>
              Great call on
            </div>
            <div style={{ color: '#F6E27A', fontSize: 22, fontWeight: 800, letterSpacing: '0.04em', textTransform: 'uppercase', marginBottom: 16 }}>
              {commodityName}
            </div>

            {/* Trade details */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#7C8085', fontSize: 12 }}>Direction</span>
                <span style={{ color: '#E6E4E2', fontSize: 12, fontWeight: 600, fontFamily: 'monospace' }}>{directionLabel}</span>
              </div>
              {trade.entryPrice && trade.exitPrice && (
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#7C8085', fontSize: 12 }}>Entry → Exit</span>
                  <span style={{ color: '#E6E4E2', fontSize: 12, fontFamily: 'monospace' }}>
                    £{trade.entryPrice.toFixed(2)} → £{trade.exitPrice.toFixed(2)}
                  </span>
                </div>
              )}
              {returnPct !== 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#7C8085', fontSize: 12 }}>Return</span>
                  <span style={{ color: '#68D391', fontSize: 12, fontWeight: 700, fontFamily: 'monospace' }}>
                    {formatPct(returnPct)} in {daysLabel}
                  </span>
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: 8, borderTop: '1px solid rgba(238,183,101,0.2)' }}>
                <span style={{ color: '#A6A5A9', fontSize: 13, fontWeight: 600 }}>P&L</span>
                <span style={{ color: '#68D391', fontSize: 16, fontWeight: 800, fontFamily: 'monospace' }}>
                  {formatCurrency(pnl)}
                </span>
              </div>
            </div>

            {/* Thesis quote */}
            {thesis && (
              <div style={{
                borderTop: '1px solid rgba(238,183,101,0.2)',
                borderBottom: '1px solid rgba(238,183,101,0.2)',
                padding: '12px 0',
                marginBottom: 16,
              }}>
                <p style={{ color: '#A6A5A9', fontSize: 12, fontStyle: 'italic', lineHeight: 1.5 }}>
                  "{thesis}"
                </p>
              </div>
            )}

            {/* Footer */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ color: '#7C8085', fontSize: 11 }}>
                  {rankLabel}{trade.exitDay ? ` · Week ${Math.ceil(trade.exitDay / 5)}` : ''}
                </div>
                <div style={{ color: '#EEB765', fontSize: 10, fontWeight: 600, letterSpacing: '0.06em', marginTop: 2 }}>
                  comodex.app
                </div>
              </div>
              {playerName && (
                <div style={{ color: '#565A60', fontSize: 11 }}>{playerName}</div>
              )}
            </div>
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex flex-col gap-2 mt-4">
          <div className="flex gap-3">
            <button
              onClick={handleShare}
              className="btn-primary flex-1"
            >
              Share
            </button>
            <button
              onClick={onDismiss}
              className="btn px-4"
            >
              Not now
            </button>
          </div>
          {shareStatus && (
            <div className="text-center text-micro" style={{ color: '#A6A5A9' }}>{shareStatus}</div>
          )}
        </div>
      </motion.div>
    </motion.div>
  )
}
