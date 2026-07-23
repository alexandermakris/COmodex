// TycoonMode — entry point for the firm tycoon mode.
// On first launch: shows the 3-screen founding cinematic, then builds the
// firm using the chosen strategy.
// On subsequent launches: loads the saved firm and applies offline progression.

import React, { useEffect, useState } from 'react'
import OfficeView from './OfficeView.jsx'
import ReturnScreen from './ReturnScreen.jsx'
import FoundingCinematic, { strategyByKey } from './FoundingCinematic.jsx'
import {
  loadFirm,
  saveFirm,
  createFirm,
  catchUpOnLoad,
} from '../../engine/firmEngine.js'
import { gold, surface, type as type_ } from '../../styles/tokens.js'

function LoadingScrim() {
  return (
    <div
      className="min-h-screen flex items-center justify-center"
      style={{ background: surface.deep }}
    >
      <div
        className="animate-pulse"
        style={{
          color: gold.warm,
          opacity: 0.55,
          fontFamily: type_.mono,
          fontSize: 11,
          letterSpacing: '0.28em',
          textTransform: 'uppercase',
        }}
      >
        Opening the desk…
      </div>
    </div>
  )
}

export default function TycoonMode({ profile, onExit }) {
  const [phase, setPhase] = useState('loading') // loading | founding | offlineCatchUp | playing
  const [state, setState] = useState(null)

  // Boot: load existing firm, or hand off to the founding cinematic.
  useEffect(() => {
    const saved = loadFirm()
    if (saved) {
      const caughtUp = catchUpOnLoad(saved)
      saveFirm(caughtUp)
      setState(caughtUp)
      if (caughtUp.pendingRecap || caughtUp.pendingIncident || caughtUp.pendingLpLetter) {
        setPhase('offlineCatchUp')
      } else {
        setPhase('playing')
      }
    } else {
      // No save → run the founding cinematic first; firm is built on completion.
      setPhase('founding')
    }
  }, [profile])

  const handleFoundingDone = ({ strategyKey, firmName }) => {
    const strategy = strategyByKey(strategyKey)
    const fresh = createFirm({ founderProfile: profile, firmName, strategy })
    saveFirm(fresh)
    setState(fresh)
    setPhase('playing')
  }

  // Save once on unmount so the latest counter is captured.
  useEffect(() => {
    return () => { if (state) saveFirm(state) }
  }, [state])

  if (phase === 'loading') return <LoadingScrim />

  if (phase === 'founding') {
    return <FoundingCinematic founder={profile} onDone={handleFoundingDone} />
  }

  if (!state) return <LoadingScrim />

  if (phase === 'offlineCatchUp') {
    return (
      <ReturnScreen
        state={state}
        setState={setState}
        onContinue={() => setPhase('playing')}
      />
    )
  }

  return (
    <OfficeView
      state={state}
      setState={setState}
      onExit={onExit}
    />
  )
}
