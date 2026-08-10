import React, { lazy } from 'react'
import CareerTabHub from './shared/CareerTabHub.jsx'
import { useStore } from '../state/store.jsx'
import { getUnlockedFeatures } from '../engine/unlocks.js'
import { loadProfile } from '../state/playerProfile.js'

const TraderProfilePage = lazy(() => import('./TraderProfilePage.jsx'))
const SkillsPanel = lazy(() => import('./SkillsPanel.jsx'))
const CommodityMastery = lazy(() => import('./CommodityMastery.jsx'))
const PsychologyPanel = lazy(() => import('./PsychologyPanel.jsx'))
const ObjectivesPage = lazy(() => import('./ObjectivesPage.jsx'))
const AchievementPanel = lazy(() => import('./AchievementPanel.jsx'))
const ApplyPage = lazy(() => import('./ApplyPage.jsx'))
const TradeArchive = lazy(() => import('./TradeArchive.jsx'))
const PortfolioTimeline = lazy(() => import('./PortfolioTimeline.jsx'))
const BenchmarkTracker = lazy(() => import('./BenchmarkTracker.jsx'))
const CorrelationMatrix = lazy(() => import('./CorrelationMatrix.jsx'))
const PortfolioHeatMap = lazy(() => import('./PortfolioHeatMap.jsx'))
const CareerCardExport = lazy(() => import('./CareerCardExport.jsx'))
const AnnualTradingLetter = lazy(() => import('./AnnualTradingLetter.jsx'))

// "Me" — everything about you as a trader: your archetype (Trader DNA, the
// hero surface), competence, progression, performance analytics, and
// keepsakes. Formerly ~13 scattered top-level routes.
function buildTabs(onExit, onNav) {
  const profile = loadProfile()
  return [
    { key: 'dna',          label: 'Trader DNA',  icon: '🧬', section: 'Identity',  always: true, node: <TraderProfilePage profile={profile} onExit={onExit} /> },
    { key: 'skills',       label: 'Skills',      icon: '⭐', section: 'Identity',  node: <SkillsPanel /> },
    { key: 'mastery',      label: 'Mastery',     icon: '🎖', section: 'Identity',  node: <CommodityMastery /> },
    { key: 'psychology',   label: 'Psychology',  icon: '🧠', section: 'Identity',  node: <PsychologyPanel /> },

    { key: 'objectives',   label: 'Objectives',  icon: '✓',  section: 'Progress',  node: <ObjectivesPage /> },
    { key: 'achievements', label: 'Achievements',icon: '🏆', section: 'Progress',  node: <AchievementPanel /> },
    { key: 'apply',        label: 'Apply',       icon: '📝', section: 'Progress',  node: <ApplyPage /> },

    { key: 'archive',      label: 'Trades',      icon: '📂', section: 'Analytics', node: <TradeArchive onOpenBook={() => onNav && onNav('stats')} onNav={onNav} /> },
    { key: 'timeline',     label: 'Timeline',    icon: '📅', section: 'Analytics', node: <PortfolioTimeline /> },
    { key: 'benchmark',    label: 'Benchmark',   icon: '📈', section: 'Analytics', node: <BenchmarkTracker /> },
    { key: 'correlations', label: 'Correlations',icon: '🔗', section: 'Analytics', node: <CorrelationMatrix /> },
    { key: 'heatmap',      label: 'Heat Map',    icon: '🟥', section: 'Analytics', node: <PortfolioHeatMap /> },

    { key: 'career-card',  label: 'Career Card', icon: '🎴', section: 'Keepsakes', node: <CareerCardExport /> },
    { key: 'annual-letter',label: 'Annual Letter',icon: '📜',section: 'Keepsakes', node: <AnnualTradingLetter /> },
  ]
}

export default function MeHub({ route, onExit, onNav }) {
  const { state } = useStore()
  const unlocked = getUnlockedFeatures(state)
  const tabs = buildTabs(onExit, onNav).filter(t => t.always || unlocked.has(t.key))
  const initialKey = route && route !== 'me' ? route : undefined
  return <CareerTabHub tabs={tabs} initialKey={initialKey} />
}
