/**
 * LeagueSetup.jsx — Create-league flow.
 */
import React, { useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { createLeague, getInviteUrl, saveLeague } from '../../engine/leagues.js'
import { LEAGUE_THEMES, DEFAULT_THEME_ID, getTheme } from '../../engine/leagueThemes.js'

export default function LeagueSetup({ onBack, onCreated }) {
  const currentYear = new Date().getFullYear()
  const [name, setName] = useState('')
  const [hostName, setHostName] = useState('')
  const [seasonYear, setSeasonYear] = useState(currentYear)
  const [maxPlayers, setMaxPlayers] = useState(25)
  const [scoreVisibility, setScoreVisibility] = useState('full')
  const [themeId, setThemeId] = useState(DEFAULT_THEME_ID)
  const [phase, setPhase] = useState('form') // 'form' | 'theme' | 'success'
  const [created, setCreated] = useState(null)
  const [copied, setCopied] = useState(false)

  const inviteUrl = useMemo(() => (created ? getInviteUrl(created) : ''), [created])
  const formValid = name.trim() && hostName.trim()

  const handleCreate = () => {
    if (!formValid) return
    const league = createLeague({
      name: name.trim(),
      hostName: hostName.trim(),
      seasonYear: Number(seasonYear),
      options: {
        maxPlayers: Number(maxPlayers),
        scoreVisibility,
        themeId,
      },
    })
    league.themeId = themeId
    league.selfMemberId = league.hostMemberId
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
          onClick={phase === 'theme' ? () => setPhase('form') : onBack}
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
                <div className="text-[10px] uppercase tracking-[0.4em] text-[#C8A84B]/50 mb-2">Host setup · Step 1 of 2</div>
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
                  onClick={() => formValid && setPhase('theme')}
                  disabled={!formValid}
                  className="w-full py-3 rounded-xl bg-[#C8A84B] hover:bg-[#E8C56B] text-[#0A0E1A] text-sm font-bold uppercase tracking-widest disabled:opacity-40 disabled:cursor-not-allowed active:scale-95 transition-all"
                >
                  Continue → Pick a theme
                </button>
              </div>
            </motion.div>
          )}

          {phase === 'theme' && (
            <motion.div
              key="theme"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
            >
              <div className="text-center mb-7">
                <div className="text-[10px] uppercase tracking-[0.4em] text-[#C8A84B]/50 mb-2">Host setup · Step 2 of 2</div>
                <h1
                  className="font-serif text-[#C8A84B] mb-2"
                  style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: 'clamp(1.8rem, 5.5vw, 2.6rem)' }}
                >
                  Pick a theme
                </h1>
                <p className="text-[#A0AEC0] text-xs sm:text-sm max-w-md mx-auto">
                  Themes shape the market your league plays in — which commodities lead, which events fire most.
                </p>
              </div>

              <div className="space-y-2.5 mb-5">
                {LEAGUE_THEMES.map(t => {
                  const selected = themeId === t.id
                  return (
                    <button
                      key={t.id}
                      onClick={() => setThemeId(t.id)}
                      className={`w-full text-left rounded-xl border p-4 transition-all active:scale-[0.99] ${
                        selected
                          ? 'bg-[#0D1220] border-[#C8A84B]'
                          : 'bg-[#0D1220] border-[#2D3748] hover:border-[#C8A84B]/40'
                      }`}
                      style={selected ? { boxShadow: `inset 4px 0 0 ${t.accent}` } : { boxShadow: `inset 3px 0 0 ${t.accent}55` }}
                    >
                      <div className="flex items-start justify-between gap-3 mb-1">
                        <div className="flex items-center gap-2">
                          <span
                            className="font-serif text-base"
                            style={{ fontFamily: "'Playfair Display', Georgia, serif", color: t.accent }}
                          >
                            {t.glyph}
                          </span>
                          <span
                            className="font-serif text-[#F7FAFC] text-lg"
                            style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
                          >
                            {t.name}
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-1 justify-end max-w-[55%]">
                          {t.starring.map(c => (
                            <span
                              key={c}
                              className="text-[9px] uppercase tracking-widest px-1.5 py-0.5 rounded border"
                              style={{ borderColor: `${t.accent}66`, color: t.accent }}
                            >
                              {c}
                            </span>
                          ))}
                        </div>
                      </div>
                      <div className="text-[#A0AEC0] text-xs leading-relaxed mb-1.5">{t.vibe}</div>
                      <div className="text-[10px] text-[#8899AA] italic">
                        e.g. <span className="text-[#C8A84B]/80">"{t.sampleHeadline}"</span>
                      </div>
                    </button>
                  )
                })}
              </div>

              <button
                onClick={handleCreate}
                disabled={!themeId}
                className="w-full py-3 rounded-xl bg-[#C8A84B] hover:bg-[#E8C56B] text-[#0A0E1A] text-sm font-bold uppercase tracking-widest disabled:opacity-40 disabled:cursor-not-allowed active:scale-95 transition-all"
              >
                Create League · {getTheme(themeId)?.name}
              </button>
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
              <div className="text-[#A0AEC0] text-sm mb-2">
                Season {created.seasonYear} · Code <span className="font-mono text-[#C8A84B]">{created.inviteCode}</span>
              </div>
              <div className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-widest px-2.5 py-1 rounded-full border mb-8"
                style={{ borderColor: `${getTheme(created.themeId).accent}66`, color: getTheme(created.themeId).accent }}
              >
                <span>{getTheme(created.themeId).glyph}</span>
                <span>{getTheme(created.themeId).name}</span>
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
