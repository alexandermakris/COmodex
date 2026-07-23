// OfficeView — main tycoon screen.
// Smoothly interpolates the AUM counter, commits state every 5 seconds,
// saves to localStorage, and renders constant micro-payoff feedback:
// floating +£X particles, AUM pulse, trader activity pings, milestone celebrations.

import React, { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  rates,
  applyElapsed,
  saveFirm,
  fmtCash,
  hireTrader,
  fireTrader,
  refreshRoster,
  severanceFor,
  acceptOfficeUnlock,
  declineOfficeUnlock,
  dismissYearEndLetter,
  traderRevPerSec,
  trainTrader,
  trainCostFor,
  applyReaction,
  resolveIncident,
  debugTriggerIncident,
  debugTriggerDrawdown,
  debugBoostAum,
  resolveLpLetter,
  NEWS_REACTION_WINDOW_MS,
} from '../../engine/firmEngine.js'
import LPPanel from './LPPanel.jsx'
import LPLetter from './LPLetter.jsx'
import OfficeMap from './OfficeMap.jsx'
import OfficeLetter from './OfficeLetter.jsx'
import YearEndFirmLetter from './YearEndFirmLetter.jsx'
import { incidentById } from './incidents.js'
import { IncidentCard } from './ReturnScreen.jsx'
import { officeByKey, SPECIALIZATION_BONUS } from '../../data/officeCatalog.js'
import { NEWS_EVENTS } from '../../data/newsEvents.js'
import CharacterAvatar from '../../components/shared/CharacterAvatar.jsx'
import HireRoster from './HireRoster.jsx'
import Leaderboard from './Leaderboard.jsx'
import { MilestoneCinematic, isMajorMilestone } from './FoundingCinematic.jsx'
import CommodityTicker from './CommodityTicker.jsx'
import AumChart, { TraderSpark } from './AumChart.jsx'
import OfficeFloor from './OfficeFloor.jsx'
import EventLog from './EventLog.jsx'
import FirmMonogram from './FirmMonogram.jsx'
import CinematicNewsFlash from './CinematicNewsFlash.jsx'
import NetRateGauge from './NetRateGauge.jsx'
import Boardroom from './Boardroom.jsx'
import RivalsPanel from './RivalsPanel.jsx'
import StrategyTemplatesPanel from './StrategyTemplatesPanel.jsx'
import FirmOriginStory from './FirmOriginStory.jsx'
import FirmPressSection from './FirmPressSection.jsx'
import ScandalArc from './ScandalArc.jsx'
import MAndAPanel from './MAndAPanel.jsx'
import RecruitPipeline from './RecruitPipeline.jsx'
import TraderResearchNotes from './TraderResearchNotes.jsx'
import CulturePanel from './CulturePanel.jsx'
import QuarterlyConference from './QuarterlyConference.jsx'
import AnnualReport from './AnnualReport.jsx'
import { SuccessionArc, WhistleblowerArc } from './SuccessionAndWhistleblower.jsx'
import LpRedemptionDefense from './LpRedemptionDefense.jsx'
import GlobalOffices from './GlobalOffices.jsx'

const COMMIT_INTERVAL_SEC = 5     // commit + save every N seconds
const TICK_INTERVAL_MS    = 100   // 10fps render tick — smooth-enough counter
const PARTICLE_INTERVAL_MS = 1400 // spawn a +£X floater this often

// Milestones — each crossing fires a celebration overlay
const MILESTONES = [
  100_000, 250_000, 500_000, 1_000_000, 2_500_000, 5_000_000,
  10_000_000, 25_000_000, 50_000_000, 100_000_000, 250_000_000, 1_000_000_000,
]

const MILESTONE_LABELS = {
  100_000:        'Six figures',
  250_000:        'Quarter million',
  500_000:        'Half a million',
  1_000_000:      'First million',
  2_500_000:      'Two and a half',
  5_000_000:      'Five million',
  10_000_000:     'Eight figures',
  25_000_000:     'Twenty-five',
  50_000_000:     'Fifty million',
  100_000_000:    'Nine figures',
  250_000_000:    'A quarter billion',
  1_000_000_000:  'A billion',
}

export default function OfficeView({ state, setState, onExit }) {
  const [, setTickToken] = useState(0)
  const [particles, setParticles] = useState([])    // floating +£X near AUM
  const [milestone, setMilestone] = useState(null)  // small particle-flash celebration
  const [cinematic, setCinematic] = useState(null)  // major founder cinematic moment
  const [newsFlash, setNewsFlash] = useState(null)  // cinematic flash for major news
  const flashedNewsRef = useRef(new Set())
  const [showHire, setShowHire] = useState(false)   // hire roster modal
  const [confirmFire, setConfirmFire] = useState(null) // trader pending fire confirmation
  const [showLeaderboard, setShowLeaderboard] = useState(false)
  const [showLPs, setShowLPs] = useState(false)
  const [showNetwork, setShowNetwork] = useState(false)
  const [showOrigin, setShowOrigin] = useState(false)
  const [showRivals, setShowRivals] = useState(false)
  const [show10K, setShow10K] = useState(false)
  const [selectedTraderId, setSelectedTraderId] = useState(null)  // expanded desk
  const crossedRef = useRef(new Set(state.crossedMilestones || []))
  const particleIdRef = useRef(0)

  // Hire / fire / refresh / unlock handlers — commit through firmEngine + save
  const doHire = (candidateId, officeKey) => {
    const next = hireTrader(state, candidateId, officeKey)
    setState(next); saveFirm(next)
  }
  const doRefresh = () => {
    const next = refreshRoster(state)
    setState(next); saveFirm(next)
  }
  const doFire = (traderId) => {
    const next = fireTrader(state, traderId)
    setState(next); saveFirm(next)
    setConfirmFire(null)
  }
  const doAcceptOffice = () => {
    const next = acceptOfficeUnlock(state)
    setState(next); saveFirm(next)
  }
  const doDeclineOffice = () => {
    const next = declineOfficeUnlock(state)
    setState(next); saveFirm(next)
  }
  const doDismissYearEnd = () => {
    const next = dismissYearEndLetter(state)
    setState(next); saveFirm(next)
  }
  const doTrain = (traderId) => {
    const next = trainTrader(state, traderId)
    setState(next); saveFirm(next)
  }
  const doReact = (newsId, reaction) => {
    const next = applyReaction(state, newsId, reaction)
    setState(next); saveFirm(next)
  }
  const doResolveIncident = (choiceKey) => {
    const next = resolveIncident(state, choiceKey)
    setState(next); saveFirm(next)
  }
  const doDebugIncident = () => {
    const next = debugTriggerIncident(state)
    setState(next); saveFirm(next)
  }
  const doDebugDrawdown = () => {
    const next = debugTriggerDrawdown(state, 0.15)
    setState(next); saveFirm(next)
  }
  const doDebugBoost = () => {
    const next = debugBoostAum(state, 25_000_000)
    setState(next); saveFirm(next)
  }
  const doResolveLp = (choiceKey) => {
    const next = resolveLpLetter(state, choiceKey)
    setState(next); saveFirm(next)
  }

  const pendingIncidentDef = state.pendingIncident ? incidentById(state.pendingIncident.id) : null

  // Tick → forces re-render so the counter visibly moves; commits every 5s.
  useEffect(() => {
    const id = setInterval(() => {
      setTickToken(t => (t + 1) & 0xffff)
      const elapsed = (Date.now() - (state.lastTick || Date.now())) / 1000
      if (elapsed >= COMMIT_INTERVAL_SEC) {
        const next = applyElapsed(state, elapsed)
        setState(next)
        saveFirm(next)
      }
    }, TICK_INTERVAL_MS)
    return () => clearInterval(id)
  }, [state, setState])

  // Spawn a floating cash particle near the AUM counter on a steady cadence
  // when the firm is making money. Skips when net is negative.
  useEffect(() => {
    const id = setInterval(() => {
      const r = rates(state)
      if (r.netPerSec <= 0) return
      // The amount shown floats up — show recent revenue per tick interval.
      const amount = r.netPerSec * (PARTICLE_INTERVAL_MS / 1000)
      const newParticle = {
        id: ++particleIdRef.current,
        amount,
        offsetX: Math.round((Math.random() - 0.5) * 220),
        rotate: (Math.random() - 0.5) * 6,
      }
      setParticles(p => [...p.slice(-12), newParticle])
    }, PARTICLE_INTERVAL_MS)
    return () => clearInterval(id)
  }, [state])

  // Detect milestone crossings on every render's live AUM
  const r = rates(state)
  const elapsedSec = (Date.now() - (state.lastTick || Date.now())) / 1000
  const liveAum = state.aum + r.netPerSec * elapsedSec
  const liveCash = state.cash + r.netPerSec * elapsedSec

  // Detect major news events firing — multiplier ≥ 1.7 or ≤ 0.5 → cinematic flash
  useEffect(() => {
    for (const a of (state.activeNews || [])) {
      const def = NEWS_EVENTS.find(n => n.id === a.id)
      if (!def) continue
      const isMajor = def.multiplier >= 1.7 || def.multiplier <= 0.5
      if (!isMajor) continue
      const key = `${a.id}:${a.startedAt}`
      if (flashedNewsRef.current.has(key)) continue
      // Only trigger if this is fresh (not from offline catch-up)
      if (Math.abs(Date.now() - (a.startedAt || 0)) > 8_000) {
        flashedNewsRef.current.add(key)
        continue
      }
      flashedNewsRef.current.add(key)
      setNewsFlash({
        id: key,
        commodity: def.commodity,
        headline: def.headline,
        multiplier: def.multiplier,
        tone: def.tone,
      })
      break
    }
  }, [state.activeNews])

  useEffect(() => {
    for (const m of MILESTONES) {
      if (liveAum >= m && !crossedRef.current.has(m)) {
        crossedRef.current.add(m)
        // Major thresholds (£1m, £10m, £100m, £1bn) get the founder cinematic.
        // Smaller ones get the quick particle celebration.
        if (isMajorMilestone(m)) {
          setCinematic({ value: m, label: MILESTONE_LABELS[m] || '' })
        } else {
          setMilestone({ value: m, label: MILESTONE_LABELS[m] || '' })
        }
        const next = { ...state, crossedMilestones: [...crossedRef.current] }
        setState(next)
        saveFirm(next)
        break
      }
    }
  }, [liveAum])  // eslint-disable-line react-hooks/exhaustive-deps

  // Group traders by their office (default to first office if missing for legacy saves)
  const firstOfficeKey = state.offices?.[0]?.key
  const tradersByOffice = (state.traders || []).reduce((acc, t) => {
    const key = t.officeKey || firstOfficeKey
    ;(acc[key] = acc[key] || []).push(t)
    return acc
  }, {})

  const founder = state.founderProfile

  // Open the hire roster with a specific office pre-targeted
  const [hireTargetOffice, setHireTargetOffice] = useState(null)
  const openHireFor = (officeKey) => {
    setHireTargetOffice(officeKey)
    setShowHire(true)
  }

  return (
    <div className="min-h-screen bg-[#0A0E1A] text-[#F7FAFC] relative overflow-hidden">
      {/* Top status bar — session indicator + date + open markets */}
      <TopStatusBar />
      {/* Commodity ticker — always-on scrolling price tape across the top */}
      <CommodityTicker />

      <div className="max-w-2xl mx-auto px-4 py-6 pb-32 relative">
        {/* Top bar */}
        <div className="flex items-center justify-between mb-6">
          <button
            onClick={onExit}
            className="text-[#A0AEC0] hover:text-[#C8A84B] text-sm flex items-center gap-1 group"
          >
            <span className="group-hover:-translate-x-0.5 transition-transform inline-block">←</span>
            <span>Main menu</span>
          </button>
          <div className="flex items-center gap-3">
            <PrestigeBadge value={state.prestige || 0} />
            {import.meta.env.DEV && (
              <>
                <button
                  onClick={doDebugIncident}
                  className="text-[10px] px-2 py-1 rounded-md border border-[#FC8181]/40 text-[#FC8181]/80 hover:bg-[#FC8181]/10"
                  title="Dev: trigger a scandal incident"
                >
                  🐞 incident
                </button>
                <button
                  onClick={doDebugDrawdown}
                  className="text-[10px] px-2 py-1 rounded-md border border-[#F2C75A]/40 text-[#F2C75A]/80 hover:bg-[#F2C75A]/10"
                  title="Dev: drop AUM by 15% to trigger an LP redemption letter"
                >
                  🐞 drawdown
                </button>
                <button
                  onClick={doDebugBoost}
                  className="text-[10px] px-2 py-1 rounded-md border border-[#48BB78]/40 text-[#48BB78]/80 hover:bg-[#48BB78]/10"
                  title="Dev: +£25m AUM to trigger office unlocks / year-end letters"
                >
                  🐞 +AUM
                </button>
              </>
            )}
            <button
              onClick={() => setShowLPs(true)}
              className="text-[11px] px-2.5 py-1 rounded-md border border-[#2D3748] hover:border-[#C8A84B]/60 text-[#A0AEC0] hover:text-[#C8A84B] transition-colors"
              title="View the cap table"
            >
              📜 LPs · {(state.lps || []).length}
            </button>
            <button
              onClick={() => setShowNetwork(true)}
              className="text-[11px] px-2.5 py-1 rounded-md border border-[#2D3748] hover:border-[#C8A84B]/60 text-[#A0AEC0] hover:text-[#C8A84B] transition-colors"
              title="Geographic footprint"
            >
              🗺 Network · {(state.offices || []).length}
            </button>
            <button
              onClick={() => setShowLeaderboard(true)}
              className="text-[11px] px-2.5 py-1 rounded-md border border-[#2D3748] hover:border-[#C8A84B]/60 text-[#A0AEC0] hover:text-[#C8A84B] transition-colors"
              title="The street, ranked"
            >
              🏆 Leaderboard
            </button>
            <div className="text-[10px] text-[#8899AA] tracking-widest uppercase">
              Day {Math.max(1, Math.floor((Date.now() - state.foundedAt) / 86_400_000) + 1)}
            </div>
          </div>
        </div>

        {/* Firm banner — monogram crest + name */}
        <div className="text-center mb-4 flex flex-col items-center">
          <div className="text-[10px] tracking-[0.5em] text-[#C8A84B]/70 uppercase mb-2">
            Tycoon
          </div>
          <div className="mb-2">
            <FirmMonogram
              name={state.firmName}
              founderName={state.founderProfile?.name}
              size={56}
            />
          </div>
          <h1
            className="font-serif text-[#F7FAFC]"
            style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: 'clamp(1.75rem, 5vw, 2.5rem)' }}
          >
            {state.firmName}
          </h1>
        </div>

        {/* News ticker — active commodity events; player reacts Long/Hedge/Short */}
        <NewsTicker activeNews={state.activeNews || []} onReact={doReact} />
        {/* Reaction streak badge — appears when you've called multiple in a row */}
        <StreakBadge streak={state.reactionStreak || 0} best={state.bestReactionStreak || 0} />


        {/* Main AUM counter — the hero, with floating particles */}
        <div className="relative mb-4">
          {/* Floating +£X particles rise from this anchor */}
          <div className="pointer-events-none absolute inset-0 z-10 overflow-visible">
            <AnimatePresence>
              {particles.map(p => (
                <motion.div
                  key={p.id}
                  initial={{ opacity: 0, y: 0, scale: 0.85 }}
                  animate={{ opacity: [0, 1, 1, 0], y: -120, scale: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 2.4, ease: 'easeOut' }}
                  onAnimationComplete={() =>
                    setParticles(arr => arr.filter(x => x.id !== p.id))
                  }
                  className="absolute left-1/2 top-1/2 font-mono text-base text-[#48BB78] tabular-nums"
                  style={{
                    transform: `translateX(${p.offsetX}px) rotate(${p.rotate}deg)`,
                    textShadow: '0 0 10px rgba(72,187,120,0.5)',
                  }}
                >
                  +£{p.amount.toFixed(2)}
                </motion.div>
              ))}
            </AnimatePresence>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-gradient-to-b from-[#14110a] via-[#0D1220] to-[#0A0E1A] border border-[#C8A84B]/30 rounded-3xl p-6 text-center relative"
            style={{
              boxShadow: '0 30px 80px rgba(0,0,0,0.5), inset 0 1px 0 rgba(200,168,75,0.15)',
              // Rate-driven pulse: faster heartbeat when net is high
              animation: r.netPerSec > 0
                ? `comodex-hum-pulse ${Math.max(1.2, 4 - Math.log10(Math.max(1, r.netPerSec)) * 0.7).toFixed(2)}s ease-in-out infinite`
                : 'none',
            }}
          >
            <style>{`
              @keyframes comodex-hum-pulse {
                0%, 100% { box-shadow: 0 30px 80px rgba(0,0,0,0.5), inset 0 1px 0 rgba(200,168,75,0.15), 0 0 0 0 rgba(200,168,75,0); }
                50%      { box-shadow: 0 30px 80px rgba(0,0,0,0.5), inset 0 1px 0 rgba(200,168,75,0.25), 0 0 24px 2px rgba(200,168,75,0.18); }
              }
            `}</style>
            <div className="text-[10px] tracking-[0.5em] text-[#C8A84B]/70 uppercase mb-2">
              Assets Under Management
            </div>
            <PulsingNumber value={liveAum} />
            <div className={`mt-3 text-sm font-mono ${r.netPerSec >= 0 ? 'text-[#48BB78]' : 'text-[#FC8181]'}`}>
              {r.netPerSec >= 0 ? '↑ +' : '↓ '}£{Math.abs(r.netPerSec).toFixed(2)}/sec
            </div>
            {/* Net rate gauge dial — visual indicator of current £/sec position */}
            <div className="mt-3 flex justify-center">
              <NetRateGauge netPerSec={r.netPerSec} size={84} />
            </div>
            {/* Live AUM growth chart — area + line, gold gradient, glowing dot */}
            <div className="mt-4 -mx-2">
              <AumChart history={state.aumHistory} currentAum={liveAum} />
            </div>
          </motion.div>
        </div>

        {/* Revenue / Salary breakdown */}
        <div className="grid grid-cols-3 gap-2 mb-6">
          <Stat label="Revenue"  value={`+£${r.revPerSec.toFixed(2)}/s`} colour="#48BB78" />
          <Stat label="Salaries" value={`−£${r.salaryPerSec.toFixed(2)}/s`} colour="#FC8181" />
          <Stat label="Net"      value={`${r.netPerSec >= 0 ? '+' : ''}£${r.netPerSec.toFixed(2)}/s`} colour="#C8A84B" highlight />
        </div>

        {/* Offices — one floor view per unlocked desk */}
        {state.offices.map((office) => {
          const officeTraders = tradersByOffice[office.key] || []
          const catalog = officeByKey(office.key)
          // Active news commodities — used to highlight matching desks
          const newsAffected = (state.activeNews || []).flatMap(a => {
            const def = NEWS_EVENTS.find(n => n.id === a.id)
            return def ? [def.commodity] : []
          })
          // Pending reactions only — phones ring on these traders' desks
          const pendingNewsCommodities = (state.activeNews || [])
            .filter(a => a.reaction == null && (a.deadline || 0) > Date.now())
            .flatMap(a => {
              const def = NEWS_EVENTS.find(n => n.id === a.id)
              return def ? [def.commodity] : []
            })
          // Find selected trader (if any) within THIS office only
          const selectedTrader = officeTraders.find(t => t.id === selectedTraderId)
          return (
            <section key={office.key} className="mb-6">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-base">{catalog?.emoji}</span>
                  <span className="text-[10px] tracking-[0.3em] text-[#8899AA] uppercase">
                    {office.label}
                  </span>
                  {office.specialization && (
                    <span
                      className="text-[9px] uppercase tracking-widest text-[#C8A84B]/70 ml-1"
                      title={`+${Math.round(SPECIALIZATION_BONUS * 100)}% revenue for matching traders`}
                    >
                      {office.specialization} ×{(1 + SPECIALIZATION_BONUS).toFixed(2)}
                    </span>
                  )}
                  {/* Prestige badge — sum of trader skill (rounded) for this office */}
                  {officeTraders.length > 0 && (() => {
                    const prestige = Math.round(officeTraders.reduce((s, t) => s + (t.skill || 0), 0))
                    return (
                      <span
                        className="text-[9px] font-mono px-1.5 py-0.5 rounded border border-[#C8A84B]/40 text-[#C8A84B]"
                        style={{ boxShadow: 'inset 0 0 4px rgba(200,168,75,0.2)' }}
                        title="Office prestige (sum of trader skill)"
                      >
                        ★ {prestige}
                      </span>
                    )
                  })()}
                </div>
                <div className="flex items-center gap-2">
                  <OfficeClock timezone={catalog?.timezone} />
                  <div className="text-[10px] text-[#A0AEC0] font-mono">
                    {officeTraders.length}/{office.slots} slots
                  </div>
                </div>
              </div>

              {/* Visual floor — desks with monitors, avatars, nameplates */}
              <OfficeFloor
                office={office}
                traders={officeTraders}
                state={state}
                selectedId={selectedTrader ? selectedTraderId : null}
                newsAffected={newsAffected}
                pendingNewsCommodities={pendingNewsCommodities}
                revenueShare={(() => {
                  const total = (state.traders || []).reduce((s, t) => s + traderRevPerSec(t, state), 0)
                  const own = officeTraders.reduce((s, t) => s + traderRevPerSec(t, state), 0)
                  return total > 0 ? own / total : 0
                })()}
                onSelect={(id) => setSelectedTraderId(prev => prev === id ? null : id)}
                onClickEmpty={(officeKey) => openHireFor(officeKey)}
              />

              {/* Selected trader detail panel — slides in below the floor */}
              <AnimatePresence>
                {selectedTrader && (
                  <SelectedTraderPanel
                    key={selectedTrader.id}
                    trader={selectedTrader}
                    state={state}
                    onTrain={() => doTrain(selectedTrader.id)}
                    onFire={() => { setConfirmFire(selectedTrader); setSelectedTraderId(null) }}
                    onClose={() => setSelectedTraderId(null)}
                  />
                )}
              </AnimatePresence>
            </section>
          )
        })}


        {/* Founder card */}
        {founder && (
          <section>
            <div className="text-[10px] tracking-[0.3em] text-[#8899AA] uppercase mb-2">Founder</div>
            <div className="flex items-center gap-3 bg-[#0D1220] border border-[#2D3748] rounded-2xl p-4">
              {founder.appearance ? (
                <CharacterAvatar appearance={founder.appearance} style={founder.style} size={64} />
              ) : (
                <div className="w-16 h-16 rounded-full bg-[#1A1F2E] border border-[#C8A84B]/30 flex items-center justify-center text-base font-serif text-[#C8A84B]"
                  style={{ fontFamily: "'Playfair Display', Georgia, serif" }}>
                  {(founder.name || '·').slice(0, 2).toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <div className="font-serif text-lg" style={{ fontFamily: "'Playfair Display', Georgia, serif" }}>
                  {founder.name}
                </div>
                <div className="text-[11px] text-[#8899AA]">
                  {founder.traderType || 'Founder'} · OVR {founder.overallRating || '—'}
                </div>
              </div>
              <div className="ml-auto text-right">
                <div className="text-[9px] text-[#8899AA] tracking-widest uppercase">Cash</div>
                <div className="font-mono text-sm text-[#C8A84B]">{fmtCash(liveCash, { decimals: 0 })}</div>
              </div>
            </div>
          </section>
        )}
      </div>

      {/* Milestone celebration overlay */}
      <AnimatePresence>
        {milestone && (
          <MilestoneCelebration
            key={milestone.value}
            milestone={milestone}
            onDone={() => setMilestone(null)}
          />
        )}
      </AnimatePresence>

      {/* Hire roster modal */}
      <AnimatePresence>
        {showHire && (
          <HireRoster
            state={state}
            targetOfficeKey={hireTargetOffice}
            onHire={(candidateId, officeKey) => doHire(candidateId, officeKey)}
            onRefresh={doRefresh}
            onClose={() => { setShowHire(false); setHireTargetOffice(null) }}
          />
        )}
      </AnimatePresence>

      {/* Fire confirmation */}
      <AnimatePresence>
        {confirmFire && (
          <FireConfirm
            trader={confirmFire}
            onConfirm={() => doFire(confirmFire.id)}
            onCancel={() => setConfirmFire(null)}
          />
        )}
      </AnimatePresence>

      {/* Leaderboard overlay */}
      <AnimatePresence>
        {showLeaderboard && (
          <Leaderboard state={state} onClose={() => setShowLeaderboard(false)} />
        )}
      </AnimatePresence>

      {/* Cap-table overlay */}
      <AnimatePresence>
        {showLPs && (
          <LPPanel state={state} onClose={() => setShowLPs(false)} />
        )}
      </AnimatePresence>

      {/* LP letter — fires on drawdown crossings + new-LP offers */}
      <AnimatePresence>
        {state.pendingLpLetter && (
          <LPLetter
            letter={state.pendingLpLetter}
            state={state}
            onChoose={doResolveLp}
          />
        )}
      </AnimatePresence>

      {/* Network map — geographic footprint overlay */}
      <AnimatePresence>
        {showNetwork && (
          <OfficeMap state={state} onClose={() => setShowNetwork(false)} />
        )}
      </AnimatePresence>

      {/* Office unlock letter — fires when AUM crosses a city threshold */}
      <AnimatePresence>
        {state.pendingOfficeUnlock && (
          <OfficeLetter
            pending={state.pendingOfficeUnlock}
            onAccept={doAcceptOffice}
            onDecline={doDeclineOffice}
          />
        )}
      </AnimatePresence>

      {/* Year-end firm letter — fires at AUM tier crossings */}
      <AnimatePresence>
        {state.pendingYearEndLetter && (
          <YearEndFirmLetter
            pending={state.pendingYearEndLetter}
            state={state}
            onDismiss={doDismissYearEnd}
          />
        )}
      </AnimatePresence>

      {/* Founder cinematic — fires at major AUM milestones */}
      <AnimatePresence>
        {cinematic && (
          <MilestoneCinematic
            key={cinematic.value}
            milestone={cinematic}
            founder={founder}
            onDone={() => setCinematic(null)}
          />
        )}
      </AnimatePresence>

      {/* Tycoon T20: Mobile-first — bottom-sheet trigger on small screens */}
      <button
        onClick={() => {
          const el = document.getElementById('tycoon-sidebar')
          if (el) el.classList.toggle('!flex')
        }}
        className="lg:hidden fixed bottom-4 right-4 z-30 px-4 py-2 rounded-full text-[11px] font-medium"
        style={{
          background: '#C8A84B',
          color: '#0A0E1A',
          fontFamily: "'JetBrains Mono', ui-monospace, monospace",
          letterSpacing: '0.06em',
          textTransform: 'uppercase',
          boxShadow: '0 8px 24px -6px rgba(200,168,75,0.5)',
        }}
      >
        ☰ Firm
      </button>
      {/* Tycoon panel cluster — sidebar floats top-right on desktop, full sheet on mobile */}
      <div
        id="tycoon-sidebar"
        className="hidden lg:flex fixed top-24 right-4 z-20 flex-col gap-2 max-h-[calc(100vh-7rem)] overflow-y-auto"
        style={{ width: 280 }}
      >
        <div className="flex flex-wrap gap-2">
          <Boardroom state={state} />
          <button
            onClick={() => setShowRivals(v => !v)}
            className="px-3 py-2 rounded-lg text-[11px] font-medium transition-colors"
            style={{
              background: showRivals ? '#FC818133' : 'rgba(13,18,32,0.86)',
              color: '#FC8181',
              border: `1px solid #FC818155`,
              fontFamily: "'JetBrains Mono', ui-monospace, monospace",
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
            }}
          >
            ⚔️ Rivals
          </button>
          <button
            onClick={() => setShowOrigin(true)}
            className="px-3 py-2 rounded-lg text-[11px] font-medium transition-colors"
            style={{
              background: 'rgba(13,18,32,0.86)',
              color: '#C8A84B',
              border: `1px solid rgba(200,168,75,0.45)`,
              fontFamily: "'JetBrains Mono', ui-monospace, monospace",
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
            }}
          >
            📜 Origin
          </button>
        </div>
        <button
          onClick={() => setShow10K(true)}
          className="px-3 py-2 rounded-lg text-[11px] font-medium transition-colors"
          style={{
            background: 'rgba(13,18,32,0.86)',
            color: '#C8A84B',
            border: `1px solid rgba(200,168,75,0.45)`,
            fontFamily: "'JetBrains Mono', ui-monospace, monospace",
            letterSpacing: '0.06em',
            textTransform: 'uppercase',
          }}
        >
          📄 10-K
        </button>
        <StrategyTemplatesPanel state={state} />
        <CulturePanel state={state} />
        {showRivals && <RivalsPanel state={state} />}
        <FirmPressSection state={state} />
        <TraderResearchNotes state={state} />
        <RecruitPipeline state={state} />
        <MAndAPanel state={state} />
        <GlobalOffices state={state} />
      </div>

      {showOrigin && <FirmOriginStory state={state} onClose={() => setShowOrigin(false)} />}
      {show10K && <AnnualReport state={state} onClose={() => setShow10K(false)} />}
      <ScandalArc state={state} setState={setState} />
      <SuccessionArc state={state} setState={setState} />
      <WhistleblowerArc state={state} setState={setState} />
      <LpRedemptionDefense state={state} setState={setState} />
      <QuarterlyConference state={state} />

      {/* Live activity feed — always-on rolling event log */}
      <EventLog state={state} />

      {/* Cinematic news flash — fires for major news events (mult ≥ 1.7 or ≤ 0.5) */}
      <CinematicNewsFlash
        flash={newsFlash}
        onDismiss={() => setNewsFlash(null)}
      />

      {/* Pending incident modal — appears when an incident has fired and is
          waiting on a player decision (either offline-rolled or debug-triggered). */}
      <AnimatePresence>
        {pendingIncidentDef && (
          <IncidentOverlay
            incident={pendingIncidentDef}
            onChoose={doResolveIncident}
          />
        )}
      </AnimatePresence>
    </div>
  )
}

// Full-screen modal wrapping the shared IncidentCard. Used when an incident
// fires mid-play (debug trigger, or in theory mid-session rolls).
function IncidentOverlay({ incident, onChoose }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div className="w-full max-w-md">
        <IncidentCard incident={incident} onChoose={onChoose} />
      </div>
    </motion.div>
  )
}

// PrestigeBadge — small chip in the header showing the firm's current prestige.
// Green for positive, red for negative, faint for zero. Same visual rhythm as
// the existing leaderboard chip so it doesn't fight for attention.
function PrestigeBadge({ value }) {
  const sign = value > 0 ? '+' : ''
  const colour = value > 0 ? '#48BB78' : value < 0 ? '#FC8181' : '#8899AA'
  return (
    <div
      className="text-[10px] px-2 py-1 rounded-md border flex items-center gap-1.5"
      style={{ borderColor: `${colour}40`, color: colour }}
      title="Reputation among LPs and the street"
    >
      <span className="text-[10px] tracking-widest uppercase">Prestige</span>
      <span className="font-mono">{value === 0 ? '—' : `${sign}${value}`}</span>
    </div>
  )
}

// Confirmation modal for letting a trader go.
function FireConfirm({ trader, onConfirm, onCancel }) {
  const sev = severanceFor(trader)
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        className="w-full max-w-sm bg-[#0D1220] border border-[#FC8181]/30 rounded-2xl p-5"
      >
        <div className="text-[10px] tracking-[0.4em] text-[#FC8181]/80 uppercase mb-2">
          Let them go?
        </div>
        <div className="font-serif text-xl mb-3" style={{ fontFamily: "'Playfair Display', Georgia, serif" }}>
          {trader.name}
        </div>
        <div className="text-[12px] text-[#A0AEC0] mb-4 leading-relaxed">
          {trader.tierLabel} · Skill {trader.skill.toFixed(1)} · {trader.specializationLabel}
          <br />
          Severance: <span className="font-mono text-[#FC8181]">{fmtCash(sev, { decimals: 0 })}</span>
        </div>
        <div className="flex gap-2">
          <button
            onClick={onCancel}
            className="flex-1 py-2 rounded-lg border border-[#2D3748] text-sm text-[#A0AEC0] hover:border-[#4a5568]"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            className="flex-1 py-2 rounded-lg bg-[#FC8181] text-[#0A0E1A] font-semibold text-sm hover:bg-[#fc9999]"
          >
            Let go
          </button>
        </div>
      </motion.div>
    </motion.div>
  )
}

// AUM counter with subtle scale + glow pulse on every render.
// Re-runs the small "breath" animation each time the integer cash digit ticks.
function PulsingNumber({ value }) {
  const intPart = Math.floor(value)
  const lastIntRef = useRef(intPart)
  const [pulseKey, setPulseKey] = useState(0)
  useEffect(() => {
    if (intPart !== lastIntRef.current) {
      lastIntRef.current = intPart
      setPulseKey(k => k + 1)
    }
  }, [intPart])

  return (
    <motion.div
      key={pulseKey}
      initial={{ scale: 1, filter: 'brightness(1.15)' }}
      animate={{ scale: 1, filter: 'brightness(1)' }}
      transition={{ duration: 0.35 }}
      className="text-5xl sm:text-6xl text-[#C8A84B] font-mono tracking-tight tabular-nums"
      style={{
        fontVariantNumeric: 'tabular-nums',
        fontFeatureSettings: '"tnum"',
        textShadow: '0 0 24px rgba(200,168,75,0.25)',
      }}
    >
      £{value.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
    </motion.div>
  )
}

function Stat({ label, value, colour, highlight }) {
  return (
    <div
      className={`bg-[#0D1220] border ${highlight ? 'border-[#C8A84B]/40' : 'border-[#2D3748]'} rounded-xl px-3 py-2`}
    >
      <div className="text-[9px] text-[#8899AA] uppercase tracking-widest">{label}</div>
      <div className="font-mono text-sm mt-0.5" style={{ color: colour || '#F7FAFC' }}>{value}</div>
    </div>
  )
}

// Trader card with periodic activity pings — small "+£X · WTI long" flashes
// that imply each trader is actively working.
function TraderCard({ trader, state, pingOffset = 0, onFire, onTrain }) {
  const perSec = +traderRevPerSec(trader, state).toFixed(2)
  const officeKey = trader.officeKey || state.offices?.[0]?.key
  const office = (state.offices || []).find(o => o.key === officeKey)
  const specMatch = office && office.specialization === trader.specialization
  const trainCost = trainCostFor(trader)
  const canTrain = (trader.skill || 0) < 11 && state.cash >= trainCost
  const [ping, setPing] = useState(null)
  const pingIdRef = useRef(0)

  useEffect(() => {
    const fire = () => {
      // Random magnitude — feels less mechanical
      const magnitude = perSec * (3 + Math.random() * 6)
      const trades = ['WTI long', 'BRENT short', 'crude calendar', 'gas vol', 'gold vs USD', 'copper spread', 'wheat carry', 'natgas storage']
      const action = trades[Math.floor(Math.random() * trades.length)]
      pingIdRef.current += 1
      setPing({ id: pingIdRef.current, magnitude, action })
    }
    // Start with a small per-card offset so they don't ping in sync
    const initial = setTimeout(fire, pingOffset + 800)
    const id = setInterval(fire, 4500 + Math.random() * 3500)
    return () => { clearTimeout(initial); clearInterval(id) }
  }, [perSec, pingOffset])

  return (
    <div className="bg-[#0D1220] border border-[#2D3748] rounded-2xl p-3 flex items-center gap-3 relative overflow-hidden">
      {/* Activity ping — flashes briefly then fades */}
      <AnimatePresence>
        {ping && (
          <motion.div
            key={ping.id}
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: [0, 1, 1, 0], x: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 2.6, ease: 'easeOut' }}
            onAnimationComplete={() => setPing(null)}
            className="absolute right-3 top-3 text-[10px] font-mono text-[#48BB78] pointer-events-none"
            style={{ textShadow: '0 0 8px rgba(72,187,120,0.4)' }}
          >
            +£{Math.round(ping.magnitude)} · <span className="text-[#A0AEC0]">{ping.action}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex-shrink-0">
        <CharacterAvatar appearance={trader.appearance} style={trader.style} size={56} />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-baseline gap-2">
          <span className="text-sm text-[#F7FAFC] truncate">{trader.name}</span>
          <span
            className="text-[9px] uppercase tracking-widest flex-shrink-0"
            style={{ color: trader.tierColor }}
          >
            {trader.tierLabel}
          </span>
        </div>
        <div className="text-[10px] text-[#8899AA] mt-0.5 truncate">
          {trader.specializationEmoji} {trader.specializationLabel} · Skill {trader.skill.toFixed(1)}
        </div>
        {/* Faux per-trader sparkline — pure visual, gives the card heartbeat */}
        <div className="mt-1.5 opacity-80">
          <TraderSpark
            seed={(trader.id || '').split('').reduce((s, c) => s + c.charCodeAt(0), 0)}
            colour={specMatch ? '#C8A84B' : '#48BB78'}
            width={120}
            height={18}
          />
        </div>
      </div>
      <div className="text-right flex-shrink-0 flex flex-col items-end gap-1">
        <div className="font-mono text-sm text-[#48BB78]">+£{perSec.toFixed(2)}/s</div>
        {specMatch && (
          <div className="text-[9px] text-[#C8A84B] uppercase tracking-widest">
            spec +{Math.round(SPECIALIZATION_BONUS * 100)}%
          </div>
        )}
        <div className="font-mono text-[10px] text-[#8899AA]">
          {fmtCash(trader.salary, { decimals: 0 })}/yr
        </div>
        {/* Train button — small chip showing the cost */}
        {onTrain && (trader.skill || 0) < 11 && (
          <button
            onClick={onTrain}
            disabled={!canTrain}
            className={`text-[10px] mt-1 px-2 py-0.5 rounded border transition ${
              canTrain
                ? 'border-[#C8A84B]/40 text-[#C8A84B] hover:bg-[#C8A84B]/10'
                : 'border-[#1a1f2e] text-[#4a5568] cursor-not-allowed'
            }`}
            title={`Train +0.5 skill · ${fmtCash(trainCost, { decimals: 0 })}`}
          >
            ↑ Train · {fmtCash(trainCost, { decimals: 0 })}
          </button>
        )}
        {(trader.skill || 0) >= 11 && (
          <div className="text-[9px] text-[#C8A84B] uppercase tracking-widest mt-1">
            ★ Maxed
          </div>
        )}
      </div>
      {/* Fire × — small, subtle, top-right corner */}
      {onFire && (
        <button
          onClick={onFire}
          title="Let go"
          className="absolute top-1.5 right-1.5 w-5 h-5 flex items-center justify-center text-[#4a5568] hover:text-[#FC8181] hover:bg-[#FC8181]/10 rounded-md transition-colors text-xs"
        >
          ×
        </button>
      )}
    </div>
  )
}

// NewsTicker — renders active news events. Each card prompts the player to
// react (Long / Hedge / Short) within a 10-second window. After they decide
// (or the timer expires), the card shows the outcome multiplier and a snap
// bonus/penalty applied to AUM.
function NewsTicker({ activeNews, onReact }) {
  if (!activeNews || activeNews.length === 0) return null
  return (
    <div className="mb-4 space-y-2">
      <AnimatePresence>
        {activeNews.map(a => {
          const def = NEWS_EVENTS.find(n => n.id === a.id)
          if (!def) return null
          return <NewsCard key={a.id} active={a} def={def} onReact={onReact} />
        })}
      </AnimatePresence>
    </div>
  )
}

function NewsCard({ active, def, onReact }) {
  const [, setTick] = useState(0)
  useEffect(() => {
    const id = setInterval(() => setTick(t => (t + 1) & 0xffff), 200)
    return () => clearInterval(id)
  }, [])

  const now = Date.now()
  const totalMs     = (active.expiresAt || now) - (active.startedAt || now)
  const remainingMs = Math.max(0, (active.expiresAt || now) - now)
  const pct         = totalMs > 0 ? Math.min(1, remainingMs / totalMs) : 0

  const isBullish = def.tone === 'good'
  const colour    = isBullish ? '#48BB78' : '#FC8181'
  const tone      = isBullish ? 'BREAKING' : 'WARNING'

  // Reaction state: open while no reaction picked AND deadline not passed
  const reactionOpen   = active.reaction == null && (active.deadline || 0) > now
  const reactionLeftMs = Math.max(0, (active.deadline || now) - now)
  const reactionPct    = reactionLeftMs / (NEWS_REACTION_WINDOW_MS || 10_000)

  // Resolved outcome (post-reaction)
  const resolvedMul = active.reaction ? resolveLocal(active.reaction, def) : null
  const resolvedColour = resolvedMul == null ? colour
    : resolvedMul > 1.05 ? '#48BB78'
    : resolvedMul < 0.95 ? '#FC8181'
    : '#A0AEC0'
  const reactionLabel = active.reaction === 'long'  ? 'LONG'
                      : active.reaction === 'short' ? 'SHORT'
                      : active.reaction === 'hedge' ? 'HEDGED'
                      : active.reaction === 'flat'  ? 'IGNORED'
                      : null

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.3 }}
      className="bg-[#0D1220] border rounded-xl overflow-hidden relative"
      style={{ borderColor: `${colour}50` }}
    >
      {/* Top row: headline + tone */}
      <div className="px-3 py-2 flex items-center gap-3 relative">
        <div className="flex-shrink-0 text-xl">{def.emoji}</div>
        <div className="flex-1 min-w-0">
          <div className="flex items-baseline gap-2">
            <span
              className="text-[9px] tracking-widest font-semibold uppercase"
              style={{ color: colour }}
            >
              {tone}
            </span>
            <span className="text-[10px] text-[#8899AA] uppercase tracking-widest">
              {def.commodity === '*' ? 'all desks' : def.commodity}
            </span>
          </div>
          <div className="text-[12px] text-[#F7FAFC] leading-snug mt-0.5">
            {def.headline}
          </div>
        </div>
        <div className="flex-shrink-0 text-right">
          {resolvedMul != null ? (
            <>
              <div className="font-mono text-sm" style={{ color: resolvedColour }}>
                ×{resolvedMul.toFixed(2)}
              </div>
              <div className="text-[9px] text-[#8899AA] uppercase tracking-widest">
                {reactionLabel}
              </div>
            </>
          ) : (
            <div className="text-[9px] text-[#8899AA] font-mono">
              {Math.ceil(remainingMs / 1000)}s
            </div>
          )}
        </div>
        {/* Snap bonus indicator after a reaction */}
        {active.snap != null && Math.abs(active.snap) >= 1 && (
          <motion.div
            initial={{ opacity: 0, y: 0 }}
            animate={{ opacity: [0, 1, 1, 0], y: -28 }}
            transition={{ duration: 1.6 }}
            className="absolute right-3 top-1 font-mono text-xs"
            style={{ color: active.snap >= 0 ? '#48BB78' : '#FC8181' }}
          >
            {active.snap >= 0 ? '+' : ''}{Math.round(active.snap)}
          </motion.div>
        )}
      </div>

      {/* Reaction prompt: 3 buttons + countdown bar */}
      {reactionOpen && (
        <div className="px-3 pb-2.5 pt-1 border-t border-[#1a1f2e]">
          <div className="flex items-center justify-between mb-1.5">
            <div className="text-[9px] tracking-widest text-[#C8A84B] uppercase">
              How do you trade it?
            </div>
            <div className="font-mono text-[10px] text-[#A0AEC0]">
              {(reactionLeftMs / 1000).toFixed(1)}s
            </div>
          </div>
          {/* Reaction countdown */}
          <div className="h-0.5 bg-[#1a1f2e] rounded-full overflow-hidden mb-2">
            <div
              className="h-full transition-all"
              style={{ width: `${reactionPct * 100}%`, background: '#C8A84B' }}
            />
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            <ReactionButton label="Long"  emoji="▲" colour="#48BB78" onClick={() => onReact?.(active.id, 'long')}  />
            <ReactionButton label="Hedge" emoji="◆" colour="#A0AEC0" onClick={() => onReact?.(active.id, 'hedge')} />
            <ReactionButton label="Short" emoji="▼" colour="#FC8181" onClick={() => onReact?.(active.id, 'short')} />
          </div>
        </div>
      )}

      {/* Duration countdown bar at the very bottom */}
      <div
        className="absolute left-0 bottom-0 h-0.5 transition-all"
        style={{ width: `${pct * 100}%`, background: resolvedColour, opacity: 0.6, boxShadow: `0 0 6px ${resolvedColour}` }}
      />
    </motion.div>
  )
}

function ReactionButton({ label, emoji, colour, onClick }) {
  return (
    <button
      onClick={onClick}
      className="px-2 py-2 rounded-lg border bg-[#0A0E1A] active:scale-[0.97] transition flex flex-col items-center gap-0.5"
      style={{ borderColor: `${colour}40`, color: colour }}
    >
      <span className="text-base leading-none">{emoji}</span>
      <span className="text-[10px] uppercase tracking-widest font-semibold">{label}</span>
    </button>
  )
}

// Local mirror of resolveNewsMultiplier so the card can preview the outcome
// without re-importing — kept in sync with the engine's resolver.
function resolveLocal(reaction, evDef) {
  const strength = evDef.multiplier
  const tone = evDef.tone
  if (reaction === 'flat')  return 1.0
  if (reaction === 'hedge') return 1.10
  if (tone === 'good') {
    if (reaction === 'long')  return Math.max(strength, 1.5)
    if (reaction === 'short') return 0.5
  }
  if (tone === 'bad') {
    if (reaction === 'short') return Math.max(1 / strength, 1.5)
    if (reaction === 'long')  return 0.4
  }
  return 1.0
}

// SelectedTraderPanel — appears below the office floor when a desk is clicked.
// Shows the trader's full profile, contribution math, spec match, and the
// Train / Fire actions in one place.
function SelectedTraderPanel({ trader, state, onTrain, onFire, onClose }) {
  const perSec = +traderRevPerSec(trader, state).toFixed(2)
  const officeKey = trader.officeKey || state.offices?.[0]?.key
  const office = (state.offices || []).find(o => o.key === officeKey)
  const specMatch = office && office.specialization === trader.specialization
  const trainCost = trainCostFor(trader)
  const canTrain = (trader.skill || 0) < 11 && state.cash >= trainCost
  const maxed = (trader.skill || 0) >= 11

  return (
    <motion.div
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: 'auto' }}
      exit={{ opacity: 0, height: 0 }}
      transition={{ duration: 0.25 }}
      className="overflow-hidden mt-2"
    >
      <div className="bg-[#0D1220] border border-[#C8A84B]/40 rounded-2xl p-4 flex items-start gap-4 relative">
        <div className="flex-shrink-0">
          <CharacterAvatar appearance={trader.appearance} style={trader.style} size={64} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-baseline gap-2 flex-wrap">
            <span
              className="text-base text-[#F7FAFC]"
              style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
            >
              {trader.name}
            </span>
            <span
              className="text-[10px] uppercase tracking-widest font-semibold"
              style={{ color: trader.tierColor }}
            >
              {trader.tierLabel}
            </span>
            {specMatch && (
              <span className="text-[9px] uppercase tracking-widest text-[#C8A84B]">
                spec +{Math.round(SPECIALIZATION_BONUS * 100)}%
              </span>
            )}
          </div>
          <div className="text-[11px] text-[#A0AEC0] mt-0.5">
            {trader.specializationEmoji} {trader.specializationLabel} · Skill {trader.skill.toFixed(1)} · {office?.label || 'Desk'}
          </div>
          <div className="grid grid-cols-3 gap-2 mt-3 text-[10px]">
            <Mini label="Earning"  value={`+£${perSec.toFixed(2)}/s`} colour="#48BB78" />
            <Mini label="Salary"   value={`${fmtCash(trader.salary, { decimals: 0 })}/yr`} colour="#FC8181" />
            <Mini label={maxed ? 'Maxed' : 'Train'} value={maxed ? '★' : `+0.5 · ${fmtCash(trainCost, { decimals: 0 })}`} colour="#C8A84B" />
          </div>
        </div>
        <div className="flex-shrink-0 flex flex-col items-end gap-2">
          <button
            onClick={onClose}
            className="text-[#A0AEC0] hover:text-[#F7FAFC] text-xs"
            title="Close panel"
          >
            ✕
          </button>
          <div className="flex flex-col gap-1.5">
            {!maxed && (
              <button
                onClick={onTrain}
                disabled={!canTrain}
                className={`text-[11px] px-3 py-1.5 rounded-md transition ${
                  canTrain
                    ? 'bg-[#C8A84B] text-[#0A0E1A] font-semibold hover:bg-[#d4b860] active:scale-95'
                    : 'bg-[#1a1f2e] text-[#4a5568] cursor-not-allowed'
                }`}
              >
                ↑ Train
              </button>
            )}
            <button
              onClick={onFire}
              className="text-[11px] px-3 py-1.5 rounded-md border border-[#FC8181]/40 text-[#FC8181] hover:bg-[#FC8181]/10 transition"
            >
              Let go
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  )
}

// Reused tile used in the trader panel
function Mini({ label, value, colour }) {
  return (
    <div className="bg-[#0A0E1A] border border-[#1a1f2e] rounded-md px-2 py-1.5">
      <div className="text-[9px] text-[#8899AA] uppercase tracking-widest leading-none">{label}</div>
      <div className="font-mono mt-1" style={{ color: colour || '#F7FAFC' }}>{value}</div>
    </div>
  )
}

// TopStatusBar — thin atmospheric strip above the commodity ticker showing
// the current UTC date and which world market sessions are currently open.
function TopStatusBar() {
  const [now, setNow] = useState(new Date())
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60_000)
    return () => clearInterval(id)
  }, [])
  // UTC hour roughly maps sessions:
  //   Asian   00–09 UTC (Tokyo/Singapore)
  //   London  07–16 UTC
  //   NYC     13–22 UTC
  const h = now.getUTCHours()
  const sessions = [
    { key: 'asia',   label: 'Asia',   open: h >= 0  && h < 9  },
    { key: 'london', label: 'London', open: h >= 7  && h < 16 },
    { key: 'nyc',    label: 'NYC',    open: h >= 13 && h < 22 },
  ]
  const dateStr = now.toUTCString().replace(' GMT', '').replace(/^\w+, /, '')
  return (
    <div className="bg-[#04060B] border-b border-[#101522] px-3 py-1 flex items-center justify-between text-[9px] tracking-widest uppercase">
      <div className="flex items-center gap-3">
        <span className="text-[#C8A84B]/70">COmodex Tycoon</span>
        <span className="text-[#4a5568]">·</span>
        <span className="text-[#A0AEC0] font-mono">{dateStr} UTC</span>
      </div>
      <div className="flex items-center gap-3">
        {sessions.map(s => (
          <div key={s.key} className="flex items-center gap-1">
            <span
              className="w-1.5 h-1.5 rounded-full"
              style={{
                background: s.open ? '#48BB78' : '#2D3748',
                boxShadow: s.open ? '0 0 5px rgba(72,187,120,0.7)' : 'none',
                animation: s.open ? 'comodex-session-pulse 1.6s ease-in-out infinite' : 'none',
              }}
            />
            <span className={s.open ? 'text-[#48BB78]' : 'text-[#4a5568]'}>{s.label}</span>
          </div>
        ))}
      </div>
      <style>{`
        @keyframes comodex-session-pulse {
          0%, 100% { opacity: 1; }
          50%      { opacity: 0.4; }
        }
      `}</style>
    </div>
  )
}

// StreakBadge — small floating badge that appears once you have ≥ 2 consecutive
// correct news calls. Reinforces the "active play rewards you" loop.
function StreakBadge({ streak, best }) {
  if (streak < 2) return null
  return (
    <motion.div
      initial={{ opacity: 0, y: -6, scale: 0.92 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0 }}
      transition={{ type: 'spring', stiffness: 280, damping: 22 }}
      className="flex items-center justify-end gap-2 mb-3"
    >
      <div
        className="px-2.5 py-1 rounded-md flex items-center gap-2 text-[11px]"
        style={{
          background: 'linear-gradient(90deg, rgba(200,168,75,0.10), rgba(200,168,75,0.20))',
          border: '1px solid rgba(200,168,75,0.45)',
          boxShadow: '0 0 12px rgba(200,168,75,0.25)',
        }}
      >
        <span className="text-base">🔥</span>
        <span className="font-semibold text-[#C8A84B] tracking-widest uppercase">Streak</span>
        <span className="font-mono text-[#F7FAFC]">×{streak}</span>
        {best > streak && (
          <span className="text-[#A0AEC0] font-mono text-[9px]">best ×{best}</span>
        )}
      </div>
    </motion.div>
  )
}

// OfficeClock — tiny live clock badge per office. Updates every minute.
// Shows the current time in the office's local timezone with a subtle
// pulsing dot to imply "live."
function OfficeClock({ timezone = 'GMT' }) {
  const [now, setNow] = useState(new Date())
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30_000)
    return () => clearInterval(id)
  }, [])
  // Approximate timezone offsets — used for visual flavour, not for trade math
  const tzOffsets = { GMT: 0, CET: 1, EST: -5, CST: -6, SGT: 8, GST: 4 }
  const localMs = now.getTime() + (tzOffsets[timezone] || 0) * 3600_000
  const local = new Date(localMs)
  const hh = String(local.getUTCHours()).padStart(2, '0')
  const mm = String(local.getUTCMinutes()).padStart(2, '0')
  return (
    <div className="flex items-center gap-1.5 text-[9px] text-[#A0AEC0] font-mono px-1.5 py-0.5 rounded border border-[#1a1f2e]">
      <span
        className="w-1.5 h-1.5 rounded-full bg-[#48BB78]"
        style={{ animation: 'comodex-pulse-dot 1.6s ease-in-out infinite' }}
      />
      <span>{hh}:{mm}</span>
      <span className="text-[#4a5568]">{timezone}</span>
      <style>{`
        @keyframes comodex-pulse-dot {
          0%   { opacity: 1; }
          50%  { opacity: 0.3; }
          100% { opacity: 1; }
        }
      `}</style>
    </div>
  )
}

function EmptySlot({ onHire }) {
  return (
    <button
      onClick={onHire}
      className="w-full bg-[#0A0E1A] border border-dashed border-[#2D3748] hover:border-[#C8A84B]/60 hover:bg-[#C8A84B]/5 rounded-2xl p-4 flex items-center justify-center gap-2 text-[12px] text-[#8899AA] hover:text-[#C8A84B] transition-colors"
    >
      <span className="text-base leading-none">+</span>
      <span>Hire a trader</span>
    </button>
  )
}

// Full-screen milestone celebration: big number + label, gold particle field,
// auto-dismisses. Lasts ~1.8 seconds total.
function MilestoneCelebration({ milestone, onDone }) {
  useEffect(() => {
    const t = setTimeout(onDone, 1800)
    return () => clearTimeout(t)
  }, [onDone])

  // 24 particles flying in random directions
  const particles = Array.from({ length: 24 }, (_, i) => {
    const angle = (Math.PI * 2 * i) / 24 + (Math.random() - 0.5) * 0.5
    const dist = 140 + Math.random() * 200
    return { id: i, x: Math.cos(angle) * dist, y: Math.sin(angle) * dist, delay: Math.random() * 0.15 }
  })

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm pointer-events-none"
    >
      {/* Particle field */}
      {particles.map(p => (
        <motion.span
          key={p.id}
          initial={{ x: 0, y: 0, opacity: 1, scale: 0.6 }}
          animate={{ x: p.x, y: p.y, opacity: 0, scale: 1 }}
          transition={{ duration: 1.6, delay: p.delay, ease: 'easeOut' }}
          className="absolute w-1.5 h-1.5 rounded-full bg-[#C8A84B]"
          style={{ boxShadow: '0 0 12px rgba(200,168,75,0.8)' }}
        />
      ))}

      <motion.div
        initial={{ scale: 0.6, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.96, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 240, damping: 18 }}
        className="text-center"
      >
        <div className="text-[10px] tracking-[0.5em] text-[#C8A84B]/80 uppercase mb-2">
          Milestone
        </div>
        <div
          className="text-5xl sm:text-6xl text-[#C8A84B] font-mono mb-2"
          style={{
            fontFamily: "'Playfair Display', Georgia, serif",
            textShadow: '0 0 32px rgba(200,168,75,0.5)',
          }}
        >
          {fmtCash(milestone.value, { decimals: 0 })}
        </div>
        <div
          className="text-base text-[#F7FAFC] italic"
          style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
        >
          {milestone.label}
        </div>
      </motion.div>
    </motion.div>
  )
}
