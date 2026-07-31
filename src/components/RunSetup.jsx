import React, { useMemo, useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  gold,
  surface,
  text as ink,
  type as type_,
  cls,
  radius,
  motion as mo
} from '../styles/tokens.js'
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

// ── Icon set ────────────────────────────────────────────────────────────────
// Line glyphs in the NavIcon idiom (24×24, stroke-currentColor, 1.6px, round
// caps). Keyed by archetype / era / modifier id — the map lives here in the UI
// layer so the data modules stay presentation-free. No fills, no colour of
// their own: each glyph inherits its card's selected/unselected text colour.
const RUN_ICON_PATHS = {
  // archetypes
  instinct: (
    <>
      <circle cx="12" cy="12" r="6.5" />
      <circle cx="12" cy="12" r="1.8" />
      <path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3" />
    </>
  ),
  analyst: <path d="M4.5 19.5h15M8 16.5V11M12 16.5V6.5M16 16.5V13.5" />,
  networker: (
    <>
      <circle cx="6" cy="8" r="2.2" />
      <circle cx="18" cy="7" r="2.2" />
      <circle cx="12" cy="17.5" r="2.2" />
      <path d="M8 9.4l2.6 6.1M16.4 8.7l-2.8 6.8M8.2 7.6l7.6-.5" />
    </>
  ),
  mercenary: (
    <>
      <rect x="3.5" y="7.5" width="17" height="12" rx="2" />
      <path d="M9 7.5V6a2 2 0 012-2h2a2 2 0 012 2v1.5M3.5 12.5h17" />
    </>
  ),
  quant: (
    <path d="M9 4.5c-2 0-1.5 4.5-3.5 7.5 2 3 1.5 7.5 3.5 7.5M15 4.5c2 0 1.5 4.5 3.5 7.5-2 3-1.5 7.5-3.5 7.5" />
  ),

  // eras
  peak_oil: <path d="M12 3.5c0 0 5.5 5.8 5.5 9.4a5.5 5.5 0 11-11 0c0-3.6 5.5-9.4 5.5-9.4z" />,
  green_transition: (
    <>
      <path d="M5.5 19s-1-7.5 4-11S19.5 4.5 19.5 4.5s.5 7.5-4 11-10 3.5-10 3.5z" />
      <path d="M8.5 16c1.8-3.2 4.3-5.5 7.5-7" />
    </>
  ),
  inflation_shock: (
    <>
      <path d="M4 17.5l5.5-5.5 3.5 3.5L20 8" />
      <path d="M15.5 8H20v4.5" />
    </>
  ),
  sanctions_world: (
    <>
      <circle cx="12" cy="12" r="8" />
      <path d="M6.3 6.3l11.4 11.4" />
    </>
  ),
  soft_commodities: (
    <>
      <path d="M12 20.5V8.5" />
      <path d="M12 9c-2.4 0-3.9-1.7-3.9-3.9C10.5 5.1 12 6.8 12 9zM12 9c2.4 0 3.9-1.7 3.9-3.9C13.5 5.1 12 6.8 12 9z" />
      <path d="M12 14.5c-2.4 0-3.9-1.7-3.9-3.9 2.4 0 3.9 1.7 3.9 3.9zM12 14.5c2.4 0 3.9-1.7 3.9-3.9-2.4 0-3.9 1.7-3.9 3.9z" />
    </>
  ),
  replay_2008: (
    <>
      <path d="M4 7l5.5 5.5 3.5-3.5L20 16" />
      <path d="M15.5 16H20v-4.5" />
    </>
  ),

  // modifiers
  bear_market: <path d="M12 4.5v13M7 12.5l5 5 5-5" />,
  fast_markets: <path d="M13.5 3.5L6.5 13h5l-1 7.5L17.5 11h-5l1-7.5z" />,
  iron_stomach: <path d="M12 3.5l7 2.7v5.1c0 4.3-2.9 7.6-7 9.2-4.1-1.6-7-4.9-7-9.2V6.2l7-2.7z" />,
  tight_book: <path d="M12 4.5v15M3.5 12h5M20.5 12h-5M6 9.5L8.5 12 6 14.5M18 9.5L15.5 12 18 14.5" />,

  // utility
  random: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <circle cx="8" cy="8" r="1" fill="currentColor" />
      <circle cx="16" cy="8" r="1" fill="currentColor" />
      <circle cx="12" cy="12" r="1" fill="currentColor" />
      <circle cx="8" cy="16" r="1" fill="currentColor" />
      <circle cx="16" cy="16" r="1" fill="currentColor" />
    </>
  ),
  lock: (
    <>
      <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </>
  ),
}

function RunIcon({ name, size = 24, className = '' }) {
  const body = RUN_ICON_PATHS[name]
  if (!body) return null
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {body}
    </svg>
  )
}

// Run-goal bullet — the gold diamond, as geometry rather than a glyph.
function GoalMark() {
  return (
    <svg width="8" height="8" viewBox="0 0 8 8" className="mt-[6px] shrink-0" aria-hidden="true">
      <path d="M4 0l4 4-4 4-4-4z" fill={gold.base} />
    </svg>
  )
}

// Entrance (mount stagger) and interactive gesture (hover/tap) are
// deliberately split across two nested motion elements rather than one.
// Framer Motion resolves a gesture's release transition using the same
// top-level `transition` that governs the component's `animate` target —
// on one element, the stagger's per-index delay would replay on every
// hover-out, making the settle feel laggy on later cards. Splitting them
// means the inner gesture element carries no `animate`/delay to leak.
function entranceMotion(i) {
  return mo.stagger(i)
}
const gestureMotion = {
  whileHover: mo.hoverLift.whileHover,
  whileTap: mo.hoverLift.whileTap,
  transition: mo.hoverLift.transition,
}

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
    <div className="min-h-screen w-full" style={{ background: surface.deep, color: ink.body }}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <button onClick={onBack} className={cls.ctaQuiet}>
            <Micro tone="currentColor">← Back</Micro>
          </button>
          <Micro tone={gold.base}>Career Roguelite</Micro>
        </div>

        <motion.h1
          {...mo.fadeUp}
          className="text-5xl sm:text-6xl mb-2"
          style={{ fontFamily: type_.serif, color: ink.hi }}
        >
          New Run
        </motion.h1>
        <p className="text-sm mb-8" style={{ color: ink.muted }}>
          Pick your archetype. Pick your city. Optionally tilt the table. One life. One career.
        </p>

        {/* Meta strip */}
        <MetaStrip meta={meta} tierInfo={tierInfo} />

        {/* Archetype */}
        <Section title="Archetype" subtitle="Who are you walking onto the desk as?">
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
            {ARCHETYPES.map((a, i) => {
              const unlocked = unlocks.archetypes.includes(a.id)
              const selected = archetypeId === a.id
              const req = unlockRequirementFor('archetypes', a.id)
              return (
                <motion.div key={a.id} {...entranceMotion(i)}>
                  <motion.button
                    {...(unlocked ? gestureMotion : {})}
                    onClick={() => unlocked && setArchetypeId(a.id)}
                    disabled={!unlocked}
                    className={`w-full h-full text-left p-4 border ${radius.input}`}
                    style={{
                      background: selected ? surface.raisedHi : surface.raised,
                      borderColor: selected ? gold.base : surface.border,
                      opacity: unlocked ? 1 : 0.4,
                      cursor: unlocked ? 'pointer' : 'not-allowed'
                    }}
                  >
                    <div className="mb-2" style={{ color: selected ? gold.base : ink.muted }}>
                      <RunIcon name={a.id} size={24} />
                    </div>
                    <div className="text-sm font-semibold" style={{ color: selected ? gold.base : ink.body }}>{a.name}</div>
                    <div className="text-[11px] mt-1 leading-snug" style={{ color: ink.faint }}>{a.tagline}</div>
                    {!unlocked && <LockedReq req={req} />}
                  </motion.button>
                </motion.div>
              )
            })}
          </div>

          {/* Expanded archetype detail */}
          <AnimatePresence mode="wait">
            {archetype && (
              <motion.div
                key={archetype.id}
                initial={mo.fadeUp.initial}
                animate={mo.fadeUp.animate}
                exit={{ opacity: 0, y: -4 }}
                transition={mo.fadeUp.transition}
                className={`mt-4 p-5 border ${radius.card}`}
                style={{ background: surface.raisedHi, borderColor: surface.borderHi }}
              >
                <div className="flex items-start gap-4">
                  <div style={{ color: gold.base }}>
                    <RunIcon name={archetype.id} size={34} />
                  </div>
                  <div className="flex-1">
                    <div className="text-xl" style={{ fontFamily: type_.serif, color: ink.hi }}>
                      {archetype.name}
                    </div>
                    <div className="text-xs italic mb-2" style={{ color: ink.faint }}>{archetype.tagline}</div>
                    <div className="text-sm leading-relaxed" style={{ color: ink.body }}>{archetype.description}</div>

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
            {ERAS.map((e, i) => {
              const selected = eraId === e.id
              return (
                <motion.div key={e.id} {...entranceMotion(i)}>
                  <motion.button
                    {...gestureMotion}
                    onClick={() => setEraId(e.id)}
                    className={`w-full h-full text-left p-4 border ${radius.input}`}
                    style={{
                      background: selected ? surface.raisedHi : surface.raised,
                      borderColor: selected ? gold.base : surface.border,
                    }}
                  >
                    <div className="flex items-center gap-2 mb-1" style={{ color: selected ? gold.base : ink.muted }}>
                      <RunIcon name={e.id} size={20} />
                      <span className="text-sm font-semibold" style={{ color: selected ? gold.base : ink.body }}>
                        {e.name}
                      </span>
                    </div>
                    <div className="text-[11px] leading-snug mb-2" style={{ color: ink.faint }}>{e.vibe}</div>
                    <Micro className="mb-0.5">Starring</Micro>
                    <div className="text-[11px] mb-2" style={{ fontFamily: type_.mono, color: ink.muted }}>
                      {e.starring.join(' · ')}
                    </div>
                    <div className="text-[11px] italic leading-snug" style={{ color: ink.ghost }}>"{e.headline}"</div>
                  </motion.button>
                </motion.div>
              )
            })}
            <motion.div {...entranceMotion(ERAS.length)}>
              <motion.button
                {...gestureMotion}
                onClick={() => setEraId(null)}
                className={`w-full h-full text-left p-4 border ${radius.input}`}
                style={{
                  background: eraId === null ? surface.raisedHi : surface.raised,
                  borderColor: eraId === null ? gold.base : surface.border
                }}
              >
                <div className="flex items-center gap-2 mb-1" style={{ color: eraId === null ? gold.base : ink.muted }}>
                  <RunIcon name="random" size={20} />
                  <span className="text-sm font-semibold" style={{ color: eraId === null ? gold.base : ink.body }}>
                    Surprise me
                  </span>
                </div>
                <div className="text-[11px] leading-snug" style={{ color: ink.faint }}>
                  Roll a random era on Begin Run. You won't know which until the first day.
                </div>
              </motion.button>
            </motion.div>
          </div>
        </Section>

        {/* City + Modifiers two-column */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-8">
          <div className="lg:col-span-2 space-y-8">
            <Section title="City" subtitle="Where will the career happen?">
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                {ALL_CITIES.map((c, i) => {
                  const unlocked = unlocks.cities.includes(c.id)
                  const selected = cityId === c.id
                  const req = unlockRequirementFor('cities', c.id)
                  return (
                    <motion.div key={c.id} {...entranceMotion(i)}>
                      <motion.button
                        {...(unlocked ? gestureMotion : {})}
                        onClick={() => unlocked && setCityId(c.id)}
                        disabled={!unlocked}
                        className={`w-full h-full text-left p-4 border ${radius.input}`}
                        style={{
                          background: selected ? surface.raisedHi : surface.raised,
                          borderColor: selected ? gold.base : surface.border,
                          opacity: unlocked ? 1 : 0.4,
                          cursor: unlocked ? 'pointer' : 'not-allowed'
                        }}
                      >
                        <div
                          className="text-sm font-bold tracking-[0.18em]"
                          style={{ fontFamily: type_.mono, color: ink.muted }}
                        >
                          {c.flag}
                        </div>
                        <div className="text-sm font-semibold mt-1" style={{ color: selected ? gold.base : ink.body }}>{c.name}</div>
                        <div className="text-[11px] mt-1 leading-snug" style={{ color: ink.faint }}>{c.tagline}</div>
                        {!unlocked && <LockedReq req={req} />}
                      </motion.button>
                    </motion.div>
                  )
                })}
              </div>
            </Section>

            <Section
              title="Run Modifiers"
              subtitle={`Stack the difficulty for bigger payouts. Current multiplier: ${scoreMul.toFixed(2)}x`}
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {SELECTABLE_MODIFIERS.map((m, i) => {
                  const unlocked = unlocks.modifiers.includes(m.id)
                  const active = modifierIds.includes(m.id)
                  const req = unlockRequirementFor('modifiers', m.id)
                  return (
                    <motion.div key={m.id} {...entranceMotion(i)}>
                      <motion.button
                        {...(unlocked ? gestureMotion : {})}
                        onClick={() => unlocked && toggleMod(m.id)}
                        disabled={!unlocked}
                        className={`w-full h-full text-left p-4 border ${radius.input}`}
                        style={{
                          background: active ? surface.raisedHi : surface.raised,
                          borderColor: active ? gold.base : surface.border,
                          opacity: unlocked ? 1 : 0.4,
                          cursor: unlocked ? 'pointer' : 'not-allowed'
                        }}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span style={{ color: active ? gold.base : ink.muted }}>
                              <RunIcon name={m.id} size={18} />
                            </span>
                            <span className="text-sm font-semibold" style={{ color: active ? gold.base : ink.body }}>
                              {m.name}
                            </span>
                            <span
                              className={`uppercase tracking-[0.18em] px-2 py-0.5 border ${radius.pill}`}
                              style={{
                                fontFamily: type_.mono,
                                fontSize: 9,
                                color: gold.base,
                                borderColor: gold.edge,
                                background: gold.faint
                              }}
                            >
                              Live effect
                            </span>
                          </div>
                          <span
                            className="text-[11px] tabular-nums"
                            style={{ fontFamily: type_.mono, color: gold.base }}
                          >
                            +{Math.round((m.scoreMultiplier - 1) * 100)}%
                          </span>
                        </div>
                        <div className="text-[12px] mt-1 leading-snug" style={{ color: ink.faint }}>{m.description}</div>
                        {!unlocked && <LockedReq req={req} />}
                      </motion.button>
                    </motion.div>
                  )
                })}
              </div>
            </Section>
          </div>

          {/* Run Goals side panel */}
          <div className="space-y-4">
            <div
              className={`p-5 border sticky top-4 ${radius.card}`}
              style={{ background: surface.raised, borderColor: surface.border }}
            >
              <Micro className="mb-2">Run Goals</Micro>
              <div className="text-xs mb-3" style={{ color: ink.faint }}>Hidden challenges you can chase this run.</div>
              <ul className="space-y-2">
                {runGoals.map((g, i) => (
                  <li key={i} className="text-sm flex gap-2" style={{ color: ink.body }}>
                    <GoalMark />
                    <span>{g}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div
              className={`p-5 border ${radius.card}`}
              style={{ background: surface.raised, borderColor: surface.border }}
            >
              <Micro className="mb-2">Score Multiplier</Micro>
              <div
                className="tabular-nums"
                style={{ color: gold.base, fontFamily: type_.serif, fontSize: type_.numLg }}
              >
                {scoreMul.toFixed(2)}x
              </div>
              <div className="text-[11px] mt-1" style={{ color: ink.ghost }}>
                applied to career points earned at end of run
              </div>
            </div>
          </div>
        </div>

        {/* CTA */}
        <div className="mt-10 flex justify-center">
          <motion.button
            {...(canBegin ? mo.pressPill : {})}
            onClick={() => canBegin && onBegin?.({ archetypeId, modifierIds, cityId, eraId: eraId || randomEraId() })}
            disabled={!canBegin}
            className={cls.ctaPrimary}
          >
            Begin Run
          </motion.button>
        </div>
        <div className="text-center text-[11px] mt-3" style={{ color: ink.ghost }}>
          Bankruptcy or firing ends the run. Your final score becomes career points.
        </div>
      </div>
    </div>
  )
}

// Mono uppercase micro-label — the Direction A label register.
function Micro({ children, tone, className = '' }) {
  return (
    <div
      className={`uppercase tracking-[0.18em] ${className}`}
      style={{ fontFamily: type_.mono, fontSize: type_.micro, color: tone || ink.faint }}
    >
      {children}
    </div>
  )
}

// Unlock requirement row — load-bearing truth, restyled only.
function LockedReq({ req }) {
  return (
    <Micro tone={gold.base} className="mt-2 flex items-center gap-1">
      <RunIcon name="lock" size={11} />
      {req} pts
    </Micro>
  )
}

function Section({ title, subtitle, children }) {
  return (
    <div className="mt-8">
      <div className="mb-3">
        <Micro>{title}</Micro>
        {subtitle && <div className="text-xs mt-1" style={{ color: ink.faint }}>{subtitle}</div>}
      </div>
      {children}
    </div>
  )
}

function Stat({ label, value }) {
  return (
    <div
      className={`p-2 border text-center ${radius.input}`}
      style={{ background: surface.raised, borderColor: surface.border }}
    >
      <Micro>{label}</Micro>
      <div className="text-sm mt-0.5 tabular-nums" style={{ fontFamily: type_.mono, color: ink.hi }}>{value}</div>
    </div>
  )
}

function MetaStrip({ meta, tierInfo }) {
  return (
    <div
      className={`p-5 border grid grid-cols-2 sm:grid-cols-5 gap-3 mb-6 ${radius.card}`}
      style={{ background: surface.raised, borderColor: surface.border }}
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
      <Micro>{label}</Micro>
      <div
        className="text-base sm:text-lg tabular-nums"
        style={{ color: accent ? gold.base : ink.body, fontFamily: type_.serif }}
      >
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
