import React, { useMemo, useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { gold, type as type_ } from '../styles/tokens.js'
import { ARCHETYPES } from '../data/archetypes.js'
import { RUN_MODIFIERS, totalScoreMultiplier } from '../data/runModifiers.js'
import { ERAS, randomEraId } from '../data/eras.js'
import {
  loadMeta,
  getUnlockedItems,
  getCurrentTierInfo,
  unlockRequirementFor
} from '../engine/metaProgression.js'

// Roguelite pre-run setup screen.
// Props: onBegin({ archetypeId, modifierIds, cityId }), onBack()

// Only modifiers with engine hooks actually connected are selectable.
// Verified against the wiring-status header in src/data/runModifiers.js —
// compliance_watch (partial) and solo_desk (unwired) stay hidden until wired.
const WIRED_MODIFIER_IDS = ['bear_market', 'fast_markets', 'iron_stomach', 'tight_book']
const SELECTABLE_MODIFIERS = RUN_MODIFIERS.filter(m => WIRED_MODIFIER_IDS.includes(m.id))
export default function RunSetup({ onBegin, onBack }) {
  const [meta, setMeta] = useState(() => loadMeta())
  useEffect(() => { setMeta(loadMeta()) }, [])

  const unlocks = useMemo(() => getUnlockedItems(meta), [meta])
  const tierInfo = useMemo(() => getCurrentTierInfo(meta), [meta])

  const [archetypeId, setArchetypeId] = useState(unlocks.archetypes[0] || 'instinct')
  const [cityId, setCityId] = useState(unlocks.cities[0] || 'LONDON')
  const [modifierIds, setModifierIds] = useState([])
  // null = "Surprise me" (era rolled in newCareer)
  const [eraId, setEraId] = useState(null)

  const ALL_CITIES = [
    { id: 'LONDON', name: 'London', flag: 'GB', tagline: 'The City. Tradition. Whisky.' },
    { id: 'GENEVA', name: 'Geneva', flag: 'CH', tagline: 'Discreet. Surgical. Lake views.' },
    { id: 'SINGAPORE', name: 'Singapore', flag: 'SG', tagline: 'East-meets-West. Always-on.' },
    { id: 'HOUSTON', name: 'Houston', flag: 'US', tagline: 'Crude country. Old money, new oil.' },
    { id: 'DUBAI', name: 'Dubai', flag: 'AE', tagline: 'No tax. No mercy.' }
  ]

  const scoreMul = useMemo(() => totalScoreMultiplier(modifierIds), [modifierIds])

  const archetype = ARCHETYPES.find(a => a.id === archetypeId)

  const toggleMod = (id) => {
    setModifierIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id])
  }

  // Surface 3 hidden run goals based on config
  const runGoals = useMemo(() => buildRunGoals(archetypeId, cityId, modifierIds), [archetypeId, cityId, modifierIds])

  const canBegin = !!archetypeId && !!cityId && unlocks.archetypes.includes(archetypeId) && unlocks.cities.includes(cityId)

  return (
    <div className="min-h-screen w-full" style={{ background: '#0A0E1A', color: '#E5E7EB' }}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <button
            onClick={onBack}
            className="text-xs uppercase tracking-widest opacity-60 hover:opacity-100"
          >
            ← Back
          </button>
          <div className="text-xs uppercase tracking-widest" style={{ color: '#C8A84B' }}>
            Career Roguelite
          </div>
        </div>

        <h1
          className="text-5xl sm:text-6xl mb-2"
          style={{ fontFamily: "'Playfair Display', Georgia, serif", color: '#F4ECD8' }}
        >
          New Run
        </h1>
        <p className="text-sm opacity-60 mb-8">
          Pick your archetype. Pick your city. Optionally tilt the table. One life. One career.
        </p>

        {/* Meta strip */}
        <MetaStrip meta={meta} tierInfo={tierInfo} />

        {/* Archetype */}
        <Section title="Archetype" subtitle="Who are you walking onto the desk as?">
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
            {ARCHETYPES.map(a => {
              const unlocked = unlocks.archetypes.includes(a.id)
              const selected = archetypeId === a.id
              const req = unlockRequirementFor('archetypes', a.id)
              return (
                <button
                  key={a.id}
                  onClick={() => unlocked && setArchetypeId(a.id)}
                  disabled={!unlocked}
                  className="text-left p-3 rounded-lg border transition-all"
                  style={{
                    background: selected ? '#161B22' : '#0D1220',
                    borderColor: selected ? '#C8A84B' : '#2D3748',
                    opacity: unlocked ? 1 : 0.4,
                    cursor: unlocked ? 'pointer' : 'not-allowed'
                  }}
                >
                  <div className="text-3xl mb-1">{a.emoji}</div>
                  <div className="text-sm font-semibold" style={{ color: selected ? '#C8A84B' : '#E5E7EB' }}>{a.name}</div>
                  <div className="text-[11px] opacity-60 mt-1 leading-snug">{a.tagline}</div>
                  {!unlocked && (
                    <div className="text-[10px] mt-2 uppercase tracking-wider flex items-center gap-1" style={{ color: '#C8A84B' }}>
                      <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></svg>
                      {req} pts
                    </div>
                  )}
                </button>
              )
            })}
          </div>

          {/* Expanded archetype detail */}
          <AnimatePresence mode="wait">
            {archetype && (
              <motion.div
                key={archetype.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                className="mt-4 p-4 rounded-lg border"
                style={{ background: '#111827', borderColor: '#2D3748' }}
              >
                <div className="flex items-start gap-4">
                  <div className="text-5xl">{archetype.emoji}</div>
                  <div className="flex-1">
                    <div
                      className="text-xl"
                      style={{ fontFamily: "'Playfair Display', Georgia, serif", color: '#F4ECD8' }}
                    >
                      {archetype.name}
                    </div>
                    <div className="text-xs italic opacity-70 mb-2">{archetype.tagline}</div>
                    <div className="text-sm opacity-90 leading-relaxed">{archetype.description}</div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-4 text-xs">
                      <Stat label="Risk" value={archetype.startStats.risk} />
                      <Stat label="Decision" value={archetype.startStats.decision} />
                      <Stat label="Knowledge" value={archetype.startStats.knowledge} />
                      <Stat label="Cash Δ" value={`${archetype.startCash >= 0 ? '+' : ''}$${archetype.startCash.toLocaleString()}`} />
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </Section>

        {/* Era picker */}
        <Section title="Era" subtitle="The macro backdrop for this career. Pick one or roll random.">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {ERAS.map(e => {
              const selected = eraId === e.id
              return (
                <button
                  key={e.id}
                  onClick={() => setEraId(e.id)}
                  className="text-left p-3 rounded-lg border transition-all"
                  style={{
                    background: selected ? '#161B22' : '#0D1220',
                    borderColor: selected ? e.accent : '#2D3748',
                    boxShadow: selected ? `0 0 16px ${e.accent}33` : 'none'
                  }}
                >
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-2xl">{e.icon}</span>
                    <span className="text-sm font-semibold" style={{ color: selected ? e.accent : '#E5E7EB' }}>
                      {e.name}
                    </span>
                  </div>
                  <div className="text-[11px] opacity-70 leading-snug mb-2">{e.vibe}</div>
                  <div className="text-[10px] uppercase tracking-widest opacity-60 mb-0.5">Starring</div>
                  <div className="text-[11px] mb-2" style={{ color: e.accent }}>
                    {e.starring.join(' · ')}
                  </div>
                  <div className="text-[11px] italic opacity-60 leading-snug">"{e.headline}"</div>
                </button>
              )
            })}
            <button
              onClick={() => setEraId(null)}
              className="text-left p-3 rounded-lg border transition-all"
              style={{
                background: eraId === null ? '#161B22' : '#0D1220',
                borderColor: eraId === null ? '#C8A84B' : '#2D3748'
              }}
            >
              <div className="flex items-center gap-2 mb-1">
                <span style={{ color: eraId === null ? '#C8A84B' : '#A0AEC0' }}>
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="8" cy="8" r="1" fill="currentColor" /><circle cx="16" cy="8" r="1" fill="currentColor" /><circle cx="12" cy="12" r="1" fill="currentColor" /><circle cx="8" cy="16" r="1" fill="currentColor" /><circle cx="16" cy="16" r="1" fill="currentColor" /></svg>
                </span>
                <span className="text-sm font-semibold" style={{ color: eraId === null ? '#C8A84B' : '#E5E7EB' }}>
                  Surprise me
                </span>
              </div>
              <div className="text-[11px] opacity-70 leading-snug">
                Roll a random era on Begin Run. You won't know which until the first day.
              </div>
            </button>
          </div>
        </Section>

        {/* City + Modifiers two-column */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-8">
          <div className="lg:col-span-2 space-y-8">
            <Section title="City" subtitle="Where will the career happen?">
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                {ALL_CITIES.map(c => {
                  const unlocked = unlocks.cities.includes(c.id)
                  const selected = cityId === c.id
                  const req = unlockRequirementFor('cities', c.id)
                  return (
                    <button
                      key={c.id}
                      onClick={() => unlocked && setCityId(c.id)}
                      disabled={!unlocked}
                      className="text-left p-3 rounded-lg border transition-all"
                      style={{
                        background: selected ? '#161B22' : '#0D1220',
                        borderColor: selected ? '#C8A84B' : '#2D3748',
                        opacity: unlocked ? 1 : 0.4,
                        cursor: unlocked ? 'pointer' : 'not-allowed'
                      }}
                    >
                      <div className="text-sm font-bold tracking-widest" style={{ fontFamily: 'ui-monospace, monospace', color: '#A0AEC0' }}>{c.flag}</div>
                      <div className="text-sm font-semibold mt-1" style={{ color: selected ? '#C8A84B' : '#E5E7EB' }}>{c.name}</div>
                      <div className="text-[11px] opacity-60 mt-1 leading-snug">{c.tagline}</div>
                      {!unlocked && (
                        <div className="text-[10px] mt-2 uppercase tracking-wider flex items-center gap-1" style={{ color: '#C8A84B' }}>
                          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></svg>
                          {req} pts
                        </div>
                      )}
                    </button>
                  )
                })}
              </div>
            </Section>

            <Section
              title="Run Modifiers"
              subtitle={`Stack the difficulty for bigger payouts. Current multiplier: ${scoreMul.toFixed(2)}x`}
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {SELECTABLE_MODIFIERS.map(m => {
                  const unlocked = unlocks.modifiers.includes(m.id)
                  const active = modifierIds.includes(m.id)
                  const req = unlockRequirementFor('modifiers', m.id)
                  return (
                    <button
                      key={m.id}
                      onClick={() => unlocked && toggleMod(m.id)}
                      disabled={!unlocked}
                      className="text-left p-3 rounded-lg border transition-all"
                      style={{
                        background: active ? '#1A1F2E' : '#0D1220',
                        borderColor: active ? '#C8A84B' : '#2D3748',
                        opacity: unlocked ? 1 : 0.4,
                        cursor: unlocked ? 'pointer' : 'not-allowed'
                      }}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="text-xl">{m.emoji}</span>
                          <span className="text-sm font-semibold" style={{ color: active ? '#C8A84B' : '#E5E7EB' }}>
                            {m.name}
                          </span>
                          <span
                            className="text-[9px] uppercase tracking-widest px-1.5 py-0.5 rounded border"
                            style={{ fontFamily: type_.mono, color: gold.base, borderColor: gold.edge, background: gold.faint }}
                          >
                            Live effect
                          </span>
                        </div>
                        <span className="text-[11px]" style={{ color: '#C8A84B' }}>+{Math.round((m.scoreMultiplier - 1) * 100)}%</span>
                      </div>
                      <div className="text-[12px] opacity-70 mt-1 leading-snug">{m.description}</div>
                      {!unlocked && (
                        <div className="text-[10px] mt-2 uppercase tracking-wider flex items-center gap-1" style={{ color: '#C8A84B' }}>
                          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></svg>
                          {req} pts
                        </div>
                      )}
                    </button>
                  )
                })}
              </div>
            </Section>
          </div>

          {/* Run Goals side panel */}
          <div className="space-y-4">
            <div
              className="p-4 rounded-lg border sticky top-4"
              style={{ background: '#0D1220', borderColor: '#2D3748' }}
            >
              <div className="text-[11px] uppercase tracking-widest mb-2" style={{ color: '#C8A84B' }}>
                Run Goals
              </div>
              <div className="text-xs opacity-60 mb-3">Hidden challenges you can chase this run.</div>
              <ul className="space-y-2">
                {runGoals.map((g, i) => (
                  <li key={i} className="text-sm flex gap-2">
                    <span style={{ color: '#C8A84B' }}>◆</span>
                    <span>{g}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div
              className="p-4 rounded-lg border"
              style={{ background: '#0D1220', borderColor: '#2D3748' }}
            >
              <div className="text-[11px] uppercase tracking-widest mb-2 opacity-70">Score Multiplier</div>
              <div className="text-3xl" style={{ color: '#C8A84B', fontFamily: "'Playfair Display', Georgia, serif" }}>
                {scoreMul.toFixed(2)}x
              </div>
              <div className="text-[11px] opacity-60 mt-1">applied to career points earned at end of run</div>
            </div>
          </div>
        </div>

        {/* CTA */}
        <div className="mt-10 flex justify-center">
          <button
            onClick={() => canBegin && onBegin?.({ archetypeId, modifierIds, cityId, eraId: eraId || randomEraId() })}
            disabled={!canBegin}
            className="px-10 py-4 rounded-md text-lg font-semibold tracking-wide transition-all"
            style={{
              background: canBegin ? '#C8A84B' : '#2D3748',
              color: canBegin ? '#0A0E1A' : '#6B7280',
              fontFamily: "'Playfair Display', Georgia, serif",
              boxShadow: canBegin ? '0 0 24px #C8A84B33' : 'none',
              cursor: canBegin ? 'pointer' : 'not-allowed'
            }}
          >
            Begin Run
          </button>
        </div>
        <div className="text-center text-[11px] opacity-50 mt-3">
          Bankruptcy or firing ends the run. Your final score becomes career points.
        </div>
      </div>
    </div>
  )
}

function Section({ title, subtitle, children }) {
  return (
    <div className="mt-8">
      <div className="mb-3">
        <div className="text-xs uppercase tracking-widest" style={{ color: '#C8A84B' }}>{title}</div>
        {subtitle && <div className="text-xs opacity-60 mt-1">{subtitle}</div>}
      </div>
      {children}
    </div>
  )
}

function Stat({ label, value }) {
  return (
    <div
      className="p-2 rounded border text-center"
      style={{ background: '#0D1220', borderColor: '#2D3748' }}
    >
      <div className="text-[10px] uppercase tracking-widest opacity-60">{label}</div>
      <div className="text-sm mt-0.5" style={{ color: '#F4ECD8' }}>{value}</div>
    </div>
  )
}

function MetaStrip({ meta, tierInfo }) {
  return (
    <div
      className="p-3 rounded-lg border grid grid-cols-2 sm:grid-cols-5 gap-3 mb-6"
      style={{ background: '#0D1220', borderColor: '#2D3748' }}
    >
      <Cell label="Total Runs" value={meta.totalRuns} />
      <Cell label="Best Rank" value={meta.bestRank ? meta.bestRank.toUpperCase() : '—'} />
      <Cell label="Career Points" value={meta.totalCareerPoints.toLocaleString()} accent />
      <Cell label="Tier" value={`#${tierInfo.tierIndex + 1}`} />
      <Cell
        label="Next Unlock"
        value={tierInfo.nextThreshold != null
          ? `${tierInfo.nextThreshold - tierInfo.points} pts`
          : 'MAX'}
      />
    </div>
  )
}

function Cell({ label, value, accent }) {
  return (
    <div>
      <div className="text-[10px] uppercase tracking-widest opacity-60">{label}</div>
      <div className="text-base sm:text-lg" style={{ color: accent ? '#C8A84B' : '#E5E7EB', fontFamily: "'Playfair Display', Georgia, serif" }}>
        {value}
      </div>
    </div>
  )
}

function buildRunGoals(archetypeId, cityId, modifierIds) {
  const goals = []
  // Archetype-specific
  if (archetypeId === 'instinct') goals.push('Win 5 trades in a row on gut calls.')
  else if (archetypeId === 'analyst') goals.push('Reach Knowledge 80 before Senior Trader.')
  else if (archetypeId === 'networker') goals.push('Reach a relationship of +8 with any colleague.')
  else if (archetypeId === 'mercenary') goals.push('Repair MD relationship to neutral or better.')
  else if (archetypeId === 'quant') goals.push('Hit a 70% forecast accuracy over 10 weeks.')
  // City flavour
  if (cityId === 'DUBAI') goals.push('Survive 200 days in the desert market.')
  else if (cityId === 'HOUSTON') goals.push('Make $100k from crude trades alone.')
  else if (cityId === 'SINGAPORE') goals.push('Trade across all 5 commodities by week 4.')
  else if (cityId === 'GENEVA') goals.push('Avoid any compliance flag for 100 days.')
  else goals.push('Reach Senior Trader.')
  // Modifier flavour
  if (modifierIds.includes('iron_stomach')) goals.push('Close a winning trade after a 20% drawdown.')
  else if (modifierIds.length >= 3) goals.push('Survive 100 days with 3+ modifiers active.')
  else goals.push('Make $100k in week 1.')
  return goals.slice(0, 3)
}
