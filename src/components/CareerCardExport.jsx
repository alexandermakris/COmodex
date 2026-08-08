import React, { useState } from 'react'
import { useStore } from '../state/store.jsx'
import { CITIES } from '../data/cities.js'

const RANK_LABELS = {
  intern:   'Intern',
  graduate: 'Graduate Trader',
  analyst:  'Analyst',
  junior:   'Junior Trader',
  trader:   'Trader',
  senior:   'Senior Trader',
  vp:       'Vice President',
  partner:  'Partner',
}

function fmtMoney(n) {
  if (n === undefined || n === null) return '—'
  const abs = Math.abs(Math.round(n))
  const sign = n < 0 ? '-' : ''
  if (abs >= 1_000_000) return `${sign}$${(abs / 1_000_000).toFixed(1)}M`
  if (abs >= 1_000)     return `${sign}$${(abs / 1_000).toFixed(0)}K`
  return `${sign}$${abs}`
}

export default function CareerCardExport() {
  const { state } = useStore()

  const closedTrades = state.closedTrades || []
  const wins = closedTrades.filter(t => t.pnl > 0).length
  const losses = closedTrades.filter(t => t.pnl <= 0).length
  const winRate = closedTrades.length > 0 ? Math.round(wins / closedTrades.length * 100) : 0
  const bestTrade = closedTrades.length > 0
    ? [...closedTrades].sort((a, b) => (b.pnl || 0) - (a.pnl || 0))[0]
    : null
  const warnings = state.flags?.complianceWarning ?? 0
  const city = CITIES[state.cityId]
  const rankLabel = RANK_LABELS[state.rank] || state.rank
  const timeline = (state.careerTimeline || []).filter(e => e.kind === 'promotion' || e.kind === 'firm_move').slice(-3)
  const today = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })

  const [shareStatus, setShareStatus] = useState('')

  const handleShare = async () => {
    const text = `${rankLabel} at ${city?.name || 'a desk'} · ${fmtMoney(state.cash)} · ${winRate}% win rate on ${closedTrades.length} trades — COmodex`
    try {
      if (navigator.share) {
        await navigator.share({ title: 'My COmodex career', text })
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
    <div className="min-h-screen bg-bg-primary flex flex-col items-center px-4 py-10 pb-24">
      {/* Page header */}
      <div className="text-center mb-6 space-y-1">
        <div className="text-micro text-text-secondary uppercase tracking-widest">Export</div>
        <div className="text-h font-semibold text-text-primary">Your Career Card</div>
        <div className="text-micro text-text-secondary">Share your progress</div>
      </div>

      {/* Action buttons */}
      <div className="flex flex-col items-center gap-2 mb-8">
        <button
          onClick={handleShare}
          className="btn-primary"
        >
          Share career record
        </button>
        {shareStatus && (
          <div className="text-micro text-text-secondary">{shareStatus}</div>
        )}
      </div>

      {/* The Card — designed to be screenshot-worthy */}
      <div
        className="w-full max-w-sm rounded-2xl overflow-hidden relative"
        style={{
          background: 'linear-gradient(145deg, #141824 0%, #1A1F2E 60%, #1e2438 100%)',
          boxShadow: '0 0 0 1px rgba(238,183,101,0.35), 0 8px 40px rgba(0,0,0,0.6), inset 0 1px 0 rgba(238,183,101,0.15)',
        }}
      >
        {/* Subtle gradient shimmer bar at top */}
        <div
          style={{
            height: 3,
            background: 'linear-gradient(90deg, transparent 0%, #EEB765 40%, #e5c96b 60%, #EEB765 80%, transparent 100%)',
          }}
        />

        <div className="p-6 space-y-5">
          {/* Logo row */}
          <div className="flex items-center justify-between">
            <div>
              <div
                className="text-lg font-bold tracking-tight"
                style={{ color: '#EEB765', letterSpacing: '-0.02em' }}
              >
                COmodex
              </div>
              <div className="text-micro text-text-secondary tracking-widest uppercase">Career Record</div>
            </div>
            <div
              className="px-2.5 py-1 rounded text-micro font-semibold mono tracking-wider"
              style={{ background: 'rgba(238,183,101,0.15)', color: '#EEB765', border: '1px solid rgba(238,183,101,0.3)' }}
            >
              {rankLabel}
            </div>
          </div>

          {/* Player identity */}
          <div>
            <div className="text-xl font-semibold text-text-primary leading-tight">
              {state.name || 'Anonymous Trader'}
            </div>
            {state.university && (
              <div className="text-micro text-text-secondary mt-0.5">{state.university}</div>
            )}
            {city && (
              <div className="text-micro text-text-secondary mt-0.5 mono">{city.name}</div>
            )}
          </div>

          {/* Divider */}
          <div className="border-t border-border" />

          {/* Stats grid */}
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-bg-secondary rounded-lg p-3 border border-border">
              <div className="text-micro text-text-secondary uppercase tracking-wider">Win Rate</div>
              <div className={`mono text-data font-bold mt-0.5 ${winRate >= 50 ? 'text-profit' : 'text-loss'}`}>
                {winRate}%
              </div>
              <div className="text-micro text-text-secondary">{wins}W / {losses}L</div>
            </div>
            <div className="bg-bg-secondary rounded-lg p-3 border border-border">
              <div className="text-micro text-text-secondary uppercase tracking-wider">Best Trade</div>
              <div className={`mono text-data font-bold mt-0.5 ${bestTrade && bestTrade.pnl > 0 ? 'text-profit' : 'text-text-primary'}`}>
                {bestTrade ? fmtMoney(bestTrade.pnl) : '—'}
              </div>
              {bestTrade && (
                <div className="text-micro text-text-secondary">{bestTrade.commodityId} {bestTrade.direction}</div>
              )}
            </div>
            <div className="bg-bg-secondary rounded-lg p-3 border border-border">
              <div className="text-micro text-text-secondary uppercase tracking-wider">Knowledge</div>
              <div className="mono text-data font-bold mt-0.5 text-text-primary">
                {state.stats?.knowledge ?? 0}
              </div>
            </div>
            <div className="bg-bg-secondary rounded-lg p-3 border border-border">
              <div className="text-micro text-text-secondary uppercase tracking-wider">Decision</div>
              <div className="mono text-data font-bold mt-0.5 text-text-primary">
                {state.stats?.decision ?? 0}
              </div>
            </div>
          </div>

          {/* Compliance & days */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {warnings === 0 ? (
                <>
                  <span className="text-profit text-micro font-semibold">Clean record</span>
                  <span className="text-micro text-text-secondary">· 0 warnings</span>
                </>
              ) : (
                <>
                  <span className="text-loss text-micro font-semibold">{warnings} warning{warnings !== 1 ? 's' : ''}</span>
                  <span className="text-micro text-text-secondary">· compliance</span>
                </>
              )}
            </div>
            <div className="text-micro text-text-secondary mono">
              {state.daysPlayed || 0} days
            </div>
          </div>

          {/* Career timeline */}
          {timeline.length > 0 && (
            <>
              <div className="border-t border-border" />
              <div>
                <div className="text-micro text-text-secondary uppercase tracking-wider mb-2">Career Milestones</div>
                <div className="space-y-1.5">
                  {timeline.map((entry, i) => (
                    <div key={i} className="flex items-start gap-2">
                      <span
                        className="text-micro mt-0.5 shrink-0"
                        style={{ color: entry.kind === 'promotion' ? '#EEB765' : '#63B3ED' }}
                      >
                        {entry.kind === 'promotion' ? '▲' : '→'}
                      </span>
                      <span className="text-micro text-text-secondary leading-relaxed">{entry.text}</span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* Divider */}
          <div className="border-t border-border" />

          {/* Footer */}
          <div className="flex items-end justify-between">
            <div className="text-micro text-text-secondary">{today}</div>
            <div className="text-micro text-text-secondary text-right leading-tight">
              COmodex<br />
              <span className="text-[10px]">Commodity Trading Simulator</span>
            </div>
          </div>
        </div>

        {/* Bottom gold shimmer */}
        <div
          style={{
            height: 2,
            background: 'linear-gradient(90deg, transparent 0%, #EEB765 50%, transparent 100%)',
            opacity: 0.5,
          }}
        />
      </div>

      <div className="mt-6 text-micro text-text-secondary text-center max-w-xs">
        Take a screenshot of the card above to save or share your career record.
      </div>
    </div>
  )
}
