// TransferMarket — enhanced headhunter offer modal.
// Full-screen overlay. Replaces HeadhunterOffer.jsx.
// Shows: the offer details, peer benchmarks (seeded), and accept/decline decision.

import React, { useState } from 'react'
import { useStore } from '../state/store.jsx'
import { FIRMS } from '../data/firms.js'
import { mulberry32 } from '../engine/prng.js'
import { fmtUSD } from '../utils/format.js'

// ---- Constants ----

const CITY_STAT_FOCUS = {
  LONDON:    'Knowledge +',
  GENEVA:    'Risk management +',
  SINGAPORE: 'Decision making +',
  DUBAI:     'Returns +',
  HOUSTON:   'Knowledge + (energy sector)',
}

const PEER_NAMES = [
  'Tanaka H.', 'Okonkwo A.', 'Reinholt M.',
  'Castillo V.', 'Bergström L.', 'Nakamura T.',
]

// Ordered rank list (lowest → highest)
const RANK_ORDER = [
  'intern', 'graduate', 'analyst', 'junior', 'trader', 'senior', 'vp', 'partner',
]

const RANK_LABELS = {
  intern:   'Intern',
  graduate: 'Graduate',
  analyst:  'Analyst',
  junior:   'Junior Trader',
  trader:   'Trader',
  senior:   'Senior Trader',
  vp:       'VP / Desk Lead',
  partner:  'Partner',
}

// Return [below, same, above] rank ids relative to current, clamped to valid range
function peerRanks(currentRank) {
  const idx = RANK_ORDER.indexOf(currentRank)
  if (idx < 0) return ['intern', 'analyst', 'junior']
  const below = RANK_ORDER[Math.max(0, idx - 1)]
  const same  = RANK_ORDER[idx]
  const above = RANK_ORDER[Math.min(RANK_ORDER.length - 1, idx + 1)]
  return [below, same, above]
}

// Deterministic city list for peer display (not necessarily the player's city)
const PEER_CITIES = ['LONDON', 'GENEVA', 'SINGAPORE', 'DUBAI', 'HOUSTON']

// ---- Sub-components ----

function SectionTitle({ children }) {
  return (
    <div className="text-micro uppercase tracking-widest text-text-secondary font-semibold mb-2">
      {children}
    </div>
  )
}

function PeerRow({ peer }) {
  return (
    <div className="grid grid-cols-4 gap-2 text-micro text-text-secondary py-1 border-b border-border last:border-0">
      <span className="text-text-primary font-medium">{peer.name}</span>
      <span>{RANK_LABELS[peer.rank] ?? peer.rank}</span>
      <span className="capitalize">{peer.city.charAt(0) + peer.city.slice(1).toLowerCase()}</span>
      <span className="mono text-right">{fmtUSD(peer.salary, { decimals: 0 })}</span>
    </div>
  )
}

// ---- Main component ----

export default function TransferMarket() {
  const { state, dispatch } = useStore()
  const offer = state.headhunterOffer
  if (!offer) return null

  const [step, setStep] = useState('view') // 'view' | 'confirm' | 'done'
  const [choice, setChoice] = useState(null)

  const offerFirm   = FIRMS[offer.firmId]
  const currentFirm = FIRMS[state.firmId]

  const currentSalary = state.salary ?? 0
  const newSalary     = offer.newSalary ?? currentSalary
  const salaryDiff    = newSalary - currentSalary
  const salaryPct     = currentSalary > 0
    ? ((salaryDiff / currentSalary) * 100).toFixed(1)
    : '—'

  const offerCity    = offerFirm?.city ?? 'LONDON'
  const statFocus    = CITY_STAT_FOCUS[offerCity] ?? '—'
  const offerCityLabel = offerCity.charAt(0) + offerCity.slice(1).toLowerCase()

  // Generate peer benchmarks deterministically
  const rng = mulberry32((state.seed ?? 1) + (state.dayIndex ?? 0) * 7)
  const ranks = peerRanks(state.rank ?? 'analyst')
  const peers = PEER_NAMES.slice(0, 3).map((name, i) => {
    const salaryVariance = 0.8 + rng() * 0.4 // ±20%
    const cityIdx = Math.floor(rng() * PEER_CITIES.length)
    return {
      name,
      rank: ranks[i] ?? state.rank,
      city: PEER_CITIES[cityIdx],
      salary: Math.round(currentSalary * salaryVariance),
    }
  })

  // Handlers
  const handleAccept = () => {
    if (step === 'view') {
      setStep('confirm')
    } else if (step === 'confirm') {
      setChoice('accept')
      setStep('done')
      dispatch({ type: 'ACCEPT_HEADHUNTER' })
    }
  }

  const handleDecline = () => {
    setChoice('decline')
    setStep('done')
    dispatch({ type: 'DECLINE_HEADHUNTER' })
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/85 flex items-start justify-center overflow-y-auto px-4 py-8">
      <div className="w-full max-w-2xl mx-auto bg-bg-primary border border-border rounded-xl shadow-2xl">

        {/* Top bar */}
        <div className="px-6 py-3 border-b border-border flex items-center justify-between">
          <div className="text-micro uppercase tracking-[0.25em] text-[#ED8936] font-semibold">
            Headhunter Approach — Confidential
          </div>
          <div className="text-micro text-text-secondary mono">
            Day {state.dayIndex ?? 0}
          </div>
        </div>

        <div className="p-6 space-y-6">

          {/* Done state */}
          {step === 'done' && (
            <div className="text-center py-6 space-y-3">
              {choice === 'accept' ? (
                <>
                  <div className="text-5xl text-[#68D391]">✓</div>
                  <div className="text-h font-semibold text-text-primary">Deal done.</div>
                  <div className="text-data text-text-secondary">
                    You're joining {offerFirm?.name ?? offer.firmId}. Pack your desk — you start arrangements.
                  </div>
                </>
              ) : (
                <>
                  <div className="text-5xl text-text-secondary">—</div>
                  <div className="text-h font-semibold text-text-primary">You pass.</div>
                  <div className="text-data text-text-secondary">
                    The headhunter thanks you. Word gets back to your MD that you stayed loyal.
                    That counts for something.
                  </div>
                </>
              )}
            </div>
          )}

          {/* Main view / confirm */}
          {step !== 'done' && (
            <>
              {/* Section 1 — The Offer */}
              <div>
                <SectionTitle>The Offer</SectionTitle>
                <div className="grid grid-cols-2 gap-3 mb-3">
                  {/* Current */}
                  <div className="bg-bg-secondary border border-border rounded-lg p-3 space-y-1">
                    <div className="text-micro text-text-secondary uppercase">Current</div>
                    <div className="text-data font-semibold text-text-primary">
                      {currentFirm?.name ?? state.firmId}
                    </div>
                    <div className="text-micro text-text-secondary mono">
                      {fmtUSD(currentSalary, { decimals: 0 })}/yr
                    </div>
                    {currentFirm?.city && (
                      <div className="text-micro text-text-secondary">
                        {currentFirm.city.charAt(0) + currentFirm.city.slice(1).toLowerCase()}
                        {' '}· Prestige {currentFirm.prestige}/3
                      </div>
                    )}
                  </div>

                  {/* Offer */}
                  <div className="bg-bg-secondary border border-[#EEB76544] rounded-lg p-3 space-y-1">
                    <div className="text-micro text-[#EEB765] uppercase">Offer</div>
                    <div className="text-data font-semibold text-text-primary">
                      {offerFirm?.name ?? offer.firmId}
                    </div>
                    <div className="text-micro mono">
                      <span className={salaryDiff >= 0 ? 'text-[#68D391]' : 'text-[#FC8181]'}>
                        {fmtUSD(newSalary, { decimals: 0 })}/yr
                      </span>
                      {' '}
                      <span className={salaryDiff >= 0 ? 'text-[#68D391]' : 'text-[#FC8181]'}>
                        ({salaryDiff >= 0 ? '+' : ''}{salaryPct}%)
                      </span>
                    </div>
                    {offerFirm?.city && (
                      <div className="text-micro text-text-secondary">
                        {offerCityLabel} · Prestige {offerFirm.prestige}/3
                      </div>
                    )}
                  </div>
                </div>

                {/* Pitch */}
                {offer.pitch && (
                  <div className="bg-bg-secondary border border-border rounded-lg p-3 mb-3">
                    <div className="text-data text-text-secondary italic leading-relaxed">
                      "{offer.pitch}"
                    </div>
                  </div>
                )}

                {/* City specialization */}
                <div className="text-micro text-text-secondary bg-bg-secondary border border-border rounded px-3 py-1.5">
                  Moving to {offerCityLabel} shifts your stat growth focus:{' '}
                  <span className="text-text-primary font-medium">{statFocus}</span>
                </div>
              </div>

              {/* Section 2 — Peer Benchmarks */}
              <div>
                <SectionTitle>Peer Benchmarks</SectionTitle>
                <div className="bg-bg-secondary border border-border rounded-lg px-3 py-1">
                  {/* Header */}
                  <div className="grid grid-cols-4 gap-2 text-micro text-text-secondary uppercase tracking-wider py-1 border-b border-border">
                    <span>Name</span>
                    <span>Rank</span>
                    <span>City</span>
                    <span className="text-right">Salary</span>
                  </div>
                  {peers.map((peer, i) => (
                    <PeerRow key={i} peer={peer} />
                  ))}
                </div>
                <div className="text-micro text-text-secondary mt-1 text-right">
                  Market intelligence. Treat with discretion.
                </div>
              </div>

              {/* Section 3 — Decision */}
              <div>
                <SectionTitle>Decision</SectionTitle>

                {step === 'confirm' && (
                  <div className="bg-[#ED893622] border border-[#ED8936] rounded-lg p-3 mb-3">
                    <div className="text-micro text-[#ED8936] font-semibold">
                      Moving to {offerCityLabel} will shift your stat growth focus to{' '}
                      <span className="text-text-primary">{statFocus}</span>.
                      MD relationship will reset. Are you sure?
                    </div>
                  </div>
                )}

                <div className="flex gap-3">
                  <button
                    onClick={handleDecline}
                    className="btn flex-1 text-data"
                  >
                    Decline
                  </button>
                  <button
                    onClick={handleAccept}
                    className="btn-primary flex-1 text-data"
                  >
                    {step === 'confirm' ? 'Confirm — accept offer' : 'Accept offer →'}
                  </button>
                </div>

                <div className="text-micro text-text-secondary text-center mt-2">
                  This offer expires at end of day. Decide now.
                </div>
              </div>
            </>
          )}

        </div>
      </div>
    </div>
  )
}
