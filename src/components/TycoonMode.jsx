// TycoonMode — entry point for the firm tycoon mode.
// On first launch: builds a new firm using the player's profile.
// On subsequent launches: loads the saved firm and applies offline progression.

import React, { useEffect, useState } from 'react'
import OfficeView from './tycoon/OfficeView.jsx'
import {
  loadFirm,
  saveFirm,
  createFirm,
  catchUpOnLoad,
  fmtCash,
} from '../engine/firmEngine.js'

export default function TycoonMode({ profile, onExit }) {
  const [phase, setPhase] = useState('loading') // loading | offlineCatchUp | playing
  const [state, setState] = useState(null)
  const [catchUpDelta, setCatchUpDelta] = useState(null)

  // Boot: load existing firm or build a fresh one.
  useEffect(() => {
    const saved = loadFirm()
    if (saved) {
      const before = saved.aum
      const caughtUp = catchUpOnLoad(saved)
      const delta = caughtUp.aum - before
      if (delta > 1) {
        setCatchUpDelta(delta)
        setPhase('offlineCatchUp')
        setState(caughtUp)
        saveFirm(caughtUp)
      } else {
        setState(caughtUp)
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

  if (phase === 'offlineCatchUp' && catchUpDelta != null) {
    return (
      <OfflineCatchUp
        delta={catchUpDelta}
        firmName={state.firmName}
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

// Full-screen "while you were away" splash showing what the firm earned.
function OfflineCatchUp({ delta, firmName, onContinue }) {
  return (
    <div className="min-h-screen bg-[#0A0E1A] flex items-center justify-center px-6">
      <div className="w-full max-w-md text-center">
        <div className="text-[10px] tracking-[0.5em] text-[#C8A84B]/70 uppercase mb-3">
          {firmName}
        </div>
        <h2
          className="text-3xl mb-6"
          style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
        >
          The desk kept trading.
        </h2>
        <div
          className="bg-gradient-to-b from-[#14110a] via-[#0D1220] to-[#0A0E1A] border border-[#C8A84B]/30 rounded-3xl p-6 mb-6"
          style={{ boxShadow: '0 30px 80px rgba(0,0,0,0.5), inset 0 1px 0 rgba(200,168,75,0.15)' }}
        >
          <div className="text-[10px] tracking-[0.5em] text-[#C8A84B]/70 uppercase mb-2">
            While you were away
          </div>
          <div className="text-4xl text-[#C8A84B] font-mono">
            {delta >= 0 ? '+' : ''}{fmtCash(delta, { decimals: 2 })}
          </div>
        </div>
        <button
          onClick={onContinue}
          className="px-8 py-3 rounded-lg bg-[#C8A84B] text-[#0A0E1A] font-semibold hover:bg-[#d4b860] transition-colors"
        >
          Open the books →
        </button>
      </div>
    </div>
  )
}
