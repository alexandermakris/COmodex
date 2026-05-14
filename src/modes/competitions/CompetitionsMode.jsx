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
} from './competitionState.js'

export default function CompetitionsMode({ onExit }) {
  // phase: 'list' | 'game' | 'end'
  const [phase, setPhase] = useState('list')
  const [scenario, setScenario] = useState(null)
  const [careerState, setCareerState] = useState(null)
  const [meta, setMeta] = useState(null)

  const openScenario = useCallback((s) => {
    const status = competitionStatus(s)
    let existingMeta = loadCompetitionMeta(s.id)

    // Already finished (or eliminated) → straight to end screen
    if (existingMeta.finished || existingMeta.eliminated) {
      setScenario(s)
      setMeta(existingMeta)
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
    setScenario(s)
    setCareerState(career)
    setMeta(existingMeta)
    setPhase('game')
  }, [])

  const onFinish = useCallback((updatedMeta) => {
    setMeta(updatedMeta)
    setPhase('end')
  }, [])

  const backToList = useCallback(() => {
    setScenario(null)
    setCareerState(null)
    setMeta(null)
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
        onBackToList={backToList}
      />
    )
  }
  return <CompetitionList onExit={onExit} onOpen={openScenario} />
}
