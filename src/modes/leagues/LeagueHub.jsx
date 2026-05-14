/**
 * LeagueHub.jsx — Entry point for the league system.
 * Lists existing leagues + lets the user create or join.
 */
import React, { useEffect, useMemo, useState, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  loadLeagues,
  relativeTime,
  setActiveLeague,
  currentLeagueStanding,
} from '../../engine/leagues.js'
import { getTheme } from '../../engine/leagueThemes.js'
import { loadProfile } from '../../state/playerProfile.js'
import LeagueSetup from './LeagueSetup.jsx'
import LeagueJoin from './LeagueJoin.jsx'
import LeagueLeaderboard from './LeagueLeaderboard.jsx'

function playerRankInLeague(league, playerName) {
  if (!league || !playerName) return null
  const standing = currentLeagueStanding(league)
  const me = standing.find(m => m.name === playerName)
  return me ? { position: me.position, total: standing.length } : null
}

export default function LeagueHub({ onExit, prefilledInvite }) {
  const [view, setView] = useState('hub') // 'hub' | 'create' | 'join' | 'leaderboard'
  const [leagues, setLeagues] = useState([])
  const [activeId, setActiveIdState] = useState(null)

  const playerName = useMemo(() => loadProfile()?.name || null, [])

  const refresh = useCallback(() => {
    setLeagues(loadLeagues())
  }, [])

  useEffect(() => {
    refresh()
    if (prefilledInvite) setView('join')
  }, [refresh, prefilledInvite])

  const openLeague = (id) => {
    setActiveLeague(id)
    setActiveIdState(id)
    setView('leaderboard')
  }

  if (view === 'create') {
    return (
      <LeagueSetup
        onBack={() => { setView('hub'); refresh() }}
        onCreated={(league) => { refresh(); openLeague(league.id) }}
      />
    )
  }
  if (view === 'join') {
    return (
      <LeagueJoin
        prefilled={prefilledInvite}
        onBack={() => { setView('hub'); refresh() }}
        onJoined={(league) => { refresh(); openLeague(league.id) }}
      />
    )
  }
  if (view === 'leaderboard' && activeId) {
    return (
      <LeagueLeaderboard
        leagueId={activeId}
        onExit={() => { setView('hub'); refresh() }}
      />
    )
  }

  return (
    <div className="min-h-screen bg-[#0A0E1A] text-[#F7FAFC]">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
        {/* Top bar */}
        <div className="flex items-center justify-between mb-8">
          <button
            onClick={onExit}
            className="text-[#8899AA] hover:text-[#C8A84B] text-sm transition-colors"
          >
            ← Back
          </button>
          <div className="text-[10px] uppercase tracking-[0.3em] text-[#C8A84B]/50">COmodex</div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="text-center mb-10"
        >
          <div className="text-[10px] uppercase tracking-[0.4em] text-[#C8A84B]/50 mb-2">Compete with friends</div>
          <h1
            className="font-serif text-[#C8A84B] mb-3"
            style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: 'clamp(2.2rem, 7vw, 3.4rem)', lineHeight: 1.1 }}
          >
            Leagues
          </h1>
          <p className="text-[#A0AEC0] text-sm max-w-md mx-auto">
            Same market, same season, real bragging rights. Create a league or join one with an invite link.
          </p>
        </motion.div>

        {/* CTAs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-10">
          <motion.button
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            onClick={() => setView('create')}
            className="group bg-[#0D1220] hover:bg-[#111827] border border-[#C8A84B]/30 hover:border-[#C8A84B] rounded-2xl p-6 text-left transition-all active:scale-[0.99]"
          >
            <div className="text-[10px] uppercase tracking-widest text-[#C8A84B]/60 mb-2">Host</div>
            <div
              className="font-serif text-[#C8A84B] text-2xl mb-1"
              style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
            >
              Create League
            </div>
            <div className="text-[#A0AEC0] text-xs">Set the rules. Invite your friends. Run the table.</div>
          </motion.button>

          <motion.button
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            onClick={() => setView('join')}
            className="group bg-[#0D1220] hover:bg-[#111827] border border-[#2D3748] hover:border-[#C8A84B]/40 rounded-2xl p-6 text-left transition-all active:scale-[0.99]"
          >
            <div className="text-[10px] uppercase tracking-widest text-[#8899AA] mb-2">Joiner</div>
            <div
              className="font-serif text-[#F7FAFC] text-2xl mb-1"
              style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
            >
              Join League
            </div>
            <div className="text-[#A0AEC0] text-xs">Got an invite link or 8-char code? Drop it in here.</div>
          </motion.button>
        </div>

        {/* My leagues */}
        <div className="mb-3 flex items-baseline justify-between">
          <div className="text-[10px] uppercase tracking-[0.3em] text-[#C8A84B]/60">My Leagues</div>
          <div className="text-[10px] text-[#8899AA]">{leagues.length} total</div>
        </div>

        <AnimatePresence mode="popLayout">
          {leagues.length === 0 ? (
            <motion.div
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="bg-[#0D1220] border border-dashed border-[#2D3748] rounded-2xl p-8 text-center"
            >
              <div className="text-[#C8A84B]/30 text-3xl mb-3 font-serif" style={{ fontFamily: "'Playfair Display', Georgia, serif" }}>♣</div>
              <div className="text-[#A0AEC0] text-sm mb-2">Create or join a league to compete with friends.</div>
              <div className="text-[#8899AA] text-xs leading-relaxed max-w-sm mx-auto">
                Hosting? You'll get a shareable invite link. Joining? Paste the link or 8-character code your host sent you.
              </div>
            </motion.div>
          ) : (
            <div className="space-y-2">
              {leagues.map((l, i) => {
                const rank = playerRankInLeague(l, playerName)
                const theme = getTheme(l.themeId || l.options?.themeId)
                return (
                  <motion.button
                    key={l.id}
                    layout
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ delay: i * 0.04 }}
                    onClick={() => openLeague(l.id)}
                    className="w-full bg-[#0D1220] hover:bg-[#111827] border border-[#2D3748] hover:border-[#C8A84B]/40 rounded-xl p-4 flex items-center justify-between text-left transition-all"
                    style={{ boxShadow: `inset 3px 0 0 ${theme.accent}` }}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 mb-0.5">
                        <span
                          className="font-serif text-[#F7FAFC] text-lg truncate"
                          style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
                        >
                          {l.name}
                        </span>
                        <span className="text-[10px] text-[#C8A84B]/70 uppercase tracking-widest">{l.seasonYear}</span>
                      </div>
                      <div className="text-[11px] text-[#8899AA] flex items-center gap-2 flex-wrap">
                        <span className="inline-flex items-center gap-1" style={{ color: theme.accent }}>
                          <span>{theme.glyph}</span>
                          <span className="uppercase tracking-widest text-[10px]">{theme.name}</span>
                        </span>
                        <span className="text-[#2D3748]">·</span>
                        <span>{l.members?.length || 1} {(l.members?.length || 1) === 1 ? 'member' : 'members'}</span>
                        <span className="text-[#2D3748]">·</span>
                        <span>{relativeTime(l.createdAt)}</span>
                      </div>
                    </div>
                    {rank && (
                      <div className="ml-3 mr-2 text-right">
                        <div className="text-[10px] uppercase tracking-widest text-[#8899AA]">Rank</div>
                        <div className="font-serif text-[#C8A84B] text-lg leading-none" style={{ fontFamily: "'Playfair Display', Georgia, serif" }}>
                          {rank.position}<span className="text-[#8899AA] text-xs">/{rank.total}</span>
                        </div>
                      </div>
                    )}
                    <span className="text-[#C8A84B]/50 text-lg ml-1">›</span>
                  </motion.button>
                )
              })}
            </div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}
