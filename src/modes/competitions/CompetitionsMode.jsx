import React, { useCallback, useState } from 'react'
import CompetitionList from './CompetitionList.jsx'
import CompetitionGameView from './CompetitionGameView.jsx'
import CompetitionEnd from './CompetitionEnd.jsx'
import { loadProfile } from '../../state/playerProfile.js'
import {
  buildCompetitionCareer,
  loadCompetitionCareer,
  saveCompetitionCareer,
  loadCompetitionMeta,
  saveCompetitionMeta,
  competitionStatus,
  competitionLeaderboard,
} from './competitionState.js'
import {
  loadLifetimeMeta,
  saveLifetimeMeta,
  recordEntry,
  recordResult,
  newlyUnlocked,
  commitUnlocks,
} from './competitionMeta.js'

export default function CompetitionsMode({ onExit }) {
  // phase: 'list' | 'game' | 'end'
  const [phase, setPhase] = useState('list')
  const [scenario, setScenario] = useState(null)
  const [careerState, setCareerState] = useState(null)
  const [meta, setMeta] = useState(null)
  const [unlocks, setUnlocks] = useState([])
  const [lifetime, setLifetime] = useState(() => loadLifetimeMeta())

  // Idempotent — call when the player commits to a scenario for the first time.
  const ensureEntryRecorded = useCallback((s) => {
    setLifetime(prev => {
      if (prev.enteredScenarios.includes(s.id)) return prev
      const next = recordEntry(prev, s.id, s.format)
      saveLifetimeMeta(next)
      return next
    })
  }, [])

  const openScenario = useCallback((s) => {
    const status = competitionStatus(s)
    let existingMeta = loadCompetitionMeta(s.id)

    // Already finished (or eliminated) → straight to end screen
    if (existingMeta.finished || existingMeta.eliminated) {
      setScenario(s)
      setMeta(existingMeta)
      setUnlocks([])
      setPhase('end')
      return
    }

    // Scenario itself has ended in real time → mark finished from existing save
    if (status.state === 'ended') {
      const career = loadCompetitionCareer(s.id)
      const finalEquity = career
        ? (career.cash || 50_000) +
          (career.positions || []).reduce((sum, p) => {
            const px = career.prices?.[p.commodityId] ?? p.entryPrice ?? 0
            return sum + (px * (p.qty || 0))
          }, 0)
        : 50_000
      const finished = {
        ...existingMeta,
        finished: true,
        finalEquity: Math.round(finalEquity),
        finishedAt: Date.now(),
      }
      saveCompetitionMeta(s.id, finished)
      setScenario(s)
      setMeta(finished)
      setPhase('end')
      return
    }

    // Active or upcoming-with-prior-save: enter the game
    let career = loadCompetitionCareer(s.id)
    if (!career) {
      const profile = loadProfile()
      career = buildCompetitionCareer(s, profile?.name || 'Trader')
      saveCompetitionCareer(s.id, career)
      if (!existingMeta.joinedAt) {
        existingMeta = { ...existingMeta, joinedAt: Date.now() }
        saveCompetitionMeta(s.id, existingMeta)
      }
    }
    ensureEntryRecorded(s)
    setScenario(s)
    setCareerState(career)
    setMeta(existingMeta)
    setPhase('game')
  }, [ensureEntryRecorded])

  const onFinish = useCallback((updatedMeta) => {
    setMeta(updatedMeta)

    // Tally the lifetime result and surface newly-unlocked badges.
    setLifetime(prev => {
      const profile = loadProfile()
      const board = competitionLeaderboard(
        scenario,
        updatedMeta.finalEquity ?? 50_000,
        scenario.durationDays,
        profile?.name || 'You'
      )
      const me = board.find(m => m.isPlayer)
      const position = me?.position || board.length
      const total = board.length
      const next = commitUnlocks(
        recordResult(prev, scenario.id, scenario.format, position, total, updatedMeta)
      )
      const unlocked = newlyUnlocked(prev, next)
      saveLifetimeMeta(next)
      setUnlocks(unlocked)
      return next
    })
    setPhase('end')
  }, [scenario])

  const backToList = useCallback(() => {
    setScenario(null)
    setCareerState(null)
    setMeta(null)
    setUnlocks([])
    setLifetime(loadLifetimeMeta())  // refresh in case meta changed via end screen
    setPhase('list')
  }, [])

  if (phase === 'game' && scenario && careerState) {
    return (
      <CompetitionGameView
        scenario={scenario}
        initialState={careerState}
        onExit={backToList}
        onFinish={onFinish}
      />
    )
  }
  if (phase === 'end' && scenario && meta) {
    return (
      <CompetitionEnd
        scenario={scenario}
        meta={meta}
        unlocks={unlocks}
        onBackToList={backToList}
      />
    )
  }
  return <CompetitionList onExit={onExit} onOpen={openScenario} lifetime={lifetime} />
}
