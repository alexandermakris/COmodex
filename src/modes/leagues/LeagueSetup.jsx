/**
 * LeagueSetup.jsx — Create-league flow.
 */
import React, { useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { createLeague, getInviteUrl, saveLeague } from '../../engine/leagues.js'

export default function LeagueSetup({ onBack, onCreated }) {
  const currentYear = new Date().getFullYear()
  const [name, setName] = useState('')
  const [hostName, setHostName] = useState('')
  const [seasonYear, setSeasonYear] = useState(currentYear)
  const [maxPlayers, setMaxPlayers] = useState(25)
  const [scoreVisibility, setScoreVisibility] = useState('full')
  const [phase, setPhase] = useState('form') // 'form' | 'success'
  const [created, setCreated] = useState(null)
  const [copied, setCopied] = useState(false)

  const inviteUrl = useMemo(() => (created ? getInviteUrl(created) : ''), [created])

  const handleCreate = () => {
    if (!name.trim() || !hostName.trim()) return
    const league = createLeague({
      name: name.trim(),
      hostName: hostName.trim(),
      seasonYear: Number(seasonYear),
      options: {
        maxPlayers: Number(maxPlayers),
        scoreVisibility,
      },
    })
    league.selfMemberId = league.hostMemberId // host's local member ID
    saveLeague(league)
    setCreated(league)
    setPhase('success')
  }

  const handleCopy = async () => {
    if (!inviteUrl) return
    try {
      await navigator.clipboard.writeText(inviteUrl)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      window.prompt('Copy invite link:', inviteUrl)
    }
  }

  const yearOptions = [currentYear - 1, currentYear, currentYear + 1]

  return (
    <div className="min-h-screen bg-[#0A0E1A] text-[#F7FAFC]">
      <div className="max-w-xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
        <button
          onClick={onBack}
          className="text-[#8899AA] hover:text-[#C8A84B] text-sm mb-6 transition-colors"
        >
          ← Back
        </button>

        <AnimatePresence mode="wait">
          {phase === 'form' && (
            <motion.div
              key="form"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
            >
              <div className="text-center mb-8">
                <div className="text-[10px] uppercase tracking-[0.4em] text-[#C8A84B]/50 mb-2">Host setup</div>
                <h1
                  className="font-serif text-[#C8A84B]"
                  style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: 'clamp(1.8rem, 5.5vw, 2.6rem)' }}
                >
                  Create League
                </h1>
              </div>

              <div className="bg-[#0D1220] border border-[#C8A84B]/20 rounded-2xl p-5 sm:p-6 space-y-5">
                <Field label="League name">
                  <input
                    value={name}
                    onChange={e => setName(e.target.value)}
                    placeholder="e.g. Exeter Trading Society"
                    maxLength={50}
                    className="w-full bg-[#111827] border border-[#2D3748] focus:border-[#C8A84B]/60 rounded-xl px-4 py-3 text-[#F7FAFC] text-sm outline-none transition-colors"
                    autoFocus
                  />
                </Field>

                <Field label="Your name (host)">
                  <input
                    value={hostName}
                    onChange={e => setHostName(e.target.value)}
                    placeholder="Enter your name"
                    maxLength={30}
                    className="w-full bg-[#111827] border border-[#2D3748] focus:border-[#C8A84B]/60 rounded-xl px-4 py-3 text-[#F7FAFC] text-sm outline-none transition-colors"
                  />
                </Field>

                <div className="grid grid-cols-2 gap-3">
                  <Field label="Season year">
                    <select
                      value={seasonYear}
                      onChange={e => setSeasonYear(e.target.value)}
                      className="w-full bg-[#111827] border border-[#2D3748] focus:border-[#C8A84B]/60 rounded-xl px-3 py-3 text-[#F7FAFC] text-sm outline-none transition-colors"
                    >
                      {yearOptions.map(y => <option key={y} value={y}>{y}</option>)}
                    </select>
                  </Field>
                  <Field label="Max players">
                    <select
                      value={maxPlayers}
                      onChange={e => setMaxPlayers(e.target.value)}
                      className="w-full bg-[#111827] border border-[#2D3748] focus:border-[#C8A84B]/60 rounded-xl px-3 py-3 text-[#F7FAFC] text-sm outline-none transition-colors"
                    >
                      {[10, 15, 20, 25, 30, 40, 50].map(n => <option key={n} value={n}>{n}</option>)}
                    </select>
                  </Field>
                </div>

                <Field label="Score visibility">
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { v: 'full', label: 'Full' },
                      { v: 'equity-only', label: 'Equity' },
                      { v: 'rank-only', label: 'Rank' },
                    ].map(opt => (
                      <button
                        key={opt.v}
                        onClick={() => setScoreVisibility(opt.v)}
                        className={`py-2.5 rounded-xl text-xs uppercase tracking-widest border transition-colors ${
                          scoreVisibility === opt.v
                            ? 'bg-[#C8A84B]/15 border-[#C8A84B] text-[#C8A84B]'
                            : 'bg-[#111827] border-[#2D3748] text-[#8899AA] hover:border-[#C8A84B]/40'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </Field>

                <button
                  onClick={handleCreate}
                  disabled={!name.trim() || !hostName.trim()}
                  className="w-full py-3 rounded-xl bg-[#C8A84B] hover:bg-[#E8C56B] text-[#0A0E1A] text-sm font-bold uppercase tracking-widest disabled:opacity-40 disabled:cursor-not-allowed active:scale-95 transition-all"
                >
                  Create League
                </button>
              </div>
            </motion.div>
          )}

          {phase === 'success' && created && (
            <motion.div
              key="success"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="text-center"
            >
              <div className="text-[10px] uppercase tracking-[0.4em] text-[#C8A84B]/50 mb-2">League created</div>
              <h1
                className="font-serif text-[#C8A84B] mb-1"
                style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: 'clamp(1.8rem, 5.5vw, 2.6rem)' }}
              >
                {created.name}
              </h1>
              <div className="text-[#A0AEC0] text-sm mb-8">
                Season {created.seasonYear} · Code <span className="font-mono text-[#C8A84B]">{created.inviteCode}</span>
              </div>

              <div className="bg-[#0D1220] border border-[#C8A84B]/30 rounded-2xl p-5 mb-4 text-left">
                <div className="text-[10px] uppercase tracking-widest text-[#C8A84B]/60 mb-2">Invite link</div>
                <div className="bg-[#111827] border border-[#2D3748] rounded-xl px-3 py-2.5 font-mono text-[11px] text-[#A0AEC0] break-all mb-3">
                  {inviteUrl}
                </div>
                <button
                  onClick={handleCopy}
                  className="w-full py-2.5 rounded-xl border border-[#C8A84B]/40 hover:border-[#C8A84B] bg-[#C8A84B]/10 hover:bg-[#C8A84B]/20 text-[#C8A84B] text-sm font-semibold transition-all active:scale-95"
                >
                  {copied ? '✓ Copied!' : 'Copy invite link'}
                </button>
              </div>

              <div className="text-[#8899AA] text-xs leading-relaxed mb-6 px-4">
                Send this link to friends. Anyone who opens it will be prompted to join the league.
              </div>

              <button
                onClick={() => onCreated && onCreated(created)}
                className="w-full py-3 rounded-xl bg-[#C8A84B] hover:bg-[#E8C56B] text-[#0A0E1A] text-sm font-bold uppercase tracking-widest active:scale-95 transition-all"
              >
                Open League
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}

function Field({ label, children }) {
  return (
    <label className="block">
      <div className="text-[10px] text-[#8899AA] uppercase tracking-widest mb-2">{label}</div>
      {children}
    </label>
  )
}
