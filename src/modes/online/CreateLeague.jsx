// CreateLeague — extensive configurator with a Randomize escape hatch.
//
// The configurator is intentionally chunky (lots of knobs) but with sane
// defaults so a player can hit "Create" without touching anything.
// Random-generate picks a coherent preset from mockData.RANDOM_LEAGUE_PRESETS.
//
// Phase 2: this just hands the config back to OnlineCompetitiveMode which
// optimistically appends it to "your leagues." Phase 3 swaps for a
// Supabase insert + RLS-gated read.

import React, { useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ERAS } from '../../data/eras.js'
import { RUN_MODIFIERS } from '../../data/runModifiers.js'
import { COMMODITY_LIST, COMMODITY_GROUPS, commoditiesByGroup } from '../../engine/commodities.js'
import { FORMAT_LABEL } from '../competitions/scenarios/index.js'
import { RANDOM_LEAGUE_PRESETS } from './mockData.js'
import { createLeague as apiCreateLeague } from './leagueApi.js'
// Online Phase 6-1 — themed leagues (Sanctions World, Green Transition,
// Soft Commodities etc.). Engine lives in src/engine/leagueThemes.js.
import { LEAGUE_THEMES, DEFAULT_THEME_ID } from '../../engine/leagueThemes.js'
import { computeStrengthRating, readLeagueHistory } from '../../engine/leagueExtras.js'
import {
  gold, surface, text as ink, type as type_, cls, motion as mo,
} from '../../styles/tokens.js'

const FORMATS = [
  { id: 'standard',     name: 'Standard',        blurb: 'Highest equity at the end takes it.' },
  { id: 'all-in',       name: 'All-In',          blurb: 'One trade for the whole league. Pick your moment.' },
  { id: 'lms',          name: 'Last Man Standing', blurb: 'Bottom 10% eliminated each day.' },
  { id: 'pairs-week',   name: 'Pairs Week',      blurb: 'Every long must be paired with a short.' },
  { id: 'inverse-week', name: 'Inverse Week',    blurb: 'Lowest equity wins. Floor at $0.' },
  { id: 'speedrun',     name: 'Speedrun',        blurb: 'First to hit the target wins.' },
]

// OSM-style season lengths. Academic year runs to the following March
// (Sep→Mar); its day count is derived from the chosen kickoff date.
const DURATIONS = [
  { id: '4w',       label: '4 weeks',       weeks: 4,   blurb: 'A month of trading' },
  { id: '8w',       label: '8 weeks',       weeks: 8,   blurb: 'Half a term' },
  { id: '12w',      label: '12 weeks',      weeks: 12,  blurb: 'A full term' },
  { id: 'academic', label: 'Academic year', weeks: null, blurb: 'Sep → Mar' },
]

// Old daily lengths kept for testers only — behind the Advanced toggle.
const DURATIONS_ADVANCED = [
  { id: 'd1',  days: 1,  label: 'Sprint',      blurb: '1 day' },
  { id: 'd3',  days: 3,  label: 'Long weekend', blurb: '3 days' },
  { id: 'd7',  days: 7,  label: 'Week',        blurb: '7 days' },
  { id: 'd14', days: 14, label: 'Fortnight',   blurb: '14 days' },
  { id: 'd30', days: 30, label: 'Month',       blurb: '30 days' },
  { id: 'd90', days: 90, label: 'Season',      blurb: '90 days' },
]

const START_OPTIONS = [
  { id: 'now',    label: 'Now',         blurb: 'Kick off immediately' },
  { id: '24h',    label: 'In 24 hours', blurb: 'Give friends a day to join' },
  { id: '1w',     label: 'In 1 week',   blurb: 'A week to fill the roster' },
  { id: 'custom', label: 'Pick a date', blurb: 'Choose the exact kickoff' },
]

const ONE_DAY_MS = 24 * 60 * 60 * 1000

// Resolve the host's kickoff choice into a concrete Date.
function startDateFor(config) {
  const now = new Date()
  switch (config.start_id) {
    case 'now':    return now
    case '1w':     return new Date(now.getTime() + 7 * ONE_DAY_MS)
    case 'custom': return config.start_custom ? new Date(`${config.start_custom}T12:00:00`) : new Date(now.getTime() + ONE_DAY_MS)
    case '24h':
    default:       return new Date(now.getTime() + ONE_DAY_MS)
  }
}

// The next end-of-March strictly after `start` — the academic-year finish.
function academicEnd(start) {
  let end = new Date(start.getFullYear(), 2, 31, 18, 0, 0)  // 31 Mar
  if (end <= start) end = new Date(start.getFullYear() + 1, 2, 31, 18, 0, 0)
  return end
}

// Derive the concrete day count for whichever duration is selected.
function durationDaysFor(config, start) {
  if (config.duration_id === 'academic') {
    return Math.max(1, Math.round((academicEnd(start) - start) / ONE_DAY_MS))
  }
  const main = DURATIONS.find(d => d.id === config.duration_id)
  if (main && main.weeks) return main.weeks * 7
  const adv = DURATIONS_ADVANCED.find(d => d.id === config.duration_id)
  if (adv) return adv.days
  return 28
}

const SCORING = [
  { id: 'equity',       name: 'Final equity',            blurb: 'Standard. Most money at the end.' },
  { id: 'weekly_pnl',   name: 'Best weekly P&L',         blurb: 'Reward the hot streak, ignore the grind.' },
  { id: 'sharpe',       name: 'Best Sharpe',             blurb: 'Reward consistency. Big swings hurt.' },
  { id: 'lowest_drawdown', name: 'Lowest max drawdown',  blurb: 'Defensive league. Survival over alpha.' },
]

const STARTING_CASH = [
  { amount: 10_000,    label: '$10k',  blurb: 'Sharp elbows' },
  { amount: 50_000,    label: '$50k',  blurb: 'Standard' },
  { amount: 100_000,   label: '$100k', blurb: 'Roomy' },
  { amount: 1_000_000, label: '$1M',   blurb: 'Whale league' },
]

// Picker — segmented row of chip-pills. Used for format, duration, scoring, cash.
function Picker({ value, options, onChange, getKey = (o) => o.id, getLabel = (o) => o.name, columns = 2 }) {
  return (
    <div className={`grid gap-2`} style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
      {options.map(o => {
        const k = getKey(o)
        const active = value === k
        return (
          <button
            key={k}
            onClick={() => onChange(k)}
            className="text-left rounded-xl px-4 py-3 transition-all duration-200"
            style={{
              background: active ? gold.faint : surface.deep,
              border: `1px solid ${active ? gold.edge : surface.border}`,
              boxShadow: active ? `0 0 0 1px ${gold.edge} inset` : 'none',
            }}
          >
            <div
              style={{
                color: active ? gold.warm : ink.hi,
                fontSize: 14,
                fontWeight: 500,
              }}
            >
              {getLabel(o)}
            </div>
            {o.blurb && (
              <div className="mt-0.5 text-[11px]" style={{ color: ink.faint }}>
                {o.blurb}
              </div>
            )}
          </button>
        )
      })}
    </div>
  )
}

function ChipMulti({ values, options, onToggle, getKey = (o) => o.id, getLabel = (o) => o.name, getIcon }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map(o => {
        const k = getKey(o)
        const active = values.includes(k)
        const icon = getIcon ? getIcon(o) : null
        return (
          <button
            key={k}
            onClick={() => onToggle(k)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full transition-colors duration-200 text-[12px]"
            style={{
              background: active ? gold.faint : surface.deep,
              border: `1px solid ${active ? gold.edge : surface.border}`,
              color: active ? gold.warm : ink.body,
              fontWeight: active ? 600 : 400,
            }}
          >
            {icon && <span>{icon}</span>}
            <span>{getLabel(o)}</span>
          </button>
        )
      })}
    </div>
  )
}

function Section({ title, hint, children }) {
  return (
    <div
      className="rounded-2xl p-6"
      style={{
        background: surface.raised,
        border: `1px solid ${surface.borderHi}`,
      }}
    >
      <div className="flex items-baseline justify-between mb-4 flex-wrap gap-2">
        <h3
          style={{
            color: ink.hi,
            fontFamily: type_.serif,
            fontSize: 18,
            fontWeight: 500,
          }}
        >
          {title}
        </h3>
        {hint && (
          <span className="text-[12px]" style={{ color: ink.faint }}>
            {hint}
          </span>
        )}
      </div>
      {children}
    </div>
  )
}

// Coherent random — picks a preset, fills in name + invite code.
function rollRandomConfig() {
  const preset = RANDOM_LEAGUE_PRESETS[Math.floor(Math.random() * RANDOM_LEAGUE_PRESETS.length)]
  const adjectives = ['Sharp', 'Silent', 'Iron', 'Velvet', 'Midnight', 'Glass', 'Bonfire', 'Crystal']
  const nouns = ['Knives', 'Floor', 'Ledger', 'Tape', 'Pit', 'Run', 'Curve', 'Streak']
  const name = `${adjectives[Math.floor(Math.random() * adjectives.length)]} ${nouns[Math.floor(Math.random() * nouns.length)]}`
  const invite = Math.random().toString(36).slice(2, 8).toUpperCase()
  const advMatch = DURATIONS_ADVANCED.find(d => d.days === preset.duration_days)
  return {
    name,
    invite_code: invite,
    format: preset.format,
    duration_id: advMatch ? advMatch.id : '4w',
    start_id: '24h',
    start_custom: '',
    commodities: preset.commodities,
    era_id: preset.era,
    modifier_ids: preset.modifiers,
    scoring: 'equity',
    starting_cash: preset.starting_cash,
    privacy: 'private',
    twists: { shocks: true, mvp: true, digest: false, captain: false, handicap: false, blind: false, draft: false, transfer_window: false, pair_entries: false },
    blurb: preset.blurb,
  }
}

const DEFAULT_CONFIG = {
  name: '',
  invite_code: '',
  format: 'standard',
  duration_id: '4w',
  start_id: '24h',
  start_custom: '',
  commodities: ['CRUDE', 'BRENT', 'NATGAS', 'GOLD', 'COPPER'],
  era_id: ERAS[0].id,
  modifier_ids: [],
  scoring: 'equity',
  starting_cash: 50_000,
  privacy: 'private',
  twists: { shocks: true, mvp: true, digest: false },
  // Phase 6-1 — theme shapes the league's world (commodities in spotlight,
  // event bias, accent colour). Persists in config jsonb; consumed by
  // LeagueGameView for the header badge and (later) shock/digest pools.
  theme_id: DEFAULT_THEME_ID,
  blurb: '',
}

export default function CreateLeague({ onCancel, onCreate }) {
  const [config, setConfig] = useState(DEFAULT_CONFIG)
  const [tab, setTab] = useState('extensive')
  const [showAdvancedDurations, setShowAdvancedDurations] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState(null)

  const update = (patch) => setConfig(prev => ({ ...prev, ...patch }))
  const toggleArr = (key, value) => {
    setConfig(prev => {
      const arr = prev[key] || []
      return {
        ...prev,
        [key]: arr.includes(value) ? arr.filter(x => x !== value) : [...arr, value],
      }
    })
  }
  const toggleTwist = (key) => {
    setConfig(prev => ({
      ...prev,
      twists: { ...prev.twists, [key]: !prev.twists[key] },
    }))
  }

  function handleRandomize() {
    setConfig(rollRandomConfig())
    setTab('extensive')
  }

  async function handleCreate() {
    if (submitting) return
    const final = { ...config }
    if (!final.name?.trim()) final.name = 'New league'
    final.accent = gold.base
    // Resolve the duration/kickoff pickers into the concrete values the API
    // persists (duration_days column + start_at timestamp).
    const startDate = startDateFor(config)
    final.duration_days = durationDaysFor(config, startDate)
    final.start_at = startDate.toISOString()
    setSubmitting(true)
    setSubmitError(null)
    try {
      const created = await apiCreateLeague(final)
      onCreate(created)
    } catch (e) {
      setSubmitError(e.message || 'Could not create the league.')
      setSubmitting(false)
    }
  }

  const enabledCommodityCount = config.commodities.length
  const canSubmit = enabledCommodityCount >= 1 && config.name.trim().length > 0

  return (
    <div className={cls.page}>
      <div className="max-w-3xl mx-auto px-5 sm:px-8 py-8 sm:py-10">
        {/* Top nav */}
        <div className="flex items-center justify-between mb-8">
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

        {/* Hero + mode switch */}
        <motion.header {...mo.fadeUp} className="mb-8">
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
            Create a league
          </h1>
          <p
            style={{ color: ink.body, fontSize: 15, lineHeight: 1.55 }}
            className="max-w-xl"
          >
            Hand-craft every knob, or let the dice roll a coherent surprise.
          </p>

          {/* Mode toggle */}
          <div className="mt-6 inline-flex p-1 rounded-full" style={{ background: surface.deep, border: `1px solid ${surface.border}` }}>
            {['extensive', 'random'].map(t => {
              const active = tab === t
              return (
                <button
                  key={t}
                  onClick={() => {
                    setTab(t)
                    if (t === 'random') handleRandomize()
                  }}
                  className="px-5 py-2 rounded-full text-sm font-medium transition-all duration-200 capitalize"
                  style={{
                    background: active ? gold.base : 'transparent',
                    color: active ? surface.deep : ink.muted,
                  }}
                >
                  {t === 'extensive' ? 'Extensive' : 'Randomize'}
                </button>
              )
            })}
          </div>
        </motion.header>

        <div className="flex flex-col gap-5">
          {/* League name + invite code */}
          <Section title="Identity" hint="Players see this on the leaderboard">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <div className="text-[12px] font-medium mb-1.5" style={{ color: ink.muted }}>
                  League name
                </div>
                <input
                  type="text"
                  value={config.name}
                  onChange={e => update({ name: e.target.value })}
                  placeholder="e.g. The Maths Department"
                  className={cls.input}
                  style={{ fontFamily: type_.serif, fontSize: 15 }}
                />
              </div>
              <div>
                <div className="text-[12px] font-medium mb-1.5" style={{ color: ink.muted }}>
                  Invite code
                </div>
                <input
                  type="text"
                  value={config.invite_code}
                  onChange={e => update({ invite_code: e.target.value.toUpperCase().slice(0, 8) })}
                  placeholder="auto"
                  className={cls.input}
                  style={{ fontFamily: type_.mono, fontSize: 15, textTransform: 'uppercase', letterSpacing: '0.1em' }}
                />
              </div>
            </div>
          </Section>

          {/* Format */}
          <Section title="Format" hint="How winning is defined">
            <Picker
              value={config.format}
              options={FORMATS}
              onChange={v => update({ format: v })}
              columns={2}
            />
          </Section>

          {/* Phase 6-1 — Theme: shapes commodity spotlight + event bias */}
          <Section title="Theme" hint="What story does this league tell">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {LEAGUE_THEMES.map(t => {
                const active = config.theme_id === t.id
                return (
                  <button
                    key={t.id}
                    onClick={() => update({ theme_id: t.id })}
                    className="text-left rounded-xl p-4 transition-all"
                    style={{
                      background: active ? `${t.accent}1a` : '#0A0E1A',
                      border: `1px solid ${active ? t.accent : '#2D3748'}`,
                      boxShadow: active ? `0 0 0 1px ${t.accent}88 inset` : 'none',
                    }}
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <span style={{ color: t.accent, fontSize: 18, lineHeight: 1 }}>{t.glyph}</span>
                      <span
                        style={{
                          color: active ? t.accent : '#F7FAFC',
                          fontFamily: "'Playfair Display', Georgia, serif",
                          fontSize: 16,
                          fontWeight: 500,
                          letterSpacing: '-0.01em',
                        }}
                      >
                        {t.name}
                      </span>
                    </div>
                    <div style={{ color: '#8899AA', fontSize: 12, lineHeight: 1.4, marginBottom: 6 }}>
                      {t.vibe}
                    </div>
                    <div
                      style={{
                        color: '#A0AEC0',
                        fontSize: 11,
                        fontStyle: 'italic',
                        fontFamily: "'Playfair Display', serif",
                      }}
                    >
                      "{t.sampleHeadline}"
                    </div>
                  </button>
                )
              })}
            </div>
          </Section>

          {/* Season length */}
          <Section title="Season length" hint="How long the league runs">
            <Picker
              value={config.duration_id}
              options={DURATIONS}
              onChange={v => update({ duration_id: v })}
              getKey={(o) => o.id}
              getLabel={(o) => o.label}
              columns={2}
            />
            {config.duration_id === 'academic' && (
              <div
                className="mt-3 px-4 py-3 rounded-xl text-[12px]"
                style={{ background: surface.deep, color: ink.muted, border: `1px solid ${surface.border}`, fontFamily: type_.mono }}
              >
                Ends {academicEnd(startDateFor(config)).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}
                {' · '}
                {durationDaysFor(config, startDateFor(config))} days
              </div>
            )}
            <button
              onClick={() => setShowAdvancedDurations(v => !v)}
              className="mt-3 text-[12px] font-medium"
              style={{ color: ink.faint }}
            >
              {showAdvancedDurations ? '▾ Advanced (daily lengths)' : '▸ Advanced (daily lengths)'}
            </button>
            {showAdvancedDurations && (
              <div className="mt-2">
                <Picker
                  value={config.duration_id}
                  options={DURATIONS_ADVANCED}
                  onChange={v => update({ duration_id: v })}
                  getKey={(o) => o.id}
                  getLabel={(o) => `${o.label} · ${o.days}d`}
                  columns={3}
                />
              </div>
            )}
          </Section>

          {/* Kickoff */}
          <Section title="Kickoff" hint="When the season begins">
            <Picker
              value={config.start_id}
              options={START_OPTIONS}
              onChange={v => update({ start_id: v })}
              getKey={(o) => o.id}
              getLabel={(o) => o.label}
              columns={2}
            />
            {config.start_id === 'custom' && (
              <input
                type="date"
                value={config.start_custom}
                min={new Date().toISOString().slice(0, 10)}
                onChange={e => update({ start_custom: e.target.value })}
                className={cls.input}
                style={{ marginTop: 12, fontFamily: type_.mono, fontSize: 15 }}
              />
            )}
            <div className="mt-3 text-[12px]" style={{ color: ink.faint }}>
              You’ll still start the season by hand from the lobby — the roster locks then.
            </div>
          </Section>

          {/* Commodities */}
          <Section
            title="Commodities"
            hint={`${enabledCommodityCount} selected — at least 1`}
          >
            <div className="flex flex-wrap gap-2 mb-4">
              {COMMODITY_GROUPS.map(g => {
                const groupIds = commoditiesByGroup(g.id).map(c => c.id)
                const allOn = groupIds.every(id => config.commodities.includes(id))
                return (
                  <button
                    key={g.id}
                    onClick={() => {
                      // Toggle entire group on/off
                      setConfig(prev => {
                        const set = new Set(prev.commodities)
                        if (allOn) groupIds.forEach(id => set.delete(id))
                        else groupIds.forEach(id => set.add(id))
                        return { ...prev, commodities: Array.from(set) }
                      })
                    }}
                    className="px-3 py-1.5 rounded-full text-[12px] font-medium transition-colors"
                    style={{
                      background: allOn ? gold.faint : 'transparent',
                      border: `1px solid ${allOn ? gold.edge : surface.borderHi}`,
                      color: allOn ? gold.warm : ink.muted,
                    }}
                  >
                    {allOn ? `✓ ${g.label}` : `+ ${g.label}`}
                  </button>
                )
              })}
            </div>
            <div className="flex flex-wrap gap-1.5 max-h-48 overflow-y-auto pr-1" style={{ scrollbarWidth: 'thin' }}>
              {COMMODITY_LIST.map(c => {
                const active = config.commodities.includes(c.id)
                return (
                  <button
                    key={c.id}
                    onClick={() => toggleArr('commodities', c.id)}
                    className="px-2.5 py-1 rounded-md text-[11px] transition-colors"
                    style={{
                      background: active ? c.colour + '22' : surface.deep,
                      border: `1px solid ${active ? c.colour + '88' : surface.border}`,
                      color: active ? c.colour : ink.faint,
                      fontFamily: type_.mono,
                      fontWeight: active ? 600 : 400,
                    }}
                    title={c.name}
                  >
                    {c.symbol}
                  </button>
                )
              })}
            </div>
          </Section>

          {/* Era */}
          <Section title="Era" hint="Macro backdrop">
            <Picker
              value={config.era_id}
              options={ERAS}
              onChange={v => update({ era_id: v })}
              getLabel={(o) => `${o.icon} ${o.name}`}
              columns={2}
            />
            <div
              className="mt-3 px-4 py-3 rounded-xl text-[12px] italic"
              style={{
                background: surface.deep,
                color: ink.muted,
                border: `1px solid ${surface.border}`,
                fontFamily: type_.serif,
              }}
            >
              {(ERAS.find(e => e.id === config.era_id) || {}).vibe || ''}
            </div>
          </Section>

          {/* Modifiers */}
          <Section title="Modifiers" hint="Optional — make it harder, more fun">
            <ChipMulti
              values={config.modifier_ids}
              options={RUN_MODIFIERS}
              onToggle={v => toggleArr('modifier_ids', v)}
              getIcon={(o) => o.emoji}
            />
          </Section>

          {/* Scoring */}
          <Section title="Scoring rule" hint="What makes a winner">
            <Picker
              value={config.scoring}
              options={SCORING}
              onChange={v => update({ scoring: v })}
              columns={2}
            />
          </Section>

          {/* Starting cash */}
          <Section title="Starting cash">
            <Picker
              value={config.starting_cash}
              options={STARTING_CASH}
              onChange={v => update({ starting_cash: v })}
              getKey={(o) => o.amount}
              getLabel={(o) => o.label}
              columns={4}
            />
          </Section>

          {/* Twists */}
          <Section title="Twists" hint="Inherited from old Leagues mode">
            <div className="flex flex-col gap-3">
              {[
                { key: 'shocks', label: 'Mid-season shocks', blurb: 'Random macro events fire halfway through.' },
                { key: 'mvp', label: 'MVP awards', blurb: 'Hand out awards beyond #1 — best trade, biggest comeback, worst pick.' },
                { key: 'digest', label: 'Friday digest', blurb: 'Auto-published Power Rankings every Friday.' },
                // Online Batch 1 additions (F10/F19/F20). Stored in
                // twists.* so config jsonb stays one flat object.
                { key: 'captain', label: 'Captain pick (F10)', blurb: 'Each week, each player picks one commodity. 2× P&L on it. Public on Monday.' },
                { key: 'handicap', label: `Handicap (F19) · your rating ${Math.round(computeStrengthRating() * 100)}`, blurb: 'Strong players start with -10% equity, new players +10%. Keeps the race close.' },
                { key: 'blind', label: 'Blind league (F20)', blurb: 'P&L hidden until the end. You see positions, not who\'s winning.' },
                { key: 'draft', label: 'Pre-season draft (F13)', blurb: 'Members claim 3 commodities each before kickoff. Different starting hands, different stories.' },
                { key: 'transfer_window', label: 'Transfer window (F9)', blurb: '24-hour mid-season fee-free rebalance. Visible to all. Best for 30+ day leagues.' },
                { key: 'pair_entries', label: 'Pair entries (F18)', blurb: 'Allow two members to share one portfolio and one rank. Cooperative entry.' },
              ].map(t => (
                <button
                  key={t.key}
                  onClick={() => toggleTwist(t.key)}
                  className="flex items-start gap-3 px-4 py-3 rounded-xl text-left transition-colors"
                  style={{
                    background: config.twists[t.key] ? gold.faint : surface.deep,
                    border: `1px solid ${config.twists[t.key] ? gold.edge : surface.border}`,
                  }}
                >
                  <div
                    className="w-10 h-6 rounded-full shrink-0 transition-colors"
                    style={{
                      background: config.twists[t.key] ? gold.base : surface.borderHi,
                      position: 'relative',
                    }}
                  >
                    <div
                      className="absolute top-0.5 w-5 h-5 rounded-full transition-all"
                      style={{
                        background: '#fff',
                        left: config.twists[t.key] ? 'calc(100% - 22px)' : 2,
                      }}
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div style={{ color: ink.hi, fontSize: 14, fontWeight: 500 }}>
                      {t.label}
                    </div>
                    <div className="text-[12px] mt-0.5" style={{ color: ink.muted }}>
                      {t.blurb}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </Section>

          {/* Error banner */}
          {submitError && (
            <div
              className="rounded-xl px-4 py-3 text-[13px]"
              style={{
                background: 'rgba(252,129,129,0.10)',
                border: '1px solid rgba(252,129,129,0.35)',
                color: '#FEB2B2',
              }}
            >
              {submitError}
            </div>
          )}

          {/* CTA bar */}
          <div className="flex gap-3 mt-3">
            <button
              onClick={onCancel}
              disabled={submitting}
              className={cls.ctaQuiet + ' flex-1'}
            >
              Cancel
            </button>
            <motion.button
              onClick={handleCreate}
              disabled={!canSubmit || submitting}
              whileHover={canSubmit && !submitting ? { scale: 1.01 } : {}}
              whileTap={canSubmit && !submitting ? { scale: 0.97 } : {}}
              className={cls.ctaPrimary + ' flex-[2]'}
              style={{ fontSize: 16, paddingTop: 16, paddingBottom: 16 }}
            >
              {submitting ? 'Creating…' : 'Create league'}
            </motion.button>
          </div>
        </div>
      </div>
    </div>
  )
}
