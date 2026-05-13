/**
 * LeagueJoin.jsx — Join an existing league via invite link or 8-char code.
 */
import React, { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  parseInviteUrl,
  leagueFromInvite,
  saveLeague,
  loadLeague,
} from '../../engine/leagues.js'

export default function LeagueJoin({ onBack, onJoined, prefilled }) {
  const [input, setInput] = useState(prefilled || '')
  const [preview, setPreview] = useState(null)
  const [error, setError] = useState('')
  const [playerName, setPlayerName] = useState('')

  useEffect(() => {
    if (prefilled) handleCheck(prefilled)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prefilled])

  const handleCheck = (raw) => {
    setError('')
    const value = (raw ?? input).trim()
    if (!value) {
      setError('Paste an invite link or code')
      setPreview(null)
      return
    }
    const invite = parseInviteUrl(value)
    if (!invite) {
      setError('Not a valid COmodex invite. Double-check the link or code.')
      setPreview(null)
      return
    }
    setPreview(invite)
  }

  const handleJoin = () => {
    if (!preview || !playerName.trim()) return
    // If we already have this league locally, just add ourselves as a member.
    const existing = loadLeague(preview.id)
    let league
    if (existing) {
      const newMember = {
        id: (typeof crypto !== 'undefined' && crypto.randomUUID) ? crypto.randomUUID() : `${Date.now()}`,
        name: playerName.trim(),
        isHost: false,
        joinedAt: Date.now(),
        equity: 50_000,
        pnl: 0,
        pnlPct: 0,
        daysPlayed: 0,
        rankLabel: 'Intern',
        lastUpdated: Date.now(),
      }
      // Avoid duplicate name
      const dup = existing.members.find(m => m.name.toLowerCase() === newMember.name.toLowerCase())
      if (!dup) {
        existing.members = [...existing.members, newMember]
        existing.selfMemberId = newMember.id
      } else {
        existing.selfMemberId = dup.id
      }
      saveLeague(existing)
      league = existing
    } else {
      league = leagueFromInvite(preview, playerName.trim())
      saveLeague(league)
    }
    onJoined && onJoined(league)
  }

  return (
    <div className="min-h-screen bg-[#0A0E1A] text-[#F7FAFC]">
      <div className="max-w-xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
        <button
          onClick={onBack}
          className="text-[#8899AA] hover:text-[#C8A84B] text-sm mb-6 transition-colors"
        >
          ← Back
        </button>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div className="text-center mb-8">
            <div className="text-[10px] uppercase tracking-[0.4em] text-[#C8A84B]/50 mb-2">Join a league</div>
            <h1
              className="font-serif text-[#C8A84B]"
              style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: 'clamp(1.8rem, 5.5vw, 2.6rem)' }}
            >
              Join League
            </h1>
          </div>

          <div className="bg-[#0D1220] border border-[#C8A84B]/20 rounded-2xl p-5 sm:p-6 space-y-5">
            <label className="block">
              <div className="text-[10px] text-[#8899AA] uppercase tracking-widest mb-2">Invite link or 8-character code</div>
              <textarea
                value={input}
                onChange={e => { setInput(e.target.value); setPreview(null); setError('') }}
                onBlur={() => handleCheck()}
                placeholder="https://... or ABCD1234"
                rows={3}
                className="w-full bg-[#111827] border border-[#2D3748] focus:border-[#C8A84B]/60 rounded-xl px-4 py-3 text-[#F7FAFC] text-sm outline-none transition-colors font-mono"
              />
            </label>

            {!preview && (
              <button
                onClick={() => handleCheck()}
                className="w-full py-2.5 rounded-xl border border-[#C8A84B]/40 hover:border-[#C8A84B] text-[#C8A84B] text-sm font-semibold transition-all active:scale-95"
              >
                Check invite
              </button>
            )}

            {error && <div className="text-red-400 text-xs">{error}</div>}

            <AnimatePresence>
              {preview && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="bg-[#111827] border border-[#C8A84B]/30 rounded-xl p-4 space-y-3"
                >
                  <div className="text-[10px] uppercase tracking-widest text-[#C8A84B]/60">League preview</div>
                  <div>
                    <div
                      className="font-serif text-[#F7FAFC] text-xl"
                      style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
                    >
                      {preview.name}
                    </div>
                    <div className="text-[11px] text-[#8899AA] mt-1">
                      Hosted by <span className="text-[#C8A84B]">{preview.hostName}</span> · Season {preview.seasonYear}
                    </div>
                    <div className="text-[10px] text-[#8899AA]/70 mt-1">
                      Code: <span className="font-mono text-[#A0AEC0]">{preview.inviteCode}</span>
                      {preview.options?.maxPlayers ? ` · Max ${preview.options.maxPlayers}` : ''}
                    </div>
                  </div>

                  <label className="block pt-2 border-t border-[#2D3748]">
                    <div className="text-[10px] text-[#8899AA] uppercase tracking-widest mb-2">Your player name</div>
                    <input
                      value={playerName}
                      onChange={e => setPlayerName(e.target.value)}
                      placeholder="Enter your name"
                      maxLength={30}
                      autoFocus
                      className="w-full bg-[#0D1220] border border-[#2D3748] focus:border-[#C8A84B]/60 rounded-xl px-3 py-2.5 text-[#F7FAFC] text-sm outline-none transition-colors"
                    />
                  </label>

                  <button
                    onClick={handleJoin}
                    disabled={!playerName.trim()}
                    className="w-full py-3 rounded-xl bg-[#C8A84B] hover:bg-[#E8C56B] text-[#0A0E1A] text-sm font-bold uppercase tracking-widest disabled:opacity-40 disabled:cursor-not-allowed active:scale-95 transition-all"
                  >
                    Join League
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="text-[#8899AA] text-xs text-center mt-6 leading-relaxed">
            Don't have an invite? Ask your host for the link or 8-character code.
          </div>
        </motion.div>
      </div>
    </div>
  )
}
