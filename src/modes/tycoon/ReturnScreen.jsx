// ReturnScreen — cinematic "while you were away" recap.
// Replaces the old single-$delta card. Shows a 3-line in-character story:
// the best hire's day, the biggest cost, one rival move. If an incident
// fired while the player was away, it shows up as a pending decision card
// with 2-3 choices. The dollar delta sits as a quiet footer, not the hero.

import React from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  fmtCash,
  saveFirm,
  resolveIncident,
  resolveLpLetter,
  dismissRecap,
} from '../../engine/firmEngine.js'
import { incidentById } from './incidents.js'
import LPLetter from './LPLetter.jsx'

export default function ReturnScreen({ state, setState, onContinue }) {
  const recap = state.pendingRecap
  const incident = state.pendingIncident ? incidentById(state.pendingIncident.id) : null
  const lpLetter = state.pendingLpLetter

  const handleChoice = (choiceKey) => {
    const next = resolveIncident(state, choiceKey)
    setState(next)
    saveFirm(next)
  }

  const handleLpChoice = (choiceKey) => {
    const next = resolveLpLetter(state, choiceKey)
    setState(next)
    saveFirm(next)
  }

  const handleContinue = () => {
    const next = dismissRecap(state)
    setState(next)
    saveFirm(next)
    onContinue()
  }

  const blocking = !!incident || !!lpLetter

  return (
    <div className="min-h-screen bg-[#0A0E1A] text-[#F7FAFC] flex items-start sm:items-center justify-center px-4 py-10 overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-lg"
      >
        <div className="text-center mb-6">
          <div className="text-[10px] tracking-[0.5em] text-[#C8A84B]/70 uppercase mb-2">
            {state.firmName}
          </div>
          <h2
            className="text-3xl sm:text-4xl"
            style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
          >
            While you were away
          </h2>
          {recap?.awayMs != null && (
            <div className="text-[11px] text-[#8899AA] mt-2 font-mono">
              {formatAway(recap.awayMs)}
            </div>
          )}
        </div>

        {recap && <RecapCard recap={recap} />}

        <AnimatePresence>
          {incident && (
            <IncidentCard
              key={incident.id}
              incident={incident}
              onChoose={handleChoice}
            />
          )}
        </AnimatePresence>

        <div className="mt-6 flex items-center justify-between bg-[#0D1220] border border-[#1a1f2e] rounded-xl px-4 py-3">
          <div>
            <div className="text-[9px] text-[#8899AA] uppercase tracking-widest">Net while away</div>
            <div
              className={`font-mono text-lg ${(recap?.delta ?? 0) >= 0 ? 'text-[#48BB78]' : 'text-[#FC8181]'}`}
            >
              {(recap?.delta ?? 0) >= 0 ? '+' : ''}{fmtCash(recap?.delta ?? 0, { decimals: 2 })}
            </div>
          </div>
          <div className="text-right">
            <div className="text-[9px] text-[#8899AA] uppercase tracking-widest">Prestige</div>
            <div className="font-mono text-lg text-[#C8A84B]">
              {formatPrestige(state.prestige || 0)}
            </div>
          </div>
        </div>

        <div className="mt-6 flex justify-center">
          <button
            onClick={handleContinue}
            disabled={blocking}
            className={`px-8 py-3 rounded-lg font-semibold transition-colors ${
              blocking
                ? 'bg-[#1a1f2e] text-[#4a5568] cursor-not-allowed'
                : 'bg-[#C8A84B] text-[#0A0E1A] hover:bg-[#d4b860]'
            }`}
            title={blocking ? 'There is a letter waiting on your response' : ''}
          >
            {lpLetter ? 'Open the letter →'
              : incident ? 'Resolve the incident →'
              : 'Open the books →'}
          </button>
        </div>
      </motion.div>

      {/* LP letter — modal overlay on top of the return screen */}
      <AnimatePresence>
        {lpLetter && (
          <LPLetter
            letter={lpLetter}
            state={state}
            onChoose={handleLpChoice}
          />
        )}
      </AnimatePresence>
    </div>
  )
}

function RecapCard({ recap }) {
  const lines = []
  if (recap.bestHire) {
    lines.push({
      tag: 'Best desk',
      emoji: '✦',
      colour: '#48BB78',
      text: `${recap.bestHire.name} (${recap.bestHire.tierLabel}) printed ${fmtCash(recap.bestHire.earned, { decimals: 0 })} on the ${recap.bestHire.specializationLabel?.toLowerCase() || 'desk'}.`,
    })
  }
  if (recap.biggestCost) {
    lines.push({
      tag: 'Biggest drag',
      emoji: '↓',
      colour: '#FC8181',
      text: `${recap.biggestCost.name}'s salary ate ${fmtCash(recap.biggestCost.cost, { decimals: 0 })}.`,
    })
  }
  if (recap.rivalMove) {
    lines.push({
      tag: 'On the street',
      emoji: '◇',
      colour: recap.rivalMove.rivalAccent || '#A0AEC0',
      text: recap.rivalMove.text,
    })
  }
  if (lines.length === 0) {
    lines.push({
      tag: 'Quiet shift',
      emoji: '·',
      colour: '#A0AEC0',
      text: 'The desk ticked along. Nothing the morning note will pick up.',
    })
  }

  return (
    <div
      className="bg-gradient-to-b from-[#14110a] via-[#0D1220] to-[#0A0E1A] border border-[#C8A84B]/30 rounded-3xl p-5 sm:p-6"
      style={{ boxShadow: '0 30px 80px rgba(0,0,0,0.5), inset 0 1px 0 rgba(200,168,75,0.15)' }}
    >
      <div className="space-y-3">
        {lines.map((line, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, x: -6 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.25 + i * 0.15, duration: 0.35 }}
            className="flex gap-3 items-start"
          >
            <span
              className="text-base leading-tight flex-shrink-0 mt-0.5"
              style={{ color: line.colour }}
            >
              {line.emoji}
            </span>
            <div className="flex-1 min-w-0">
              <div
                className="text-[9px] tracking-widest uppercase mb-0.5"
                style={{ color: line.colour, opacity: 0.85 }}
              >
                {line.tag}
              </div>
              <div className="text-[13px] text-[#E2E8F0] leading-snug">
                {line.text}
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  )
}

export function IncidentCard({ incident, onChoose }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ delay: 0.45, duration: 0.4 }}
      className="mt-5 bg-[#0D1220] border border-[#FC8181]/40 rounded-2xl overflow-hidden"
      style={{ boxShadow: '0 20px 60px rgba(252,129,129,0.10)' }}
    >
      <div className="px-4 pt-3 pb-2 border-b border-[#FC8181]/15">
        <div className="text-[9px] tracking-[0.4em] text-[#FC8181] uppercase">
          Decision required
        </div>
        <div
          className="text-lg mt-1"
          style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
        >
          {incident.title}
        </div>
      </div>
      <div className="px-4 py-3">
        <p className="text-[12px] text-[#A0AEC0] leading-relaxed">
          {incident.body}
        </p>
        <div className="mt-4 space-y-2">
          {incident.choices.map(c => (
            <button
              key={c.key}
              onClick={() => onChoose(c.key)}
              className="w-full text-left px-3 py-2 rounded-lg border border-[#2D3748] hover:border-[#C8A84B]/60 hover:bg-[#C8A84B]/5 transition-colors"
            >
              <span className="text-[13px] text-[#F7FAFC]">{c.label}</span>
            </button>
          ))}
        </div>
      </div>
    </motion.div>
  )
}

function formatAway(ms) {
  const totalMin = Math.round(ms / 60_000)
  if (totalMin < 60) return `${totalMin} min away`
  const h = Math.floor(totalMin / 60)
  const m = totalMin % 60
  return m ? `${h}h ${m}m away` : `${h}h away`
}

function formatPrestige(p) {
  if (p === 0) return '—'
  return p > 0 ? `+${p}` : `${p}`
}
