// TycoonMode — entry point for the firm tycoon mode.
// On first launch: builds a new firm using the player's profile.
// On subsequent launches: loads the saved firm and applies offline progression.

import React, { useEffect, useState } from 'react'
import OfficeView from './OfficeView.jsx'
import ReturnScreen from './ReturnScreen.jsx'
import {
  loadFirm,
  saveFirm,
  createFirm,
  catchUpOnLoad,
} from '../../engine/firmEngine.js'

export default function TycoonMode({ profile, onExit }) {
  const [phase, setPhase] = useState('loading') // loading | offlineCatchUp | playing
  const [state, setState] = useState(null)

  // Boot: load existing firm or build a fresh one.
  useEffect(() => {
    const saved = loadFirm()
    if (saved) {
      const caughtUp = catchUpOnLoad(saved)
      saveFirm(caughtUp)
      setState(caughtUp)
      // Show the cinematic return screen when there's a story to tell —
      // either a pending recap from a real gap, or an unresolved incident.
      if (caughtUp.pendingRecap || caughtUp.pendingIncident) {
        setPhase('offlineCatchUp')
      } else {
        setPhase('playing')
      }
    } else {
      const fresh = createFirm({ founderProfile: profile })
      saveFirm(fresh)
      setState(fresh)
      setPhase('playing')
    }
  }, [profile])

  // Save once on unmount so the latest counter is captured.
  useEffect(() => {
    return () => { if (state) saveFirm(state) }
  }, [state])

  if (phase === 'loading' || !state) {
    return (
      <div className="min-h-screen bg-[#0A0E1A] flex items-center justify-center">
        <div className="text-[#C8A84B]/50 text-xs uppercase tracking-widest animate-pulse">Opening the desk…</div>
      </div>
    )
  }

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
