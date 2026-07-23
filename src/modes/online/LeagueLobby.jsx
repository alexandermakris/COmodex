// LeagueLobby — pre-season holding screen (OSM model).
//
// A league sits here (status='lobby') until its host starts the season.
// While in lobby the market clock does not tick and nobody can trade —
// LeagueGameView short-circuits to this screen instead of mounting the
// trading engine. Members can join via invite code right up until kickoff.
//
//   • Host  → sees the roster fill in real time + a "Start season" button.
//   • Guest → sees the roster + a "waiting for the host" note.

import React, { useCallback, useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { fmtUSD } from '../../utils/format.js'
import { FORMAT_LABEL } from '../competitions/scenarios/index.js'
import { listLeagueMembers, subscribeToLeagueMembers } from './leagueGameApi.js'
import { startLeague } from './leagueApi.js'
import {
  gold, surface, text as ink, type as type_, cls, motion as mo,
} from '../../styles/tokens.js'

function fmtStartAt(iso) {
  if (!iso) return null
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return null
  return d.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })
    + ' · ' + d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
}

export default function LeagueLobby({ league, membership, onExit, onStarted }) {
  const [members, setMembers] = useState([])
  const [loaded, setLoaded] = useState(false)
  const [starting, setStarting] = useState(false)
  const [error, setError] = useState(null)

  const isHost = membership.user_id === league.created_by
  const startingCash = league.config?.starting_cash || 50_000
  const plannedStart = fmtStartAt(league.start_at)

  const refresh = useCallback(async () => {
    try {
      const rows = await listLeagueMembers(league.id)
      setMembers(rows)
      setLoaded(true)
    } catch (e) {
      console.warn('[LeagueLobby] refresh failed', e)
    }
  }, [league.id])

  useEffect(() => { refresh() }, [refresh])

  useEffect(() => {
    const channel = subscribeToLeagueMembers(league.id, () => { refresh() })
    return () => { try { channel.unsubscribe() } catch {} }
  }, [league.id, refresh])

  async function handleStart() {
    if (starting) return
    setStarting(true)
    setError(null)
    try {
      await startLeague(league.id)
      onStarted()
    } catch (e) {
      setError(e.message || 'Could not start the season.')
      setStarting(false)
    }
  }

  return (
    <div className={cls.page}>
      <div className="max-w-2xl mx-auto px-5 sm:px-8 py-8 sm:py-12">
        {/* Top nav */}
        <div className="flex items-center justify-between mb-10">
          <motion.button
            onClick={onExit}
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
        <motion.header {...mo.fadeUp} className="mb-8">
          <div
            className="mb-3 inline-flex items-center gap-2 px-2.5 py-1 rounded-full"
            style={{
              color: gold.warm,
              background: gold.faint,
              border: `1px solid ${gold.edge}`,
              fontSize: 11,
              letterSpacing: '0.16em',
              textTransform: 'uppercase',
              fontFamily: type_.mono,
            }}
          >
            <span
              className="w-1.5 h-1.5 rounded-full"
              style={{ background: gold.warm }}
            />
            Lobby · not started
          </div>
          <h1
            className="mb-3 flex flex-wrap items-baseline gap-3"
            style={{
              color: gold.base,
              fontFamily: type_.serif,
              fontSize: 'clamp(2rem, 5vw, 2.8rem)',
              fontWeight: 500,
              lineHeight: 1.05,
              letterSpacing: '-0.02em',
            }}
          >
            {league.name}
            <span
              className="px-2 py-0.5 rounded-full text-[11px] font-medium"
              style={{
                color: gold.warm,
                background: gold.faint,
                border: `1px solid ${gold.edge}`,
                letterSpacing: '0.04em',
              }}
            >
              {FORMAT_LABEL[league.format] || league.format}
            </span>
          </h1>
          <p style={{ color: ink.body, fontSize: 15, lineHeight: 1.55 }} className="max-w-xl">
            {isHost
              ? 'Your league is waiting in the lobby. Share the invite code, then start the season when everyone’s in — the roster locks the moment you kick off.'
              : 'This league hasn’t started yet. Sit tight — the host kicks off the season and the market clock starts then.'}
          </p>
        </motion.header>

        {/* Meta strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
          <MetaStat label="Members" value={loaded ? String(members.length) : '—'} />
          <MetaStat label="Duration" value={`${league.duration_days}d`} />
          <MetaStat label="Starting cash" value={fmtUSD(startingCash, { decimals: 0 })} />
          <MetaStat label="Planned start" value={plannedStart || 'On host'} />
        </div>

        {/* Roster */}
        <div
          className="rounded-2xl overflow-hidden mb-6"
          style={{ background: surface.raised, border: `1px solid ${surface.borderHi}` }}
        >
          <div className="px-5 py-4" style={{ borderBottom: `1px solid ${surface.border}` }}>
            <h3 style={{ color: ink.hi, fontFamily: type_.serif, fontSize: 18, fontWeight: 500 }}>
              Who’s in
            </h3>
          </div>
          {!loaded ? (
            <div className="px-5 py-8 text-center text-[13px]" style={{ color: ink.faint, fontStyle: 'italic' }}>
              Loading roster…
            </div>
          ) : (
            <div>
              {members.map((m) => {
                const rowIsHost = m.user_id === league.created_by
                const rowIsMe = m.user_id === membership.user_id
                return (
                  <div
                    key={m.user_id}
                    className="flex items-center gap-3 px-5 py-3"
                    style={{ borderBottom: `1px solid ${surface.border}` }}
                  >
                    <div
                      className="truncate flex-1"
                      style={{ color: ink.body, fontSize: 14, fontFamily: type_.serif }}
                    >
                      {m.display_name}
                    </div>
                    {rowIsMe && <Tag label="You" />}
                    {rowIsHost && <Tag label="🏛️ Host" />}
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Invite code */}
        {league.invite_code && (
          <div
            className="rounded-2xl px-5 py-4 mb-6"
            style={{ background: surface.raised, border: `1px solid ${surface.border}` }}
          >
            <div className="text-[11px] mb-1.5 font-medium" style={{ color: ink.muted }}>
              Invite code — share to fill the roster
            </div>
            <div
              className="px-3 py-2 rounded-lg tabular-nums text-center"
              style={{
                background: surface.deep,
                color: ink.hi,
                fontFamily: type_.mono,
                fontSize: 20,
                fontWeight: 700,
                letterSpacing: '0.18em',
                border: `1px solid ${surface.border}`,
              }}
            >
              {league.invite_code}
            </div>
          </div>
        )}

        {error && (
          <div
            className="rounded-xl px-4 py-3 text-[13px] mb-4"
            style={{
              background: 'rgba(252,129,129,0.10)',
              border: '1px solid rgba(252,129,129,0.35)',
              color: '#FEB2B2',
            }}
          >
            {error}
          </div>
        )}

        {/* CTA */}
        {isHost ? (
          <motion.button
            onClick={handleStart}
            disabled={starting}
            whileHover={starting ? {} : { scale: 1.01 }}
            whileTap={starting ? {} : { scale: 0.97 }}
            className={cls.ctaPrimary + ' w-full'}
            style={{ fontSize: 16, paddingTop: 16, paddingBottom: 16 }}
          >
            {starting ? 'Starting…' : 'Start season'}
          </motion.button>
        ) : (
          <div
            className="rounded-xl px-4 py-4 text-center text-[14px]"
            style={{
              background: surface.raised,
              border: `1px solid ${surface.borderHi}`,
              color: ink.muted,
              fontStyle: 'italic',
              fontFamily: type_.serif,
            }}
          >
            Waiting for the host to start the season.
          </div>
        )}
      </div>
    </div>
  )
}

function MetaStat({ label, value }) {
  return (
    <div className="rounded-xl px-4 py-3" style={{ background: surface.deep, border: `1px solid ${surface.border}` }}>
      <div className="text-[11px] mb-0.5" style={{ color: ink.faint }}>
        {label}
      </div>
      <div style={{ color: ink.hi, fontSize: 15, fontWeight: 600, fontFamily: type_.mono }}>
        {value}
      </div>
    </div>
  )
}

function Tag({ label }) {
  return (
    <span
      className="text-[10px] px-1.5 py-0.5 rounded-full shrink-0"
      style={{
        color: gold.warm,
        background: gold.faint,
        border: `1px solid ${gold.edge}`,
        letterSpacing: '0.06em',
        textTransform: 'uppercase',
        fontFamily: type_.mono,
      }}
    >
      {label}
    </span>
  )
}
