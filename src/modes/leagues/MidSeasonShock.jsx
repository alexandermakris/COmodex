/**
 * MidSeasonShock.jsx — Host-vote mid-season shock card.
 *
 * Renders three states keyed off the shock-vote object in localStorage:
 *  - host_picking: host sees a "pick 3 of 6" surface. Other members see a
 *    holding card explaining the host is choosing.
 *  - voting: everyone sees the three chosen shocks and votes for one.
 *  - resolved: shows the winning shock with a fire-and-forget banner.
 *
 * The card is rendered inside the league screens (LeagueLeaderboard and
 * LeaguesMode game view) only when midpointReached(state, league) is true.
 * Application of the shock to the local player's career state happens in
 * LeaguesMode via applyResolvedShock().
 */
import React, { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  LEAGUE_SHOCKS,
  getShock,
  loadShockVote,
  startVote,
  submitHostPicks,
  castVote,
  tickResolution,
  voteTallies,
  hasVoted,
  timeRemainingMs,
  formatRemaining,
} from '../../engine/leagueShocks.js'

function Pill({ children, color = '#C8A84B' }) {
  return (
    <span
      className="inline-block px-2 py-0.5 rounded-full border text-[9px] uppercase tracking-widest"
      style={{ borderColor: `${color}55`, color }}
    >
      {children}
    </span>
  )
}

function categoryColor(cat) {
  if (cat === 'energy') return '#E07F3A'
  if (cat === 'macro') return '#C8A84B'
  if (cat === 'ags') return '#7A9D54'
  return '#7B68C4'
}

export default function MidSeasonShock({ league, isHost, selfMemberId, accent = '#C8A84B', onResolved }) {
  const [vote, setVote] = useState(() => loadShockVote(league.id) || startVote(league.id))
  const [hostSelection, setHostSelection] = useState([])

  // Poll every 5s for vote updates so members see the host's picks land and
  // votes accumulate without a manual refresh.
  useEffect(() => {
    const tick = () => {
      const fresh = tickResolution(league.id, league) || loadShockVote(league.id)
      if (fresh) setVote(fresh)
      if (fresh?.phase === 'resolved' && onResolved) onResolved(fresh)
    }
    tick()
    const id = setInterval(tick, 5000)
    return () => clearInterval(id)
  }, [league.id, league.members?.length, onResolved])

  if (!vote) return null

  // ── Phase: host picking ───────────────────────────────────────────────────
  if (vote.phase === 'host_picking') {
    return (
      <CardShell accent={accent} label="Mid-season catalyst">
        {isHost ? (
          <HostPickPanel
            accent={accent}
            selection={hostSelection}
            onToggle={(id) => {
              setHostSelection(prev => {
                if (prev.includes(id)) return prev.filter(x => x !== id)
                if (prev.length >= 3) return prev
                return [...prev, id]
              })
            }}
            onConfirm={() => {
              const updated = submitHostPicks(league.id, hostSelection)
              setVote(updated)
            }}
          />
        ) : (
          <div className="text-center py-4">
            <div
              className="font-serif text-2xl mb-2"
              style={{ fontFamily: "'Playfair Display', Georgia, serif", color: accent }}
            >
              {league.hostName || 'The host'} is choosing.
            </div>
            <div className="text-[#A0AEC0] text-xs">
              They're picking three potential shocks. You'll get to vote in a moment.
            </div>
          </div>
        )}
      </CardShell>
    )
  }

  // ── Phase: voting ─────────────────────────────────────────────────────────
  if (vote.phase === 'voting') {
    const tallies = voteTallies(vote)
    const already = hasVoted(vote, selfMemberId)
    const remaining = timeRemainingMs(vote)
    const totalVotes = Object.keys(vote.votes || {}).length
    const memberCount = league.members?.length || 1
    return (
      <CardShell accent={accent} label="Vote: mid-season shock">
        <div className="text-[#A0AEC0] text-xs mb-3 flex items-center justify-between">
          <span>{totalVotes}/{memberCount} votes cast · majority decides, otherwise {formatRemaining(remaining)}</span>
        </div>
        <div className="space-y-2">
          {vote.hostPicks.map(shockId => {
            const shock = getShock(shockId)
            if (!shock) return null
            const count = tallies[shockId] || 0
            const pct = memberCount > 0 ? (count / memberCount) * 100 : 0
            const color = categoryColor(shock.category)
            const myVote = vote.votes?.[selfMemberId] === shockId
            return (
              <button
                key={shockId}
                onClick={() => {
                  if (already) return
                  const updated = castVote(league.id, selfMemberId, shockId, league)
                  setVote(updated)
                }}
                disabled={already}
                className={`relative w-full text-left rounded-xl border p-3 transition-all overflow-hidden ${
                  myVote ? 'border-[#C8A84B]' : 'border-[#2D3748]'
                } ${already && !myVote ? 'opacity-60' : 'hover:border-[#C8A84B]/60'} ${
                  !already ? 'active:scale-[0.99]' : ''
                }`}
                style={{ backgroundColor: '#0D1220' }}
              >
                <div
                  className="absolute inset-y-0 left-0 transition-all"
                  style={{ width: `${pct}%`, backgroundColor: `${color}22` }}
                />
                <div className="relative z-10">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <div className="flex items-center gap-2 min-w-0">
                      <Pill color={color}>{shock.category}</Pill>
                      <span className="text-[#F7FAFC] font-semibold text-sm truncate">{shock.name}</span>
                    </div>
                    <span className="text-[11px] font-mono text-[#A0AEC0]">
                      {count} {count === 1 ? 'vote' : 'votes'}
                    </span>
                  </div>
                  <div className="text-[#A0AEC0] text-xs leading-relaxed">{shock.blurb}</div>
                  <div className="text-[10px] mt-1.5 font-mono" style={{ color }}>{shock.summary}</div>
                </div>
              </button>
            )
          })}
        </div>
        {already && (
          <div className="text-[10px] text-[#C8A84B]/60 uppercase tracking-widest mt-3 text-center">
            Vote locked in — waiting on the rest of the league
          </div>
        )}
      </CardShell>
    )
  }

  // ── Phase: resolved ───────────────────────────────────────────────────────
  if (vote.phase === 'resolved' && vote.winnerId) {
    const shock = getShock(vote.winnerId)
    if (!shock) return null
    const color = categoryColor(shock.category)
    return (
      <CardShell accent={color} label="The league voted">
        <div className="flex items-center gap-2 mb-2">
          <Pill color={color}>{shock.category}</Pill>
          <span className="text-[10px] text-[#C8A84B]/60 uppercase tracking-widest">Fires next session</span>
        </div>
        <div
          className="font-serif text-xl mb-2"
          style={{ fontFamily: "'Playfair Display', Georgia, serif", color: '#F7FAFC' }}
        >
          {shock.name}
        </div>
        <div className="text-[#A0AEC0] text-xs leading-relaxed mb-2">{shock.blurb}</div>
        <div className="text-[11px] font-mono mt-1" style={{ color }}>{shock.summary}</div>
      </CardShell>
    )
  }

  return null
}

function CardShell({ accent, label, children }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl bg-[#0D1220] border border-[#2D3748] p-4 sm:p-5"
      style={{ boxShadow: `inset 4px 0 0 ${accent}` }}
    >
      <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.3em] text-[#C8A84B]/60 mb-3">
        <span className="inline-block w-1.5 h-1.5 rounded-full animate-pulse" style={{ backgroundColor: accent }} />
        <span>{label}</span>
      </div>
      {children}
    </motion.div>
  )
}

function HostPickPanel({ accent, selection, onToggle, onConfirm }) {
  const ready = selection.length === 3
  return (
    <>
      <div className="text-[#A0AEC0] text-xs mb-3">
        Pick <span className="text-[#C8A84B] font-semibold">three</span> shocks for the league to vote on. Members will choose one.
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-4">
        {LEAGUE_SHOCKS.map(shock => {
          const picked = selection.includes(shock.id)
          const color = categoryColor(shock.category)
          const disabled = !picked && selection.length >= 3
          return (
            <button
              key={shock.id}
              onClick={() => onToggle(shock.id)}
              disabled={disabled}
              className={`text-left rounded-xl border p-3 transition-all ${
                picked ? 'border-[#C8A84B]' : 'border-[#2D3748] hover:border-[#C8A84B]/40'
              } ${disabled ? 'opacity-40 cursor-not-allowed' : 'active:scale-[0.98]'}`}
              style={{ backgroundColor: picked ? `${color}10` : '#0A0E1A' }}
            >
              <div className="flex items-center gap-2 mb-1">
                <Pill color={color}>{shock.category}</Pill>
                {picked && <span className="text-[10px] text-[#C8A84B] uppercase tracking-widest">Selected</span>}
              </div>
              <div className="text-[#F7FAFC] font-semibold text-sm mb-1">{shock.name}</div>
              <div className="text-[#A0AEC0] text-[11px] leading-snug mb-1">{shock.blurb}</div>
              <div className="text-[10px] font-mono" style={{ color }}>{shock.summary}</div>
            </button>
          )
        })}
      </div>
      <button
        onClick={onConfirm}
        disabled={!ready}
        className="w-full py-2.5 rounded-xl text-xs font-bold uppercase tracking-widest transition-all active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed"
        style={{
          backgroundColor: ready ? accent : '#1A1F2E',
          color: ready ? '#0A0E1A' : '#8899AA',
        }}
      >
        {ready ? 'Lock in these three options' : `Pick ${3 - selection.length} more`}
      </button>
    </>
  )
}
