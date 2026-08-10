import React, { useEffect, useMemo, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useStore, scheduledEventsForToday, rollShock, currentPnL, totalEquity } from '../state/store.jsx'
import { mulberry32 } from '../engine/prng.js'
import { generateBrief, extractSignal } from '../engine/brief.js'
import BriefSignalCard from './BriefSignalCard.jsx'
import GlossaryText from './GlossaryText.jsx'
import CareerEventCard from './CareerEventCard.jsx'
import { selectDailyCareerEvent, applyCareerEventChoice, isLifeEvent } from '../engine/careerEventEngine.js'
import { COMMODITIES } from '../engine/commodities.js'
import { deskLabelForFirm, deskPoolForFirm, firmById } from '../data/firms.js'
import { gold, status, surface, text as ink } from '../styles/tokens.js'
import { playerSpecialisation } from '../engine/specialisation.js'
import { rankById } from '../engine/ranks.js'
import { cohortProgress } from '../engine/cohortPromotion.js'
import { CITIES, CITY_ORDER } from '../data/cities.js'
import { fmtUSD, fmtPct } from '../utils/format.js'
import Markets from './Markets.jsx'
import Positions from './Positions.jsx'
import EventCard from './EventCard.jsx'
import StatBars from './StatBars.jsx'
import CharacterCard from './CharacterCard.jsx'
import Leaderboard from './Leaderboard.jsx'
import WorldClock from './WorldClock.jsx'
import AmbientFeed from './AmbientFeed.jsx'
import CareerTimeline from './CareerTimeline.jsx'
import TutorialGate from './TutorialGate.jsx'
import TimeControlBar from './TimeControlBar.jsx'
import CohortLeaderboard from './CohortLeaderboard.jsx'
import DeskCharacters from './DeskCharacters.jsx'
import DayTimeline from './DayTimeline.jsx'
import WeeklyReport from './WeeklyReport.jsx'
import { generateWeeklyReport } from '../engine/weeklyReport.js'
import { calendarFor } from '../state/calendar.js'
import MarketRegime from './MarketRegime.jsx'
import DeskBanter from './DeskBanter.jsx'
import BreakingNews from './BreakingNews.jsx'
import ClientRequestCard from './ClientRequestCard.jsx'
import CrisisOverlay from './CrisisOverlay.jsx'
import ResearchPanel from './ResearchPanel.jsx'
import TransferMarket from './TransferMarket.jsx'
import LegacyPanel from './LegacyPanel.jsx'
import SpreadModal from './SpreadModal.jsx'
import OptionsModal from './OptionsModal.jsx'
import SabbaticalScreen from './SabbaticalScreen.jsx'
import CareerTrackScreen from './CareerTrackScreen.jsx'
import RegulatoryArc from './RegulatoryArc.jsx'
import SocialEventCard from './SocialEventCard.jsx'
import RiskDashboard from './RiskDashboard.jsx'
import RumourMill from './RumourMill.jsx'
import TradingPlanBar from './TradingPlanBar.jsx'
import NewsTicker from './NewsTicker.jsx'
import MonthlyCheckIn from './MonthlyCheckIn.jsx'
import { canFoundFirm } from '../engine/firmFounding.js'
import FirmFoundingModal from './FirmFoundingModal.jsx'
import { useSound } from '../utils/useSound.js'
import { currentPhasedPhase, PHASED_EVENTS } from '../engine/phasedEvents.js'
import ForecastGame from './ForecastGame.jsx'
import HotTake from './HotTake.jsx'
import StalenessAlert from './StalenessAlert.jsx'
import MDLimitAlert from './MDLimitAlert.jsx'
import CatalystCalendar from './CatalystCalendar.jsx'
import StressTest from './StressTest.jsx'
import QuarterlyReview from './QuarterlyReview.jsx'
import FactionPanel from './FactionPanel.jsx'
import ResearchNote from './ResearchNote.jsx'
import SuperCycleIndicator from './SuperCycleIndicator.jsx'
import PriceAlertPanel from './PriceAlertPanel.jsx'
import RetirementCountdownWidget from './RetirementCountdownWidget.jsx'
import TradingRulesPanel from './TradingRulesPanel.jsx'
import MentorsNotebook from './MentorsNotebook.jsx'
import CrisisPlaybook from './CrisisPlaybook.jsx'
import ForwardCurvePanel from './ForwardCurvePanel.jsx'
import SentimentGauge from './SentimentGauge.jsx'
import PositionSizingAdvisor from './PositionSizingAdvisor.jsx'
import WeeklyChallenges from './WeeklyChallenges.jsx'
import WhatIfReplay from './WhatIfReplay.jsx'
import SeasonalPatternPanel from './SeasonalPatternPanel.jsx'
import LegacyRival from './LegacyRival.jsx'
import AnnualDeskAwards from './AnnualDeskAwards.jsx'
import DemotionWarning from './DemotionWarning.jsx'
import YearEndBonus from './YearEndBonus.jsx'
import ColleagueTradeIdea from './ColleagueTradeIdea.jsx'
import SyndicateTrade from './SyndicateTrade.jsx'
import PortfolioMandatePanel from './PortfolioMandatePanel.jsx'
import EconomicSurpriseAlert from './EconomicSurpriseAlert.jsx'
import RegimeTransitionScreen from './RegimeTransitionScreen.jsx'
import LegacyTradeScreen from './LegacyTradeScreen.jsx'
import IntradayTicker from './IntradayTicker.jsx'
import CommodityArcCard from './CommodityArcCard.jsx'
import NPCStoryCard from './NPCStoryCard.jsx'
import RivalLeaderboard from './RivalLeaderboard.jsx'
import CommodityHeatMap from './CommodityHeatMap.jsx'
import DeskPulse from './DeskPulse.jsx'
import DeskVoice from './DeskVoice.jsx'
import ChallengeModeScreen from './ChallengeModeScreen.jsx'
import CityArcCard from './CityArcCard.jsx'
import RankObjectivesPanel from './RankObjectivesPanel.jsx'
import AnalystHiringPanel from './AnalystHiringPanel.jsx'
// Career bible Feature 22 — Protégé Hub (self-gates on state.juniorTrader,
// which the engine creates only at Partner rank).
import ProtegeHub from './ProtegeHub.jsx'
// Career bible Feature 11 — Visual Trading Floor.
import TradingFloor from './TradingFloor.jsx'
import CohortSidebar from './CohortSidebar.jsx'
import CohortQuarterlyReview from './CohortQuarterlyReview.jsx'
import CohortPromotionStatus from './CohortPromotionStatus.jsx'
import TransferOffers from './TransferOffers.jsx'
import PartnerArcsPanel from './PartnerArcsPanel.jsx'
import ManageOutCinematic from './ManageOutCinematic.jsx'
import PartnerRetirementCinematic from './PartnerRetirementCinematic.jsx'
import CrossTrainingPanel from './CrossTrainingPanel.jsx'
import CohortChatToast from './CohortChatToast.jsx'
import CohortSocialPanel from './CohortSocialPanel.jsx'
import MorningRoutine from './MorningRoutine.jsx'
import RankContentPanel from './RankContentPanel.jsx'
import TradingExtras from './TradingExtras.jsx'
import TradeJournalWeeklyGrade from './TradeJournalWeeklyGrade.jsx'
import CareerArcCinematic from './CareerArcCinematic.jsx'
import CityWorldPanel from './CityWorldPanel.jsx'
import CareerArchivePage from './CareerArchivePage.jsx'
import RivalryArcCard from './RivalryArcCard.jsx'
// Career bible Feature 15 — Research Arm.
import ResearchArm from './ResearchArm.jsx'
import ClientPortfolioPanel from './ClientPortfolioPanel.jsx'
import FundamentalsPanel from './FundamentalsPanel.jsx'
import EconomicCycleMeter from './EconomicCycleMeter.jsx'
import SeasonLeaderboard from './SeasonLeaderboard.jsx'
import GeopoliticalCrisisScreen from './GeopoliticalCrisisScreen.jsx'
import DeskCultureEvent from './DeskCultureEvent.jsx'
import AnnualReportScreen from './AnnualReportScreen.jsx'
import TradeBuilderWizard from './TradeBuilderWizard.jsx'
import GuidedTutorial from './GuidedTutorial.jsx'
import DayTransition from './DayTransition.jsx'
import EquitySparkline from './EquitySparkline.jsx'
import SquawkBox from './SquawkBox.jsx'
import BriefBreakdown from './BriefBreakdown.jsx'
import FirstTradeWalkthrough from './FirstTradeWalkthrough.jsx'
// Career bible Feature 2 — prologue cinematic that fires once on day 1.
import DayOneCinematic from './DayOneCinematic.jsx'
import DailyMarketQuestion from './DailyMarketQuestion.jsx'
import PWAInstallPrompt from './PWAInstallPrompt.jsx'
import DayCloseSummary from './DayCloseSummary.jsx'
import ExpertTake from './ExpertTake.jsx'
import WeeklyQuiz from './WeeklyQuiz.jsx'
// Monday rituals — these used to be reachable only by navigating to
// Weekly → MD Review / Mentor. They now come to the player on Monday.
import MDWeeklyConversation from './MDWeeklyConversation.jsx'
import MentorLetter from './MentorLetter.jsx'
import EventDebrief from './EventDebrief.jsx'
import RegimeOnboardingCard from './RegimeOnboardingCard.jsx'
import ThesisGrader from './ThesisGrader.jsx'
import TradeAutopsy from './TradeAutopsy.jsx'
import { shouldAutopsy } from '../engine/autopsy.js'
import DailyMission from './DailyMission.jsx'
import CohortConsensus from './CohortConsensus.jsx'
import { pickDailyMission } from '../engine/missions.js'
import MarketStoryline from './MarketStoryline.jsx'
import { STORYLINES, pickStoryline, getStorylineDay, resolveStoryline } from '../engine/storylines.js'
import MondayRecap from './MondayRecap.jsx'
import ThesisConfirmation from './ThesisConfirmation.jsx'
import SituationFeedbackCard from './SituationFeedbackCard.jsx'
import StatGainToast from './StatGainToast.jsx'
import TheCall from './TheCall.jsx'
import WeeklyReckoning from './WeeklyReckoning.jsx'
// Career bible Feature 9 — Friday Cocktail weekly Spotify-Wrapped-style card.
import FridayCocktail from './FridayCocktail.jsx'
// Career bible Feature 8 — scripted "where were you when" moments.
import WhereWereYouCard from './WhereWereYouCard.jsx'
// Career bible Feature 23 — Mental Health Texture (early burnout warning).
import BurnoutWarning from './BurnoutWarning.jsx'
// Career bible Feature 14 — Annual Gala year-end ceremony.
import AnnualGala from './AnnualGala.jsx'

// A Monday ritual that announces itself in the day flow and opens in
// place — so the player is told something is waiting rather than having
// to go looking for it, without a full-screen interruption for content
// that is a read rather than a decision.
function FoldedRitual({ title, sub, children }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="card overflow-hidden">
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full px-4 py-3 flex items-center justify-between text-left hover:border-gold/40 transition-colors"
      >
        <span>
          <span className="block text-data font-semibold text-text-primary">{title}</span>
          <span className="block text-micro text-text-secondary mt-0.5">{sub}</span>
        </span>
        <span className="text-micro mono uppercase tracking-widest text-gold whitespace-nowrap ml-4">
          {open ? 'Close' : 'Read →'}
        </span>
      </button>
      {open && <div className="px-1 pb-1">{children}</div>}
    </div>
  )
}

const PHASES = ['weekly', 'brief', 'situation', 'event', 'trading', 'eod']

const PHASE_INTROS = {
  situation: {
    title: 'Desk Decision',
    body: 'Each day you\'ll face a real desk scenario. Your choice affects your Risk, Decision, and Knowledge stats — which determine your promotion timeline. There\'s no perfect answer.',
  },
  event: {
    title: 'Market Event',
    body: 'News breaks. Variables shift. Prices move. You can\'t control events — only how you position before them. Watch how each event maps to the commodity fundamentals.',
  },
  trading: {
    title: 'Trading Window',
    body: 'This is where your edge is built. Open positions based on the morning brief signal. Write a thesis for large trades — it\'s graded at end of day.',
  },
  eod: {
    title: 'End of Day',
    body: 'See what moved and why. Your thesis is graded against the actual price move. This is where you learn — not when you\'re right, but when you review why.',
  },
}

function parseBriefBullets(brief, state) {
  const sentences = (brief || '').split(/\.\s+/).filter(Boolean)
  const marketLine = sentences[0] ? sentences[0].trim() + '.' : 'Markets opening with mixed signals.'
  const catalystLine = sentences[1] ? sentences[1].trim() + '.' : 'Watch for volatility around key levels.'
  const positions = state.positions || []
  const openPnL = positions.reduce((s, p) => s + (p.unrealisedPnl || 0), 0)
  const bookLine = positions.length === 0
    ? 'No open positions — clean slate today.'
    : `${positions.length} open position${positions.length > 1 ? 's' : ''} · ${openPnL >= 0 ? '+' : ''}$${Math.round(openPnL).toLocaleString()} unrealised`
  return { marketLine, catalystLine, bookLine }
}

function TomorrowEventWarning({ event }) {
  if (!event) return null
  return (
    <div className="rounded-lg border border-yellow-500/40 bg-yellow-500/8 px-3 py-2.5 flex gap-3">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="flex-shrink-0 mt-0.5 text-yellow-300">
        <path d="M12 9v4M12 17h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" />
      </svg>
      <div>
        <div className="text-xs font-semibold text-yellow-300">
          {event.daysAway === 1 ? 'Tomorrow:' : `In ${event.daysAway} days:`} {event.title}
        </div>
        <div className="text-[11px] text-yellow-300/70 mt-0.5">{event.advice}</div>
      </div>
    </div>
  )
}

function PhaseIntroCard({ phaseKey, onDismiss }) {
  const intro = PHASE_INTROS[phaseKey]
  if (!intro) return null
  return (
    <motion.div
      initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
      className="card border border-gold/30 bg-gold/5 p-4 space-y-2"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-gold">{intro.title}</span>
          <span className="text-[9px] text-gold/60 uppercase tracking-wider mono">First time</span>
        </div>
        <button onClick={onDismiss} className="text-text-secondary hover:text-text-primary text-sm">✕</button>
      </div>
      <p className="text-xs text-text-secondary leading-relaxed">{intro.body}</p>
      <button
        onClick={onDismiss}
        className="text-xs text-gold hover:text-gold/80 font-medium"
      >
        Got it →
      </button>
    </motion.div>
  )
}

// ONE-THING-FIRST: during the morning brief the rails fold behind a single
// "Desk intel" disclosure so the brief card is the only focal point. The
// <details> element stays mounted across phases — panel state survives —
// and outside the brief phase it is forced open with the summary hidden,
// which preserves the existing trading-phase density exactly.
function DeskIntelGroup({ demoted, children }) {
  const [open, setOpen] = useState(false)
  return (
    <details
      open={demoted ? open : true}
      onToggle={e => { if (demoted) setOpen(e.target.open) }}
      className="space-y-3"
    >
      <summary
        hidden={!demoted}
        className="card px-3 min-h-[44px] flex items-center justify-between cursor-pointer select-none list-none [&::-webkit-details-marker]:hidden"
      >
        <span className="text-micro mono uppercase tracking-widest text-text-secondary">Desk intel</span>
        <span className="text-micro mono text-text-secondary">{open ? 'Fold' : 'Open'}</span>
      </summary>
      {children}
    </details>
  )
}

// Top-level error boundary — catches render errors in any child without blanking the screen
class DailyLoopBoundary extends React.Component {
  constructor(p) { super(p); this.state = { err: null } }
  static getDerivedStateFromError(err) { return { err } }
  componentDidCatch(err, info) { console.error('[DailyLoop] render error:', err, info) }
  render() {
    if (this.state.err) {
      return (
        <div className="flex flex-col items-center justify-center min-h-screen gap-4 p-8 text-center">
          <div className="text-micro text-text-secondary uppercase tracking-widest">Render Error</div>
          <div className="text-h font-semibold text-text-primary">Something went wrong on the desk.</div>
          <div className="mono text-micro text-loss max-w-xl">{String(this.state.err?.message || this.state.err)}</div>
          <button className="btn-primary mt-2" onClick={() => this.setState({ err: null })}>
            Try to recover →
          </button>
        </div>
      )
    }
    return this.props.children
  }
}

// Section-level error boundary — isolates phase crashes so the rest of the UI stays up
class SectionBoundary extends React.Component {
  constructor(p) { super(p); this.state = { err: null } }
  static getDerivedStateFromError(err) { return { err } }
  render() {
    if (this.state.err) return (
      <div className="card p-4 border border-loss/30 text-data">
        <div className="text-loss text-micro mb-1">Section failed to render</div>
        <div className="text-text-secondary text-micro">{String(this.state.err?.message || '')}</div>
        <button className="btn text-micro mt-2" onClick={() => this.setState({ err: null })}>Retry</button>
      </div>
    )
    return this.props.children
  }
}

export default function DailyLoop() {
  return <DailyLoopBoundary><DailyLoopInner /></DailyLoopBoundary>
}

function DailyLoopInner() {
  const [archiveOpen, setArchiveOpen] = useState(false)
  const [deepDeskOpen, setDeepDeskOpen] = useState(false)
  const { state, dispatch } = useStore()
  const [phase, setPhase] = useState(() => isMonday(state) ? 'weekly' : 'brief')
  const [eventQueue, setEventQueue] = useState([])
  const [jumpAnim, setJumpAnim] = useState(null)   // {remaining, target, label}
  const [breakingEvent, setBreakingEvent] = useState(null)  // F3: event pending breaking-news flash
  const [showSpread, setShowSpread] = useState(false)
  const [showOptions, setShowOptions] = useState(false)
  const [showFirmFounding, setShowFirmFounding] = useState(false)
  const [showStressTest, setShowStressTest] = useState(false)
  const [transitioning, setTransitioning] = useState(false)
  const [prevPrices, setPrevPrices] = useState(null)
  const [showDayClose, setShowDayClose] = useState(false)
  const [dayCloseData, setDayCloseData] = useState(null)
  const [briefQuestionDone, setBriefQuestionDone] = useState(false)
  const [quizDone, setQuizDone] = useState(false)
  const [showStopLossNudge, setShowStopLossNudge] = useState(false)
  const [seenRegime, setSeenRegime] = useState(null)
  const [showMondayRecap, setShowMondayRecap] = useState(() => isMonday(state) && (state.daysPlayed || 0) >= 5)
  const [confirmedTrade, setConfirmedTrade] = useState(null)
  const [showMarketContext, setShowMarketContext] = useState(false)
  const [situationFeedback, setSituationFeedback] = useState(null) // { choice, effect }
  const [statGains, setStatGains] = useState([])
  const prevStatsRef = useRef(null)
  const { playAlert, playEvent, playProfit, playLoss } = useSound()
  const [showPeekPositions, setShowPeekPositions] = useState(false)
  const [signalRevealed, setSignalRevealed] = useState(false)
  const [signalRevealable, setSignalRevealable] = useState(false)
  // Career event card — fires once per day during brief phase
  const [careerEvent, setCareerEvent] = useState(null)          // active event object
  const [careerEventFiredDay, setCareerEventFiredDay] = useState(null) // dayIndex when it fired

  // On mount, ensure today is started
  useEffect(() => {
    if (!state.calendar) {
      dispatch({ type: 'START_DAY' })
    }
  }, [])

  // Generate brief once per day
  useEffect(() => {
    if (state.calendar && !state.todayBrief?.generated) {
      const result = generateBrief({ ...state, city: CITIES[state.cityId] })
      // Backward compatible: brief.js now returns { text, citedConsequence }
      const text = typeof result === 'string' ? result : result.text
      const citedConsequence = typeof result === 'string' ? false : result.citedConsequence
      dispatch({ type: 'SET_BRIEF', text, citedConsequence })
    }
  }, [state.calendar?.abs])

  // Monday: ensure a weekly report is generated and phase reset to 'weekly'
  useEffect(() => {
    if (!state.calendar) return
    if (!isMonday(state)) return
    const existing = state.weeklyReports?.find(r => r.triggeredDay === state.dayIndex)
    if (!existing) {
      const report = generateWeeklyReport(state)
      dispatch({ type: 'SAVE_WEEKLY_REPORT', report })
    } else if (!state.currentWeeklyReportId) {
      dispatch({ type: 'SAVE_WEEKLY_REPORT', report: existing })
    }
  }, [state.calendar?.abs])

  // Draw a card if today hasn't been checked yet. situationCheckedDay lets
  // DRAW_CARD say "checked, nothing due" without this re-firing every render.
  useEffect(() => {
    if (phase === 'situation' && state.situationCheckedDay !== state.dayIndex) {
      dispatch({ type: 'DRAW_CARD' })
    }
  }, [phase, state.dayIndex])

  // Situation cards are occasional, not daily — skip straight to the event
  // phase on a quiet day, same pattern the event phase already uses to skip
  // to trading when nothing's queued.
  useEffect(() => {
    if (phase === 'situation' && !state.todayCard && state.situationCheckedDay === state.dayIndex) {
      setPhase('event')
    }
  }, [phase, state.todayCard, state.situationCheckedDay, state.dayIndex])

  // Detect regime changes and prompt onboarding card
  useEffect(() => {
    const regime = state.marketRegime || state.regime
    if (regime && !(state.seenRegimeIds || []).includes(regime)) {
      setSeenRegime(regime)
    }
  }, [state.marketRegime, state.regime])

  // Assign a new mission at the start of each day (brief phase)
  useEffect(() => {
    if (phase === 'brief' && (!state.currentMission || state.currentMission.completed)) {
      const mission = pickDailyMission(state)
      dispatch({ type: 'SET_MISSION', mission: { ...mission, completed: false } })
    }
  }, [state.dayIndex, phase])

  // Start a new storyline when none is active
  useEffect(() => {
    if ((state.activeStorylines || []).some(s => !s.resolved)) return
    const sl = pickStoryline(state)
    if (sl) dispatch({ type: 'START_STORYLINE', storylineId: sl.id, commodityId: sl.commodity, startDay: state.dayIndex })
  }, [state.dayIndex])

  // Resolve a storyline that has run its full duration
  useEffect(() => {
    const active = (state.activeStorylines || []).find(s => !s.resolved)
    if (!active) return
    const sl = STORYLINES.find(s => s.id === active.id)
    if (!sl) return
    const age = state.dayIndex - active.startDay
    if (age >= sl.days.length) {
      const outcome = resolveStoryline(sl)
      dispatch({ type: 'RESOLVE_STORYLINE', storylineId: active.id, outcome })
    }
  }, [state.dayIndex, state.activeStorylines])

  // Stat gain toast: watch state.stats for changes and show toast
  useEffect(() => {
    const stats = state.stats || {}
    if (!prevStatsRef.current) { prevStatsRef.current = stats; return }
    const gains = []
    for (const key of ['risk', 'decision', 'knowledge']) {
      const delta = (stats[key] || 0) - (prevStatsRef.current[key] || 0)
      if (delta !== 0) gains.push({ stat: key, delta })
    }
    prevStatsRef.current = stats
    if (gains.length) setStatGains(gains)
  }, [state.stats])

  // Signal is revealable immediately in the brief phase — no artificial wait.
  useEffect(() => {
    if (phase !== 'brief') { setSignalRevealed(false); setSignalRevealable(false); return }
    setSignalRevealable(true)
  }, [phase])

  // Day-365 career-track offer — fires once when the player crosses two years
  useEffect(() => {
    if (state.careerTrack) return
    if (state.pendingCareerTrack) return
    if ((state.daysPlayed || 0) < 365) return
    dispatch({ type: 'OFFER_CAREER_TRACK' })
  }, [state.daysPlayed, state.careerTrack, state.pendingCareerTrack])

  // Career event: select and show once per day, during brief phase, after daysPlayed > 2
  useEffect(() => {
    if (phase !== 'brief') return
    if (!state.calendar) return
    if ((state.daysPlayed || 0) < 3) return  // let tutorial breathe first
    if (careerEventFiredDay === state.dayIndex) return  // already fired today
    if (careerEvent) return  // one is already showing
    try {
      const ev = selectDailyCareerEvent(state)
      if (ev) {
        // Small delay so the brief card has a moment to render first
        const t = setTimeout(() => {
          setCareerEvent(ev)
          setCareerEventFiredDay(state.dayIndex)
        }, 800)
        return () => clearTimeout(t)
      }
    } catch (err) {
      console.error('[DailyLoop] career event selection error:', err)
    }
  }, [phase, state.dayIndex, state.calendar])

  // ThesisConfirmation: check for today's closed trades with a thesis at EOD
  useEffect(() => {
    if (phase !== 'eod') return
    const todayTrades = (state.closedTrades || []).filter(t => t.exitDay === state.dayIndex && t.thesis && t.pnl !== 0)
    if (todayTrades.length > 0 && !confirmedTrade) {
      // Show the most dramatic trade (highest abs pnl)
      const best = todayTrades.reduce((a, b) => Math.abs(a.pnl) > Math.abs(b.pnl) ? a : b)
      setConfirmedTrade(best)
    }
  }, [phase, state.closedTrades?.length])

  // When entering 'event' phase, gather scheduled+shock events and apply them sequentially
  useEffect(() => {
    if (phase === 'event' && eventQueue.length === 0) {
      const scheduled = scheduledEventsForToday(state)
      const shock = rollShock(state)
      const queue = [...scheduled]
      if (shock) queue.push(shock)
      // F2: Also check if there's a phased event card to show before going to trading
      const hasPhasedCard = !!currentPhasedPhase(state)
      if (queue.length === 0 && !hasPhasedCard) setPhase('trading')
      else {
        setEventQueue(queue)
        // F3: Trigger breaking news flash for extreme events
        const firstExtreme = queue.find(ev => ev.category === 'extreme')
        if (firstExtreme) { playAlert(); setBreakingEvent(firstExtreme) }
      }
    }
  }, [phase, eventQueue.length])

  const advancePhase = () => {
    const idx = PHASES.indexOf(phase)
    // Weekly → Brief on Monday
    if (phase === 'weekly') { setPhase('brief'); return }
    setPhase(PHASES[Math.min(idx + 1, PHASES.length - 1)])
  }

  // Stop-loss nudge: warn before closing trading if positions have no stop-loss
  const handleEndTrading = () => {
    const openWithoutStop = (state.positions || []).filter(p => !p.stopLoss && !p.sl)
    if (openWithoutStop.length > 0 && !showStopLossNudge) {
      setShowStopLossNudge(true)
      return
    }
    setShowStopLossNudge(false)
    advancePhase()
  }

  // One-click step. Handles each phase transition. Used by both manual
  // "Next Day" and auto-run tick. Returns true if it advanced.
  const stepOnce = () => {
    if (state.promotionPending || state.currentWeeklyReportId) return  // blocking UI handles its own advancement
    if (phase === 'weekly')  { advancePhase(); return }
    if (phase === 'brief')   { advancePhase(); return }
    if (phase === 'situation') return  // needs user input
    if (phase === 'event')   return    // needs user input on each event
    if (phase === 'trading') { advancePhase(); return }
    if (phase === 'eod')     { finishDay(); return }
  }

  // True when auto-run / next-day button should be actionable
  const canAdvance = !state.promotionPending && !state.currentWeeklyReportId
    && phase !== 'situation' && phase !== 'event'

  const blockReason = (phase === 'situation' || phase === 'event') ? 'decision' : null

  const seenIntros = state.seenFeatureIntros || []

  const handleIntroSeen = (feature) => {
    dispatch({ type: 'SET_FEATURE_INTRO_SEEN', feature })
  }

  // Check if current phase needs an intro
  const currentPhaseIntroKey = ['situation', 'event', 'trading', 'eod'].includes(phase) ? phase : null
  const showPhaseIntro = currentPhaseIntroKey &&
    PHASE_INTROS[currentPhaseIntroKey] &&
    !seenIntros.includes(currentPhaseIntroKey)

  const onEventResolve = (ev, react) => {
    // Seeded so a given seed reproduces the same event outcomes. Salted by
    // the event's own id (not just the day) since several events can
    // resolve in one day and each needs an independent stream.
    const idHash = [...(ev.id || '')].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 0)
    const eventRng = mulberry32((state.seed + state.dayIndex * 71 + idHash) >>> 0)
    const result = ev.apply(state, eventRng)
    dispatch({ type: 'APPLY_EVENT', result, source: ev.id })
    if (ev.once) dispatch({ type: 'CONSUME_EXTREME', id: ev.id })
    playEvent()
    setEventQueue(q => q.slice(1))
    if (eventQueue.length <= 1) setPhase('trading')
  }

  // F3: Show breaking news flash for extreme/major events before revealing EventCard
  const handleBreakingDismiss = () => setBreakingEvent(null)

  // Jump forward N days, firing STEP_MARKET each day. The user has already
  // confirmed they want to skim — we do NOT stop mid-jump on scheduled events
  // (those will resolve in the event log). Uses a short delay between dispatches
  // so the calendar and charts animate visibly.
  const jumpForward = async (n, opts = {}) => {
    const total = Math.max(1, n | 0)
    setJumpAnim({ remaining: total, total })
    for (let i = 0; i < total; i++) {
      dispatch({ type: 'STEP_MARKET' })
      dispatch({ type: 'START_DAY' })
      // eslint-disable-next-line no-await-in-loop
      await new Promise(r => setTimeout(r, 60))
      setJumpAnim({ remaining: total - i - 1, total })
    }
    setJumpAnim(null)
    // Reset phase based on the new day
    setPhase(isMonday(state) ? 'weekly' : 'brief')
    setEventQueue([])
  }

  const finishDay = () => {
    // Snapshot current prices before the day closes
    setPrevPrices({ ...state.prices })
    // Show the animated day transition overlay first
    setTransitioning(true)
    // The transition calls onComplete after ~850ms, which then steps the market
  }

  const handleTransitionComplete = () => {
    setTransitioning(false)
    // Compute day close data before stepping market
    const COMMODITY_SYMBOLS = { CRUDE: 'CL', NATGAS: 'NG', GOLD: 'XAU', COPPER: 'HG', WHEAT: 'ZW' }
    let biggestMove = null
    let biggestPct = 0
    if (prevPrices && state.prices) {
      for (const [id, sym] of Object.entries(COMMODITY_SYMBOLS)) {
        const prev = prevPrices[id]
        const cur = state.prices[id]
        if (prev && cur) {
          const pct = ((cur - prev) / prev) * 100
          if (Math.abs(pct) > Math.abs(biggestPct)) {
            biggestPct = pct
            biggestMove = { commodity: id, symbol: sym, pct }
          }
        }
      }
    }
    // Get today's events from eventLog (last 3 entries today)
    const todayEvents = (state.eventLog || [])
      .filter(e => e.day === state.dayIndex)
      .slice(-3)
      .map(e => e.title || e.log || e.id)
      .filter(Boolean)
    // Compute open position daily P&L approx
    let positionPnl = 0
    for (const p of state.positions || []) {
      if (p.type === 'spread' || p.type === 'option') continue
      const prev = prevPrices?.[p.commodityId] || p.entryPrice
      const cur = state.prices?.[p.commodityId] || prev
      const qty = (p.notional || 0) / p.entryPrice
      const sign = p.direction === 'long' ? 1 : -1
      positionPnl += (cur - prev) * qty * sign
    }
    // Key insight based on biggest move
    let keyInsight = null
    if (biggestMove) {
      const insightMap = {
        CRUDE: biggestMove.pct > 0 ? "Crude rallied — check OPEC compliance and EIA data in tomorrow's brief." : 'Crude fell — inventory builds or demand concerns may be driving this.',
        NATGAS: biggestMove.pct > 0 ? 'Gas bid higher — watch storage levels relative to seasonal norms.' : 'Gas softer — storage comfortable or demand disappointing.',
        GOLD: biggestMove.pct > 0 ? 'Gold moved higher — typically driven by real rate moves or safe-haven demand.' : 'Gold fell — risk-on sentiment or rising real yields may be the cause.',
        COPPER: biggestMove.pct > 0 ? 'Copper up — watch Chinese PMI and infrastructure data for follow-through.' : 'Copper fell — manufacturing data or China demand concerns weighing.',
        WHEAT: biggestMove.pct > 0 ? 'Wheat higher — check Black Sea disruption levels and harvest data.' : 'Wheat lower — harvest yields or reduced geopolitical risk easing supply concerns.'
      }
      keyInsight = insightMap[biggestMove.commodity] || null
    }
    const closeData = { date: state.calendar?.label, biggestMove, eventsFired: todayEvents, totalPositionPnl: positionPnl, keyInsight }
    setDayCloseData(closeData)
    setShowDayClose(true)
    dispatch({ type: 'STEP_MARKET' })
    setTimeout(() => {
      const summary = { date: state.calendar?.label, message: 'A day on the desk closes.' }
      dispatch({ type: 'BUILD_DAY_SUMMARY', summary })
      if (state.pendingPromotion) dispatch({ type: 'REVEAL_PROMOTION' })
      setPhase('brief')
      setBriefQuestionDone(false)
      setEventQueue([])
      dispatch({ type: 'START_DAY' })
    }, 200)
  }

  // Career bible Feature 2 — Day One Cinematic: full-screen prologue that
  // preempts every other interruption on the first day of a new save. Fires
  // exactly once per save (cinematicSeen sticky flag) so a player returning
  // mid-career never sees it again.
  if ((state.daysPlayed || 0) === 0 && !state.cinematicSeen) return <DayOneCinematic />

  // Career bible Feature 8 — Where Were You When card. Preempts the day
  // when a scripted moment is queued. Dispatch from App.jsx detects
  // eligibility; this just renders.
  if (state.pendingWhereWereYou) return <WhereWereYouCard />

  // Career bible Feature 14 — Annual Gala year-end ceremony. Self-stamps
  // lastGalaDay on dismiss so it only fires once per year.
  if (state.pendingGala) return <AnnualGala />

  // Career bible Feature 9 — Friday Cocktail: weekly Spotify-Wrapped-style
  // card. Fires on Friday EOD (calendar.dayOfWeek === 5) after a full week
  // of play, gated by lastCocktailDay so it only fires once per Friday.
  try {
    const isFriday = state.calendar?.dayOfWeek === 5
    const lastSeen = state.lastCocktailDay || 0
    const hasNotFiredThisFriday = state.dayIndex - lastSeen >= 6
    if (isFriday && state.eodReady && state.daysPlayed >= 5 && hasNotFiredThisFriday) {
      return <FridayCocktail onClose={() => { /* state mutated via dispatch in component */ }} />
    }
  } catch {}

  // Year-end bonus — full-screen before returning to desk
  if (state.yearEndBonus) return <YearEndBonus />
  // Regime transition — dramatic full-screen notification
  if (state.pendingRegimeTransition) return <RegimeTransitionScreen />
  // Legacy trade (offer or result) — endgame cinematic
  if (state.legacyTradeOffer || state.legacyTradeResult) return <LegacyTradeScreen />
  // F5: Headhunter offer blocks the desk
  if (state.headhunterOffer) return <TransferMarket />
  if (state.quarterlyReview) return <QuarterlyReview />
  // Burnout: sabbatical blocks the desk until rest period is served
  if (state.sabbatical) return <SabbaticalScreen />
  // Day-365 career-track pick — full-screen blocker, one choice
  if (state.pendingCareerTrack && !state.careerTrack) return <CareerTrackScreen />
  // Monthly MD check-in — blocks until dismissed
  if (state.monthlyCheckIn) return <MonthlyCheckIn onDismiss={() => dispatch({ type: 'DISMISS_MONTHLY_CHECKIN' })} />

  // Challenge mode failure — career ended
  if (state.challengeFailed) return <ChallengeModeScreen />
  // Annual report — shown after year-end bonus is collected
  if (state.annualReport) return <AnnualReportScreen />
  // Geopolitical crisis — brief blocking screen before trading
  if (state.geopoliticalCrisis && phase === 'brief') return <GeopoliticalCrisisScreen />

  if (state.promotionPending) return <PromotionScreen />

  // Monday: full-screen weekly report, blocking the desk until dismissed
  const activeReport = state.currentWeeklyReportId
    ? state.weeklyReports?.find(r => r.id === state.currentWeeklyReportId)
    : null
  if (activeReport) {
    return (
      <WeeklyReport report={activeReport} onDismiss={() => {
        dispatch({ type: 'CLEAR_CURRENT_WEEKLY_REPORT' })
        setPhase('brief')
      }} />
    )
  }

  // --- Interruption priority for brief phase ---
  const daysPlayed = state.daysPlayed || 0
  const _briefCal = state.dayIndex ? calendarFor(state.dayIndex) : null
  const _dayOfWeek = _briefCal ? _briefCal.dayOfWeek : 1
  const _currentWeek = Math.floor((state.dayIndex || 0) / 5)
  const _quizNeeded = _dayOfWeek === 0 && state.lastQuizWeek !== _currentWeek && !quizDone
  const _tutorialActive = daysPlayed <= 4 && !state.tutorialProgress?.dismissed
  const _hasRegime = !!seenRegime

  // Priority: Tutorial > Quiz > Regime > MarketQuestion > Mission
  // Only ONE interruption shows at a time — the rest wait for tomorrow.
  let activeInterruption = null
  if (_tutorialActive) activeInterruption = 'tutorial'
  else if (_quizNeeded) activeInterruption = 'quiz'
  else if (_hasRegime) activeInterruption = 'regime'
  else if (!briefQuestionDone && daysPlayed >= 2) activeInterruption = 'marketQuestion'
  else if (state.currentMission && !state.currentMission.completed) activeInterruption = 'mission'


  return (
    <div>
    <DayTransition
      isVisible={transitioning}
      date={state.calendar?.label || ''}
      dayIndex={state.dayIndex}
      prices={state.prices}
      prevPrices={prevPrices}
      onComplete={handleTransitionComplete}
    />
    <SquawkBox />
    {showDayClose && dayCloseData && (
      <DayCloseSummary data={dayCloseData} onDismiss={() => setShowDayClose(false)} />
    )}
    {/* Career event card — full-screen overlay during brief phase */}
    <AnimatePresence>
      {careerEvent && (
        <CareerEventCard
          key={careerEvent.id}
          event={careerEvent}
          onChoice={(idx, choice) => {
            try {
              const deltas = applyCareerEventChoice(choice)
              dispatch({
                type: 'APPLY_CAREER_EVENT',
                ...deltas,
                eventId:     careerEvent.id,
                isLifeEvent: isLifeEvent(careerEvent.id),
              })
            } catch (err) {
              console.error('[DailyLoop] career event dispatch error:', err)
            }
          }}
          onDismiss={() => setCareerEvent(null)}
        />
      )}
    </AnimatePresence>
    <DayTimeline phase={phase} date={state.calendar?.label} energy={state.energy} />
    <div className="grid grid-cols-1 lg:grid-cols-[260px_1fr_300px] gap-3 p-3 pb-36 lg:pb-24 max-w-[1600px] mx-auto">

      {/* Left sidebar — desktop only */}
      <aside className="hidden lg:block space-y-3">
        <CharacterCard />
        <DeskIntelGroup demoted={phase === 'brief'}>
          <DeskCharacters compact />
          <WorldClock compact />
          <CohortLeaderboard compact />
          <Leaderboard compact />
          <Markets compact />
        </DeskIntelGroup>
      </aside>

      <main className="space-y-3 min-h-[60vh]">

        {/* Fix 1 — Phase instruction banner (always visible, tells player exactly what to do) */}
        <PhaseInstructionBanner phase={phase} hasPositions={(state.positions?.length || 0) > 0} state={state} />

        {/* Fix 2 — Mobile equity strip (replaces left sidebar on mobile) */}
        <MobileEquityStrip />

        <AnimatePresence mode="wait">
          {phase === 'weekly' && showMondayRecap && (
            <MondayRecap key="monday-recap" onDismiss={() => setShowMondayRecap(false)} />
          )}

          {phase === 'weekly' && !showMondayRecap && (
            <motion.div key="weekly" initial={{opacity:0}} animate={{opacity:1}} className="card p-6">
              <div className="text-text-secondary text-micro uppercase tracking-wider">Monday morning</div>
              <div className="mt-2 text-h font-semibold">Weekly Report ready</div>
              <div className="mt-2 text-data text-text-secondary">Open the weekly desk summary before you begin the Monday session.</div>
              <div className="flex justify-end mt-4">
                <button onClick={() => {
                  const r = state.weeklyReports?.find(x => x.triggeredDay === state.dayIndex)
                  if (r) dispatch({ type: 'SAVE_WEEKLY_REPORT', report: r })
                  else advancePhase()
                }} className="btn-primary">Read the report →</button>
              </div>
            </motion.div>
          )}

          {/* Monday desk rituals. The MD's read on your week and your
              mentor's letter are the kind of thing a career game should
              deliver to you, not bury behind a menu the player has to
              think to open — so on Monday they simply arrive, folded, in
              the flow. Both remain reachable any time under Career →
              Weekly Review for anyone who wants to re-read them. */}
          {phase === 'weekly' && !showMondayRecap && (
            <motion.div key="monday-rituals" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-3">
              <FoldedRitual title="Your MD wants a word" sub="The desk head's read on your week">
                <MDWeeklyConversation />
              </FoldedRitual>
              <FoldedRitual title="A letter from your mentor" sub="Notes on how you've been trading">
                <MentorLetter />
              </FoldedRitual>
            </motion.div>
          )}

          {/* Fix 3 — Max 1 interruption per session. Only the top-priority one renders. */}
          {phase === 'brief' && activeInterruption === 'tutorial' && <GuidedTutorial />}
          {phase === 'brief' && activeInterruption === 'quiz' && <WeeklyQuiz onDone={() => setQuizDone(true)} />}
          {phase === 'brief' && activeInterruption === 'regime' && (
            <RegimeOnboardingCard
              regimeId={seenRegime}
              onDismiss={() => { dispatch({ type: 'MARK_REGIME_SEEN', regimeId: seenRegime }); setSeenRegime(null) }}
            />
          )}
          {phase === 'brief' && activeInterruption === 'marketQuestion' && (
            <DailyMarketQuestion onDone={() => setBriefQuestionDone(true)} />
          )}
          {phase === 'brief' && activeInterruption === 'mission' && <DailyMission />}
          {/* FirstTradeWalkthrough only on first 2 days with no other interruption */}
          {phase === 'brief' && !activeInterruption && daysPlayed <= 2 && <FirstTradeWalkthrough />}
          {/* Career bible Feature 23 — early burnout warning in the brief slot
              when player has been running low. Self-gates internally. */}
          {phase === 'brief' && <BurnoutWarning />}

          {phase === 'brief' && (
            <MobileBriefPrices prices={state.prices} history={state.history} />
          )}

          {phase === 'brief' && !activeInterruption && state.todayBrief && (
            <>
              {(state.positions || []).length > 0 && (
                <button
                  onClick={() => setShowPeekPositions(true)}
                  className="text-[10px] mono text-text-secondary hover:text-gold border border-border rounded px-2 py-1 self-end inline-flex items-center gap-1.5"
                >
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M3 3v18h18M7 15l4-4 3 3 5-6" />
                  </svg>
                  {state.positions.length} open
                </button>
              )}
              {!signalRevealed ? (
                <button
                  onClick={() => setSignalRevealed(true)}
                  disabled={!signalRevealable}
                  className={`w-full py-2.5 rounded-lg border text-sm font-medium transition-all
                    ${signalRevealable
                      ? 'border-gold/50 text-gold hover:bg-gold/10 cursor-pointer'
                      : 'border-border text-text-secondary/40 cursor-not-allowed'}`}
                >
                  {signalRevealable ? 'Extract signal →' : 'Reading brief...'}
                </button>
              ) : (
                <BriefSignalCard signal={extractSignal(state)} />
              )}
            </>
          )}

          {showPeekPositions && (
            <PeekPositionsOverlay
              positions={state.positions}
              prices={state.prices}
              dayIndex={state.dayIndex}
              onClose={() => setShowPeekPositions(false)}
            />
          )}

          {phase === 'brief' && !activeInterruption && (
            <TomorrowEventWarning event={state.todayBrief?.tomorrowEvent} />
          )}

          {phase === 'brief' && !activeInterruption && daysPlayed === 0 && (
            <motion.div key="tutorial-day1" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
              className="card p-4 border-l-4 border-gold">
              <div className="text-micro uppercase tracking-wider text-gold mb-2">Day 1 — Your first day on the desk</div>
              <div className="text-data text-text-primary leading-relaxed">
                Read the morning brief above, then head to the <strong>Trading Window</strong> and open a position on whichever commodity you have a view on. Long means you think the price rises. Short means you think it falls.
              </div>
              <div className="text-micro text-text-secondary mt-2">Don't overthink it — your first trade is about learning the mechanics, not making money.</div>
            </motion.div>
          )}
          {phase === 'brief' && !activeInterruption && daysPlayed === 1 && (
            <motion.div key="tutorial-day2" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
              className="card p-4 border-l-4 border-gold">
              <div className="text-micro uppercase tracking-wider text-gold mb-2">Day 2 — Watch the market respond</div>
              <div className="text-data text-text-primary leading-relaxed">
                {(state.positions?.length || 0) > 0
                  ? `You have ${state.positions.length} open position${state.positions.length > 1 ? 's' : ''} from yesterday. Check how they're performing, then decide: hold, close, or add more.`
                  : 'No open positions from yesterday. Today: open a position, and try writing a thesis in the trade form explaining why you expect the price to move.'
                }
              </div>
            </motion.div>
          )}
          {phase === 'brief' && !activeInterruption && daysPlayed === 2 && (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
              className="card p-4 border-l-4 border-gold">
              <div className="text-micro uppercase tracking-wider text-gold mb-2">Day 3 — Try the other direction</div>
              <div className="text-data text-text-primary leading-relaxed">
                You've tried going long (betting on a price rise). Today, try a short position — bet on a price fall. Read the signal above and look for a commodity where the signal is bearish.
              </div>
              <div className="text-micro text-text-secondary mt-2">After today, you're on your own. The desk is yours.</div>
            </motion.div>
          )}

          {phase === 'brief' && state.todayBrief?.text && (briefQuestionDone || state.daysPlayed < 1) && (
            <motion.div key="brief" initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} exit={{opacity:0}}
              className="card p-6 animate-dealIn">
              <div className="text-text-secondary text-micro uppercase tracking-wider">Morning Brief — {state.calendar?.label}</div>
              <div className="mt-2 text-h font-semibold">Desk Note</div>

              {/* Desk plate — firm, desk name, and the commodities this desk trades */}
              <div
                className="mt-3 rounded-lg px-3 py-2.5 flex items-center gap-3 flex-wrap"
                style={{ background: gold.faint, border: `1px solid ${gold.edge}` }}
              >
                <div className="flex items-baseline gap-2 min-w-0">
                  <span className="font-serif text-data font-semibold text-gold truncate">{firmById(state.firmId)?.shortName || 'Desk'}</span>
                  <span className="text-micro text-text-secondary truncate">{deskLabelForFirm(state.firmId)}</span>
                </div>
                <div className="flex-1 min-w-0 h-px" style={{ background: gold.edge }} />
                <div className="flex items-center gap-1 flex-wrap">
                  {deskPoolForFirm(state.firmId).map(c => (
                    <span key={c} className="text-[9px] mono uppercase tracking-wider text-gold px-1.5 py-0.5 rounded" style={{ background: 'rgba(238,183,101,0.14)' }}>{c}</span>
                  ))}
                </div>
              </div>

              {/* Instinct archetype — Sixth Sense: once per run, peek tomorrow's move */}
              {state.runState?.archetypeId === 'instinct' && !state.usedSixthSense && (
                <button
                  onClick={() => dispatch({ type: 'PEEK_TOMORROW', commodityId: deskPoolForFirm(state.firmId)[0] })}
                  className="mt-2 w-full text-left px-3 py-2 rounded-lg border border-gold/30 hover:border-gold/60 transition-colors text-micro text-gold"
                >
                  ✦ Sixth Sense — peek tomorrow's move on {deskPoolForFirm(state.firmId)[0]}
                </button>
              )}
              {state.sixthSenseReveal && (
                <div className="mt-2 px-3 py-2 rounded-lg text-micro text-gold" style={{ background: gold.faint, border: `1px solid ${gold.edge}` }}>
                  ✦ Sixth Sense: {state.sixthSenseReveal.commodityId} moves {state.sixthSenseReveal.pct >= 0 ? '▲' : '▼'} {Math.abs(state.sixthSenseReveal.pct * 100).toFixed(1)}% tomorrow
                </div>
              )}

              {(() => {
                const { marketLine, catalystLine, bookLine } = parseBriefBullets(state.todayBrief.text, state)
                return (
                  <div className="card p-4 space-y-3 mt-3">
                    <div className="text-[10px] text-text-secondary uppercase tracking-wider mono">Morning Brief</div>
                    {[
                      { icon: <path d="M3 3v18h18M7 15l4-4 3 3 5-6" />, label: 'Market',           text: marketLine },
                      { icon: <path d="M13 2 4 13h7l-2 9 9-11h-7z" />, label: "Today's catalyst", text: catalystLine },
                      { icon: <><rect x="3" y="7" width="18" height="13" rx="2" /><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /></>, label: 'Your book',         text: bookLine },
                    ].map(b => (
                      <div key={b.label} className="flex gap-3">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="flex-shrink-0 mt-0.5 text-text-secondary">{b.icon}</svg>
                        <div>
                          <span className="text-xs font-semibold text-text-primary">{b.label}: </span>
                          <GlossaryText className="text-xs text-text-secondary">{b.text}</GlossaryText>
                        </div>
                      </div>
                    ))}
                  </div>
                )
              })()}
              <BriefBreakdown />
              <ExpertTake />
              <div className="mt-6 flex justify-end">
                <button onClick={advancePhase} className="btn-primary">Open the day →</button>
              </div>
            </motion.div>
          )}

          {/* Active market storyline for the primary commodity */}
          {phase === 'brief' && (() => {
            const activeSL = (state.activeStorylines || []).find(s => !s.resolved)
            if (!activeSL) return null
            const sl = STORYLINES.find(s => s.id === activeSL.id)
            if (!sl) return null
            const dayEntry = getStorylineDay(sl, state.dayIndex, activeSL.startDay)
            if (!dayEntry) return null
            return <MarketStoryline key={activeSL.id} storyline={sl} dayEntry={dayEntry} />
          })()}

          {phase === 'situation' && state.todayCard && (
            <SectionBoundary>
            <motion.div key="situation-wrap" className="space-y-3">
              {showPhaseIntro && (
                <PhaseIntroCard
                  phaseKey={phase}
                  onDismiss={() => handleIntroSeen(phase)}
                />
              )}
              {situationFeedback ? (
                <SituationFeedbackCard
                  choice={situationFeedback.choice}
                  effect={situationFeedback.effect}
                  onDismiss={() => { setSituationFeedback(null); advancePhase() }}
                />
              ) : (
                <SituationCardView
                  card={state.todayCard}
                  dispatch={dispatch}
                  advance={advancePhase}
                  onFeedback={setSituationFeedback}
                />
              )}
              {/* F6: client request card appears below situation card */}
              {!state.clientRequest?.accepted && <ClientRequestCard />}
              {/* Social calendar event — attend or decline, once per day */}
              {state.socialEventToday && <SocialEventCard onDone={() => {}} />}
            </motion.div>
            </SectionBoundary>
          )}

          {phase === 'event' && eventQueue[0] && !breakingEvent && (
            <>
              {showPhaseIntro && (
                <PhaseIntroCard
                  phaseKey={phase}
                  onDismiss={() => handleIntroSeen(phase)}
                />
              )}
              <CohortConsensus event={eventQueue?.[0] || state.todayEvent} />
              <EventCard key={`ev-${eventQueue[0].id}`} event={eventQueue[0]} onReact={() => onEventResolve(eventQueue[0])} />
              <EventDebrief event={eventQueue[0]} />
            </>
          )}

          {/* F2: Phased event phase card (shown when current event queue is empty) */}
          {phase === 'event' && eventQueue.length === 0 && !breakingEvent && (() => {
            const phasedCard = currentPhasedPhase(state)
            if (!phasedCard) return null
            return (
              <PhasedEventCard key={`phased-${phasedCard.eventId}-${phasedCard.phaseIndex}`} phase={phasedCard} onDismiss={() => {
                dispatch({ type: 'APPLY_PHASED_PHASE', varDelta: phasedCard.varDelta, priceImpact: phasedCard.priceImpact, log: phasedCard.log, eventId: phasedCard.eventId, isLast: phasedCard.phaseIndex === phasedCard.totalPhases - 1 })
                advancePhase()
              }} />
            )
          })()}

          {phase === 'trading' && (
            <SectionBoundary>
            <motion.div key="trading" initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} className="space-y-3">
              {showPhaseIntro && (
                <PhaseIntroCard
                  phaseKey={phase}
                  onDismiss={() => handleIntroSeen(phase)}
                />
              )}
              {/* Fix 4 — Empty state CTA when no positions open */}
              {!(state.positions?.length > 0) && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                  className="card p-8 text-center border-2 border-dashed border-gold/30"
                >
                  <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="mx-auto mb-3 text-gold/70">
                    <path d="M3 17 9 11l4 4 8-8M21 7v5M21 7h-5" />
                  </svg>
                  <div className="text-h font-semibold text-text-primary">No open positions</div>
                  <div className="text-data text-text-secondary mt-2 max-w-sm mx-auto">
                    The trading window is open. Find a commodity you have a view on and open a position below.
                  </div>
                  <div className="mt-4 text-micro text-text-secondary opacity-60">
                    Long = you think the price rises · Short = you think it falls
                  </div>
                </motion.div>
              )}
              {/* Market context accordion — collapsed by default so Markets is the hero */}
              <div className="card overflow-hidden">
                <button
                  onClick={() => setShowMarketContext(v => !v)}
                  className="w-full px-4 py-3 flex items-center justify-between text-left hover:bg-bg-secondary transition-colors"
                >
                  <div className="flex items-center gap-2">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="text-text-secondary">
                      <path d="M3 3v18h18M7 15l4-4 3 3 5-6" />
                    </svg>
                    <span className="text-data font-medium text-text-primary">Market context</span>
                    <span className="text-micro text-text-secondary">ticker · news · heat map</span>
                  </div>
                  <span className="text-text-secondary text-sm">{showMarketContext ? '▲' : '▾'}</span>
                </button>
                {showMarketContext && (
                  <div className="border-t border-border">
                    <IntradayTicker />
                    <NewsTicker />
                    <TradingPlanBar />
                    <HotTake />
                    <CommodityHeatMap />
                  </div>
                )}
              </div>
              <Markets />
              {/* F3: Research panel — spend energy for variable intel */}
              <ResearchPanel />
              <div className="card p-4">
                <div className="text-text-secondary text-micro uppercase tracking-wider">Trading window — open</div>
                <div className="mt-2 text-data text-text-secondary">Place trades from the Markets panel above. When you're done, end the day.</div>
                {/* F1 + F6: Advanced trade types */}
                <div className="mt-3 flex flex-wrap gap-2">
                  <button onClick={() => setShowSpread(true)} className="btn text-micro">
                    Open Spread →
                  </button>
                  {['vp', 'partner'].includes(state.rank) && (
                    <button onClick={() => setShowOptions(true)} className="btn text-micro">
                      Buy Option →
                    </button>
                  )}
                  {state.positions?.length > 0 && (
                    <button onClick={() => setShowStressTest(true)} className="btn text-micro">
                      Stress Test →
                    </button>
                  )}
                  {canFoundFirm(state) && (
                    <button onClick={() => setShowFirmFounding(true)} className="btn text-micro text-gold border-gold/40">
                      Found your firm →
                    </button>
                  )}
                  <button onClick={() => dispatch({ type: 'TOGGLE_TIMER_CHALLENGE' })}
                    className={`btn text-micro ${state.timerChallengeMode ? 'text-gold border-gold/60' : ''}`}
                    title="Toggle 20-second decision timer on situation cards">
                    {state.timerChallengeMode ? 'Timer ON' : 'Timer'}
                  </button>
                  <button onClick={() => dispatch({ type: 'TOGGLE_TRADE_BUILDER' })}
                    className="btn text-micro text-gold border-gold/40"
                    title="Step-by-step guided trade entry">
                    Trade Builder
                  </button>
                </div>
                {showStopLossNudge && (
                  <div className="card p-4 border border-amber/30 mb-3 space-y-2">
                    <div className="text-data font-semibold inline-flex items-center gap-1.5" style={{ color: status.warn }}>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M12 9v4M12 17h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" />
                      </svg>
                      No stop-loss on {(state.positions || []).filter(p => !p.stopLoss && !p.sl).length} position(s)
                    </div>
                    <div className="text-data text-text-secondary">Holding overnight without a stop-loss is how traders blow up accounts. Set stop-losses in your positions, or continue anyway.</div>
                    <div className="flex gap-2">
                      <button onClick={() => setShowStopLossNudge(false)} className="btn text-micro">Go back and set stops</button>
                      <button onClick={() => { setShowStopLossNudge(false); advancePhase() }} className="btn text-micro text-text-secondary">Continue without stops</button>
                    </div>
                  </div>
                )}
                <div className="flex justify-end mt-3">
                  <button onClick={handleEndTrading} className="btn-primary">Close the trading window →</button>
                </div>
              </div>
            </motion.div>
            </SectionBoundary>
          )}

          {phase === 'eod' && confirmedTrade && (
            <ThesisConfirmation
              trade={confirmedTrade}
              onDismiss={() => setConfirmedTrade(null)}
            />
          )}

          {phase === 'eod' && !confirmedTrade && (
            <motion.div key="eod" className="space-y-0">
              {showPhaseIntro && (
                <PhaseIntroCard
                  phaseKey={phase}
                  onDismiss={() => handleIntroSeen(phase)}
                />
              )}
              <SessionQualityScore state={state} />
              {/* PWAInstallPrompt shown here (day 3+) so it doesn't stack with brief interruptions */}
              {daysPlayed >= 3 && <PWAInstallPrompt />}
              {(() => {
                const logged = new Set((state.lossBook || []).map(a => a.tradeId))
                const worst = (state.closedTrades || [])
                  .filter(t => t.exitDay === state.dayIndex && !logged.has(t.id) && shouldAutopsy(t, totalEquity(state)))
                  .reduce((a, b) => (!a || b.pnl < a.pnl ? b : a), null)
                return worst ? <TradeAutopsy trade={worst} /> : null
              })()}
              <ThesisGrader prevPrices={prevPrices} />
              <EODSummary onNext={finishDay} onSkip={() => jumpForward(3)} />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Fix 5 — Right sidebar: desktop only. Critical alerts stay; discovery content hidden on mobile. */}
      <aside className="hidden lg:block space-y-3">
        {/* CRITICAL — always render these regardless of rank/state */}
        {state.crisisMode && <CrisisOverlay />}
        <MDLimitAlert />
        <DemotionWarning />
        <Positions />
        <StalenessAlert />
        {state.insiderOfferPending && (
          <div className="card p-3 border border-[#F6E05E44]">
            <div className="text-micro uppercase tracking-widest text-[#F6E05E] font-semibold mb-1 inline-flex items-center gap-1.5">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 9v4M12 17h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" />
              </svg>
              Confidential
            </div>
            <p className="text-micro text-text-secondary mb-2">A contact offered you non-public information on <span className="text-text-primary font-semibold">{state.insiderOfferPending.commodity}</span>. This carries compliance risk.</p>
            <div className="flex gap-2">
              <button className="btn text-micro border-loss text-loss" onClick={() => dispatch({ type: 'ACCEPT_INSIDER' })}>Accept (risk)</button>
              <button className="btn-primary text-micro" onClick={() => dispatch({ type: 'DECLINE_INSIDER' })}>Decline (+decision)</button>
            </div>
          </div>
        )}
        {state.clientRequest?.accepted && <ActiveClientRequest />}

        {/* CONTEXTUAL — only what the current phase actually needs.
            These eight panels used to render permanently, which buried the
            phase loop they surround: the middle column is the game, and the
            rail should answer the question the player is being asked right
            now. Everything still renders in its relevant phase, and the
            complete set stays one tap away under Deep desk below, so
            nothing became unreachable. */}
        {state.rank === 'partner' && <RetirementCountdownWidget />}
        {/* Reading the market: regime + what's coming. */}
        {(phase === 'weekly' || phase === 'brief') && <>
          <MarketRegime />
          <CatalystCalendar />
        </>}
        {/* Calling it: your forecast and the desk's chatter. */}
        {(phase === 'situation' || phase === 'event') && <>
          <ForecastGame />
          <RumourMill />
        </>}
        {/* Trading: risk first, alerts next to the ticket. */}
        {phase === 'trading' && <>
          <RiskDashboard />
          <PriceAlertPanel />
        </>}
        {/* Winding down: how the room reacted. */}
        {phase === 'eod' && <>
          <RiskDashboard />
          <DeskPulse />
          <DeskBanter />
        </>}

        {/* Deep desk — every advanced/discovery panel, collapsed by default.
            Nothing here was deleted; it's one tap away instead of always on. */}
        <button
          onClick={() => setDeepDeskOpen(v => !v)}
          className="card w-full px-3 py-2.5 flex items-center justify-between text-left hover:border-gold/40 transition-colors"
        >
          <span className="text-micro mono uppercase tracking-widest text-text-secondary">Deep desk</span>
          <span className="text-micro mono text-text-secondary">{deepDeskOpen ? 'Fold' : 'Open'}</span>
        </button>
        {deepDeskOpen && <>
          {/* The phase-rail panels above, always available here regardless
              of which phase the player is in. */}
          <MarketRegime />
          <CatalystCalendar />
          <ForecastGame />
          <RumourMill />
          <RiskDashboard />
          <PriceAlertPanel />
          <DeskPulse />
          <DeskBanter />
          <DeskVoice />

          {/* DISCOVERY — advanced tools, shown after early ranks */}
          {!['intern','graduate'].includes(state.rank) && <>
            <SuperCycleIndicator />
            <ResearchNote />
            <SentimentGauge />
            <PositionSizingAdvisor />
            <WeeklyChallenges />
            <ColleagueTradeIdea />
            <SyndicateTrade />
            <EconomicSurpriseAlert />
            <CommodityArcCard />
            <NPCStoryCard />
            <EconomicCycleMeter />
            <FundamentalsPanel />
            <RankObjectivesPanel />
          </>}

          {/* SENIOR+ only */}
          {['senior','vp','partner'].includes(state.rank) && <>
            <SeasonalPatternPanel />
            <WhatIfReplay />
            <ForwardCurvePanel />
            <FactionPanel />
            <ClientPortfolioPanel />
            <AnalystHiringPanel />
            {state.juniorTrader && <ProtegeHub />}
            <CohortPromotionStatus />
            <RivalryArcCard />
            <RankContentPanel />
            <CityWorldPanel />
            <TradeJournalWeeklyGrade />
            <TradingExtras />
            <MorningRoutine />
            <CohortSocialPanel />
            <TransferOffers />
            <CrossTrainingPanel />
            <PartnerArcsPanel />
            <CohortSidebar />
            <TradingFloor />
            <ResearchArm />
            <SeasonLeaderboard />
            <RivalLeaderboard />
            <LegacyRival />
            <AnnualDeskAwards />
            <DeskCultureEvent />
            <CityArcCard />
            <PortfolioMandatePanel />
            <TradingRulesPanel />
            <MentorsNotebook />
            <CrisisPlaybook />
          </>}
        </>}

        <LegacyPanel />
        <CareerTimeline compact />
        <AmbientFeed />
      </aside>

      {/* Mobile-only: critical alerts that must be visible even without the right sidebar */}
      <div className="lg:hidden space-y-2 px-0">
        {state.crisisMode && <CrisisOverlay />}
        <MDLimitAlert />
        <DemotionWarning />
        {state.insiderOfferPending && (
          <div className="card p-3 border border-[#F6E05E44]">
            <div className="text-micro uppercase tracking-widest text-[#F6E05E] font-semibold mb-1 inline-flex items-center gap-1.5">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 9v4M12 17h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" />
              </svg>
              Confidential
            </div>
            <p className="text-micro text-text-secondary mb-2">A contact offered you non-public information on <span className="text-text-primary font-semibold">{state.insiderOfferPending.commodity}</span>. This carries compliance risk.</p>
            <div className="flex gap-2">
              <button className="btn text-micro border-loss text-loss" onClick={() => dispatch({ type: 'ACCEPT_INSIDER' })}>Accept (risk)</button>
              <button className="btn-primary text-micro" onClick={() => dispatch({ type: 'DECLINE_INSIDER' })}>Decline (+decision)</button>
            </div>
          </div>
        )}
      </div>
      <TutorialGate id="firstDay" />
      {state.rank !== 'analyst' && <TutorialGate id="firstPromotion" />}

      {jumpAnim && <JumpOverlay anim={jumpAnim} />}

      {/* F3: Breaking news flash — overlays everything */}
      {breakingEvent && <BreakingNews event={breakingEvent} onDismiss={handleBreakingDismiss} />}
      {/* F1: Spread modal */}
      {showSpread && <SpreadModal onClose={() => setShowSpread(false)} />}
      {/* F6: Options modal */}
      {showOptions && <OptionsModal onClose={() => setShowOptions(false)} />}
      {/* Regulatory arc overlay — triggered by 3+ compliance flags */}
      {state.regulatoryArc && !state.regulatoryArc.resolved && <RegulatoryArc />}
      {/* Firm founding modal */}
      {showFirmFounding && <FirmFoundingModal onClose={() => setShowFirmFounding(false)} />}
      {/* Block 4: Portfolio stress test modal */}
      {showStressTest && <StressTest onClose={() => setShowStressTest(false)} />}
      {/* Block 12: Trade builder wizard */}
      {state.showTradeBuilder && <TradeBuilderWizard onClose={() => dispatch({ type: 'TOGGLE_TRADE_BUILDER' })} />}

      {/* Career v2 Phase 3 — cohort quarterly review cinematic */}
      <CohortQuarterlyReview />
      {/* Career v2 Batch C — manage-out + partner-retirement cinematics */}
      <ManageOutCinematic />
      <PartnerRetirementCinematic />
      <CareerArcCinematic />
      <CohortChatToast />
      {archiveOpen && <CareerArchivePage onExit={() => setArchiveOpen(false)} />}
      {/* Floating archive pill — bottom-left */}
      <button
        onClick={() => setArchiveOpen(true)}
        className="fixed left-4 bottom-4 z-30 px-3 py-2 rounded-full text-[10px]"
        style={{
          background: 'rgba(13,18,32,0.85)',
          color: gold.warm,
          border: '1px solid rgba(238,183,101,0.45)',
          fontFamily: 'JetBrains Mono, monospace',
          letterSpacing: '0.08em',
          textTransform: 'uppercase',
          boxShadow: '0 8px 20px -8px rgba(0,0,0,0.4)',
        }}
        title="Open Career archive — cohort, alumni, timeline, memoir, plaque, Triple Crown"
      >
        <span className="inline-flex items-center gap-1.5">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 19a2 2 0 0 0 2 2h13" />
          </svg>
          Archive
        </span>
      </button>

      {/* "Make a trade" CTA. Career v2 Batch F — adapts to phase:
          • In `trading` phase: visible + emphasised
          • In `situation`/`event` phases: dimmer (suggests "after this decision")
          • In other phases: still visible (player can always queue intent)
          The button is sized smaller and side-anchored so it doesn't dominate
          the bottom-centre during cinematic content. */}
      {!state.showTradeBuilder && (
        <button
          onClick={() => dispatch({ type: 'TOGGLE_TRADE_BUILDER' })}
          className="fixed z-30 flex items-center gap-2 px-4 py-2.5 rounded-full font-semibold transition-all"
          style={{
            bottom: phase === 'trading' ? 84 : 76,
            right: phase === 'trading' ? '50%' : 24,
            transform: phase === 'trading' ? 'translateX(50%)' : 'translateX(0)',
            background: phase === 'trading'
              ? `linear-gradient(135deg, ${gold.base} 0%, ${gold.warm} 100%)`
              : 'linear-gradient(135deg, rgba(238,183,101,0.85) 0%, rgba(232,197,107,0.85) 100%)',
            color: surface.deep,
            fontFamily: "'JetBrains Mono', ui-monospace, monospace",
            fontSize: phase === 'trading' ? 13 : 11,
            letterSpacing: '0.08em',
            textTransform: 'uppercase',
            boxShadow: phase === 'trading'
              ? '0 12px 28px -8px rgba(238,183,101,0.55), 0 2px 0 rgba(0,0,0,0.2)'
              : '0 8px 20px -8px rgba(238,183,101,0.35)',
            border: '1px solid rgba(255,255,255,0.15)',
            opacity: (phase === 'situation' || phase === 'event') ? 0.7 : 1,
          }}
          title={phase === 'situation' || phase === 'event'
            ? 'Decide the situation first, then trade'
            : 'Open a position'}
        >
          <span style={{ fontSize: phase === 'trading' ? 18 : 14 }}>＋</span>
          <span>{phase === 'trading' ? 'Make a trade' : 'Trade'}</span>
        </button>
      )}

      <TimeControlBar
        onNext={stepOnce}
        onJump={jumpForward}
        canAdvance={canAdvance}
        blockReason={blockReason}
      />

      <StatGainToast gains={statGains} />
    </div>
    </div>
  )
}

// Helper: is today a Monday? (dayOfWeek === 1 in calendarFor)
function isMonday(state) {
  const cal = state.calendar || calendarFor(state.dayIndex)
  return cal.dayOfWeek === 1 && state.dayIndex > 365  // skip gen-history
}

// ─── Fix 1: Phase instruction banner ─────────────────────────────────────────
const PHASE_META = {
  weekly:    { icon: <><rect x="3" y="4" width="18" height="18" rx="2" /><path d="M3 9h18M8 2v4M16 2v4" /></>, label: 'Monday Morning',   colour: gold.base, instruction: 'Read your weekly report to see how last week went, then start the day.' },
  brief:     { icon: <><rect x="5" y="3" width="14" height="18" rx="2" /><path d="M9 8h6M9 12h6M9 16h4" /></>, label: 'Morning Brief',    colour: '#4299E1', instruction: 'Read the market overview. When you\'re ready, tap "Open the day →".' },
  situation: { icon: <path d="M13 2 4 13h7l-2 9 9-11h-7z" />, label: 'Desk Decision',    colour: status.warn, instruction: 'Something needs your call. Read the scenario and pick a response to continue.' },
  event:     { icon: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M7 9h6M7 13h6M16 9h1M16 13h1" /></>, label: 'Market Event',     colour: status.loss, instruction: 'A market event is unfolding. Review it and react — this affects your positions.' },
  trading:   { icon: <path d="M3 17 9 11l4 4 8-8M21 7v5M21 7h-5" />, label: 'Trading Window',   colour: status.profitHi, instruction: 'The market is open. Open or close positions below. Done? Tap "Close the trading window →".' },
  eod:       { icon: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M10 21a2 2 0 0 0 4 0" /></>, label: 'End of Day',       colour: gold.base, instruction: 'Review today\'s result, then close the day to advance to tomorrow.' },
}

function PhaseInstructionBanner({ phase, hasPositions, state }) {
  const meta = PHASE_META[phase] || PHASE_META.brief
  return (
    <div
      className="rounded-lg px-4 py-3 flex flex-col gap-0 border"
      style={{ borderColor: meta.colour + '40', background: meta.colour + '10' }}
    >
      <div className="flex items-start gap-3">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="flex-shrink-0 mt-0.5" style={{ color: meta.colour }}>{meta.icon}</svg>
        <div className="min-w-0">
          <div className="text-micro font-semibold uppercase tracking-wider" style={{ color: meta.colour }}>
            {meta.label}
          </div>
          <div className="text-data text-text-secondary mt-0.5 leading-snug">
            {phase === 'trading' && !hasPositions
              ? 'The market is open and you have no positions. Scroll down to pick a commodity and open your first trade.'
              : meta.instruction}
          </div>
        </div>
      </div>
      {/* Promotion progress */}
      {state && <PromotionProgressStrip state={state} />}
    </div>
  )
}

function PromotionProgressStrip({ state }) {
  // No promotion ladder in Leagues or Competitions — their progression
  // axis is the leaderboard, not an intern→partner climb.
  if (state.isCompetitionMode) return null
  const progress = cohortProgress(state)
  if (progress.blockedBy === 'terminal_rank') return null
  const ready = progress.fraction >= 1

  return (
    <div className="mt-2 pt-2 border-t border-border/50">
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-[9px] text-text-secondary uppercase tracking-wider mono">Next rank progress</span>
        {ready && <span className="text-[9px] text-green-400 mono font-semibold">READY FOR PROMOTION ✓</span>}
      </div>
      <div className="flex items-center gap-2">
        <div className="flex-1 h-1 rounded-full bg-bg-primary overflow-hidden">
          <div className={`h-full rounded-full transition-all ${ready ? 'bg-green-500' : 'bg-gold'}`}
            style={{ width: `${progress.fraction * 100}%` }} />
        </div>
        <span className={`text-[9px] mono ${ready ? 'text-green-400 font-semibold' : 'text-text-secondary'}`}>{progress.label}</span>
      </div>
    </div>
  )
}

// ─── Fix 2: Mobile equity strip (replaces left sidebar on mobile) ─────────────
function MobileEquityStrip() {
  const { state } = useStore()
  const equity = totalEquity(state)
  const pnl = currentPnL(state)
  const openCount = state.positions?.length || 0
  const isCompMode = state.isCompetitionMode
  const rank = isCompMode ? null : rankById(state.rank)
  const initialCash = state.initialCash || 50_000
  const returnPct = initialCash > 0 ? ((equity - initialCash) / initialCash) * 100 : 0
  return (
    <div className="lg:hidden flex items-center justify-between gap-3 card px-4 py-2">
      <div>
        <div className="text-[10px] text-text-secondary uppercase tracking-wider">Equity</div>
        <div className="mono text-data font-semibold text-gold">{fmtUSD(equity, { decimals: 0 })}</div>
      </div>
      <div>
        <div className="text-[10px] text-text-secondary uppercase tracking-wider">Open P&L</div>
        <div className={`mono text-data font-semibold ${pnl >= 0 ? 'text-profit' : 'text-loss'}`}>
          {pnl >= 0 ? '+' : ''}{fmtUSD(pnl, { decimals: 0 })}
        </div>
      </div>
      <div>
        <div className="text-[10px] text-text-secondary uppercase tracking-wider">Positions</div>
        <div className="mono text-data font-semibold text-text-primary">{openCount}</div>
      </div>
      <div className="text-right">
        <div className="text-[10px] text-text-secondary uppercase tracking-wider">{isCompMode ? 'Return' : 'Rank'}</div>
        <div className={`text-data font-semibold ${isCompMode ? (returnPct >= 0 ? 'text-profit' : 'text-loss') : 'text-text-primary'}`}>
          {isCompMode ? `${returnPct >= 0 ? '+' : ''}${returnPct.toFixed(1)}%` : rank.label}
        </div>
      </div>
    </div>
  )
}

// ─── Fix 1: Peek positions overlay (brief phase) ──────────────────────────────
function PeekPositionsOverlay({ positions, prices, dayIndex, onClose }) {
  if (!positions || positions.length === 0) {
    return (
      <div className="fixed inset-0 z-50 bg-black/60 flex items-end justify-center pb-20 px-4" onClick={onClose}>
        <div className="card p-4 w-full max-w-sm" onClick={e => e.stopPropagation()}>
          <div className="text-xs text-text-secondary text-center">No open positions</div>
          <button onClick={onClose} className="w-full mt-3 text-xs text-text-secondary hover:text-text-primary">Close</button>
        </div>
      </div>
    )
  }
  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-end justify-center pb-20 px-4" onClick={onClose}>
      <div className="card p-4 w-full max-w-sm space-y-2" onClick={e => e.stopPropagation()}>
        <div className="flex justify-between items-center mb-1">
          <span className="text-[10px] text-text-secondary uppercase tracking-wider mono">Open Positions</span>
          <button onClick={onClose} className="text-text-secondary hover:text-text-primary text-sm">✕</button>
        </div>
        {positions.map(p => {
          const cur = prices?.[p.commodityId] ?? p.entryPrice
          const move = ((cur - p.entryPrice) / p.entryPrice)
          const pnl = move * p.notional * (p.direction === 'long' ? 1 : -1)
          const pos = pnl >= 0
          return (
            <div key={p.id} className="flex justify-between items-center py-1.5 border-b border-border last:border-0">
              <div>
                <span className="text-xs font-semibold text-text-primary">{p.commodityId}</span>
                <span className={`text-xs ml-2 ${p.direction === 'long' ? 'text-green-400' : 'text-red-400'}`}>{p.direction.toUpperCase()}</span>
              </div>
              <span className={`text-xs mono font-semibold ${pos ? 'text-green-400' : 'text-red-400'}`}>
                {pos ? '+' : ''}${Math.round(pnl).toLocaleString()}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ─── Fix 2: Mobile price strip for brief phase ────────────────────────────────
function MobileBriefPrices({ prices, history }) {
  const COMMODITIES_LIST = [
    { id: 'CRUDE',  symbol: 'WTI',  colour: '#E8A838' },
    { id: 'NATGAS', symbol: 'GAS',  colour: '#63B3ED' },
    { id: 'GOLD',   symbol: 'GOLD', colour: gold.base },
    { id: 'COPPER', symbol: 'CU',   colour: status.loss },
    { id: 'WHEAT',  symbol: 'WHT',  colour: status.profitHi },
  ]
  return (
    <div className="lg:hidden flex gap-3 overflow-x-auto scrollbar-hide py-1 px-1">
      {COMMODITIES_LIST.map(c => {
        const price = prices?.[c.id]
        const hist = history?.priceHistory?.[c.id] || []
        const prev = hist[hist.length - 2]?.price
        const chg = prev && price ? (price - prev) / prev : 0
        if (!price) return null
        return (
          <div key={c.id} className="flex-shrink-0 flex items-center gap-1.5">
            <span className="text-[10px] mono" style={{ color: c.colour }}>{c.symbol}</span>
            <span className="text-[10px] mono text-text-primary">{price >= 100 ? price.toFixed(1) : price.toFixed(2)}</span>
            <span className={`text-[9px] mono ${chg >= 0 ? 'text-green-400' : 'text-red-400'}`}>
              {chg >= 0 ? '+' : ''}{(chg * 100).toFixed(1)}%
            </span>
          </div>
        )
      })}
    </div>
  )
}

// ─── Fix 5: EOD session quality score ─────────────────────────────────────────
function SessionQualityScore({ state }) {
  const todayTrades = (state.closedTrades || []).filter(t => t.exitDay === state.dayIndex)
  const openPositions = state.positions || []

  let score = 0
  const checks = []

  // +20: Read brief (we assume they did — they advanced through brief phase)
  score += 20
  checks.push({ label: 'Brief read', pts: 20, met: true })

  // +20: At least one position open (engaged with markets)
  const traded = todayTrades.length > 0 || openPositions.length > 0
  score += traded ? 20 : 0
  checks.push({ label: 'Engaged with markets', pts: 20, met: traded })

  // +20: Any closed trade had a thesis
  const hadThesis = todayTrades.some(t => t.thesis && t.thesis.length >= 20)
  score += hadThesis ? 20 : 0
  checks.push({ label: 'Thesis written', pts: 20, met: hadThesis })

  // +20: Any open position has a stop-loss set
  const hadStopLoss = [...openPositions, ...todayTrades].some(t => t.stopLoss)
  score += hadStopLoss ? 20 : 0
  checks.push({ label: 'Stop-loss set', pts: 20, met: hadStopLoss })

  // +20: No more than 2 trades today (quality over quantity)
  const notOvertrading = todayTrades.length <= 2
  score += notOvertrading ? 20 : 0
  checks.push({ label: 'Not overtrading', pts: 20, met: notOvertrading })

  const label = score >= 80 ? 'Excellent session' : score >= 60 ? 'Solid session' : score >= 40 ? 'Developing' : 'Work on process'
  const colour = score >= 80 ? 'text-green-400' : score >= 60 ? 'text-gold' : score >= 40 ? 'text-yellow-500' : 'text-red-400'

  return (
    <div className="card p-4 space-y-3">
      <div className="flex justify-between items-center">
        <span className="text-[10px] text-text-secondary uppercase tracking-wider mono">Session Quality</span>
        <span className={`text-lg font-bold mono ${colour}`}>{score}/100</span>
      </div>
      <div className={`text-xs font-semibold ${colour}`}>{label}</div>
      <div className="space-y-1.5">
        {checks.map(c => (
          <div key={c.label} className="flex items-center gap-2">
            <span className={`text-[10px] ${c.met ? 'text-green-400' : 'text-text-secondary/40'}`}>
              {c.met ? '✓' : '○'}
            </span>
            <span className={`text-[10px] ${c.met ? 'text-text-primary' : 'text-text-secondary/50'}`}>{c.label}</span>
            <span className={`text-[9px] mono ml-auto ${c.met ? 'text-text-secondary' : 'text-text-secondary/30'}`}>+{c.pts}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

function JumpOverlay({ anim }) {
  return (
    <div className="fixed inset-0 z-40 bg-bg-primary/80 backdrop-blur flex items-center justify-center pointer-events-none">
      <div className="text-center">
        <div className="text-text-secondary text-micro uppercase tracking-[0.4em]">Fast-forwarding</div>
        <div className="mono text-cinema text-gold mt-2 animate-pulse">
          {anim.total - anim.remaining} / {anim.total} days
        </div>
      </div>
    </div>
  )
}

const EFFECT_META = {
  risk:      { icon: <path d="M12 3 4 6v5c0 5 3.5 8 8 10 4.5-2 8-5 8-10V6z" />, label: 'Risk',      pos: 'text-blue-400',   neg: 'text-orange-400' },
  decision:  { icon: <path d="M13 2 4 13h7l-2 9 9-11h-7z" />, label: 'Decision',  pos: 'text-yellow-400', neg: 'text-orange-400' },
  knowledge: { icon: <path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 19a2 2 0 0 0 2 2h13" />, label: 'Knowledge', pos: 'text-purple-400', neg: 'text-orange-400' },
}

function SituationCardView({ card, dispatch, advance, onFeedback }) {
  const { state } = useStore()
  const cat = categoriseCard(card)
  const timerMode = state.timerChallengeMode
  const [timeLeft, setTimeLeft] = React.useState(timerMode ? 20 : null)
  React.useEffect(() => {
    if (!timerMode) return
    setTimeLeft(20)
    const id = setInterval(() => setTimeLeft(t => {
      if (t <= 1) { clearInterval(id); return 0 }
      return t - 1
    }), 1000)
    return () => clearInterval(id)
  }, [card.id, timerMode])
  // Auto-pick first choice if timer expires
  React.useEffect(() => {
    if (timerMode && timeLeft === 0 && card.choices?.[0]) {
      const choice = card.choices[0]
      dispatch({ type: 'RESOLVE_CARD', effect: choice.effect })
      if (onFeedback) {
        onFeedback({ choice, effect: choice.effect })
      } else {
        advance()
      }
    }
  }, [timeLeft])

  const handleChoicePick = (ch, i) => {
    dispatch({ type: 'RESOLVE_CARD', effect: ch.effect })
    if (onFeedback) {
      onFeedback({ choice: ch, effect: ch.effect })
    } else {
      advance()
    }
  }

  return (
    <motion.div key="card" initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} exit={{opacity:0}}
      className="card p-6 animate-dealIn border-l-4" style={{ borderLeftColor: cat.colour }}>
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-micro mono uppercase tracking-[0.3em]" style={{ color: cat.colour }}>{cat.label}</span>
          <span className="text-micro text-text-secondary">·</span>
          <span className="text-micro text-text-secondary mono uppercase tracking-wider">Decision required</span>
        </div>
        {timerMode && timeLeft !== null && (
          <div className={`mono text-data font-bold ${timeLeft <= 5 ? 'text-loss animate-pulse' : 'text-gold'}`}>
            {timeLeft}s
          </div>
        )}
      </div>
      <div className="mt-2 text-h font-semibold leading-tight">{card.title}</div>
      <p className="mt-3 text-body leading-relaxed text-text-primary">{card.body}</p>
      <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-2">
        {card.choices.map((ch, i) => {
          const tone = effectTone(ch.effect)
          return (
            <button key={i} onClick={() => handleChoicePick(ch, i)}
              className="text-left p-3 rounded-lg border border-border bg-bg-secondary hover:border-gold transition-all group">
              <div className="text-data font-medium text-text-primary group-hover:text-gold">{ch.label}</div>
              <div className="mt-2 flex flex-wrap gap-1">
                {describeEffectChips(ch.effect).map((chip, j) => (
                  <span key={j} className={`text-micro mono px-1.5 py-0.5 rounded ${chip.cls}`}>{chip.text}</span>
                ))}
                {describeEffectChips(ch.effect).length === 0 && (
                  <span className="text-micro text-text-secondary">No immediate effect</span>
                )}
              </div>
              <div className="flex flex-wrap gap-1 mt-1.5">
                {Object.entries(ch.effect?.stat || {}).filter(([k]) => EFFECT_META[k]).map(([k, v]) => {
                  const m = EFFECT_META[k]
                  const pos = v > 0
                  return (
                    <span key={k} className={`text-[9px] mono px-1.5 py-0.5 rounded-full border inline-flex items-center gap-1
                      ${pos ? 'border-green-500/30 bg-green-500/10 ' + m.pos : 'border-orange-500/30 bg-orange-500/10 ' + m.neg}`}>
                      <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{m.icon}</svg>
                      {pos ? '+' : ''}{v} {m.label}
                    </span>
                  )
                })}
              </div>
            </button>
          )
        })}
      </div>
    </motion.div>
  )
}

// Derive a category badge from the card's content. Keeps the front-end tidy
// without requiring 75 hand-authored categories.
function categoriseCard(card) {
  const id = card.id || ''
  const t = `${card.title} ${card.body || ''}`.toLowerCase()
  const hasCompliance = t.includes('compliance') || t.includes('insider') || t.includes('fish') || t.includes('tip')
  const hasMentor   = t.includes('md') || t.includes('senior trader') || t.includes('mentor') || t.includes('hartwell')
  const hasClient   = t.includes('client') || t.includes('broker')
  const hasMacro    = t.includes('fed') || t.includes('opec') || t.includes('press') || t.includes('headline')
  const hasRisk     = t.includes('hedge') || t.includes('position') || t.includes('book')
  const hasSocial   = t.includes('coffee') || t.includes('gossip') || t.includes('friend') || t.includes('drink')
  if (hasCompliance) return { label: 'Compliance Risk',  colour: status.loss }
  if (hasMentor)     return { label: 'Mentor Moment',    colour: gold.base }
  if (hasClient)     return { label: 'Client Desk',      colour: '#63B3ED' }
  if (hasMacro)      return { label: 'Macro Signal',     colour: '#B794F4' }
  if (hasRisk)       return { label: 'Risk Call',        colour: status.warn }
  if (hasSocial)     return { label: 'Floor Life',       colour: '#9AE6B4' }
  if (id.startsWith('u_')) return { label: 'Desk Moment', colour: ink.muted }
  return { label: 'Situation', colour: '#A6A5A9' }
}

function effectTone(e) {
  let s = 0
  if (e.stat) for (const k of Object.keys(e.stat)) s += e.stat[k]
  if (e.md)   s += e.md
  if (e.flag) s -= 5
  if (typeof e.cash === 'number') s += e.cash > 0 ? 2 : e.cash < 0 ? -1 : 0
  if (typeof e.bookMult === 'number') s += e.bookMult > 1 ? 2 : e.bookMult < 1 ? -1 : 0
  if (e.pending) s -= 1
  return s >= 2 ? 'good' : s <= -2 ? 'bad' : 'neutral'
}

function describeEffectChips(e) {
  const chips = []
  const STAT_LABEL = { ret: 'Return', returnScore: 'Return', risk: 'Risk', decision: 'Decision', knowledge: 'Knowledge' }
  if (e.stat) {
    for (const k of Object.keys(e.stat)) {
      const v = e.stat[k]
      if (!v) continue
      const cls = v > 0 ? 'bg-profit/15 text-profit' : 'bg-loss/15 text-loss'
      chips.push({ text: `${STAT_LABEL[k] || k} ${v >= 0 ? '+' : ''}${v}`, cls })
    }
  }
  if (e.energy) {
    const tired = e.energy > 0   // energy cost (positive = cost)
    chips.push({ text: tired ? `−${e.energy} energy` : `+${Math.abs(e.energy)} energy`,
      cls: tired ? 'bg-yellow-500/15 text-yellow-400' : 'bg-profit/15 text-profit' })
  }
  if (e.md) {
    const cls = e.md >= 0 ? 'bg-gold/15 text-gold' : 'bg-loss/15 text-loss'
    chips.push({ text: `MD ${e.md >= 0 ? '+' : ''}${e.md}`, cls })
  }
  if (e.flag) {
    chips.push({ text: `${String(e.flag.key).replace(/([A-Z])/g, ' $1').toLowerCase()}`, cls: 'bg-loss/15 text-loss' })
  }
  if (e.intel) {
    chips.push({ text: `${e.intel.commodity} ${e.intel.direction}`, cls: 'bg-blue-500/15 text-blue-300' })
  }
  if (typeof e.cash === 'number' && e.cash !== 0) {
    const a = Math.abs(e.cash)
    const txt = `${e.cash >= 0 ? '+' : '−'}$${a >= 1000 ? Math.round(a / 1000) + 'k' : a}`
    chips.push({ text: txt, cls: e.cash >= 0 ? 'bg-profit/15 text-profit' : 'bg-loss/15 text-loss' })
  }
  if (typeof e.bookMult === 'number' && e.bookMult !== 1) {
    chips.push({ text: `Book ×${e.bookMult}`, cls: e.bookMult > 1 ? 'bg-profit/15 text-profit' : 'bg-loss/15 text-loss' })
  }
  if (e.pending?.kind === 'deskReview') {
    chips.push({ text: 'book on the line', cls: 'bg-gold/15 text-gold' })
  }
  return chips
}

function CalendarPanel() {
  const { state } = useStore()
  const upcoming = state.calendar?.upcoming || []
  return (
    <div className="card p-4">
      <div className="text-text-secondary text-micro uppercase tracking-wider mb-2">Calendar — Next 14 Days</div>
      <div className="space-y-1">
        {upcoming.length === 0 && <div className="text-data text-text-secondary">No scheduled events</div>}
        {upcoming.slice(0, 5).map((e, i) => (
          <div key={i} className="flex justify-between text-data">
            <span>{e.title}</span>
            <span className="mono text-gold">+{e.daysAway}d</span>
          </div>
        ))}
      </div>
    </div>
  )
}

function EODSummary({ onNext, onSkip }) {
  const { state, dispatch } = useStore()
  const equity = totalEquity(state)
  const ret = (equity - state.initialCash) / state.initialCash
  const open = currentPnL(state)
  const lastEvent = state.eventLog[state.eventLog.length - 1]
  const flavour = state.positions.length > 0
    ? `Your ${state.positions.length} open position${state.positions.length>1?'s':''} continued to move overnight.`
    : `A flat book overnight. Tomorrow is another day.`

  // F11: Quiet day skip — offer if no open positions and no significant event today
  const isQuiet = state.positions.length === 0 && (!lastEvent || lastEvent.source === 'cascade')

  // P&L attribution: compute per-position daily move using pricesAtDayStart
  const pnlAttribution = state.positions.map(p => {
    if (p.type === 'spread' || p.type === 'option') return null
    const startPrice = state.pricesAtDayStart?.[p.commodityId]
    const curPrice = state.prices?.[p.commodityId]
    if (!startPrice || !curPrice || !p.entryPrice) return null
    const qty = (p.notional || 0) / p.entryPrice
    const sign = p.direction === 'long' ? 1 : -1
    const dailyPnl = (curPrice - startPrice) * qty * sign
    return { commodityId: p.commodityId, direction: p.direction, dailyPnl }
  }).filter(Boolean)

  // Retirement button — partner rank + 500+ days
  const canRetire = state.rank === 'partner' && (state.daysPlayed || 0) >= 500

  return (
    <motion.div initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} className="card p-6 animate-dealIn">
      <div className="text-text-secondary text-micro uppercase tracking-wider">End of Day</div>
      <div className="text-h font-semibold mt-1">{state.calendar?.label}</div>
      <div className="grid grid-cols-3 gap-3 mt-4">
        <Stat label="Equity" value={fmtUSD(equity, { decimals: 0 })} />
        <Stat label="Return" value={fmtPct(ret)} colour={ret >= 0 ? 'text-profit' : 'text-loss'} />
        <Stat label="Open P&L" value={fmtUSD(open, { sign: true, decimals: 0 })} colour={open >= 0 ? 'text-profit' : 'text-loss'} />
      </div>

      <EquitySparkline dailyPnLHistory={state.dailyPnLHistory} initialCash={state.initialCash} />

      {/* P&L Attribution — daily move per position */}
      {pnlAttribution.length > 0 && (
        <div className="mt-4 space-y-1">
          <div className="text-micro text-text-secondary uppercase tracking-wider">Today's P&L Attribution</div>
          {pnlAttribution.map((a, i) => (
            <div key={i} className="flex justify-between text-data">
              <span className="text-text-secondary mono">{a.commodityId} <span className={a.direction === 'long' ? 'text-profit' : 'text-loss'}>{a.direction.toUpperCase()}</span></span>
              <span className={`mono ${a.dailyPnl >= 0 ? 'text-profit' : 'text-loss'}`}>{fmtUSD(a.dailyPnl, { sign: true, decimals: 0 })}</span>
            </div>
          ))}
        </div>
      )}

      <div className="mt-4">
        <StatBars stats={state.stats} />
      </div>
      <div className="mt-4 text-data text-text-secondary leading-relaxed">
        {flavour}{lastEvent ? ` Today's notable: ${lastEvent.label}.` : ''}
      </div>
      <div className="flex items-center justify-between mt-6 gap-3">
        {isQuiet && (
          <button onClick={onSkip}
            className="btn text-micro text-text-secondary">
            Skip 3 quiet days →
          </button>
        )}
        {canRetire && (
          <button onClick={() => dispatch({ type: 'RETIRE_REQUEST' })}
            className="btn text-micro text-gold border-gold/30 hover:border-gold">
            Retire →
          </button>
        )}
        <div className="flex-1"/>
        <button onClick={onNext} className="btn-primary">Next Day →</button>
      </div>
    </motion.div>
  )
}

function Stat({ label, value, colour }) {
  return (
    <div className="bg-bg-secondary rounded-lg p-3 border border-border">
      <div className="text-micro text-text-secondary uppercase">{label}</div>
      <div className={`mono text-h ${colour || ''}`}>{value}</div>
    </div>
  )
}

// Shows accepted client mandate in the sidebar with progress status
function ActiveClientRequest() {
  const { state, dispatch } = useStore()
  const req = state.clientRequest
  if (!req?.accepted) return null
  const c = COMMODITIES[req.commodity]
  const daysLeft = req.deadline - state.dayIndex
  const fulfilled = state.positions.some(p => p.commodityId === req.commodity && p.direction === req.direction) ||
    (state.closedTrades || []).some(p => p.commodityId === req.commodity && p.direction === req.direction && p.exitDay >= req.issuedDay && p.pnl > 0)
  const expired = daysLeft <= 0
  return (
    <div className="card p-3 border-l-4" style={{ borderLeftColor: c?.colour || gold.base }}>
      <div className="text-micro mono uppercase tracking-wider text-text-secondary">Client Mandate</div>
      <div className="text-data font-semibold mt-0.5">{req.clientName}</div>
      <div className="text-micro text-text-secondary mt-1">
        {req.direction.toUpperCase()} {c?.symbol} · {expired ? <span className="text-loss">Expired</span> : `${daysLeft}d left`}
      </div>
      {fulfilled && !expired && (
        <div className="text-micro text-profit mt-1">✓ Position established — mandate on track</div>
      )}
      <button onClick={() => dispatch({ type: 'RESOLVE_CLIENT_REQUEST' })}
        className="text-micro text-text-secondary hover:text-loss underline mt-1.5">Cancel mandate</button>
    </div>
  )
}

// F2: Phased event card — shown in the event phase for multi-day macro events
function PhasedEventCard({ phase, onDismiss }) {
  const ev = PHASED_EVENTS.find(e => e.id === phase.eventId)
  const evTitle = ev?.title || 'Macro Event'
  return (
    <motion.div
      key={`phased-${phase.phaseIndex}`}
      initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
      className="card p-6 animate-dealIn border-l-4 border-gold/60"
    >
      <div className="flex items-center gap-2 mb-1">
        <span className="text-micro mono uppercase tracking-[0.3em] text-gold">{evTitle}</span>
        <span className="text-micro text-text-secondary">·</span>
        <span className="text-micro text-text-secondary">Phase {phase.phaseIndex + 1} of {phase.totalPhases}</span>
      </div>
      {/* Phase progression dots */}
      <div className="flex gap-1 mb-3">
        {Array.from({ length: phase.totalPhases }).map((_, i) => (
          <div key={i} className={`h-1 flex-1 rounded-full ${i <= phase.phaseIndex ? 'bg-gold' : 'bg-bg-secondary'}`} />
        ))}
      </div>
      <div className="text-h font-semibold mt-1">{phase.title}</div>
      <p className="mt-3 text-body leading-relaxed text-text-primary">{phase.text}</p>
      {/* Market impact preview */}
      {(phase.priceImpact && Object.keys(phase.priceImpact).length > 0) && (
        <div className="mt-3 flex flex-wrap gap-2">
          {Object.entries(phase.priceImpact).map(([k, v]) => (
            <span key={k} className={`chip text-micro mono ${v > 0 ? 'border-profit text-profit' : 'border-loss text-loss'}`}>
              {k} {v > 0 ? '+' : ''}{(v * 100).toFixed(1)}%
            </span>
          ))}
        </div>
      )}
      <div className="flex justify-end mt-5">
        <button onClick={onDismiss} className="btn-primary">
          {phase.phaseIndex === phase.totalPhases - 1 ? 'Continue →' : 'Understood →'}
        </button>
      </div>
    </motion.div>
  )
}

function PromotionScreen() {
  const { state, dispatch } = useStore()
  const { promotionPending } = state
  const next = promotionPending
  const newCity = next.cityId
  const md = CITIES[state.cityId]?.md
  const [stage, setStage] = useState('knock')  // knock → meeting → offer

  useEffect(() => {
    if (stage === 'knock') {
      const t = setTimeout(() => setStage('meeting'), 1800)
      return () => clearTimeout(t)
    }
    if (stage === 'meeting') {
      const t = setTimeout(() => setStage('offer'), 2400)
      return () => clearTimeout(t)
    }
  }, [stage])

  const accept = () => {
    dispatch({
      type: 'ADD_TIMELINE',
      entry: { day: state.dayIndex, kind: 'promotion', text: `Promoted to ${next.label}${newCity ? ` — moving to ${CITIES[newCity].name}` : ''}.` }
    })
    dispatch({ type: 'CONFIRM_PROMOTION', rank: next.id, rankLabel: next.label, cityId: newCity })
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-6">
      <motion.div key={stage}
        initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }}
        className="card max-w-xl w-full p-8 text-center border-gold/60"
        style={{ boxShadow: '0 0 50px rgba(238,183,101,0.25)' }}>
        {stage === 'knock' && (
          <>
            <div className="text-text-secondary text-micro uppercase tracking-[0.3em]">End of day</div>
            <div className="mt-4 text-h italic text-text-primary">“Five minutes, when you're done. He asked nicely, which is worse.”</div>
            <div className="mt-2 text-data text-text-secondary">— the MD's assistant, not waiting for an answer</div>
          </>
        )}
        {stage === 'meeting' && (
          <>
            <div className="text-text-secondary text-micro uppercase tracking-[0.3em]">{md?.firm || 'The MD\'s Office'}</div>
            <div className="mt-4 text-body text-text-primary leading-relaxed">
              “Shut the door.” {md?.name || 'The MD'} nods at the chair, eyes still on the close.
            </div>
            <div className="mt-3 text-micro text-text-secondary italic">He turns his screen off. That's new.</div>
          </>
        )}
        {stage === 'offer' && (
          <>
            <motion.div
              initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }}
              className="text-text-secondary text-micro uppercase tracking-wider"
            >
              Promotion
            </motion.div>
            <motion.div
              initial={{ opacity: 0, scale: 0.72 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ type: 'spring', stiffness: 220, damping: 16, delay: 0.15 }}
              className="mt-2 animate-pulseGold rounded-lg inline-block px-2"
            >
              <span
                className="text-cinema font-semibold bg-clip-text text-transparent foil-sweep"
                style={{
                  backgroundImage: 'linear-gradient(110deg, #8a6f2e 20%, #f6e6ad 40%, #fffdf5 50%, #f6e6ad 60%, #8a6f2e 80%)',
                  backgroundSize: '250% 100%',
                }}
              >
                {next.label}
              </span>
            </motion.div>
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.9, duration: 0.4 }}
              className="mt-3 text-body text-text-primary leading-relaxed"
            >
              “Your name went upstairs last week. Nobody argued.{newCity ? ` The seat's in ${CITIES[newCity].name}. Go home and pack.` : ' Same seat. Your limits changed an hour ago.'}”
            </motion.div>
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.2, duration: 0.3 }}
              className="mt-6"
            >
              <button className="btn-primary" onClick={accept}>Accept the offer</button>
            </motion.div>
          </>
        )}
      </motion.div>
    </div>
  )
}
