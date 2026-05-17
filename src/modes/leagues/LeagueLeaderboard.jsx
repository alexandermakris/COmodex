/**
 * LeagueLeaderboard.jsx — Live leaderboard for a league.
 */
import React, { useEffect, useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  loadLeague,
  saveLeague,
  deleteLeague,
  setActiveLeague,
  currentLeagueStanding,
  getInviteUrl,
  exportScoreString,
  importScoreString,
  relativeTime,
  LEAGUE_SCORE_PREFIX,
} from '../../engine/leagues.js'
import { getTheme } from '../../engine/leagueThemes.js'
import { loadProfile } from '../../state/playerProfile.js'
import CharacterAvatar from '../../components/shared/CharacterAvatar.jsx'
import LeagueReveal from './LeagueReveal.jsx'
import PowerRankings from './PowerRankings.jsx'
import MidSeasonShock from './MidSeasonShock.jsx'
import SeasonAwards from './SeasonAwards.jsx'
import { midpointReached, loadShockVote } from '../../engine/leagueShocks.js'
import { seasonEnded } from '../../engine/leagueAwards.js'

function MemberAvatar({ member, isMe, profile, size = 32 }) {
  // Show the player's profile avatar for the self row; everyone else gets a styled initials disc.
  if (isMe && profile?.appearance) {
    return <CharacterAvatar appearance={profile.appearance} style={profile.style} size={size} />
  }
  const initials = (member.name || '·').trim().split(/\s+/).slice(0, 2).map(w => w[0] || '').join('').toUpperCase() || '·'
  return (
    <div
      className="rounded-full bg-[#1A1F2E] border border-[#2D3748] flex items-center justify-center font-serif text-[#A0AEC0]"
      style={{ width: size, height: size, fontSize: Math.round(size * 0.36), fontFamily: "'Playfair Display', Georgia, serif" }}
    >
      {initials}
    </div>
  )
}

function fmtUSD(n) {
  if (typeof n !== 'number' || !Number.isFinite(n)) return '$0'
  return `$${Math.round(n).toLocaleString('en-US')}`
}

function MedalDot({ position }) {
  if (position === 1) return <span className="text-[#FFD700] font-bold">①</span>
  if (position === 2) return <span className="text-[#C0C0C0] font-bold">②</span>
  if (position === 3) return <span className="text-[#CD7F32] font-bold">③</span>
  return <span className="text-[#8899AA] font-mono text-xs">{position}</span>
}

export default function LeagueLeaderboard({ leagueId, onExit }) {
  const [league, setLeague] = useState(() => loadLeague(leagueId))
  const [showMenu, setShowMenu] = useState(false)
  const [showInviteModal, setShowInviteModal] = useState(false)
  const [showAddScore, setShowAddScore] = useState(false)
  const [showReveal, setShowReveal] = useState(false)
  const [showPower, setShowPower] = useState(false)
  const [toast, setToast] = useState('')

  if (showReveal && leagueId) {
    return <LeagueReveal leagueId={leagueId} onExit={() => setShowReveal(false)} />
  }
  if (showPower && leagueId) {
    return <PowerRankings leagueId={leagueId} onExit={() => setShowPower(false)} />
  }

  // Pin this league as active globally so Competition.jsx picks it up.
  useEffect(() => {
    if (leagueId) setActiveLeague(leagueId)
  }, [leagueId])

  // On mount + on storage events, refresh — Competition mode writes scores via the
  // `${LEAGUE_SCORE_PREFIX}${leagueId}` slot.
  useEffect(() => {
    const refresh = () => {
      const fresh = loadLeague(leagueId)
      if (fresh) {
        // Pull any auto-exported score and merge into self member.
        try {
          const raw = localStorage.getItem(LEAGUE_SCORE_PREFIX + leagueId)
          if (raw) {
            const score = JSON.parse(raw)
            const idx = fresh.members.findIndex(m =>
              m.id === fresh.selfMemberId ||
              (score.player && m.name.toLowerCase() === String(score.player).toLowerCase())
            )
            if (idx >= 0 && score.lastUpdated && score.lastUpdated > (fresh.members[idx].lastUpdated || 0)) {
              fresh.members[idx] = { ...fresh.members[idx], ...score }
              saveLeague(fresh)
            }
          }
        } catch {}
        setLeague(fresh)
      }
    }
    refresh()
    const onStorage = (e) => { if (!e.key || e.key.includes('commodex')) refresh() }
    window.addEventListener('storage', onStorage)
    const interval = setInterval(refresh, 4000)
    return () => {
      window.removeEventListener('storage', onStorage)
      clearInterval(interval)
    }
  }, [leagueId])

  const standing = useMemo(() => currentLeagueStanding(league), [league])
  const profile = useMemo(() => loadProfile(), [])

  const showToast = (msg) => {
    setToast(msg)
    setTimeout(() => setToast(''), 2500)
  }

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

  const inviteUrl = getInviteUrl(league)
  const isHost = league.selfMemberId === league.hostMemberId ||
                 league.members.find(m => m.id === league.selfMemberId)?.isHost
  const onlySelf = league.members.length <= 1
  const theme = getTheme(league.themeId || league.options?.themeId)

  const handleSubmitScore = async () => {
    // Read latest competition state from localStorage
    let state = null
    try {
      const raw = localStorage.getItem('commodex_competition_career')
      if (raw) state = JSON.parse(raw)
      else {
        // Fallback to season-keyed competition save
        const yearKey = `commodex_competition_${league.seasonYear}`
        const raw2 = localStorage.getItem(yearKey)
        if (raw2) state = JSON.parse(raw2)
      }
    } catch {}

    const me = league.members.find(m => m.id === league.selfMemberId) || league.members[0]
    const playerName = me?.name || 'Anon'

    if (!state) {
      // Fall back to current member data
      state = {
        cash: me?.equity || 50_000,
        positions: [],
        prices: {},
        initialCash: 50_000,
        dayIndex: 365 + (me?.daysPlayed || 0),
        daysPlayed: me?.daysPlayed || 0,
        name: playerName,
      }
    }
    const str = exportScoreString(state, league, playerName)
    try {
      await navigator.clipboard.writeText(str)
      showToast('Score copied to clipboard')
    } catch {
      window.prompt('Copy your score:', str)
    }
  }

  const handleDelete = () => {
    if (!confirm(`Delete league "${league.name}"? This cannot be undone.`)) return
    deleteLeague(league.id)
    onExit && onExit()
  }

  const handleLeave = () => {
    if (!confirm(`Leave league "${league.name}"?`)) return
    const updated = {
      ...league,
      members: league.members.filter(m => m.id !== league.selfMemberId),
    }
    saveLeague(updated)
    onExit && onExit()
  }

  return (
    <div className="min-h-screen bg-[#0A0E1A] text-[#F7FAFC]">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
        {/* Header */}
        <div className="flex items-start justify-between mb-6">
          <button
            onClick={onExit}
            className="text-[#8899AA] hover:text-[#C8A84B] text-sm transition-colors"
          >
            ← Back
          </button>
          <div className="relative">
            <button
              onClick={() => setShowMenu(s => !s)}
              className="text-[#8899AA] hover:text-[#C8A84B] text-xl leading-none px-2 transition-colors"
              title="Options"
            >
              ⋯
            </button>
            <AnimatePresence>
              {showMenu && (
                <motion.div
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="absolute right-0 top-8 bg-[#0D1220] border border-[#2D3748] rounded-xl shadow-2xl py-1 min-w-[180px] z-30"
                >
                  <button
                    onClick={() => { setShowMenu(false); handleLeave() }}
                    className="w-full text-left px-4 py-2 text-sm text-[#A0AEC0] hover:bg-[#111827] hover:text-[#F7FAFC]"
                  >
                    Leave league
                  </button>
                  {isHost && (
                    <button
                      onClick={() => { setShowMenu(false); handleDelete() }}
                      className="w-full text-left px-4 py-2 text-sm text-red-400 hover:bg-[#111827]"
                    >
                      Delete league
                    </button>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6 rounded-2xl bg-[#0D1220] border border-[#2D3748] p-4 sm:p-5"
          style={{ boxShadow: `inset 4px 0 0 ${theme.accent}` }}
        >
          <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.4em] text-[#C8A84B]/50 mb-1">
            <span>Leaderboard</span>
            <span className="text-[#2D3748]">·</span>
            <span className="inline-flex items-center gap-1" style={{ color: theme.accent }}>
              <span>{theme.glyph}</span>
              <span>{theme.name}</span>
            </span>
          </div>
          <div className="flex items-baseline justify-between gap-3 flex-wrap">
            <h1
              className="font-serif text-[#C8A84B]"
              style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: 'clamp(1.8rem, 5.5vw, 2.6rem)', lineHeight: 1.1 }}
            >
              {league.name}
            </h1>
            <div className="text-[11px] text-[#8899AA]">
              Season {league.seasonYear} · {league.members.length} {league.members.length === 1 ? 'member' : 'members'}
            </div>
          </div>
          <div className="text-[11px] text-[#8899AA] mt-1 italic">{theme.vibe}</div>
          <div className="text-[11px] text-[#8899AA] mt-1">
            Code: <span className="font-mono text-[#A0AEC0]">{league.inviteCode}</span> · Hosted by {league.hostName}
          </div>
        </motion.div>

        {/* Season-end awards — only rendered after the calendar season ends. */}
        <SeasonAwardsSlot league={league} />

        {/* Mid-season shock card — only rendered after the league has hit
            its midpoint. The local player's state is the source of truth
            for "have we hit the midpoint" because all members are date-locked. */}
        <ShockCardSlot league={league} />

        {/* Action buttons */}
        <div className="flex flex-wrap gap-2 mb-6">
          <button
            onClick={() => setShowInviteModal(true)}
            className="px-4 py-2 rounded-xl border border-[#C8A84B]/40 hover:border-[#C8A84B] text-[#C8A84B] text-xs font-semibold transition-all active:scale-95"
          >
            Invite friends
          </button>
          <button
            onClick={handleSubmitScore}
            className="px-4 py-2 rounded-xl bg-[#C8A84B]/10 hover:bg-[#C8A84B]/20 border border-[#C8A84B]/40 text-[#C8A84B] text-xs font-semibold transition-all active:scale-95"
          >
            Submit my score
          </button>
          <button
            onClick={() => setShowReveal(true)}
            className="px-4 py-2 rounded-xl border text-xs font-semibold transition-all active:scale-95"
            style={{ borderColor: `${theme.accent}66`, color: theme.accent, backgroundColor: `${theme.accent}10` }}
            title="Weekly Friday reveal"
          >
            <span className="mr-1">{theme.glyph}</span>
            Weekly reveal
          </button>
          <button
            onClick={() => setShowPower(true)}
            className="px-4 py-2 rounded-xl border text-xs font-semibold transition-all active:scale-95"
            style={{ borderColor: `${theme.accent}66`, color: theme.accent, backgroundColor: `${theme.accent}10` }}
            title="Sunday power rankings"
          >
            Power Rankings
          </button>
          <button
            onClick={() => setShowAddScore(true)}
            className="px-4 py-2 rounded-xl bg-[#111827] hover:bg-[#0D1220] border border-[#2D3748] hover:border-[#C8A84B]/40 text-[#A0AEC0] text-xs font-semibold transition-all active:scale-95"
          >
            Add friend's score
          </button>
        </div>

        {/* Leaderboard rows */}
        {onlySelf ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="bg-[#0D1220] border border-dashed border-[#C8A84B]/30 rounded-2xl p-8 text-center"
          >
            <div className="text-[#C8A84B]/40 text-3xl mb-3 font-serif" style={{ fontFamily: "'Playfair Display', Georgia, serif" }}>♛</div>
            <div className="text-[#F7FAFC] text-base font-semibold mb-2">You're the only one here.</div>
            <div className="text-[#A0AEC0] text-xs mb-5 max-w-sm mx-auto leading-relaxed">
              Share the invite link with your friends so they can join the league and compete on the same market.
            </div>
            <button
              onClick={() => setShowInviteModal(true)}
              className="px-5 py-2.5 rounded-xl bg-[#C8A84B] hover:bg-[#E8C56B] text-[#0A0E1A] text-xs font-bold uppercase tracking-widest active:scale-95 transition-all"
            >
              Share invite link
            </button>
          </motion.div>
        ) : (
          <div className="bg-[#0D1220] border border-[#2D3748] rounded-2xl overflow-hidden">
            {/* Header row (md+) */}
            <div className="hidden md:grid grid-cols-[60px_44px_1fr_140px_120px_140px] gap-3 px-4 py-3 border-b border-[#2D3748] text-[10px] uppercase tracking-widest text-[#8899AA]">
              <div></div>
              <div></div>
              <div>Trader</div>
              <div className="text-right">Equity</div>
              <div className="text-right">P&L %</div>
              <div className="text-right">Updated</div>
            </div>

            {standing.map((m, i) => {
              const isMe = m.id === league.selfMemberId
              return (
                <motion.div
                  key={m.id}
                  layout
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.03 }}
                  className={`px-4 py-3 border-b border-[#1C2333] last:border-b-0 ${
                    isMe ? 'bg-[#C8A84B]/5' : ''
                  }`}
                >
                  {/* Mobile layout */}
                  <div className="md:hidden flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-7 text-center"><MedalDot position={m.position} /></div>
                      <MemberAvatar member={m} isMe={isMe} profile={profile} size={36} />
                      <div className="min-w-0">
                        <div className={`text-sm truncate ${isMe ? 'text-[#C8A84B] font-semibold' : 'text-[#F7FAFC]'}`}>
                          {m.name}{m.isHost && <span className="ml-1 text-[9px] text-[#C8A84B]/60 uppercase tracking-widest">Host</span>}
                        </div>
                        <div className="text-[10px] text-[#8899AA]">
                          {m.daysPlayed || 0}d played · {relativeTime(m.lastUpdated)}
                        </div>
                      </div>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <div className="font-mono text-sm text-[#F7FAFC]">{fmtUSD(m.equity)}</div>
                      <div className={`font-mono text-[10px] ${m.pnlPct >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                        {m.pnlPct >= 0 ? '+' : ''}{Number(m.pnlPct || 0).toFixed(1)}%
                      </div>
                    </div>
                  </div>

                  {/* md+ layout */}
                  <div className="hidden md:grid grid-cols-[60px_44px_1fr_140px_120px_140px] gap-3 items-center">
                    <div className="text-center"><MedalDot position={m.position} /></div>
                    <MemberAvatar member={m} isMe={isMe} profile={profile} size={40} />
                    <div className="min-w-0">
                      <div className={`text-sm truncate ${isMe ? 'text-[#C8A84B] font-semibold' : 'text-[#F7FAFC]'}`}>
                        {m.name}
                        {m.isHost && <span className="ml-2 text-[9px] text-[#C8A84B]/60 uppercase tracking-widest">Host</span>}
                        {isMe && <span className="ml-2 text-[9px] text-[#C8A84B] uppercase tracking-widest">You</span>}
                      </div>
                      <div className="text-[10px] text-[#8899AA]">{m.daysPlayed || 0} days played</div>
                    </div>
                    <div className="font-mono text-sm text-right text-[#F7FAFC]">{fmtUSD(m.equity)}</div>
                    <div className={`font-mono text-xs text-right ${m.pnlPct >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                      {m.pnlPct >= 0 ? '+' : ''}{Number(m.pnlPct || 0).toFixed(1)}%
                    </div>
                    <div className="text-[11px] text-[#8899AA] text-right">{relativeTime(m.lastUpdated)}</div>
                  </div>
                </motion.div>
              )
            })}
          </div>
        )}
      </div>

      {/* Invite modal */}
      <AnimatePresence>
        {showInviteModal && (
          <Modal onClose={() => setShowInviteModal(false)} title="Invite friends">
            <div className="text-[#A0AEC0] text-xs mb-3">Share this link or 8-character code:</div>
            <div className="bg-[#111827] border border-[#2D3748] rounded-xl px-3 py-2.5 font-mono text-[11px] text-[#A0AEC0] break-all mb-3">
              {inviteUrl}
            </div>
            <div className="bg-[#111827] border border-[#2D3748] rounded-xl px-3 py-2.5 text-center font-mono text-[#C8A84B] tracking-[0.3em] mb-4">
              {league.inviteCode}
            </div>
            <button
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(inviteUrl)
                  showToast('Invite link copied')
                  setShowInviteModal(false)
                } catch {
                  window.prompt('Copy invite link:', inviteUrl)
                }
              }}
              className="w-full py-2.5 rounded-xl bg-[#C8A84B] hover:bg-[#E8C56B] text-[#0A0E1A] text-xs font-bold uppercase tracking-widest active:scale-95 transition-all"
            >
              Copy invite link
            </button>
          </Modal>
        )}
      </AnimatePresence>

      {/* Add friend score modal */}
      <AnimatePresence>
        {showAddScore && (
          <AddScoreModal
            league={league}
            onClose={() => setShowAddScore(false)}
            onAdded={(updated, who) => {
              setLeague(updated)
              setShowAddScore(false)
              showToast(`Added ${who}'s score`)
            }}
          />
        )}
      </AnimatePresence>

      {/* Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-[#0D1220] border border-[#C8A84B]/40 text-[#C8A84B] text-xs px-4 py-2.5 rounded-xl shadow-2xl z-50"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function SeasonAwardsSlot({ league }) {
  const [show, setShow] = useState(false)
  useEffect(() => {
    const check = () => {
      try {
        const raw = localStorage.getItem(`commodex_league_career__${league.id}`)
        if (!raw) return
        const career = JSON.parse(raw)
        if (seasonEnded(career)) setShow(true)
      } catch {}
    }
    check()
    const id = setInterval(check, 10000)
    return () => clearInterval(id)
  }, [league.id])
  if (!show) return null
  return <SeasonAwards league={league} />
}

function ShockCardSlot({ league }) {
  // Read the local player's career state from the per-league save and check
  // whether the league has reached its mid-season midpoint. We also surface
  // the card eagerly once a vote object exists (host has started picking)
  // so members see the shock card the instant the host begins.
  const [show, setShow] = useState(false)
  useEffect(() => {
    const check = () => {
      const vote = loadShockVote(league.id)
      if (vote) { setShow(true); return }
      try {
        const raw = localStorage.getItem(`commodex_league_career__${league.id}`)
        if (!raw) return
        const career = JSON.parse(raw)
        if (midpointReached(career, league)) setShow(true)
      } catch {}
    }
    check()
    const id = setInterval(check, 5000)
    return () => clearInterval(id)
  }, [league.id])

  if (!show) return null

  const isHost = league.selfMemberId === league.hostMemberId ||
                 league.members.find(m => m.id === league.selfMemberId)?.isHost
  const selfMemberId = league.selfMemberId ||
                       league.members.find(m => m.isHost && league.selfMemberId === undefined)?.id ||
                       league.members[0]?.id
  const theme = getTheme(league.themeId || league.options?.themeId)
  return (
    <div className="mb-6">
      <MidSeasonShock
        league={league}
        isHost={isHost}
        selfMemberId={selfMemberId}
        accent={theme.accent}
      />
    </div>
  )
}

function Modal({ onClose, title, children }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        onClick={e => e.stopPropagation()}
        className="w-full max-w-md bg-[#0D1220] border border-[#C8A84B]/30 rounded-2xl p-5"
      >
        <div className="flex items-center justify-between mb-4">
          <div
            className="font-serif text-[#C8A84B] text-lg"
            style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
          >
            {title}
          </div>
          <button onClick={onClose} className="text-[#8899AA] hover:text-[#F7FAFC]">✕</button>
        </div>
        {children}
      </motion.div>
    </motion.div>
  )
}

function AddScoreModal({ league, onClose, onAdded }) {
  const [text, setText] = useState('')
  const [error, setError] = useState('')

  const handleAdd = () => {
    setError('')
    const result = importScoreString(text, league)
    if (!result.ok) {
      setError(result.error)
      return
    }
    onAdded(result.league, result.player)
  }

  return (
    <Modal onClose={onClose} title="Add friend's score">
      <div className="text-[#A0AEC0] text-xs mb-3">
        Paste the score string your friend copied from their game.
      </div>
      <textarea
        value={text}
        onChange={e => { setText(e.target.value); setError('') }}
        placeholder="COMODEX-LEAGUE:..."
        rows={4}
        className="w-full bg-[#111827] border border-[#2D3748] focus:border-[#C8A84B]/60 rounded-xl px-3 py-2.5 text-[#F7FAFC] text-xs outline-none transition-colors font-mono mb-3"
        autoFocus
      />
      {error && <div className="text-red-400 text-xs mb-3">{error}</div>}
      <button
        onClick={handleAdd}
        disabled={!text.trim()}
        className="w-full py-2.5 rounded-xl bg-[#C8A84B] hover:bg-[#E8C56B] text-[#0A0E1A] text-xs font-bold uppercase tracking-widest disabled:opacity-40 disabled:cursor-not-allowed active:scale-95 transition-all"
      >
        Verify and add
      </button>
    </Modal>
  )
}
