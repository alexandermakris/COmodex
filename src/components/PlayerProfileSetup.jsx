// PlayerProfileSetup.jsx
// First-time character setup. Wraps the rich CharacterCreation builder
// (originally written for Quick Life) and saves the result as the global
// player profile that every mode reads from.
//
// Shown once at app start when no profile exists. Also reachable later
// from the main menu via "Edit profile" if we add that affordance.

import React from 'react'
import CharacterCreation from './quicklife/CharacterCreation.jsx'
import { saveProfile } from '../state/playerProfile.js'

export default function PlayerProfileSetup({ onComplete, onBack }) {
  return (
    <div className="min-h-screen bg-[#0A0E1A]">
      {/* Subtle "first launch" banner above the builder */}
      <div className="px-4 pt-6 pb-1 text-center">
        <div className="text-[10px] tracking-[0.4em] text-[#C8A84B]/70 uppercase">
          Welcome to COmodex
        </div>
        <div className="text-[11px] text-[#8899AA] mt-1">
          Build your trader. The same character carries across every mode.
        </div>
      </div>
      <CharacterCreation
        onBegin={(character) => {
          saveProfile(character)
          onComplete?.(character)
        }}
        onBack={onBack}
      />
    </div>
  )
}
