// JoinLeague — paste invite code → preview league → join.
//
// Phase 2: validates against mock data (always returns a fake league
// preview after a 400ms "lookup" delay). Phase 3 swaps for a Supabase
// select on `leagues` where invite_code matches and the row's privacy
// allows the requesting user to see it.

import React, { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { fmtUSD } from '../../utils/format.js'
import { FORMAT_LABEL } from '../competitions/scenarios/index.js'
import { ERAS } from '../../data/eras.js'
import { lookupLeagueByCode, joinLeagueByCode } from './leagueApi.js'
import {
  gold, surface, text as ink, type as type_, cls, motion as mo,
} from '../../styles/tokens.js'

export default function JoinLeague({ onCancel, onJoin, initialCode = '' }) {
  const [code, setCode] = useState(initialCode.toUpperCase().slice(0, 8))
  const [busy, setBusy] = useState(false)
  const [joining, setJoining] = useState(false)
  const [preview, setPreview] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    const normalized = initialCode.toUpperCase().slice(0, 8)
    if (normalized) setCode(normalized)
  }, [initialCode])

  async function handleLookup() {
    if (busy) return
    setBusy(true)
    setError(null)
    try {
      const league = await lookupLeagueByCode(code.trim().toUpperCase())
      setPreview(league)
    } catch (e) {
      setError(e.message)
      setPreview(null)
    } finally {
      setBusy(false)
    }
  }

  async function handleJoin() {
    if (!preview || joining) return
    setJoining(true)
    setError(null)
    try {
      const joined = await joinLeagueByCode(preview.invite_code)
      onJoin(joined)
    } catch (e) {
      setError(e.message || 'Could not join the league.')
      setJoining(false)
    }
  }

  function handleKey(e) {
    if (e.key === 'Enter' && code.trim().length >= 4) handleLookup()
  }

  const era = preview && (ERAS.find(e => e.id === preview.era_id) || null)
  // OSM model: once a live league's start moment has passed, its roster is
  // locked. The server rejects the join too — this just spares the round-trip.
  const started = !!(preview && preview.status === 'live' && preview.start_at && new Date(preview.start_at) <= new Date())

  return (
    <div className={cls.page}>
      <div className="max-w-xl mx-auto px-5 sm:px-8 py-8 sm:py-12">
        {/* Top nav */}
        <div className="flex items-center justify-between mb-10">
          <motion.button
            onClick={onCancel}
            whileHover={{ x: -3 }}
            className="text-[14px] font-medium flex items-center gap-2"
            style={{ color: ink.muted }}
            onMouseEnter={e => (e.currentTarget.style.color = gold.warm)}
            onMouseLeave={e => (e.currentTarget.style.color = ink.muted)}
          >
            <span>←</span> Online competitive
          </motion.button>
          <div className={cls.ceremonialLabel}>COmodex</div>
        </div>

        {/* Hero */}
        <motion.header {...mo.fadeUp} className="mb-10">
          <h1
            className="mb-3"
            style={{
              color: gold.base,
              fontFamily: type_.serif,
              fontSize: 'clamp(2rem, 5vw, 2.8rem)',
              fontWeight: 500,
              lineHeight: 1.05,
              letterSpacing: '-0.02em',
            }}
          >
            Join a league
          </h1>
          <p style={{ color: ink.body, fontSize: 15, lineHeight: 1.55 }}>
            Got an invite code from a friend? Paste it. We'll show you the
            league before you commit.
          </p>
        </motion.header>

        {/* Code entry */}
        <motion.div
          {...mo.fadeUp}
          transition={{ ...mo.fadeUp.transition, delay: 0.1 }}
          className="rounded-2xl p-6 mb-5"
          style={{
            background: surface.raised,
            border: `1px solid ${surface.borderHi}`,
          }}
        >
          <div className="text-[12px] font-medium mb-2" style={{ color: ink.muted }}>
            Invite code
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={code}
              onChange={e => {
                setCode(e.target.value.toUpperCase().slice(0, 8))
                setError(null)
                setPreview(null)
              }}
              onKeyDown={handleKey}
              placeholder="ABC123"
              className={cls.input}
              style={{
                fontFamily: type_.mono,
                fontSize: 24,
                fontWeight: 600,
                letterSpacing: '0.18em',
                textAlign: 'center',
                textTransform: 'uppercase',
                padding: '14px 16px',
              }}
              autoFocus
            />
            <button
              onClick={handleLookup}
              disabled={busy || code.length < 4}
              className={cls.ctaSecondary}
              style={{ paddingLeft: 22, paddingRight: 22 }}
            >
              {busy ? 'Looking…' : 'Look up'}
            </button>
          </div>
          {error && (
            <div className="mt-3 text-[13px]" style={{ color: '#FC8181' }}>
              {error}
            </div>
          )}
        </motion.div>

        {/* Preview */}
        <AnimatePresence>
          {preview && (
            <motion.div
              key={preview.id}
              initial={{ opacity: 0, y: 12, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.97 }}
              transition={{ type: 'spring', stiffness: 280, damping: 24 }}
              className="rounded-2xl p-6 mb-5"
              style={{
                background: `linear-gradient(165deg, ${surface.warm} 0%, ${surface.raised} 100%)`,
                border: `1px solid ${preview.accent}66`,
                boxShadow: `0 16px 40px -20px ${preview.accent}33`,
              }}
            >
              <div
                className="mb-2"
                style={{
                  color: preview.accent,
                  fontSize: 11,
                  letterSpacing: '0.32em',
                  textTransform: 'uppercase',
                  fontWeight: 500,
                }}
              >
                {preview.created_by_name}'s league
              </div>
              <h2
                className="mb-5"
                style={{
                  color: ink.hi,
                  fontFamily: type_.serif,
                  fontSize: 'clamp(1.6rem, 4vw, 2.2rem)',
                  fontWeight: 500,
                  lineHeight: 1.1,
                  letterSpacing: '-0.01em',
                }}
              >
                {preview.name}
              </h2>

              <div className="grid grid-cols-2 gap-4 mb-5">
                <PreviewStat label="Format" value={FORMAT_LABEL[preview.format]} />
                <PreviewStat label="Duration" value={`${preview.duration_days} days`} />
                <PreviewStat label="Members" value={`${preview.members} so far`} />
                <PreviewStat label="Starting cash" value={fmtUSD(preview.starting_cash, { decimals: 0 })} />
                {era && (
                  <div className="col-span-2 rounded-xl px-4 py-3" style={{ background: surface.deep, border: `1px solid ${surface.border}` }}>
                    <div className="text-[11px] mb-0.5" style={{ color: ink.faint }}>
                      Era
                    </div>
                    <div style={{ color: ink.hi, fontSize: 14, fontWeight: 500 }}>
                      {era.icon} {era.name}
                    </div>
                    <div className="text-[12px] mt-1 italic" style={{ color: ink.muted, fontFamily: type_.serif }}>
                      {era.vibe}
                    </div>
                  </div>
                )}
              </div>

              {started && (
                <div
                  className="rounded-xl px-4 py-3 mb-4 text-[13px]"
                  style={{
                    background: 'rgba(252,129,129,0.10)',
                    border: '1px solid rgba(252,129,129,0.35)',
                    color: '#FEB2B2',
                  }}
                >
                  This league has already started — its roster is locked.
                </div>
              )}
              <motion.button
                onClick={handleJoin}
                disabled={joining || started}
                whileHover={joining || started ? {} : { scale: 1.01 }}
                whileTap={joining || started ? {} : { scale: 0.97 }}
                className={cls.ctaPrimary + ' w-full'}
                style={{ fontSize: 16, paddingTop: 16, paddingBottom: 16 }}
              >
                {started ? 'Roster locked' : joining ? 'Joining…' : 'Join this league'}
              </motion.button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}

function PreviewStat({ label, value }) {
  return (
    <div className="rounded-xl px-4 py-3" style={{ background: surface.deep, border: `1px solid ${surface.border}` }}>
      <div className="text-[11px] mb-0.5" style={{ color: ink.faint }}>
        {label}
      </div>
      <div style={{ color: ink.hi, fontSize: 16, fontWeight: 600, fontFamily: type_.mono }}>
        {value}
      </div>
    </div>
  )
}
